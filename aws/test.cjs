// Execute the packaged Lambda with in-memory substitutes at the SDK boundary.
const assert=require('node:assert/strict'), fs=require('node:fs'), yaml=require('js-yaml');
const schema=yaml.DEFAULT_SCHEMA.extend(['scalar','sequence','mapping'].map(kind=>new yaml.Type('!',{kind,multi:true,construct:(v)=>v})));
const template=yaml.load(fs.readFileSync('aws/template.yaml','utf8'),{schema});
assert.equal(template.Resources.Portal.Properties.Handler,'index.handler');
assert.equal(template.Resources.Files.Properties.PublicAccessBlockConfiguration.BlockPublicAcls,true);
const users=new Map(),db=new Map(),objects=new Map();
let current,checks=0;
async function send({type,input:i}){
 switch(type){
 case 'GetItemCommand':return {Item:db.get(i.Key.pk.S)};
 case 'PutItemCommand':db.set(i.Item.pk.S,i.Item);return {};
 case 'DeleteItemCommand':db.delete(i.Key.pk.S);return {};
 case 'TransactWriteItemsCommand':{
  const put=i.TransactItems[0].Put;
  assert.equal(Number(put.Item.version.N),(Number(db.get('room')?.version.N)||0)+1);
  for(const {Put} of i.TransactItems)db.set(Put.Item.pk.S,Put.Item);
  return {};
 }
 case 'SignUpCommand':users.set(i.Username,{...i,verified:false});return {};
 case 'ConfirmSignUpCommand':assert.equal(i.ConfirmationCode,'123456');users.get(i.Username).verified=true;return {};
 case 'InitiateAuthCommand':current=users.get(i.AuthParameters.USERNAME);
  if(!current?.verified||current.Password!==i.AuthParameters.PASSWORD)throw Object.assign(Error(),{name:'NotAuthorizedException'});
  return {AuthenticationResult:{AccessToken:'fake'}};
 case 'GetUserCommand':return {UserAttributes:[...current.UserAttributes,{Name:'email_verified',Value:'true'},{Name:'sub',Value:current.Username}]};
 case 'PutObjectCommand':objects.set(i.Key,i.Body);return {};
 case 'GetObjectCommand':return {Body:{transformToByteArray:async()=>objects.get(i.Key)}};
 case 'DeleteObjectCommand':objects.delete(i.Key);return {};
 default:throw Error(type);
 }
}
const sdk=new Proxy({},{get:(_,type)=>class {constructor(input){this.type=type;this.input=input}send(cmd){return send(cmd)}}});
process.env.OWNER='owner@example.test';
process.env.LAMBDA_TASK_ROOT='out/aws';
delete process.env.MODEL;
const mod={exports:{}};
Function('require','module','exports',fs.readFileSync('out/aws/index.cjs','utf8'))(id=>id.startsWith('@aws-sdk/')?sdk:require(id),mod,mod.exports);
async function call(token,body,status=200,query='',path='/api/portal'){
 const form=body instanceof FormData?new Response(body):null;
 const event={rawPath:path,rawQueryString:query,requestContext:{domainName:'example.test',http:{method:body?'POST':'GET'}},
 headers:{'x-portal-session':token||'','content-type':form?form.headers.get('content-type'):'application/json',origin:'https://example.test'},
 body:form?Buffer.from(await form.arrayBuffer()).toString('base64'):JSON.stringify(body),isBase64Encoded:!!form};
 const r=await mod.exports.handler(event);
 assert.equal(r.statusCode,status,String(r.body).slice(0,125));checks++;
 if(path!=='/api/portal')return r.body;
 return r.isBase64Encoded?Buffer.from(r.body,'base64').toString():JSON.parse(r.body);
}
async function create(role,email,code){
 const info={role,email,code,name:role+' Example',password:'Example-Only260!'};
 await call(null,{...info,step:role==='admin'?'activate':'signup'},200,'auth');
 return (await call(null,{...info,step:'confirm',pin:'123456'},200,'auth')).token;
}
(async()=>{
 assert.match(await call(null,null,200,'','/'),/LearnLens/);
 const js=await call(null,null,200,'','/app.js');
 assert(js.includes('Activate designated owner')&&!js.includes('Admin690')&&!js.includes('signout-with-chatgpt'));
 await call(null,null,401);
 await call(null,{role:'admin',step:'activate',email:'other@example.test'},403,'auth');
 const a=await create('admin',process.env.OWNER);
 const code=(await call(a)).joinCode;
 await call(null,{role:'student',step:'signup',email:'x@example.test',code:'wrong'},403,'auth');
 const t=await create('teacher','t@example.test',code),s=await create('student','s@example.test',code);
 const roster=await call(a);assert.equal(roster.users.length,3);
 assert(!JSON.stringify(roster).includes('Example-Only'));
 const teacher=roster.users.find(u=>u.role==='teacher').id, student=roster.users.find(u=>u.role==='student').id;
 await call(a,{action:'course',name:'Math',description:'Math practice',code:'M1',teacher});
 const course=(await call(a)).courses[0].id;
 await call(a,{action:'enroll',course,student,enrolled:true});
 await call(s,{action:'assignment'},403);
 const {id}=await call(t,{action:'assignment',course,title:'Solve',instructions:'Show your work',skill:'Linear equations',due:'2030-01-01',rubric:[{name:'Steps',max:10}],published:true});
 const f=new FormData();f.append('file',new Blob(['example']),'work.txt');
 const file=(await call(s,f)).file.id;
 await call(t,null,404,'file='+file);
 await call(s,{action:'submit',assignment:id,files:[file],text:'check answer'});
 assert.equal(await call(t,null,200,'file='+file),'example');
 const sub=(await call(t)).submissions[0].id;
 const draft=await call(t,{action:'ai-draft',submission:sub});
 assert.match(draft.source,/Local AI/);
 await call(t,{action:'feedback',submission:sub,scores:[8],feedback:draft.text});
 assert.equal((await call(s)).submissions[0].scores[0],8);
 await call(s,{},200,'logout');await call(s,null,401);
 console.log('PASS',checks,'HTTP events through bundled Lambda using SDK substitutes. Template YAML parsed.');
})().catch(e=>{console.error(e);process.exitCode=1});


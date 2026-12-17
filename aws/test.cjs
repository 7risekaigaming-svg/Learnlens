// Execute the packaged Lambda with in-memory substitutes at the SDK boundary.
const assert=require('node:assert/strict'), fs=require('node:fs'), yaml=require('js-yaml');
const schema=yaml.DEFAULT_SCHEMA.extend(['scalar','sequence','mapping'].map(kind=>new yaml.Type('!',{kind,multi:true,construct:(v)=>v})));
const template=yaml.load(fs.readFileSync('aws/template.yaml','utf8'),{schema});
assert.equal(template.Resources.Portal.Properties.Handler,'index.handler');
assert.equal(template.Resources.Files.Properties.PublicAccessBlockConfiguration.BlockPublicAcls,true);
const users=new Map(),db=new Map(),objects=new Map();
let current,checks=0,unavailable=false;
process.env.POOL_ID='test-pool';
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
 case 'AdminGetUserCommand': {
  assert.equal(i.UserPoolId,'test-pool');
  const u=users.get(i.Username);
  if(!u)throw Object.assign(Error(),{name:'UserNotFoundException'});
  return {Username:u.Username,UserAttributes:[...u.UserAttributes,{Name:'sub',Value:u.Username}]};
 }
 case 'AdminDeleteUserCommand':
  assert.equal(i.UserPoolId,'test-pool');
  if(unavailable)throw Error('Cognito outage');
  assert.notEqual(i.Username,process.env.OWNER);
  users.delete(i.Username);return {};
 case 'GetUserCommand':return {UserAttributes:[...current.UserAttributes,{Name:'email_verified',Value:'true'},{Name:'sub',Value:current.Username}]};
 case 'PutObjectCommand':objects.set(i.Key,i.Body);return {};
 case 'GetObjectCommand':return {Body:{transformToByteArray:async()=>objects.get(i.Key)}};
 case 'DeleteObjectsCommand':
  for(const entry of i.Delete.Objects)objects.delete(entry.Key);
  return {};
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
 const resourceForm=new FormData();resourceForm.append('file',new Blob(['lesson']),'lesson.txt');
 const resource=(await call(t,resourceForm)).file.id;
 const {id}=await call(t,{files:[resource],action:'assignment',course,title:'Solve',instructions:'Show your work',skill:'Linear equations',due:'2030-01-01',rubric:[{name:'Steps',max:10}],published:true});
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
 await call(a,{action:'delete-user',id:teacher},400);
 await call(a,{action:'delete-user',id:teacher,replacement:student},400);
 await call(a,{action:'delete-user',id:teacher,replacement:teacher},400);
 const newTeacher=await create('teacher','next@example.test',code);
 const replacement=(await call(a)).users.find(u=>u.email==='next@example.test').id;
 // A second course shares a lesson attachment with the first.
 const details={action:'course',name:'Writing',description:'English',code:'ENG101',teacher};
 await call(a,details);
 await call(a,{...details,code:'eng101'},409);
 const english=(await call(a)).courses.find(c=>c.code==='ENG101').id;
 await call(a,{action:'enroll',course:english,student,enrolled:true});
 const englishAssignment={action:'assignment',files:[resource],course:english,title:'Essay',
   instructions:'Write',skill:'Evidence & reasoning',due:'2030-01-01',rubric:[{name:'Evidence',max:10}],published:true};
 const essay=(await call(t,englishAssignment)).id;
 const essayUpload=new FormData();essayUpload.append('file',new Blob(['draft']),'essay.txt');
 const essayFile=(await call(s,essayUpload)).file.id;
 await call(s,{action:'submit',assignment:essay,files:[essayFile],text:'draft'});
 assert(objects.has(code+'/'+essayFile));
 const gradeId=(await call(t)).submissions.find(x=>x.assignment===essay).id;
 await call(t,{action:'feedback',submission:gradeId,scores:[7],feedback:'Add references'});
 await call(a,{...details,id:english,teacher:replacement,name:'Composition'});
 assert.equal((await call(t)).courses.length,1);
 assert.equal((await call(newTeacher)).courses[0].name,'Composition');
 assert.equal((await call(newTeacher)).submissions[0].scores[0],7);
 await call(newTeacher,{...englishAssignment,id:essay});
 const archive={action:'archive-course',id:english,archived:true};
 await call(t,archive,403);
 await call(a,archive);
 assert.equal((await call(s)).courses.length,1);
 assert.equal((await call(newTeacher)).assignments.length,0);
 await call(newTeacher,null,404,'file='+essayFile);
 await call(s,null,404,'file='+essayFile);
 await call(a,{action:'enroll',course:english,student,enrolled:true},400);
 await call(s,{action:'practice-start',skill:'Evidence & reasoning'},403);
 await call(a,{...archive,archived:false});
 assert.equal((await call(s)).courses.length,2);
 assert.equal(await call(newTeacher,null,200,'file='+essayFile),'draft');
 const deletion={action:'delete-course',id:english,confirmCode:'ENG101'};
 await call(s,deletion,403);
 await call(newTeacher,deletion,403);
 await call(a,{...deletion,confirmCode:'eng101'},400);
 await call(a,{...deletion,confirmCode:undefined},400);
 const accountsBefore=users.size;
 const outcome=await call(a,deletion);
 assert(!outcome.cleanupPending);
 assert.equal(users.size,accountsBefore);
 assert.equal((await call(a)).users.length,4);
 assert.equal((await call(newTeacher)).courses.length,0);
 const after=await call(s);
 assert.equal(after.courses.length,1);
 assert.equal(after.assignments.length,1);
 assert.equal(after.submissions.length,1);
 assert.equal(after.submissions[0].scores[0],8);
 assert(!objects.has(code+'/'+essayFile));
 assert.equal(await call(t,null,200,'file='+file),'example');
 assert.equal(await call(s,null,200,'file='+resource),'lesson');
 await call(a,deletion,404);
 await call(a,{...details,id:english},404);
 await call(a,{action:'delete-user',id:teacher,replacement});
 await call(t,null,401);
 assert.equal((await call(newTeacher)).courses[0].teacher,replacement);
 assert.equal(await call(newTeacher,null,200,'file='+resource),'lesson');
 assert.equal((await call(newTeacher)).submissions[0].scores[0],8);
 const remove={action:'delete-identity',id:teacher,confirmEmail:'t@example.test'};
 await call(newTeacher,remove,403);
 await call(a,{...remove,id:student,confirmEmail:'s@example.test'},403);
 await call(a,{...remove,id:roster.me.id,confirmEmail:process.env.OWNER},403);
 await call(a,{...remove,confirmEmail:'wrong@example.test'},400);
 assert(users.has('t@example.test'));
 await call(null,{role:'teacher',step:'login',email:'t@example.test',code,password:'Example-Only260!'},403,'auth');
 unavailable=true;
 await call(a,remove,503);
 assert((await call(a)).revoked.some(r=>r.id===teacher && r.pending));
 await call(a,{action:'user',role:'teacher',email:'t@example.test',name:'Old'},409);
 unavailable=false;
 await call(a,remove);
 assert(!users.has('t@example.test'));
 await call(a,remove,403);
 await call(a,{action:'delete-user',id:student});
 assert(users.has('s@example.test'));
 await call(s,null,401);
 await call(null,{role:'student',step:'login',email:'s@example.test',code,password:'Example-Only260!'},403,'auth');
 await call(a,{action:'user',role:'student',email:'s@example.test',name:'Readmitted'});
 const restored=await call(null,{role:'student',step:'login',email:'s@example.test',password:'Example-Only260!'},200,'auth');
 assert.equal((await call(restored.token)).submissions.length,0);
 await call(restored.token,{},200,'logout');await call(restored.token,null,401);
 console.log('PASS',checks,'HTTP events through bundled Lambda using SDK substitutes. Template YAML parsed.');
})().catch(e=>{console.error(e);process.exitCode=1});


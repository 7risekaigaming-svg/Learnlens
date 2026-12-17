// Isolated Worker harness. Stub only the trusted identity boundary.
import {Miniflare} from 'miniflare';
import {build} from 'esbuild';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const bundle=await build({stdin:{contents:`
import {GET,POST} from './app/api/portal/route';
export default {fetch(req){return req.method==='GET'?GET(req):POST(req)}}`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',external:['cloudflare:workers'],plugins:[{
 name:'test-auth',setup(b){
 b.onLoad({filter:/runtime\.ts$/},args=>({contents:readFileSync(args.path,'utf8').replace('await getChatGPTUser()','await getChatGPTUser(req)'),loader:'ts'}));
 b.onResolve({filter:/chatgpt-auth$/},()=>({path:'auth',namespace:'test'}));
 b.onLoad({filter:/.*/,namespace:'test'},()=>({contents:"export async function getChatGPTUser(req){const email=req.headers.get('test-identity')||'test@example.test';return {email,userId:email,displayName:'Tester'}}"}))
 }
}]});
const tmp='./.wrangler/check-'+crypto.randomUUID(); const mf=new Miniflare({bindings:{LEARNLENS_OWNER_EMAIL:'test@example.test'},d1Persist:tmp+'/d1',r2Persist:tmp+'/r2',modules:true,script:bundle.outputFiles[0].text,compatibilityDate:'2026-05-15',d1Databases:['DB'],r2Buckets:['BUCKET']});
const tokens={};let n=0;
async function call(role,body,status=200,query='',headers={}){
 const form=body instanceof FormData?new Response(body):null; if(form)headers['content-type']=form.headers.get('content-type'); const r=await mf.dispatchFetch('https://test.example/api/portal'+query,{method:body?'POST':'GET',headers:{'x-portal-session':tokens[role]||'',...headers},body:form?new Uint8Array(await form.arrayBuffer()):JSON.stringify(body)});
 const text=await r.text();
 assert.equal(r.status,status,JSON.stringify(body)+' '+text.slice(0,240));n++;
 return text.startsWith('{')?JSON.parse(text):text;
}
const student='student',teacher='teacher',admin='admin';
try{
 const db=await mf.getD1Database('DB');
 const sql=readFileSync('drizzle/0000_magenta_quasar.sql','utf8').replace(/--[^\n]*/g,'').split(';').map(x=>x.trim()).filter(Boolean);
 for(const statement of sql)await db.prepare(statement).run();
 await call(student,undefined,401,'',{'x-demo-role':'admin'});
 const login=(role,email,password,status=200,mode='demo')=>call('',{role,email,password,mode},status,'?login');
 await login('admin','alex@example.test','Study690',401);
 await login('student','alex@example.test','wrong',401);
 await login('teacher','','',403,'live');
 tokens.student=(await login('student','alex@example.test','Study690')).token;
 tokens.teacher=(await login('teacher','sarah@example.test','Teach690')).token;
 tokens.admin=(await login('admin','taylor@example.test','Admin690')).token;
 const roster=await call(admin);
 assert(!roster.submissions.length&&!roster.attempts.length&&!roster.assignments.length);
 await call(admin,{action:'feedback'},403);
 await call(admin,{action:'ai-draft'},403);
 await call(teacher,{action:'user'},403);
 await call(teacher,{action:'course'},403);
 await call(teacher,{action:'submit'},403);
 await call(student,{action:'purge'},403,'',{'x-demo-role':'admin'});
 const first=await call(student);
 assert(!JSON.stringify(first).includes('Jordan Lee'));
 assert(!JSON.stringify(first).includes('"s2"'));
 await call(student,{action:'user'},403);
 await call(student,{action:'assignment'},403);
 await call(student,{action:'submit',assignment:'a1',text:''},400);
 await call(student,{action:'submit',assignment:'a1',text:'draft only',draft:true});
 assert(!JSON.stringify(await call(teacher)).includes('draft only'));
 await call(student,{action:'practice-start',skill:'Linear equations'},409,'',{'x-workspace-version':'1'});
 function file(name,content){let f=new FormData();f.append('file',new Blob([content]),name);return f}
 await call(student,file('fake.pdf','hello'),400);
 await call(student,file('too.txt','x'.repeat(5242881)),400);
 const id=(await call(student,file('proof.txt','work'))).file.id;
 await call(teacher,undefined,404,'?file='+id);
 await call(student,{action:'submit',assignment:'a1',text:'check my answer',files:[id]});
 assert.equal(await call(teacher,undefined,200,'?file='+id),'work');
 const sub=(await call(teacher)).submissions.find(s=>s.assignment==='a1').id;
 await call(student,{action:'ai-draft',submission:sub},403);
 const draft=await call(teacher,{action:'ai-draft',submission:sub});
 assert.match(draft.text,/Replace the variable/);
 await call(teacher,{action:'feedback',submission:sub,scores:[11,8],feedback:'hi'},400);
 await call(teacher,{action:'feedback',submission:sub,scores:[6,8],feedback:draft.text});
 assert((await call(student)).submissions.some(s=>s.feedback===draft.text));
 const {session}=await call(student,{action:'practice-start',skill:'Linear equations'});
 assert(!session.q.expected&&!session.q.solution);
 await call(student,{action:'hint',session:session.id});
 const answer={action:'answer',session:session.id,answers:['7']};
 assert((await call(student,answer)).result.correct);
 await call(student,answer,400);
 const a=await call(student);
 assert.equal(a.attempts.length,first.attempts.length+1);
 assert.deepEqual(a.submissions.find(x=>x.id===sub).scores,[6,8]);
 await call(admin,{action:'course',name:'Science',code:'S1',description:'Lab',teacher:'t1'});
 await call(admin,{action:'enroll',course:'math',student:'s1',enrolled:false});
 assert(!(await call(student)).assignments.some(x=>x.course==='math'));
 const form={role:'student',name:'Demo Learner',email:'new@example.test',password:'SampleOnly26',mode:'demo'};
 await call('',{...form,role:'admin'},403,'?signup');
 await call('',{...form,password:'short'},400,'?signup');
 await call('',form,201,'?signup');
 await call('',{...form,email:'NEW@example.test'},409,'?signup');
 await login('teacher',form.email,form.password,401);
 await login('student',form.email,'wrong',401);
 tokens.fresh=(await login('student',form.email,form.password)).token;
 const registered=await call('fresh');
 assert.equal(registered.courses.length,0);
 const listing=await call(admin);
 assert(listing.users.find(u=>u.email===form.email).registeredAt);
 assert(!JSON.stringify(listing).includes(form.password)&&!JSON.stringify(listing).includes('hash'));
 await call(admin,{action:'enroll',course:'math',student:registered.me.id,enrolled:true});
 assert.equal((await call('fresh')).courses[0].id,'math');
 await call('',{...form,role:'teacher',email:'coach@example.test'},201,'?signup');
 tokens.coach=(await login('teacher','coach@example.test',form.password)).token;
 const coach=await call('coach');
 assert.equal(coach.courses.length,0);
 await call('coach',{action:'practice-settings',skill:'Linear equations'},403);
 await call(admin,{action:'course',name:'New course',code:'CS2',description:'Training',teacher:coach.me.id});
 assert.equal((await call('coach')).courses[0].code,'CS2');
 await call(admin,{action:'delete-user',id:registered.me.id});
 await login('student',form.email,form.password,401);
 await call('fresh',undefined,403);
 const live={'x-portal-session':(await login('admin','','',200,'live')).token};
 assert((await call(admin,undefined,200,'',live)).bootstrap);
 await call(admin,{action:'classroom'},200,'',live);
 await call(admin,{action:'user',role:'teacher',name:'T',email:'t@example.test'},200,'',live);
 const classroom=await call(student,undefined,200,'',live);
 assert.equal(classroom.me.role,'admin');assert.equal(classroom.users.length,2);
 assert((await db.prepare('SELECT COUNT(*) n FROM ll_audit').first()).n>=8);
 for(const role of ['student','teacher']){
  const email=role+'@campus.test';
  const identity={'test-identity':email};
  const registration={role,email,name:'Live '+role,mode:'live',code:classroom.joinCode};
  await call('',{role:'admin',mode:'live'},403,'?login',identity);
  await call('',{...registration,role:'admin'},403,'?signup',identity);
  await call('',{...registration,email:'another@example.test'},403,'?signup',identity);
  await call('',{...registration,code:'wrong'},404,'?signup',identity);
  await call('',registration,201,'?signup',identity);
  await call('',registration,409,'?signup',identity);
  const auth=await call('',{mode:'live',role},200,'?login',identity);
  const profile=await call('',undefined,200,'',{...identity,'x-portal-session':auth.token});
  assert.equal(profile.me.email,email);assert.equal(profile.courses.length,0);
  assert((await call(admin,undefined,200,'',live)).users.some(u=>u.email===email&&u.registeredAt));
 }
 await login('student','','',403,'live');
 await call(student,{},200,'?logout');
 await call(student,undefined,401);
 await db.prepare('UPDATE ll_logins SET expires=0 WHERE token=?').bind(tokens.teacher).run();
 await call(teacher,undefined,401);
 console.log('PASS',n,'HTTP checks with isolated D1 and R2');
}finally{await mf.dispose()}

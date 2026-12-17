import {Miniflare} from 'miniflare';
import {readdirSync,readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const dir='.wrangler/release-'+crypto.randomUUID();
const mf=new Miniflare({modulesRoot:'dist/server',modules:['index.js',...readdirSync('dist/server',{recursive:true}).filter(p=>p.endsWith('.js')&&p!=='index.js')].map(p=>({type:'ESModule',path:'dist/server/'+p})),compatibilityFlags:['nodejs_compat'],compatibilityDate:'2026-05-15',d1Persist:dir+'/db',r2Persist:dir+'/r2',d1Databases:['DB'],r2Buckets:['BUCKET']});
try{
 const db=await mf.getD1Database('DB');
 for(const s of readFileSync('drizzle/0000_magenta_quasar.sql','utf8').replace(/--[^\n]*/g,'').split(';').map(x=>x.trim()).filter(Boolean))await db.prepare(s).run();
 const headers={'oai-authenticated-user-id':'test','oai-authenticated-user-email':'demo@example.test','x-learnlens-mode':'demo'};
 const base='https://learnlens.example';
 const res=await mf.dispatchFetch(base+'/',{headers});
 const html=await res.text();
 assert.equal(res.status,200,html.slice(0,180));
 assert.match(html,/Choose your role/);assert.match(html,/Sign up/);
 const fail=await mf.dispatchFetch(base+'/api/portal');
 assert.equal(fail.status,401);
 const blocked=await mf.dispatchFetch(base+'/api/portal',{headers});assert.equal(blocked.status,401);
 const login=await mf.dispatchFetch(base+'/api/portal?login',{headers:{...headers,'content-type':'application/json'},method:'POST',body:JSON.stringify({role:'student',mode:'demo',email:'alex@example.test',password:'Study690'})});
 assert.equal(login.status,200);
 headers['x-portal-session']=(await login.json()).token;
 const r=await mf.dispatchFetch(base+'/api/portal',{headers});
 const data=await r.json();
 assert.equal(data.me.role,'student');
 console.log('PASS built Worker: page, anonymous rejection, sample dashboard');
}finally{await mf.dispose()}

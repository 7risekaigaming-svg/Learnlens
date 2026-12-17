import test from 'node:test';
import assert from 'node:assert/strict';
import {coach,draft} from '../app/coach.ts';
import {seed,exercise,profile,skills} from '../app/model.ts';
test('No mastery estimate with fewer than three unassisted attempts',()=>{
 const d=seed();d.attempts[0].hinted=d.attempts[1].hinted=true;
 assert.equal(profile(d,'s1')[0].mastery,null);
});
test('Equation has a hint and a correct answer',()=>{
 const q=exercise(skills[0],1,0);
 assert.equal(q.expected[0],'3');assert(q.hint&&q.solution);
});
test('Inquiry has a three-part response',()=>assert.equal(exercise(skills[2],1,2).steps.length,3));
for(const [index,queries] of [['balance both sides','divide coefficient','check my answer'],['thesis','proof sources','connect evidence to my claim because reasoning'],['change hours','measure growth','keep same']].entries()){
 test('Coach topic routing for '+skills[index],()=>queries.forEach((q,i)=>assert.equal(coach(index,q).choice,i)));
}
test('Provider gets only curated instructional content',async()=>{
 let body;
 const r=await draft(coach(0,'check my answer for Alice'),{LLM_URL:'https://test.invalid',LLM_KEY:'fake',LLM_MODEL:'demo'},async(_,options)=>{body=options.body;return Response.json({choices:[{message:{content:'Try another example.'}}]})});
 assert(!body.includes('Alice'));assert.equal(r.text,'Try another example.');
});
test('Outage returns a usable local draft',async()=>{
 const r=await draft(coach(0,'verify'),{LLM_URL:'https://test.invalid',LLM_KEY:'fake',LLM_MODEL:'demo'},async()=>{throw Error()});
 assert.match(r.source,/Local AI/);
});


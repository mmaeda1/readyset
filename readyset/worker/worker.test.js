import test from 'node:test'
import assert from 'node:assert/strict'
import worker from './src/index.js'
import { slots } from './src/prompt.js'
import { pause } from './src/schema.js'

const origin='http://localhost:8080'
const input={sport:'Volleyball',minutes:10,readiness:['Heavy legs']}
const plan=m=>({
  warmup_name:'Warm-up', summary:'Prepare for play.', coaching_cue:'Move smoothly.',
  skip_today:'Avoid maximal effort.',
  drills:slots[m].map(n=>({name:'March',focus:'Rhythm',instructions:'March gently.',duration_or_reps:n+' sec'}))
})
async function run({data=input,raw,output=plan(10),allowed=true,method='POST',headers={},throws=false}={}) {
  let calls=0
  const req=new Request('https://example.com/api/generate',{method,
    headers:{Origin:origin,'Content-Type':'application/json',...headers},
    body:method==='POST'?raw??JSON.stringify(data):undefined})
  const res=await worker.fetch(req,{ALLOWED_ORIGIN:origin,LIMITER:{limit:()=>({success:allowed})},
    AI:{run:async()=>{calls++; if(throws) throw Error('private'); return {response:output}}}})
  return {res,calls}
}
for (const minutes of [5,10,15]) test('valid '+minutes,async()=>{
  const output=plan(minutes)
  const {res}=await run({data:{...input,minutes},output:minutes===5?JSON.stringify(output):output})
  assert.equal(res.status,200)
  assert.deepEqual(await res.json(),output)
})
for(const [name,opts,status] of [
  ['origin',{headers:{Origin:origin+'.evil'}},403],
  ['preflight',{method:'OPTIONS'},204],['method',{method:'GET'},405],
  ['type',{headers:{'Content-Type':'text/plain'}},415],
  ['oversize',{raw:'a'.repeat(2049)},413],['bad JSON',{raw:'{'},400],
  ['time',{data:{...input,minutes:7}},400],['tags',{data:{...input,readiness:['unknown']}},400],
  ['notes',{data:{...input,notes:'a'.repeat(251)}},400],
  ['limit',{allowed:false},429],['warning',{data:{...input,notes:'sharp pain'}},200]
]) test(name,async()=>{
  const {res,calls}=await run(opts)
  assert.equal(res.status,status)
  assert.equal(calls,0)
  assert.equal(res.headers.get('Access-Control-Allow-Origin'),status===403?null:origin)
  if(status===200) assert.deepEqual(await res.json(),pause)
})
const bad=plan(10)
bad.drills[0].duration_or_reps='1 sec'
for(const [name,opts] of Object.entries({
  timing:{output:bad},extra:{output:{...plan(10),extra:true}},
  empty:{output:{...plan(10),drills:[]}},malformed:{output:'oops'},outage:{throws:true}
})) test(name,async()=>{
  const {res}=await run(opts)
  assert.equal(res.status,503)
  assert.match((await res.json()).error,/Demo Mode/)
})

import { prompt, slots } from './prompt.js'
import { parsePlan, pause, schema } from './schema.js'

const sports = ['Volleyball','Ultimate Frisbee','Lacrosse','Hiking']
const tags = ['Heavy legs','Tight shoulders','Low sleep','High energy',
  'Sore knees','Sore ankles','Tight hips','Feeling good']

async function readInput(req) {
  const reader = req.body.getReader()
  const buffer = new Uint8Array(2048)
  let size = 0
  while (true) {
    const {done,value} = await reader.read()
    if (done) break
    if (size + value.length > buffer.length) {
      void reader.cancel().catch(()=>{})
      throw new RangeError()
    }
    buffer.set(value,size)
    size += value.length
  }
  const data = JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(buffer.subarray(0,size)))
  const {sport,minutes,readiness,notes=''} = data
  if (Object.keys(data).some(k=>!['sport','minutes','readiness','notes'].includes(k)) ||
      !sports.includes(sport) || !Number.isInteger(minutes) || !Object.hasOwn(slots,minutes) ||
      !Array.isArray(readiness) || readiness.length > tags.length ||
      new Set(readiness).size !== readiness.length || !readiness.every(t=>tags.includes(t)) ||
      typeof notes !== 'string' || notes.length > 250) throw Error('Invalid input')
  return {sport,minutes,readiness,notes:notes.trim()}
}

async function generate(env,input) {
  let timer
  const times = slots[input.minutes]
  const keys = times.map((_,i) => 'drill_' + (i+1))
  const drill = {type:'object', properties:{name:{type:'string'},focus:{type:'string'},instructions:{type:'string'}}, required:['name','focus','instructions'], additionalProperties:false}
  const format = structuredClone(schema)
  format.properties.drills = {type:'object', properties:Object.fromEntries(keys.map(key=>[key,drill])), required:keys, additionalProperties:false}
  const guide = prompt(input.minutes).replace(/Use exactly[\s\S]*?Include transitions/, 'Supply a drills object with keys ' + keys.join(', ') + ' in order. Timing is assigned by the server. Include transitions').replace('drills []','placeholder drills for the required fields')
  const hint = ' Include at least two drills rehearsing specific movements from ' + input.sport + ' within the stated limits.'
  try {
    const result = await Promise.race([
      env.AI.run('@cf/meta/llama-3.3-70b-instruct-fp8-fast',{
        messages:[
          {role:'system',content:guide + hint},
          {role:'user',content:JSON.stringify(input)}
        ],
        response_format:{type:'json_schema',json_schema:JSON.parse(JSON.stringify(format,(k,v)=>['pattern','minLength','maxLength','minItems','maxItems'].includes(k)?undefined:v))},
        max_tokens:1600, temperature:0.2
      }),
      new Promise((_,reject)=>{
        timer=setTimeout(()=>reject(Error('Timeout')),25000)
      })
    ])
    const plan = typeof result.response === 'string' ? JSON.parse(result.response) : result.response
    if (plan.warmup_name === pause.warmup_name) return pause
    if (!Array.isArray(plan.drills)) {
      plan.drills = keys.map((key,i)=>({ ...plan.drills[key], duration_or_reps:times[i]+' sec' }))
    }
    return parsePlan(plan,input.minutes)
  } finally {
    clearTimeout(timer)
  }
}

export default {
  async fetch(req,env) {
    const origin = req.headers.get('Origin')
    const headers = {'Vary':'Origin','Cache-Control':'no-store'}
    const fail = (status,error,extra={}) =>
      Response.json({error},{status,headers:{...headers,...extra}})
    if (new URL(req.url).pathname !== '/api/generate') return fail(404,'Unknown route.')
    if (!origin || origin === 'null' || origin !== env.ALLOWED_ORIGIN)
      return fail(403,'Origin denied.')
    headers['Access-Control-Allow-Origin'] = origin
    if (req.method === 'OPTIONS') return new Response(null,{status:204,headers:{
      ...headers,'Access-Control-Allow-Methods':'POST',
      'Access-Control-Allow-Headers':'Content-Type','Access-Control-Max-Age':'600'
    }})
    if (req.method !== 'POST') return fail(405,'POST required.',{Allow:'POST, OPTIONS'})
    if (req.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json')
      return fail(415,'Send application/json.')
    let input
    try {
      input = await readInput(req)
    } catch (e) {
      return e instanceof RangeError ? fail(413,'Request too large.') : fail(400,'Check your session inputs.')
    }
    // Conservative early stop for common warning phrases. This is not medical screening.
    if (/sharp pain|acute injury|significant swelling|severe pain|instability|giving way|(?:cannot|can't|can’t|unable to) (?:bear weight|walk)/i.test(input.notes))
      return Response.json(pause,{headers})
    try {
      const key = req.headers.get('CF-Connecting-IP') || 'unknown'
      const {success} = await env.LIMITER.limit({key})
      if (!success) return fail(429,'Try again in one minute or use Demo Mode.',{'Retry-After':'60'})
      return Response.json(await generate(env,input),{headers})
    } catch (error) { console.error('Generation failed', error.name, error.message.match(/^[0-9]{3,5}|Invalid schedule|Invalid plan|Timeout|binding|rate limit|schema|quota|capacity|permission|model|agreement|pattern|unsupported|terms|authorized|limit is not a function/gi)?.slice(0,8) || 'unknown')
      return fail(503,'A verified plan is unavailable. Try Demo Mode or retry later.')
    }
  }
}

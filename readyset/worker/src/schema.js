import { slots } from './prompt.js'

const str = maxLength => ({ type:'string', minLength:1, maxLength })
const obj = properties => ({
  type:'object', properties, required:Object.keys(properties), additionalProperties:false
})
export const schema = obj({
  warmup_name:str(70), summary:str(240),
  drills:{ type:'array', minItems:0, maxItems:8, items:obj({
    name:str(70), duration_or_reps:{...str(7), pattern:'^[1-9][0-9]{0,2} sec$'},
    focus:str(60), instructions:str(300)
  }) },
  coaching_cue:str(160), skip_today:str(200)
})

export const pause = {
  warmup_name:'Pause Your Session',
  summary:'Stop this activity and seek appropriate medical evaluation before resuming.',
  drills:[], coaching_cue:'Do not push through pain.',
  skip_today:'Skip the planned sports or hiking session.'
}

// Validate every keyword used in this small schema independently of AI JSON mode.
function matches(value, rule) {
  if (rule.type === 'string') return typeof value === 'string' &&
    value.trim().length >= rule.minLength && value.length <= rule.maxLength &&
    (!rule.pattern || new RegExp(rule.pattern).test(value))
  if (rule.type === 'array') return Array.isArray(value) &&
    value.length >= rule.minItems && value.length <= rule.maxItems &&
    value.every(item => matches(item, rule.items))
  return value !== null && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).length === rule.required.length &&
    rule.required.every(k => Object.hasOwn(value,k) && matches(value[k],rule.properties[k]))
}

export function parsePlan(raw, minutes) {
  const plan = typeof raw === 'string' ? JSON.parse(raw) : raw
  if (!matches(plan,schema)) throw Error('Invalid plan')
  if (plan.warmup_name === pause.warmup_name) {
    if (plan.drills.length) throw Error('Conflicting safety response')
    return pause
  }
  if (plan.drills.length !== slots[minutes].length ||
      plan.drills.reduce((total,d)=>total+parseInt(d.duration_or_reps,10),0) !== minutes*60)
    throw Error('Invalid schedule')
  return plan
}

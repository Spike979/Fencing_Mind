import { preferredVariant, prerequisitesFor } from './warmup-assessment.ts'
import { automaticPreparation, currentId, factoryStep, insertPlanExercises, inspectPlan, sourceId, stepName, weaponNeeded, type Occurrence, type Plan } from './warmup-plan.ts'

// Keep every deliberate selection, including different doses of one technique.
// Only shared prerequisites are deduplicated. PRE is placed by the editor.
export function selectionCandidate(plan:Plan,selected:Occurrence[]){
  const prior=new Set(plan.kroki.map(s=>currentId(sourceId(s))))
  const requested=selected.map(s=>currentId(sourceId(s)))
  const extras:Occurrence[]=[]
  const visiting=new Set<string>()
  function resolve(s:Occurrence){
    const id=currentId(sourceId(s))
    if(visiting.has(id))throw Error('Sprawdź kolejność wymaganych ćwiczeń.')
    visiting.add(id)
    for(const group of prerequisitesFor(id,weaponNeeded(plan,s))){
      if(group.includes('PRE')||group.some(k=>prior.has(k)||requested.includes(k)))continue
      const step=factoryStep(preferredVariant(plan,group))
      resolve(step)
      prior.add(step.id)
      extras.push(step)
    }
    visiting.delete(id)
  }
  selected.forEach(resolve)
  const candidate=insertPlanExercises(plan,[...extras,...selected])
  const after=inspectPlan(candidate)
  // An unavailable or uncertain prerequisite must not prevent a manual
  // selection from being retained as a draft.
  if(extras.length&&(after.uncertain||after.blocking.length)){
    return {candidate:insertPlanExercises(plan,selected),extras:[]}
  }
  return {candidate,extras}
}

// Keep the two actions separate, including when a stale selection is replayed.
export function previewSuggestions(plan:Plan, selected:readonly string[], variants:readonly string[]=[]){
  return simulate(plan,selected,variants,false)
}
export function previewOptional(plan:Plan, selected:readonly string[]){
  return simulate(plan,selected,[],true)
}
function simulate(plan:Plan, selected:readonly string[], variants:readonly string[],optional:boolean){
  const before=inspectPlan(plan)
  const unchanged=(error='')=>({plan,added:[] as Occurrence[],moved:[] as Occurrence[],delta:0,after:before,error})
  if(plan.rodzaj==='mental'||(before.urgent&&(optional||!before.canRepair)))return unchanged('Najpierw rozwiąż problem w planie.')
  if(before.uncertain)return unchanged('Nie znam pełnego obciążenia. Sprawdź szybkie próby i dodaj ćwiczenia ręcznie.')
  const moved=plan.kroki.filter(s=>before.moves.includes(s.uid))
  const locked=moved.find(s=>s.blokada)
  if(locked)return unchanged('Odblokuj ćwiczenie „'+stepName(locked)+'”, aby je przesunąć.')
  // One choice per unresolved function, independent of the order of selection.
  const pool=optional?before.assessment.extras:before.exercises
  const requested=pool.flatMap(({ids})=>{
    const chosen=selected.find(id=>ids.includes(id))
    return chosen?[chosen]:before.urgent?[variants.find(id=>ids.includes(id))??ids[0]]:[]
  })
  const seen=new Set(plan.kroki.map(s=>currentId(sourceId(s))))
  const additions:Occurrence[]=[]
  function include(id:string){
    if(seen.has(id))return
    const step=id==='PRE'?automaticPreparation():factoryStep(id)
    for(const group of prerequisitesFor(id,weaponNeeded(plan,step))){
      if(group.some(k=>seen.has(k)))continue
      include(requested.find(k=>group.includes(k))??variants.find(k=>group.includes(k))??preferredVariant(plan,group))
    }
    seen.add(id)
    additions.push(step)
  }
  requested.forEach(include)
  if(!additions.length&&!moved.length)return unchanged()
  const stable=plan.kroki.filter(s=>!before.moves.includes(s.uid))
  const next=insertPlanExercises({...plan,kroki:stable},[...additions,...moved])
  const after=inspectPlan(next)
  const problem=after.conflicts[0]
  if(problem||after.urgent)return unchanged(problem??'Sprawdź kolejność i wymagania ćwiczeń.')
  const added=next.kroki.filter(s=>additions.includes(s))
  return {plan:next,added,moved,delta:after.time.seconds-before.time.seconds,after,error:''}
}

import 'fake-indexeddb/auto'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { previewSuggestions } from '../src/modules/warmup-additions.ts'
import { type Plan, defaultCopy, factoryStep, inspectPlan, newFreePlan, planTime, savePlan, validateWarmup, withPlanConditions } from '../src/modules/warmup-plan.ts'
import { readWarmup, writeWarmup, exportBackup, importBackup } from '../src/data/db.ts'

const addSuggestedExercise=(p:Plan,id:string)=>previewSuggestions(p,[id]).plan
const plan=(...ids:string[])=>({...newFreePlan(),kroki:ids.map(factoryStep)})
test('R07.3A — wspólna sugestia hamowania, wariant, czas i ponowna analiza',()=>{
  const p=plan('F02','F04','F08')
  const tips=inspectPlan(p).exercises.filter(t=>t.ids.includes('F06'))
  assert.deepEqual(tips.map(t=>t.ids),[['F06','STOP']])
  const q=addSuggestedExercise(p,'STOP')
  assert.deepEqual(q.kroki.map(k=>k.id),['F02','STOP','F04','F08'])
  assert.equal(planTime(q).seconds-planTime(p).seconds,40)
  assert.ok(!inspectPlan(q).exercises.some(t=>t.ids.includes('F06')))
  assert.equal(addSuggestedExercise(q,'F06'),q)
  assert.equal(p.kroki.length,3)
})
test('R07.3A — wspólne przygotowanie broni, bez automatycznych dodatków',()=>{
  const p=plan('W11','W12','W13')
  const tips=inspectPlan(p).exercises.flatMap(t=>t.ids)
  assert.deepEqual(tips,['W10'])
  assert.deepEqual(previewSuggestions(p,['W10']).added.map(s=>s.id),['PRE','W10'])
  assert.equal(p.kroki.length,3)
  const q=addSuggestedExercise(p,'W10')
  assert.deepEqual(q.kroki.map(s=>s.id),['PRE','W10','W11','W12','W13'])
  assert.equal(inspectPlan(q).exercises.filter(t=>t.ids.includes('PRE')).length,0)
})
test('R07.3A — niepełny zapis, eksport, import, edycja i usunięcie ostrzeżenia',async()=>{
  const p=plan('F04')
  assert.ok(inspectPlan(p).suggestions.length)
  assert.deepEqual(inspectPlan(p).saveErrors,[])
  await writeWarmup(savePlan(defaultCopy(),p))
  const backup=await exportBackup()
  await writeWarmup(defaultCopy())
  await importBackup(backup)
  const loaded=await readWarmup()
  assert.deepEqual(loaded.plany[0],p)
  const q=['STOP','M01','T2','A01','F02','W12'].reduce(addSuggestedExercise,loaded.plany[0])
  assert.deepEqual(inspectPlan(q).suggestions,['To krótka wersja.']) // E.2A L05
  await writeWarmup(savePlan(loaded,q))
  assert.deepEqual(inspectPlan((await readWarmup()).plany[0]).suggestions,['To krótka wersja.'])
  assert.deepEqual(inspectPlan({...plan('G04','M01','TWO'),tylko_wybrane:true}).suggestions,[])
})
test('R07.3A — czas i dawka nie blokują zapisu, sprzęt do sprawdzenia przed startem, uszkodzony krok odrzucony',()=>{
  const p=plan('F08')
  p.kroki[0].serie=2
  validateWarmup(savePlan(defaultCopy(),p))
  const missing=withPlanConditions(plan('W10'),{szpada:false,ściana:true,partnerka:true})
  assert.ok(inspectPlan(missing).blocking.length)
  validateWarmup(savePlan(defaultCopy(),missing))
  p.kroki[0].czas_s=1
  assert.throws(()=>validateWarmup(savePlan(defaultCopy(),p)))
})

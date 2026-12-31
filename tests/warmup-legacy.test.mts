import 'fake-indexeddb/auto'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import example from '../docs/R07B_v1.0/Testy/Kopia_przyklad.json' with { type: 'json' }
import { exportBackup, importBackup, readWarmup, writeWarmup } from '../src/data/db.ts'
import { canUpdatePlan, customStep, duplicatePlan, isFavorite, legacy as old, newFreePlan, pauseExercise, planConditions, planTime, savePlan, stepEvents, updatedPlanCopy, withPlanConditions, defaultCopy, inspectPlan, planSummary, stepName, toggleFavorite, validateWarmup } from '../src/modules/warmup-plan.ts'

test('R07.3 — odczyt, ulubione i kopia zachowują oba stare kroki G03 i G08 wraz z parametrami', async () => {
  const legacy = structuredClone(example)
  const steps = legacy.plany[0].kroki
  steps.splice(2, 0,
    { ...steps[1], uid: 'user.legacy.G03', id: 'G03', czas_s: 55, blokada: true, przerwa_po_s: 10 },
    { ...steps[1], uid: 'user.legacy.G08', id: 'G08', czas_s: 55, serie: 2 },
  )
  const original = structuredClone(legacy.plany)
  await writeWarmup(validateWarmup(legacy))
  const loaded = await readWarmup()
  assert.ok(loaded)
  const plan = loaded.plany[0]
  for (const step of plan.kroki.slice(2, 4)) assert.match(stepName(step), /odstawno-dostawn/i)
  inspectPlan(plan)
  planSummary(plan)
  assert.deepEqual(loaded.plany, original)
  await writeWarmup(toggleFavorite(loaded, plan.id))
  const backup = await exportBackup()
  assert.deepEqual(backup.data.warmup?.plany, original)
  await writeWarmup(defaultCopy())
  await importBackup(backup)
  assert.deepEqual((await readWarmup())?.plany, original)
})

test('R07.3 — kopia po porównaniu, własna dawka, sprzęt i wycofanie wadliwego importu',async()=>{
  const plan=withPlanConditions(newFreePlan(),{szpada:false,ściana:true,partnerka:false})
  const base=example.plany[0].kroki[1]
  const own=customStep({...pauseExercise(60),nazwa:'Własne kroki',kategoria:'Rozgrzanie',powtórzenia:'Moja dawka, 3 kroki',kontrola:'sprawdzono na treningu'})
  plan.kroki=[{...base,id:'G03',czas_s:55,blokada:true,przerwa_po_s:10},{...base,uid:'user.legacy08',id:'G08',czas_s:55,serie:3},own]
  const initial=savePlan(defaultCopy(),plan)
  initial.ustawienia.ulubione=['G03']
  await writeWarmup(initial)
  const copy=await readWarmup(),before=structuredClone(copy)
  assert.equal(planTime(plan).seconds,290)
  assert.ok(isFavorite(copy,'G08'))
  assert.deepEqual(toggleFavorite(copy,'G08').ustawienia.ulubione,[])
  assert.deepEqual(stepEvents(plan.kroki[0]),old.bloki.G03.zdarzenia)
  assert.deepEqual(stepEvents(plan.kroki[1]),old.bloki.G08.zdarzenia)
  assert.ok(canUpdatePlan(plan))
  const plain=duplicatePlan(plan),draft=updatedPlanCopy(copy.plany[0])
  assert.deepEqual(plain.kroki.map(s=>s.id),['G03','G08',own.id])
  assert.deepEqual(draft.kroki.map(s=>s.id),['G08','G08',own.id])
  assert.deepEqual(draft.kroki.map(s=>s.czas_s),[44,44,60])
  assert.equal(planTime(draft).seconds,246)
  assert.equal(draft.kroki[0].blokada,true)
  assert.deepEqual(draft.kroki[2].migawka,own.migawka)
  assert.deepEqual(planConditions(draft),planConditions(plan))
  assert.ok(!canUpdatePlan(draft))
  assert.deepEqual(copy,before)
  assert.deepEqual(await readWarmup(),before)
  const next=savePlan(copy,draft)
  assert.equal(next.plany.length,2)
  assert.deepEqual(next.plany[0],before.plany[0])
  await writeWarmup(next)
  const backup=await exportBackup()
  await writeWarmup(defaultCopy())
  await importBackup(backup)
  const damaged=structuredClone(backup)
  damaged.data.warmup!.plany[1].kroki[0].czas_s=55
  await assert.rejects(importBackup(damaged))
  assert.deepEqual(await readWarmup(),next)
})

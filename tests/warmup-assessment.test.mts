import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import map from '../docs/R07.3B_v1.0/01_mapa_48.json' with {type:'json'}
import rules from '../docs/R07.3B_v1.0/02_reguly.json' with {type:'json'}
import cases from '../docs/R07.3B_v1.0/03_przypadki.json' with {type:'json'}
import { previewSuggestions } from '../src/modules/warmup-additions.ts'
import { needsPurpose } from '../src/modules/warmup-assessment.ts'
import { catalog, customStep, defaultCopy, factoryStep, inspectPlan, legacy, newFreePlan, newPlan, pauseExercise, physicalIds, planConditions, planOrderProblems, savePlan, validateWarmup, withPlanConditions, withPurpose, type Exercise, type Plan } from '../src/modules/warmup-plan.ts'

const selectable=Object.keys(map).filter(k=>map[k].do_wyboru)
const draft=(ids:string,profile='full_weapon'):Plan=>({...newFreePlan(),szablon:profile,rodzaj:catalog.programy[profile].rodzaj,kroki:ids?ids.split(' ').map(factoryStep):[]})
const custom=(extra:Partial<Exercise>={})=>customStep({...pauseExercise(60),okna:[{od_ms:10000,do_ms:50000,rola:'ruch'}],nazwa:'Trucht',kategoria:'Rozgrzanie',powtórzenia:'własna dawka',kontrola:'sprawdzono na treningu',...extra})
const ids=(p:Plan)=>p.kroki.map(k=>k.id).join(' ')
const four='G01 G07 M04 A01',base='G07 M01 A01 F02 F06 F08',ok=base+' PRE W10 W12'

test('R07.3B • integralność 48 rekordów i 45 wyborów w 28 rodzinach',()=>{
  const data=readFileSync('docs/R07_3_Pakiet_Wdrozeniowy_v1.1/R07_3_Dane_v1.1.json')
  assert.equal(createHash('sha256').update(data).digest('hex'),rules.sha256_bazy)
  assert.deepEqual(Object.keys(map).sort(),Object.keys(catalog.r07_3.bloki_ruchowe).sort())
  assert.equal(Object.keys(map).length,48)
  assert.equal(selectable.length,45)
  assert.equal(Object.keys(catalog.r07_3.karty).length,28)
  for(const [id,m] of Object.entries(map)){
    const b=catalog.bloki[id]
    assert.deepEqual([m.nazwa,m.czas_z_komendami_s,m.dawka,m.wypady,m.nowy_id],[b.nazwa,b.czas_s,catalog.r07_3.bloki_ruchowe[id].dawka,b.obciążenie_wypadami,factoryStep(id).id],id)
    assert.equal(m.do_wyboru,!['K01','K03','G03'].includes(id))
  }
  for(const key of physicalIds){
    const p=newPlan(key),v=inspectPlan(p)
    assert.deepEqual(v.blocking,[],key)
    assert.equal(v.warning,false,key)
    assert.equal(v.time.seconds,catalog.programy[key].czas_s)
    assert.equal(catalog.programy[key].limit_wypadów,rules.cele[key].limit)
  }
})
for(const c of cases)test('R07.3B • '+c.test+' '+c.nazwa,()=>{
  const o=c.opcje
  const p=['mind','reset'].includes(c.profil)?newPlan(c.profil):draft('',c.profil)
  p.kroki=c.kroki.map(k=>k==='G03'?{...factoryStep('G08'),id:k,wersja:'R07B-1.0',czas_s:legacy.bloki.G03.czas_s}:k==='CUSTOM'?custom({wypady:null}):factoryStep(k))
  if(o.part)p.tylko_wybrane=true
  if(o.custom_load||o.custom_speed||o.unknown)p.kroki.push(custom({wypady:o.unknown?null:o.custom_load??0,serie_szybkie:o.custom_speed??0,kategoria:'Praca ręki i dystans'}))
  const report=inspectPlan(p,{...planConditions(p),szpada:o.gear??true})
  const result={...report.assessment,wypady:report.lunges,serie:report.speed}
  // E.2A replaces B33–39 quota/verification locks with E05 and U02.
  for(const [k,v] of Object.entries(c.sprawdź)){
    if(k==='kontrole'&&c.test>=33&&c.test<=39){
      assert.deepEqual(result.kontrole,[])
      assert.equal(report.flags[c.test<38?'E05':'U02'],c.test<38?1:4)
      assert.deepEqual(report.blocking,[])
    }else assert.deepEqual(result[k],v,k)
  }
})
test('R07.3B • 10 125 kombinacji w pięciu profilach',()=>{
  let count=0
  for(const profile of physicalIds)for(const first of selectable)for(const second of ['',...selectable]){
    if(second===first)continue
    const p=draft((first+' '+second).trim(),profile)
    const {assessment:{karty,kontrole},speed,urgent}=inspectPlan(p)
    assert.ok(karty.length<=3&&new Set(karty).size===karty.length)
    assert.ok(karty.every(k=>selectable.includes(k)&&k!==first&&k!==second&&!map[k].wypady))
    assert.ok(!(speed&&karty.includes('F08')))
    assert.ok(!((kontrole.length||urgent)&&karty.length))
    count++
  }
  assert.equal(count,10125)
})
function permutations(values:string[]):string[][]{
  return values.length?values.flatMap(v=>permutations(values.filter(k=>k!==v)).map(t=>[v,...t])):[[]]
}
test('R07.3B • osiem kosztów ze wszystkimi permutacjami, ponowienie i usuwanie',()=>{
  for(const [src,selection,cost] of [[four,'M01 F02 F06',156],[four,'M01',50],[four,'F08',145],[four,'W12',123],['W12','W10',77],[four,'F08 TWO STOP',124],[base,'W12',123],[ok,'W12',0]] as const){
    for(const order of permutations(selection.split(' '))){
      const p=draft(src),v=previewSuggestions(p,order)
      assert.equal(v.error,'',order.join())
      assert.equal(v.delta,cost,order.join())
      assert.equal(new Set(v.added.map(k=>k.id)).size,v.added.length)
      assert.deepEqual(planOrderProblems(v.plan),[])
      assert.equal(ids(p),src)
      assert.equal(previewSuggestions(v.plan,order).plan,v.plan)
    }
  }
  const v=previewSuggestions(draft(four),['F06','F02','M01'])
  assert.equal(v.after.time.seconds,597)
  assert.deepEqual(v.after.assessment.karty,['F08','W12'])
  assert.deepEqual(inspectPlan({...v.plan,kroki:v.plan.kroki.filter(s=>s.id!=='M01')}).assessment.karty,['M01','F08','W12'])
  assert.equal(ids(previewSuggestions(draft('W12'),[]).plan),'PRE W10 W12')
  assert.equal(ids(previewSuggestions(draft('N01'),[]).plan),'F06 F04 PRE W10 N02 N01')
  assert.equal(ids(previewSuggestions(draft(four),['F08'],['TWO','STOP']).plan),four+' TWO STOP F08')
})
test('R07.3B • przesunięcie, blokada, przerwa, celowe powtórzenie i przeciążenie',()=>{
  const p=draft('F02 F02 F08 F06'),step=p.kroki[3]
  step.przerwa_po_s=24
  const v=previewSuggestions(p,[])
  assert.equal(v.delta,0)
  assert.equal(ids(v.plan),'F02 F02 F06 F08')
  assert.equal(v.plan.kroki[2],step)
  step.blokada=true
  assert.match(previewSuggestions(p,[]).error,/Odblokuj/)
  const q=draft('F05 F05 F05')
  // E.2A E06: review the dense series, allow prerequisite repair.
  assert.equal(previewSuggestions(q,[]).after.flags.E06,4)
  assert.equal(previewSuggestions(q,[]).error,'')
  assert.ok(previewSuggestions(withPlanConditions(draft('W12'),{...planConditions(p),szpada:false}),[]).error)
})
test('R07.3B • cel i wycinek, starszy zapis, opcjonalne wskazówki i własne funkcje',()=>{
  const p=draft('G07')
  delete p.cel_potwierdzony
  assert.ok(needsPurpose(p)&&inspectPlan(p).warning)
  const part=withPurpose(withPurpose(p,'dogrzewanie','re5'),'wybrane')
  assert.equal(part.szablon,'re5')
  assert.equal(inspectPlan(part).flags.E10,4) // E.2A: a fragment keeps re5 exposure checks.
  assert.equal(inspectPlan(draft(ok)).warning,false)
  const q=draft('')
  q.kroki=[custom()]
  assert.ok(inspectPlan(q).assessment.braki.includes('start'))
  // Keep the intended incomparable/short dose below the shortest step variant.
  q.kroki=[custom({funkcja:'step',okna:[{od_ms:10000,do_ms:25000,rola:'ruch'}]}),factoryStep('F06'),factoryStep('F08')]
  const v=inspectPlan(q)
  assert.ok(!v.assessment.braki.includes('step')&&v.assessment.uwagi.includes('dawka'))
  assert.ok(v.assessment.kontrole.includes('F08<F02/TWO'))
  validateWarmup(savePlan(savePlan(defaultCopy(),part),q))
  assert.equal(needsPurpose(p),true)
})

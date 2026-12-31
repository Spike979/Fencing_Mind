import 'fake-indexeddb/auto'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {admission,presentCount,simulateChange,type Change} from '../src/modules/warmup-operation.ts'
import {selectionCandidate,previewSuggestions} from '../src/modules/warmup-additions.ts'
import {catalog,customStep,defaultCopy,duplicatePlan,factoryStep,inspectPlan,legacy,newFreePlan,pauseExercise,savePlan,stepEvents,toggleFavorite,version,withPurpose,type Exercise,type Plan} from '../src/modules/warmup-plan.ts'
import {exportBackup,importBackup,readWarmup,writeSetting,writeWarmup} from '../src/data/db.ts'

const plan=(...kroki:Plan['kroki'])=>({...newFreePlan(),kroki})
const own=(s:number,patch:Partial<Exercise>={}):Exercise=>({...pauseExercise(s),kategoria:'Aktywacja',nazwa:'Krążenia',opis:'Powoli.',powtórzenia:'Na czas',
  zdarzenia:[{typ:'mowa',od_ms:0,tekst:'Krążenia. Powoli.'}],okna:[{od_ms:0,do_ms:s*1000,rola:'ruch'}],...patch})
const add=(p:Plan,...steps:Plan['kroki'])=>simulateChange(p,selectionCandidate(p,steps).candidate)
const approve=(op:Change)=>{
  for(const item of op.questions)assert.ok(op.approve(item.id,item.id,op.original))
  const out=op.commit(op.original)
  assert.ok(out.applied)
  return out.plan
}
const d05=(c:Change)=>c.questions.filter(x=>x.rule==='D05').length
test('E5 T079 • zachowany skrypt po zmianie nazwy w bibliotece',async()=>{
  const e=own(30,{liczniki:[4]}),p=plan(customStep(e)),snapshot=structuredClone(p)
  const renamed={...e,nazwa:'Kółka'},s=customStep(renamed)
  const original={...savePlan(defaultCopy(),p),ćwiczenia:[renamed]}
  await writeWarmup(original)
  const current=(await readWarmup()).plany[0],op=add(current,s)
  assert.equal(presentCount(op.before,s),1)
  assert.equal(d05(op),1)
  assert.equal(op.commit(current).applied,false)
  op.cancel()
  const refusal=op.commit(current)
  assert.equal(refusal.applied,false)
  assert.deepEqual(refusal.plan,snapshot)
  assert.deepEqual(inspectPlan(refusal.plan).values,inspectPlan(snapshot).values)
  assert.deepEqual(inspectPlan(refusal.plan).doses,inspectPlan(snapshot).doses)
  const out=approve(add(current,s)),next=savePlan(original,out)
  await writeWarmup(next,original)
  const saved=(await readWarmup()).plany[0],r=inspectPlan(saved)
  assert.deepEqual(saved.kroki[0],snapshot.kroki[0])
  assert.notEqual(saved.kroki[0].uid,saved.kroki[1].uid)
  assert.deepEqual([presentCount(r,s),presentCount(r,current.kroki[0]),r.values.M,r.time.seconds],[2,2,60,60])
  assert.deepEqual([...r.doses.values()].map(d=>d.count),[8])
  assert.equal(d05(add(saved,customStep(renamed))),1)
  assert.equal(d05(add(saved,customStep(own(30,{nazwa:'Kółka',zdarzenia:[{typ:'mowa',od_ms:0,tekst:'Unieś ręce.'}]})))),0)
  assert.equal(d05(add(saved,customStep(own(30)))),1)
})
test('E5 T086 T070 • jawne liczniki, dwa formaty importu, pełna atomowość',async()=>{
  const original=toggleFavorite(savePlan(defaultCopy(),plan(customStep(own(15)))),'G07')
  await writeWarmup(original)
  await writeSetting('preferences',{reducedMotion:true,rewardSounds:false})
  const now=Date.now(),before=await exportBackup(now)
  const bad=customStep(own(30,{liczniki:[1e9]}))
  for(const wersja of [version,'future']){
    const b=plan({...bad,wersja}),incoming=structuredClone(before)
    const mixed={...defaultCopy(),plany:[plan(factoryStep('G07')),b]}
    incoming.data.warmup=mixed
    incoming.data.settings.preferences={reducedMotion:false,rewardSounds:true}
    assert.equal(inspectPlan(b).flags.U04,5)
    assert.equal(admission(b).scope,'5N')
    assert.throws(()=>savePlan(original,b))
    await assert.rejects(importBackup(incoming,now,original))
    assert.deepEqual(await exportBackup(now),before)
    await assert.rejects(async()=>writeWarmup(mixed,original,true))
    assert.deepEqual(await exportBackup(now),before)
  }
  const future=(patch:Partial<Exercise>)=>plan({...customStep(own(12,patch)),wersja:'future'})
  for(const patch of [{liczniki:[11,1]},{liczniki:[2,1],osobne_sygnały:true},{wypady:13}] as const){
    const p=future({...patch,liczniki:'liczniki' in patch?[...patch.liczniki]:[13],okna:[{od_ms:0,do_ms:1000,rola:'ruch'},{od_ms:1000,do_ms:12000,rola:'ruch'}]})
    assert.equal(inspectPlan(p).flags.U04,5)
  }
  const valid=future({liczniki:[120]})
  assert.equal(admission(valid).scope,'5S')
  const draft=savePlan(original,valid)
  await writeWarmup(draft,original)
  assert.deepEqual((await readWarmup()).plany.at(-1),valid)
})

test('E5 T086 • ratunkowy eksport zastanego błędu i naprawa na kopii',async()=>{
  const old=plan({...customStep(own(30,{liczniki:[1e9]})),wersja:'future'})
  const original={...defaultCopy(),plany:[old]}
  await new Promise<void>((resolve,reject)=>{
    const request=indexedDB.open('fencing-mind',2)
    request.onerror=()=>reject(request.error)
    request.onsuccess=()=>{
      const db=request.result,tx=db.transaction('settings','readwrite')
      tx.oncomplete=()=>{db.close();resolve()}
      tx.onabort=()=>{db.close();reject(tx.error)}
      tx.objectStore('settings').put(original,'warmup.v1')
    }
  })
  const backup=await exportBackup()
  assert.deepEqual(backup.data.warmup,original)
  await assert.rejects(importBackup(backup))
  const copy=duplicatePlan(old)
  copy.kroki[0].migawka!.liczniki=[30]
  assert.throws(()=>savePlan(original,{...copy,id:old.id}))
  await writeWarmup(savePlan(original,copy),original)
  assert.deepEqual((await readWarmup()).plany,[old,copy])
})

test('E5 T008 T009 T010 T075 • pakiet, cofnięcie, ponowienie i równoległy zapis',async()=>{
  const base=plan(factoryStep('G07'),factoryStep('M01'))
  const pack=(p:Plan)=>add(p,...['T2','M01','A01'].map(factoryStep))
  const original=savePlan(defaultCopy(),base)
  await writeWarmup(original)
  const first=pack(base)
  assert.equal(d05(first),2)
  assert.ok(first.approve(first.pending!.id,'a',base))
  assert.ok(!first.approve(first.pending!.id,'a',base))
  first.cancel()
  assert.equal(first.commit(base).applied,false)
  assert.deepEqual(await readWarmup(),original)
  const retry=pack(base)
  assert.equal(d05(retry),2)
  const applied=approve(retry)
  await new Promise(resolve=>setTimeout(resolve,10))
  assert.deepEqual(retry.commit(base),{applied:false,rule:'D06',plan:applied})
  const saved=savePlan(original,applied)
  await writeWarmup(saved,original)
  const opened=(await readWarmup()).plany[0]
  assert.deepEqual(opened.kroki,applied.kroki)
  const history={...base,rewizja:opened.rewizja,własne_zmiany:opened.własne_zmiany}
  assert.deepEqual(approve(simulateChange(opened,history,'undo')),history)
  const third=add(opened,factoryStep('G07'))
  assert.equal(d05(third),1)
  third.cancel()
  assert.ok(!third.commit(opened).applied)
  const previous=await readWarmup()
  const pending=add(previous.plany[0],factoryStep('G07'))
  const revised=structuredClone(opened)
  revised.kroki.find(x=>x.id==='G07')!.przerwa_po_s=17
  const other=savePlan(previous,revised)
  await writeWarmup(other,previous)
  const latest=(await readWarmup()).plany[0]
  assert.ok(!pending.approve(pending.pending!.id,'b',latest))
  assert.equal(pending.commit(latest).rule,'D04')
  await assert.rejects(writeWarmup(saved,previous))
  const fresh=add(latest,factoryStep('G07'))
  assert.equal(d05(fresh),1)
  assert.equal(fresh.after.time.seconds,pending.after.time.seconds+17)
  assert.ok(!fresh.approve(pending.pending!.id,'c',latest))
  assert.equal(inspectPlan(approve(fresh)).values.run,600)
  assert.deepEqual(await readWarmup(),other)
})
test('E5 T013 • import obu skryptów, wspólny klucz i UID',async()=>{
  const old={...factoryStep('G08'),id:'G03',wersja:'R07B-1.0',czas_s:legacy.bloki.G03.czas_s}
  const p=plan(old,factoryStep('G08')),incoming=await exportBackup()
  incoming.data.warmup=savePlan(defaultCopy(),p)
  await importBackup(incoming)
  const restored=(await readWarmup()).plany[0]
  assert.deepEqual(restored,p)
  assert.deepEqual(restored.kroki.map(k=>stepEvents(k)),[legacy.bloki.G03.zdarzenia,catalog.bloki.G08.zdarzenia])
  assert.equal(presentCount(inspectPlan(restored),factoryStep('G08')),2)
  const op=add(restored,factoryStep('G08'))
  assert.equal(d05(op),1)
  assert.deepEqual(approve(op).kroki.slice(0,2),p.kroki)
})
const mapped=(id:string,n:number,patch:Partial<Exercise>={})=>customStep(own(n,{
  pochodzenie:'kopia',bazowy_id:id,wersja_źródła:version,kategoria:catalog.indeks[id].grupa,
  powtórzenia:catalog.r07_3.bloki_ruchowe[id].dawka,...patch}))
const metric=(p:Plan,id:string,key:string)=>{
  const r=inspectPlan(p)
  assert.deepEqual(r.saveErrors,[])
  return r.findings.find(f=>f.id===id&&f.metric===key)?.level??0
}
test('E5 T023 T025 T034 • progi na rzeczywistych planach',()=>{
  assert.deepEqual([10,11,30,31,60,61].map(n=>{
    const p=plan(mapped('A01',30,{liczniki:[n],powtórzenia:n+' powtórzeń'}))
    assert.equal(inspectPlan(p).doses.get('P3')?.count,n)
    return metric(p,'E02','P3/liczba')||metric(p,'E03','P3/liczba')
  }),[0,1,1,3,3,4])
  const run=(s:number)=>plan(mapped('G07',s))
  assert.deepEqual([359,360,361,480,481,720,721].map(x=>metric(run(x),'E04','run')),[0,0,3,3,4,4,4])
  assert.deepEqual([450,451,600,601].map(x=>metric(run(x),'E04','aero')),[0,3,3,4])
  assert.deepEqual([405,406,540,541].map(x=>metric(run(x),'E10','bieg')),[0,3,3,4])
  for(const [id,key] of [['E09','R'],['E10','barki']]){
    assert.deepEqual([60,61,120,121].map(x=>metric(withPurpose(plan(mapped('M05',x)),'dogrzewanie','re5'),id,key)),[0,3,3,4])
  }
})
test('E5 T063 • dwie okolice przekraczają próg razem',()=>{
  const p=plan(mapped('M05',100),factoryStep('PRE'),mapped('W10',280))
  const q=selectionCandidate(p,['M05','M06'].map(factoryStep)).candidate
  const op=simulateChange(p,q,'suggest')
  assert.deepEqual(op.after.findings.filter(f=>f.id==='E09').map(f=>[f.metric,f.value,f.level]).sort(),[['D',312,3],['R',432,3]])
  assert.deepEqual(op.questions.map(x=>x.rule),['D05','A02'])
  assert.ok(op.approve(op.pending!.id,'1',p))
  op.cancel()
  assert.deepEqual(op.commit(p).plan,p)
})
test('E5 T081 T083 • rzeczywista kolejka, podgląd i ręczne dodanie',()=>{
  const p=plan(factoryStep('G07'))
  const ids=(q:Plan)=>inspectPlan(q).assessment.queue.flatMap(x=>x.ids)
  const runs=['G04','G01','G09']
  assert.ok(!ids(p).some(id=>runs.includes(id)))
  assert.deepEqual(previewSuggestions(p,runs).plan,p)
  const unknown=plan(customStep(own(30,{wypady:null})))
  assert.ok(previewSuggestions(unknown,['F08']).error)
  assert.deepEqual(previewSuggestions(unknown,ids(unknown)).plan,unknown)
  const partial=plan(customStep(own(30)))
  const auto=simulateChange(partial,previewSuggestions(partial,['F08']).plan,'suggest')
  assert.ok(auto.after.partial)
  assert.equal(auto.after.values.fast,2)
  assert.equal(auto.pending?.rule,'A02')
  assert.equal(auto.commit(partial).applied,false)
  assert.equal(inspectPlan(approve(add(partial,...['F02','F06','F08'].map(factoryStep)))).values.fast,2)
})

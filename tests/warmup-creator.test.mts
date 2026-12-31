import 'fake-indexeddb/auto'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { catalog, newPlan, newFreePlan, insertPlanExercises, replacePlanExercise, movePlanExercise, planOrderProblems, clock, planSummary, selectExercise, factoryStep, orderedPhysical, reorderPhysical, toggleFavorite, isFavorite, deletePlan, defaultCopy, setStep, move, planTime, inspectPlan, fitPlan, allocate, discreteFit, elasticPause, customStep, savePlan, snapshotMental, mentalPreview, validateWarmup, sourceId, weaponNeeded, replaceLegacy, planConditions, withPlanConditions, reopenMental, reviseMental, finalTimeMs, type Exercise } from '../src/modules/warmup-plan.ts'
import { readWarmup, writeWarmup, exportBackup, importBackup } from '../src/data/db.ts'
const fixture=JSON.parse(readFileSync(new URL('../docs/R07B_v1.0/Testy/Kopia_przyklad.json',import.meta.url),'utf8'))
const vectors=JSON.parse(readFileSync(new URL('../docs/R07B_v1.0/Testy/Wektory.json',import.meta.url),'utf8'))
const e:Exercise={id:'user.exercise',nazwa:'Próba mobilizacji obustronnej',opis:'Cel i technika: spokojny ruch obu stron',kategoria:'Mobilizacja',wymagania:['ściana do podparcia'],wypady:0,serie_szybkie:0,poziom:'lekka',powtórzenia:'15 s na każdą stronę',czas_s:50,pochodzenie:'własne',bazowy_id:null,kontrola:'sprawdzono na treningu',zdarzenia:[{od_ms:0,typ:'mowa',tekst:'Próba mobilizacji obustronnej. Zacznij.'},{od_ms:10000,typ:'sygnał'},{od_ms:25000,typ:'mowa',tekst:'Zmień stronę.'},{od_ms:30000,typ:'sygnał'},{od_ms:45000,typ:'mowa',tekst:'Koniec ruchu.'}],okna:[{od_ms:10000,do_ms:25000,rola:'ruch — pierwsza strona'},{od_ms:25000,do_ms:30000,rola:'przerwa'},{od_ms:30000,do_ms:45000,rola:'ruch — druga strona'}]}
test('K01: kopia, stabilne uid, osobna blokada, anulowanie, nieznany uid',()=>{
  const before=JSON.stringify(catalog),p=newPlan('full_weapon'),original=structuredClone(p)
  const pauses=p.kroki.filter(s=>s.id==='PAU')
  const changed=setStep(p,pauses[1].uid,s=>({...s,blokada:true,przerwa_po_s:5}))
  assert.equal(changed.kroki.filter(s=>s.blokada).length,1)
  assert.equal(changed.kroki.find(s=>s.uid===pauses[0].uid)?.blokada,false)
  const moved=move(changed.kroki,1,1);assert.equal(moved[2].uid,changed.kroki[1].uid)
  assert.deepEqual(p,original);assert.equal(JSON.stringify(catalog),before)
  assert.throws(()=>setStep(p,'unknown',s=>s));assert.ok(Object.isFrozen(catalog.programy.full_weapon))
})
test('K02: różnice 0 i 81, brak cichej zmiany, osobny finał',()=>{
  const short=newPlan('short_weapon'),full=newPlan('full_weapon')
  short.budżet_s=1200;full.budżet_s=1800
  assert.equal(inspectPlan(short).difference,0);assert.equal(inspectPlan(full).difference,81)
  const copy=structuredClone(short);fitPlan(short);assert.deepEqual(short,copy)
  for(const v of vectors.finał)assert.equal(finalTimeMs(v.baza_ms,v.odliczanie_ms,v.pauza_ms,v.zdanie_ms,v.muzyka,v.wygaszenie_ms),v.oczekiwany_koniec_ms)
})
test('K03: wszystkie wektory alokacji, cel nieosiągalny, elastyczny odpoczynek i blokada',()=>{
  for(const v of vectors.alokacja)assert.deepEqual(allocate(v.cel_s,v.min_s,v.max_s,v.prefer_s),v.oczekiwane)
  assert.equal(discreteFit([[35,55]],45),null)
  assert.deepEqual(allocate(83,[23,20,30],[23,40,30],[23,25,30]),[23,30,30])
  const p=newPlan('re5');p.kroki.splice(-1,0,customStep(elasticPause(25,20,35)));p.budżet_s=333
  const proposed=fitPlan(p).proposal;assert.ok(proposed);assert.equal(planTime(proposed).seconds,333)
  assert.equal(p.kroki.at(-2)?.czas_s,25)
  p.kroki.at(-2)!.blokada=true
  const alternative=fitPlan(p).proposal!
  assert.deepEqual(alternative.kroki.at(-2),p.kroki.at(-2))
  assert.equal(alternative.kroki.find(s=>s.id==='F06')?.czas_s,50)
  p.kroki.find(s=>s.id==='STOP')!.blokada=true
  assert.equal(fitPlan(p).proposal,null)
})
test('K04: zależności w kolejności, w tym skrócona TWO i STOP',()=>{
  for(const [id,remove] of [['F05','F04'],['F08','F06'],['N01','W10']]){
    const p=newPlan('full_weapon');p.kroki=p.kroki.filter(s=>s.id!==remove);assert.ok(inspectPlan(p).exercises.some(t=>t.ids.includes(remove)),id)
  }
  assert.deepEqual(inspectPlan(newPlan('short_weapon')).review,[])
})
test('K05: suma obciążeń, nieznane obciążenie i wydłużenie bez zmiany dawki',()=>{
  const p=newPlan('full_weapon');p.kroki.find(s=>s.id==='F08')!.serie=2
  p.kroki.splice(-4,0,customStep({...e,wypady:1}),customStep({...e,wypady:null}))
  const result=inspectPlan(p);assert.equal(result.speed,2);assert.equal(result.lunges,7);assert.ok(result.review.length>=3)
  const step=p.kroki.find(s=>s.id==='N01')!;step.czas_s+=30;assert.equal(inspectPlan(p).lunges,7);assert.ok(inspectPlan(p).errors.length)
})
test('K06: N02 z bronią i bez, brak broni, zakaz tarczy i pracy w parze',()=>{
  for(const id of ['full_weapon','re15'] as const){const p=newPlan(id);assert.equal(weaponNeeded(p,p.kroki.find(s=>s.id==='N02')!),id==='full_weapon')}
  assert.ok(inspectPlan(newPlan('full_weapon'),{szpada:false,ściana:true,partnerka:true}).missing.length)
  for(const opis of ['Tarcza jako cel','Ćwiczenie w parze'])assert.throws(()=>validateWarmup({...defaultCopy(),ćwiczenia:[{...e,opis}]}))
})
test('K07: 20 kombinacji sparingu i solo',()=>{
  const summary=JSON.parse(readFileSync(new URL('../docs/R07_3_Pakiet_Wdrozeniowy_v1.1/R07_3_Podsumowanie.json',import.meta.url),'utf8'))
  for(const family of ['full_weapon','short_weapon'] as const){
    const p=newPlan(family)
    assert.equal(Object.keys(summary[family].sparing).length,10)
    for(const id of Object.keys(catalog.sparing)){
      p.sparing=id
      const time=planTime(p),expected=summary[family].sparing[id]
      assert.equal(time.seconds,expected.czas_z_zebraniem_i_zejściem_s)
      assert.equal(time.base,expected.koniec_audio_plan_s)
      assert.equal(time.finishPending,false)
      assert.equal(planTime(p,false).seconds,catalog.programy[family].czas_s)
      assert.deepEqual(p.kroki.slice(-4).map(sourceId),['K01','P04','K03','END'])
    }
  }
})
test('K08: dwie kopie migawki, powtórzenia i przerwa, edycja biblioteki nie nadpisuje',()=>{
  let copy=defaultCopy();const p=newPlan('re5',true),q=newPlan('re10',true)
  p.kroki=[{...customStep(e),serie:2,przerwa_po_s:5,blokada:true}];q.kroki=[customStep(e)]
  copy=savePlan(savePlan(copy,p),q);assert.equal(planTime(p).seconds,105)
  copy.ćwiczenia=[{...e,nazwa:'Zmieniona nazwa'}];validateWarmup(copy)
  assert.equal(copy.plany[0].kroki[0].migawka?.nazwa,e.nazwa);assert.equal(copy.plany[1].kroki[0].migawka?.nazwa,e.nazwa)
  assert.notEqual(copy.plany[0].kroki[0].uid,copy.plany[1].kroki[0].uid)
})
test('K09: 11 wariantów ról, jeden P04 i główna dwukrotnie, reset niezależny',()=>{
  for(const v of vectors.warianty_mentalne){const copy=defaultCopy();copy.ustawienia.aktywne=v.role;const steps=mentalPreview(copy);assert.equal(steps.reduce((n,b)=>n+b.czas_s,0),v.czas_bazowy_s);assert.deepEqual(steps.flatMap(b=>b.zdarzenia.filter(e=>e.myśl).map(e=>e.myśl)),v.wypowiedzi);assert.equal(steps.filter(b=>b.id==='P04').length,1)}
  const copy=defaultCopy();copy.ustawienia.aktywne=['presja'];assert.throws(()=>mentalPreview(copy));assert.equal(catalog.programy.reset.czas_s,100)
  assert.equal(catalog.programy.reset.kroki.filter(s=>catalog.bloki[s.id].odpowiedź_w_myślach).length,3)
})
test('K10: własna myśl, kategoria, ulubione, migawka, powrót domyślnych i odczyt',async()=>{
  let c=defaultCopy();c.kategorie=['Test'];c.myśli=[{id:'user.thought',nazwa:'Test',zdanie:'Moja testowa decyzja.',kategoria:'Test',kiedy_stosować:'',co_ci_to_daje:''}];c.ustawienia.role.walka='user.thought';c.ustawienia.ulubione=['user.thought'];c=savePlan(c,snapshotMental(c,'Testowa migawka'))
  await writeWarmup(c);assert.deepEqual(await readWarmup(),c)
  const old=structuredClone(c.plany)
  c.ustawienia={...c.ustawienia,role:defaultCopy().ustawienia.role,aktywne:defaultCopy().ustawienia.aktywne,ulubione:[]};c.myśli=[]
  await writeWarmup(c);assert.deepEqual((await readWarmup()).plany,old);assert.equal(mentalPreview(await readWarmup()).reduce((n,b)=>n+b.czas_s,0),180)
})
test('K11: przykład schematu, false/0, migawka i atomowy eksport/import pełnego profilu',async()=>{
  const copy=validateWarmup(structuredClone(fixture));const p=newPlan('re5',true);p.kroki=[{...customStep(e),blokada:true}]
  const c=savePlan(copy,p);await writeWarmup(c);const backup=await exportBackup()
  assert.equal(backup.data.warmup?.ustawienia.muzyka,false);assert.equal(backup.data.warmup?.ustawienia.głośność_muzyki,0)
  await writeWarmup(defaultCopy());await importBackup(backup);assert.deepEqual(await readWarmup(),c)
  const old=structuredClone(backup);delete old.data.warmup;await importBackup(old);assert.deepEqual(await readWarmup(),c)
})
test('K12: wersja, nieznane ID, załącznik, powtórzony uid i K02 bez utraty danych',async()=>{
  const original=validateWarmup(structuredClone(fixture));await writeWarmup(original)
  const mutations=[(c:typeof original)=>{(c as {format:string}).format='fm.warmup/9'},(c:typeof original)=>{c.plany[0].kroki[0].id='UNKNOWN'},(c:typeof original)=>{c.pliki=[{ścieżka:'../audio.wav',sha256:'0'.repeat(64),rozmiar:10,klucz:'test'}]},(c:typeof original)=>{c.plany[0].kroki[1].uid=c.plany[0].kroki[0].uid}]
  for(const mutate of mutations){const invalid=structuredClone(original);mutate(invalid);assert.throws(()=>writeWarmup(invalid));assert.deepEqual(await readWarmup(),original)}
  const backup=await exportBackup();const bad=structuredClone(backup);bad.data.warmup!.plany[0].kroki[0].id='UNKNOWN';await assert.rejects(importBackup(bad));assert.deepEqual(await readWarmup(),original)
  const legacy=structuredClone(original);legacy.plany[0].kroki[1].id='K02';validateWarmup(legacy);assert.ok(inspectPlan(legacy.plany[0]).review.length)
  const replaced=replaceLegacy(legacy.plany[0],legacy.plany[0].kroki[1].uid);assert.equal(legacy.plany[0].kroki[1].id,'K02');assert.deepEqual(replaced.kroki.slice(1,3).map(sourceId),['P04','K03'])
})
test('K08: zapis warunków sprzętowych per plan, rewizja, eksport i import',async()=>{
  const plan=withPlanConditions(newPlan('full_weapon'),{szpada:false,ściana:false,partnerka:false})
  let copy=savePlan(defaultCopy(),plan)
  const changed=withPlanConditions(copy.plany[0],{szpada:true,ściana:false,partnerka:false})
  copy=savePlan(copy,changed)
  await writeWarmup(copy)
  const backup=await exportBackup()
  await writeWarmup(defaultCopy())
  await importBackup(backup)
  const stored=(await readWarmup()).plany[0]
  assert.deepEqual(planConditions(stored),{szpada:true,ściana:false,partnerka:false})
  assert.equal(stored.rewizja,2)
  assert.deepEqual(planConditions(plan),{szpada:false,ściana:false,partnerka:false})
  assert.throws(()=>validateWarmup({...copy,plany:[{...stored,własne_zmiany:['Warunki sprzętowe R07.2: 2,0,0']}]}))
})
test('K10: ponowna edycja migawki po usunięciu myśli, niezależność planów i ustawień',async()=>{
  const copy=defaultCopy()
  copy.kategorie=['Test']
  copy.myśli=[{id:'user.archived',nazwa:'Dawna myśl',zdanie:'Moja wcześniejsza decyzja.',kategoria:'Test',kiedy_stosować:'',co_ci_to_daje:''}]
  copy.ustawienia.role.walka='user.archived'
  copy.ustawienia.aktywne=['walka','presja']
  const first=snapshotMental(copy,'Test zapisanej migawki'),other=snapshotMental(copy,'Inna migawka')
  const persisted=savePlan(savePlan(defaultCopy(),first),other)
  await writeWarmup(persisted)
  const read=await readWarmup(),draft=reopenMental(read,read.plany[0])
  assert.deepEqual(draft.ustawienia.aktywne,['walka','presja'])
  assert.ok(mentalPreview(draft).flatMap(b=>b.zdarzenia).some(e=>e.tekst==='Moja wcześniejsza decyzja.'))
  draft.ustawienia.aktywne=['walka']
  const edited=reviseMental(first,draft,'Zmieniony plan')
  const next=savePlan(read,edited)
  await writeWarmup(next)
  const after=await readWarmup(),saved=after.plany.find(p=>p.id===first.id)!
  assert.equal(saved.rewizja,2)
  assert.equal(saved.nazwa,'Zmieniony plan')
  assert.equal(saved.kroki.find(s=>sourceId(s)==='P03')?.uid,first.kroki.find(s=>sourceId(s)==='P03')?.uid)
  assert.deepEqual(after.plany.find(p=>p.id===other.id),other)
  assert.deepEqual(after.ustawienia,read.ustawienia)
  assert.deepEqual(reopenMental(after,saved).ustawienia.aktywne,['walka'])
})

test('R07.2A: dowolne czasy (4:50, 17 i 34 min), bez celu i z sugestiami', async()=>{
  let copy=defaultCopy()
  for(const [seconds,series,extra] of [[290,5,40],[1020,20,20],[2040,40,40]]){
    const p=newFreePlan();p.nazwa='Plan '+seconds
    const first=Math.min(20,series)
    p.kroki=[{...customStep(e),serie:first,przerwa_po_s:extra},...(series>first?[{...customStep(e),serie:series-first}]:[])]
    const report=inspectPlan(p)
    assert.equal(p.budżet_s,null);assert.equal(report.time.seconds,seconds);assert.deepEqual(report.blocking,[]);assert.ok(report.suggestions.length>0)
    assert.equal(planSummary(p).pauses,extra+series*5)
    copy=savePlan(copy,p)
  }
  await writeWarmup(copy);const after=await readWarmup();assert.deepEqual(after,copy)
  assert.ok(after.plany.every(p=>orderedPhysical(after).includes(p.id)))
  assert.equal(clock(1780),'29 min 40 s');assert.equal(clock(1275),'21 min 15 s');assert.equal(clock(300),'5 min');assert.equal(clock(290),'4 min 50 s')
})
test('R07.2A: wielokrotny wybór z grup, jeden wariant i świadome ponowienie',()=>{
  let selected=selectExercise([],factoryStep('M01'))
  selected=selectExercise(selected,factoryStep('A01'))
  assert.deepEqual(selected.map(s=>s.id),['M01','A01'])
  selected=selectExercise(selected,factoryStep('M02'),['M01','M02'])
  assert.deepEqual(selected.map(s=>s.id),['A01','M02'])
  selected=selectExercise(selected,factoryStep('M02'),['M01','M02']);assert.deepEqual(selected.map(s=>s.id),['A01'])
  const one=factoryStep('A01'),two=factoryStep('A01');assert.notEqual(one.uid,two.uid)
})
test('R07.2A: rzeczywiste błędy blokują, brak grup nie blokuje',()=>{
  const p=newFreePlan();assert.ok(inspectPlan(p).blocking.length)
  p.kroki=[factoryStep('M01')];assert.deepEqual(inspectPlan(p).blocking,[]);assert.ok(inspectPlan(p).suggestions.length)
  const bad={...p,kroki:[{...factoryStep('M01'),czas_s:-1}]};assert.ok(inspectPlan(bad).blocking.length)
  const missing={...p,kroki:[customStep(e)]};assert.ok(inspectPlan(withPlanConditions(missing,{szpada:true,ściana:false,partnerka:false})).blocking.length)
  const unknown={...p,kroki:[customStep({...e,wypady:null})]};assert.ok(inspectPlan(unknown).suggestions.length)
  assert.doesNotThrow(()=>validateWarmup(savePlan(defaultCopy(),unknown)))
  const fast={...p,kroki:[{...factoryStep('F08'),serie:2}]};assert.ok(inspectPlan(fast).suggestions.some(x=>x.includes('szybkich')))
  const dependency={...p,kroki:[factoryStep('F05')]};assert.equal(inspectPlan(dependency).saveErrors.length,0);assert.ok(inspectPlan(dependency).blocking.length)
  assert.equal(fitPlan(p).proposal,null)
})
test('R07.2A: ulubione, kolejność i zgodność kopii z dawnym zapisem',async()=>{
  const legacy=validateWarmup(structuredClone(fixture)),before=structuredClone(legacy)
  const p=newFreePlan();p.kroki=[customStep(e)];let copy=savePlan(legacy,p)
  for(const id of ['full_weapon','re10',p.id,'M01',e.id])copy=toggleFavorite(copy,id)
  assert.ok(isFavorite(copy,p.id));assert.ok(isFavorite(copy,'M01'));assert.ok(isFavorite(copy,e.id))
  const favorites=orderedPhysical(copy).filter(id=>isFavorite(copy,id))
  copy=reorderPhysical(copy,p.id,-1);assert.notDeepEqual(orderedPhysical(copy).filter(id=>isFavorite(copy,id)),favorites)
  assert.deepEqual(copy.plany.slice(0,before.plany.length),before.plany)
  const order=orderedPhysical(copy);await writeWarmup(copy);const backup=await exportBackup()
  await writeWarmup(defaultCopy());await importBackup(backup);const read=await readWarmup()
  assert.deepEqual(read,copy);assert.deepEqual(orderedPhysical(read),order)
  assert.deepEqual(orderedPhysical(savePlan(read,{...p,nazwa:'Zmiana nazwy'})),order)
  assert.ok(!orderedPhysical(deletePlan(read,p.id)).includes(p.id))
  assert.throws(()=>validateWarmup({...copy,ustawienia:{...copy.ustawienia,kolejność_rozgrzewek:['unknown']}}))
})


test('R07.2B: odwrotny wybór z wielu faz, zależności i trucht przed krokiem w bok',()=>{
  const base=newFreePlan()
  const incoming=['N01','N02','W10','PRE','F05','F04','F06','F02','A01','M01','G08','G07'].map(factoryStep)
  const plan=insertPlanExercises(base,incoming)
  assert.deepEqual(planOrderProblems(plan),[])
  const ids=plan.kroki.map(sourceId)
  assert.deepEqual(ids,['G07','G08','M01','A01','F02','F06','F04','F05','PRE','W10','N02','N01'])
  assert.deepEqual(base.kroki,[])
  assert.deepEqual(plan.kroki.map(s=>incoming.find(x=>x.uid===s.uid)),plan.kroki)
  // Adding a required predecessor later is allowed; the missing dependency is visible until then.
  let partial=insertPlanExercises(base,[factoryStep('W11'),factoryStep('M01')])
  assert.ok(planOrderProblems(partial).some(x=>x.includes('najpierw')))
  partial=insertPlanExercises(partial,[factoryStep('W10'),factoryStep('PRE')])
  assert.deepEqual(partial.kroki.map(sourceId),['M01','PRE','W10','W11'])
  assert.deepEqual(planOrderProblems(partial),[])
})
test('R07.2B: dodanie do kopii ponad 20 pozycji nie przestawia dotychczasowych kroków, przerw i końcówki',()=>{
  const sourceBefore=JSON.stringify(catalog)
  const base=newPlan('full_weapon')
  const old=structuredClone(base)
  assert.ok(base.kroki.length>=20)
  for(const id of ['full_weapon','short_weapon','re5','re10','re15'] as const)assert.deepEqual(planOrderProblems(newPlan(id)),[],id)
  const extra=[factoryStep('A03'),factoryStep('M03')]
  extra[1].serie=2;extra[1].przerwa_po_s=7;extra[1].blokada=true
  const p=insertPlanExercises(base,extra)
  assert.deepEqual(planOrderProblems(p),[])
  assert.deepEqual(p.kroki.filter(s=>old.kroki.some(o=>o.uid===s.uid)),old.kroki)
  assert.deepEqual(p.kroki.find(s=>s.uid===extra[1].uid),extra[1])
  assert.ok(p.kroki.findIndex(s=>s.uid===extra[1].uid)<p.kroki.findIndex(s=>s.id==='A01'))
  assert.deepEqual(p.kroki.slice(-5).map(sourceId),['WYB_B','K01','P04','K03','END'])
  assert.deepEqual(base,old)
  assert.equal(JSON.stringify(catalog),sourceBefore)
})
test('R07.2B: własny rodzaj zamiast nazwy, zachowanie ręcznej kolejności i zmiana kategorii',()=>{
  const p=newFreePlan()
  const m1=factoryStep('M01'),m2=factoryStep('M02'),g=factoryStep('G05')
  const inserted=insertPlanExercises(p,[m1,m2,g])
  const swapped=movePlanExercise(inserted,2,-1)
  assert.equal(swapped.message,'')
  assert.deepEqual(swapped.plan.kroki.map(sourceId),['G05','M02','M01'])
  const custom=customStep({...e,nazwa:'Trucht',kategoria:'Aktywacja'})
  custom.blokada=true;custom.serie=2;custom.przerwa_po_s=5
  const more=insertPlanExercises(swapped.plan,[custom,factoryStep('M03')])
  assert.deepEqual(more.kroki.map(sourceId),['G05','M02','M01','M03',custom.id])
  assert.deepEqual(more.kroki.at(-1),custom)
  const changed={...custom,migawka:{...custom.migawka!,kategoria:'Rozgrzanie'}}
  const replaced=replacePlanExercise(more,custom.uid,changed)
  assert.ok(replaced.kroki.findIndex(s=>s.uid===custom.uid)<replaced.kroki.findIndex(s=>s.id==='M02'))
  assert.deepEqual(replaced.kroki.filter(s=>s.uid!==custom.uid),more.kroki.filter(s=>s.uid!==custom.uid))
})
test('E.2A K03: odwrócenie faz ostrzega, zmiana łamiąca zależność lub finał nadal wymaga naprawy',()=>{
  const p=insertPlanExercises(newFreePlan(),['G07','G08','M01','F06','F04','PRE','W10','W11'].map(factoryStep))
  assert.deepEqual(planOrderProblems(p),[])
  for(const [id,d] of [['G08',1],['M01',-1],['F04',-1],['W10',-1],['W11',-1]] as const){
    const result=movePlanExercise(p,p.kroki.findIndex(s=>s.id===id),d)
    if(id==='G08'||id==='M01'){
      assert.equal(inspectPlan(result.plan).flags.K03,3)
      assert.deepEqual(inspectPlan(result.plan).blocking,[])
    }else {assert.equal(result.plan,p,id);assert.match(result.message,/pozycj/i,id)}
  }
  const full=newPlan('full_weapon')
  const result=movePlanExercise(full,full.kroki.findIndex(s=>s.id==='WYB_B'),1)
  assert.equal(result.plan,full);assert.ok(result.message)
  const mental=newPlan('mind')
  assert.equal(insertPlanExercises(mental,[factoryStep('G05')]),mental)
  assert.deepEqual(planOrderProblems(mental),[])
})
test('R07.2B: zapis i ponowne otwarcie zachowują kolejność i parametry, bez migracji innych planów',async()=>{
  const legacy=validateWarmup(structuredClone(fixture)),older=structuredClone(legacy.plany)
  const a=customStep(e);a.serie=2;a.przerwa_po_s=11;a.blokada=true
  const physical=insertPlanExercises(newFreePlan(),[factoryStep('A01'),a,factoryStep('G05')])
  assert.deepEqual(planOrderProblems(physical),[])
  const copy=savePlan(legacy,physical)
  await writeWarmup(copy)
  const reloaded=await readWarmup()
  assert.deepEqual(reloaded.plany.at(-1),physical)
  assert.deepEqual(reloaded.plany.slice(0,older.length),older)
  assert.deepEqual(reloaded.plany.at(-1)?.kroki.find(s=>s.uid===a.uid),a)
  const backup=await exportBackup();await writeWarmup(defaultCopy());await importBackup(backup)
  assert.deepEqual(await readWarmup(),copy)
})

test('R07.2B: późno dodany wariant truchtu dziedziczy pozycję z zatwierdzonego wzorca',()=>{
  const base=insertPlanExercises(newFreePlan(),['M01','G09','G08'].map(factoryStep))
  const p=insertPlanExercises(base,[factoryStep('T10')])
  assert.deepEqual(p.kroki.map(sourceId),['T10','G08','G09','M01'])
  assert.deepEqual(planOrderProblems(p),[])
  const paired=insertPlanExercises(newFreePlan(),['G07','G08'].map(factoryStep))
  const repeat=insertPlanExercises(paired,[factoryStep('G07')])
  assert.deepEqual(repeat.kroki.map(sourceId),['G07','G07','G08'])
  assert.deepEqual(repeat.kroki.filter(s=>paired.kroki.includes(s)),paired.kroki)
  assert.deepEqual(planOrderProblems(repeat),[])
})

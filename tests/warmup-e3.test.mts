import 'fake-indexeddb/auto'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import reference from '../docs/R07.3E_v1.1/wyniki.json' with {type:'json'}
import model from '../docs/R07.3E_v1.1/dane.json' with {type:'json'}
import summary from '../docs/R07_3_Pakiet_Wdrozeniowy_v1.1/R07_3_Podsumowanie.json' with {type:'json'}
import { admission, previewGroup, simulateChange, type Change } from '../src/modules/warmup-operation.ts'
import { durationLevel, excess, exposure, gapLevel, increase, minimum, policy, proportions, technique, upper } from '../src/modules/warmup-load.ts'
import { previewOptional, previewSuggestions, selectionCandidate } from '../src/modules/warmup-additions.ts'
import { catalog, customStep, defaultCopy, duplicatePlan, factoryStep, fitPlan, insertPlanExercises, inspectPlan, legacy, newFreePlan, newPlan, pauseExercise, physicalIds, planConditions, planTime, savePlan, stepEvents, syncWeaponPreparation, toggleFavorite, userId, validateWarmup, version, withPlanConditions, withPurpose, type Exercise, type Plan } from '../src/modules/warmup-plan.ts'
import { exportBackup, importBackup, readWarmup, writeWarmup } from '../src/data/db.ts'

const raw=(ids=''):Plan=>({...newFreePlan(),kroki:ids?ids.split(' ').map(factoryStep):[]})
const own=(s:number,patch:Partial<Exercise>={})=>({...pauseExercise(s),kategoria:'Aktywacja',nazwa:'Mój ruch',powtórzenia:'Na czas',opis:'Ruch swobodny',zdarzenia:[{od_ms:0,typ:'mowa' as const,tekst:'Zacznij.'}],okna:[{od_ms:0,do_ms:s*1000,rola:'ruch'}],...patch})
const custom=(s:number,patch:Partial<Exercise>={})=>customStep(own(s,patch))
function clone(id:string){
  const b=catalog.bloki[id],ix=catalog.indeks[id],m=catalog.r07_3.bloki_ruchowe[id]
  return custom(b.czas_s,{nazwa:'Inna nazwa',kategoria:ix.grupa,bazowy_id:id,wersja_źródła:version,pochodzenie:'kopia',wypady:b.obciążenie_wypadami,
    wymagania:ix.warunek==='szpada'||id==='N02'?['szpada']:[],serie_szybkie:Number(id==='F08'),powtórzenia:m.dawka,
    okna:m.odcinki.map(w=>({od_ms:w.od_s*1000,do_ms:w.do_s*1000,rola:w.typ})),
    zdarzenia:b.zdarzenia.map(x=>x.typ==='sygnał'?{typ:x.typ,od_ms:x.od_s*1000}:{typ:x.typ,tekst:x.tekst!,od_ms:x.od_s*1000})})
}
const plan=(...steps:Plan['kroki'])=>({...raw(),kroki:steps})
const check=(...steps:Plan['kroki'])=>inspectPlan(plan(...steps))
const repeat=(ids:string,n:number)=>{const p=raw(ids);p.kroki.at(-1)!.serie=n;return p}
const totals=(p:Plan)=>[planTime(p).seconds,inspectPlan(p).values,p.własne_zmiany,p.kroki.map(s=>s.uid)]
const appended=(p:Plan,ids:string)=>({...p,kroki:[...p.kroki,...raw(ids).kroki]})
const consent=(p:Plan,c:Change)=>{
  assert.equal(c.error,'')
  while(c.pending)assert.ok(c.approve(c.pending.id,userId(),p))
  const result=c.commit(p)
  assert.ok(result.applied)
  return result.plan
}
function reject(p:Plan,c:Change){
  const state=structuredClone([p,totals(p)])
  c.cancel()
  const result=c.commit(p)
  assert.ok(!result.applied)
  assert.deepEqual([result.plan,totals(result.plan)],state)
}
const all=(p:Plan,extras=false)=>{
  const a=inspectPlan(p).assessment
  return (extras?previewOptional:previewSuggestions)(p,(extras?a.extras:a.queue).map(t=>t.ids[0]).reverse()).plan
}
const flag=(p:Plan,id:string)=>inspectPlan(p).flags[id]??0
const over=(t:number)=>{const p=raw('G07');p.kroki[0].przerwa_po_s=t-250;return p}
const level=(r:ReturnType<typeof inspectPlan>,id:string,metric:string)=>r.findings.find(f=>f.id===id&&f.metric===metric)?.level??0
const dir='docs/R07.3E_v1.1/'
test('E3 manifest, wersje, katalog i mapa',()=>{
  const hash=(f:string)=>createHash('sha256').update(readFileSync(f)).digest('hex')
  for(const row of readFileSync(dir+'SHA256SUMS.txt','utf8').trim().split(/\r?\n/)){
    const [sha,f]=row.split(/\s+/);assert.equal(hash(dir+f),sha)
  }
  assert.equal(model.base,hash('docs/R07_3_Pakiet_Wdrozeniowy_v1.1/R07_3_Dane_v1.1.json'))
  assert.equal(model.policy,policy)
  assert.equal(Object.keys(catalog.bloki).length,67)
  assert.equal(Object.keys(model.moves).length,48)
  assert.equal(new Set(Object.keys(model.moves).map(k=>factoryStep(k).id)).size,47)
  assert.equal(Object.keys(reference.repeat).length,45)
  assert.equal(catalog.r07_3.karty.length,28)
  for(const [id,m] of Object.entries(model.moves)){
    const step=factoryStep(id),r=check(step)
    assert.equal(technique(step),m.key)
    assert.equal(r.values.M,m.move)
    assert.equal(r.group[m.group],m.move)
    assert.equal(r.values.stops,m.stops)
    assert.equal(r.values.run,m.run)
    assert.equal(r.doses.get(m.key)?.count,m.count)
    assert.equal(step.czas_s,m.sec)
    assert.deepEqual(catalog.r07_3.bloki_ruchowe[id].odcinki.map(w=>[w.od_s,w.do_s,w.typ]),m.windows)
  }
})
for(const [id,[ids,t]] of Object.entries(reference.repeat))test('R-'+id+' T085 • ruch i kopia źródłowa',()=>{
  const p=withPurpose(raw(ids.join(' ')),'wybrane')
  const baseline=JSON.stringify(catalog.bloki[id])
  for(const s of [factoryStep(id),clone(id)]){
    const q={...p,kroki:[...p.kroki,s]},c=simulateChange(p,q)
    assert.equal(c.pending?.rule,'D05')
    reject(p,c)
    const out=consent(p,simulateChange(p,q))
    assert.deepEqual(out.kroki.slice(0,-1),p.kroki)
    assert.equal(out.kroki.at(-1)!.uid,s.uid)
    if(s.migawka){
      const source=factoryStep(id),key=technique(source)
      assert.equal(technique(s),key)
      const dose=(step:typeof s)=>{
        const r=check(step),d=r.doses.get(key)!
        return [d.count,d.parts,d.seconds,r.values.lunges,r.values.fast,r.values.stops]
      }
      assert.deepEqual(dose(s),dose(source))
      assert.deepEqual(out.kroki.at(-1)!.migawka!.okna.map(w=>[w.od_ms/1000,w.do_ms/1000,w.rola]),model.moves[id as keyof typeof model.moves].windows)
    }
    assert.equal(planTime(out).seconds,t)
    assert.equal(inspectPlan(out).doses.get(technique(s))?.n,2)
    assert.deepEqual(inspectPlan(out).blocking,[])
    validateWarmup(savePlan(defaultCopy(),out))
    assert.equal(JSON.stringify(catalog.bloki[id]),baseline)
  }
})
test('T001 T002 T003 T004 T075 T089 • trucht, zapis i cofnięcie',()=>{
  let p=raw('G07')
  const x=simulateChange(p,appended(p,'G07'))
  assert.match(x.pending!.detail,/4:00 \+ 4:00 = 8:00. Plan 8:20/)
  reject(p,x)
  const fav=toggleFavorite(defaultCopy(),'T2')
  const y=simulateChange(p,appended(p,fav.ustawienia.ulubione[0]))
  assert.equal(y.pending?.rule,'D05');assert.equal(y.after.values.run,360);assert.equal(y.after.time.seconds,380);assert.ok(!y.after.flags.E04)
  const original=structuredClone(p)
  for(let n=2;n<=4;n++){
    const c=simulateChange(p,appended(p,'G07'))
    assert.equal(c.questions.filter(q=>q.rule==='D05').length,1)
    p=consent(p,c)
    if(n===2){
      const saved=savePlan(defaultCopy(),p).plany[0]
      assert.equal(new Set(saved.kroki.map(s=>s.uid)).size,2)
      assert.equal(planTime(consent(p,simulateChange(p,original,'undo'))).seconds,250)
      const copy=duplicatePlan(saved)
      assert.ok(!simulateChange(saved,copy,'copy').pending)
      const changed=withPlanConditions(copy,{...planConditions(copy),ściana:false})
      const third=simulateChange(changed,appended(changed,'G07'));assert.equal(third.pending?.rule,'D05');reject(changed,third)
    }
  }
  assert.deepEqual([planTime(p).seconds,inspectPlan(p).values.run,flag(p,'E02'),flag(p,'E04')],[1000,960,3,4])
})
test('T005 T006 T007 T014 T079 • klucz, struktura i strony',()=>{
  for(const [a,b,text] of [['A01','P3','18 półprzysiadów'],['M01','M01','Po 12 na nogę, razem 24']]){
    const p=raw(a);assert.ok(simulateChange(p,appended(p,b)).pending?.detail.includes(text))
  }
  const p=plan(custom(30)),q={...p,kroki:[...p.kroki,custom(30,{nazwa:'Drugi'})]}
  assert.equal(simulateChange(p,q).pending?.rule,'D05')
  assert.equal(inspectPlan(consent(p,simulateChange(p,q))).values.M,60)
  for(const ids of ['W10 W12','M07 A02','F03 F09','K3 M05']){
    const [a,b]=ids.split(' ').map(clone),original=plan(a),c=simulateChange(original,{...original,kroki:[a,b]})
    assert.equal(c.after.doses.size,2);assert.ok(!c.questions.some(q=>q.rule==='D05'))
    assert.ok(c.after.values.M>c.before.values.M)
  }
})
test('T008 T009 T010 T011 T066 T076 • odrębne zgody, anulowanie, rewizja i ponowne zdarzenie',()=>{
  const p=raw('G07 M01'),q=appended(p,'T2 M01 A01')
  const c=simulateChange(p,q)
  assert.equal(c.questions.length,2)
  assert.ok(c.approve(c.pending!.id,'klik',p))
  assert.ok(!c.approve(c.pending!.id,'klik',p))
  reject(p,c)
  const approved=simulateChange(p,q)
  assert.deepEqual(consent(p,approved),q)
  assert.equal(approved.commit(p).rule,'D06')
  const stale=simulateChange(p,q)
  assert.ok(!stale.approve(stale.pending!.id,'new',{...p,rewizja:2}))
  assert.equal(stale.commit(p).rule,'D04')
  assert.equal(simulateChange(p,raw('T2 M01') as Plan,'replace').scope,'5A')
  const swap={...p,kroki:[factoryStep('T2'),p.kroki[1]]}
  assert.deepEqual(simulateChange(p,swap,'replace').actions,['A03'])
  assert.deepEqual(simulateChange(p,{...p,kroki:[p.kroki[0],factoryStep('T10')]},'replace').actions,['D05','A03'])
  const series=structuredClone(p);series.kroki[0].serie=4
  const edit=simulateChange(p,series)
  assert.equal(edit.questions.filter(x=>x.rule==='D05').length,3)
  for(let i=0;i<2;i++)assert.ok(edit.approve(edit.pending!.id,userId(),p))
  reject(p,edit)
  assert.equal(consent(p,simulateChange(p,series)).kroki[0].uid,p.kroki[0].uid)
})
test('T012 T027 T028 T029 T080 T084 • większe dawki w pięciu profilach',()=>{
  for(const [i,id] of physicalIds.entries()){
    for(const move of ['F04','F08']){
      const p=newPlan(id),q=structuredClone(p),index=q.kroki.findIndex(s=>s.id===move)
      if(index<0)q.kroki.splice(q.kroki.findIndex(s=>s.id==='F08'),0,factoryStep('F04'),customStep(pauseExercise(30)))
      else q.kroki.splice(index+1,0,customStep(pauseExercise(30)),factoryStep(move))
      const op=simulateChange(p,q)
      assert.equal(op.questions.filter(x=>x.rule==='D05').length,Number(index>=0))
      const out=consent(p,op),r=inspectPlan(out)
      assert.deepEqual([r.time.seconds,r.lunges,r.values.fast,r.grade,r.flags],reference.examples[i+(move==='F08'?5:0)].slice(1))
      assert.ok(admission(out).commit(out).applied)
      validateWarmup(savePlan(defaultCopy(),out))
    }
    const base=[6,6,0,2,2][i]
    for(const n of [0,1,2,3,4,5,6,7,8,9,10,11]){
      const p=withPurpose(plan(custom(24,{wypady:n})),catalog.programy[id].rodzaj,id)
      for(const q of [p,withPurpose(p,'wybrane')])assert.equal(level(inspectPlan(q),'E05','lunges'),excess(n-base))
    }
  }
  assert.deepEqual([0,1,2,3,4,5].map(excess),[0,1,1,3,3,4])
  const fast=(n:number)=>custom(12,{szybkie_próby:n,serie_szybkie:1})
  for(const p of [plan(factoryStep('F08'),fast(1)),plan(fast(1),fast(1)),plan(fast(3))])assert.equal(flag(p,'E05'),1)
  for(const n of [3,4])assert.equal(flag(repeat('F02 F06 F08',n),'E05'),n)
  for(const id of ['M01','A04','PRE W10','F02']){const q=repeat(id,4);assert.deepEqual(inspectPlan(q).blocking,[]);consent(q,admission(q))}
  const tired=repeat('F02 F06 F08',2),c=admission(tired,{tired:true})
  assert.equal(c.after.values.fast,4);assert.equal(c.after.flags.E13,4);assert.ok(c.pending)
})
test('T013 • G03 i G08, odrębne czasy i UID',()=>{
  const old={...factoryStep('G08'),id:'G03',wersja:'R07B-1.0',czas_s:legacy.bloki.G03.czas_s}
  const p=plan(old,factoryStep('G08'))
  const saved=validateWarmup(savePlan(defaultCopy(),p)).plany[0]
  assert.deepEqual(saved.kroki.map(s=>s.czas_s),[55,44])
  assert.deepEqual(stepEvents(saved.kroki[0]),legacy.bloki.G03.zdarzenia)
  assert.equal(simulateChange(saved,appended(saved,'G08')).pending?.rule,'D05')
})
test('T015 T016 T017 T018 T019 T021 T022 T086 T087 • walidacja przed rozwinięciem',()=>{
  for(const p of [raw(),raw('PRE'),raw('PAU'),raw('IN'),plan(customStep(pauseExercise(15)))])assert.equal(flag(p,'D01'),5)
  for(const n of [0,-1,.5,null,'3',true,NaN,Infinity,Number.MAX_SAFE_INTEGER]){
    const p=repeat('G07',n as number);assert.equal(flag(p,'D02'),5);assert.throws(()=>savePlan(defaultCopy(),p))
  }
  const a=factoryStep('G07')
  assert.equal(check(a,a).flags.D02,5)
  const cycle=custom(10);cycle.migawka!.bazowy_id=cycle.id
  assert.equal(check(cycle).flags.D02,5)
  const missing=custom(0,{brak_czasu:true,nieznana_broń:true,okna:[],zdarzenia:[]})
  const hundred=repeat('G07',100)
  assert.equal(inspectPlan(hundred).values.run,24000);assert.equal(planTime(hundred).seconds,25000)
  for(const p of [hundred,repeat('G07',1e9),plan(custom(24000)),plan(...Array.from({length:100},()=>clone('G07'))),plan(missing,...Array.from({length:100},(_,i)=>custom(240,{nazwa:String(i)}))),plan(missing,custom(30,{liczniki:[1e9]}))]){
    assert.equal(inspectPlan(p).grade,'IV')
    assert.throws(()=>savePlan(defaultCopy(),p))
    assert.throws(()=>validateWarmup({...defaultCopy(),plany:[p]}))
    assert.equal(admission(p).scope,'5N')
  }
  const forged={...hundred,T:1,status:'gotowy',zgoda:true}
  assert.throws(()=>validateWarmup({...defaultCopy(),plany:[forged]}))
  let p=raw()
  for(let i=0;i<14;i++)p=consent(p,simulateChange(p,appended(p,'G07')))
  const denied=simulateChange(p,appended(p,'G07'));assert.equal(denied.scope,'5N');reject(p,denied)
  const old=raw('G07');delete old.cel_potwierdzony
  assert.equal(flag(old,'D03'),1);assert.deepEqual(inspectPlan(old).assessment.braki,[])
  old.kroki[0].wersja='future'
  assert.equal(admission(old).scope,'5S');assert.equal(flag(old,'D03'),5)
  assert.deepEqual(validateWarmup(savePlan(defaultCopy(),old)).plany[0],old)
})
test('T020 T023 T024 T025 T026 T033 T034 T038 T040 T052 T053 T054 T088 • granice',()=>{
  assert.deepEqual([2699,2700,2701,3599,3600,3601].map(t=>durationLevel(t,1800)),[0,0,4,4,4,5])
  for(const t of [2699,2700,2701,3599,3600,3601]){
    const p=over(t),r=inspectPlan(p)
    assert.equal(r.time.seconds,t);assert.equal(r.grade,t>3600?'IV':'I');assert.equal(r.values.M,240)
    assert.equal(r.flags.E01??r.flags.E08??0,durationLevel(t,1800))
    if(t<=3600)validateWarmup(savePlan(defaultCopy(),p))
  }
  assert.deepEqual([9,10,11,29,30,31,59,60,61].map(n=>increase(n,10)),[0,0,1,1,1,3,3,3,4])
  for(const [ids,x] of [['A01 A01 P3',28],['A01 A01 P3 P3',36]] as const)assert.equal(inspectPlan(raw(ids)).doses.get('P3')!.count,x)
  assert.deepEqual([359,360,361,479,480,481,720,721].map(x=>upper(x,360,480)),[0,0,3,3,3,4,4,4])
  assert.deepEqual([449,450,451,599,600,601].map(x=>upper(x,450,600)),[0,0,3,3,3,4])
  const mix=inspectPlan(raw('G01 G07 G09 G04'))
  assert.deepEqual([mix.values.run,mix.values.aero,mix.flags.E04,mix.doses.size],[380,405,3,4])
  assert.deepEqual([449,450,451,599,600,601].map(t=>flag({...withPurpose(over(t),'dogrzewanie'),budżet_s:1200},'E08')),[0,0,3,3,3,4])
  for(const [b,a,h] of [[0,60,120],[270,405,540]])assert.deepEqual([a-1,a,a+1,h-1,h,h+1].map(x=>exposure(x,b)),[0,0,3,3,3,4])
  assert.deepEqual([15,16,17,18,19].map(x=>flag(plan(custom(30,{wypady:x})),'E11')),[0,0,3,3,4])
  const p=raw('F02')
  assert.deepEqual([1799,1800,1801,undefined].map(elapsed=>admission(p,{elapsed}).after.flags.E13??0),[1,1,0,0])
  assert.equal(admission(p,{tired:true}).after.flags.E13,4)
  assert.deepEqual([99,100,101,299,300,301].map(f=>proportions(400,f)),[3,0,0,0,0,3])
  assert.deepEqual([299,300,301].map(m=>proportions(m,2)),[0,3,3])
  assert.deepEqual([239,240,241,509,510,511].map(m=>minimum(m,150)),[3,1,1,1,0,0])
  assert.deepEqual([99,100,101,144,145,146].map(f=>minimum(600,f)),[3,1,1,1,0,0])
  assert.deepEqual([139,140,141,208,209,210].map(m=>minimum(m,100,418)),[3,1,1,1,0,0])
})
test('T030 T031 T032 T035 T036 T037 T077 T082 • okna, czas odpoczynku i wspólne okolice',()=>{
  const p=raw('F02 F06 F04 F05 F08')
  assert.deepEqual(inspectPlan(p).gaps,[16,16]);assert.equal(flag(p,'E06'),4)
  p.kroki[2].przerwa_po_s=14
  assert.deepEqual(inspectPlan(p).gaps,[30,16]);assert.equal(flag(p,'E06'),0)
  assert.deepEqual([7,8,9,15,16,17,29,30].map(gapLevel),[4,3,3,3,0,0,0,0])
  for(const id of ['F08','N01']){
    const s=clone(id);s.migawka!.okna[1].do_ms-=1000
    assert.equal(check(s).flags.D02,5)
  }
  const action=()=>custom(6,{wypady:1})
  assert.deepEqual(check(action(),custom(30),action()).gaps,[0])
  const arms=withPurpose(withPurpose(raw('K3 M05 PRE W10 W11 W12 W13 N03'),'dogrzewanie'),'wybrane')
  const r=inspectPlan(arms)
  assert.equal(r.values.R,234);assert.equal(level(r,'E09','R'),4);assert.deepEqual(r.assessment.braki,[])
  const n=inspectPlan(raw('N03'));assert.deepEqual([n.values.R,n.values.S],[42,24])
  const q=raw('N02 PRE W10 N02')
  q.kroki[0].ze_szpadą=false;q.kroki[3].ze_szpadą=true
  assert.equal(inspectPlan(q).values.D,60);assert.equal(inspectPlan(q).doses.get('N02')?.n,2)
  assert.equal(simulateChange({...q,kroki:q.kroki.slice(0,3)},q).pending?.rule,'D05')
  assert.deepEqual(['G07','T10'].map(x=>flag(withPurpose(raw(x),'dogrzewanie','re10'),'E10')),[3,0])
  for(const n of [1,4]){
    const q=repeat('F02',n)
    assert.equal(flag(q,'E07'),0);assert.equal(admission(q,{harder:[q.kroki[0].uid]}).after.flags.E07,n===1?3:4)
  }
})
test('T039 T041 T042 T043 T044 T045 T046 T047 T048 T049 T050 T051 • warunki i zależności',()=>{
  for(const k of ['stop','pain','lostControl'])assert.equal(admission(raw('F02'),{[k]:true}).after.findings[0].id,'E12')
  const disarmed=withPlanConditions(raw('G07 N03'),{szpada:false,ściana:true,partnerka:true})
  assert.ok(inspectPlan(disarmed).assessment.braki.includes('blade'))
  assert.ok(!all(disarmed).kroki.some(s=>s.id==='W12'))
  assert.equal(admission(appended(disarmed,'W12')).scope,'5S')
  const w=insertPlanExercises(raw(),[factoryStep('W10')]),both=insertPlanExercises(w,[factoryStep('W12')])
  const last=syncWeaponPreparation({...both,kroki:both.kroki.filter(s=>s.id!=='W10')}),empty=syncWeaponPreparation({...last,kroki:last.kroki.filter(s=>s.id==='PRE')})
  const undo=consent(empty,simulateChange(empty,last,'undo'))
  assert.deepEqual([w,both,last,empty,undo].map(q=>planTime(q).seconds),[77,123,81,0,81])
  assert.equal(flag(last,'K04'),5)
  const n=raw('N02');n.kroki[0].ze_szpadą=false
  const armed=syncWeaponPreparation({...n,kroki:[{...n.kroki[0],ze_szpadą:true}]})
  assert.equal(armed.kroki[0].id,'PRE');assert.equal(flag(armed,'K04'),5)
  assert.deepEqual(syncWeaponPreparation({...armed,kroki:[armed.kroki[0],...n.kroki]}),n)
  assert.equal(syncWeaponPreparation(plan(custom(20,{wymagania:['szpada']}))).kroki[0].id,'PRE')
  for(const ids of ['PRE','PRE PRE W10','W10 PRE','W10'])assert.equal(flag(raw(ids),'K02'),5)
  const locked=raw('W10 PRE');locked.kroki[1].blokada=true
  assert.deepEqual(syncWeaponPreparation(locked).kroki,locked.kroki)
  assert.equal(flag(raw('PRE W10'),'K02'),0)
  for(const ids of ['A02 M07','F06 F04 F07','M01 G07']){assert.equal(flag(raw(ids),'K03'),3);assert.ok(!admission(raw(ids)).error)}
  assert.equal(flag(raw('F02 K03'),'K03'),5)
  for(const id of ['F05','F08','N01','W12']){
    const v=previewSuggestions(raw(id),[])
    const manual=selectionCandidate(raw(),[factoryStep(id)])
    assert.deepEqual(inspectPlan(manual.candidate).blocking,[],id)
    assert.equal(planTime(manual.candidate).seconds,v.after.time.seconds)
    assert.deepEqual(v.after.blocking,[],id)
    assert.equal(v.plan.kroki.filter(s=>s.id==='PRE').length,Number(id==='W12'||id==='N01'))
    if(id==='W12'||id==='F08')assert.equal(v.after.time.seconds,id==='W12'?123:145)
  }
  assert.equal(flag(raw('F06 F04'),'K05'),3);assert.equal(flag(raw('F06 F08'),'K04'),5)
  const spar={...newPlan('full_weapon'),sparing:'B01'}
  assert.equal(inspectPlan(spar,{...planConditions(spar),partnerka:false}).flags.K06,1)
  for(const q of [appended(spar,'G07'),appended(spar,'WYB_B'),plan(custom(12,{opis:'Tarcza'}))])assert.equal(flag(q,'K06'),5)
  assert.equal(admission(newPlan('re5'),{prepared:false}).after.flags.K07,4)
  assert.equal(admission(newPlan('re5'),{elapsed:7200,longPause:true}).after.flags.K07,1)
  assert.equal(inspectPlan(raw('G07')).assessment.braki.length,6)
  assert.equal(flag(withPurpose(raw('G07'),'wybrane'),'L01'),0)
  const full=newPlan('full_weapon');full.kroki=full.kroki.filter(s=>s.id!=='W12')
  assert.equal(flag(full,'L01'),0)
  const start=inspectPlan(raw('G04 M02 M05 A01 F02 F06 F08 PRE W10 W12'))
  assert.equal(start.flags.L02,1);assert.ok(start.assessment.uwagi.includes('kostka')&&!start.assessment.uwagi.includes('bark'))
})
test('T055 T056 T057 T058 T078 T083 T090 • własne dawki i pojemność okien',()=>{
  const simple=plan(custom(20,{nazwa:'Trucht'}))
  assert.equal(flag(simple,'U02'),1);assert.ok(!admission(simple).error)
  assert.ok(inspectPlan(simple).assessment.braki.includes('start'))
  const unknown=plan(custom(30,{wypady:null}))
  assert.equal(flag(unknown,'U02'),4);assert.ok(admission(unknown).pending)
  assert.equal(simulateChange(unknown,appended(unknown,'F02 F06 F08'),'suggest').scope,'5A')
  const missing=plan(custom(0,{brak_czasu:true,zdarzenia:[],okna:[]}))
  assert.equal(admission(missing).scope,'5S');validateWarmup(savePlan(defaultCopy(),missing))
  const f=clone('F04');f.migawka!.wypady=0;assert.equal(check(f).flags.D02,5)
  const m=clone('M01');m.migawka!.zdarzenia[0]={typ:'mowa',tekst:'Zmiana dawki.',od_ms:0}
  m.migawka!.liczniki=[6,1];assert.equal(check(m).flags.U03,1)
  m.migawka!.liczniki=[6,0];assert.equal(check(m).flags.U03,3)
  assert.ok(!check(factoryStep('F01')).flags.U03)
  const reps=(n:number)=>custom(30,{liczniki:[n],nazwa:'Ćwiczenie '+n})
  assert.deepEqual([59,60,61,119,120,121].map(n=>check(reps(n)).flags.U04??0),[0,0,3,3,3,4])
  assert.equal(check(reps(60),reps(61)).flags.U04,4)
  assert.deepEqual([19,20,21].map(x=>check(custom(2,{liczniki:[x]})).invalid),[false,false,true])
  assert.deepEqual([1,2,3].map(x=>check(custom(2,{liczniki:[x],osobne_sygnały:true})).invalid),[false,false,true])
  assert.equal(check(custom(5,{wypady:6})).flags.U04,5)
  assert.equal(check(custom(5,{wypady:2})).flags.U02,4)
  assert.equal(check(custom(12,{okna:[{od_ms:0,do_ms:1000,rola:'ruch'},{od_ms:1000,do_ms:12000,rola:'ruch'}],liczniki:[11,1]})).flags.U04,5)
})
test('T059 T060 • dyskretne dopasowanie',()=>{
  const p={...raw('PRE W10 W12'),budżet_s:125}
  p.kroki.forEach(s=>s.blokada=true)
  assert.deepEqual(fitPlan(p).nearest,[123]);assert.equal(fitPlan(p).delta,2)
  const q={...raw('T2'),budżet_s:140}
  assert.deepEqual(fitPlan(q).nearest,[130,145]);q.kroki[0].blokada=true
  assert.deepEqual(fitPlan(q).nearest,[130])
  const c=simulateChange(q,{...q,kroki:[factoryStep('G07')]},'fit')
  assert.equal(c.scope,'5A');reject(q,c)
})
test('T061 T062 T063 T064 T065 T081 • cały kandydat i historia',()=>{
  const p=raw('G07'),q=all(p),r=all(q,true)
  const basic=simulateChange(p,q,'suggest'),options=simulateChange(q,r,'suggest')
  assert.deepEqual(basic.actions,['A04']);assert.deepEqual(options.actions,['A04'])
  const out=consent(q,options),back=consent(out,simulateChange(out,q,'undo')),first=consent(back,simulateChange(back,p,'undo'))
  assert.deepEqual([p,consent(p,basic),out,back,first].map(x=>planTime(x).seconds),[250,611,823,611,250])
  for(const [x,y,t,over] of [[p,q,600,-11],[q,r,800,-23]] as const){
    const from={...x,budżet_s:t},op=simulateChange(from,{...y,budżet_s:t},'suggest')
    assert.equal(op.pending?.rule,'A02');assert.equal(op.after.difference,over);reject(from,op)
  }
  const mapped=(id:string,n:number)=>custom(n,{pochodzenie:'kopia',bazowy_id:id,wersja_źródła:version,powtórzenia:catalog.r07_3.bloki_ruchowe[id].dawka})
  const arm=plan(mapped('M05',100),factoryStep('PRE'),mapped('W10',280))
  const a=simulateChange(arm,insertPlanExercises(arm,[factoryStep('M05'),factoryStep('M06')]),'suggest')
  assert.deepEqual([a.before.values.R,a.before.values.D,a.after.values.R,a.after.values.D],[380,280,432,312])
  assert.equal(a.after.flags.E09,3);assert.ok(a.actions.includes('A02'))
  for(const t of [3500,3477]){
    const before=over(t),op=simulateChange(before,insertPlanExercises(before,[factoryStep('W10'),factoryStep('W12')]),'suggest')
    assert.equal(op.delta,123)
    if(t===3500)assert.equal(op.scope,'5N');else assert.equal(op.pending?.rule,'A02')
    reject(before,op)
  }
  const four=raw('G01 G07 M04 A01')
  assert.deepEqual([four,all(four)].map(x=>planTime(x).seconds),[441,759])
  for(const ids of ['G04 G01','G04 G01 G09']){
    // Isolate E04 from L03, which also fires at 300 s in a first-bout plan.
    const piece=withPurpose(p,'wybrane')
    const c=simulateChange(piece,appended(piece,ids),'suggest')
    assert.equal(c.actions.includes('A02'),ids.includes('G09'))
  }
})
test('T067 T068 • wznowienie nie zeruje wcześniejszych czynności',()=>{
  const p=raw('PRE W10 W12')
  assert.equal(admission(p,{},{done:[p.kroki[0]],remaining:p.kroki.slice(2)}).scope,'5S')
  for(const ids of ['F02 F06 F08','F02 F06 F04 F05 F04']){
    const q=raw(ids),done=q.kroki.slice(0,ids.endsWith('F08')?3:4),remaining=q.kroki.slice(done.length),repeat=done[2]
    const voice=admission(q,{},{done,remaining,repeat,instruction:true})
    assert.equal(voice.after.values.T,planTime(q).seconds)
    const again=admission(q,{},{done,remaining,repeat})
    assert.equal(again.pending?.rule,'D05')
    const out=consent(q,again)
    // T067: E.2A and the owner's explicit second-F08 decision supersede the old last sentence.
    if(ids.endsWith('F08'))assert.equal(inspectPlan(out).values.fast,4)
    else assert.equal(inspectPlan(out).lunges,8)
  }
})
test('T069 T070 T071 • kopia, konflikt, przerwany zapis i grupa',async()=>{
  const e=own(10),p=plan(customStep(e)),q=plan(customStep(e)),r=plan(customStep(e))
  r.kroki[0].przerwa_po_s=3590
  const original=toggleFavorite([p,q,r].reduce(savePlan,defaultCopy()),p.id)
  await writeWarmup(original)
  const backup=await exportBackup(),bad=structuredClone(backup)
  bad.data.warmup!.plany[1].kroki[0].serie=1e9
  await assert.rejects(importBackup(bad));assert.deepEqual(await readWarmup(),original)
  const updated=own(11,{id:e.id}),group=previewGroup(original,updated)
  assert.ok(group.error.includes(r.nazwa));assert.throws(()=>group.apply(original))
  assert.deepEqual(await readWarmup(),original)
  const valid=previewGroup(original,own(9,{id:e.id}))
  for(const c of valid.changes)consent(original.plany.find(p=>p.id===c.candidate.id)!,c)
  const next=valid.apply(original)
  assert.deepEqual(next.plany.map(p=>p.kroki[0].czas_s),[9,9,9])
  const put=IDBObjectStore.prototype.put
  IDBObjectStore.prototype.put=function(...args){const request=put.apply(this,args);this.transaction.abort();return request}
  try{await assert.rejects(writeWarmup(next,original))}finally{IDBObjectStore.prototype.put=put}
  assert.deepEqual(await readWarmup(),original)
  await writeWarmup(next,original)
  await assert.rejects(writeWarmup(original,original))
  assert.deepEqual(await readWarmup(),next)
  await importBackup(backup)
  assert.deepEqual(await readWarmup(),original)
  const copy=duplicatePlan(p);copy.kroki[0].serie=2
  assert.equal(planTime(p).seconds,10);assert.equal(planTime(copy).seconds,20)
})
test('T072 T073 • pełne wyniki bazowe i gałęzie końcowe',()=>{
  for(const id of physicalIds){
    const p=newPlan(id),r=inspectPlan(p),[base,groups]=reference.base[id]
    for(const [key,value] of Object.entries(r.values))assert.equal(value,base[key]??0,id+' '+key)
    assert.deepEqual(r.group,groups);assert.equal(r.grade,'I');assert.deepEqual(r.flags,{})
    const cut={...p,kroki:p.kroki.filter(s=>catalog.indeks[s.id].grupa!=='Rozgrzanie')}
    assert.ok(flag(cut,'L01'))
    assert.deepEqual(consent(cut,simulateChange(cut,p,'undo')),p)
    if(id==='full_weapon'||id==='short_weapon')for(const [key,v] of Object.entries(summary[id].sparing)){
      const spar=inspectPlan({...p,sparing:key})
      assert.equal(spar.time.seconds,v.czas_z_zebraniem_i_zejściem_s)
      assert.ok(!spar.group['finał']);assert.deepEqual(spar.blocking,[])
    }
  }
  assert.deepEqual(['mind','reset'].map(id=>planTime(newPlan(id)).seconds),[180,100])
  const examples=['G07 G07 G07 T2','A01 A01 A01 A01','A04 A04 A04 A04','M01 M01 M01 M01','F02 F02 F02 F02','PRE W10 W10 W10 W10','G01 G07 G09 G04']
  for(const [i,ids] of examples.entries()){
    const r=inspectPlan(raw(ids))
    assert.deepEqual([r.time.seconds,r.lunges,r.values.fast,r.grade,r.flags],reference.examples[10+i].slice(1))
  }
})
test('T018 T021 T069 T070 • zastany skrajny oryginał zachowany przy naprawie',async()=>{
  const huge=repeat('G07',100),copy={...defaultCopy(),plany:[huge]}
  await new Promise<void>((resolve,reject)=>{
    const open=indexedDB.open('fencing-mind',2)
    open.onerror=()=>reject(open.error)
    open.onsuccess=()=>{
      const db=open.result,tx=db.transaction('settings','readwrite')
      tx.objectStore('settings').put(copy,'warmup.v1')
      tx.oncomplete=()=>{db.close();resolve()}
    }
  })
  const loaded=await readWarmup(),backup=await exportBackup()
  assert.deepEqual(backup.data.warmup,copy)
  await assert.rejects(importBackup(backup))
  assert.equal(simulateChange(huge,huge,'open').commit(huge).applied,true)
  const repaired=duplicatePlan(loaded.plany[0]);repaired.kroki[0].serie=1
  assert.throws(()=>savePlan(loaded,{...huge,kroki:repaired.kroki}))
  await writeWarmup(savePlan(loaded,repaired),loaded)
  assert.deepEqual((await readWarmup()).plany,[huge,repaired])
  const forged=newPlan('full_weapon');forged.sparing='B01'
  forged.kroki.push(...huge.kroki)
  assert.throws(()=>savePlan(defaultCopy(),forged))
  await writeWarmup(defaultCopy())
})
test('T009 T010 T032 T044 T071 • nieaktualne decyzje, blokady i źródło',()=>{
  const p=raw('F02 F06 F08'),q=appended(p,'F08')
  const stale=simulateChange(p,q)
  assert.ok(!stale.approve(stale.pending!.id,'klik',p,{space:false}))
  assert.equal(stale.commit(p).rule,'D04')
  const c=simulateChange(p,q)
  q.kroki.at(-1)!.serie=2
  assert.ok(!c.approve(c.pending!.id,'klik',p))
  const old=raw('PRE W10')
  old.kroki[0].blokada=true
  assert.equal(simulateChange(old,{...old,kroki:old.kroki.slice(1)}).scope,'5A')
  const e=own(10),locked=plan({...customStep(e),blokada:true})
  const group=previewGroup(savePlan(defaultCopy(),locked),{...e,nazwa:'Zmiana'})
  assert.ok(group.error)
  const fake=clone('F04');fake.migawka!.bazowy_id='M01';fake.migawka!.wypady=0
  assert.equal(check(fake).flags.D02,5)
})

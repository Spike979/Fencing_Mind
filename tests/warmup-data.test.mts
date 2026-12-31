import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { readWarmupCatalog, expandedEvents, exerciseGroups, programIds } from '../src/modules/warmup-data.ts'
const root=new URL('../docs/R07B_v1.0/',import.meta.url)
const read=(path:string)=>readFileSync(new URL(path,root),'utf8').replace(/^\uFEFF/,'')
const raw=()=>JSON.parse(read('Dane/R07B.json'))
const reference=JSON.parse(read('Zrodla/Scenariusze_v1.4.json'))
const d=readWarmupCatalog(raw())
test('D01: pojedynczy katalog, SHA źródła, chronologia i pełne zdarzenia',()=>{
  assert.equal(createHash('sha256').update(readFileSync(new URL('Zrodla/Scenariusze_v1.4.json',root))).digest('hex'),raw().sha256_źródła)
  assert.deepEqual(d.bloki,reference.bloki)
  assert.equal(Object.keys(d.bloki).length,67)
  assert.equal(programIds.length,7)
  const events=expandedEvents(d)
  assert.equal(events.length,530)
  assert.equal(new Set(events.map(e=>e.step.wystąpienie)).size,111)
  for(const id of programIds){
    const p=d.programy[id],r=reference.programy[id]
    for(const [k,v] of Object.entries(r)) if(k!=='kroki')assert.deepEqual(raw().programy[id][k],v)
    assert.equal(p.kroki.length,r.kroki.length)
    for(const i of p.kroki.keys())for(const [k,v] of Object.entries(r.kroki[i]))assert.deepEqual(raw().programy[id].kroki[i][k],v)
  }
  assert.ok(Object.isFrozen(d.bloki)&&Object.isFrozen(d.programy.full_weapon.kroki[0]))
})
test('D02: czas i wypady wg siedmiu wzorców',()=>{
  assert.deepEqual(programIds.map(id=>d.programy[id].kroki.reduce((n,s)=>n+s.czas_s,0)),[1780,1275,300,600,900,180,100])
  assert.deepEqual(programIds.map(id=>d.programy[id].kroki.reduce((n,s)=>n+d.bloki[s.id].obciążenie_wypadami,0)),[6,6,0,2,2,0,0])
  assert.deepEqual(programIds.filter(id=>d.programy[id].szpada),['full_weapon','short_weapon'])
})
test('D04/D05: grupowanie, pełne treści, liczby i wyłączenia',()=>{
  const groups=exerciseGroups(d)
  assert.deepEqual(groups.find(g=>g.title==='Trucht')?.ids,['G07','T2','T10','T15'])
  assert.deepEqual(groups.find(g=>g.title==='Zakroki')?.ids,['A04','SHORT'])
  assert.equal(groups.flatMap(g=>g.ids).filter(id=>d.dodatkowe_solo.includes(id)).length,9)
  assert.equal(d.bloki.K01.intensywność_orientacyjna,'')
  assert.equal(d.bloki.K03.intensywność_orientacyjna,'')
  assert.match(d.bloki.A03.zasada,/Ściana jest z boku/)
  assert.equal(Object.keys(d.mental.biblioteka).length,18)
  assert.equal(new Set(Object.values(d.mental.biblioteka).map(x=>x.sytuacja)).size,7)
  for(const [k,v] of Object.entries(reference.myśli))for(const [f,val] of Object.entries(v as object))assert.deepEqual(raw().mental.biblioteka[k][f],val)
  for(const [k,v] of Object.entries(reference.wybór_myśli.domyślny_zestaw))for(const [f,val] of Object.entries(v as object))assert.deepEqual(raw().mental.stałe[k][f],val)
  assert.equal(Object.keys(d.mental.stałe).length,3)
  assert.deepEqual(expandedEvents(d).filter(x=>x.event.myśl).map(x=>[x.time,x.event.myśl]),[[25,'presja'],[55,'walka'],[115,'prowadzenie'],[150,'walka']])
  assert.ok(groups.flatMap(g=>g.ids).every(id=>!d.wycofane.includes(id)&&!d.poza_audio.includes(id)))
})
test('D06: obce, wycofane, ujemne, błędny koniec i powtórzone wystąpienie',()=>{
  const mutations=[
    (z:ReturnType<typeof raw>)=>{z.programy.full_weapon.kroki[0].id='X'},
    (z:ReturnType<typeof raw>)=>{z.programy.full_weapon.kroki[0].id=z.wycofane[0]},
    (z:ReturnType<typeof raw>)=>{z.programy.full_weapon.kroki[0].od_s=-1},
    (z:ReturnType<typeof raw>)=>{z.programy.full_weapon.kroki[0].do_s++},
    (z:ReturnType<typeof raw>)=>{z.programy.full_weapon.kroki[1].wystąpienie=z.programy.full_weapon.kroki[0].wystąpienie},
  ]
  for(const mutate of mutations){const z=raw();mutate(z);assert.throws(()=>readWarmupCatalog(z),/programy\.full_weapon\.kroki\.[01]\./)}
  const pauses=programIds.flatMap(id=>d.programy[id].kroki.filter(s=>s.id==='PAU'))
  assert.ok(pauses.length>=2);assert.equal(new Set(pauses.map(s=>s.wystąpienie)).size,pauses.length)
})


function csv(path:string) {
  const lines=read(path).trimEnd().split(/\r?\n/)
  const split=(line:string)=>[...line.matchAll(/(?:^|;)(?:"((?:[^"]|"")*)"|([^;]*))/g)].map(m=>(m[1]??m[2]).replace(/""/g,'"'))
  const header=split(lines.shift()!)
  return lines.map(line=>Object.fromEntries(split(line).map((value,i)=>[header[i],value])))
}
test('Kontrola pakietu bez Pythona: osie, widoki CSV, sparingi i wektory',()=>{
  const z=raw(),axis=csv('Dane/Os_solo.csv'),events=expandedEvents(d)
  assert.equal(axis.length,566)
  assert.deepEqual(events.map(({program,step,event,time})=>[program,step.wystąpienie,step.id,time,event.typ,event.tekst??'',event.myśl??'']),axis.filter(r=>['mowa','sygnał'].includes(r.typ)).map(r=>[r.program,r.wystąpienie,r.blok,Number(r.plan_s),r.typ,r.do_wymówienia,r.rola]))
  assert.equal(Object.values(d.bloki).flatMap(b=>b.zdarzenia).filter(e=>e.typ==='mowa').length,223)
  assert.equal(Object.values(d.bloki).flatMap(b=>b.zdarzenia).filter(e=>e.typ==='sygnał').length,94)
  for(const id of programIds){
    const p=z.programy[id],tail=axis.filter(r=>r.program===id&&r.wystąpienie===id+'.fin')
    assert.deepEqual(tail.map(r=>r.typ),['odliczanie','pauza','zamknięcie','wygaszenie'])
    assert.equal(Number(tail[0].plan_s),p.czas_s)
    assert.equal(tail[0].do_wymówienia,z.finał.odliczanie)
    assert.equal(tail[2].do_wymówienia,z.finał.zdanie[p.rodzaj])
    if(p.szpada){const keys=p.kroki.map((s:{id:string})=>s.id);assert.deepEqual(keys.slice(-5),['WYB_B','K01','P04','K03','END']);assert.equal(keys[keys.indexOf('PRE')+1],'W10');assert.equal(p.kroki[keys.indexOf('PRE')].od_s,id==='full_weapon'?1245:840)}
  }
  const blocks=csv('Dane/Bloki.csv'),thoughts=csv('Dane/Mysli.csv')
  assert.equal(blocks.length,67);assert.equal(thoughts.length,21)
  for(const r of blocks){const b=z.bloki[r.blok],i=z.indeks[r.blok];assert.deepEqual([b.nazwa,b.czas_s,b.zasada,i.cel_na_ekran,i.dawka_na_ekran,i.warunek],[r.nazwa,Number(r.czas_s),r.zasada,r.cel,r.dawka,r.warunki])}
  for(const r of thoughts){const v={...z.mental.stałe,...z.mental.biblioteka}[r.id];assert.deepEqual([v.nazwa,v.tekst??v.zdanie,v.kiedy_stosować,v.co_ci_to_daje],[r.nazwa,r.treść,r.kiedy,r.korzyść])}
  const spars=csv('Dane/Sparingi.csv')
  assert.equal(spars.length,20);assert.equal(Object.keys(z.sparing).length,10)
  for(const r of spars){const v=z.sparing[r.sparing];assert.equal(v.audio_w_walce,false);assert.equal(v.czas_z_zejściem_s,v.maks_walka_s+v.min_zejście_s);assert.equal(Number(r.plan_z_rezerwą_s),z.programy[r.program].wariant_sparing.koniec_audio_s+v.czas_z_zejściem_s+20);assert.equal(v.wymiana_zdania_w_WYB_B,r.zdanie_w_WYB_B_od_9_s)}
  assert.deepEqual(z.lekcja,reference.nauka_rutyny);assert.deepEqual(z.komunikaty_systemowe,reference.komunikaty_systemowe)
  assert.deepEqual([z.audio.silnik,z.audio.głos,z.audio.backend,z.audio.kwantyzacja,z.audio.ode,z.audio.metoda],['Matcha-TTS Edge v2','male_voxcpm_2','WASM','INT8',2,'B'])
  const vec=JSON.parse(read('Testy/Wektory.json'))
  for(const a of vec.finał){assert.equal(a.oczekiwany_koniec_ms,['baza','odliczanie','pauza','zdanie','wygaszenie'].reduce((n,k)=>n+a[k+'_ms'],0));assert.equal(a.pauza_ms,z.finał.proponowana_przerwa_ms);assert.equal(a.wygaszenie_ms,a.muzyka?z.finał.proponowane_wygaszenie_ms:0)}
  for(const a of vec.montaż)assert.equal(a.blok==='PRE'?a.koniec_ms:a.do_ms,a.blok==='PRE'?a.mowa_ms+30000:a.koniec_mowy_ms+5000)
  for(const a of vec.alokacja){
    const lo:number[]=a.min_s,hi:number[]=a.max_s,pref:number[]=a.prefer_s,total:number=a.cel_s
    let best:number[]|undefined,cost=Infinity
    function visit(values:number[]){const i=values.length;if(i===lo.length){if(values.reduce((n,x)=>n+x,0)!==total)return;const c=values.reduce((n,x,j)=>n+(x-pref[j])**2,0);if(c<cost){best=values;cost=c}return}for(let x=hi[i];x>=lo[i];x-=5)visit([...values,x])}
    visit([])
    const min=lo.reduce((n,x)=>n+x,0),max=hi.reduce((n,x)=>n+x,0)
    assert.deepEqual(best??(min>total?'brakuje '+(min-total)+' s':'rezerwa '+(total-max)+' s'),a.oczekiwane)
  }
  assert.equal(vec.warianty_mentalne.length,11)
  for(const a of vec.warianty_mentalne){assert.ok(a.role.includes('walka'));assert.deepEqual(a.wypowiedzi,[...a.role,'walka']);assert.equal(a.czas_bazowy_s,['P01','P04','P05',...a.role.map((k:string)=>z.mental.bloki_przenoszone[k])].reduce((n,k)=>n+z.bloki[k].czas_s,0))}
  const cases=csv('Testy/Odbior.csv')
  assert.equal(cases.length,39);assert.deepEqual(cases.filter(r=>r.etap==='R07.1').map(r=>r.test),['D01','D02','D03','D04','D05','D06','D07'])
})

test('Kontrola pakietu: okna, role, źródło sparingu, prompty i protokół',()=>{
 const z=raw(),axis=csv('Dane/Os_solo.csv'),cases=csv('Testy/Odbior.csv')
 const windows=programIds.flatMap(id=>d.programy[id].kroki.flatMap(step=>{const b=d.bloki[step.id];return step.id==='PRE'?[[step.wystąpienie,step.od_s+5]]:b.odpowiedź_w_myślach?[[step.wystąpienie,step.od_s+b.odpowiedź_w_myślach.od_s]]:[]}))
 assert.equal(windows.length,8)
 assert.deepEqual(windows,axis.filter(r=>r.typ==='okno').map(r=>[r.wystąpienie,Number(r.plan_s)]))
 for(const {event} of expandedEvents(d))if(event.myśl)assert.equal(event.tekst,d.mental.stałe[event.myśl].tekst)
 for(const [k,v] of Object.entries(reference.sparing))for(const [f,val] of Object.entries(v as object))assert.deepEqual(z.sparing[k][f],val)
 assert.equal(z.sparing.B10.wymiana_zdania_w_WYB_B,z.bloki.WYB_B.zdarzenia[1].tekst)
 assert.deepEqual(z.finał.zdanie,{rozgrzewka:'Rozgrzewka zakończona.',dogrzewanie:'Dogrzewanie zakończone.',mental:'Trening mentalny zakończony.'})
 assert.ok(z.finał.poza_czasem_bazowym&&z.finał.dopisz_raz)
 assert.equal(z.mental.powtórka,'walka');assert.equal(z.mental.główna,'walka');assert.equal(z.mental.losuj,false);assert.equal(z.mental.mów_opisy,false)
 assert.deepEqual(reference.hierarchia_dla_Ali.pozycje.map((p:{id:string})=>p.id),Object.keys(z.mental.biblioteka))
 assert.equal(new Set(cases.map(r=>r.test)).size,39)
 for(const stage of new Set(cases.map(r=>r.etap))){
  const subset=cases.filter(r=>r.etap===stage),prompt=read('Prompty/'+stage+'.txt')
  for(const s of [stage,'Model zalecany','Rozumowanie','Wątek','Cel','Zakres','Ograniczenia','Odbiór','Raport',subset[0].test,subset.at(-1)!.test])assert.ok(prompt.includes(s),stage+' '+s)
 }
 assert.deepEqual([...new Set(csv('Testy/Protokol_R09.csv').map(r=>r.próba))].sort(),cases.filter(r=>r.etap==='R09').map(r=>r.test).sort())
})


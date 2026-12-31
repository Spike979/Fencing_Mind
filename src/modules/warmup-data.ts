export type Event = Readonly<{ od_s: number; typ: 'mowa' | 'sygnał'; tekst?: string; myśl?: string }>
export type Block = Readonly<{ nazwa: string; czas_s: number; zdarzenia: readonly Event[]; zasada: string; intensywność_orientacyjna: string; obciążenie_wypadami: number; odpowiedź_w_myślach?: { od_s: number; do_s: number } }>
export type Index = Readonly<{ grupa: string; rodzaj: 'ruch' | 'mental' | 'organizacja'; warunek: string; cel_na_ekran: string; dawka_na_ekran: string; w_kreatorze: string; alternatywy_czasu: readonly string[]; czas_bazowy_s: number; planowane_starty_sygnału_s: readonly number[]; chronione_odcinki_ruchu_s: readonly (readonly [number, number])[] }>
export type Step = Readonly<{ id: string; nazwa: string; od_s: number; do_s: number; czas_s: number; wystąpienie: string; ze_szpadą: boolean }>
export type Program = Readonly<{ nazwa: string; tryb: string; czas_s: number; kroki: readonly Step[]; rodzaj: 'rozgrzewka' | 'dogrzewanie' | 'mental'; szpada: boolean; limit_wypadów: number | null; wariant_sparing?: { koniec_audio_s: number; ostatnie_zadanie: string } }>
type Thought = Readonly<{ nazwa: string; kiedy_stosować: string; co_ci_to_daje: string }>
export type DefaultThought = Thought & Readonly<{ tekst: string }>
export type LibraryThought = Thought & Readonly<{ zdanie: string; sytuacja: string; kolejność: number }>
export type Catalog = Readonly<{ etap: string; wersja: string; programy: Readonly<Record<string, Program>>; bloki: Readonly<Record<string, Block>>; indeks: Readonly<Record<string, Index>>; dodatkowe_solo: readonly string[]; wycofane: readonly string[]; poza_audio: readonly string[]; mental: { stałe: Readonly<Record<string, DefaultThought>>; biblioteka: Readonly<Record<string, LibraryThought>>; kolejność_domyślna: readonly string[] }; sparing: Readonly<Record<string, { nazwa: string; dawka: string; czas_z_zejściem_s: number; wymiana_zdania_w_WYB_B:string }>>; finał: { zdanie: Record<Program['rodzaj'], string>; poza_czasem_bazowym: boolean }; kreator: { zależności_wszystkie_po_jednym_z: Record<string, readonly (readonly string[])[]> } }>
type Segment = {ruch:string; czas_s:number} | {ruch:string; liczba:number; okno_s:number}
export type Movement = Readonly<{
  nazwa:string; dawka:string; wprowadzenie:string; czas_s:number; ruch_s:number
  zdarzenia:readonly Event[]
  odcinki:readonly {od_s:number;do_s:number;typ:'ruch'|'regeneracja'|'przejście'}[]
  dawka_strukturalna:{tryb:'czas'|'powtórzenia';segmenty:readonly Segment[]}
}>
export type CurrentCatalog = Catalog & {r07_3:{
  podsumowanie_programów:Readonly<Record<string,unknown>>
  karty:readonly {id:string;nazwa:string;warianty:readonly string[]}[]
  aliasy_nowego_wyboru:Readonly<Record<string,string>>
  kolejność_faz:readonly string[]
  tylko_w_kontekście:readonly string[]
  bloki_ruchowe:Readonly<Record<string,Movement>>
}}
const currentTimes={full_weapon:1719,short_weapon:1200,re5:298,re10:599,re15:898,mind:180,reset:100}
const expected = { full_weapon: [1780, 6], short_weapon: [1275, 6], re5: [300, 0], re10: [600, 2], re15: [900, 2], mind: [180, 0], reset: [100, 0] } as const
export const programIds = Object.keys(expected) as (keyof typeof expected)[]
export type ProgramId = typeof programIds[number]
function check(condition: unknown, path: string): asserts condition {
  if (!condition) throw new Error('Nieprawidłowe dane rozgrzewki: ' + path)
}
const str = (v: unknown) => typeof v === 'string' && v.trim().length > 0
const nn = (v: unknown) => Number.isInteger(v) && Number(v) >= 0
const record = (v: unknown) => v !== null && typeof v === 'object' && !Array.isArray(v)
function freeze<T>(value: T): T {
  if (value && typeof value === 'object') { for (const child of Object.values(value)) freeze(child); Object.freeze(value) }
  return value
}
export function readWarmupCatalog(raw: unknown): Catalog {
  check(record(raw), 'katalog')
  const d = raw as Catalog
  const current=d.etap==='R07.3' && d.wersja==='1.1-propozycja'
  check(current || (d.etap === 'R07B' && d.wersja === '1.0'), 'wersja')
  check(record(d.bloki) && record(d.indeks) && record(d.programy) && record(d.mental) && record(d.sparing) && record(d.kreator) && record(d.finał), 'sekcje')
  check(Array.isArray(d.wycofane) && Array.isArray(d.poza_audio) && Array.isArray(d.dodatkowe_solo), 'listy')
  const excluded = new Set([...d.wycofane, ...d.poza_audio]), blocks = Object.entries(d.bloki)
  check(blocks.length === 67 && Object.keys(d.indeks).length === 67, 'liczba bloków')
  for (const [id,b] of blocks) {
    const path = 'bloki.'+id, ix = d.indeks[id]
    check(record(b) && !excluded.has(id) && str(b.nazwa) && nn(b.czas_s) && b.czas_s > 0 && nn(b.obciążenie_wypadami) && typeof b.zasada === 'string' && typeof b.intensywność_orientacyjna === 'string', path)
    check(record(ix) && ['ruch','mental','organizacja'].includes(ix.rodzaj) && str(ix.grupa) && str(ix.warunek) && str(ix.cel_na_ekran) && str(ix.dawka_na_ekran) && ix.czas_bazowy_s === b.czas_s && Array.isArray(ix.alternatywy_czasu) && ix.alternatywy_czasu.every(a=>Object.hasOwn(d.bloki,a)) && Array.isArray(ix.chronione_odcinki_ruchu_s) && Array.isArray(ix.planowane_starty_sygnału_s), 'indeks.'+id)
    check(Array.isArray(b.zdarzenia) && b.zdarzenia.length>0 && b.zdarzenia[0].od_s===0, path+'.zdarzenia')
    let previous=-1
    for (const [i,e] of b.zdarzenia.entries()) {
      check(nn(e.od_s) && e.od_s>previous && e.od_s<b.czas_s && ((e.typ==='mowa' && str(e.tekst)) || (e.typ==='sygnał' && !Object.hasOwn(e,'tekst'))), path+'.zdarzenia.'+i)
      previous=e.od_s
    }
    const w=b.odpowiedź_w_myślach
    if(w) check(nn(w.od_s) && w.do_s===w.od_s+5 && w.do_s<=b.czas_s && !b.zdarzenia.some(e=>e.od_s>=w.od_s&&e.od_s<w.do_s),path+'.okno')
    for(const [lo,hi] of ix.chronione_odcinki_ruchu_s) check(nn(lo)&&lo<hi&&hi<=b.czas_s&&ix.planowane_starty_sygnału_s.includes(lo),path+'.odcinek')
  }
  for(const [k,n] of [['ruch',48],['mental',11],['organizacja',8]] as const) check(Object.values(d.indeks).filter(i=>i.rodzaj===k).length===n,'indeks.'+k)
  check(Object.keys(d.programy).length===7,'programy')
  const occurrences=new Set<string>(), used=new Set<string>(); let events=0
  for(const id of programIds) {
    const p=d.programy[id]
    check(record(p)&&str(p.nazwa)&&str(p.tryb)&&Array.isArray(p.kroki)&&['rozgrzewka','dogrzewanie','mental'].includes(p.rodzaj)&&typeof p.szpada==='boolean','programy.'+id)
    let t=0,lunges=0; const prior:string[]=[]
    for(const [i,s] of p.kroki.entries()){
      const path='programy.'+id+'.kroki.'+i
      check(record(s)&&str(s.id)&&Object.hasOwn(d.bloki,s.id)&&!excluded.has(s.id),path+'.id')
      const b=d.bloki[s.id]
      check(str(s.wystąpienie)&&!occurrences.has(s.wystąpienie),path+'.wystąpienie')
      check(nn(s.od_s)&&s.od_s===t&&s.czas_s===b.czas_s&&s.do_s===t+b.czas_s&&s.nazwa===b.nazwa,path+'.czas')
      check(typeof s.ze_szpadą==='boolean'&&s.ze_szpadą===(p.szpada&&['W10','W11','W12','W13','N01','N02'].includes(s.id)),path+'.szpada')
      for(const group of d.kreator.zależności_wszystkie_po_jednym_z[s.id]??[]) check(group.some(k=>prior.includes(k)),path+'.zależność')
      prior.push(s.id); occurrences.add(s.wystąpienie);used.add(s.id);t=s.do_s;lunges+=b.obciążenie_wypadami;events+=b.zdarzenia.length
    }
    check(t===p.czas_s&&t===(current?currentTimes[id]:expected[id][0])&&lunges===expected[id][1]&&prior.filter(k=>k==='F08').length<=1,'programy.'+id+'.sumy')
    check(p.szpada===(id==='full_weapon'||id==='short_weapon'),'programy.'+id+'.szpada')
  }
  check(occurrences.size===(current?113:111)&&events===(current?428:530),'wystąpienia i zdarzenia')
  const extras=current?7:9
  check(d.dodatkowe_solo.length===extras&&new Set(d.dodatkowe_solo).size===extras&&d.dodatkowe_solo.every(k=>Object.hasOwn(d.bloki,k)&&!used.has(k)&&d.indeks[k].rodzaj==='ruch')&&blocks.filter(([k])=>!used.has(k)).length===(current?8:9),'dodatkowe_solo')
  check(record(d.mental.stałe)&&record(d.mental.biblioteka)&&Array.isArray(d.mental.kolejność_domyślna)&&d.mental.kolejność_domyślna.join(',')==='presja,walka,prowadzenie','mental')
  check(Object.keys(d.mental.stałe).length===3&&Object.keys(d.mental.biblioteka).length===18&&new Set(Object.values(d.mental.biblioteka).map(x=>x.sytuacja)).size===7,'mental.liczba')
  for(const [k,v] of Object.entries(d.mental.stałe)) check(str(v.nazwa)&&str(v.tekst)&&str(v.kiedy_stosować)&&str(v.co_ci_to_daje),'mental.stałe.'+k)
  for(const [k,v] of Object.entries(d.mental.biblioteka)) check(str(v.nazwa)&&str(v.zdanie)&&str(v.sytuacja)&&str(v.kiedy_stosować)&&str(v.co_ci_to_daje),'mental.biblioteka.'+k)
  if(current){
    const r=(d as CurrentCatalog).r07_3
    check(r?.aliasy_nowego_wyboru?.G03==='G08'&&Object.keys(r.aliasy_nowego_wyboru).length===1&&!used.has('G03'),'alias')
    const ids=r.karty.flatMap(card=>card.warianty)
    check(r.karty.length===28&&ids.length===45&&new Set(ids).size===45&&r.tylko_w_kontekście.join()==='K01,K03','karty')
    check(r.kolejność_faz.length===7&&Object.keys(r.bloki_ruchowe).length===48,'fazy i ruchy')
    for(const [id,index] of Object.entries(d.indeks)){
      if(index.rodzaj!=='ruch')continue
      const m=r.bloki_ruchowe[id],b=d.bloki[id],path='ruch.'+id
      check(m&&ids.includes(id)===(id!=='G03'&&!r.tylko_w_kontekście.includes(id))&&r.kolejność_faz.includes(index.grupa),path)
      check(m.czas_s===b.czas_s&&m.dawka===index.dawka_na_ekran&&JSON.stringify(m.zdarzenia)===JSON.stringify(b.zdarzenia),path+'.treść')
      const windows=m.odcinki.filter(o=>o.typ==='ruch')
      const dose=m.dawka_strukturalna
      check(windows.length>0&&windows.length===dose.segmenty.length&&windows.reduce((n,w)=>n+w.do_s-w.od_s,0)===m.ruch_s,path+'.czas')
      check(JSON.stringify(windows.map(w=>[w.od_s,w.do_s]))===JSON.stringify(index.chronione_odcinki_ruchu_s)&&
        windows.map(w=>w.od_s).join()===b.zdarzenia.filter(e=>e.typ==='sygnał').map(e=>e.od_s).join(),path+'.sygnały')
      for(const [i,segment] of dose.segmenty.entries()){
        const length=windows[i].do_s-windows[i].od_s
        check(str(segment.ruch)&&('liczba' in segment?dose.tryb==='powtórzenia'&&nn(segment.liczba)&&segment.liczba>0&&segment.okno_s===length:dose.tryb==='czas'&&segment.czas_s===length),path+'.dawka')
      }
    }
  }
  return freeze(d)
}
export function exerciseGroups(d: Catalog) {
  if('r07_3' in d)return (d as CurrentCatalog).r07_3.karty.map(c=>({title:c.nazwa,ids:[...c.warianty]}))
  const groups=new Map<string,string[]>()
  for(const [id,ix] of Object.entries(d.indeks)){
    if(ix.rodzaj!=='ruch'||ix.w_kreatorze==='tylko w kontekście')continue
    const title=d.bloki[id].nazwa,ids=groups.get(title)??[]
    ids.push(id);groups.set(title,ids)
  }
  return [...groups].map(([title,ids])=>({title,ids}))
}
export function expandedEvents(d: Catalog) {
  return programIds.flatMap(program=>d.programy[program].kroki.flatMap(step=>d.bloki[step.id].zdarzenia.map(event=>({program,step,event,time:step.od_s+event.od_s}))))
}

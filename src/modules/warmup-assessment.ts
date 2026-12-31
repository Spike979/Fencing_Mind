import records from '../../docs/R07.3B_v1.0/01_mapa_48.json' with {type:'json'}
import rules from '../../docs/R07.3B_v1.0/02_reguly.json' with {type:'json'}
import type { CurrentCatalog } from './warmup-data.ts'
import type { Conditions, Exercise, Occurrence, PhysicalTemplate, Plan } from './warmup-plan.ts'

export const areas=rules.obszary
export type Area=keyof typeof areas
export const cardLimit=rules.karty_max
const movements:Record<string,typeof records.G07>=records
type Profile={kolejność:string[];pierwszy_wybór:Partial<Record<Area,string>>;dodatkowo_zalicza:Partial<Record<Area,string[]>>}
const profiles:Record<PhysicalTemplate,Profile>=rules.cele
const prerequisites:Record<string,string[][]>=rules.poprzedniki_AND_z_grup_OR
export type ExerciseTip={ids:readonly string[];reason:string;area?:Area}
export function needsPurpose(p:Plan){
  return !!p.swobodny&&!p.cel_potwierdzony&&!p.tylko_wybrane&&p.szablon==='full_weapon'
}
export function prerequisitesFor(id:string,armed:boolean){
  if(armed&&id!=='PRE'&&id!=='W10'&&!Object.hasOwn(prerequisites,id))return rules.przed_N02_z_bronią
  return prerequisites[id]??[]
}
export function preferredVariant(p:Plan,options:readonly string[]){
  const defaults=Object.values(profiles[p.szablon as PhysicalTemplate].pierwszy_wybór)
  return options.find(id=>defaults.includes(id))??options[0]
}
export const isVerified=(e:Exercise)=>e.wypady!==null&&e.serie_szybkie!==null&&e.poziom!=='nieustalona'&&e.kontrola==='sprawdzono na treningu'

const details={
  kostka:'Mobilizacja stawu skokowego', biodro:'Ruchomość bioder', bark:'Praca barków',
  dłoń:'Nadgarstki i palce', dystans:'Kontrola dystansu',
}
const labels:Record<string,string>={
  ...details,
  krótki_rozruch:'Jeśli chcesz dłuższego rozruchu, rozważ dłuższy trucht.',
  tylko_dodatek:'Masz już lekki ruch. Możesz dołączyć płynny rozruch.',
  własne:'Sprawdź, co obejmuje własne ćwiczenie.',
  dawka:'Sprawdź też długość ćwiczeń.',
}

// Never infer a dose from the duration of a recording. Compare only like units.
function checkDose(e:Exercise,ids:string[],catalog:CurrentCatalog){
  const pool=ids.flatMap(id=>[id,...catalog.indeks[id].alternatywy_czasu]).map(id=>catalog.r07_3.bloki_ruchowe[id])
  const dose=e.powtórzenia.trim()
  const windows=e.okna.filter(w=>/^ruch/i.test(w.rola))
  const seconds=windows.reduce((sum,w)=>sum+(w.do_ms-w.od_ms)/1000,0)
  const time=dose.match(/^(\d+)\s*(s|sekund[ay]?|min|minut[ay]?)$/iu)
  const stated=time?Number(time[1])*(time[2].startsWith('min')?60:1):null
  const count=dose.match(/^(\d+)\s+(powtórze(?:nia|ń|nie)|prób(?:y|a)?|wypad(?:y|ów)?|wyprost(?:y|ów)?)$/iu)
  return pool.some(m=>{
    if(m.dawka_strukturalna.tryb==='czas'){
      if(stated!==null)return stated>=m.ruch_s&&(!windows.length||seconds>=m.ruch_s)
      return m.dawka===dose||(!count&&seconds>=m.ruch_s)
    }
    if(m.dawka===dose)return true
    if(!count||!m.dawka.includes(count[2].slice(0,4)))return false
    return Number(count[1])>=m.dawka_strukturalna.segmenty.reduce((sum,x)=>sum+('liczba' in x?x.liczba:0),0)
  })
}

export function assessFunctions(p:Plan,steps:readonly Occurrence[],conditions:Conditions,catalog:CurrentCatalog,controls:string[],conflict:boolean,speed:number){
  const profile=profiles[p.szablon as PhysicalTemplate]
  const seen=new Set<string>(),declared=new Set<Area>()
  const uwagi:string[]=[],braki:Area[]=[],covered:Area[]=[],queue:ExerciseTip[]=[]
  const uncertain=needsPurpose(p)
  const evaluate=profile&&steps.length&&!p.tylko_wybrane&&!uncertain
  let unclassified=false,checkLength=false
  const options=(area:Area)=>[...areas[area].zalicza_jeden_z,...(profile.dodatkowo_zalicza[area]??[])]
  if(profile)for(const step of steps){
    const e=step.migawka
    if(!e){
      if(Object.hasOwn(movements,step.id))seen.add(movements[step.id].nowy_id)
      continue
    }
    if(e.kategoria==='Organizacja')continue
    const base=e.bazowy_id&&movements[e.bazowy_id]?.nowy_id
    if(base){seen.add(base);continue}
    if(!e.funkcja)unclassified=true
    if(e.funkcja){
      if(e.funkcja!=='blade'||e.wymagania.includes('szpada'))declared.add(e.funkcja)
      else unclassified=true
    }
    if(!checkDose(e,base?[base]:e.funkcja?options(e.funkcja):[],catalog))checkLength=true
  }
  if(evaluate){
    for(const area of profile.kolejność as Area[]){
      const allowed=options(area)
      if(declared.has(area)||allowed.some(id=>seen.has(id))){covered.push(area);continue}
      braki.push(area)
      const first=profile.pierwszy_wybór[area]!
      const unavailable=area==='blade'&&!conditions.szpada
      // A function can be covered by lunges, but the assistant never prescribes
      // extra lunges or a second speed set to satisfy a quota.
      const ids=[...new Set([first,...allowed])].filter(id=>{
        const m=movements[id]
        return m.do_wyboru&&!m.wypady&&!(m.serie_F08&&speed>0)&&
          (!rules.szpada.includes(id)||(conditions.szpada&&p.rodzaj==='rozgrzewka'))
      })
      queue.push({area,ids:unavailable?[]:ids,reason:areas[area].powód})
    }
    if(p.rodzaj==='rozgrzewka'){
      for(const key of Object.keys(details)){
        if((key==='kostka'||key==='biodro')&&braki.includes('mob'))continue
        if(![...seen].some(id=>movements[id].rola.includes(key)))uwagi.push(key)
      }
      if(!braki.includes('start')&&['G01','G04'].some(id=>seen.has(id))&&!['T2','T10','T15','G07'].some(id=>seen.has(id)))uwagi.push('krótki_rozruch')
    }
    if(braki.includes('start')&&[...seen].some(id=>movements[id].rola.includes('lekki')))uwagi.push('tylko_dodatek')
  }
  if(unclassified)uwagi.push('własne')
  if(checkLength)uwagi.push('dawka')
  // Optional actions never participate in scoring or in the primary queue.
  const extras:ExerciseTip[]=[]
  const hasRole=(role:string)=>[...seen].some(id=>movements[id].rola.includes(role))
  const suggest=(id:string,reason:string)=>{
    if(!seen.has(id)&&!queue.some(t=>t.ids[0]===id))extras.push({ids:[id],reason})
  }
  if(profile&&steps.length&&!uncertain&&!conflict){
    const fragment=p.tylko_wybrane
    if(uwagi.includes('kostka')||(fragment&&hasRole('biodro')&&!hasRole('kostka')))
      suggest('M01','Przećwicz ugięcie nogi w wykroku.')
    if(uwagi.includes('biodro')||(fragment&&hasRole('kostka')&&!hasRole('biodro')))
      suggest('M02','Rozruszaj biodra i utrzymaj równowagę na jednej nodze.')
    if(uwagi.includes('bark'))
      suggest(p.szablon==='short_weapon'?'K3':'M05','Rozruszaj barki przed pracą ręki.')
    if(uwagi.includes('dłoń')||(fragment&&seen.has('W10')&&!hasRole('dłoń')))
      suggest('M06','Rozluźnij nadgarstki i palce przed pracą dłoni.')
    // W10 already checks the grip when it is a prerequisite of W12.
    if(p.rodzaj==='rozgrzewka'&&conditions.szpada&&!braki.includes('blade')&&
      (!fragment||steps.some(s=>s.id==='PRE')))
      suggest('W10','Sprawdź siłę chwytu przy wyproście ręki ze szpadą.')
    if(uwagi.includes('dystans')||(fragment&&hasRole('kroki')&&!hasRole('dystans')))
      suggest('F07','Przećwicz odejście i powrót na właściwą odległość.')
  }
  const notes=uwagi.filter(key=>['własne','dawka','tylko_dodatek'].includes(key)).map(key=>labels[key])
  const kolejka=queue.map(t=>t.ids[0]??'WARUNKI')
  const stan=!profile?'poza_zakresem':!steps.length?'pusty':conflict?'sprawdź':uncertain?'wybierz_cel':
    p.tylko_wybrane?'wycinek':braki.length?'uzupełnij':'bez_głównych_braków'
  const karty=conflict?[]:kolejka.slice(0,cardLimit)
  return {stan,kontrole:controls,braki,covered,kolejka,karty,uwagi,queue,extras,notes,optional:uwagi.map(key=>labels[key])}
}


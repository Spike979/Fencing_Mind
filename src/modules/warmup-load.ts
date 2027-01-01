import { needsPurpose } from './warmup-assessment.ts'
import { catalog, currentId, legacy, newPlan, sourceId, stepCatalog, stepName, stepSeconds, version, weaponNeeded, type Exercise, type Occurrence, type PhysicalTemplate, type Plan } from './warmup-plan.ts'

export const policy='R07.3E.2A-1.1'
export type Context={incomplete?:string[];stop?:boolean;pain?:boolean;lostControl?:boolean;elapsed?:number;longPause?:boolean;tired?:boolean;cold?:boolean;prepared?:boolean;harder?:string[];space?:boolean}
export type Finding={id:string;level:number;metric:string;value:number;text:string;step:number}
type Dose={n:number;seconds:number;count:number;parts:number[];name:string;ids:string[]}
const budgets={full_weapon:1800,short_weapon:1200,re5:300,re10:600,re15:900}
const groups:Record<string,[string,string]>={}
// Map E.2A. A shared area or load group is not an identity.
for(const [group,regions,ids] of [
  ['bieg','SKB','G07 T2 T10 T15 G04 G01 G09'],['bok','SKB','G08'],['marsz','SKB','G05 G02'],
  ['kostka','SK','M01'],['biodra','B','M02 M03'],['tułów','T','M04'],['barki','R','M05 K3'],
  ['dłoń','D','M06'],['stopa','S','M07 A02'],['ugięcia','KB','A01 P3 A05'],['ugięcia','SKB','A04 SHORT'],
  ['równowaga','SKB','A03'],['garda','SKBT','F01'],['kroki','SKB','F02 TWO'],['tempo','SKB','F03 PRO F09'],
  ['hamowanie','SKB','F06 STOP'],['dystans','SKB','F07 N04'],['wypady','SKBTR','F04 F05'],
  ['przyspieszenie','SKB','F08'],['broń','RD','W10 W11 W13'],['broń','SKBRD','W12'],
  ['dystans','SKBR','N02'],['wypady','SKBTRD','N01'],['koordynacja','SKBR','N03'],
  ['finał','SKBR','K01'],['finał','SKB','K03'],
])for(const id of ids.split(' '))groups[id]=[group,regions]
const aliases:Record<string,string>={G07:'T2',T15:'T2',T10:'T2',A01:'P3',A04:'SHORT',F02:'TWO',F03:'PRO',F06:'STOP'}
const keyOf=(id:string)=>aliases[currentId(id)]??currentId(id)
const sum=(values:number[])=>values.reduce((a,b)=>a+b,0)
const plus=(values:Record<string,number>,key:string,n:number)=>{values[key]=(values[key]??0)+n}
const script=(e:Exercise)=>JSON.stringify([e.czas_s,e.zdarzenia.map(x=>[x.typ,x.od_ms,x.typ==='mowa'?x.tekst:''])])
const originals=new Map<string,string>()
function identify(e:Exercise){
  if(!originals.size)for(const data of [legacy,catalog])for(const id of Object.keys(groups)){
    const b=data.bloki[id]
    if(b)originals.set(JSON.stringify([b.czas_s,b.zdarzenia.map(x=>[x.typ,x.od_s*1000,x.tekst??''])]),id)
  }
  return originals.get(script(e))
}
export function technique(s:Occurrence){
  const e=s.migawka
  if(!e||e.bazowy_id)return keyOf(sourceId(s))
  const original=identify(e)
  if(original)return keyOf(original)
  // Ignore the spoken title. Never merge by title or category alone.
  const text=e.zdarzenia.map(x=>x.typ==='mowa'?x.tekst.replace(e.nazwa,'').trim().toLowerCase():'').join('|')
  return 'user:'+JSON.stringify([text,e.kategoria,e.wymagania,e.okna.map(w=>[w.od_ms,w.do_ms]),e.wypady,e.serie_szybkie])
}
// A library entry can have several saved scripts. Link their fingerprints
// by source ID while keeping structural matches between independent entries.
function ownIdentities(steps:Occurrence[]){
  const links=new Map<string,string>()
  function root(key:string){
    let result=key
    while(links.has(result))result=links.get(result)!
    if(result!==key)links.set(key,result)
    return result
  }
  for(const s of steps){
    if(!s.migawka||s.migawka.bazowy_id||!known(s)||!stepValid(s)||!isPhysical(s))continue
    const key=technique(s)
    if(!key.startsWith('user:'))continue
    const source=root(s.id),fingerprint=root(key)
    if(source!==fingerprint){
      if(source===s.id)links.set(source,fingerprint)
      else links.set(fingerprint,source)
    }
  }
  for(const key of links.keys())root(key)
  return links
}
export function planTechnique(s:Occurrence,links:Map<string,string>){
  const key=technique(s)
  return key.startsWith('user:')?links.get(s.id)??links.get(key)??key:key
}
export const upper=(x:number,a:number,b:number)=>x>b?4:x>a?3:0
export const exposure=(x:number,b:number)=>upper(x,Math.max(1.5*b,b+60),Math.max(2*b,b+120))
export const increase=(x:number,b:number)=>b?(upper(x,3*b,6*b)||Number(x>b)):0
export const excess=(x:number)=>upper(x,2,4)||Number(x>0)
export const gapLevel=(s:number)=>s<8?4:s<16?3:0
export const proportions=(m:number,f:number)=>m>=300&&4*Math.min(f,m-f)<m?3:0
export const minimum=(m:number,f:number,ref?:number)=>ref===undefined?
  (m<240||f<100?3:m<510||f<145?1:0):(3*m<ref?3:2*m<ref?1:0)
export const durationLevel=(t:number,b=Infinity)=>t>3600?5:t>2700||t>2*b?4:t>1.5*b?3:0
const counted=(id:string)=>id==='K03'?[1]:catalog.r07_3.bloki_ruchowe[id]?.dawka_strukturalna.segmenty.flatMap(x=>'liczba' in x?[x.liczba]:[])??[]
const bilateral=new Set(['M01','M02','M03','M04','A04','SHORT','A05'])
function partsOf(id:string){
  const parts=counted(id)
  return bilateral.has(id)&&parts.length===1?[parts[0]/2,parts[0]/2]:parts
}
function parseCounts(e:Exercise){
  if(e.liczniki)return e.liczniki
  const dose=e.powtórzenia.trim().toLowerCase()
  const bySide=dose.match(/^po\s*(\d+)\s+(?:na|w)\b/)
  if(bySide)return [Number(bySide[1]),Number(bySide[1])]
  const sides=dose.match(/^(?:po )?(\d+).*?(?:praw|pierwsz).*?(\d+).*?(?:lew|drug)/)
  if(sides)return sides.slice(1).map(Number)
  const count=dose.match(/^(\d+)\s*(?:$|powt|prób|wyprost|wypad|razy|cykl|start|sygnał|półprzysiad)/)
  return count?[Number(count[1])]:[]
}
const validInt=(n:number,min=0)=>Number.isSafeInteger(n)&&n>=min
const known=(s:Occurrence)=>s.wersja===version||s.wersja==='R07B-1.0'
export function isPhysical(s:Occurrence){
  const e=s.migawka
  if(!e)return catalog.indeks[s.id]?.rodzaj==='ruch'
  if(e.bazowy_id)return catalog.indeks[e.bazowy_id]?.rodzaj==='ruch'
  return e.kategoria!=='Organizacja'||!!e.wypady||!!e.serie_szybkie||!!e.szybkie_próby||e.okna.some(w=>/^ruch/i.test(w.rola))
}
export function stepValid(s:Occurrence){
  const e=s.migawka,b=stepCatalog(s).bloki[s.id]
  if(!validInt(s.czas_s,e?.brak_czasu?0:1)||!validInt(s.serie,1)||!validInt(s.przerwa_po_s)||!validInt(s.między_s??0)||
    !validInt(stepSeconds(s))||typeof s.blokada!=='boolean'||typeof s.wersja!=='string'||!s.wersja||
    !s.uid?.startsWith('user.')||s.ze_szpadą!==undefined&&(typeof s.ze_szpadą!=='boolean'||sourceId(s)!=='N02'))return false
  if(s.źródło==='fabryczne')return e===null&&(s.id==='K02'||!!b&&(!known(s)||s.czas_s===b.czas_s))
  if(!e||s.źródło!=='własne'||e.id!==s.id||!s.id.startsWith('user.')||e.czas_s!==s.czas_s||
    !!e.bazowy_id!==(e.pochodzenie==='kopia')||e.bazowy_id&&(!stepCatalog(s).bloki[e.bazowy_id]||s.wersja!==(e.wersja_źródła??'R07B-1.0')))return false
  if([e.wypady,e.serie_szybkie,e.szybkie_próby??null].some(n=>n!==null&&!validInt(n)))return false
  if(e.brak_czasu)return !e.czas_s&&!e.okna.length&&!e.zdarzenia.length&&!e.bazowy_id&&s.serie===1
  if(!e.zdarzenia.length||e.zdarzenia[0].typ!=='mowa'||e.zdarzenia[0].od_ms!==0||
    e.zdarzenia.some((x,i)=>!validInt(x.od_ms)||x.od_ms>=s.czas_s*1000||i>0&&x.od_ms<=e.zdarzenia[i-1].od_ms)||
    e.okna.some((w,i)=>!validInt(w.od_ms)||!validInt(w.do_ms)||w.od_ms>=w.do_ms||w.do_ms>s.czas_s*1000||i>0&&w.od_ms<e.okna[i-1].do_ms))return false
  const matched=identify(e)
  if(matched&&e.bazowy_id&&currentId(matched)!==currentId(e.bazowy_id))return false
  if(matched&&!e.bazowy_id&&['F04','F05','F08','N01','W10','W11','W12','W13'].includes(matched))return false
  if(e.bazowy_id){
    const src=stepCatalog(s).bloki[e.bazowy_id]
    if(src.obciążenie_wypadami&&e.wypady!==null&&e.wypady!==src.obciążenie_wypadami)return false
    if(e.bazowy_id==='F08'&&(e.serie_szybkie===0||e.szybkie_próby===0))return false
    if(stepCatalog(s)===catalog&&(matched||['F04','F05','F08','N01'].includes(e.bazowy_id))){
      const windows=catalog.r07_3.bloki_ruchowe[e.bazowy_id].odcinki
      if(e.okna.length!==windows.length||windows.some((w,i)=>e.okna[i].od_ms!==1000*w.od_s||e.okna[i].do_ms!==1000*w.do_s||e.okna[i].rola!==w.typ))return false
    }
  }
  return true
}

function measure(p:Plan,steps:Occurrence[],T:number,findings:Finding[]){
  const identity=ownIdentities(steps)
  const values:Record<string,number>={T,O:0,F:0,M:0,S:0,K:0,B:0,Tu:0,R:0,D:0,run:0,aero:0,lunges:0,fast:0,acc:0,stops:0,peak:0,unknown:0}
  const group:Record<string,number>={},doses=new Map<string,Dose>(),unmatched=new Map<string,number>()
  const gaps:number[]=[],keys=new Map<string,string>(),uids=new Set<string>()
  let cluster=0,rest=0,partial=false,uncertain=false
  for(const [step,s] of steps.entries()){
    const flag=(id:string,level:number,text:string,metric=id,value=level)=>findings.push({id,level,text,metric,value,step})
    if(!stepValid(s)||uids.has(s.uid)){
      flag('D02',5,'Sprawdź dane, czas i liczbę serii ćwiczenia.')
      if(!s.migawka&&validInt(s.serie,1))values.lunges+=(catalog.bloki[s.id]?.obciążenie_wypadami??0)*s.serie
      continue
    }
    uids.add(s.uid)
    const unknownVersion=!known(s)||sourceId(s)==='K02'
    if(unknownVersion){partial=true;flag('D03',5,'Nie znam tej wersji ćwiczenia. Zastąp ją na kopii.')}
    if(unknownVersion&&!s.migawka)continue
    if(!unknownVersion&&!isPhysical(s)){rest+=stepSeconds(s);continue}
    const e=s.migawka,id=currentId(e?.bazowy_id??(e?identify(e)??s.id:s.id)),n=s.serie
    const ix=stepCatalog(s).indeks[sourceId(s)]
    const m=!unknownVersion&&stepCatalog(s)===catalog?catalog.r07_3.bloki_ruchowe[id]:undefined
    const windows=e?e.okna.filter(w=>/^ruch/i.test(w.rola)).map(w=>[w.od_ms/1000,w.do_ms/1000]):
      m?m.odcinki.filter(x=>x.typ==='ruch').map(x=>[x.od_s,x.do_s]):ix?.chronione_odcinki_ruchu_s??[]
    const lengths=windows.map(([a,b])=>b-a)
    const seconds=sum(lengths),total=seconds*n
    const base=unknownVersion?undefined:stepCatalog(s).bloki[id],lunges=e?.wypady??base?.obciążenie_wypadami??0
    const f08=!unknownVersion&&id==='F08'
    const acc=e?.serie_szybkie??Number(f08),fast=e?.szybkie_próby??(f08?2:acc)
    const starts=lunges+fast
    const reference=unknownVersion?[]:partsOf(id)
    let parts=reference
    if(e&&(!m||e.liczniki||e.powtórzenia!==m.dawka&&e.powtórzenia!==ix?.dawka_na_ekran)){
      parts=parseCounts(e)
      if(!parts.length&&reference.length){partial=true;flag('U02',1,'Sprawdź dawkę własnego ćwiczenia.')}
    }
    const count=sum(parts)
    if(e){
      const signals=e.zdarzenia.filter(x=>x.typ==='sygnał')
      const tooMany=lengths.some((t,i)=>{
        const [a,b]=windows[i]
        const local=signals.filter(x=>x.od_ms>=a*1000&&x.od_ms<b*1000).length
        return local>t||parts.length===lengths.length&&parts[i]>t*(e.osobne_sygnały||starts&&count===starts?1:10)
      })
      if(parts.some(x=>!validInt(x))||!validInt(count*n)||!validInt(starts*n)||!validInt(acc*n)||acc>fast||fast>0&&!acc||
        (count>0&&count<starts)||!unknownVersion&&matchedConflict(e,id,count,reference))flag('D02',5,'Sprawdź zgodność dawki i źródła.')
      if(!e.brak_czasu&&(count>seconds*10||Math.max(starts,signals.length,e.osobne_sygnały?count:0)>seconds||tooMany||
        signals.some(x=>!windows.some(([a,b])=>x.od_ms>=a*1000&&x.od_ms<b*1000))))
        flag('U04',5,'Sprawdź liczbę prób i czas na ruch. Popraw dawkę albo czas.')
      // P12a uses the explicit timeline even when no script can be executed.
      if(unknownVersion)continue
      if(!seconds||e.nieznana_broń){partial=true;flag('U01',5,e.nieznana_broń?'Ustal, czy potrzebujesz szpady.':'Uzupełnij czas ruchu.')}
      if(!groups[id]){
        partial=true
        const unit=e.jednostka??'powtórzenia'
        unmatched.set(unit,(unmatched.get(unit)??0)+Math.max(count,starts)*n)
        const unknown=e.wypady===null||e.serie_szybkie===null||!!acc&&e.szybkie_próby===undefined||
          starts>1&&windows.length<starts||e.poziom==='szybka'&&!starts
        uncertain||=unknown
        flag('U02',unknown?4:1,unknown?'Nie znam pełnego obciążenia. Sprawdź szybkie próby i przerwy.':'Nie znam pełnego obciążenia.')
      }
      if(m&&seconds<Math.min(...[id,...(ix?.alternatywy_czasu??[])].map(k=>catalog.r07_3.bloki_ruchowe[k].ruch_s)))flag('U03',1,'Ruch jest krótszy niż w bibliotece.')
      if(reference.length&&parts.length&&reference.some((_,i)=>!parts[i]))flag('U03',3,'Sprawdź obie strony i części ćwiczenia.')
      else if(reference.length&&parts.some((x,i)=>x<Math.min(...[id,...(ix?.alternatywy_czasu??[])].map(k=>partsOf(k)[i]??0))))flag('U03',1,'Dawka jest mniejsza niż w bibliotece.')
    }
    const key=planTechnique(s,identity)
    keys.set(s.uid,key)
    const d=doses.get(key)??{n:0,seconds:0,count:0,parts:[],name:stepName(s),ids:[]}
    d.n+=n;d.seconds+=total;d.count+=n*count;d.ids.push(id)
    parts.forEach((v,i)=>{d.parts[i]=(d.parts[i]??0)+v*n})
    doses.set(key,d)
    const phase=catalog.r07_3.kolejność_faz.indexOf(ix?.grupa??e?.kategoria??'')
    values.M+=total
    values[phase<0?'unknown':phase<3?'O':'F']+=total
    const [label,regions]=groups[id]??['','']
    if(label)plus(group,label,total)
    for(const r of new Set(regions+(id==='N02'&&weaponNeeded(p,s)?'D':''))){
      plus(values,r==='T'?'Tu':r,id==='N03'&&'SKB'.includes(r)?(lengths[1]??0)*n:total)
    }
    const run=id==='G01'?(lengths[1]??0)*n:label==='bieg'?total:0
    values.run+=run
    if(phase===0)values.aero+=total
    values.lunges+=lunges*n;values.fast+=fast*n;values.acc+=acc*n
    values.stops+=(starts+(label==='hamowanie'?count:0))*n
    // The total was checked before this bounded expansion. Active windows
    // between dynamic blocks never become recovery time.
    if(T<=3600&&windows.length&&(starts||e?.poziom==='szybka')){
      for(let j=0;j<n;j++){
        const gap=rest+windows[0][0]
        if(cluster)gaps.push(gap)
        cluster=gap<30?cluster+1:1
        values.peak=Math.max(values.peak,cluster)
        rest=s.czas_s-windows.at(-1)![1]+(j===n-1?s.przerwa_po_s:s.między_s??0)
      }
    }else rest+=stepSeconds(s)-total
  }
  return {values,group,gaps,doses,keys,identity,partial,uncertain,unmatched}
}
function matchedConflict(e:Exercise,id:string,count:number,reference:number[]){
  return identify(e)!==undefined&&!!reference.length&&count!==sum(reference)||id==='F08'&&e.szybkie_próby!==undefined&&e.szybkie_próby!==2
}

const references=new Map<string,ReturnType<typeof measure>>()
function baseline(id:PhysicalTemplate){
  if(!references.has(id)){
    const plan=newPlan(id)
    references.set(id,measure(plan,plan.kroki,catalog.programy[id].czas_s,[]))
  }
  return references.get(id)!
}
const loadRules=['E02','E03','E04','E05','E06','E07','E09','E10','E11','U04']
const regionName:Record<string,string>={M:'cały ruch',S:'stopa i łydka',K:'kolano i udo',B:'biodro',Tu:'tułów',R:'bark i ramię',D:'przedramię i dłoń'}
export function evaluateLoad(p:Plan,steps:Occurrence[],T:number,missing:number,context:Context,findings:Finding[]){
  const result=measure(p,steps,T,findings)
  const {values:v,group,gaps,doses}=result
  const flag=(id:string,level:number,text:string,metric=id,value=level)=>{
    if(level)findings.push({id,level,text,metric,value,step:steps.length})
  }
  const profile=p.szablon as PhysicalTemplate
  const physical=p.rodzaj!=='mental',knownProfile=physical&&!needsPurpose(p)
  if(physical){
    if(!steps.some(isPhysical))flag('D01',5,'Dodaj ćwiczenie do rozgrzewki.')
    if(!knownProfile)flag('D03',1,'Wybierz cel, żeby sprawdzić, czego brakuje.')
    if(T>3600)flag('E01',5,'Plan przekracza godzinę. Podziel go.')
    for(const [key,d] of doses){
      const ids=Object.keys(groups).filter(id=>keyOf(id)===key)
      const variants=ids.map(id=>catalog.r07_3.bloki_ruchowe[id])
      const dimension=(x:number,b:number,label:string)=>{
        const level=increase(x,b)
        const message=d.name+' • Liczba serii '+d.n+'. Sprawdź łączną dawkę.'
        if(level)flag('E03',1,message,key+'/'+label,x)
        if(level>1)flag('E02',level,message,key+'/'+label,x)
      }
      dimension(d.n,1,'n')
      if(variants.length){
        dimension(d.seconds,Math.max(...variants.map(m=>m.ruch_s)),'ruch')
        dimension(d.count,Math.max(...ids.map(id=>sum(partsOf(id)))),'liczba')
        d.parts.forEach((value,i)=>dimension(value,Math.max(...ids.map(id=>partsOf(id)[i]??0)),String(i)))
      }
    }
    for(const [unit,x] of result.unmatched)flag('U04',upper(x,60,120),'Sprawdź sumę powtórzeń własnych ćwiczeń • '+x+'.',unit,x)
    flag('E04',upper(v.run,360,480),'Sprawdź, ile czasu po biegu zostaje na kroki.','run',v.run)
    flag('E04',upper(v.aero,450,600),'Sprawdź łączny czas rozruchu • '+v.aero+' s.','aero',v.aero)
    flag('E05',excess(v.fast-2),'Szybkie próby • '+v.fast+'. Sprawdź przerwy.','fast',v.fast)
    flag('E05',upper(v.acc,2,3)||Number(v.acc===2),'Liczba szybkich serii • '+v.acc+'.','acc',v.acc)
    flag('E06',v.peak>=3?4:0,'Szybkie serie są blisko siebie. Rozważ przerwę.','peak',v.peak)
    if(gaps.length)flag('E07',gapLevel(Math.min(...gaps)),'Sprawdź przerwę między szybkimi seriami.','gap',-Math.min(...gaps))
    if(T<=3600)flag('E08',durationLevel(T,knownProfile&&!p.tylko_wybrane?budgets[profile]:undefined),'Sprawdź, ile czasu masz na ten plan.','T',T)
    if(knownProfile){
      const ref=baseline(profile)
      flag('E05',excess(v.lunges-ref.values.lunges),'Wypady • '+v.lunges+'. We wzorcu jest '+ref.values.lunges+'.','lunges',v.lunges)
      for(const [k,name] of Object.entries(regionName))flag('E09',exposure(v[k],ref.values[k]),'Sprawdź czas pracy • '+name+' • '+v[k]+' s.',k,v[k])
      for(const [k,x] of Object.entries(group))flag('E10',exposure(x,ref.group[k]??0),'Sprawdź łączny czas • '+k+' • '+x+' s.',k,x)
      flag('E11',upper(v.stops-ref.values.stops,4,6),'Sprawdź liczbę zatrzymań • '+v.stops+'.','stops',v.stops)
      if(!p.tylko_wybrane){
        const re=p.rodzaj==='dogrzewanie'
        if(!re&&steps.some(s=>['G01','G04'].includes(sourceId(s)))&&!doses.has('T2'))flag('L02',1,'Możesz wybrać dłuższy rozruch.')
        if(!v.unknown&&!findings.some(x=>x.id==='U01'||x.id==='D03')){
          if(!re)flag('L03',proportions(v.M,v.F),v.F<v.O?'Zostaw czas na część szermierczą.':'Sprawdź, czy wystarczy czasu na rozgrzanie.')
          if(!missing&&doses.size){
            const level=minimum(v.M,v.F,re?ref.values.M:undefined)
            flag(level===1&&!re?'L05':'L04',level,level===3?'Mało ruchu. Sprawdź plan.':'To krótka wersja.')
          }
        }
        flag(missing?'L01':'L06',missing?2:0,'Brakuje elementów planu.')
      }
      if(p.rodzaj==='dogrzewanie'&&(context.cold||context.prepared===false))flag('K07',4,'Zaczynasz od zera? Rozważ pełną lub skróconą rozgrzewkę.')
    }
    if(context.harder?.some(uid=>result.keys.has(uid)))flag('E07',findings.some(f=>loadRules.includes(f.id)&&f.level>=3)?4:3,'Mocniejsza praca. Sprawdź dawkę i przerwy.')
    if(context.tired)flag('E13',4,'Sprawdź, czy potrzebujesz kolejnej serii.')
    else if(context.elapsed!==undefined&&context.elapsed>=0&&context.elapsed<=1800)flag('E13',1,'Poprzednia sesja skończyła się niedawno.')
    if(context.stop||context.pain||context.lostControl)flag('E12',5,'Przerwij ćwiczenie. Powiedz trenerowi.')
    if(context.longPause&&p.rodzaj==='dogrzewanie'&&!context.cold&&context.prepared!==false)flag('K07',1,'Po dłuższej przerwie sprawdź, czy potrzebujesz pełnej rozgrzewki.')
    if(context.space===false)flag('K01',5,'Sprawdź miejsce na wykonanie ruchu.')
  }
  const flags:Record<string,number>={}
  for(const f of findings)flags[f.id]=Math.max(flags[f.id]??0,f.level)
  const load=Math.max(...loadRules.map(id=>flags[id]??0),context.tired?4:0)
  const invalid=['U04','D02','E01'].some(id=>flags[id]===5)
  const grade=invalid?'IV':load>=3?'III':result.partial?'?':load?'II':'I'
  const priority=(x:Finding)=>x.id==='E12'?10:x.level===5&&['E01','D02','U04','D01'].includes(x.id)?9:x.level
  findings.sort((a,b)=>priority(b)-priority(a)||a.step-b.step||a.id.localeCompare(b.id))
  return {...result,flags,findings,grade,policy,invalid}
}

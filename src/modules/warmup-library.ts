import type { LanguageForm } from '../language.ts'
import { factoryText } from './warmup-language.ts'
import { catalog, currentId, isFavorite, physicalIds, type Exercise, type WarmupCopy } from './warmup-plan.ts'

// The first spoken sentence names the movement. Keep the technique below
// the heading and leave the complete script in the collapsed details.
const descriptions:Record<string,string>={
  G08:'Lekko ugnij kolana. Odstawiaj stopę prowadzącą, dostawiaj drugą bez krzyżowania.',
  M01:'Wysuń prawą stopę. Przesuwaj kolano w kierunku palców i cofaj. Pięta zostaje na podłodze.',
  M02:'Unieś kolano, poprowadź je łukiem na zewnątrz, wróć i opuść stopę.',
  M03:'Stań na jednej nodze i wykonuj płynne wymachy drugą, bez skręcania bioder.',
  A01:'Stopy na szerokość bioder. Cofnij biodra, ugnij kolana płytko i płynnie wstań. Całe stopy na podłodze.',
  A03:'Lekko ugnij nogę podporową i unieś drugą stopę. Patrz przed siebie. W razie potrzeby dotknij ściany.',
  M07:'Lekko ugnij kolana. Unieś i opuść pięty, następnie unieś i opuść palce.',
  M05:'Unieś barki, przesuń w przód, opuść i cofnij. Po krążeniach w obu kierunkach sięgaj w przód.',
  K3:'Z dłońmi przy udach zataczaj barkami koła w przód, następnie w tył.',
  A04:'Cofnij stopę na palce i lekko ugnij obie nogi. Przednia stopa cała na podłodze. Wstań i dostaw tylną stopę. Zmieniaj nogi.',
  W10:'Trzymaj szpadę lekko, ale pewnie. Prostuj rękę bez unoszenia barku i wracaj do gardy.',
  N03:'Z gardy wykonuj wyprosty ręki bez szpady. Najpierw z miejsca, potem z małym krokiem w przód.',
}
export function libraryVariantDescription(id:string,includeIntensity=true,form?:LanguageForm):string {
  id=currentId(id)
  const movement=catalog.r07_3.bloki_ruchowe[id]
  const intro=movement && form ? factoryText(movement.wprowadzenie,form) : movement?.wprowadzenie
  const contrast=descriptions[id==='P3'?'A01':id==='SHORT'?'A04':id]??intro?.replace(/^[^.]+\.\s*/,'')
  if(!contrast)return ''
  const intensity=catalog.bloki[id].intensywność_orientacyjna
  return contrast+(includeIntensity&&intensity?' Orientacyjny wysiłek: '+intensity+'.':'')
}
// Only approved discrete time alternatives replace each other in selection.
export function librarySelectionAlternatives(id:string):readonly string[] {
  return catalog.indeks[id]?.alternatywy_czasu??[]
}

// Presentation order of existing R07B classes. Actual plan ordering
// (including its family-specific exceptions) remains in warmup-plan.ts.
const phases=[
  ['Rozgrzanie','Ogólne rozgrzanie'],
  ['Mobilizacja','Mobilizacja stawów'],
  ['Aktywacja','Aktywacja mięśni'],
  ['Praca nóg','Szermiercza praca nóg'],
  ['Dynamika','Ćwiczenia dynamiczne'],
  ['Praca ręki i dystans','Szpada i praca ręki'],
  ['Zakończenie solo','Zadania końcowe'],
  ['Organizacja','Przerwy i przygotowanie'],
  ['Inne','Pozostałe własne ćwiczenia'],
] as const
type Phase=typeof phases[number][0]
export type FactoryCard={kind:'factory';key:string;title:string;ids:string[];visibleIds:string[];selectable:boolean}
export type OwnCard={kind:'own';key:string;title:string;exercise:Exercise}
export type LibraryCard=FactoryCard|OwnCard
export type LibrarySection={key:Phase;title:string;cards:LibraryCard[]}
export type LibraryFilters={form?:LanguageForm;query?:string;group?:string;condition?:string;scope?:string;favorite?:boolean}
const extras=new Set(catalog.dodatkowe_solo)
const phaseOf=(category:string):Phase=>phases.some(([key])=>key===category)?category as Phase:'Inne'

function factoryPhase(id:string):Phase {
  const index=catalog.indeks[id]
  return index.warunek==='szpada'?'Praca ręki i dystans':phaseOf(index.grupa)
}
function ownPhase(e:Exercise):Phase {
  const source=e.bazowy_id?catalog.indeks[e.bazowy_id]:undefined
  if(source?.warunek==='szpada'||e.wymagania.includes('szpada'))return 'Praca ręki i dystans'
  return phaseOf(source?.grupa??e.kategoria)
}

// First appearance in the approved families is the within-phase reference.
const reference=new Map<string,number>()
for(const family of physicalIds)for(const step of catalog.programy[family].kroki){
  if(!reference.has(step.id))reference.set(step.id,reference.size)
}
const factoryGroups: Array<{phase:Phase;card:FactoryCard}>= []
for(const f of catalog.r07_3.karty){
  const ids=[...f.warianty]
  factoryGroups.push({phase:factoryPhase(ids[0]),card:{kind:'factory',key:'family:'+f.id,title:f.nazwa,ids,visibleIds:ids,selectable:true}})
}
for(const [id,index] of Object.entries(catalog.indeks)){
  if(!(index.rodzaj==='ruch'&&index.w_kreatorze==='tylko w kontekście'))continue
  factoryGroups.push({phase:factoryPhase(id),card:{kind:'factory',key:'context:'+id,title:catalog.bloki[id].nazwa,ids:[id],visibleIds:[id],selectable:false}})
}
const referencePosition=(card:FactoryCard)=>Math.min(...card.ids.map(id=>reference.get(id)??Infinity))
// Related but distinct mobilizations remain separate exercises; keep their
// neighboring joint work adjacent. The warm-up phase presents march, mixed
// march/jog, jog and side steps consecutively, independent of source program.
const warmOrder=['G05','G01','T2','G08']
const withinPhasePosition=(phase:Phase,card:FactoryCard)=>{
  if(phase==='Rozgrzanie'){const rank=warmOrder.findIndex(id=>card.ids.includes(id));if(rank>=0)return rank}
  if(card.ids.includes('M03'))return (reference.get('M02')??0)+0.1
  return referencePosition(card)
}
factoryGroups.sort((a,b)=>phases.findIndex(([id])=>id===a.phase)-phases.findIndex(([id])=>id===b.phase)||withinPhasePosition(a.phase,a.card)-withinPhasePosition(b.phase,b.card))

export function librarySections(copy?:WarmupCopy,filters:LibraryFilters={}):LibrarySection[]{
  const {query='',group='',condition='',scope='',favorite=false}=filters
  const local=(name:string)=>filters.form ? factoryText(name,filters.form) : name
  const match=(name:string)=>name.toLocaleLowerCase('pl').includes(query.trim().toLocaleLowerCase('pl'))
  const favored=(id:string)=>!favorite||!!copy&&isFavorite(copy,id)
  const sections:LibrarySection[]=phases.map(([key,title])=>({key,title,cards:[]}))
  const append=(key:Phase,card:LibraryCard)=>sections.find(s=>s.key===key)!.cards.push(card)
  for(const {phase,card} of factoryGroups){
    const visibleIds=card.ids.filter(id=>(!group||group===factoryPhase(id))&&
      (match(local(card.title))||match(local(catalog.bloki[id].nazwa))||(id==='G08'&&match('Bieg bokiem krokiem odstawno-dostawnym')))&&(!condition||catalog.indeks[id].warunek===condition)&&(!scope||extras.has(id)===(scope==='extra'))&&favored(id))
    if(visibleIds.length)append(group?factoryPhase(visibleIds[0]):phase,{...card,title:local(card.title),visibleIds})
  }
  for(const e of copy?.ćwiczenia??[]){
    const phase=ownPhase(e)
    if((group&&group!==phase)||scope||!match(e.nazwa)||!favored(e.id))continue
    if(condition&&!(e.wymagania.includes(condition)||condition==='bez sprzętu'&&!e.wymagania.length))continue
    append(phase,{kind:'own',key:e.id,title:e.nazwa,exercise:e})
  }
  return sections.filter(s=>s.cards.length)
}
export function libraryVariantOpen(card:FactoryCard,closed:readonly string[]):boolean {
  return card.ids.length>1&&!closed.includes(card.key)
}
export function setLibraryVariantOpen(closed:readonly string[],key:string,open:boolean):string[]{
  return open?closed.filter(x=>x!==key):closed.includes(key)?[...closed]:[...closed,key]
}

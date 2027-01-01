import { Benefits } from '../components/Benefits'
import { useLanguage } from '../use-language'
import { factoryText } from './warmup-language'
import { useState } from 'react'
import { BookOpenText, Brain, Dumbbell } from 'lucide-react'
import { BackLink, ErrorText, SelectField, Toggle } from '../components/controls'
import { ScreenHeading, SectionPanel } from '../components/VisualSystem'
import { type Step } from './warmup-data'
import { librarySections, libraryVariantDescription, libraryVariantOpen, setLibraryVariantOpen } from './warmup-library'
import './warmup.css'
import { PlanWarning } from './WarmupSuggestions'
import { PlanEditor, Workspace, useWarmupWorkspace, FavoriteButton, OwnExercises } from './WarmupCreator'
import { type Plan, catalog, clock, orderedPhysical, isFavorite, toggleFavorite, thoughts } from './warmup-plan'
import { movementDose } from './warmup-picker-display'
import { Player } from './audio/Player'
import { titles, estimate, personalized } from './audio/training'
import { readSound } from './audio/preferences'
import { formatClock } from '../components/format-clock'
const data = catalog
function BlockDetails({id,step}:{id:string;step?:Step}){
  const form=useLanguage()
  const b=data.bloki[id],ix=data.indeks[id]
  const condition=ix.warunek==='zależnie od planu'?step?(step.ze_szpadą?'szpada':'bez broni'):'Ze szpadą w pełnej i skróconej; bez broni w dogrzaniu na 15 minut.':ix.warunek
  return <div className="warmup-detail">
    <p><strong>Po co?</strong> {factoryText(ix.cel_na_ekran,form)}</p><p><strong>Czas lub powtórzenia:</strong> {movementDose(id)}</p><p><strong>Dostępny sprzęt:</strong> {condition}</p>
    {b.intensywność_orientacyjna&&<p><strong>Orientacyjny wysiłek:</strong> {b.intensywność_orientacyjna}</p>}
    <h4>Wykonanie krok po kroku</h4>
    <ol className="warmup-events">{b.zdarzenia.map(e=><li key={e.od_s}><time>{clock(e.od_s)}</time><span>{e.typ==='sygnał'?'Sygnał dźwiękowy':factoryText(e.tekst!,form)}</span></li>)}</ol>
    {b.zasada.trim()&&<p><strong>Na co uważać?</strong> {factoryText(b.zasada,form)}</p>}
  </div>
}
export function Warmup(){
  const form=useLanguage()
  const {copy,commit,busy,error}=useWarmupWorkspace()
  const [draft,setDraft]=useState<Plan>()
  const [selected,setSelected]=useState<string>()
  const row=(id:string,showHeart:boolean)=>{
    const saved=copy?.plany.find(p=>p.id===id)
    const program=saved?.szablon??(id==='defaultMind'?'mind':id) as keyof typeof titles
    const title=id==='defaultMind'?'Trzy domyślne myśli':saved?.nazwa??titles[program]
    const time=saved||id==='mind'&&copy&&personalized(copy)?'Otwórz':formatClock(estimate(program,form,readSound(!showHeart)))
    return <div key={id} className="warmup-list-item"><button className="warmup-list-link" type="button" onClick={()=>setSelected(id)}><span><strong>{title}</strong>{saved?.tylko_wybrane&&<small className="block">Wybrane ćwiczenia</small>}</span><span className="warmup-time">{time}{program==='mind'&&' + 3 tablice'}</span></button>{showHeart&&copy&&saved&&<PlanWarning copy={copy} plan={saved} onEdit={setDraft}/>}{showHeart&&copy&&<FavoriteButton label={title+' '+time} favorite={isFavorite(copy,id)} disabled={busy} onClick={()=>void commit(toggleFavorite(copy,id))}/>}</div>}
  if(draft&&copy)return <div className="config-page warmup-page"><ScreenHeading icon={<Dumbbell size={29}/>} title="Kreator rozgrzewek" description="Zapis na tym urządzeniu"/><ErrorText>{error}</ErrorText><PlanEditor initial={draft} copy={copy} commit={commit} busy={busy} onClose={()=>setDraft(undefined)}/></div>
  return <div className="config-page warmup-page"><BackLink/><ScreenHeading icon={<Dumbbell size={29}/>} title="Asystent rozgrzewki" description="Wybierz rozgrzewkę lub trening mentalny"/><Benefits id="rozgrzewka"/>
    <ErrorText>{error}</ErrorText>{copy?<><SectionPanel id="warmup-physical" title="Rozgrzewka fizyczna">{orderedPhysical(copy).map(id=>row(id,true))}</SectionPanel><SectionPanel id="warmup-mental" title="Trening mentalny">{['mind',...(personalized(copy)?['defaultMind']:[]),'reset',...copy.plany.filter(p=>p.rodzaj==='mental').map(p=>p.id)].map(id=>row(id,false))}</SectionPanel>
    <SectionPanel id="warmup-shortcuts" title="Moje plany"><a className="secondary-button" href="#/rozgrzewka-kreator">Stwórz własną rozgrzewkę</a><a className="secondary-button" href="#/rozgrzewka-zapisane">Zarządzaj rozgrzewkami</a><a className="secondary-button" href="#/rozgrzewka-mental">Mój plan mentalny</a></SectionPanel></>:!error&&<p role="status">Wczytywanie rozgrzewek…</p>}
    <SectionPanel id="warmup-library" title="Biblioteki"><a className="secondary-button" href="#/rozgrzewka-cwiczenia"><BookOpenText size={20}/> Biblioteka ćwiczeń</a><a className="secondary-button" href="#/rozgrzewka-mysli"><Brain size={20}/> Biblioteka myśli</a></SectionPanel>
    {selected&&copy&&<Player key={selected} id={selected} copy={copy} onClose={()=>setSelected(undefined)}/>}
  </div>
}

function WarmupSubpage({view,title}:{view:'create'|'saved'|'mental';title:string}) {
  const {copy,commit,busy,error}=useWarmupWorkspace()
  return <div className="config-page warmup-page"><BackLink href="#/rozgrzewka"/><ScreenHeading icon={view==='mental'?<Brain size={29}/>:<Dumbbell size={29}/>} title={title} description="Zapis na tym urządzeniu"/><ErrorText>{error}</ErrorText>{copy?<Workspace copy={copy} commit={commit} busy={busy} view={view}/>:!error&&<p role="status">Wczytywanie zapisanych planów…</p>}</div>
}
export const WarmupCreator=()=> <WarmupSubpage view="create" title="Kreator rozgrzewek"/>
export const WarmupSaved=()=> <WarmupSubpage view="saved" title="Zarządzaj rozgrzewkami"/>
export const WarmupMental=()=> <WarmupSubpage view="mental" title="Mój plan mentalny"/>
const options=(values:string[])=>[...new Set(values)]
export function WarmupExercises(){
  const form=useLanguage()
  const {copy,commit,busy,error}=useWarmupWorkspace()
  const [query,setQuery]=useState(''),[group,setGroup]=useState(''),[condition,setCondition]=useState(''),[scope,setScope]=useState(''),[favorite,setFavorite]=useState(false),[closed,setClosed]=useState<string[]>([])
  const available=librarySections(copy),filtered=librarySections(copy,{form,query,group,condition,scope,favorite})
  const conditions=options(available.flatMap(section=>section.cards.flatMap(card=>card.kind==='factory'?card.ids.map(id=>data.indeks[id].warunek):card.exercise.wymagania.length?card.exercise.wymagania:['bez sprzętu'])))
  const heart=(id:string,label:string)=>copy&&<FavoriteButton label={label} favorite={isFavorite(copy,id)} disabled={busy} onClick={()=>void commit(toggleFavorite(copy,id))}/>
  const variant=(id:string,title:string,multiple:boolean,context:boolean)=> <div className="warmup-step-row" key={id}><details className="warmup-card"><summary><span><strong>{multiple?factoryText(data.bloki[id].nazwa,form):title}</strong><small>{movementDose(id)} • Całość z głosem: {clock(data.bloki[id].czas_s)}{context?' • W gotowym zakończeniu':''}</small>{libraryVariantDescription(id,true,form)&&<small>{libraryVariantDescription(id,true,form)}</small>}</span></summary><BlockDetails id={id}/></details>{heart(id,factoryText(data.bloki[id].nazwa,form)+' '+clock(data.bloki[id].czas_s))}</div>
  return <div className="config-page warmup-page"><BackLink href="#/rozgrzewka"/><ScreenHeading icon={<BookOpenText size={29}/>} title="Biblioteka ćwiczeń" description="Ćwiczenia ruchowe i dodatkowe solo"/><ErrorText>{error}</ErrorText>
    <SectionPanel id="warmup-filters" title="Znajdź ćwiczenia"><label className="field-label">Nazwa ćwiczenia<input className="text-input" type="search" value={query} onChange={e=>setQuery(e.target.value)}/></label><Toggle checked={favorite} onChange={setFavorite} label="Tylko ulubione"/><details className="warmup-card"><summary>Więcej filtrów</summary><div className="warmup-detail">
      <SelectField label="Grupa" value={group} onChange={setGroup}><option value="">Wszystkie grupy</option>{available.map(s=><option key={s.key} value={s.key}>{s.title}</option>)}</SelectField>
      <SelectField label="Dostępny sprzęt" value={condition} onChange={setCondition}><option value="">Wszystkie warunki</option>{conditions.map(v=><option key={v}>{v}</option>)}</SelectField>
      <SelectField label="Zestaw ćwiczeń" value={scope} onChange={setScope}><option value="">Wszystkie</option><option value="program">Z gotowych programów</option><option value="extra">Dodatkowe solo ({data.dodatkowe_solo.length})</option></SelectField></div></details>
    </SectionPanel>
    <SectionPanel id="warmup-exercises-list" title="Ćwiczenia">{copy&&<OwnExercises copy={copy} commit={commit} busy={busy} entries={[]}/>}
      {!filtered.length&&<p>Brak ćwiczeń pasujących do filtrów.</p>}
      {filtered.map(section=><section className="warmup-form" key={section.key}><h3>{section.title}</h3>{section.cards.map(card=>{
        if(card.kind==='own')return copy&&<OwnExercises key={card.key} copy={copy} commit={commit} busy={busy} entries={[card.exercise]} showAdd={false}/>
        if(card.ids.length===1)return variant(card.visibleIds[0],card.title,false,!card.selectable)
        return <details className="warmup-card" key={card.key} open={libraryVariantOpen(card,closed)} onToggle={event=>{const open=event.currentTarget.open;setClosed(prev=>setLibraryVariantOpen(prev,card.key,open))}}><summary><span><strong>{card.title}</strong><small>{card.visibleIds.length} {card.visibleIds.length===1?'wariant':card.visibleIds.length<5?'warianty':'wariantów'}</small></span></summary><div className="warmup-detail">{card.visibleIds.map(id=>variant(id,card.title,true,false))}</div></details>
      })}</section>)}
    </SectionPanel>
  </div>
}

export function WarmupThoughts(){
  const form=useLanguage()
  const {copy,commit,busy,error}=useWarmupWorkspace()
  const [situation,setSituation]=useState(''),[favorite,setFavorite]=useState(false)
  const list=copy?thoughts(copy,form):[],situations=options(list.map(t=>t.kategoria))
  return <div className="config-page warmup-page"><BackLink href="#/rozgrzewka"/><ScreenHeading icon={<Brain size={29}/>} title="Biblioteka myśli" description="Wybierz myśli, które Ci pomagają"/><ErrorText>{error}</ErrorText>
    <SectionPanel id="warmup-thought-filter" title="Znajdź myśl"><SelectField label="Sytuacja" value={situation} onChange={setSituation}><option value="">Wszystkie sytuacje</option>{situations.map(s=><option key={s}>{s}</option>)}</SelectField><Toggle label="Tylko ulubione" checked={favorite} onChange={setFavorite}/></SectionPanel>
    {copy&&<SectionPanel id="warmup-thought-list" title="Myśli">{list.filter(t=>(!situation||t.kategoria===situation)&&(!favorite||isFavorite(copy,t.id))).map(t=><article key={t.id} className="warmup-thought"><div className="warmup-row"><h3>{t.nazwa}</h3><FavoriteButton label={t.nazwa} favorite={isFavorite(copy,t.id)} disabled={busy} onClick={()=>void commit(toggleFavorite(copy,t.id))}/></div><p className="warmup-quote">„{t.zdanie}”</p><details><summary>Dowiedz się więcej</summary><p><strong>Kiedy stosować?</strong> {t.kiedy_stosować}</p><p><strong>Co Ci to daje?</strong> {t.co_ci_to_daje}</p></details></article>)}</SectionPanel>}
  </div>
}

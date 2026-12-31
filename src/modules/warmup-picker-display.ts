import type { LanguageForm } from '../language.ts'
import { factoryText } from './warmup-language.ts'
import { exerciseDescription, catalog, clock, currentId, stepCatalog, type Exercise, type Occurrence } from './warmup-plan.ts'
import { libraryVariantDescription } from './warmup-library.ts'

export function movementDose(id:string) {
  const movement=catalog.r07_3.bloki_ruchowe[id]
  if(!movement)return id==='PRE'?'30 s na przygotowanie':catalog.indeks[id]?.dawka_na_ekran
  const {tryb,segmenty}=movement.dawka_strukturalna
  if(tryb==='czas'&&segmenty.length===1)return clock(movement.ruch_s)
  if(tryb==='powtórzenia'&&movement.dawka.startsWith('Po ')){
    const total=segmenty.reduce((n,s)=>n+('liczba' in s?s.liczba:0),0)
    return movement.dawka+' ('+total+' razem)'
  }
  return movement.dawka
}

export function stepDose(step:Occurrence) {
  if(step.migawka)return step.migawka.powtórzenia
  const source=stepCatalog(step)
  if(source.indeks[step.id]?.rodzaj!=='ruch'&&step.id!=='PRE')return ''
  return source===catalog?movementDose(step.id):source.indeks[step.id].dawka_na_ekran
}
export function stepTiming(step:Occurrence){
  const movement=stepCatalog(step)===catalog&&!step.migawka?catalog.r07_3.bloki_ruchowe[step.id]:undefined
  const motion=movement?.ruch_s??step.migawka?.okna.filter(w=>/^ruch/i.test(w.rola)).reduce((n,w)=>n+(w.do_ms-w.od_ms)/1000,0)
  return (motion?'Czas ruchu: '+clock(motion)+' • ':'')+'Całość z głosem: '+clock(step.czas_s)
}
export function pickerFactoryText(id:string,form?:LanguageForm) {
  id=currentId(id)
  const block=catalog.bloki[id],index=catalog.indeks[id],m=catalog.r07_3.bloki_ruchowe[id]
  const dose=movementDose(id)
  const metric=id==='G08'?'15 + 15 s':m?.dawka_strukturalna.tryb==='czas'&&id!=='A03'?clock(m.ruch_s):dose
  const condition=index.warunek==='bez sprzętu'||id==='PRE'?'':index.warunek==='zależnie od planu'?'Szpada zależnie od planu':index.warunek
  const timing=(m?.dawka_strukturalna.tryb==='powtórzenia'||id==='A03'?'Czas ruchu: '+clock(m.ruch_s)+' • ':'')+'Całość z głosem: '+clock(block.czas_s)
  return {name:form?factoryText(block.nazwa,form):block.nazwa,metric,dose,description:libraryVariantDescription(id,false,form)||index.cel_na_ekran,timing,condition}
}
export function pickerOwnText(e:Exercise,form?:LanguageForm) {
  const dose=e.powtórzenia.trim()
  const motion=e.okna.filter(w=>/^ruch/i.test(w.rola)).reduce((n,w)=>n+(w.do_ms-w.od_ms)/1000,0)
  return {name:e.nazwa,metric:dose.length<=42?dose:motion?clock(motion):'',dose,description:form?exerciseDescription(e,form):e.opis,
    timing:(motion?'Czas ruchu: '+clock(motion)+' • ':'')+'Całość z głosem: '+clock(e.czas_s),condition:e.wymagania.join(', ')}
}

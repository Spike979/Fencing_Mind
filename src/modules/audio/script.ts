import type { LanguageForm } from '../../language.ts'
import { admission, simulateChange } from '../warmup-operation.ts'
import { evaluateLoad, type Context } from '../warmup-load.ts'
import { farewell, finishSolo, invitation, soloTasks } from './ending.ts'
import { activeSteps, catalog, displayedStepName, customStep, userId, version, sourceId, spokenEvents, stepCatalog, stepSeconds, userText,
  type Occurrence, type Plan, type WarmupCopy } from '../warmup-plan.ts'
import { countText, rate } from './speech.ts'

export const warning = 'Jeszcze dziesięć sekund.'
export const boards = ['Tablica Schultego. Znajdź liczby po kolei, od najmniejszej. Pierwsza próba.',
  'Druga tablica.', 'Trzecia tablica.']
export const samples = (seconds:number) => Math.round(seconds*rate)
export type Window = {start:number; end:number; kind:'move'|'rest'|'change'|'equipment'|'answer'}
export type Line = {at:number; text?:string}
export type Block = {
  solo?:boolean
  id:string; name:string; uid:string; series:number; duration:number; rest:number
  lines:Line[]; windows:Window[]; answer?:number; timed:boolean; pause:boolean
}
export type Request = {plan:Plan; copy:WarmupCopy; form:LanguageForm; context?:Context; proposal?:boolean; autoSolo?:boolean; profile?:import('./narration.ts').Profile}

// Apply the approved doses to a playback copy. Preserve the editable catalog and saved snapshots.
const extraSeconds:Record<string,number>={M01:20,M02:20,M04:8,A05:8,F01:5,F02:10,F07:10,W11:6}

export function proposal(base:Plan) {
  const kroki=base.kroki.map(step=>{
    const id=step.id, extra=extraSeconds[id]
    if(!extra || step.migawka) return step
    const block=catalog.bloki[id], ix=catalog.indeks[id]
    const count=id==="M01"||id==="M02"?8:id==="M04"||id==="A05"?10:0
    const windows=catalog.r07_3.bloki_ruchowe[id].odcinki
    const perSide=extra/windows.length
    const shift=(t:number)=>1000*(t+windows.filter(w=>w.do_s<=t).length*perSide)
    // Keep side announcements at the same distance from their signal.
    const copy=customStep({id:userId(),bazowy_id:id,wersja_źródła:version,pochodzenie:'kopia',
      nazwa:block.nazwa,opis:ix.cel_na_ekran,kategoria:ix.grupa,wymagania:id==='W11'?['szpada']:[],
      poziom:'umiarkowana',wypady:0,serie_szybkie:0,kontrola:'do sprawdzenia',skrypt_fabryczny:true,
      czas_s:block.czas_s+extra,liczniki:count?[count,count]:undefined,
      powtórzenia:count?ix.dawka_na_ekran.replace(/\d+/,String(count)):id.startsWith('F')?(catalog.r07_3.bloki_ruchowe[id].ruch_s+extra)+' s':ix.dawka_na_ekran,
      okna:windows.map(w=>({od_ms:shift(w.od_s),do_ms:shift(w.do_s),rola:w.typ})),
      zdarzenia:block.zdarzenia.map((e,i)=>{
        const od_ms=shift(e.od_s)+(i===2 && windows.length===2?perSide*1000:0)
        return e.typ==='sygnał'?{typ:'sygnał',od_ms}:{typ:'mowa',od_ms,tekst:i===0 && count?e.tekst!.replace('Sześć razy','Osiem razy').replace('Po osiem','Po dziesięć'):e.tekst!}
      })})
    return {...copy,uid:step.uid}
  })
  return simulateChange(base,{...base,kroki},'edit')
}

export function check(request:Request) {
  const {plan,context} = request
  if (context?.stop || context?.pain || context?.lostControl) throw Error('Przerwij ćwiczenie. Powiedz trenerowi.')
  const gate = admission(plan,context)
  if (gate.after.time.seconds>3600) throw Error('Plan przekracza godzinę.')
  if (gate.error || gate.scope || gate.after.blocking.length) throw Error(gate.error || gate.after.blocking[0] || 'Sprawdź plan.')
  if (plan.sparing && !gate.after.time.sparring) throw Error('Potwierdź warunki sparingu albo wybierz zakończenie solo.')
  if(request.autoSolo) {
    if(plan.sparing || !['full_weapon','short_weapon'].includes(plan.szablon) ||
      plan.kroki.slice(-6).map(s=>s.id).join()!=='N01,WYB_B,K01,P04,K03,END')
      throw Error('Sprawdź zakończenie programu.')
    const steps=[...plan.kroki.slice(0,-5),...soloTasks(plan.szablon==='short_weapon',request.profile?request.form:undefined)]
    // Reserve the invitation, transition and farewell until the WAVs are measured.
    const seconds=steps.reduce((n,s)=>n+stepSeconds(s),0)+35
    const load=evaluateLoad(plan,steps,seconds,0,context??{},[])
    const issue=load.findings.find(f=>f.level>=4 && f.level>(gate.after.flags[f.id]??0))
    if(issue) throw Error(issue.text)
  }
  return gate
}

function windowsOf(step:Occurrence):Window[] {
  const id = sourceId(step)
  if (step.migawka) return step.migawka.okna.filter(w=>!/odpowiedź/.test(w.rola)).map(w=>({
    start:samples(w.od_ms/1000),end:samples(w.do_ms/1000),
    kind:/^ruch/i.test(w.rola)?'move':/przejście|zmiana/i.test(w.rola)?'change':'rest',
  }))
  const data = stepCatalog(step)
  const movement = data===catalog && catalog.r07_3.bloki_ruchowe[id]
  if (movement) return movement.odcinki.map(w=>({
    start:samples(w.od_s),end:samples(w.do_s),
    kind:w.typ==='ruch'?'move':w.typ==='regeneracja'?'rest':'change',
  }))
  return data.indeks[id].chronione_odcinki_ruchu_s.map(([lo,hi])=>({start:samples(lo),end:samples(hi),kind:'move'}))
}

const durations:Record<number,string> = {
  20:'Dwadzieścia sekund.',25:'Dwadzieścia pięć sekund.',30:'Trzydzieści sekund.',
  40:'Czterdzieści sekund.',50:'Pięćdziesiąt sekund.',120:'Dwie minuty.',
  135:'Dwie minuty i piętnaście sekund.',210:'Trzy i pół minuty.',240:'Cztery minuty.',
}
export function blockOf(step:Occurrence,request:Request):Block {
  const {plan,copy,form} = request
  const id = sourceId(step)
  const source = stepCatalog(step)
  const movement = source===catalog && catalog.r07_3.bloki_ruchowe[id]
  const windows = windowsOf(step)
  const lines:Line[] = spokenEvents(step,plan.sparing,copy,form).map(event=>({
    at:samples('od_ms' in event ? event.od_ms/1000 : event.od_s),
    text:event.typ==='sygnał'?undefined:event.tekst??'',
  }))
  if (!lines.length || lines.some(l=>l.text!==undefined && !userText(l.text))) {
    throw Error('Sprawdź tekst nagrania • '+displayedStepName(step,form))
  }
  const timed = !!movement && movement.dawka_strukturalna.tryb==='czas'
  // Preserve the entire LANG-01 sentence. Personal scripts are never rewritten.
  const guided=!step.migawka || !!(request.proposal && step.migawka.skrypt_fabryczny && extraSeconds[id])
  if (guided && timed && lines[0].text) {
    const dose = id==='G01'?'Dwadzieścia pięć sekund marszu i minuta truchtu.':durations[(windows[0].end-windows[0].start)/rate]
    if (dose && !['G08','G03','A03'].includes(id)) lines[0].text+=' '+dose
  }
  const own=step.migawka
  const movementWindows=windows.filter(w=>w.kind==='move')
  if (own && movementWindows.length && !own.skrypt_fabryczny) {
    const intro=lines[0].text??''
    const dose=own.powtórzenia.trim()
    const first=movementWindows[0]
    const seconds=(first.end-first.start)/rate
    const details:string[]=[]
    if (!intro.toLowerCase().includes(own.nazwa.toLowerCase())) details.push(own.nazwa)
    if (dose && userText(dose) && dose!=='Na czas' && !intro.includes(dose)) details.push(dose)
    else if (dose==='Na czas' && !/sekund|minut/i.test(intro) && movementWindows.every(w=>w.end-w.start===first.end-first.start)) {
      const number=Number(seconds.toFixed(3))
      const unit=number===1?'sekunda':!Number.isInteger(number)?'sekundy':/([2-4])$/.test(String(number)) && !/1[2-4]$/.test(String(number))?'sekundy':'sekund'
      details.push((movementWindows.length===2?'Na każdą stronę ':'Czas ruchu ')+String(number).replace('.',',')+' '+unit+'.')
    }
    // Keep every original utterance and its own cache key. Insert metadata separately.
    if (details.length && first.start>0) lines.splice(1,0,{at:0,text:details.join('. ')})
  }
  const answer = source.bloki[id]?.odpowiedź_w_myślach
  return {id,name:displayedStepName(step,form),uid:step.uid,series:0,duration:samples(step.czas_s),
    lines,windows,rest:0,answer:answer && samples(answer.od_s),
    timed:timed && guided && windows.length===1 && windows[0].end-windows[0].start>=samples(30),
    pause:id==='PAU'||step.migawka?.kategoria==='Organizacja'&&!windows.length}
}

export function script(request:Request) {
  const gate = check(request)
  const {plan} = request
  const blocks:Block[] = []
  for (const step of activeSteps(plan)) {
    if(request.autoSolo && step.id==='WYB_B') {
      blocks.push({id:'offer',uid:step.uid,name:'Możliwość sparingu',series:1,rest:0,duration:0,
        lines:[{at:0,text:invitation}],windows:[],timed:false,pause:false})
      for(const task of soloTasks(plan.szablon==='short_weapon',request.profile?request.form:undefined)) blocks.push({...blockOf(task,request),uid:step.uid+'.'+task.id,series:1,solo:true})
      break
    }
    const block = blockOf(step,request)
    for (let i=1;i<=step.serie;i++) {
      blocks.push({...block,series:i,rest:samples(i===step.serie?step.przerwa_po_s:step.między_s??0)})
    }
  }
  const interactive = plan.szablon==='mind'
  const finish = request.autoSolo ? finishSolo(request.form) : plan.sparing ? undefined : catalog.finał.zdanie[plan.rodzaj]
  const texts = new Set(blocks.flatMap(b=>b.lines.flatMap(l=>l.text===undefined?[]:[l.text])))
  if (blocks.some(b=>b.timed)) texts.add(warning)
  if (interactive) boards.forEach(t=>texts.add(t))
  if (finish) texts.add(finish)
  if (request.autoSolo) texts.add(farewell)
  const count = !!finish || blocks.some(b=>b.timed)
  const extra = samples(gate.after.time.seconds-gate.after.time.base)
  return {blocks,interactive,finish,texts,count,extra,autoSolo:request.autoSolo,profile:request.profile,
    rhythm:!!request.proposal || ['short_weapon','re5','re10','re15'].includes(plan.szablon) && !plan.sparing && !plan.kroki.some(s=>s.migawka), countdown:countText}
}
export type Script = ReturnType<typeof script>

import { persistPause } from './recovery.ts'
import { SchulteSeries } from '../schulte-engine.ts'
import { planConditions, userId, type Conditions, type Plan } from '../warmup-plan.ts'
import { rate } from './speech.ts'
import { header, type Levels } from './mixer.ts'
import { nextSegment } from './timeline.ts'
import type { Track } from './timeline.ts'
import { soloTasks } from './ending.ts'
import { execution, phaseAt, type AudioSet, type Break, type Environment, type Training } from './training.ts'

export const lastRun='fm.warmup.run.1'
type State='setup'|'ready'|'starting'|'playing'|'paused'|'board'|'complete'|'handoff'|'stopped'|'error'
type Checkpoint={
  id:string;source:string;form:string;original?:Plan;plan:Plan;position:number;duration:number
  equipment:Conditions;space:boolean;review:boolean
  ranges?:[number,number][];anchor?:number;breaks:Break[];pausedAt:number;skipped:string[];extra:number;sound:Levels;started:number
}

export function recover(t:Training):Checkpoint|undefined {
  try {
    const saved=JSON.parse(localStorage.getItem(lastRun)??'null')
    const s:Checkpoint=saved?.resume
    if(!s||saved.state!=='paused'||t.review||s.source!==t.id||s.form!==t.request.form||
      JSON.stringify(s.original)!==JSON.stringify(t.request.copy.plany.find(p=>p.id===t.id))||
      !Number.isSafeInteger(s.position)||s.position<0||s.position>=s.duration||
      !Number.isSafeInteger(s.extra)||s.extra<0||s.plan.szablon!==t.request.plan.szablon)return
    if(s.ranges!==undefined&&(!Array.isArray(s.ranges)||s.ranges.some(span=>
      !Array.isArray(span)||span.length!==2||span.some(n=>!Number.isSafeInteger(n))||
      span[0]<0||span[1]<span[0]||span[1]>s.duration)))return
    if(s.anchor!==undefined&&(!Number.isSafeInteger(s.anchor)||s.anchor<0||s.anchor>s.position))return
    return s
  } catch {return}
}

// A generation belongs to exactly one loaded URL and one play attempt.
// Changing the mix, stopping or switching to a board invalidates every callback.
export class Session {
  training:Training
  sound:Levels
  env:Environment
  audio?:HTMLAudioElement
  ready?:AudioSet
  state:State='setup'
  id=userId()
  started=0
  position=0
  segment=0
  transfer?:number
  breaks:Break[]=[]
  ranges:[number,number][]=[]
  anchor=0
  skipped:string[]=[]
  performed(){
    const track=this.ready!.tracks[0]
    const end=this.transfer??this.position
    const steps=execution(track,end)
    if(!this.ranges.length&&!this.anchor)return steps
    const spans=[...this.ranges,[this.anchor,end]]
    const parts=spans.map(([from,to])=>[execution(track,from),execution(track,to)])
    return steps.map((step,i)=>{
      const sum=(field:'played'|'move'|'rest'|'equipment')=>parts.reduce((n,[a,b])=>n+b[i][field]-a[i][field],0)
      const move=sum('move')
      return {...step,played:sum('played'),move,remaining:Math.max(0,step.move+step.remaining-move),rest:sum('rest'),equipment:sum('equipment')}
    })
  }
  playedSteps(incomplete?:string[]){
    const plan=this.training.request.plan
    const request=this.training.request
    const extra=request.autoSolo?soloTasks(plan.szablon==='short_weapon',request.profile?request.form:undefined):[]
    const spans=[...this.ranges,[this.anchor,this.position]]
    return spans.flatMap(([from,to],i)=>this.track.chapters.flatMap((c,j)=>{
      const step=plan.kroki.find(x=>x.uid===c.uid)??extra.find(x=>x.id===c.id)
      if(!step||from>=c.end||to<=c.start)return []
      // Count partial work conservatively for load, but never certify a skipped series.
      const moving=this.track.windows.filter(w=>w.kind==='move'&&w.start>=c.start&&w.start<c.end)
      if(moving.length&&!moving.some(w=>w.start<to&&w.end>from))return []
      const uid=step.uid+'-'+i+'-'+j
      if(from>c.start||to<c.end)incomplete?.push(uid)
      return [{...step,serie:1,uid}]
    }))
  }
  editHistory(){
    const spans=[...this.ranges,[this.anchor,this.position]]
    const started:string[]=[],finished:string[]=[]
    for(const step of this.training.request.plan.kroki){
      const chapters=this.track.chapters.filter(c=>c.uid===step.uid)
      if(chapters.length!==step.serie)continue
      const first=chapters[0],last=chapters[chapters.length-1]
      const moves=this.track.windows.filter(w=>w.kind==='move'&&w.start>=first.start&&w.start<last.end)
      if(moves.some(w=>spans.some(([a,b])=>a<w.end&&b>w.start)))started.push(step.uid)
      // Replaying the same fragment twice cannot complete a series.
      if(moves.length&&spans.some(([a,b])=>a<=first.start&&b>=last.end))finished.push(step.uid)
    }
    const incomplete:string[]=[]
    const done=this.playedSteps(incomplete)
    return {done,started,finished,incomplete}
  }
  remapRanges(next:Track,offset:number){
    const changed=()=>Error('Zmiana naruszyłaby wykonane kroki.')
    const relative=(track:Track,start:number,end:number)=>track.windows
      .filter(w=>w.start>=start&&w.start<end)
      .map(w=>[w.kind,w.start-start,w.end-start])
    return [...this.ranges,[this.anchor,offset]].flatMap(([from,to])=>{
      const mapped:[number,number][]=[]
      for(const c of this.track.chapters){
        const a=Math.max(from,c.start),b=Math.min(to,c.end)
        if(a>=b)continue
        const target=next.chapters.find(x=>x.uid===c.uid&&x.series===c.series&&x.id===c.id)
        if(!target){
          if(this.track.windows.some(w=>w.kind==='move'&&w.start<b&&w.end>a))throw changed()
          continue
        }
        if(target.end-target.start!==c.end-c.start||
          JSON.stringify(relative(this.track,c.start,c.end))!==JSON.stringify(relative(next,target.start,target.end)))throw changed()
        const shift=target.start-c.start
        const previous=mapped.at(-1)
        if(previous&&previous[1]===a+shift)previous[1]=b+shift
        else mapped.push([a+shift,b+shift])
      }
      return mapped
    })
  }
  selectStart(at:number){
    if(at===this.position)return
    if(this.started){
      this.ranges.push([this.anchor,this.position])
      this.extra+=Math.max(0,this.position-at)
    }
    this.anchor=at
    // Keep the prepared mix. The next explicit play loads the same blob at the new sample.
    this.detach()
    this.position=at
    this.emit()
  }
  extra=0
  pausedAt=0
  warning=''
  message=''
  board=new SchulteSeries({boardCount:3,boardSize:5,showTimer:true})
  reviewConditions=false
  listening=false
  private url=''
  private serial=0
  private authorized=false
  private lastWrite=0
  private recordedState?:State
  private lastPosition=0
  private lastTick=0
  private lastWall=0
  private loadingPosition=false
  private unlock?:()=>void
  private refresh:()=>void

  constructor(t:Training,sound:Levels,refresh:()=>void){
    this.training=t
    this.sound=sound
    this.refresh=refresh
    this.env={...planConditions(t.request.plan),space:true,cold:false,tired:false}
  }
  async claim(signal:AbortSignal){
    if(this.unlock||!navigator.locks)return
    await new Promise<void>((resolve,reject)=>{
      void navigator.locks.request('fm.warmup.player',{ifAvailable:true},async lock=>{
        if(!lock)throw Error('Trening trwa w innej karcie. Najpierw go zakończ.')
        signal.throwIfAborted()
        await new Promise<void>(release=>{
          this.unlock=release
          resolve()
        })
      }).catch(reject)
    })
  }
  release(){
    this.unlock?.()
    this.unlock=undefined
  }
  get active(){return ['starting','playing','paused','board'].includes(this.state)}
  get terminal(){return ['complete','handoff','stopped','error'].includes(this.state)}
  get track(){return this.ready!.tracks[this.segment]}
  get boardOpen(){return ['playing','paused'].includes(this.board.frame().phase)}
  get pauseMs(){return this.pausedAt?Math.max(0,Date.now()-this.pausedAt):0}
  get extraSamples(){return this.extra+Math.round((this.pauseMs+this.breaks.reduce((sum,b)=>sum+b.ms,0))*rate/1000)}
  get inFade(){return !!this.ready&&!this.track.board&&this.position>=this.track.end-this.track.fade}
  get inOffer(){return this.training.request.autoSolo&&phaseAt(this.track,this.position,false).chapter?.id==='offer'}
  restore(s:Checkpoint,set:AudioSet){
    if(set.tracks[0].end!==s.duration)throw Error('Nagranie się zmieniło. Rozpocznij nową sesję.')
    this.id=s.id
    this.started=s.started
    this.position=s.position
    this.breaks=s.breaks
    this.pausedAt=s.pausedAt
    this.extra=s.extra
    this.ranges=s.ranges??[]
    this.anchor=s.anchor??0
    this.skipped=s.skipped
    this.ready=set
    Object.assign(this.env,s.equipment,{space:s.space})
    this.reviewConditions=s.review
    this.state='paused'
    this.message='Sprawdź sprzęt i zmęczenie przed wznowieniem.'
    this.load()
  }
  conditionsChanged(){
    if(this.state==='paused')this.record()
    this.refresh()
  }
  private record(){
    if(!this.started||!this.ready)return
    const {id,request,review}=this.training
    const resume:Checkpoint|undefined=this.state==='paused'&&!review&&this.transfer===undefined?{
      id:this.id,source:id,form:request.form,original:request.copy.plany.find(p=>p.id===id),
      plan:request.plan,position:this.position,duration:this.track.end,breaks:this.breaks,pausedAt:this.pausedAt,
      ranges:this.ranges,anchor:this.anchor,skipped:this.skipped,extra:this.extra,sound:this.sound,started:this.started,
      equipment:{szpada:this.env.szpada,ściana:this.env.ściana,partnerka:this.env.partnerka},
      space:this.env.space,review:this.reviewConditions||this.env.tired||this.env.cold,
    }:undefined
    const record={id:this.id,source:id,state:this.state,started:this.started,updated:Date.now(),segment:this.segment,
      position:this.position,breaks:this.breaks,skipped:this.skipped,extra:this.extra,resume,
      boards:this.board.frame().results.map(r=>r.elapsedMs),
      steps:review?undefined:this.performed(),
      transfer:this.transfer,elapsedPauseMs:this.pauseMs}
    if(this.state!==this.recordedState||this.state==='paused')persistPause(record)
    this.recordedState=this.state
    try{localStorage.setItem(lastRun,JSON.stringify(record));this.lastWrite=Date.now()}
    catch{this.warning='Nie udało się zapisać przebiegu na tym urządzeniu.'}
  }
  private emit(){
    this.record()
    this.refresh()
  }
  detach(){
    ++this.serial
    this.authorized=false
    const a=this.audio
    if(a){
      a.onpause=a.onplaying=a.onended=a.onerror=a.onplay=a.onseeking=a.onseeked=a.onloadedmetadata=a.ontimeupdate=null
      a.pause()
      a.removeAttribute('src')
      a.load()
    }
    if(this.url)URL.revokeObjectURL(this.url)
    this.url=''
    this.listening=false
  }
  private load(preview?:Blob){
    this.detach()
    const a=this.audio!
    const url=this.url=URL.createObjectURL(preview??this.ready!.blobs[this.segment])
    const current=()=>this.url===url&&a.currentSrc===url
    this.listening=!!preview
    const start=preview?0:this.position
    this.lastPosition=start
    this.lastTick=performance.now()
    this.lastWall=Date.now()
    this.loadingPosition=start>0
    a.onloadedmetadata=()=>{
      if(!current())return
      if(!preview&&Math.abs(a.duration*rate-this.track.end)>2){this.fail();return}
      if(start)a.currentTime=start/rate
    }
    a.onseeking=()=>{
      if(!current()||this.listening)return
      if(this.loadingPosition&&Math.abs(a.currentTime*rate-start)<50)return
      // Native lock-screen seeking cannot certify skipped movement.
      if(Math.abs(a.currentTime*rate-this.position)>rate*.12){
        this.pause(false)
        this.load()
        this.message='Przewijanie jest wyłączone. Sprawdź bieżący krok.'
        this.refresh()
      }
    }
    a.onseeked=()=>{if(current())this.loadingPosition=false}
    a.onplay=()=>{if(!current()||!this.authorized)a.pause()}
    a.onplaying=()=>{
      if(!current()||!this.authorized||a.paused||preview)return
      if(this.state==='starting'){
        this.started||=Date.now()
        if(this.pausedAt)this.breaks.push({at:this.position,ms:this.pauseMs})
        this.pausedAt=0
        this.state='playing'
        this.lastTick=performance.now()
        this.lastWall=Date.now()
        this.emit()
      }
    }
    a.onpause=()=>{
      if(!current()||!a.paused||a.ended||!this.authorized)return
      this.pause()
    }
    a.onerror=()=>{if(this.url===url&&a.error)this.fail()}
    a.onended=()=>{if(current()&&a.ended&&this.authorized)this.endSegment()}
    a.ontimeupdate=()=>this.tick()
    a.src=url
  }
  replace(t:Training,set:AudioSet,sound:Levels,pos=this.position){
    this.training=t
    this.sound=sound
    this.ready=set
    this.position=pos
    if(this.boardOpen||!this.started)this.detach()
    else this.load()
    this.emit()
  }
  play(){
    if(this.state!=='ready'&&this.state!=='paused')return
    this.message=''
    if(this.boardOpen){
      this.board.resume(performance.now())
      this.state='board'
      this.breaks.push({at:this.position,ms:this.pauseMs})
      this.pausedAt=0
      this.emit()
      return
    }
    if(!this.url||this.listening)this.load()
    this.state='starting'
    this.launch()
  }
  private launch(){
    const attempt=++this.serial
    this.authorized=true
    this.refresh()
    void this.audio!.play().catch(()=>{
      if(attempt!==this.serial)return
      this.pause()
      this.message='Nie udało się rozpocząć odtwarzania. Sprawdź dźwięk i spróbuj ponownie.'
      this.refresh()
    })
  }
  tick(){
    const a=this.audio
    if(!a||!this.authorized||this.listening||this.state!=='playing'||this.loadingPosition||a.seeking||a.currentSrc!==this.url)return
    if(a.ended){this.endSegment();return}
    const now=performance.now(),at=Math.round(a.currentTime*rate)
    // Some mobile monotonic clocks sleep while the native player continues.
    const elapsed=Math.max(now-this.lastTick,Date.now()-this.lastWall)
    if(at<this.lastPosition-rate*.1||at-this.lastPosition>rate*(elapsed/1000+.5)){
      this.pause(false)
      this.load()
      return
    }
    this.position=at
    this.lastPosition=at
    this.lastTick=now
    this.lastWall=Date.now()
    if(Date.now()-this.lastWrite>=2000)this.record()
    this.refresh()
  }
  pause(sync=true){
    if(this.listening){this.load();this.refresh();return}
    if(!['playing','starting','board'].includes(this.state))return
    if(sync)this.tick()
    if(this.terminal||this.state==='paused')return
    ++this.serial
    this.authorized=false
    this.audio?.pause()
    if(this.boardOpen)this.board.pause(performance.now())
    this.state=this.started?'paused':'ready'
    this.pausedAt||=this.started?Date.now():0
    this.emit()
  }
  private endSegment(){
    if(this.listening){this.load();this.refresh();return}
    if(this.state!=='playing'||this.loadingPosition||this.audio?.seeking)return
    this.position=this.track.end
    if(this.track.board){
      this.detach()
      if(this.segment)this.board.next()
      this.board.start(performance.now())
      this.state='board'
      this.emit()
    }else this.finish(this.transfer!==undefined||this.training.request.plan.sparing?'handoff':'complete')
  }
  press(value:number,at:number){
    if(this.state!=='board')return
    const result=this.board.press(value,at)
    if(typeof result==='object'){
      const index=nextSegment(this.track,this.board.frame())
      if(!index)return
      this.segment=index
      this.position=0
      this.load()
      this.state='starting'
      this.launch()
    }else this.refresh()
  }
  handoff(){
    this.tick()
    if(this.state!=='playing'||!this.inOffer||!this.env.partnerka)return
    this.transfer=this.position
    this.segment=1
    this.position=0
    this.load()
    this.state='starting'
    this.launch()
  }
  instruction(){
    if(this.state!=='paused'||this.boardOpen)return
    if(this.listening){this.load();this.refresh();return}
    const chapter=phaseAt(this.track,this.position,false).chapter
    if(!chapter)return
    const first=this.track.windows.find(w=>w.start>=chapter.start&&w.kind==='move')
    const end=Math.min(first?.start??chapter.end,chapter.end)
    const last=this.track.cues.filter(c=>c.text&&!c.count&&c.at>=chapter.start&&c.at+c.length<=end).at(-1)
    if(!last){this.message='Ten krok nie ma osobnej instrukcji.';this.refresh();return}
    const length=last.at+last.length-chapter.start
    const offset=44+2*chapter.start
    this.load(new Blob([header(length),this.ready!.blobs[this.segment].slice(offset,offset+2*length)],{type:'audio/wav'}))
    this.launch()
  }
  private fail(){
    this.message='Nie można odtworzyć nagrania. Wróć do planu i przygotuj dźwięk ponownie.'
    this.finish('error')
  }
  finish(state:'stopped'|'complete'|'handoff'|'error'='stopped'){
    if(this.terminal)return
    if(state==='stopped'&&this.state==='playing'&&this.audio&&!this.audio.seeking&&!this.loadingPosition)
      this.position=Math.round(this.audio.currentTime*rate)
    this.detach()
    this.release()
    this.state=state
    this.message=state==='error'?this.message:''
    this.emit()
  }
}

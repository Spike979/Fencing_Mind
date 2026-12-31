import type { SchulteSeries } from '../schulte-engine.ts'
import { boards, samples, warning, type Block, type Script, type Window } from './script.ts'
import { countText } from './speech.ts'
import { farewell } from './ending.ts'

export const toneLength = samples(.12)
export type Cue = {at:number; length:number; text?:string; count?:boolean}
export type Chapter = {id:string; name:string; start:number; end:number; uid:string; series:number}
export type Track = {
  cues:Cue[]; windows:Window[]; chapters:Chapter[]; zero:number; end:number
  fade:number; hold:number; board?:number; closing?:string
}
export type Length = (text:string,count?:boolean)=>number
const gap = samples(.16)
const empty = ():Track=>({cues:[],windows:[],chapters:[],zero:0,end:0,fade:0,hold:Infinity})

function mount(b:Block, start:number, length:Length, rhythm:boolean,profile:Script['profile']) {
  const cues:Cue[] = []
  const shifts = new Map<number,number>()
  let offset = start, free = start
  const windows = b.windows.map(w=>({...w}))
  const first = windows.find(w=>w.kind==='move')
  const last = windows.filter(w=>w.kind==='move').at(-1)
  const answerIndex = b.answer===undefined ? -1 : b.lines.filter(l=>l.at<b.answer!).length-1
  const collision = () => Error('Komunikat nie mieści się w chronionym odcinku • '+b.name)
  for (const [i,line] of b.lines.entries()) {
    const {at,text} = line
    const n = text===undefined?toneLength:length(text)
    const next = b.lines[i+1]?.at
    const active = windows.find(w=>w.kind==='move' && at>=w.start && at<w.end)
    let pos = offset+at
    if(b.solo && (i===1 || i===2)) pos=free-gap+samples(profile ? (i===1?3:4) : (i===1 ? .6 : 3))
    if(profile && i && !b.solo && !windows.some(w=>w.kind==='move' && at===w.end)){
      const afterSpeech=free-gap
      if(!text && b.lines[i-1].text){
        const preparation=b.id==='M03'?5:['M01','M02','W10','W13','N01','N02','F01','A04'].includes(b.id)?4:3
        if(first?.start===at && rhythm) pos=afterSpeech+samples(preparation)
        else pos=Math.max(pos,afterSpeech+samples(first?.start===at?preparation:1.25))
      } else if(text && b.lines[i-1].text && !active && i!==answerIndex+1){
        pos=Math.max(pos,afterSpeech+samples(profile==='mental'?4:1.25))
      }
    } else if (!profile && rhythm && i===1 && first?.start===at && !text) {
      const afterSpeech=free-gap
      const ceiling=b.id==='M03'?5:['M01','M02','A04','F01','W10','K01'].includes(b.id)?4:3
      pos=Math.min(pos,afterSpeech+samples(ceiling))
      pos=Math.max(pos,afterSpeech+samples(1.5))
    }
    if (active && active.start<at && text) {
      // Advance a side-change announcement inside its own window, never its signal.
      const lead=profile?samples(b.id==='M01'?4:1.5):gap
      pos = Math.min(pos,offset+Math.min(next??active.end,active.end)-lead-n)
      if (pos<free || pos<offset+active.start) throw collision()
    } else {
      pos = Math.max(pos,free)
      if (active && pos!==offset+at && windows.some(w=>w.kind==='move' && w.end===at)) throw collision()
      if (at!==0 || !i) offset = pos-at
      shifts.set(at,offset)
    }
    cues.push({at:pos,text,length:n})
    free = pos+n+gap
    if (i===answerIndex) {
      const end = pos+n+samples(5)
      windows.push({kind:'answer',start:pos+n,end})
      offset = end-(next??b.duration)
      free = end
    }
  }
  let end = Math.max(offset+b.duration,free)
  if (b.id==='offer') {
    end=free-gap+samples(12)
    windows.push({kind:'change',start:free-gap,end})
  } else if (b.id==='PRE') {
    const from = free-gap
    end = from+samples(30)
    windows.push({start:from,end,kind:'equipment'})
  } else if (b.pause) windows.push({kind:'rest',start,end})
  else if (rhythm && ['IN','IS','INR'].includes(b.id)) end=free-gap+samples(2.5)
  else if ((rhythm || profile) && last && b.lines.at(-1)?.at===last.end) {
    const transition=['G09','M02','M03','A02','F03','F07','F08'].includes(b.id)?3.5:2.25
    end=Math.max(end,free-gap+samples(transition))
  }

  const shift = (at:number) => {
    let value = start
    for (const [t,s] of shifts) if (t<=at) value=s
    return value
  }
  for (const w of windows) {
    if (w.kind==='answer'||w.kind==='equipment'||b.pause||b.id==='offer') continue
    const from = shift(w.start)
    const to = shift(w.end)
    if (w.kind==='move' && to!==from) throw collision()
    w.start+=from
    w.end+=to
    if (w.end>end) throw collision()
  }
  if (b.timed && last) {
    const n = length(countText,true)
    const ten = last.end-samples(10)
    cues.push({at:ten,length:length(warning),text:warning},{at:last.end-n,length:n,text:countText,count:true})
  }
  cues.sort((a,b)=>a.at-b.at)
  if (cues.some((c,i)=>i>0 && c.at<cues[i-1].at+cues[i-1].length)) throw collision()
  if (b.rest) windows.push({start:end,end:end+b.rest,kind:'rest'})
  return {cues, windows, end:end+b.rest}
}

export function timeline(script:Script,length:Length,music:boolean):Track[] {
  const fade = music ? samples(1.2) : 0
  const tracks:Track[] = []
  if (script.interactive) {
    for (const [i,text] of boards.entries()) {
      const n = length(text)
      tracks.push({...empty(),board:i+1,cues:[{at:0,length:n,text}],zero:n,end:n+fade,fade,hold:0})
    }
  }
  const main = empty()
  tracks.push(main)
  for (const b of script.blocks) {
    const start = main.end
    const part = mount(b,start,length,script.rhythm,script.profile)
    main.chapters.push({id:b.id,name:b.name,uid:b.uid,series:b.series,start,end:part.end})
    main.cues.push(...part.cues)
    main.windows.push(...part.windows)
    main.end=part.end
  }
  main.fade=fade
  const last = main.cues.at(-1)!
  const spoken = last.at+last.length
  if (script.autoSolo && script.finish) {
    main.hold=last.at
    main.zero=main.end
    main.closing=script.finish
    const final=length(script.finish)
    main.cues.push({at:main.zero,length:final,text:script.finish})
    main.end=main.zero+final+fade
    const n=length(farewell)
    tracks.push({...empty(),cues:[{at:0,length:n,text:farewell}],hold:0,zero:n,end:n+fade,fade})
  } else if (script.finish) {
    const count = length(script.countdown,true)
    const final = length(script.finish)
    // Only borrow unused tail silence in END/FIN. Never consume a protected interval.
    const tail = script.blocks.at(-1)!
    const spare = ['END','FIN'].includes(tail.id) && !tail.rest ? Math.max(0,main.end-spoken-gap) : 0
    main.zero = main.end+Math.max(0,count-spare)
    main.hold = main.zero-count
    main.closing = script.finish
    main.cues.push({at:main.hold,length:count,text:script.countdown,count:true},
      {at:main.zero+samples(.6),length:final,text:script.finish})
    main.end = main.zero+samples(.6)+final+fade
  } else {
    main.hold = last.at
    main.end = Math.max(main.end,spoken+fade)
    main.zero = main.end
  }
  const total=script.autoSolo?main.end:tracks.reduce((sum,t)=>sum+t.end,0)
  if (total+script.extra>samples(3600)) throw Error('Po pomiarze audio plan przekracza godzinę. Skróć plan na kopii.')
  return tracks
}

// Only the result of the expected board can release a segment. Preview can simulate a frame.
export function nextSegment(track:Track,frame:Pick<ReturnType<SchulteSeries['frame']>,'phase'|'boardNumber'|'results'>) {
  if (!track.board || frame.phase!=='result' || frame.boardNumber!==track.board ||
    frame.results.length!==track.board || frame.results.some(r=>!Number.isFinite(r.elapsedMs)||r.elapsedMs<0)) return
  return track.board
}

import scenario from '../../../docs/R08.1E_v1.0/R08_1E_Scenariusze_v1.0.json' with {type:'json'}
import type { LanguageForm } from '../../language.ts'
import { thoughts, type Role, type WarmupCopy } from '../warmup-plan.ts'
import type { Track } from './timeline.ts'
import { rate } from './speech.ts'

export type Review = {program:'mind'|'reset'; form:LanguageForm; draft:WarmupCopy}
type Event = {kind:string; female?:string; male?:string; role?:string; seconds?:number; trial?:number}
const programs:Record<string,{blocks:Record<string,{name:string;events:Event[]}>;default_sequence:string[]}> = scenario.programs

export function reviewScript({program,form,draft}:Review) {
  const source=programs[program]
  const order=program==='mind'?scenario.personalization.vectors.find(v=>
    v.roles.join()===draft.ustawienia.aktywne.join())?.blocks:source.default_sequence
  if(!order)throw Error('Sprawdź kolejność myśli w planie.')
  const list=thoughts(draft,form)
  return order.map(id=>{
    const block=source.blocks[id]
    const events=block.events.map(e=>{
      if(e.kind==='interactive')return {trial:e.trial!}
      if(e.kind==='pause')return {seconds:e.seconds!}
      const text=e.kind==='thought'?list.find(t=>t.id===draft.ustawienia.role[e.role as Role])?.zdanie:e[form]
      if(!text)throw Error('Brakuje tekstu w bloku '+id)
      return {text}
    })
    return {id,name:block.name,events}
  })
}

export function reviewTracks(blocks:ReturnType<typeof reviewScript>,clips:Map<string,Int16Array>,music:boolean) {
  const tracks:Track[]=[]
  const segment=():Track=>({chapters:[],windows:[],cues:[],zero:0,end:0,fade:0,hold:Infinity})
  let track=segment()
  for(const block of blocks){
    let name=block.name
    for(const event of block.events){
      if(event.trial){
        track.board=event.trial
        track.zero=track.end
        if(music)track.fade=Math.round(.3*rate)
        tracks.push(track)
        track=segment()
        name='Po tablicy '+event.trial
        continue
      }
      if(name){
        track.chapters.push({id:block.id,name,start:track.end,end:track.end,uid:block.id,series:1})
        name=''
      }
      if(event.text){
        const length=clips.get(event.text)!.length
        track.cues.push({at:track.end,text:event.text,length})
        track.end+=length
      }else track.end+=Math.round(event.seconds!*rate)
      track.chapters.at(-1)!.end=track.end
    }
  }
  track.hold=track.cues.at(-1)!.at
  track.zero=track.end
  track.fade=music?Math.round(scenario.audio.fade_s*rate):0
  track.end+=track.fade
  tracks.push(track)
  return tracks
}

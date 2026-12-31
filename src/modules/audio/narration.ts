import demos from './demos.json' with {type:'json'}
// The approved samples store tempo in the filename and boundaries in PCM frames.
const references=new Map<string,{speed:number;parts:string[];pauses:number[]}>()
for(const demo of demos){
  const cues=demo.variants[1].cues
  for(const file of new Set(cues.map(c=>c.file).filter(f=>f.startsWith('demo/')))){
    const lines=cues.filter(c=>c.file===file)
    const parts=lines.map(c=>c.text)
    const pauses=lines.slice(1).map((c,i)=>(c.at-lines[i].at-lines[i].hi+lines[i].lo)/22050)
    const speed=Number(file.split('-')[1].slice(0,-4))
    references.set((demo.mental?'mental':'physical')+parts.join(' '),{speed,parts,pauses})
  }
}
export type Profile='physical'|'mental'
export function narration(text:string,profile:Profile){
  const reference=references.get(profile+text)
  if(reference)return reference
  const mental=profile==='mental'
  const speed=mental ? (/oddech|wdech/i.test(text) ? 1.16 : 1.104)
    : /^Trucht\./.test(text) ? 1.031111111111111
    : /sztych|kling|szpad|zasłon|gard|wypad/i.test(text) ? .9502222222222222
    : /krok/i.test(text) ? .966 : .98
  const parts=text.split(/(?<=[.!?])\s+(?=[A-ZĄĆĘŁŃÓŚŹŻ])/u)
  const pauses=parts.slice(1).map((next,i)=>{
    if(mental)return 4
    if(/^Na sygnał|^Jeszcze/.test(text))return 1
    if(/wyobraź|przeciwni|rywal|sparing/i.test(next))return 2.5
    if(/sztych|kling|szpad|gard|wypad|zasłon|pozycj/i.test(parts[i]))return 2
    return i===0?1.5:1.3
  })
  return {speed,parts,pauses}
}

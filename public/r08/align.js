export const rate = 22050
export const countdown = 'Trzy… Dwa… Jeden.'
// Locate word boundaries in a single take, retaining consonants and changing only quiet gaps.
export function align(pcm){
  const frames=[]
  for(let i=0;i<pcm.length;i+=220){
    let peak=0
    for(const x of pcm.subarray(i,i+220)) peak=Math.max(peak,Math.abs(x))
    frames.push(peak)
  }
  const threshold=Math.max(...frames)*.02
  const active=frames.flatMap((v,i)=>v>threshold?[i]:[])
  const gaps=active.slice(1).map((b,i)=>({a:active[i]+1,b}))
    .filter(({a,b})=>b-a>=4).sort((x,y)=>(y.b-y.a)-(x.b-x.a)).slice(0,2).sort((x,y)=>x.a-y.a)
  if(gaps.length!==2) return null
  const result=new Float32Array(3*rate)
  const starts=[active[0],...gaps.map(g=>g.b)]
  starts.forEach((start,i)=>{
    const part=pcm.subarray(Math.max(0,start-2)*220,((gaps[i]?.a??active.at(-1))+2)*220)
        if(part.length>rate || part.length<rate*.12) return
    result.set(part,i*rate)
  })
  return starts.every((_,i)=>result.subarray(i*rate,(i+1)*rate).some(x=>Math.abs(x)>.01))?result:null
}

// Short waveform-similarity overlaps preserve pitch. Keep the two edges of
// each utterance intact and never include a sentence boundary in the search.
export const tempo=1.06
const hop=882
const radius=220
function shorten(input:Int16Array) {
  const size=Math.round(input.length/tempo)
  if(size<3*hop)return input
  const out=input.slice(0,size)
  const steps=Math.ceil((size-hop)/hop)
  for(let k=1;k<=steps;k++){
    const at=Math.round((size-hop)*k/steps)
    const center=Math.round(at*(input.length-hop)/(size-hop))
    const window=Math.min(2*hop,size-at)
    let best=center,score=-Infinity
    if(k<steps){
      for(let offset=center-radius;offset<=Math.min(center+radius,input.length-window);offset++){
        let dot=0,power=1
        for(let i=0;i<hop;i+=4){
          const a=out[at+i],b=input[offset+i]
          dot+=a*b
          power+=a*a+b*b
        }
        const similarity=dot/power
        if(similarity>score){score=similarity;best=offset}
      }
    }
    if(k<steps)out.set(input.subarray(best+hop,best+window),at+hop)
    for(let i=0;i<hop;i++){
      const weight=i/(hop-1)
      out[at+i]=Math.round(out[at+i]*(1-weight)+input[best+i]*weight)
    }
  }
  return out
}

export function fasterSpeech(pcm:Int16Array) {
  const chunks:Int16Array[]=[]
  let start=0,quiet=0
  for(let i=0;i<pcm.length;i++){
    if(Math.abs(pcm[i])<65){quiet++;continue}
    // The guard at a sentence boundary belongs to its pause.
    if(quiet>=11025){
      chunks.push(shorten(pcm.subarray(start,i-quiet)),pcm.subarray(i-quiet,i))
      start=i
    }
    quiet=0
  }
  chunks.push(shorten(pcm.subarray(start,pcm.length-quiet)),pcm.subarray(pcm.length-quiet))
  const result=new Int16Array(chunks.reduce((n,c)=>n+c.length,0))
  let at=0
  for(const c of chunks){result.set(c,at);at+=c.length}
  return result
}

const database = 'fm-warmup-audio-v1'
let connection: Promise<IDBDatabase> | undefined
function open() {
  connection ??= new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(database, 1)
    req.onupgradeneeded = () => {
      req.result.createObjectStore('clips')
      req.result.createObjectStore('mix')
    }
    req.onerror = () => reject(req.error)
    req.onsuccess = () => {
      const db = req.result
      db.onversionchange = () => { db.close(); connection = undefined }
      db.onclose = () => { connection = undefined }
      resolve(db)
    }
  }).catch(error => { connection = undefined; throw error })
  return connection
}
export async function access<T>(store:'clips'|'mix', key:string, value?:T, signal?:AbortSignal) {
  const db = await open()
  signal?.throwIfAborted()
  return new Promise<T | undefined>((resolve,reject) => {
    const tx = db.transaction(store, value === undefined ? 'readonly' : 'readwrite')
    const table = tx.objectStore(store)
    const req = value === undefined ? table.get(key) : table.put(value,key)
    const stop = () => tx.abort()
    signal?.addEventListener('abort',stop,{once:true})
    tx.oncomplete = () => {
      signal?.removeEventListener('abort',stop)
      resolve(value === undefined ? req.result : value)
    }
    tx.onabort = () => {
      signal?.removeEventListener('abort',stop)
      reject(signal?.reason ?? tx.error ?? req.error)
    }
  })
}
export async function clearAudio() {
  const db = await open()
  await new Promise<void>((resolve,reject) => {
    const tx = db.transaction(['clips','mix'],'readwrite')
    tx.objectStore('clips').clear()
    tx.objectStore('mix').clear()
    tx.oncomplete = () => resolve()
    tx.onabort = () => reject(tx.error)
  })
}

export async function readClips<T>(keys:string[],signal:AbortSignal) {
  const db=await open()
  signal.throwIfAborted()
  return new Promise<(T|undefined)[]>((resolve,reject)=>{
    const tx=db.transaction('clips')
    const table=tx.objectStore('clips')
    const requests=keys.map(key=>table.get(key))
    tx.oncomplete=()=>resolve(requests.map(r=>r.result))
    tx.onabort=()=>reject(tx.error)
  })
}

type Entry={key:string;size:number;manifest?:string}
// Link a timeline to its first mix in the same eviction transaction.
// The WAV is never copied. Other segments may already have expired.
export async function rememberTimeline(key:string,manifest:string,data:unknown,signal:AbortSignal){
  const db=await open()
  signal.throwIfAborted()
  await new Promise<void>((resolve,reject)=>{
    const tx=db.transaction('mix','readwrite')
    const table=tx.objectStore('mix')
    const index=table.get('index')
    index.onsuccess=()=>{
      const entries:Entry[]=index.result??[]
      const entry=entries.find(e=>e.key===key)
      if(!entry||signal.aborted)return
      if(entry.manifest)table.delete(entry.manifest)
      entry.manifest=manifest
      table.put(data,manifest)
      table.put(entries,'index')
    }
    tx.oncomplete=()=>resolve()
    tx.onabort=()=>reject(tx.error)
  })
}
const budget=384*1024*1024
// Old slots remain readable. The new index lists only reconstructible mixes, oldest first.
export async function saveMix(key:string,blob:Blob,signal:AbortSignal,limit=budget) {
  const db=await open()
  signal.throwIfAborted()
  await new Promise<void>((resolve,reject)=>{
    const tx=db.transaction('mix','readwrite')
    const table=tx.objectStore('mix')
    const index=table.get('index')
    index.onsuccess=()=>{
      const previous:Entry[]=index.result??[]
      const old=previous.find(e=>e.key===key)
      if(old?.manifest)table.delete(old.manifest)
      const entries=previous.filter(e=>e.key!==key)
      entries.push({key,size:blob.size})
      let bytes=entries.reduce((sum,e)=>sum+e.size,0)
      while (entries.length>1 && bytes>limit) {
        const first=entries.shift()!
        bytes-=first.size
        table.delete(first.key)
        if(first.manifest)table.delete(first.manifest)
      }
      table.put({key,blob},key)
      table.put(entries,'index')
    }
    const stop=()=>tx.abort()
    signal.addEventListener('abort',stop,{once:true})
    tx.oncomplete=()=>{signal.removeEventListener('abort',stop);resolve()}
    tx.onabort=()=>{signal.removeEventListener('abort',stop);reject(signal.reason??tx.error)}
  })
}

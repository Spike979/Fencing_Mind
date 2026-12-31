// Web Storage may defer the disk write beyond a process shutdown. Keep a
// single transactional copy of the pause and replace it on resume or Stop.
// No session history, audio cache entry, or health report is created.
let connection:Promise<IDBDatabase>|undefined
function database(){
  connection??=new Promise<IDBDatabase>((resolve,reject)=>{
    const req=indexedDB.open('fm-warmup-recovery',1)
    req.onupgradeneeded=()=>req.result.createObjectStore('session')
    req.onerror=()=>reject(req.error)
    req.onsuccess=()=>{
      const db=req.result
      db.onversionchange=()=>{db.close();connection=undefined}
      db.onclose=()=>{connection=undefined}
      resolve(db)
    }
  }).catch(e=>{connection=undefined;throw e})
  return connection
}

type Saved={updated:number;state:string;resume?:unknown}
async function checkpoint(write?:Saved){
  const db=await database()
  return new Promise<Saved|undefined>((resolve,reject)=>{
    const tx=write?db.transaction('session','readwrite',{durability:'strict'}):db.transaction('session')
    const table=tx.objectStore('session')
    const req=write?table.put(write,'last'):table.get('last')
    tx.oncomplete=()=>resolve(write??req.result)
    tx.onabort=()=>reject(tx.error)
  })
}

export function persistPause(record:Saved){
  if(typeof indexedDB==='undefined')return
  // Snapshot before asynchronously opening the store. A later change must
  // not mutate a pending pause or reintroduce its position after a stop.
  const snapshot=record.resume?structuredClone(record):{state:record.state,updated:record.updated}
  void checkpoint(snapshot).catch(()=>{ /* The synchronous copy is still available. */ })
}

export async function restorePause(key:string,signal:AbortSignal){
  try{
    const disk=await checkpoint()
    if(!disk||signal.aborted)return
    const local=JSON.parse(localStorage.getItem(key)??'null')
    if(!local||disk.updated>local.updated)localStorage.setItem(key,JSON.stringify(disk))
  }catch{ /* Keep the browser's synchronous record if IndexedDB is unavailable. */ }
}

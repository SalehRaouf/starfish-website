function reviewMediaStore(mode, action) {
 return new Promise((resolve,reject)=>{
  const open=indexedDB.open('starfish-showcase-media',1);
  open.onupgradeneeded=()=>open.result.createObjectStore('files',{keyPath:'id'});
  open.onerror=()=>reject(open.error);
  open.onsuccess=()=>{
   const db=open.result,tx=db.transaction('files',mode),request=action(tx.objectStore('files'));
   tx.oncomplete=()=>{db.close();resolve(request.result)};
   tx.onerror=()=>{db.close();reject(tx.error)};
  };
 });
}

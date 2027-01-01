// Reuse the original store so personal images from earlier releases remain available.
const validPic=id=>typeof id==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id)
const pictureId=w=>validPic(w.photo)?w.photo:validPic(w.template)?w.template:null
let photoDatabase
async function pictureStore(action,value){
 const db=await (photoDatabase??=new Promise((resolve,reject)=>{
   const req=indexedDB.open(key+'-album',1)
   req.onupgradeneeded=()=>req.result.createObjectStore('pictures',{keyPath:'id'})
   req.onsuccess=()=>resolve(req.result)
   req.onerror=()=>reject(req.error)
 }))
 return new Promise((resolve,reject)=>{
   const tx=db.transaction('pictures',action.startsWith('get')?'readonly':'readwrite')
   const store=tx.objectStore('pictures')
   const req=action==='getAllKeys'?store.getAllKeys():store[action](value)
   tx.oncomplete=()=>resolve(req.result)
   tx.onabort=()=>reject(tx.error)
 })
}
function jpeg(src){
 if(typeof src!=='string'||src.length>700000||!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(src))throw Error('JPEG')
 return src
}
function asData(blob){
 return new Promise((ok,fail)=>{
   const reader=new FileReader()
   reader.onload=()=>ok(reader.result)
   reader.onerror=()=>fail(reader.error)
   reader.readAsDataURL(blob)
 })
}
async function compress(file){
 const img=new Image(),url=URL.createObjectURL(file)
 try{
   img.src=url
   await img.decode()
   const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
   const longest=Math.max(img.naturalWidth,img.naturalHeight)
   for(const max of [1440,1200,960,720,512]){
     const scale=Math.min(1,max/longest)
     canvas.width=Math.max(1,Math.round(img.naturalWidth*scale))
     canvas.height=Math.max(1,Math.round(img.naturalHeight*scale))
     ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height)
     ctx.drawImage(img,0,0,canvas.width,canvas.height)
     const src=canvas.toDataURL('image/jpeg',.81)
     if(src.length<210000||max===512)return jpeg(src)
   }
 }finally{URL.revokeObjectURL(url)}
}
async function newPicture(picture){
 const id=crypto.randomUUID()
 await pictureStore('put',{id,picture:jpeg(picture)})
 return id
}
async function discardLocal(id){
 if(validPic(id)&&!data.some(w=>pictureId(w)===id))await pictureStore('delete',id).catch(()=>{})
}
function decorate(card,w){
 const id=pictureId(w)
 if(!id)return
 const art=card.querySelector('.art')
 art.textContent='Фото загружается…'
 pictureStore('get',id).then(record=>{
   if(!card.isConnected)return
   const image=new Image()
   image.alt='Ассоциация'
   image.src=jpeg(record.picture)
   art.replaceChildren(image)
   card.style.setProperty('--scene','url("'+image.src+'")')
 }).catch(()=>{art.textContent='Фото пока нет на устройстве'})
}

async function syncPictures(uid,words,remote,phase){
 const refs=words.filter(pictureId)
 if(!refs.length&&!remote.some(w=>validPic(w.photo)))return true
 const bucket=client.storage.from('fliply-photos')
 const path=id=>uid+'/'+id+'.jpg'
 const known=new Set(remote.map(w=>w.photo).filter(validPic))
 if(phase==='upload'){
   for(const w of refs){
     if(!validPic(w.photo)||known.has(w.photo))continue
     const item=await pictureStore('get',w.photo)
     const bytes=Uint8Array.from(atob(jpeg(item.picture).split(',')[1]),c=>c.charCodeAt(0))
     const {error}=await bucket.upload(path(w.photo),new Blob([bytes],{type:'image/jpeg'}),{contentType:'image/jpeg'})
     if(error&&String(error.statusCode)!=='409'&&error.error!=='Duplicate')throw error
     known.add(w.photo)
   }
   return true
 }
 const local=new Set(await pictureStore('getAllKeys')||[])
 const keep=new Set(refs.map(pictureId))
 for(const id of known)if(!keep.has(id)){
   // The private cloud object may still be needed by a historical version.
   await discardLocal(id)
 }
 for(const w of refs){
   const id=pictureId(w)
   if(local.has(id))continue
   let picture
   if(validPic(w.photo)){
     const r=await bucket.download(path(id))
     if(r.error)throw r.error
     picture=await asData(new Blob([r.data],{type:'image/jpeg'}))
   }else{
     const r=await client.from('fliply_templates').select('picture').eq('owner',uid).eq('id',id).maybeSingle()
     if(!r.data)continue
     picture=r.data.picture
   }
   await pictureStore('put',{id,picture:jpeg(picture)})
   local.add(id)
 }
 return refs.every(w=>local.has(pictureId(w)))
}

function backupBook(){return downloadBook($('backup'),data.slice(),'Fliply.json')}
async function downloadBook(button,rows,filename){
 const parts=['[']
 button.disabled=true
 try{
   for(const [i,w] of rows.entries()){
     const id=pictureId(w)
     const image=id?jpeg((await pictureStore('get',id)).picture):undefined
     if(i)parts.push(',')
     parts.push(new Blob([JSON.stringify({...w,image})]))
   }
   const a=document.createElement('a')
   a.download=filename
   a.href=URL.createObjectURL(new Blob([...parts,']'],{type:'application/json'}))
   a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }catch{showError('Не удалось собрать фото. Проверь синхронизацию.')}
 finally{button.disabled=false}
}
async function restoreBook(e){
 const file=e.target.files[0]
 if(!file)return
 const original=data
 try{
   const rows=JSON.parse(await file.text())
   if(!Array.isArray(rows)||!rows.every(w=>typeof w.en==='string'&&typeof w.ru==='string'&&[0,1,2].includes(w.k)))throw Error()
   const next=data.slice()
   for(const w of rows){
     if(next.some(x=>same(x,w)))continue
     const entry={id:crypto.randomUUID(),en:w.en,ru:w.ru,k:w.k,demo:w.demo===true,context:typeof w.context==='string'?w.context:''}
     if(typeof w.examples==='string'&&w.examples)entry.examples=w.examples
     if(w.image)entry.photo=await newPicture(w.image)
     else if(validPic(w.template))entry.template=w.template
     next.push(entry)
   }
   if(!e.target.isConnected||!modal.open||data!==original)return
   data=next
   if(!save()){data=original;throw Error()}
   modal.close();choose(-1);notify('Добавлено '+(next.length-original.length))
 }catch{showError('Не удалось загрузить копию. Проверь файл и свободное место.')}
}

function showError(message){
 if(!modal.open||!$('err'))return notify(message)
 $('err').textContent=message
 $('err').scrollIntoView({block:'nearest'})
}

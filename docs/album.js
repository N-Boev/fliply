const baseCard='raph',rarities=['Обычная','Редкая','Суперредкая','Ультраредкая']
const album=[{id:baseCard,title:'Криштиану Роналду',color:'#353234',picture:'./cr7-0.jpg',rarity:0}]
// Keep the original template ID so existing dictionaries retain their progress.
function assignShots(words){
 for(const demo of [false,true]){
   const counts=[0,0,0,0,0], pending=[]
   for(const w of words){
     if(!!w.demo!==demo||assigned(w)!==baseCard)continue
     if(Number.isInteger(w.shot)&&w.shot>=1&&w.shot<=counts.length)counts[w.shot-1]++
     else pending.push(w)
   }
   for(const w of pending.reverse()){
     const index=counts.indexOf(Math.min(...counts))
     w.shot=index+1
     counts[index]++
   }
 }
}
const assigned=w=>w.template||baseCard
const dbReady=new Promise((resolve,reject)=>{
 const req=indexedDB.open(key+'-album',1)
 req.onupgradeneeded=()=>req.result.createObjectStore('pictures',{keyPath:'id'})
 req.onsuccess=()=>resolve(req.result)
 req.onerror=()=>reject(req.error)
})
async function records(item){
 const db=await dbReady
 return new Promise((ok,fail)=>{
 const tx=db.transaction('pictures',item?'readwrite':'readonly'),store=tx.objectStore('pictures')
 const req=item?store.put(item):store.getAll()
 tx.oncomplete=()=>ok(req.result)
 tx.onabort=()=>fail(tx.error)
 })
}
function acceptCard(t){
 if(!/^[0-9a-f-]{36}$/.test(t.id)||!/^#[0-9a-f]{6}$/i.test(t.color)||!/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(t.picture))throw Error()
 if(!album.some(a=>a.id===t.id))album.push(t)
}
const albumReady=records().then(items=>{items.sort((a,b)=>a.created_at.localeCompare(b.created_at)).forEach(acceptCard);return true}).catch(()=>false)
async function syncPictures(uid){
 if(!await albumReady)return false
 const table=()=>client.from('fliply_templates')
 const ids=await table().select('id').eq('owner',uid).order('created_at')
 if(ids.error)return false
 const known=new Set(ids.data.map(x=>x.id))
 for(const t of album.slice(1))if(!known.has(t.id)){
   const r=await table().insert({...t,owner:uid})
   if(r.error&&r.error.code!=='23505')return false
 }
 const missing=[...known].filter(id=>!album.some(t=>t.id===id))
 while(missing.length){
   const batch=missing.splice(0,6)
   const r=await table().select('id,title,color,rarity,picture,created_at').eq('owner',uid).in('id',batch).order('created_at')
   if(r.error||r.data.length!==batch.length)return false
   for(const t of r.data){await records(t);acceptCard(t)}
 }
 return true
}
function stats(){
 const counts=new Map(album.map((t,index)=>[t.id,{...t,index,total:0,done:0}]))
 for(const w of data){
  let t=counts.get(assigned(w))
  if(t&&!w.demo){t.total++;if(w.k===2)t.done++}
 }
 return [...counts.values()]
}
function distribute(words){
 const all=stats()
 for(const w of words){
  const t=all.reduce((a,b)=>a.total<=b.total?a:b)
  w.template=t.id;t.total++
 }
}
function amount(n){return n+' '+(n%100>=11&&n%100<=14?'слов':n%10===1?'слово':[2,3,4].includes(n%10)?'слова':'слов')}
function tile(t,click){
 const pct=t.total?Math.floor(t.done*100/t.total):0
 const el=document.createElement('button')
 el.type='button';el.className='tile'+(pct===100?' gold':'')
 el.innerHTML='<span class="poster"><small>№ '+(t.index+1)+'</small></span><strong>'+esc(t.title)+'</strong><span>'+amount(t.total)+'</span><progress max="100" value="'+pct+'"></progress><small>Знаю '+t.done+' из '+t.total+' · '+pct+'%</small>'
 const art=el.firstChild
 art.style.backgroundImage='url("'+t.picture+'")'
 if(t.index===0){art.style.backgroundPosition='center 74%'}
 el.style.setProperty('--rim',t.color);el.onclick=click;return el
}
async function collection(pick){
 await albumReady
 const d=pick?$('picker'):modal
 const body='<div class="bar"><h2>'+(pick?'Выбрать шаблон':'Коллекция')+'</h2><button class="icon" id="exitAlbum">✕</button></div>'+
 (pick?'<button class="dark" id="autoPick">Выбрать автоматически</button><p>Сначала показаны карточки с наименьшим числом слов.</p>':'<button class="dark" id="newTemplate">＋ Создать шаблон</button><p>Считаем твои слова без примеров. Золотая рамка появится, когда выучишь все слова карточки.</p>')+
 '<select id="sortAlbum" aria-label="Сортировка"><option>Меньше слов</option><option>Больше слов</option><option>По имени</option><option>По редкости</option><option>По номеру</option></select><div id="tiles"></div>'
 d.innerHTML=body;if(!d.open)d.showModal();d.scrollTop=0
 const inside=id=>d.querySelector('#'+id)
 if(pick)d.onclose=()=>{if(!d.open)d.replaceChildren()}
 inside('exitAlbum').onclick=()=>d.close()
 if(pick)inside('autoPick').onclick=()=>{pick('');d.close()}
 else inside('newTemplate').onclick=createTemplate
 const paint=()=>{
 const a=stats().sort([(a,b)=>a.total-b.total,(a,b)=>b.total-a.total,(a,b)=>a.title.localeCompare(b.title,'ru'),(a,b)=>b.rarity-a.rarity,(a,b)=>a.index-b.index][inside('sortAlbum').selectedIndex])
 inside('tiles').replaceChildren(...a.map((t,i)=>{const el=tile(t,()=>{if(pick){pick(t.id);d.close()}else detail(t)});if(pick&&a.length>1&&i<5&&!inside('sortAlbum').selectedIndex)el.firstChild.firstChild.textContent='★ № '+(t.index+1);return el}))
 }
 inside('sortAlbum').onchange=paint;paint()
}
function detail(t){
 const list=data.filter(w=>!w.demo&&assigned(w)===t.id)
 pop(t.title,'<button id="backAlbum">‹ Коллекция</button><div class="bookSummary">'+rarities[t.rarity]+' · '+amount(t.total)+' · Выучено '+t.done+'</div><div id="owned" role="region" aria-label="Слова коллекции" tabindex="0"></div><button class="dark" id="practiceOne">'+icon('M7 4L20 12 7 20Z')+'Тренировать эту карточку</button>')
 const panel=$('owned')
 const bar=modal.querySelector('.bar')
 bar.before($('backAlbum'))
 $('practiceOne').disabled=!list.length
 $('practiceOne').onclick=()=>trainWords(list)
 $('backAlbum').onclick=()=>collection()
 panel.innerHTML=list.map((w,i)=>
   '<button class="ownedWord status'+w.k+'" data-position="'+i+'"><span><strong lang="en">'+esc(w.en)+'</strong><span>'+esc(w.ru)+'</span></span><small>'+names[w.k]+'</small></button>'
 ).join('')||'<p>В этой коллекции пока нет слов.</p>'
 panel.onclick=e=>{
   const row=e.target.closest('.ownedWord')
   if(row)edit(data.indexOf(list[row.dataset.position]))
 }
 modal.scrollTop=0
}
function setupSelection(w,editing){
 let selected=editing?assigned(w):''
 const el=$('pickCard')
 function chooseCard(id){
  selected=id
  const t=album.find(x=>x.id===id)
  el.textContent='Шаблон · '+(t?t.title:id?'Загружается':'Авто')
  if(t){const img=new Image();img.src=t.picture;el.prepend(img)}
 }
 chooseCard(selected)
 el.onclick=()=>collection(chooseCard)
 return ()=>{const item={};if(selected)return selected;distribute([item]);return item.template}
}
function decorate(card,w){
 const t=album.find(x=>x.id===assigned(w))
 if(!t)return
 const group=stats().find(x=>x.id===t.id)
 const gold=group.total&&group.total===group.done
 if(gold)card.classList.add('gold')
 if(t.id===baseCard){
   card.style.setProperty('--photo','url("./cr7-'+w.shot+'.jpg")')
   card.style.setProperty('--focus', ['','78%','100%','100%','100%','95%'][w.shot])
   return
 }
 card.classList.add('customArt')
 card.style.setProperty('--photo','url("'+t.picture+'")')
 card.style.setProperty('--rim',t.color)
}
if(data.some(w=>assigned(w)===baseCard&&!w.shot)){
 assignShots(data)
 try{localStorage.setItem(key,JSON.stringify(data))}catch{warn()}
}
function createTemplate(){
 pop('Новый шаблон','<form id="maker"><label>Имя персонажа<input id="hero" required maxlength="60" placeholder="Название карточки"></label><label>Изображение<input type="file" id="photo" accept="image/*" required></label><canvas id="crop" width="510" height="670"></canvas><div id="sliders" hidden></div><label>Цвет рамки<input type="color" id="rim" value="#34845b"></label><label>Редкость<select id="rarity">'+rarities.map(x=>'<option>'+x+'</option>').join('')+'</select></label><button class="dark" id="make" disabled>Сохранить шаблон</button></form><button class="link" id="cancelMaker">Назад</button>')
 $('cancelMaker').onclick=()=>collection()
 const c=$('crop'),ctx=c.getContext('2d'),img=new Image()
 const draw=()=>{
 c.style.borderColor=$('rim').value
 if(!img.naturalWidth)return
 const scale=Math.max(c.width/img.width,c.height/img.height)*$('zoom').value/100
 ctx.drawImage(img,(c.width-img.width*scale)*$('cx').value/100,(c.height-img.height*scale)*$('cy').value/100,img.width*scale,img.height*scale)
 }
 for(const [id,title] of [['zoom','Масштаб'],['cx','По горизонтали'],['cy','По вертикали']]){
 $('sliders').insertAdjacentHTML('beforeend','<label>'+title+'<input type="range" id="'+id+'" '+(id==='zoom'?'min="100" max="300" value="100"':'value="50"')+'></label>')
 $(id).oninput=draw
 }
 $('rim').oninput=draw
 $('photo').onchange=()=>{
 const f=$('photo').files[0];if(!f)return
 $('make').disabled=true
 const url=URL.createObjectURL(f)
 img.onload=()=>{URL.revokeObjectURL(url);if(!$('maker'))return;c.style.display='block';$('sliders').hidden=false;draw();$('make').disabled=false}
 img.onerror=()=>{URL.revokeObjectURL(url);if($('err'))$('err').textContent='Попробуй изображение JPEG или PNG.'}
 img.src=url
 }
 $('maker').onsubmit=async e=>{
 e.preventDefault();if(!$('hero').value.trim())return
 $('make').disabled=true
 try{
 const t={id:crypto.randomUUID(),title:$('hero').value.trim(),picture:c.toDataURL('image/jpeg',.84),color:$('rim').value,rarity:$('rarity').selectedIndex,created_at:new Date().toISOString()}
 await records(t);acceptCard(t);scheduleCloud();collection()
 }catch{$('err').textContent='Не удалось сохранить изображение на устройстве.';$('make').disabled=false}
 }
}
$('collection').onclick=()=>collection()

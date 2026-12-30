const $=id=>document.getElementById(id), modal=$('modal'), names=['Новые','Забываю','Знаю'], colors=['#cee6ff','#ffedaa','#c4f1d7'],dots=['#247bde','#e9a700','#19a469']
const icon=d=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>'
const more=icon('M4 12h.8m6.8 0h.8m6.8 0h.8').replace('1.8','3.2'),sound=icon('M3 9h4l5-4v14l-5-4H3z M16 9q3 3 0 6 M19 6q6 6 0 12')
$('options').innerHTML=more
$('train').insertAdjacentHTML('afterbegin',icon('M6 4Q6 2 8 3L21 11Q22 12 21 13L8 21Q6 22 6 20Z').replace('fill="none"','fill="currentColor"'))
// The three illustrations are part of the offline UI.
const kit=[
 `<defs>
 <linearGradient id="shirt" x2=".8" y2="1"><stop stop-color="#489fff"/><stop offset="1" stop-color="#1045cd"/></linearGradient>
 </defs>
 <g transform="rotate(-13 70 70)">
 <path fill="#1652b8" opacity=".17" d="M15 61 34 31 56 24H84L110 33 130 65 104 78 102 129H40V76Z"/>
 <path fill="url(#shirt)" d="M9 55 27 26Q30 22 36 21L53 15Q70 24 87 15L107 22Q111 23 114 28L131 55Q133 58 130 60L109 72 102 61V119Q102 123 98 123H42Q38 123 38 119V61L31 72 10 60Q7 59 9 55Z"/>
 <path fill="#113dc2" d="M38 61V40L48 122H39ZM102 61V40L92 122H101ZM53 15Q70 23 87 15Q82 42 70 42T53 15"/>
 <path stroke="#eaf7ff" stroke-width="5" fill="none" d="M53 15Q70 48 87 15M12 50L34 63M128 50L106 63"/>
 <path fill="#fff" d="M51 50H89V60L69 106H55L75 61H51Z"/>
 <path stroke="#fff" opacity=".42" stroke-width="2" d="M41 118H99M30 27 49 20M91 20 110 27"/>
 </g>`,
 `<defs>
 <linearGradient id="yellow" x2=".8" y2="1"><stop stop-color="#ffec49"/><stop offset="1" stop-color="#ffac02"/></linearGradient>
 <linearGradient id="steel" x2="0" y2="1"><stop stop-color="#53627a"/><stop offset=".5" stop-color="#293547"/><stop offset="1" stop-color="#121622"/></linearGradient>
 </defs>
 <g transform="rotate(13 78 64)">
 <rect x="45" y="13" width="72" height="103" rx="8" fill="#ec9110"/>
 <rect x="42" y="9" width="72" height="103" rx="8" fill="url(#yellow)"/>
 <path fill="#fff" opacity=".26" d="M42 63 94 9H106Q114 9 114 17L42 91Z"/>
 </g>
 <g transform="rotate(-27 67 88)">
 <circle cx="18" cy="94" r="9" fill="none" stroke="#38485c" stroke-width="5"/>
 <path fill="#0f1827" d="M50 63H124V87L76 93A29 29 0 1 1 50 63"/>
 <path fill="url(#steel)" d="M50 57H124V79L76 87A29 29 0 1 1 50 57"/>
 <path fill="#151c2a" d="M72 57H90V69H72Z"/>
 <path stroke="#91a2bc" stroke-width="3" d="M94 61H121M34 66Q47 56 61 65" fill="none"/>
 <circle cx="50" cy="86" r="19" fill="#141e2e" stroke="#526074" stroke-width="3"/>
 <circle cx="50" cy="86" r="9" fill="#ffc731"/>
 </g>`,
 `<defs>
 <radialGradient id="leather" cx=".32" cy=".24" r=".8"><stop offset=".38" stop-color="white"/><stop offset=".78" stop-color="#e6edf6"/><stop offset="1" stop-color="#a7bed3"/></radialGradient>
 </defs>
 <ellipse cx="70" cy="124" rx="54" ry="9" fill="#005735" opacity=".32"/>
 <g transform="rotate(14 70 69)">
 <circle cx="70" cy="69" r="56" fill="url(#leather)"/>
 <path stroke="#354254" stroke-width="2" fill="none" d="M70 53V28M87 64 111 56M81 85 96 107M59 85 44 107M53 64 29 56M53 23 34 38M87 23 106 38M20 68 27 94M120 68 113 94M55 115H85"/>
 <path fill="#151f31" d="M70 48 91 63 83 88H57L49 63ZM49 21Q70 11 91 21L83 30H57ZM19 45 34 35 38 57 23 73 14 64ZM121 45 106 35 102 57 117 73 126 64ZM21 94 44 99 58 115 50 121Q30 113 21 94M119 94 96 99 82 115 90 121Q110 113 119 94"/>
 <path fill="#fff" opacity=".17" d="M22 56Q30 21 72 15Q106 15 119 46Q75 29 22 56"/>
 </g>`
]
const deckArt=i=>'<svg class="kit" aria-hidden="true" viewBox="0 0 140 140">'+kit[i]+'</svg>'
let data=['serendipity|счастливая случайность|0','overwhelmed|ошеломлённый|1','cozy|уютный|2','figure out|разобраться|1','wander|бродить|0','genuine|искренний|1','curious|любопытный|2','eventually|в конце концов|1','breeze|лёгкий ветерок|0','effort|усилие|2','stubborn|упрямый|2','notice|замечать|2'].map(s=>{let [en,ru,k]=s.split('|');return {en,ru,k:+k,demo:true}})
const key='fliply-v1'+location.pathname.replace(/index.html$/,''),esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'),style=i=>'style="--bg:'+colors[i]+';--dot:'+dots[i]+'"'
let filter=-1,timer
function notify(s){$('toast').hidden=false;$('toast').textContent=s;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,2400)}
function warn(){$('warn').textContent='Браузер не сохраняет изменения. Скачай копию через меню.'}
try{data=JSON.parse(localStorage.getItem(key))||data}catch{warn()}
function save(){try{for(const w of data)if(!w.id)w.id=crypto.randomUUID();localStorage.setItem(key,JSON.stringify(data));scheduleCloud()}catch{warn();return false}render();return true}
function visible(){return data.filter(w=>(filter<0||filter===w.k)&&(w.en+' '+w.ru).toLowerCase().includes($('q').value.trim().toLowerCase()))}
function choose(i){filter=filter===i?-1:i;$('q').value='';render()}
function render(){
$('decks').innerHTML=names.map((n,i)=>'<button class="deck '+(filter===i?'active':'')+'" '+style(i)+' onclick="choose('+i+')">'+n+'<b>'+data.filter(w=>w.k===i).length+'</b>'+deckArt(i)+icon('M6 18 18 6M6 6h12v12').replace('<svg','<svg class="arrow"')+'</button>').join('')
let a=visible(),positions=new Map(data.map((w,i)=>[w,i]))
$('all').innerHTML=(names[filter]||'Все слова')+' <span class="num">'+a.length+'</span>'+(filter>=0?' ×':'')
$('list').innerHTML=a.map(w=>{let i=positions.get(w);return '<div class="row"><button class="icon audio" aria-label="Послушать" onclick="speak('+i+')">'+sound+'</button><button class="word" aria-haspopup="dialog" title="Открыть карточку" onclick="showCard(data['+i+'])"><strong>'+esc(w.en)+'</strong><span>'+esc(w.ru)+'</span></button><button class="tag" '+style(w.k)+' onclick="move('+i+')">'+names[w.k]+'</button><button class="icon more" aria-label="Изменить слово" onclick="edit('+i+')">'+more+'</button></div>'}).join('')||'<div class="empty">'+($('q').value?'Ничего не найдено':'Здесь пока нет слов')+'</div>'
}
function speak(i){try{let u=new SpeechSynthesisUtterance(data[i].en);u.lang='en-US';u.onerror=e=>{if(!['interrupted','canceled'].includes(e.error))alert('Озвучка недоступна на этом устройстве')};speechSynthesis.cancel();speechSynthesis.speak(u)}catch{alert('Озвучка недоступна')}}
function pop(title,body){modal.innerHTML='<div class="bar"><h2>'+esc(title)+'</h2><button class="icon" aria-label="Закрыть" onclick="modal.close()">✕</button></div>'+body+'<p id="err" role="alert"></p>';if(!modal.open)modal.showModal()}
function tags(fn){return names.map((n,k)=>'<button class="tag" '+style(k)+' onclick="'+fn+'('+k+')">'+n+'</button>').join('')}
function move(i){pop(data[i].en,tags('mark'));window.mark=k=>{data[i].k=k;modal.close();save()}}
function edit(i=-1){
 const w=data[i]||{en:'',ru:'',k:Math.max(filter,0)}
 pop(i<0?'Добавить слово':'Изменить слово',`<form id="form">
 <label>Английское слово или фраза<input id="en" lang="en" autocapitalize="none" required placeholder="once and for all" value="${esc(w.en)}"></label>
 <label>Перевод<input required id="ru" placeholder="раз и навсегда" value="${esc(w.ru)}"></label>
 <label>Список<select id="status">${names.map((n,k)=>'<option '+(w.k===k?'selected':'')+'>'+n+'</option>').join('')}</select></label>
 <input hidden type="file" id="photo" accept="image/*">
 <button type="button" id="pickPhoto"><img id="preview" alt="" hidden><span id="photoTitle"></span></button>
 <button type="button" class="link red" id="clearPhoto">Убрать фото</button>
 <label>Контекст <small>по желанию</small><textarea rows="2" maxlength="400" id="context" placeholder="Кто это сказал и в какой сцене?">${esc(w.context||w.example||'')}</textarea></label>
 <button class="dark" id="commitWord">Сохранить</button></form>`+(i<0?'<button class="link" onclick="bulk()">Вставить из заметок</button>':'<button class="link red" id="remove">Удалить слово</button>'))
 modal.scrollTop=0
 const form=$('form'),input=$('photo'),preview=$('preview'),pick=$('pickPhoto'),clear=$('clearPhoto'),commit=$('commitWord'),title=$('photoTitle')
 let change,sequence=0
 function paint(src){
   const attached=!!src||change===undefined&&pictureId(w)
   preview.hidden=!src
   if(src)preview.src=src
   else preview.removeAttribute('src')
   title.textContent=attached?'Заменить фото':'+  Фото или скриншот'
   clear.hidden=!attached
 }
 paint()
 if(pictureId(w))pictureStore('get',pictureId(w)).then(item=>{
   if(!sequence)paint(jpeg(item.picture))
 }).catch(()=>{if(!sequence)title.textContent='Фото недоступно · Заменить'})
 pick.onclick=()=>input.click()
 clear.onclick=()=>{sequence++;change=null;paint()}
 input.onchange=async()=>{
   const f=input.files[0];if(!f)return
   input.value='';sequence++
   commit.disabled=pick.disabled=clear.disabled=true
   title.textContent='Подготовка фото…'
   try{change=await compress(f);paint(change)}
   catch{paint(change||preview.getAttribute('src'));showError('Не удалось открыть фото. Попробуй JPEG или PNG.')}
   finally{commit.disabled=pick.disabled=clear.disabled=false}
 }
 if(i>=0)$('remove').onclick=()=>{
   if(!confirm('Удалить «'+w.en+'»?'))return
   data.splice(i,1)
   if(!save()){data.splice(i,0,w);return}
   modal.close();discardLocal(w.photo)
 }
 form.onsubmit=async e=>{
   e.preventDefault()
   if(commit.disabled)return
   const en=$('en').value.trim(),ru=$('ru').value.trim(),k=$('status').selectedIndex,context=$('context').value.trim()
   if(!en||!ru)return $('err').textContent='Заполни оба поля'
   if(data.some(x=>x!==w&&same(x,{en,ru})))return $('err').textContent='Такая пара уже есть'
   const next={en,ru,k,id:w.id||crypto.randomUUID(),context}
   commit.disabled=true
   try{
     if(change)next.photo=await newPicture(change)
     else if(change===undefined&&pictureId(w)){
       if(w.photo)next.photo=w.photo
       else next.template=w.template
     }
     if(!form.isConnected||!modal.open)return
     if(i<0){data.unshift(next);filter=-1;$('q').value=''}else data[i]=next
     if(!save()){if(i<0)data.shift();else data[i]=w;throw Error()}
     modal.close();discardLocal(w.photo);notify('Сохранено')
   }catch{if(form.isConnected)$('err').textContent='Не удалось сохранить. Проверь свободное место.'}
   finally{commit.disabled=false}
 }
}
function same(a,b){return a.en.toLowerCase()===b.en.toLowerCase()&&a.ru.toLowerCase()===b.ru.toLowerCase()}
function bulk(){
pop('Из заметок','<p>По одной паре на строку. Подойдут тире, двоеточие или знак равенства. Слова попадут в «Новые».</p><textarea id="raw" rows="7" placeholder="dream — мечта&#10;give up — сдаваться"></textarea><button class="dark" id="import">Добавить список</button>')
$('import').onclick=()=>{let a=[],bad=[],skip=0
$('raw').value.split(/\n/).forEach((line,i)=>{if(!line.trim())return
let m=line.trim().replace(/^(?:[•*-]|\d+[.)])\s+/,'').match(/^(.+?)\s*(?:[—–:=\t]|\s+-\s+|-(?=[а-яё]))\s*(.+)$/i)
if(!m||!m[1].trim()||!m[2].trim())return bad.push(i+1)
let w={en:m[1].trim(),ru:m[2].trim(),k:0}
if([...data,...a].some(x=>same(x,w)))skip++;else a.push(w)})
if(bad.length||!a.length)return $('err').textContent=bad.length?'Проверь строки № '+bad.join(', '):skip?'Все пары уже есть':'Вставь список'
data=a.concat(data);filter=-1;$('q').value='';save();modal.close();notify('Добавлено '+a.length+' · Повторов '+skip)}}
$('options').onclick=()=>{pop('Мой словарь','<p id="connection" aria-live="polite"></p><button id="update" onclick="checkVersion()">Проверить обновления</button><button class="dark" onclick="bulk()">Вставить из заметок</button><button class="light" id="backup">Скачать копию</button><button class="light" onclick="document.getElementById(\'file\').click()">Загрузить копию</button><input hidden type="file" id="file" accept=".json"><p>В копию входят слова, контекст и фотографии. Храни этот файл в надёжном месте. Загрузка копии добавит недостающие пары, сохранив текущие отметки у совпадающих слов.</p>'+(data.some(w=>w.demo)?'<button id="clear" class="link red">Убрать примеры</button>':''))
showConnection();cloudMenu();$('backup').onclick=backupBook;$('file').onchange=restoreBook
if($('clear'))$('clear').onclick=()=>{if(confirm('Убрать демонстрационные слова?')){data=data.filter(w=>!w.demo);modal.close();save()}}}
$('train').onclick=()=>trainWords()
function trainWords(group){
let a=group||visible(),i=0,counts=[0,0,0]
if(!group&&filter<0&&!$('q').value.trim()&&a.some(w=>w.k!==2))a=a.filter(w=>w.k!==2)
if(!a.length)return notify('В списке пока нет слов')
for(let j=a.length-1;j>0;j--){let r=Math.floor(Math.random()*(j+1));[a[j],a[r]]=[a[r],a[j]]}
function step(){
if(i===a.length)return pop('Готово!','<p>Карточек пройдено — '+i+'</p>'+names.map((n,k)=>'<p>'+n+' · '+counts[k]+'</p>').join('')+'<button class="dark" onclick="modal.close()">В словарь</button>')
const w=a[i]
showCard(w,k=>{w.k=k;counts[k]++;save();i++;step()})
}
step()
}
// Keep every token intact, including hyphenated words.
const cardText=value=>esc(value).replace(/\S+/gu,token=>'<span class="whole">'+token+'</span>')
let cardObserver
function showCard(w,onRate){
const preview=!onRate
const example=w.context||w.example||''
pop(preview?'Карточка':'Тренировка','<button id="card" aria-pressed="false"><span class="turner"><span class="side front">'+
  '<span class="foil" aria-hidden="true">Fliply</span><span class="band"><i>'+cardText(w.en)+'</i></span><span class="hint">Нажми, чтобы перевернуть</span></span>'+
  '<span class="side back" aria-hidden="true"><span class="art"></span><span class="answerText"><i>'+cardText(w.en)+'</i><i class="translation">'+cardText(w.ru)+'</i>'+(example?'<span class="example">'+cardText(example)+'</span>':'')+'</span></span></span></button><div id="actions"></div>')
const card=$('card');if(pictureId(w))card.classList.add('pictured');decorate(card,w)
function fit(){
 if(!card.isConnected||!card.clientWidth)return
 const size=card.clientWidth
 const fields=[['.band i',18,.64],['.answerText i',15,.26],['.translation',10,.25],['.example',4.7,Infinity]]
 for(const [selector,start,ratio] of fields){
   const el=card.querySelector(selector)
   if(!el)continue
   const fits=px=>{
     el.style.fontSize=px+'px'
     return el.scrollWidth<=el.clientWidth&&
       (px<=14||el.offsetHeight<=size*ratio)
   }
   let high=size*start/100,low=Math.min(8,high)
   if(fits(high))continue
   while(high-low>.2){
     const mid=(high+low)/2
     if(fits(mid))low=mid
     else high=mid
   }
   el.style.fontSize=low+'px'
 }
}
fit();document.fonts.ready.then(fit)
cardObserver?.disconnect()
if(window.ResizeObserver){
 cardObserver=new ResizeObserver(fit)
 cardObserver.observe(card)
}
const actions=$('actions')
if(preview){
 actions.innerHTML='<button class="light" id="listenWord">Послушать</button><button class="dark" id="editWord">Изменить</button>'
 $('listenWord').onclick=()=>speak(data.indexOf(w))
 $('editWord').onclick=()=>edit(data.indexOf(w))
}
function turn(open){
 card.classList.toggle('reveal',open)
 card.setAttribute('aria-pressed',String(open))
 card.querySelector('.front').setAttribute('aria-hidden',String(open))
 card.querySelector('.back').setAttribute('aria-hidden',String(!open))
 if(!preview){
   actions.innerHTML=open?names.map((n,k)=>'<button class="tag" '+style(k)+'>'+n+'</button>').join(''):''
   Array.from(actions.children).forEach((button,k)=>button.onclick=()=>onRate(k))
 }
}
card.onclick=()=>turn(!card.classList.contains('reveal'))
if(preview)turn(true)
}
$('q').oninput=render;$('all').onclick=()=>choose(-1);$('add').onclick=()=>edit();render()

let registration,readyOffline=false,version='',applying=false
let connection='Подготовка к работе без интернета…'
function showConnection(){
  const waiting=!!registration?.waiting&&!!registration.active
  $('upgrade').hidden=!waiting
  if(!$('connection'))return
  $('connection').textContent=connection
  $('connection').className=readyOffline?'ready':''
  $('update').textContent=waiting?'Обновить и перезапустить':readyOffline?'Проверить обновления':'Повторить подготовку'
}
function unavailable(){
  connection='Офлайн-режим не подтверждён. Открой приложение с интернетом и повтори попытку.'
  readyOffline=false
  showConnection()
}
function probe(){
  const controller=navigator.serviceWorker?.controller
  if(!controller)return unavailable()
  const channel=new MessageChannel()
  const timeout=setTimeout(unavailable,4000)
  channel.port1.onmessage=({data})=>{
    clearTimeout(timeout)
    if(!data.ready)return unavailable()
    version=data.release
    readyOffline=true
    connection='Fliply '+version+' · Готово к работе без интернета'
    showConnection()
    channel.port1.close()
  }
  controller.postMessage('status',[channel.port2])
}
function watchWorker(){
  const worker=registration.installing
  if(!worker)return
  worker.addEventListener('statechange',()=>{
    if(worker.state==='installed')setTimeout(()=>{if($('connection'))$('err').textContent='';showConnection()},100)
    if(worker.state==='activated')probe()
    if(worker.state==='redundant'&&!readyOffline)unavailable()
  })
}
async function prepare(){
  if(!navigator.serviceWorker)return unavailable()
  try{
    registration=await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'})
    registration.addEventListener('updatefound',watchWorker)
    watchWorker()
    if(navigator.serviceWorker.controller)probe()
    else if(!registration.installing&&!registration.active)unavailable()
    navigator.serviceWorker.ready.then(()=>setTimeout(probe,300))
    showConnection()
  }catch{if(navigator.serviceWorker.controller)probe();else unavailable()}
}
async function checkVersion(){
  if(registration?.waiting&&registration.active){
    applying=true
    registration.waiting.postMessage('apply')
    return
  }
  if(!navigator.onLine){$('err').textContent='Для обновления нужен интернет.';return}
  $('err').textContent='Проверяем…'
  try{
    if(!registration)await prepare()
    if(!registration)throw Error()
    await registration.update()
    if(!readyOffline&&navigator.serviceWorker.controller)probe()
    if($('err'))$('err').textContent=registration.installing?'Загрузка обновления…':registration.waiting?'':readyOffline?'Установлена последняя версия.':'Проверяем доступность офлайн…'
    showConnection()
  }catch{if($('err'))$('err').textContent='Проверка не удалась. Попробуй позже.'}
}
$('upgrade').onclick=()=>$('options').click()
navigator.serviceWorker?.addEventListener('controllerchange',()=>{
  if(applying)location.reload()
  else probe()
})
window.addEventListener('online',()=>{if(!registration)prepare();else registration.update().catch(()=>{})})
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden&&registration&&navigator.onLine)registration.update().catch(()=>{})
})
prepare()

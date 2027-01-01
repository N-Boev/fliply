const $=id=>document.getElementById(id), modal=$('modal'), names=['Новые','Забываю','Знаю'], colors=['#cee6ff','#ffedaa','#c4f1d7'],dots=['#247bde','#e9a700','#19a469']
const icon=d=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>'
const more=icon('M4 12h.8m6.8 0h.8m6.8 0h.8').replace('1.8','3.2'),sound=icon('M3 9h4l5-4v14l-5-4H3z M16 9q3 3 0 6 M19 6q6 6 0 12')
$('options').innerHTML=more
$('train').insertAdjacentHTML('afterbegin',icon('M6 4Q6 2 8 3L21 11Q22 12 21 13L8 21Q6 22 6 20Z').replace('fill="none"','fill="currentColor"'))
const portraits=['mikey','donnie','splinter']
const deckArt=i=>'<img alt="" class="portrait" src="./'+portraits[i]+'.webp">'
let data=['serendipity|счастливая случайность|0','overwhelmed|ошеломлённый|1','cozy|уютный|2','figure out|разобраться|1','wander|бродить|0','genuine|искренний|1','curious|любопытный|2','eventually|в конце концов|1','breeze|лёгкий ветерок|0','effort|усилие|2','stubborn|упрямый|2','notice|замечать|2'].map(s=>{let [en,ru,k]=s.split('|');return {en,ru,k:+k,demo:true}})
const key='fliply-v1'+location.pathname.replace(/index.html$/,''),esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'),style=i=>'style="--bg:'+colors[i]+';--dot:'+dots[i]+'"'
let filter=-1,timer
function notify(s){$('toast').hidden=false;$('toast').textContent=s;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,2400)}
function warn(){$('warn').textContent='Браузер не сохраняет изменения. Скачай копию через меню.'}
try{
  const cached=localStorage.getItem(key)
  data=JSON.parse(cached)||data
  if(JSON.parse(localStorage.getItem(key+'-cloud'))?.uid&&data.some(w=>w.demo===true)){
    data=data.filter(w=>w.demo!==true)
    if(cached)localStorage.setItem(key,JSON.stringify(data))
  }
}catch{warn()}
function save(){try{for(const w of data)if(!w.id)w.id=crypto.randomUUID();localStorage.setItem(key,JSON.stringify(data));scheduleCloud()}catch{warn();return false}render();return true}
function visible(){return data.filter(w=>(filter<0||filter===w.k)&&(w.en+' '+w.ru).toLowerCase().includes($('q').value.trim().toLowerCase()))}
function choose(i){filter=filter===i?-1:i;$('q').value='';render()}
function listTerm(en){return en.replace(/\p{L}/u,letter=>letter.toLowerCase())}
function render(){
$('decks').innerHTML=names.map((n,i)=>'<button class="deck '+(filter===i?'active':'')+'" '+style(i)+' onclick="choose('+i+')"><span class="deck-label">'+n+'<b>'+data.filter(w=>w.k===i).length+'</b></span>'+deckArt(i)+icon('M6 18 18 6M6 6h12v12').replace('<svg','<svg class="arrow"')+'</button>').join('')
let a=visible(),positions=new Map(data.map((w,i)=>[w,i]))
$('all').innerHTML=(names[filter]||'Все слова')+' <span class="num">'+a.length+'</span>'+(filter>=0?' ×':'')
$('list').innerHTML=a.map(w=>{let i=positions.get(w);return '<div class="row"><button class="icon audio" aria-label="Послушать" onclick="speak('+i+')">'+sound+'</button><button class="word" aria-haspopup="dialog" title="Открыть карточку" onclick="showCard(data['+i+'])"><strong>'+esc(listTerm(w.en))+'</strong><span>'+esc(w.ru)+'</span></button><button class="tag" '+style(w.k)+' onclick="move('+i+')">'+names[w.k]+'</button><button class="icon more" aria-label="Изменить слово" onclick="edit('+i+')">'+more+'</button></div>'}).join('')||'<div class="empty">'+($('q').value?'Ничего не найдено':'Здесь пока нет слов')+'</div>'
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
 <label>Примеры <small>по одному на строку</small><textarea rows="3" id="examples" placeholder="I’m ready. — Я готов.&#10;Are you ready? — Ты готов?">${esc(w.examples||'')}</textarea></label>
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
   rememberDeletion(w)
   modal.close();discardLocal(w.photo)
 }
 form.onsubmit=async e=>{
   e.preventDefault()
   if(commit.disabled)return
   const en=$('en').value.trim(),ru=$('ru').value.trim(),k=$('status').selectedIndex,context=$('context').value.trim()
   if(!en||!ru)return $('err').textContent='Заполни оба поля'
   if(data.some(x=>x!==w&&same(x,{en,ru})))return $('err').textContent='Такая пара уже есть'
   const next={en,ru,k,id:w.id||crypto.randomUUID(),context}
   const examples=exampleLines($('examples').value)
   if(examples.length)next.examples=examples.join('\n')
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
$('options').onclick=()=>{pop('Мой словарь','<p id="connection" aria-live="polite"></p><button id="update" onclick="checkVersion()">Проверить обновления</button><button class="dark" onclick="bulk()">Вставить из заметок</button><button class="light" id="backup">Скачать копию</button><button class="light" onclick="document.getElementById(\'file\').click()">Загрузить копию</button><input hidden type="file" id="file" accept=".json"><p>В копию входят слова, контекст, примеры и фотографии. Храни этот файл в надёжном месте. Загрузка копии добавит недостающие пары, сохранив текущие отметки у совпадающих слов.</p>'+(data.some(w=>w.demo)?'<button id="clear" class="link red">Убрать примеры</button>':''))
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
function exampleLines(text){
 return typeof text==='string'?text.split(/\r?\n/).map(line=>line.trim().replace(/^[-–—•](?:\s+|$)/u,'')).filter(Boolean):[]
}
function exampleItem(line){
 // Only split before Russian text. Keep English hyphens and dialogue intact.
 const pair=line.match(/^(.+?)\s*[-–—]\s*([«“"‘'(…\d\s]*[А-Яа-яЁё].*)$/u)
 const translated=pair&&/[a-z]/i.test(pair[1])&&!/[А-Яа-яЁё]/.test(pair[1])
 const original=translated?pair[1].trim():line
 const english=/[a-z]/i.test(original)
 const main=english?'<strong lang="en">'+esc(original)+'</strong>':esc(original)
 const translation=translated?'<span class="meaning" lang="ru">'+esc(pair[2])+'</span>':''
 return '<li>'+main+translation+'</li>'
}
let cardObserver
function showCard(w,onRate){
const preview=!onRate
const example=w.context||w.example||''
pop(preview?'Карточка':'Тренировка','<div class="cardStage"><button id="card" aria-pressed="false"><span class="turner"><span class="side front">'+
  '<span class="foil" aria-hidden="true">Fliply</span><span class="band"><i>'+cardText(w.en)+'</i></span><span class="hint">Нажми, чтобы перевернуть</span></span>'+
  '<span class="side back" aria-hidden="true"><span class="art"></span><span class="answerText"><i>'+cardText(w.en)+'</i><i class="translation">'+cardText(w.ru)+'</i>'+(example?'<span class="example">'+cardText(example)+'</span>':'')+'</span></span></span></button></div><div id="actions"></div>')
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
const lines=exampleLines(w.examples)
let toggle
if(lines.length){
 const title=modal.querySelector('.bar h2')
 title.insertAdjacentHTML('afterend','<button id="examplesToggle" hidden aria-controls="sentences" aria-expanded="false">Примеры</button>')
 toggle=$('examplesToggle')
 card.insertAdjacentHTML('afterend','<section hidden id="sentences" tabindex="0" aria-label="Примеры"><h3>'+esc(w.en)+'</h3><ul>'+lines.map(exampleItem).join('')+'</ul></section>')
 const panel=$('sentences')
 toggle.onclick=()=>{
   const reading=panel.hidden
   panel.hidden=!reading
   card.style.visibility=reading?'hidden':''
   card.inert=reading
   toggle.setAttribute('aria-expanded',String(reading))
   toggle.textContent=reading?'← Назад':'Примеры'
   title.textContent=reading?'Примеры':preview?'Карточка':'Тренировка'
   if(reading){panel.scrollTop=0;panel.focus({preventScroll:true})}
 }
}
if(preview){
 actions.innerHTML='<button class="light" id="listenWord">Послушать</button><button class="dark" id="editWord">Изменить</button>'
 $('listenWord').onclick=()=>speak(data.indexOf(w))
 $('editWord').onclick=()=>edit(data.indexOf(w))
}
function turn(open){
 if(toggle)toggle.hidden=!open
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

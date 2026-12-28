const $=id=>document.getElementById(id), modal=$('modal'), names=['Новые','Забываю','Знаю'], colors=['#ffe2bc','#e4dcff','#cef0dc'],dots=['#ff842f','#9271ee','#39bd86']
const icon=d=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>'
const more=icon('M4 12h.8m6.8 0h.8m6.8 0h.8').replace('1.8','3.2'),sound=icon('M3 9h4l5-4v14l-5-4H3z M16 9q3 3 0 6 M19 6q6 6 0 12')
$('options').innerHTML=more
$('train').insertAdjacentHTML('afterbegin',icon('M6 4Q6 2 8 3L21 11Q22 12 21 13L8 21Q6 22 6 20Z').replace('fill="none"','fill="currentColor"'))
const shapes=['<polygon points="'+Array.from({length:28},(_,i)=>[70+Math.cos(i*Math.PI/14)*(i%2?48:68),70+Math.sin(i*Math.PI/14)*(i%2?48:68)].join(',')).join(' ')+'" stroke="#ff842f" stroke-width="4" stroke-linejoin="round"/>',Array.from({length:8},(_,i)=>'<circle cx="70" cy="31" r="28" transform="rotate('+45*i+' 70 70)"/>').join('')+'<circle cx="70" cy="70" r="40"/>','<rect x="13" y="13" width="114" height="114" rx="35"/>']
const faces=['<ellipse cx="54" cy="59" rx="5" ry="11"/><ellipse cx="84" cy="59" rx="5" ry="11"/><path d="M53 82q16 22 33 0"/>','<ellipse cx="52" cy="57" rx="5" ry="10"/><path d="M78 59q9-14 17 0M56 87q13-15 28 0"/>','<path fill="#202122" d="M19 48H121 M28 48q0 41 36 18l4-18M74 48q0 41 36 18l4-18"/><path d="M57 87q17 16 32-2"/>']
const face=i=>'<svg class="face" viewBox="0 0 140 140"><g transform="rotate('+(i===1?10:-10)+' 70 70)" fill="'+dots[i]+'">'+shapes[i]+'<g stroke="#202122" stroke-width="4" fill="none" stroke-linecap="round">'+faces[i].replaceAll('<ellipse','<ellipse fill="#202122"')+'</g></g></svg>'
let data=['serendipity|счастливая случайность|0','overwhelmed|ошеломлённый|1','cozy|уютный|2','figure out|разобраться|1','wander|бродить|0','genuine|искренний|1','curious|любопытный|2','eventually|в конце концов|1','breeze|лёгкий ветерок|0','effort|усилие|2','stubborn|упрямый|2','notice|замечать|2'].map(s=>{let [en,ru,k]=s.split('|');return {en,ru,k:+k,demo:true}})
const key='fliply-v1'+location.pathname.replace(/index.html$/,''),esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'),style=i=>'style="--bg:'+colors[i]+';--dot:'+dots[i]+'"'
let filter=-1,timer
function notify(s){$('toast').hidden=false;$('toast').textContent=s;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,2400)}
function warn(){$('warn').textContent='Браузер не сохраняет изменения. Скачай копию через меню.'}
try{data=JSON.parse(localStorage.getItem(key))||data}catch{warn()}
function save(){try{for(const w of data)if(!w.id)w.id=crypto.randomUUID();localStorage.setItem(key,JSON.stringify(data));scheduleCloud()}catch{warn()}render()}
function visible(){return data.filter(w=>(filter<0||filter===w.k)&&(w.en+' '+w.ru).toLowerCase().includes($('q').value.trim().toLowerCase()))}
function choose(i){filter=filter===i?-1:i;$('q').value='';render()}
function render(){
$('decks').innerHTML=names.map((n,i)=>'<button class="deck '+(filter===i?'active':'')+'" '+style(i)+' onclick="choose('+i+')">'+n+'<b>'+data.filter(w=>w.k===i).length+'</b>'+face(i)+icon('M6 18 18 6M6 6h12v12').replace('<svg','<svg class="arrow"')+'</button>').join('')
let a=visible()
$('all').innerHTML=(names[filter]||'Все слова')+' <span class="num">'+a.length+'</span>'+(filter>=0?' ×':'')
$('list').innerHTML=a.map(w=>{let i=data.indexOf(w);return '<div class="row"><button class="icon audio" aria-label="Послушать" onclick="speak('+i+')">'+sound+'</button><button class="word" onclick="edit('+i+')"><strong>'+esc(w.en)+'</strong><span>'+esc(w.ru)+'</span></button><button class="tag" '+style(w.k)+' onclick="move('+i+')">'+names[w.k]+'</button><button class="icon more" aria-label="Изменить слово" onclick="edit('+i+')">'+more+'</button></div>'}).join('')||'<div class="empty">'+($('q').value?'Ничего не найдено':'Здесь пока нет слов')+'</div>'
}
function speak(i){try{let u=new SpeechSynthesisUtterance(data[i].en);u.lang='en-US';u.onerror=e=>{if(!['interrupted','canceled'].includes(e.error))alert('Озвучка недоступна на этом устройстве')};speechSynthesis.cancel();speechSynthesis.speak(u)}catch{alert('Озвучка недоступна')}}
function pop(title,body){modal.innerHTML='<div class="bar"><h2>'+esc(title)+'</h2><button class="icon" aria-label="Закрыть" onclick="modal.close()">✕</button></div>'+body+'<p id="err" role="alert"></p>';if(!modal.open)modal.showModal()}
function tags(fn){return names.map((n,k)=>'<button class="tag" '+style(k)+' onclick="'+fn+'('+k+')">'+n+'</button>').join('')}
function move(i){pop(data[i].en,tags('mark'));window.mark=k=>{data[i].k=k;modal.close();save()}}
function edit(i=-1){
let w=data[i]||{en:'',ru:'',k:Math.max(filter,0)}
pop(i<0?'Добавить слово':'Изменить слово','<form id="form"><label>Английское слово или фраза<input id="en" lang="en" autocapitalize="none" required placeholder="to catch up" value="'+esc(w.en)+'"></label><label>Перевод<input required id="ru" placeholder="наверстать" value="'+esc(w.ru)+'"></label><label>Список<select id="status">'+names.map((n,k)=>'<option '+(w.k===k?'selected':'')+'>'+n+'</option>').join('')+'</select></label><button type="button" class="light" id="pickCard"></button><button class="dark">Сохранить</button></form>'+(i<0?'<button class="link" onclick="bulk()">Вставить из заметок</button>':'<button class="link red" id="remove">Удалить слово</button>'))
const selectedTemplate=setupSelection(w,i>=0);if(i>=0)$('remove').onclick=()=>{if(confirm('Удалить «'+w.en+'»?')){data.splice(i,1);modal.close();save()}}
$('form').onsubmit=e=>{e.preventDefault();let en=$('en').value.trim(),ru=$('ru').value.trim(),k=$('status').selectedIndex
if(!en||!ru)return $('err').textContent='Заполни оба поля'
if(data.some(x=>x!==w&&same(x,{en,ru})))return $('err').textContent='Такая пара уже есть'
const template=selectedTemplate();if(i<0){data.unshift({en,ru,k,template});filter=-1;$('q').value=''}else data[i]={en,ru,k,id:w.id,template}
modal.close();save();notify('Сохранено')}}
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
distribute(a);data=a.concat(data);filter=-1;$('q').value='';save();modal.close();notify('Добавлено '+a.length+' · Повторов '+skip)}}
$('options').onclick=()=>{pop('Мой словарь','<p id="connection" aria-live="polite"></p><button id="update" onclick="checkVersion()">Проверить обновления</button><button class="dark" onclick="bulk()">Вставить из заметок</button><button class="light" id="backup">Скачать копию</button><button class="light" onclick="document.getElementById(\'file\').click()">Загрузить копию</button><input hidden type="file" id="file" accept=".json"><p>Копия словаря хранится на устройстве. Загрузка копии добавит недостающие пары, сохранив текущие отметки у совпадающих слов.</p>'+(data.some(w=>w.demo)?'<button id="clear" class="link red">Убрать примеры</button>':''))
showConnection();cloudMenu();$('backup').onclick=()=>{let a=document.createElement('a');a.download='Fliply.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
$('file').onchange=async e=>{try{let a=JSON.parse(await e.target.files[0].text());if(!Array.isArray(a)||!a.every(w=>typeof w.en==='string'&&typeof w.ru==='string'&&[0,1,2].includes(w.k)))throw Error();let n=data.length;for(let w of a)if(!data.some(x=>same(x,w)))data.push({en:w.en,ru:w.ru,k:w.k,demo:w.demo===true,template:typeof w.template==="string"?w.template:"raph"});modal.close();choose(-1);save();notify('Добавлено '+(data.length-n))}catch{$('err').textContent='Не удалось открыть копию'}}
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
const examples=new Map([['courage','It takes courage to try again.'],['dream','My dream is to travel the world.'],['apple','I packed an apple for lunch.'],['stand up for','Stand up for your friends.'],['determination','She never lost her determination.']])
const example=w.example&&typeof w.example==='string'?w.example:examples.get(w.en.trim().toLowerCase())
pop('Тренировка','<button id="card" aria-pressed="false"><span class="turner"><span class="side front">'+
  '<svg class=mask viewBox="0 0 500 180"><path fill="#aa2022" stroke="#151310" stroke-width="8" d="M-20 0L175 37 250 64 335 30 530 2 490 108 293 131 250 110 190 135 0 98Z"/><path fill="#ed3730" d="M0 10L160 40 242 80 94 43 0 37M500 12L310 44 260 78 430 35Z"/><path fill="ivory" stroke="#100f12" stroke-width="12" d="M105 54Q165 62 221 103Q129 120 105 54M395 54Q335 62 279 103Q371 120 395 54"/></svg><span class="band"><i>'+esc(w.en)+'</i></span><span class="hint">Нажми, чтобы проверить себя</span></span>'+
  '<span class="side back" aria-hidden="true"><span class="art"></span><span class="answerText"><i>'+esc(w.en)+'</i><i class="translation">'+esc(w.ru)+'</i>'+(example?'<span class="example">'+esc(example)+'</span>':'')+'</span></span></span></button><div id="actions"></div>')
const card=$('card');decorate(card,w)
function fit(){
 if(!card.isConnected)return
 const size=card.clientWidth
 const box=card.querySelector('.answerText')
 const band=card.querySelector('.band')
 for(const [el,start] of [[band.firstChild,18],[box.firstChild,15],[box.querySelector('.translation'),10]]){
   const limit=size*(el.classList.contains('translation')?.22:.18)
   let px=size*start/100
   el.style.fontSize=px+'px'
   while(px>14 && (el.offsetHeight>limit||el.scrollWidth>el.clientWidth+1)){
     px-=.75
     el.style.fontSize=px+'px'
   }
 }
}
fit();document.fonts.ready.then(fit)
card.onclick=()=>{
 const open=card.classList.toggle('reveal')
 card.setAttribute('aria-pressed',String(open))
 card.querySelector('.front').setAttribute('aria-hidden',String(open))
 card.querySelector('.back').setAttribute('aria-hidden',String(!open))
 $('actions').innerHTML=open?tags('rate'):''
}
window.rate=k=>{w.k=k;counts[k]++;save();i++;step()}}
step()}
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

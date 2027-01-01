const configured=/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(fliplyCloud.url)&&fliplyCloud.publishableKey.startsWith('sb_publishable_')
const cloudKey=key+'-cloud',client=configured&&window.supabase?.createClient(fliplyCloud.url,fliplyCloud.publishableKey)
let busy=false,retry=false,scheduled,statusText='Слова на этом устройстве',account,baseline=[]
const deleted=new Set()
function rememberDeletion(w){
  if(!account||!w.id||w.demo)return
  deleted.add(w.id)
  try{localStorage.setItem(cloudKey,JSON.stringify({uid:account,baseline,deleted:[...deleted]}))}
  catch{warn()}
  statusCloud('Ожидает синхронизации')
  scheduleCloud(0)
}
function statusCloud(text){
  statusText=text
  if($('cloudState'))$('cloudState').textContent=text
}
function snapshot(){return data.filter(w=>!w.demo).map(({id,en,ru,k,context,examples,photo,template})=>({id,en,ru,k,context,examples,photo,template:template==='raph'?undefined:template}))}
function scheduleCloud(delay=700){
  if(!client)return
  clearTimeout(scheduled)
  scheduled=setTimeout(()=>syncBook().catch(()=>statusCloud('Ошибка синхронизации. Проверь подключение.')),delay)
}
async function syncBook(){
  if(!client||document.hidden)return
  if(busy){retry=true;return}
  if(!navigator.onLine)return statusCloud('Без сети · Синхронизация после подключения')
  if(modal.open&&!$('cloudState'))return scheduleCloud(3000)
  busy=true
  try{
    const {data:{session},error}=await client.auth.getSession()
    if(error)throw error
    if(!session){clearUsage();statusCloud('Войди для синхронизации');return}
    const uid=session.user.id
    if(uid!==account){clearUsage();statusCloud('Подтверди подключение словаря');return}
    const current=JSON.stringify(data)
    if(localStorage.getItem(key)!==current){statusCloud('Проверь сохранение или перезапусти приложение');return}
    const left=snapshot()
    const table=()=>client.from('fliply_books')
    const result=await table().select('revision,words').eq('owner',uid).maybeSingle()
    if(result.error)throw result.error
    const remote=result.data,rows=remote?.words||[]
    if(!rows.every(w=>typeof w.id==='string'&&typeof w.en==='string'&&typeof w.ru==='string'&&[0,1,2].includes(w.k)))throw Error()
    if(account!==uid||JSON.stringify(data)!==current)return scheduleCloud()
    const merged=mergeBook(baseline,left,rows,deleted)

    const canonical=words=>JSON.stringify(words.map(w=>[w.id,w.en,w.ru,w.k,w.context||"",w.examples||"",w.photo,w.template||"raph"]).sort((a,b)=>a[0].localeCompare(b[0])))
    const changed=canonical(merged)!==canonical(rows)
    if(changed){
      try{await syncPictures(uid,merged,rows,'upload')}
      catch{return statusCloud('Сохранено на устройстве. Фото не отправлено. Проверь сеть и место в облаке.')}
      if(current!==JSON.stringify(data)||localStorage.getItem(key)!==current)return scheduleCloud()
      const write=remote?await table().update({revision:remote.revision+1,words:merged}).eq('owner',uid).eq('revision',remote.revision).select('revision'):await table().insert({owner:uid,words:merged}).select('revision')
      if(write.error?.code==='23505'||(!write.error&&!write.data.length))return scheduleCloud()
      if(write.error)throw write.error
    }
    if(account!==uid||current!==JSON.stringify(data)||localStorage.getItem(key)!==current||modal.open&&!$('cloudState'))return scheduleCloud()
    const next=merged
    localStorage.setItem(key,JSON.stringify(next))
    data=next
    // Keep the sync snapshot separate from the mutable training cards.
    baseline=merged.map(word=>({...word}))
    localStorage.setItem(cloudKey,JSON.stringify({uid,baseline}))
    deleted.clear()
    render()
    const previousPhotos=changed?new Set(rows.map(w=>w.photo)):null
    refreshUsage(uid,changed&&merged.some(w=>w.photo&&!previousPhotos.has(w.photo)))
    const picturesOK=await syncPictures(uid,merged,rows,'download').catch(()=>false)
    if(deleted.size||account!==uid)return scheduleCloud()
    if(!picturesOK)return statusCloud('Слова сохранены. Синхронизация фото не завершена.')
    statusCloud('Синхронизировано · '+new Date().toLocaleTimeString('ru',{hour:'2-digit',minute:'2-digit'}))
  }finally{busy=false;if(retry){retry=false;scheduleCloud(0)}}
}
function connectCloud(){
  pop('Синхронизация','<p>Войди в личный аккаунт Fliply. При первом подключении слова, контекст и фото с устройства и из облака объединятся. Учебные примеры исчезнут из списка.</p><form id="login"><label>Электронная почта<input type="email" required autocomplete="username" id="email"></label><label>Пароль Fliply<input id="pass" type="password" required autocomplete="current-password"></label><button class="dark">Войти и объединить слова</button></form>')
  $('login').onsubmit=async e=>{
    e.preventDefault()
    const form=e.target
    form.querySelector('button').disabled=true
    try{
      const answer=await client.auth.signInWithPassword({email:$('email').value.trim(),password:$('pass').value})
      if(answer.error)throw answer.error
      const uid=answer.data.user.id
      if(account&&account!==uid){
        await client.auth.signOut({scope:'local'})
        if(form.isConnected)$('err').textContent='Этот словарь уже связан с другим аккаунтом.'
        return
      }
      if(!form.isConnected)return
      localStorage.setItem(cloudKey,JSON.stringify({uid,baseline,deleted:[...deleted]}))
      account=uid
      modal.close()
      statusCloud('Синхронизация…')
      scheduleCloud(0)
    }catch{if(form.isConnected)$('err').textContent='Не удалось войти. Проверь сеть, почту и пароль Fliply.'}
    finally{form.querySelector('button').disabled=false}
  }
}
function cloudMenu(){
  if(!client)return
  $('connection').insertAdjacentHTML('afterend','<p id="cloudState" role="status"></p><button class="light" id="connectCloud">Подключить облако</button>')
  statusCloud(statusText)
  $('connectCloud').onclick=connectCloud
  client.auth.getSession().then(({data:{session}})=>{
    if(!session||session.user.id!==account||!$('connectCloud'))return
    $('cloudState').insertAdjacentHTML('afterend','<section id="photoUsage" aria-live="polite">Проверяю место в облаке…</section>')
    refreshUsage(account,true)
    $('connectCloud').textContent='Синхронизировать сейчас'
    $('connectCloud').onclick=()=>scheduleCloud(0)
    $('connectCloud').insertAdjacentHTML('afterend','<button class="link" id="disconnect">Отключить синхронизацию</button>')
    $('connectCloud').insertAdjacentHTML('afterend','<button class="light" id="historyButton">История словаря</button>')
    $('historyButton').onclick=openHistory
    $('disconnect').onclick=async()=>{
      if(!confirm('Слова останутся на устройстве. Остановить синхронизацию?'))return
      const result=await client.auth.signOut({scope:'local'})
      if(result.error)return statusCloud('Не удалось выйти. Проверь сеть.')
      clearUsage()
      statusCloud('Синхронизация отключена')
      modal.close()
    }
  })
}
if(client){
  try{
    const saved=JSON.parse(localStorage.getItem(cloudKey)||'{}')
    account=saved.uid;baseline=saved.baseline||[]
    for(const id of saved.deleted||[])deleted.add(id)
    if(!localStorage.getItem(key)){baseline=[];localStorage.setItem(key,JSON.stringify(data))}
    addEventListener('online',()=>scheduleCloud(0))
    document.addEventListener('visibilitychange',()=>scheduleCloud(0))
    setInterval(()=>scheduleCloud(0),60000)
    scheduleCloud(0)
  }catch{warn()}
}

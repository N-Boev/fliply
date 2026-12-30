// Merge by pair so a later translation is never silently removed.
function recoveryPlan(current, archived, overwrite=false){
  const pair=w=>JSON.stringify([w.en.toLowerCase(),w.ru.toLowerCase()])
  const next=current.slice(),positions=new Map(),ids=new Set(),changed=[]
  for(const [i,w] of current.entries()){
    if(!w.demo)positions.set(pair(w),i)
    ids.add(w.id)
  }
  for(const w of archived){
    if(typeof w.en!=='string'||typeof w.ru!=='string'||![0,1,2].includes(w.k)||typeof w.id!=='string')throw Error('Invalid snapshot')
    const i=positions.get(pair(w))
    if(i!==undefined&&!overwrite)continue
    const id=i!==undefined?next[i].id:ids.has(w.id)?crypto.randomUUID():w.id
    const entry={...w,id}
    if(i===undefined){
      positions.set(pair(w),next.length)
      next.push(entry)
    }else next[i]=entry
    ids.add(id)
    changed.push(entry)
  }
  return {next:next.filter(w=>!w.demo||!positions.has(pair(w))),changed}
}
if(typeof module!=='undefined')module.exports=recoveryPlan

async function openHistory(){
  const uid=account
  pop('История словаря','<p id="historyState" role="status">Загружаю версии…</p><div id="versions"></div><button class="link" id="backMenu">Вернуться в меню</button>')
  const host=$('versions'),state=$('historyState')
  const active=()=>host.isConnected&&modal.open&&uid===account
  $('backMenu').onclick=()=>$('options').click()
  try{
    const result=await client.from('fliply_history').select('id,saved_at,word_count').eq('owner',uid).order('id',{ascending:false})
    if(!active())return
    if(result.error)throw result.error
    const versions=result.data
    if(!versions.length){state.textContent='Копия появится после первой синхронизации личных слов.';return}
    state.textContent='В облаке сохраняются 20 последних изменений и последняя версия за каждый из 30 дней с изменениями. Примеры не входят в копии. Фото остаются в облаке после удаления слов.'
    host.innerHTML='<label>Дата и время на устройстве<select id="version"></select></label><div id="plan" aria-live="polite"></div>'
    const menu=$('version'),plan=$('plan')
    for(const v of versions)menu.add(new Option(new Date(v.saved_at).toLocaleString('ru-RU')+' · '+v.word_count+' сл. · №'+v.id,v.id))
    let request=0
    menu.onchange=async()=>{
      const token=++request
      const valid=()=>active()&&token===request
      plan.textContent='Проверяю состав копии…'
      try{
        const {data:version,error}=await client.from('fliply_history').select('words').eq('owner',uid).eq('id',menu.value).single()
        if(!valid())return
        if(error)throw error
        const rows=version.words,original=data
        const missing=recoveryPlan(original,rows).changed
        plan.innerHTML='<p id="summary"></p><details><summary>Посмотреть слова</summary><div id="archiveWords"></div></details><button id="recover" class="dark">Добавить недостающие</button><button class="light" id="revert">Вернуть также отметки и фото</button><button class="light" id="exportVersion">Скачать эту версию</button>'
        $('summary').textContent='Личных слов в копии — '+rows.length+'. Не хватает на устройстве — '+missing.length+'. Новые слова останутся в словаре.'
        $('archiveWords').textContent=rows.map(w=>w.en+' — '+w.ru+' · '+names[w.k]).join('\n')
        const add=$('recover'),revert=$('revert'),download=$('exportVersion')
        add.disabled=!missing.length
        revert.disabled=!rows.length
        async function run(mode){
          const overwrite=mode==='revert'
          if(mode!=='export'&&!confirm(overwrite?'Вернуть отметки, контекст и фотографии совпадающих пар из этой версии и добавить недостающие слова? Остальные пары сохранятся.':'Добавить недостающие пары ('+missing.length+')? Текущие отметки сохранятся.'))return
          menu.disabled=add.disabled=revert.disabled=download.disabled=true
          $('err').textContent=''
          try{
            const {changed,next}=recoveryPlan(original,rows,overwrite)
            const wanted=mode==='export'?rows:changed
            if(!await syncPictures(uid,wanted,[],'download'))throw Error()
            if(!valid())return
            if(mode==='export')return await downloadBook(download,rows,'Fliply-'+menu.value+'.json')
            if(original!==data||busy||localStorage.getItem(key)!==JSON.stringify(data))return showError('Словарь изменился. Открой историю заново.')
            data=next
            if(!save()){data=original;throw Error()}
            modal.close();choose(-1);notify('Версия объединена со словарём')
          }catch{if(valid())showError('Не удалось собрать копию. Проверь сеть и свободное место.')}
          finally{menu.disabled=download.disabled=false;add.disabled=!missing.length;revert.disabled=!rows.length}
        }
        add.onclick=()=>run('add')
        revert.onclick=()=>run('revert')
        download.onclick=()=>run('export')
      }catch{if(valid())plan.textContent='Версия недоступна. Открой историю заново.'}
    }
    await menu.onchange()
  }catch{if(active())state.textContent='Нет доступа к истории. Проверь интернет и вход в облако.'}
}

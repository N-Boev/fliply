// A personal guide for the free tier. Supabase bills storage across the organization.
const photoBudget=1_000_000_000
function photoStats({bytes,files}){
  if(![bytes,files].every(v=>Number.isSafeInteger(v)&&v>=0))throw Error('Missing storage metadata')
  const ratio=bytes/photoBudget
  const fmt=n=>n.toLocaleString('ru-RU',{maximumFractionDigits:2})
  const small=n=>n>0&&n<0.01?'менее 0,01':fmt(n)
  const percent=ratio<1&&ratio>0.9999?'99,99+':small(ratio*100)
  return {files,percent:percent+'%',width:Math.min(100,ratio*100),warn:ratio>=.8,
    used:small(bytes/1e6)+' МБ',free:small(Math.max(0,photoBudget-bytes)/1e6)+' МБ'}
}
if(typeof module!=='undefined')module.exports=photoStats
let usageRequest=0,lastUsage=0
function clearUsage(){
  usageRequest++
  lastUsage=0
  $('usageAlert').hidden=true
  $('photoUsage')?.remove()
}
async function refreshUsage(uid,force=false){
  if(!force&&Date.now()-lastUsage<300000)return
  const request=++usageRequest
  const current=()=>request===usageRequest&&account===uid
  try{
    if(!navigator.onLine)throw Error('offline')
    const result=await client.rpc('fliply_photo_usage')
    if(!current())return
    if(result.error)throw result.error
    const s=photoStats(result.data)
    lastUsage=Date.now()
    const alert=$('usageAlert')
    alert.hidden=!s.warn
    alert.textContent='Фото в облаке занимают '+s.percent+' от 1 ГБ. Проверь место в меню «•••».'
    const box=$('photoUsage')
    if(!box)return
    box.classList.toggle('nearLimit',s.warn)
    box.innerHTML='<div class="usageTitle"><strong>Фото в облаке</strong><b>'+s.percent+'</b></div>'+
      '<div class="usageTrack"><div style="width:'+s.width+'%;min-width:'+(s.width?2:0)+'px"></div></div>'+
      '<div>'+s.used+' из 1 ГБ · '+s.files+' фото</div><div>Свободно около '+s.free+'</div>'+
      (s.warn?'<strong>Пора проверить место в Supabase</strong>':'')+
      '<details><summary>Что учитывается</summary>Фото Fliply, включая сохранённые для восстановления. 1 ГБ — ориентир бесплатного тарифа. Другие проекты и база слов сюда не входят.</details>'
  }catch{
    if(current()&&$('photoUsage'))$('photoUsage').textContent=navigator.onLine?'Не удалось проверить место в облаке. Открой меню ещё раз.':'Без сети. Размер фото в облаке будет доступен после подключения.'
  }
}

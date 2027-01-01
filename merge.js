// Merge a local snapshot with a remote snapshot using their last common revision.
function mergeBook(base,local,remote,deleted){
  const index=rows=>new Map(rows.map(w=>[w.id,w]))
  const b=index(base),l=index(local),r=index(remote),out=[],seen=new Set()
  const equal=(x,y)=>x===y||!!(x&&y&&x.en===y.en&&x.ru===y.ru&&x.k===y.k&&(x.context||'')===(y.context||'')&&(x.examples||'')===(y.examples||'')&&x.photo===y.photo&&(x.template||'raph')===(y.template||'raph'))
  function add(w){
    if(!w)return
    const pair=JSON.stringify([w.en.toLowerCase(),w.ru.toLowerCase()])
    if(!seen.has(pair)){seen.add(pair);out.push(w)}
  }
  for(const id of new Set([...l.keys(),...r.keys()])){
    const before=b.get(id),here=l.get(id),there=r.get(id)
    // A deletion wins over stale edits, even during the first upload.
    if((before&&(!here||!there))||(!here&&deleted?.has(id)))continue
    if(equal(before,here))add(there)
    else if(equal(before,there)||equal(here,there))add(here)
    else if(!here||!there)add(here||there)
    else {
      // Preserve simultaneous translation changes as two cards.
      const merged={...here}
      if(before){
        for(const field of ['k','en','ru','context','examples']){
          if(here[field]===before[field]&&there[field]!==before[field]){if(there[field]===undefined)delete merged[field];else merged[field]=there[field]}
        }
        const image=w=>w.photo||w.template||'raph'
        if(image(here)===image(before)&&image(there)!==image(before)){
          delete merged.photo;delete merged.template
          if(there.photo)merged.photo=there.photo
          else if(there.template)merged.template=there.template
        }
      }
      add(merged)
      if(['en','ru'].some(f=>here[f]!==there[f]&&(!before||here[f]!==before[f]&&there[f]!==before[f])))add({...there,id:crypto.randomUUID()})
    }
  }
  return out
}
if(typeof module!=='undefined')module.exports=mergeBook

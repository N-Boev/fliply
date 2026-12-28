// Merge a local snapshot with a remote snapshot using their last common revision.
function mergeBook(base,local,remote){
  const index=rows=>new Map(rows.map(w=>[w.id,w]))
  const b=index(base),l=index(local),r=index(remote),out=[],seen=new Set()
  const equal=(x,y)=>x===y||!!(x&&y&&x.en===y.en&&x.ru===y.ru&&x.k===y.k&&(x.template||'raph')===(y.template||'raph'))
  function add(w){
    if(!w)return
    const pair=JSON.stringify([w.en.toLowerCase(),w.ru.toLowerCase()])
    if(!seen.has(pair)){seen.add(pair);out.push(w)}
  }
  for(const id of new Set([...l.keys(),...r.keys()])){
    const before=b.get(id),here=l.get(id),there=r.get(id)
    if(equal(before,here))add(there)
    else if(equal(before,there)||equal(here,there))add(here)
    else if(!here||!there)add(here||there)
    else {
      // Preserve simultaneous translation changes as two cards.
      add(before?{...here,k:here.k===before.k?there.k:here.k,template:(here.template||"raph")===(before.template||"raph")?there.template:here.template}:here)
      if(here.en!==there.en||here.ru!==there.ru)add({...there,id:crypto.randomUUID()})
    }
  }
  return out
}
if(typeof module!=='undefined')module.exports=mergeBook

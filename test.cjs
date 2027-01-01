const merge=require('./docs/merge.js'),test=require('node:test'),assert=require('node:assert/strict')
const a={id:'a',en:'sky',ru:'небо',k:1},b={id:'b',en:'flower',ru:'цветок',k:2},a2={...a,k:2}
test('Empty phone pulls existing cards',()=>assert.deepEqual(merge([],[],[a,b]),[a,b]))
test('First offline import merges without duplicates',()=>assert.equal(merge([],[a,b],[{...b,id:'c'}]).length,2))
test('Different offline changes',()=>assert.deepEqual(merge([a],[a2],[a,b]),[a2,b]))
test('Remote deletion',()=>assert.deepEqual(merge([a],[a],[]),[]))
test('Local deletion',()=>assert.deepEqual(merge([a],[],[a]),[]))
test('Deletion wins over concurrent edits on either device',()=>{
  assert.deepEqual(merge([a],[],[a2]),[])
  assert.deepEqual(merge([a],[a2],[]),[])
})
test('Delete during first upload does not resurrect the card',()=>{
  assert.deepEqual(merge([],[],[a,b],new Set(['a'])),[b])
})
test('Two different translations preserved',()=>assert.equal(merge([a],[{...a,ru:'небосвод'}],[{...a,ru:'небеса'}]).length,2))
test('Remote card selection survives unchanged local book',()=>assert.equal(merge([a],[a],[{...a,template:'custom'}])[0].template,'custom'))
test('Independent status and template changes merge',()=>assert.deepEqual(merge([a],[a2],[{...a,template:'custom'}]),[{...a2,template:'custom'}]))
test('Training after sync persists through two more syncs and a restart',async()=>{
  const vm=require('node:vm')
  const src=['usage','cloud'].map(name=>require('node:fs').readFileSync(__dirname+'/docs/'+name+'.js','utf8')).join('\n')
  let remote={revision:1,words:[0,1,2,2].map((k,i)=>({id:String(i),en:'word'+i,ru:'слово'+i,k,template:'raph'}))}
  const db=new Map([['book-cloud','{"uid":"me"}'],['book',JSON.stringify([...remote.words,{en:'demo',ru:'пример',k:1,demo:true}])]])
  const localStorage={getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v)}
  const client={auth:{getSession:async()=>({data:{session:{user:{id:'me'}}}})},from:()=>({
    select(){return this},eq(){return this},maybeSingle:async()=>({data:structuredClone(remote)}),
    update(value){remote=structuredClone(value);return {eq(){return this},select:async()=>({data:[{}]})}}
  })}
  const noop=()=>{}
  function start(){
    const ctx={localStorage,mergeBook:merge,key:'book',data:JSON.parse(db.get('book')),modal:{open:false},
      document:{addEventListener:noop},navigator:{onLine:true},window:{supabase:{createClient:()=>client}},
      fliplyCloud:{url:'https://test.supabase.co',publishableKey:'sb_publishable_test'},
      syncPictures:async()=>true,addEventListener:noop,setInterval:noop,clearTimeout:noop,setTimeout:noop,
      render:noop,$:noop,warn:()=>assert.fail('initialization')}
    vm.runInNewContext(src,ctx)
    return ctx
  }
  let app=start()
  await app.syncBook()
  assert.equal(app.data.length,4)
  for(const w of app.data)w.k=2
  db.set('book',JSON.stringify(app.data))
  await app.syncBook()
  await app.syncBook()
  assert.equal(remote.words.filter(w=>w.k===2).length,4)
  app=start()
  await app.syncBook()
  assert.equal(app.data.filter(w=>w.k===2).length,4)
  app.data[0].k=1
  db.set('book',JSON.stringify(app.data))
  await app.syncBook()
  assert.equal(remote.words[0].k,1)
})
test('A rating does not overwrite a new association on another device',()=>{
 const change={...a,photo:'p',context:'in the park'}
 assert.deepEqual(merge([a],[a2],[change]),[{...change,k:2}])
 assert.deepEqual(merge([change],[{...change,k:2}],[a]),[a2])
})
test('Concurrent context and picture edits survive independently',()=>{
 assert.deepEqual(merge([a],[{...a,context:'morning'}],[{...a,photo:'p'}]),[{...a,context:'morning',photo:'p'}])
})
const recover=require('./docs/history.js')
test('History adds missing pairs without reverting progress',()=>{
  const current=[a2],old=[a,b],plan=recover(current,old)
  assert.deepEqual(plan.next,[a2,b]);assert.deepEqual(plan.changed,[b]);assert.deepEqual(current,[a2])
})
test('History rolls back context, status and image without deleting newer words',()=>{
  const w={...a,photo:'old',context:'example'}
  assert.deepEqual(recover([a2,b],[w],true).next,[w,b])
})
test('A restored translation never replaces a different one with the same id',()=>{
  const result=recover([a],[{...a,ru:'небосвод'}]).next
  assert.equal(result.length,2);assert.notEqual(result[0].id,result[1].id)
  assert.equal(merge([a],result,[a]).length,2)
})
test('Demo does not block retrieval and personal id survives a rollback',()=>{
  assert.deepEqual(recover([{...a,demo:true}],[a]).next.map(x=>x.demo),[undefined])
  assert.deepEqual(recover([a2],[{...a,id:'new'}],true).next,[a])
})
test('Invalid snapshot is rejected',()=>assert.throws(()=>recover([a],[{...a,k:3}])))
const stats=require('./docs/usage.js')
test('Photo meter uses decimal MB and includes archived uploads',()=>{
 const s=stats({bytes:924358,files:7})
 assert.equal(s.used,'0,92 МБ');assert.equal(s.percent,'0,09%');assert.equal(s.free,'999,08 МБ')
})
test('Photo warning starts at 80% with the bar capped at 100%',()=>{
 const meter=bytes=>stats({bytes,files:0})
 assert.equal(meter(0).width,0);assert.equal(meter(799999999).warn,false)
 assert.equal(meter(800000000).warn,true)
 assert.equal(meter(1100000000).width,100);assert.equal(meter(1100000000).free,'0 МБ')
 assert.throws(()=>meter(null))
})
test('Examples sync independently of ratings and can be cleared',()=>{
  const edited={...a,examples:'The sky is clear.\nLook at the sky.'}
  assert.deepEqual(merge([a],[a2],[edited]),[{...edited,k:2}])
  assert.deepEqual(merge([edited],[a],[edited]),[a])
  assert.deepEqual(merge([edited],[{...edited,k:2}],[a]),[a2])
})

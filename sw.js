// Change the release for each new build. Never touch the dictionary in localStorage.
const release='1.10.0', cacheName='fliply-shell-'+self.registration.scope+'-'+release
const base=new URL(self.registration.scope).pathname
const files=['/','/supabase.js','/app.js','/training.css','/mikey.webp','/donnie.webp','/splinter.webp','/photos.js','/photos.css','/Oswald_700Bold.ttf','/config.js','/merge.js','/history.js','/usage.js','/cloud.js','/manifest.webmanifest','/nunchucks-180.png','/nunchucks-192.png','/nunchucks-512.png'].map(file=>base+file.slice(1))
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const results=await Promise.all(files.map(async path=>{
    const response=await fetch(path,{cache:'no-store',credentials:'same-origin'})
    if(!response.ok||response.redirected)throw Error('Asset unavailable')
    if(path===base&&!(await response.clone().text()).includes('id="decks"'))throw Error('Sign in required')
    if(path===base+'app.js'&&!(await response.clone().text()).includes('fliply-v1'))throw Error('Invalid script')
    if(path.endsWith('.png')&&!response.headers.get('content-type')?.startsWith('image/png'))throw Error('Invalid icon')
    if(path.endsWith('manifest'))await response.clone().json()
    return [path,response]
  }))
  const cache=await caches.open(cacheName)
  await Promise.all(results.map(([path,response])=>cache.put(path,response)))
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const name of await caches.keys())if(name.startsWith('fliply-shell-'+self.registration.scope+'-')&&name!==cacheName)await caches.delete(name)
  await self.clients.claim()
})()))
self.addEventListener('message',event=>{
  if(event.data==='apply')event.waitUntil(self.skipWaiting())
  if(event.data==='status')event.waitUntil((async()=>{
    const cache=await caches.open(cacheName)
    const ready=(await Promise.all(files.map(path=>cache.match(path)))).every(Boolean)
    event.ports[0].postMessage({ready,release})
  })())
})
self.addEventListener('fetch',event=>{
  const req=event.request,u=new URL(req.url)
  if(req.method!=='GET'||u.origin!==self.location.origin||!files.includes(u.pathname))return
  if(u.pathname===base&&(req.mode!=='navigate'||u.search))return
  event.respondWith((async()=>{
    const cache=await caches.open(cacheName)
    return await cache.match(u.pathname)||fetch(req)
  })())
})

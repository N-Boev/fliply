// Bundle the official client locally so offline startup never depends on a CDN.
const fs=require('node:fs'),path=require('node:path')
const url=process.env.SUPABASE_URL,publishableKey=process.env.SUPABASE_PUBLISHABLE_KEY
if(!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url)||!/^sb_publishable_[\w-]+$/.test(publishableKey))throw Error('Missing public Supabase configuration')
fs.cpSync('docs','dist',{recursive:true})
require('esbuild').buildSync({stdin:{contents:"import {createClient} from '@supabase/supabase-js';window.supabase={createClient}",resolveDir:process.cwd()},outfile:'dist/supabase.js',bundle:true,platform:'browser',minify:true})
fs.writeFileSync('dist/config.js','const fliplyCloud='+JSON.stringify({url,publishableKey}))
const change=(f,a,b)=>fs.writeFileSync(f,fs.readFileSync(f,'utf8').replace(a,b))
change('dist/index.html','<script src="config.js">','<script src="supabase.js"></script><script src="config.js">')
change('dist/sw.js',"'/app.js',","'/supabase.js','/app.js',")
change('dist/sw.js',"release='1.10.1'","release='1.10.1-"+Date.now()+"'")

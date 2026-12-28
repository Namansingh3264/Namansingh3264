import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
const allowed=/^\/profile\/(preview\.html|avatar\.jpg|cards\/[\w-]+\.svg|previews\/[\w-]+\.png)$/
http.createServer((req,res)=>{
 let route=new URL(req.url,'http://localhost').pathname
 if(route==='/')route='/profile/preview.html'
 if(!allowed.test(route)||!fs.existsSync('.'+route)){res.writeHead(404).end();return}
 const mime={'.html':'text/html; charset=utf-8','.jpg':'image/jpeg','.svg':'image/svg+xml','.png':'image/png'}
 res.setHeader('Content-Type',mime[path.extname(route)])
 fs.createReadStream('.'+route).pipe(res)
}).listen(4173,'127.0.0.1',()=>console.log('http://127.0.0.1:4173/'))

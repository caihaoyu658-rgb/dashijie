import http from 'node:http'
import {readFile} from 'node:fs/promises'
import './build.mjs'
const body=await readFile('index.html')
http.createServer((req,res)=>{
  if(req.url==='/favicon.ico'){res.writeHead(204);res.end();return}
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache'})
  res.end(body)
}).listen(Number(process.env.PORT||3000),'0.0.0.0')

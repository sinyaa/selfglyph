import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
export function demo(port=4173){
  return createServer(async(req,res)=>{
    const path=req.url.split('?')[0]
    const file=path==='/'?'examples/index.html':path.slice(1)
    if(!/^(?:examples|packages|node_modules\/three\/build)\/[a-zA-Z0-9_./-]+\.(?:html|m?js|json|css)$/.test(file)||file.includes('..'))return res.writeHead(404).end()
    try{
      const body=await readFile(new URL('../'+file,import.meta.url))
      res.setHeader('Content-Type',({'css':'text/css','html':'text/html','json':'application/json'}[file.split('.').at(-1)]||'application/javascript')+'; charset=utf-8')
      res.end(body)
    }catch{res.writeHead(404).end()}
  }).listen(port,'127.0.0.1')
}
if(fileURLToPath(import.meta.url)===process.argv[1]){
  demo()
  console.log('Selfglyph playground at http://127.0.0.1:4173')
}

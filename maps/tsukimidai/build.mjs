import { build } from 'esbuild'
import fs from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const js=(await build({entryPoints:['world/main.js'],platform:'browser',format:'iife',minify:true,bundle:true,write:false,target:'es2020'})).outputFiles[0].text
const html=(await fs.readFile('world/template.html','utf8')).replace('/* MAP_STYLES */',await fs.readFile('world/game.css','utf8'))
  .replace('/* GAME_CODE */',()=>js.replaceAll('</script','<\\/script'))
  .replace('<!-- LICENSE -->','<!--\n'+(await fs.readFile('node_modules/three/LICENSE','utf8'))+'\n'+(await fs.readFile('node_modules/three-mesh-bvh/LICENSE','utf8'))+'-->')
await fs.writeFile('index.html',html)
console.log('Built self-contained index.html,',Buffer.byteLength(html),'bytes')

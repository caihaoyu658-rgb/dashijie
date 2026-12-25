import {readFileSync} from 'node:fs'
import {defineConfig} from 'vite'
import {viteSingleFile} from 'vite-plugin-singlefile'

const notices=['three','lucide'].map(name=>
  name+'\n'+readFileSync(new URL('./node_modules/'+name+'/LICENSE',import.meta.url),'utf8')
).join('\n')

export default defineConfig({
  plugins: [
    viteSingleFile(),
    {
      name:'library-licenses',
      transformIndexHtml:html=>html.replace('</body>', '<!--\n'+notices+'\n-->\n</body>'),
    },
  ],
  build: {target:'es2020',chunkSizeWarningLimit:2400},
})

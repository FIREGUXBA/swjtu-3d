import {defineConfig} from 'vite'
import {viteSingleFile} from 'vite-plugin-singlefile'
import {mkdir,writeFile} from 'node:fs/promises'

export default defineConfig({
  plugins:[viteSingleFile(),{
    name:'local-render-previews',apply:'serve',
    configureServer(server){
      server.middlewares.use('/__proof/',async(req,res)=>{
        if(req.method!=='POST'||!/^\/?(check\.json|reel-\d{4}\.jpg|view-\d+[wrsb]?\.jpg)$/.test(req.url)||!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(req.headers.origin||'')||req.headers.origin!=='http://'+req.headers.host){
          res.statusCode=403;res.end();return
        }
        const chunks=[]
        let size=0
        for await(const data of req){
          size+=data.length
          if(size>12*1024*1024){res.statusCode=413;res.end();return}
          chunks.push(data)
        }
        await mkdir('previews',{recursive:true})
        await writeFile('previews/'+req.url.split('/').pop(),Buffer.concat(chunks))
        res.end('ok')
      })
    }
  }],
  build:{target:'es2022',assetsInlineLimit:10000000},
  base:'./'
})

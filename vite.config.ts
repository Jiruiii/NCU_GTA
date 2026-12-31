import {defineConfig} from 'vite'
import {viteSingleFile} from 'vite-plugin-singlefile'
export default defineConfig(({mode})=>{
  const pages=mode==='pages'
  return {
    plugins:pages?[]:[viteSingleFile()],
    base:'./',
    server:{hmr:false},
    build:{
      target:'es2020',
      outDir:pages?'output/pages':'dist',
      reportCompressedSize:false
    }
  }
})

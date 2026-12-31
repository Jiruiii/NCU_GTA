import {defineConfig} from 'vite'
import {viteSingleFile} from 'vite-plugin-singlefile'
export default defineConfig({
  plugins:[viteSingleFile()],
  base:'./',
  server:{hmr:false},
  build:{target:'es2020',reportCompressedSize:false}
})

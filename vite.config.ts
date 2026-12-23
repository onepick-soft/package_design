import {defineConfig} from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base:'./',
  plugins:[react()],
  test:{include:['tests/**/*.test.ts']},
  worker:{format:'es'},
  build:{
    target:'es2022',
    rollupOptions:{
      output:{
        manualChunks(id){
          if(id.includes('node_modules/three/build/three.core')) return 'three-core'
          if(id.includes('node_modules/three/build/three.module')) return 'three-webgl'
        }
      }
    }
  }
})

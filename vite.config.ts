import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

export default defineConfig({
  base: './',
  // Windows may lock files during archive extraction. They never participate in HMR.
  server: { watch: { ignored: ['**/artifacts/**'] } },
  plugins: [react(), viteSingleFile()],
  build: { target: 'es2022' },
})

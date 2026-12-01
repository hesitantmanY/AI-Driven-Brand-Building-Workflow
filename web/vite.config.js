import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// FastAPI serves the domain runtime and /api on 8765. Vite proxies those
// resources so the Vue entry can load its script manifest during development.
const backend = process.env.BACKEND_URL || 'http://127.0.0.1:8765'

const runtimePaths = [
  '/api',
  '/docs',
  '/lib',
  '/cases',
  '/fonts',
  '/pics',
  '/charts',
  '/workshop1.js',
  '/workshop2.js',
  '/workshop3.js',
  '/workshop4.js',
  '/workshop5.js',
  '/core-runtime.js',
  '/tokens.css',
  '/interaction.css',
  '/workshop5-editorial.css',
  '/pdf-client.css',
]

export default defineConfig({
  base: '/app/',
  plugins: [vue()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  build: {
    outDir: fileURLToPath(new URL('../docs/app', import.meta.url)),
    emptyOutDir: true,
    sourcemap: false,
  },
  server: {
    port: 5173,
    proxy: Object.fromEntries(runtimePaths.map(p => [p, backend])),
  },
})

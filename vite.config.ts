import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  // Rutas relativas: la app funciona en GitHub Pages (/the-app-effect/) y en local.
  base: './',
  plugins: [vue(), tailwindcss()],
  build: {
    // pdf-lib + jszip pesan ~650 kB; es una herramienta interna, no hace falta dividir.
    chunkSizeWarningLimit: 900,
  },
})

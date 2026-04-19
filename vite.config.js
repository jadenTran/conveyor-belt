import { resolve } from 'node:path'
import { defineConfig } from 'vite'

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        gioiThieu: resolve(__dirname, 'pages/gioi-thieu.html'),
        dichVu: resolve(__dirname, 'pages/dich-vu.html'),
        lienHe: resolve(__dirname, 'pages/lien-he.html'),
      },
    },
  },
})

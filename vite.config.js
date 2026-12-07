import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // 部署到 GitHub Pages 项目页（地址是 /仓库名/ 子路径）必须用相对路径，
  // 否则打包出来的 JS/CSS 会去根目录找，全部 404，页面白屏。
  base: './',
  plugins: [vue()],
})

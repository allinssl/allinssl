import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import jsx from '@vitejs/plugin-vue-jsx'
import { resolve } from 'node:path'
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import { NaiveUiResolver } from 'unplugin-vue-components/resolvers'
import { createSvgIconsPlugin } from 'vite-plugin-svg-icons'
import tsconfig from './tsconfig.app.json'

const alias = Object.fromEntries(Object.entries(tsconfig.compilerOptions.paths)
  .map(([key, paths]) => [key.slice(0, -2), resolve(__dirname, paths[0].slice(0, -2))]))
alias['@public'] = resolve(__dirname, 'src/public')
alias['@test'] = resolve(__dirname, 'src/views/test')

// 源码包构建入口，适配区分文件名大小写的文件系统。
const componentAliases = Object.fromEntries(
  ['FlowChart', 'SvgIcon', 'DnsProviderSelect', 'TypeIcon', 'NotifyProviderSelect'].map(name =>
    ['@components/' + name, resolve(__dirname, 'src/components', name[0].toLowerCase() + name.slice(1))])
)

export default defineConfig({
  resolve: {
    alias: {
      ...componentAliases,
      './components/FreeProductModal': resolve(__dirname, 'src/views/certApply/components/freeProductModal.tsx'),
      ...alias,
    },
    dedupe: ['vue', 'vue-router', 'pinia', 'naive-ui', 'vue-i18n'],
    conditions: ['module', 'browser', 'development'],
  },
  plugins: [
    vue(), jsx(),
    AutoImport({ imports: ['vue', '@vueuse/core', 'pinia', 'vue-router'], dts: false }),
    Components({ dirs: ['src/components'], extensions: ['vue', 'tsx'], resolvers: [NaiveUiResolver()], dts: false }),
    createSvgIconsPlugin({ iconDirs: [resolve(__dirname, 'src/assets/icons/svg')], symbolId: 'icon-[dir]-[name]' }),
    {
      name: 'local-session',
      enforce: 'pre',
      transform(code, id) {
        // 使用浏览器登录会话，避免发送开发环境的 API 令牌。
        if (id.endsWith('/apps/allin-ssl/src/api/index.ts')) return code.replaceAll('isDev()', 'false')
      },
    },
  ],
  esbuild:{drop:['console','debugger']},
  build:{
    minify:'esbuild',sourcemap:false,cssCodeSplit:false,reportCompressedSize:false,
    assetsInlineLimit:2048,modulePreload:false,
    rollupOptions:{
      input:{main:resolve('index.html')},
      output:{
        entryFileNames:'static/js/[name]-[hash].js',
        chunkFileNames:'static/js/chunk-[name]-[hash].js',
        assetFileNames:'static/[ext]/asset-[name]-[hash].[ext]'
      }
    }
  }
})

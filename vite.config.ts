import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { parse } from 'yaml'
import { defineConfig, type Plugin } from 'vitest/config'

/** Converte os arquivos .yaml de /conteudo em módulos JS no build. */
function conteudoYaml(): Plugin {
  return {
    name: 'conteudo-yaml',
    transform(codigo, id) {
      if (!id.endsWith('.yaml')) return null
      return { code: `export default ${JSON.stringify(parse(codigo))};`, map: null }
    },
  }
}

export default defineConfig({
  plugins: [
    conteudoYaml(),
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg'],
      // traçados de ECG (.json) também ficam disponíveis offline
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,json}'] },
      manifest: {
        name: 'Medical Training',
        short_name: 'Medical Training',
        description: 'Simulador de atendimentos médicos para treino: UBS, UPA e sala vermelha.',
        lang: 'pt-BR',
        theme_color: '#0E7C6B',
        background_color: '#F4F7F6',
        display: 'standalone',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: {
    include: ['testes/**/*.test.ts'],
  },
})

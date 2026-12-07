import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [tailwindcss(), react(), babel({ presets: [reactCompilerPreset()] })],
  server: {
    // Em dev o Vite faz o papel do nginx de produção: /api/* -> backend local,
    // que o docker compose do backend publica em 127.0.0.1:8081.
    proxy: {
      '/api': {
        target: 'http://localhost:8081',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
        // Mesmo motivo do nginx: sem Origin, o CORS do backend não entra em jogo
        // e o front funciona em qualquer porta, não só nas liberadas em CORS_ORIGINS.
        configure: (proxy) => {
          proxy.on('proxyReq', (proxyReq) => proxyReq.removeHeader('origin'))
        },
      },
    },
  },
})

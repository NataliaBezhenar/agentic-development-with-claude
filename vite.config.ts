import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type ProxyOptions } from 'vite'

function artic(target: string): ProxyOptions {
  return {
    target,
    changeOrigin: true,
    // The AIC docs ask API clients to identify themselves with this header.
    headers: { 'AIC-User-Agent': 'art-gallery-study-project (local dev)' },
    configure: (proxy) => {
      proxy.on('proxyReq', (proxyReq) => {
        proxyReq.removeHeader('referer')
        proxyReq.removeHeader('origin')
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  // GitHub Pages serves the site from /<repo>/, so the build needs that base.
  // Dev keeps the root path.
  base: command === 'build' ? '/agentic-development-with-claude/' : '/',
  plugins: [react(), tailwindcss()],
  server: {
    // artic.edu doesn't serve a localhost page reliably: the image server blocks
    // the images (Cross-Origin-Resource-Policy), and the API sometimes answers
    // with a cached Access-Control-Allow-Origin for another origin. In dev the
    // app calls both through these same-origin proxies instead (see api/artic.ts).
    proxy: {
      '/iiif': artic('https://www.artic.edu'),
      '/api/v1': artic('https://api.artic.edu'),
    },
  },
}))

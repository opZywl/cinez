import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv, type Connect, type Plugin, type ProxyOptions } from 'vite'
import ingresso from './api/ingresso.ts'
import { preloadFonts } from './scripts/fonts.ts'
import { offlineTickets } from './scripts/offline.ts'

const serveIngresso: Connect.NextHandleFunction = (req, res, next) => {
  const url = new URL(req.originalUrl ?? req.url ?? '/', 'http://localhost')
  ingresso(new Request(url, { method: req.method }))
    .then(async (response) => {
      res.statusCode = response.status
      response.headers.forEach((value, key) => res.setHeader(key, value))
      res.end(await response.text())
    })
    .catch(next)
}

const ingressoApi: Plugin = {
  name: 'ingresso-api',
  configureServer: (server) => {
    server.middlewares.use('/api/ingresso', serveIngresso)
  },
  configurePreviewServer: (server) => {
    server.middlewares.use('/api/ingresso', serveIngresso)
  },
}

export default defineConfig(({ mode }) => {
  const token = loadEnv(mode, process.cwd(), '').TMDB_TOKEN ?? ''
  const isV3Key = token.length > 0 && token.length < 40

  const tmdbProxy: ProxyOptions = {
    target: 'https://api.themoviedb.org',
    changeOrigin: true,
    rewrite: (path) => {
      const p = path.replace(/^\/api\/tmdb/, '/3')
      return isV3Key ? `${p}${p.includes('?') ? '&' : '?'}api_key=${token}` : p
    },
    headers: token && !isV3Key ? { Authorization: `Bearer ${token}` } : {},
  }

  const imgProxy: ProxyOptions = { target: 'https://image.tmdb.org', changeOrigin: true, rewrite: (p) => p.replace(/^\/tmdb-img/, '') }
  const posterProxy: ProxyOptions = { target: 'https://ingresso-a.akamaihd.net', changeOrigin: true, rewrite: (p) => p.replace(/^\/ingresso-img/, '') }
  const proxy = { '/api/tmdb': tmdbProxy, '/tmdb-img': imgProxy, '/ingresso-img': posterProxy }

  return {
    base: process.env.BASE_PATH || '/',
    plugins: [react(), tailwindcss(), ingressoApi, preloadFonts, offlineTickets],
    server: { proxy },
    preview: { proxy },
    build: { chunkSizeWarningLimit: 1100 },
  }
})

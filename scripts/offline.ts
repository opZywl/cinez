import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import type { Plugin } from 'vite'

const PAGES = ['MyTickets', 'TicketPage']
const STATIC = ['manifest.webmanifest', 'favicon.svg', 'icon-192.png', 'icon-512.png']

export const offlineTickets: Plugin = {
  name: 'offline-tickets',
  apply: 'build',
  enforce: 'post',
  generateBundle(_, bundle) {
    const paths = new Set(['index.html', ...STATIC])
    function collect(name: string) {
      if (paths.has(name)) return
      paths.add(name)
      const chunk = bundle[name]
      if (chunk?.type === 'chunk') chunk.imports.forEach(collect)
    }
    for (const file of Object.values(bundle)) {
      if (file.type === 'chunk' && (file.isEntry || PAGES.includes(file.name))) collect(file.fileName)
      if (/\.(css|woff2)$/.test(file.fileName)) paths.add(file.fileName)
    }
    const template = readFileSync('scripts/tickets-sw.js', 'utf8')
    const assets = JSON.stringify([...paths].sort())
    const hash = createHash('sha256').update(template).update(assets).update(readFileSync('index.html'))
    STATIC.forEach((name) => hash.update(readFileSync(`public/${name}`)))
    const version = hash.digest('hex').slice(0, 16)
    this.emitFile({ type: 'asset', fileName: 'sw.js', source: template.replace('__VERSION__', version).replace('__ASSETS__', assets) })
  },
}

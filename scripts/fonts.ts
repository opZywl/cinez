import type { Plugin } from 'vite'

let base = '/'

export const preloadFonts: Plugin = {
  name: 'preload-fonts',
  apply: 'build',
  configResolved(config) {
    base = config.base
  },
  transformIndexHtml: {
    order: 'post',
    handler: (_, { bundle }) =>
      Object.keys(bundle ?? {})
        .filter((name) => name.endsWith('.woff2'))
        .map((name) => ({
          tag: 'link',
          injectTo: 'head' as const,
          attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href: `${base}${name}`, crossorigin: true },
        })),
  },
}

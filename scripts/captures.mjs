import { readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'
import sharp from 'sharp'
import { createServer } from 'vite'

const SIGNATURE = 'lucas-lima.xyz'
const NOON = new Date('2026-12-26T12:00:00-03:00')
const DEMO = JSON.stringify({ state: { cinemaId: 'cinez', cityId: '' }, version: 0 })
const VIEWS = ['B6', 'C11', 'F6', 'F1', 'J6', 'J11']
const FLAGS = ['--use-angle=d3d11', '--ignore-gpu-blocklist']

const require = createRequire(import.meta.url)
const root = new URL('../', import.meta.url)
const font = await readFile(require.resolve('@fontsource-variable/special-gothic/files/special-gothic-latin-wght-normal.woff2'), 'base64')

const server = await createServer({ root: fileURLToPath(root), server: { port: 0 }, logLevel: 'error' })
await server.listen()
const base = server.resolvedUrls.local[0]
const browser = await chromium.launch({ channel: 'chrome', args: process.platform === 'win32' ? FLAGS : [] })

async function open(width, height, { scale = 1, view = '3d' } = {}) {
  const phone = width < 700
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: scale,
    isMobile: phone,
    hasTouch: phone,
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
  })
  await context.addInitScript(([demo, chosen, noon]) => {
    localStorage.setItem('cinez-cinema', demo)
    sessionStorage.setItem('cinez-view', chosen)
    const Clock = Date
    const shift = noon - Clock.now()
    window.Date = class extends Clock {
      constructor(...args) {
        super(...(args.length ? args : [Clock.now() + shift]))
      }
      static now() {
        return Clock.now() + shift
      }
    }
  }, [DEMO, view, +NOON])
  const page = await context.newPage()
  await page.route('**/api/**', (route) => route.fulfill({ status: 503 }))
  await page.goto(base)
  await page.locator('#em-cartaz a[href*="/assentos"]').first().waitFor()
  await page.waitForTimeout(1200)
  return page
}

const button = (page, name) => page.getByRole('button', { name, exact: typeof name === 'string' })

async function buy(page, shots) {
  const shoot = async (name, wait = 700) => {
    if (!shots.includes(name)) return
    await page.waitForTimeout(wait)
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.waitForTimeout(150)
    images[name] = await page.screenshot()
  }
  const images = {}
  await shoot('home')
  await page.locator('a.chair', { hasText: '20:20' }).click()
  await button(page, 'Melhores lugares').click()
  await button(page, 'Selecionar lugares').click()
  const numbers = button(page, 'Numeração')
  if (await numbers.isVisible()) await numbers.click()
  await shoot('room', 5000)
  if (shots.includes('view')) {
    await button(page, /^Ver da poltrona/).first().click()
    await shoot('view', 4000)
    await button(page, /^Voltar/).click()
  }
  await button(page, 'Continuar').click()
  await page.getByRole('dialog', { name: /^Classificação/ }).getByRole('button', { name: 'Continuar' }).click()
  await button(page, 'Adicionar Nachos').click()
  await button(page, 'Adicionar Combo Dupla').click()
  await shoot('snacks', 4000)
  await button(page, 'Continuar').click()
  await button(page, 'Adicionar Meia-entrada').click()
  await shoot('payment')
  await button(page, 'Entrar para pagar').click()
  await button(page, 'Usar conta de demonstração').click()
  await button(page, /^Simular pagamento/).click()
  await page.getByRole('article', { name: /^Ingresso para/ }).waitFor()
  await shoot('ticket', 1500)
  await page.context().close()
  return images
}

const data = (png) => `data:image/png;base64,${png.toString('base64')}`

async function sign(pictures, { width, gap = 0, radius = 0, pad = 0 }) {
  const page = await browser.newPage({ viewport: { width, height: 400 } })
  await page.setContent(`<style>
    @font-face { font-family: Gothic; font-weight: 400 700; src: url(data:font/woff2;base64,${font}) }
    body { margin: 0; background: #0b090c; color: #f4f1ec; font: 600 20px Gothic }
    main { display: flex; gap: ${gap}px; padding: ${pad}px ${pad}px 0 }
    img { display: block; flex: 1; min-width: 0; border-radius: ${radius}px }
    p { margin: 0; padding: 14px ${pad || 26}px 16px; text-align: right }
  </style><main>${pictures.map((png) => `<img src="${data(png)}">`).join('')}</main><p>${SIGNATURE}</p>`)
  await page.evaluate(() => document.fonts.ready)
  const png = await page.locator('body').screenshot()
  await page.close()
  return png
}

async function save(name, png, quality = 82) {
  const image = sharp(png)
  const file = await (name.endsWith('.jpg') ? image.jpeg({ quality, mozjpeg: true }) : image.webp({ quality, effort: 6 })).toBuffer()
  await writeFile(new URL(name, root), file)
  console.log(`${name} ${Math.round(file.length / 1024)} KB`)
}

async function views() {
  const page = await open(1600, 900)
  await page.locator('a.chair', { hasText: '20:20' }).click()
  await page.locator('canvas').waitFor()
  await page.addStyleTag({ content: `
    [aria-label="Sala"] { position: fixed !important; inset: 0; z-index: 99 }
    [aria-label="Sala"] > :not(:has(canvas)) { visibility: hidden }
  ` })
  const shots = {}
  for (const seat of VIEWS) {
    await page.evaluate(async (id) => {
      const { useScene } = await import(new URL('/src/three/sceneStore.ts', location.origin).href)
      useScene.getState().focus(id)
    }, seat)
    await page.waitForTimeout(3600)
    shots[seat] = await page.screenshot()
  }
  await page.context().close()
  return shots
}

async function social() {
  const page = await open(1200, 630)
  await page.addStyleTag({ content: `
    .auditorium { --top: 34px; --front: 208px }
    .projection-title, .projection-card p, .projection-card > :last-child, .projection-day, .cue, header nav > :not(a) { display: none }
    header { position: absolute !important }
    header nav { position: absolute; left: 404px; top: 254px; padding: 0 !important }
    header a > span { font-size: 116px !important; color: #fff }
  ` })
  await page.evaluate((signature) => {
    const text = document.createElement('div')
    text.innerHTML = `<p style="position:absolute;z-index:60;left:410px;top:354px;margin:0;font-size:31px;font-weight:600;color:#fff">Veja a tela da sua poltrona antes de escolher.</p>
      <p style="position:absolute;z-index:60;right:30px;bottom:18px;margin:0;font-size:20px;font-weight:600;color:#fff">${signature}</p>`
    document.body.append(text)
  }, SIGNATURE)
  await page.waitForTimeout(600)
  const png = await page.screenshot()
  await page.context().close()
  return png
}

try {
  const only = process.argv.slice(2)
  const wants = (name) => !only.length || only.includes(name)
  if (wants('social')) await save('public/og.jpg', await social(), 86)
  if (wants('views')) {
    for (const [seat, png] of Object.entries(await views())) await save(`public/vista-${seat}.webp`, png, 80)
  }
  if (wants('desktop')) {
    const shots = await buy(await open(1440, 900), ['home', 'room', 'view', 'snacks', 'payment', 'ticket'])
    const files = { home: '01-inicio', room: '02-sala', view: '03-vista', snacks: '04-bomboniere', payment: '05-pagamento', ticket: '06-ingresso' }
    for (const [shot, file] of Object.entries(files)) await save(`docs/assets/${file}.webp`, await sign([shots[shot]], { width: 1440 }))
  }
  if (wants('phone')) {
    const shots = await buy(await open(390, 844, { scale: 2, view: 'map' }), ['home', 'room', 'snacks', 'ticket'])
    await save('docs/assets/celular.webp', await sign([shots.home, shots.room, shots.snacks, shots.ticket], { width: 1600, gap: 26, radius: 30, pad: 34 }))
  }
} finally {
  await browser.close()
  await server.close()
}

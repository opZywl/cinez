import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.route('**/api/tmdb/**', (route) => route.fulfill({ status: 503 }))
})

async function finish(page: Page, { snack = true } = {}) {
  const button = (name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' })
  const title = await button(/^Sobre o filme /).getAttribute('aria-label')
  const selected = await button(/^Remover /).allTextContents()
  expect(selected.length).toBeGreaterThan(0)
  await button('Continuar').click()
  const age = page.getByRole('dialog', { name: /^Classificação / })
  await expect(age.or(page.getByRole('heading', { level: 1, name: /^(Bomboniere|Pagamento)$/ }))).toBeVisible()
  if (await age.isVisible()) await age.getByRole('button', { name: 'Continuar' }).click()
  await expect(page).toHaveURL(/\/(bomboniere|pagamento)$/)
  if (snack) await button('Adicionar Pipoca pequena').click()
  if (page.url().endsWith('/bomboniere')) await button('Continuar').click()
  await button('Adicionar Meia-entrada').click()
  await expect(page.locator('#resumo')).toContainText('1 × Meia-entrada')
  if (snack) await expect(page.locator('#resumo')).toContainText('1 × Pipoca pequena')
  await button('Entrar para pagar').click()
  await button('Usar conta de demonstração').click()
  await button(/^Simular pagamento/).click()
  const ticket = page.getByRole('article', { name: title!.replace('Sobre o filme ', 'Ingresso para ') })
  await expect(ticket).toBeVisible()
  for (const id of selected) await expect(ticket).toContainText(id.replace('×', '').trim())
  const qr = ticket.getByRole('img', { name: /QR code/ })
  await expect(qr).toHaveAttribute('src', /^data:image/)
  const code = await qr.getAttribute('alt')
  await button('Meus ingressos').click()
  await expect(page).toHaveURL(/meus-ingressos$/)
  await expect(qr).toHaveAttribute('alt', code!)
}

test('compra na sala de demonstração, calendário, compartilhamento e acesso offline', async ({ page, context }) => {
  const chunks: string[] = []
  page.on('request', (req) => { if (req.resourceType() === 'script') chunks.push(req.url()) })
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'connection', { value: { saveData: true } })
    Object.defineProperty(navigator, 'share', { value: undefined })
  })
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.route('**/api/ingresso/**', (route) => route.fulfill({ status: 503 }))
  await page.goto('/')
  await page.getByRole('button', { name: /trocar cinema/ }).click()
  await page.getByRole('button', { name: /Cinez Sala de demonstração/ }).click()
  await page.locator('#em-cartaz a[href*="/assentos"]').first().click()
  const free = page.getByRole('button', { name: /^Fila .*disponível$/ }).first()
  await expect(free).toHaveText('')
  await page.getByRole('button', { name: 'Numeração' }).click()
  await expect(free).toHaveText(/^\d+$/)
  await page.getByRole('button', { name: 'Melhores lugares' }).click()
  await page.getByRole('button', { name: 'Selecionar lugares' }).click()
  await expect(page.getByRole('button', { name: /^Remover / })).toHaveCount(2)
  await finish(page)
  expect(chunks.some((path) => /\/(Theater|textures|Popcorn)-/.test(path))).toBe(false)
  const download = page.waitForEvent('download')
  await page.getByRole('link', { name: 'Adicionar ao calendário' }).click()
  const file = await download
  expect(await readFile(await file.path(), 'utf8')).toContain('BEGIN:VEVENT')
  await page.getByRole('button', { name: 'Compartilhar' }).click()
  await expect(page.getByText('Dados da sessão copiados.')).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('sem reserva')
  await expect(page.getByText(/Disponíveis offline/)).toBeVisible()
  const qr = page.getByRole('img', { name: /QR code/ })
  const code = await qr.getAttribute('alt')
  await context.setOffline(true)
  const offline = await context.newPage()
  await offline.goto('/meus-ingressos')
  await expect(offline.getByRole('img', { name: code! })).toHaveAttribute('src', /^data:image/)
})

test('compra demonstrativa com programação e mapa do Ingresso.com @real', async ({ page }) => {
  const checks: number[] = []
  page.on('response', (r) => {
    if (r.url().includes('/api/ingresso/conferencia/')) checks.push(r.status())
  })
  await page.goto('/')
  const shows = page.locator('#em-cartaz a[href*="/compra/ig-"]')
  await expect(shows.first()).toBeVisible({ timeout: 35_000 })
  const candidates = Math.min(4, await shows.count())
  const free = page.getByRole('button', { name: /^Fila .*, poltrona [^,]+(, (Namoradeira|Poltrona VIP|Simulador de movimento))?, disponível$/ })
  for (let i = 0; i < candidates; i++) {
    await shows.nth(i).click()
    const noMap = page.getByText('Sessão sem lugar marcado')
    await expect(page.getByText('Ao vivo').or(noMap)).toBeVisible({ timeout: 25_000 })
    if (!await noMap.isVisible()) {
      const map = page.getByRole('button', { name: 'Mapa', exact: true })
      if (await map.isVisible()) await map.click()
      await expect(page.getByRole('button', { name: /^Fila / }).first()).toBeVisible()
      if (await free.count()) break
    }
    if (i + 1 < candidates) await page.getByRole('link', { name: 'Cinez, início' }).click()
  }
  await expect(free.first(), 'Nenhuma sessão com lugar disponível para o teste').toBeVisible()
  await free.first().click()
  await finish(page, { snack: false })
  expect(checks).toEqual([200, 200])
})

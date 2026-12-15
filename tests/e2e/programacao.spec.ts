import { expect, test } from '@playwright/test'
import { toSeatMap } from '../../api/ingresso'
import max from '../fixtures/1061.json' with { type: 'json' }

test('compara cinemas, filtra sessões e recupera uma poltrona perdida na conferência', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.addInitScript(() => sessionStorage.setItem('cinez-view', 'map'))
  const film = { id: 'ig-42', title: 'Cinema de teste', genres: [], cast: [] }
  const details = (cinemaId: string) => ({
    id: 'ig-' + cinemaId, filmId: film.id, cinemaId, date: '2099-05-21', day: '2099-05-21',
    time: '19:20', room: 'Sala 2 - MAX', format: 'Legendado', tags: ['3D', 'VIP'],
  })
  const session = details('1061')
  const map = { ...toSeatMap(max), seatSelection: true, maxTickets: 8, sessionId: session.id, cinemaId: '1061', sectionId: '1', updatedAt: new Date().toISOString() }
  await page.route('**/api/tmdb/**', (route) => route.fulfill({ status: 503 }))
  await page.route('**/api/ingresso/estados', (route) => route.fulfill({ json: [] }))
  await page.route('**/api/ingresso/catalogo/**', (route) => route.fulfill({ json: { films: [], premieres: [], highlights: [], theaters: [] } }))
  await page.route('**/api/ingresso/programacao/*', (route) => {
    const cinemaId = route.request().url().split('/').at(-1)!
    const base = details(cinemaId)
    const other = { ...base, id: base.id + '0', time: '14:00', format: 'Dublado', tags: [] }
    return route.fulfill({ json: { films: [film], sessions: [other, base] } })
  })
  await page.route('**/api/ingresso/sessao/1061', (route) => route.fulfill({ json: { film, session } }))
  await page.route('**/api/ingresso/assentos/1061', (route) => route.fulfill({ json: map }))
  await page.route('**/api/ingresso/conferencia/1061', (route) => {
    map.seats[0].status = 'ocupado'
    return route.fulfill({ json: map })
  })

  await page.goto('/')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await button('Sobre Cinema de teste').click()
  await button('Onde passa').click()
  const comparison = page.getByRole('region', { name: 'Onde passa' })
  await expect(comparison.getByRole('link')).toHaveCount(10)
  await button('Dublado').click()
  await button('Tarde').click()
  await expect(comparison.getByRole('link')).toHaveCount(5)
  await button('3D').click()
  await expect(comparison.getByRole('link')).toHaveCount(0)
  await button('Legendado').click()
  await button('Noite').click()
  await button('VIP').click()
  await expect(comparison.getByRole('link')).toHaveCount(5)
  await comparison.getByRole('region', { name: 'Cine Araújo Bandeiras' }).getByRole('link').click()
  await expect(page).toHaveURL(/ig-1061\/assentos$/)
  await button('Fila 1, poltrona 1, Namoradeira, disponível').click()
  await button('Continuar').click()
  await expect(page.getByText(/1-1 não está mais disponível/)).toBeVisible()
  await expect(button('Fila 1, poltrona 1, Namoradeira, ocupada')).toBeDisabled()
  await expect(button('Continuar')).toBeDisabled()
})

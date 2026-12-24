import { expect, test } from 'vitest'
import { tidyTitle } from '../../src/lib/format'

test('título do Ingresso.com volta a ter artigos e preposições em minúscula', () => {
  expect(tidyTitle('Jogos Vorazes: Amanhecer Na Colheita')).toBe('Jogos Vorazes: Amanhecer na Colheita')
  expect(tidyTitle('As Provadoras De Hitler')).toBe('As Provadoras de Hitler')
  expect(tidyTitle('Enfeitiçadas: Bem-Vindos A Hexe')).toBe('Enfeitiçadas: Bem-Vindos a Hexe')
})

test('mantém a maiúscula no começo, depois de pontuação, no fim e em título todo em caixa alta', () => {
  expect(tidyTitle('Angry Birds 3 - O Filme')).toBe('Angry Birds 3 - O Filme')
  expect(tidyTitle('Shrek: O Musical')).toBe('Shrek: O Musical')
  expect(tidyTitle('Plano A')).toBe('Plano A')
  expect(tidyTitle('O DIA E A NOITE')).toBe('O DIA E A NOITE')
  expect(tidyTitle('')).toBe('')
})

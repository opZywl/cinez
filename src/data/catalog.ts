import { BASE_URL } from '../lib/base'
import { isPast, seededRandom, toISODate } from '../lib/format'

export type Rating = 'L' | '6' | '10' | '12' | '14' | '16' | '18'
export type Motif = 'orb' | 'rails' | 'waves' | 'orbit' | 'eclipse' | 'gears'
export type Format = 'Legendado' | 'Dublado' | 'Nacional'
export type Palette = [string, string, string]

export interface Film {
  id: string
  title: string
  tagline?: string
  overview: string
  genres: string[]
  duration?: number
  rating?: Rating
  year?: number
  director?: string
  cast: string[]
  poster?: string
  backdrop?: string
  backdropHd?: string
  screen?: string
  focus?: string
  logo?: string
  trailer?: string
  originalTitle?: string
  country?: string
  distributor?: string
  premiere?: string
  presale?: boolean
  comingSoon?: boolean
  reexhibition?: boolean
  ratingNote?: string
  pageUrl?: string
  score?: number
  releaseDate?: string
  palette: Palette
  motif?: Motif
  times?: string[]
}

export interface Session {
  id: string
  filmId: string
  date: string
  time: string
  room: number | string
  format: Format
  day?: string
  cinemaId?: string
  tags?: string[]
  price?: number
  buyUrl?: string
  soldOut?: boolean
  blockMessage?: string
  midnightMessage?: string
  seatSelection?: boolean
  bomboniere?: boolean
}

export const stillOf = (film: Film) => film.screen ?? film.backdropHd ?? film.backdrop

export const roomLabel = (room: number | string) => (typeof room === 'number' ? `Sala ${room}` : room)

export const sessionLabel = (s: Session) => [roomLabel(s.room), s.format, ...(s.tags ?? [])].join(' · ')

const FORMAT_TAG: Record<Format, string> = { Legendado: 'LEG', Dublado: 'DUB', Nacional: 'NAC' }

export const sessionTag = (s: Session) => [FORMAT_TAG[s.format], ...(s.tags ?? []).filter((t) => t === '3D' || t === 'VIP')].join(' ')

export const CINEMA = {
  name: 'Cinez',
  tagline: 'Cinema, no escuro.',
  address: 'Rua Hogwarts, 9¾ — Hortolândia, SP',
  hours: 'Todos os dias, das 11h à 0h30',
}

export const PALETTES: Palette[] = [
  ['#07152b', '#3d7bd9', '#f3b562'],
  ['#1c120d', '#9b4a2c', '#e9c9a1'],
  ['#041a19', '#1f7a72', '#cfe8df'],
  ['#150b2e', '#7b4ff0', '#ffd36b'],
  ['#080505', '#5e0d12', '#ff5a3c'],
  ['#1a1307', '#b8862b', '#f6e7c1'],
]

export const paletteFor = (id: string) => PALETTES[Math.floor(seededRandom(id)() * PALETTES.length)]

export const LOCAL_FILMS: Film[] = [
  {
    id: 'horizonte-de-vidro',
    poster: `${BASE_URL}cartazes/horizonte-de-vidro.webp`,
    screen: `${BASE_URL}cenas/horizonte-de-vidro.webp`,
    focus: '10% 50%',
    title: 'Horizonte de Vidro',
    tagline: 'Do outro lado do céu, alguém está olhando de volta.',
    genres: ['Ficção científica'],
    duration: 138,
    rating: '14',
    year: 2026,
    director: 'Marina Albuquerque',
    cast: ['Lia Tavares', 'Caio Venturini', 'Otto Brandão'],
    overview:
      'Quando um observatório no deserto capta um reflexo impossível no horizonte, uma astrônoma em fim de carreira embarca na última expedição da sua vida — e descobre que o céu pode ser um espelho.',
    palette: PALETTES[0],
    motif: 'orb',
    times: ['14:00', '17:10', '20:20', '22:50'],
  },
  {
    id: 'a-ultima-estacao',
    poster: `${BASE_URL}cartazes/a-ultima-estacao.webp`,
    screen: `${BASE_URL}cenas/a-ultima-estacao.webp`,
    focus: '92% 50%',
    title: 'A Última Estação',
    tagline: 'Toda viagem termina em algum lugar.',
    genres: ['Drama'],
    duration: 112,
    rating: '12',
    year: 2026,
    director: 'Teodoro Lins',
    cast: ['Helena Mourão', 'Davi Rocha'],
    overview:
      'Um maquinista prestes a se aposentar conduz o último trem de uma linha que será desativada. Entre uma estação e outra, passageiros que ele nunca esqueceu voltam a embarcar.',
    palette: PALETTES[1],
    motif: 'rails',
    times: ['13:30', '16:00', '19:15'],
  },
  {
    id: 'mare-baixa',
    poster: `${BASE_URL}cartazes/mare-baixa.webp`,
    screen: `${BASE_URL}cenas/mare-baixa.webp`,
    focus: '88% 50%',
    title: 'Maré Baixa',
    tagline: 'O mar devolve tudo. Inclusive segredos.',
    genres: ['Suspense'],
    duration: 107,
    rating: '16',
    year: 2026,
    director: 'Júlia Saraiva',
    cast: ['Renata Kim', 'Bento Arruda'],
    overview:
      'Na menor maré do século, uma vila de pescadores encontra um carro enterrado na areia. Dentro dele, a prova de um crime que todos juraram ter esquecido.',
    palette: PALETTES[2],
    motif: 'waves',
    times: ['15:20', '18:40', '21:30'],
  },
  {
    id: 'orbita',
    poster: `${BASE_URL}cartazes/orbita.webp`,
    screen: `${BASE_URL}cenas/orbita.webp`,
    focus: '22% 50%',
    title: 'Órbita',
    tagline: 'Pequena demais para o universo. Grande demais para desistir.',
    genres: ['Animação'],
    duration: 95,
    rating: 'L',
    year: 2026,
    director: 'Estúdio Lagoa',
    cast: ['Vozes de Nina Prado', 'Gael Fontes'],
    overview:
      'Uma lua minúscula, cansada de girar sempre em volta do mesmo planeta, decide fugir da própria órbita para descobrir o que existe além do sistema solar.',
    palette: PALETTES[3],
    motif: 'orbit',
    times: ['11:00', '13:15', '15:30'],
  },
  {
    id: 'noite-sem-fim',
    poster: `${BASE_URL}cartazes/noite-sem-fim.webp`,
    screen: `${BASE_URL}cenas/noite-sem-fim.webp`,
    focus: '56% 50%',
    title: 'Noite Sem Fim',
    tagline: 'O sol não vai nascer amanhã.',
    genres: ['Terror'],
    duration: 101,
    rating: '18',
    year: 2026,
    director: 'Rafael Tenório',
    cast: ['Clara Vidal', 'Ícaro Mendes'],
    overview:
      'Numa cidade isolada no extremo sul, o sol simplesmente não nasce. No terceiro dia de escuridão, os moradores percebem que não estão sozinhos.',
    palette: PALETTES[4],
    motif: 'eclipse',
    times: ['19:50', '22:10', '23:59'],
  },
  {
    id: 'os-relojoeiros',
    poster: `${BASE_URL}cartazes/os-relojoeiros.webp`,
    screen: `${BASE_URL}cenas/os-relojoeiros.webp`,
    focus: '62% 50%',
    title: 'Os Relojoeiros',
    tagline: 'Eles consertam o tempo. Alguém quer quebrá-lo.',
    genres: ['Aventura'],
    duration: 125,
    rating: '10',
    year: 2026,
    director: 'Sofia Andrade',
    cast: ['Pedro Lacerda', 'Mila Torres', 'Jonas Reis'],
    overview:
      'Dois irmãos herdam uma relojoaria esquecida e descobrem que cada relógio da loja controla um minuto da história da cidade. Um deles acaba de parar.',
    palette: PALETTES[5],
    motif: 'gears',
    times: ['12:40', '15:50', '19:00', '21:40'],
  },
]

export const RATING_COLORS: Record<Rating, string> = {
  L: '#0c9447',
  '6': '#2f8f7a',
  '10': '#0f7dc2',
  '12': '#e6b800',
  '14': '#e8731a',
  '16': '#d6191f',
  '18': '#111111',
}

const TIME_POOL = ['11:20', '13:00', '13:50', '15:10', '16:30', '17:40', '18:50', '19:30', '20:40', '21:20', '22:30', '23:15']

export function nextDays(n: number, from = new Date()): string[] {
  return Array.from({ length: n }, (_, i) => toISODate(new Date(from.getFullYear(), from.getMonth(), from.getDate() + i)))
}

function timesFor(film: Film) {
  if (film.times) return film.times
  const rand = seededRandom(`times-${film.id}`)
  const picked = TIME_POOL.filter(() => rand() < 0.34)
  return (picked.length >= 2 ? picked : ['16:30', '19:30', '22:30']).slice(0, 4)
}

export function sessionsFor(film: Film, date: string): Session[] {
  const rand = seededRandom(`rooms-${film.id}`)
  const base = Math.floor(rand() * 3)
  const kidsFirst = film.genres.some((g) => /anima|famí/i.test(g))
  return timesFor(film).map((time, i) => {
    const format: Format = kidsFirst || i % 2 === 1 ? 'Dublado' : 'Legendado'
    const room = ((base + i) % 3) + 1
    return {
      id: `${film.id}_${date}_${time.replace(':', '')}_${room}${format[0]}`,
      filmId: film.id,
      date,
      time,
      room,
      format,
    }
  })
}

export function nextSession(film: Film): Session | undefined {
  for (const d of nextDays(7)) {
    const s = sessionsFor(film, d).find((x) => !isPast(x.date, x.time))
    if (s) return s
  }
}

export function getSession(id: string | undefined): Session | undefined {
  if (!id) return
  const [filmId, date, hhmm, roomFmt] = id.split('_')
  if (!filmId || !/^\d{4}-\d{2}-\d{2}$/.test(date ?? '') || !/^\d{4}$/.test(hhmm ?? '') || !roomFmt) return
  return {
    id,
    filmId,
    date,
    time: `${hhmm.slice(0, 2)}:${hhmm.slice(2)}`,
    room: Number(roomFmt[0]),
    format: roomFmt[1] === 'D' ? 'Dublado' : 'Legendado',
  }
}

export const TICKET_PRICES = { inteira: 48, meia: 24 } as const
export type TicketKind = keyof typeof TICKET_PRICES

export function ticketPrices(session?: Pick<Session, 'price'>): Record<TicketKind, number> {
  if (!session?.price) return TICKET_PRICES
  return { inteira: session.price, meia: Math.round(session.price * 50) / 100 }
}
export const MAX_SEATS = 8

export type SnackCategory = 'Pipoca' | 'Combos' | 'Bebidas' | 'Extras'

export interface Snack {
  id: string
  name: string
  description: string
  price: number
  category: SnackCategory
  size?: 'P' | 'M' | 'G'
  cups?: 1 | 2
}

export const SNACKS: Snack[] = [
  { id: 'pipoca-p', name: 'Pipoca pequena', description: 'Salgada, feita na hora.', price: 19, category: 'Pipoca', size: 'P' },
  { id: 'pipoca-m', name: 'Pipoca média', description: 'Salgada ou doce. Ideal para um.', price: 25, category: 'Pipoca', size: 'M' },
  { id: 'pipoca-g', name: 'Pipoca grande', description: 'Para dividir. Ou não.', price: 31, category: 'Pipoca', size: 'G' },
  { id: 'combo-solo', name: 'Combo Solo', description: 'Pipoca média + bebida 500 ml.', price: 34, category: 'Combos', size: 'M', cups: 1 },
  { id: 'combo-dupla', name: 'Combo Dupla', description: 'Pipoca grande + 2 bebidas 500 ml.', price: 54, category: 'Combos', size: 'G', cups: 2 },
  { id: 'refri', name: 'Refrigerante', description: '500 ml, com ou sem açúcar.', price: 12, category: 'Bebidas' },
  { id: 'agua', name: 'Água mineral', description: '500 ml, com ou sem gás.', price: 7, category: 'Bebidas' },
  { id: 'cha', name: 'Chá gelado', description: 'Pêssego ou limão, 450 ml.', price: 11, category: 'Bebidas' },
  { id: 'chocolate', name: 'Chocolate ao leite', description: 'Barra de 90 g.', price: 10, category: 'Extras' },
  { id: 'gomas', name: 'Balas de goma', description: 'Sortidas, 120 g.', price: 9, category: 'Extras' },
  { id: 'nachos', name: 'Nachos', description: 'Com molho de queijo quente.', price: 24, category: 'Extras' },
]

export const getSnack = (id: string) => SNACKS.find((s) => s.id === id)

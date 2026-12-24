import { SEAT_KINDS } from '../data/seats'

export interface RoomMood {
  name: string
  light: string
  led: string
  wall: string
  drape: string
  vipSeats: boolean
  motion: boolean
}

export interface SeatFit {
  x: number
  y: number
  z: number
  lift: number
  color?: string
}

export type SeatForm = 'poltrona' | 'namoradeira' | 'larga' | 'cadeira' | 'dbox'

const PLAIN: RoomMood = { name: '', light: '#fff4e6', led: '#ffeedb', wall: '#2a262c', drape: '#1d1a1f', vipSeats: false, motion: false }
const VIP = { led: '#fff0d2', light: '#fff1de', wall: '#2c272b', drape: '#1f1a1e' }

const has = (tags: string[], name: string) => tags.some((tag) => tag.localeCompare(name, 'pt-BR', { sensitivity: 'base' }) === 0)

const LOOKS: { name: string; led: string; light: string; wall: string; drape: string }[] = [
  { name: 'D-BOX', led: '#b79cff', light: '#f3eeff', wall: '#29252f', drape: '#1c1922' },
  { name: 'Laser', led: '#8ad4ff', light: '#eef6ff', wall: '#24272d', drape: '#191b21' },
  { name: '3D', led: '#8ce9d9', light: '#eefaf7', wall: '#242929', drape: '#191d1d' },
  { name: 'XD', led: '#f2f6ff', light: '#fbfcff', wall: '#28272c', drape: '#1b1a1f' },
  { name: 'IMAX', led: '#9dc2ff', light: '#f0f5ff', wall: '#25272e', drape: '#191b21' },
  { name: 'Telas Gigantes/PLF', led: '#e4ecff', light: '#f8faff', wall: '#27272d', drape: '#1a1a20' },
  { name: 'INFINITY VISION', led: '#c3caff', light: '#f5f5ff', wall: '#27262e', drape: '#1a1a20' },
  { name: 'Macro XE', led: '#a9d6ff', light: '#f1f8ff', wall: '#25282d', drape: '#1a1c20' },
  { name: 'XPLUS', led: '#ffd9c6', light: '#fff4ef', wall: '#2b2729', drape: '#1e1b1d' },
  { name: 'Kinoplex Azul', led: '#86b4ff', light: '#edf3ff', wall: '#24262f', drape: '#181b22' },
  { name: 'Dolby Atmos', led: '#93a5ff', light: '#f0f2ff', wall: '#25262e', drape: '#191a21' },
  { name: 'Cinematerna', led: '#ffc4d6', light: '#fff2f6', wall: '#2b262a', drape: '#1e1a1d' },
]

export function roomMood(tags: string[] = []): RoomMood {
  const types = tags.map((tag) => tag.trim()).filter(Boolean)
  const vipSeats = has(types, 'VIP')
  const look = LOOKS.find((item) => has(types, item.name))
  const { led, light, wall, drape } = look ?? (vipSeats ? VIP : PLAIN)
  if (!types.length) return PLAIN
  return { name: types.join(' · '), light, led, wall, drape, vipSeats, motion: has(types, 'D-BOX') }
}

export function seatForm(kind: string, mood: RoomMood): SeatForm {
  if (kind === 'cadeirante') return 'cadeira'
  if (kind === 'obeso') return 'larga'
  if (kind === 'movimento' || mood.motion) return 'dbox'
  if (kind === 'casal' || kind === 'duplo' || kind === 'vip' || (mood.vipSeats && kind === 'comum')) return 'namoradeira'
  return 'poltrona'
}

export function seatFit(kind: string, mood: RoomMood): SeatFit {
  const house = mood.vipSeats && (kind === 'vip' || kind === 'casal' || kind === 'duplo')
  return { x: 1, y: 1, z: 1, lift: 0, color: house ? SEAT_KINDS.comum.color : kind === 'vip' ? SEAT_KINDS.vip.color : undefined }
}

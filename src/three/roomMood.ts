export interface RoomMood {
  name: string
  light: string
  led: string
  wall: string
  velvet: string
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

const PLAIN: RoomMood = { name: '', light: '#ffbf86', led: '#ffc17f', wall: '#411f27', velvet: '#8e1428', vipSeats: false, motion: false }
const VIP_COLOR = '#c9863a'

const has = (tags: string[], name: string) => tags.some((tag) => tag.localeCompare(name, 'pt-BR', { sensitivity: 'base' }) === 0)

// A luz segue o tipo que a API mandou na sessão. O primeiro que existir ganha a sala;
// os demais continuam no nome, na ordem recebida.
const LOOKS: { name: string; led: string; light: string; wall: string; velvet: string }[] = [
  { name: 'D-BOX', led: '#c4a0ff', light: '#d4c0ff', wall: '#241c2e', velvet: '#2a2040' },
  { name: 'Laser', led: '#5ec8ff', light: '#8ec8ff', wall: '#1a2433', velvet: '#1c3048' },
  { name: '3D', led: '#8ef0e0', light: '#b8fff0', wall: '#142826', velvet: '#163430' },
  { name: 'XD', led: '#ffd27a', light: '#fff3df', wall: '#2a2418', velvet: '#3a3024' },
  { name: 'INFINITY VISION', led: '#f0c27a', light: '#ffe7c2', wall: '#2c241c', velvet: '#3a2c22' },
  { name: 'Macro XE', led: '#9ad0ff', light: '#d5e9ff', wall: '#1a2836', velvet: '#243648' },
  { name: 'XPLUS', led: '#ffb070', light: '#ffe0c4', wall: '#2e2218', velvet: '#3a2a1c' },
  { name: 'Kinoplex Azul', led: '#7eb6ff', light: '#c5dcff', wall: '#18243a', velvet: '#1c2c4a' },
  { name: 'Dolby Atmos', led: '#7a96ff', light: '#9aafff', wall: '#161c2a', velvet: '#1a2444' },
  { name: 'Cinematerna', led: '#ffb0c8', light: '#ffd6e4', wall: '#2e1c24', velvet: '#3a2430' },
]

export function roomMood(tags: string[] = []): RoomMood {
  const types = tags.map((tag) => tag.trim()).filter(Boolean)
  const vip = has(types, 'VIP')
  const look = LOOKS.find((item) => has(types, item.name))
  const motion = has(types, 'D-BOX')
  if (!look && !vip) return types.length ? { ...PLAIN, name: types.join(' · ') } : PLAIN
  const base = look ?? { led: '#ffc56a', light: '#ffc27a', wall: '#3a221c', velvet: PLAIN.velvet }
  return {
    name: types.join(' · '),
    light: base.light,
    led: base.led,
    wall: vip ? '#3a221c' : base.wall,
    velvet: base.velvet,
    vipSeats: vip,
    motion,
  }
}

export function seatForm(kind: string, mood: RoomMood): SeatForm {
  if (kind === 'cadeirante') return 'cadeira'
  if (kind === 'obeso') return 'larga'
  if (kind === 'movimento' || mood.motion) return 'dbox'
  if (kind === 'casal' || kind === 'duplo' || kind === 'vip' || (mood.vipSeats && kind === 'comum')) return 'namoradeira'
  return 'poltrona'
}

export function seatFit(kind: string, mood: RoomMood): SeatFit {
  const vip = kind === 'vip' || (mood.vipSeats && (kind === 'comum' || kind === 'casal' || kind === 'duplo'))
  const form = seatForm(kind, mood)
  return { x: 1, y: 1, z: 1, lift: vip ? 0.05 : form === 'dbox' ? 0.08 : 0, color: vip ? VIP_COLOR : undefined }
}

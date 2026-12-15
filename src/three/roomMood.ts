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

const PLAIN: RoomMood = { name: '', light: '#ffbf86', led: '#ffc17f', wall: '#411f27', velvet: '#8e1428', vipSeats: false, motion: false }
const VIP_COLOR = '#c9863a'

export function roomMood(tags: string[] = [], room = ''): RoomMood {
  const text = `${tags.join(' ')} ${room}`
  const vip = /\bvip\b/i.test(text)
  const laser = /laser/i.test(text)
  const dolby = /dolby/i.test(text)
  const motion = /d-?box/i.test(text)
  const xd = /\bxd\b|infinity/i.test(text)
  const three = /\b3d\b/i.test(text)
  const name = [vip && 'VIP', laser && 'Laser', dolby && 'Dolby', motion && 'D-Box', xd && 'XD', three && '3D'].filter(Boolean).join(' · ')
  if (!name) return PLAIN
  const led = laser ? '#5ec8ff' : dolby ? '#7a96ff' : motion ? '#c4a0ff' : xd ? '#ffe2b0' : three ? '#8ef0e0' : '#ffc56a'
  const light = laser ? '#8ec8ff' : dolby ? '#9aafff' : motion ? '#d4c0ff' : xd ? '#fff3df' : three ? '#b8fff0' : '#ffc27a'
  const wall = vip ? '#3a221c' : laser ? '#1a2433' : dolby ? '#161c2a' : motion ? '#241c2e' : three ? '#142826' : PLAIN.wall
  const velvet = laser ? '#1c3048' : dolby ? '#1a2444' : motion ? '#2a2040' : xd ? '#3a3024' : three ? '#163430' : PLAIN.velvet
  return { name, light, led, wall, velvet, vipSeats: vip, motion }
}

export function seatFit(kind: string, mood: RoomMood): SeatFit {
  if (kind === 'cadeirante') return { x: 0.9, y: 0.2, z: 0.7, lift: 0 }
  if (kind === 'obeso') return { x: 1.28, y: 1, z: 1.06, lift: 0 }
  const vip = kind === 'vip' || (mood.vipSeats && (kind === 'comum' || kind === 'casal' || kind === 'duplo'))
  if (vip) return { x: kind === 'casal' || kind === 'duplo' ? 1.2 : 1.12, y: 1.08, z: 1.2, lift: 0.05, color: VIP_COLOR }
  if (kind === 'movimento' || mood.motion) return { x: 1.04, y: 1.05, z: 1.1, lift: 0.1 }
  if (kind === 'casal' || kind === 'duplo') return { x: 1.16, y: 1, z: 1.06, lift: 0 }
  return { x: 1, y: 1, z: 1, lift: 0 }
}

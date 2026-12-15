import type { Session } from '../data/catalog'

const EXCLUSIVE: string[][] = [
  ['Legendado', 'Dublado', 'Nacional'],
  ['Tarde', 'Noite'],
]

export function toggleFilter(active: readonly string[], key: string) {
  if (active.includes(key)) return active.filter((item) => item !== key)
  const group = EXCLUSIVE.find((items) => items.includes(key))
  return [...active.filter((item) => !group?.includes(item)), key]
}

function has(session: Pick<Session, 'tags' | 'room'>, pattern: RegExp) {
  return (session.tags ?? []).some((tag) => pattern.test(tag)) || pattern.test(String(session.room))
}

function matchesOne(session: Pick<Session, 'format' | 'tags' | 'room' | 'time'>, key: string) {
  const hour = Number(session.time.split(':')[0])
  switch (key) {
    case 'Tarde': return hour >= 12 && hour < 18
    case 'Noite': return hour >= 18 || hour < 6
    case 'VIP': return has(session, /\bvip\b/i)
    case '3D': return has(session, /\b3d\b/i)
    case 'Laser': return has(session, /laser/i)
    case 'Dolby': return has(session, /dolby/i)
    case 'XD': return has(session, /\bxd\b/i)
    case 'D-Box': return has(session, /d-?box/i)
    default: return session.format === key
  }
}

export function sessionMatches(session: Pick<Session, 'format' | 'tags' | 'room' | 'time'>, active: readonly string[]) {
  return active.every((key) => matchesOne(session, key))
}

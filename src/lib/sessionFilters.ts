import type { Session } from '../data/catalog'

const LANGUAGE = ['Dublado', 'Legendado', 'Nacional']
const WHEN = ['Tarde', 'Noite']
const EXCLUSIVE: string[][] = [LANGUAGE, WHEN]

const same = (a: string, b: string) => a.localeCompare(b, 'pt-BR', { sensitivity: 'base' }) === 0

export function toggleFilter(active: readonly string[], key: string) {
  if (active.includes(key)) return active.filter((item) => item !== key)
  const group = EXCLUSIVE.find((items) => items.includes(key))
  return [...active.filter((item) => !group?.includes(item)), key]
}

function matchesOne(session: Pick<Session, 'format' | 'tags' | 'time'>, key: string) {
  const hour = Number(session.time.split(':')[0])
  if (key === 'Tarde') return hour >= 12 && hour < 18
  if (key === 'Noite') return hour >= 18 || hour < 6
  return session.format === key || (session.tags ?? []).some((tag) => same(tag, key))
}

export function offeredFilters(sessions: Pick<Session, 'format' | 'tags' | 'time'>[]) {
  const tags = [...new Set(sessions.flatMap((s) => s.tags ?? []))].sort((a, b) => a.localeCompare(b, 'pt-BR'))
  return [...LANGUAGE, ...tags, ...WHEN].filter((key) => sessions.some((s) => sessionMatches(s, [key])))
}

export function sessionMatches(session: Pick<Session, 'format' | 'tags' | 'time'>, active: readonly string[]) {
  return active.every((key) => matchesOne(session, key))
}

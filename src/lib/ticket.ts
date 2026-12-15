import type { SavedTicket } from '../store/account'
import { formatDateShort } from './format'
import { roomLabel } from '../data/catalog'

const locationOf = (ticket: SavedTicket) => [ticket.cinema ?? 'Cinez', roomLabel(ticket.room)].join(' · ')
const details = (ticket: SavedTicket) => `Poltronas ${ticket.seats.join(', ')}. Ingresso de demonstração, sem reserva.`

export async function pinTicket(ticket: SavedTicket) {
  if (!('Notification' in window)) return 'unsupported' as const
  const permission = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission()
  if (permission !== 'granted') return 'denied' as const
  const title = ticket.filmTitle
  const body = [ticket.time, ticket.seats.join(', ')].filter(Boolean).join(' · ')
  const path = `ingresso/${ticket.code}`
  const registration = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : undefined
  if (registration) await registration.showNotification(title, { body, tag: `cinez-${ticket.code}`, data: { path } })
  else new Notification(title, { body, tag: `cinez-${ticket.code}` })
  return 'shown' as const
}

export const shareText = (ticket: SavedTicket) =>
  [ticket.filmTitle, locationOf(ticket), [formatDateShort(ticket.date), ticket.time].filter(Boolean).join(' às '), details(ticket)].join('\n')

const utc = (date: Date) => date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
const escapeText = (value: string) => value.replace(/[\\;,]/g, '\\$&').replace(/\r\n?|\n/g, '\\n')

// Cada linha do iCalendar pode ter até 75 octetos, inclusive o espaço de continuação.
function fold(line: string) {
  const encoder = new TextEncoder()
  let bytes = 0
  let result = ''
  for (const char of line) {
    const length = encoder.encode(char).length
    if (bytes + length > 75) {
      result += '\r\n '
      bytes = 1
    }
    result += char
    bytes += length
  }
  return result
}

export function calendar(ticket: SavedTicket) {
  const start = new Date(`${ticket.date}T${ticket.time?.slice(0, 5)}:00-03:00`)
  if (!Number.isFinite(start.getTime())) return ''
  const end = new Date(start.getTime() + (ticket.duration || 120) * 60_000)
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Cinez//Cinema//PT-BR', 'BEGIN:VEVENT',
    `UID:${ticket.code}@cinez`, `DTSTAMP:${utc(new Date(ticket.purchasedAt))}`,
    `DTSTART:${utc(start)}`, `DTEND:${utc(end)}`,
    `SUMMARY:${escapeText(ticket.filmTitle)} (demonstração)`,
    `LOCATION:${escapeText(locationOf(ticket))}`,
    `DESCRIPTION:${escapeText(details(ticket))}`,
    'END:VEVENT', 'END:VCALENDAR', '',
  ].map(fold).join('\r\n')
}

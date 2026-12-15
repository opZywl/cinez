import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { getSession } from '../data/catalog'
import { brl, formatDayMonth } from '../lib/format'
import type { SavedTicket } from '../store/account'
import { Logo } from './ui'
import { TicketActions } from './TicketActions'
import { BASE_URL } from '../lib/base'

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register(`${BASE_URL}sw.js`).catch((error) => {
    console.error('Não foi possível preparar os ingressos offline.', error)
  })
}

const roomShort = (room: number | string) => {
  const name = String(room).replace(/^sala\s*/i, '').split(/\s+-\s+/)[0]
  return /^\d$/.test(name) ? name.padStart(2, '0') : name
}

export function Ticket({ ticket }: { ticket: SavedTicket }) {
  const { filmTitle, poster, date, time, room, sessionId, seats, code, total, cinema } = ticket
  const [qr, setQr] = useState<string>()
  const format = ticket.format ?? getSession(sessionId)?.format
  useEffect(() => {
    let active = true
    QRCode.toDataURL(`CINEZ:${code}:${sessionId}:${seats.join(',')}`, {
      margin: 4, width: 360, color: { dark: '#211217', light: '#ffffff' },
    }).then((url) => { if (active) setQr(url) })
    return () => { active = false }
  }, [code, sessionId, seats])

  const field = (label: string, value: string) => (
    <div>
      <dt className="text-[.64rem] font-bold tracking-[.14em] text-[#855c46] uppercase">{label}</dt>
      <dd className="mt-0.5 text-lg font-bold tracking-tight text-balance tabular-nums sm:text-xl">{value}</dd>
    </div>
  )

  return (
    <article aria-label={`Ingresso para ${filmTitle}`} className="w-full max-w-[680px]">
      <div className="admission flex flex-col overflow-hidden rounded-2xl bg-[#fff0d5] text-left text-[#2a1719] sm:flex-row">
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2 bg-velvet px-5 py-3 text-fg sm:px-7">
            <Logo className="text-xl" />
            <p className="text-xs font-semibold tracking-wide">{seats.length} {seats.length === 1 ? 'ingresso' : 'ingressos'}</p>
          </div>
          <div className="p-5 sm:px-7 sm:py-6">
            <div className="flex items-center gap-4">
              {poster && <img alt="" src={poster} className="w-14 shrink-0 rounded-md shadow-md sm:w-16" width={64} height={96} onError={(e) => { e.currentTarget.hidden = true }} />}
              <div>
                <h2 className="headline text-[1.55rem] leading-[1.12] font-semibold wrap-anywhere sm:text-3xl">{filmTitle}</h2>
                <p className="mt-2 text-sm text-[#6f5042]">{[cinema, format].filter(Boolean).join(' · ')}</p>
              </div>
            </div>
            <dl className="mt-5 grid grid-cols-[1.15fr_1fr_auto] gap-y-3 border-t border-[#95582d]/25 pt-4">
              {field('Data', formatDayMonth(date))}
              {field('Hora', time || '—')}
              {field('Sala', roomShort(room))}
              <div className="col-span-3">
                {field(seats.length === 1 ? 'Poltrona' : 'Poltronas', seats.join(' · '))}
              </div>
            </dl>
          </div>
        </div>
        <div className="flex shrink-0 items-center justify-evenly gap-2 border-dashed border-[#92664b]/40 bg-[#f6e3c4] max-sm:h-36 max-sm:border-t-2 sm:w-48 sm:flex-col sm:justify-center sm:gap-4 sm:border-l-2">
          <div className="size-28 shrink-0 rounded-lg bg-white sm:size-36">
            {qr && <img src={qr} alt={`QR code do ingresso ${code}`} className="size-full rounded-lg" />}
          </div>
          <div className="text-center">
            <p className="font-mono text-sm font-bold tracking-wider">{code}</p>
            {ticket.ticketPrice ? <p className="mt-1.5 text-xs text-[#6f5042]">Inteira {brl(ticket.ticketPrice)}</p> : null}
            <p className="mt-1.5 text-sm text-[#6f5042]">{brl(total)}</p>
          </div>
        </div>
      </div>
      <TicketActions ticket={ticket} />
    </article>
  )
}

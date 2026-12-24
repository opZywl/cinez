import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { getSession } from '../data/catalog'
import { BASE_URL } from '../lib/base'
import { brl } from '../lib/format'
import type { SavedTicket } from '../store/account'
import { SeatMark } from './Brand'
import { PaperDetails } from './Paper'
import { TicketActions } from './TicketActions'

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register(`${BASE_URL}sw.js`).catch((error) => {
    console.error('Não foi possível preparar os ingressos offline.', error)
  })
}

export function Ticket({ ticket }: { ticket: SavedTicket }) {
  const { filmTitle, still, date, time, room, sessionId, seats, code, total, cinema } = ticket
  const [qr, setQr] = useState<string>()
  const [noStill, setNoStill] = useState(false)
  const format = ticket.format ?? getSession(sessionId)?.format
  useEffect(() => {
    let active = true
    QRCode.toDataURL(`CINEZ:${code}:${sessionId}:${seats.join(',')}`, {
      margin: 3, width: 420, color: { dark: '#141115', light: '#ffffff' },
    }).then((url) => { if (active) setQr(url) })
    return () => { active = false }
  }, [code, sessionId, seats])

  return (
    <article aria-label={`Ingresso para ${filmTitle}`} className="w-full max-w-[56rem] text-left">
      <div data-light="on" className="paper flex flex-col bg-transparent! md:flex-row">
        <div className="paper-sheet tear-bottom md:tear-right min-w-0 flex-1">
          {still && !noStill && <img src={still} alt="" onError={() => setNoStill(true)} className="h-36 w-full object-cover object-[50%_18%] sm:h-44" />}
          <div className="p-6 sm:p-8">
            <h2 className="headline text-[clamp(2.6rem,6.4vw,4.6rem)] uppercase wrap-break-word">{filmTitle}</h2>
            <p className="mt-2 text-lg text-muted">{[cinema, format].filter(Boolean).join(', ')}</p>
            <PaperDetails date={date} time={time} room={room} seats={seats} className="mt-6 sm:gap-x-10" />
          </div>
        </div>
        <div className="paper-stub tear-top md:tear-left flex shrink-0 items-center gap-5 p-6 md:w-64 md:flex-col md:items-stretch md:justify-between">
          <div className="w-36 shrink-0 bg-white md:w-full">
            {qr && <img src={qr} alt={`QR code do ingresso ${code}`} width={420} height={420} className="size-full" />}
          </div>
          <div className="min-w-0">
            <p className="headline text-[2rem] md:text-[2.4rem]">{code}</p>
            <p className="mt-1.5">{seats.length} {seats.length === 1 ? 'ingresso' : 'ingressos'}, {brl(total)}</p>
            {ticket.ticketPrice ? <p>Inteira {brl(ticket.ticketPrice)}</p> : null}
          </div>
          <SeatMark className="size-12 self-end max-md:ml-auto max-sm:hidden [--mark-cushion:var(--color-glow)] [--mark-frame:#fff]" />
        </div>
      </div>
      <TicketActions ticket={ticket} />
    </article>
  )
}

import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { brl, formatDayMonth } from '../lib/format'

interface Props {
  title: string
  date: string
  time: string
  room: number
  sessionId: string
  seats: string[]
  code: string
  total: number
}

export function Ticket({ title, date, time, room, sessionId, seats, code, total }: Props) {
  const [qr, setQr] = useState<string>()
  useEffect(() => {
    QRCode.toDataURL(`CINEZ:${code}:${sessionId}:${seats.join(',')}`, {
      margin: 0,
      width: 220,
      color: { dark: '#111111', light: '#00000000' },
    }).then(setQr)
  }, [code, sessionId, seats])

  const field = (label: string, value: string, big = false) => (
    <div>
      <p className="text-[0.58rem] font-semibold uppercase tracking-[0.18em] text-black/45">{label}</p>
      <p className={`mt-0.5 font-semibold text-black ${big ? 'text-2xl' : 'text-sm'}`}>{value}</p>
    </div>
  )

  return (
    <div className="flex w-full max-w-[560px] overflow-hidden rounded-xl bg-[#f3efe6] text-black print:shadow-none shadow-[0_40px_120px_-20px_rgba(0,0,0,0.9)]">
      <div className="relative flex-1 p-5 sm:p-6">
        <div className="flex items-center justify-between">
          <p className="text-[0.62rem] font-bold tracking-[0.32em]">
            CINEZ <span className="font-medium text-black/40">CINEMA</span>
          </p>
          <p className="text-[0.58rem] font-semibold uppercase tracking-[0.18em] text-black/40">Admite {seats.length}</p>
        </div>
        <p className="mt-4 text-2xl leading-tight font-bold tracking-tight uppercase sm:text-[1.7rem]">{title}</p>
        <div className="mt-4 grid grid-cols-4 gap-3">
          {field('Data', formatDayMonth(date))}
          {field('Hora', time)}
          {field('Sala', String(room), true)}
          {field(seats.length > 1 ? 'Poltronas' : 'Poltrona', seats.join(' '), seats.length <= 2)}
        </div>
        <div className="mt-4 flex items-end justify-between">
          {field('Tipo', 'Reclinável · couro')}
          <span className="-rotate-6 rounded border-2 border-[#b8222b] px-2 py-0.5 text-[0.68rem] font-black tracking-[0.2em] text-[#b8222b]">
            CONFIRMADO
          </span>
          <p className="text-lg font-semibold tabular-nums">{brl(total)}</p>
        </div>
      </div>
      <div className="relative flex w-[132px] shrink-0 flex-col items-center justify-center gap-2 border-l-2 border-dashed border-black/15 p-4 sm:w-[150px]">
        <span className="absolute -top-3 -left-3 h-6 w-6 rounded-full bg-black" />
        <span className="absolute -bottom-3 -left-3 h-6 w-6 rounded-full bg-black" />
        {qr ? <img src={qr} alt={`QR code do ingresso ${code}`} className="h-24 w-24" /> : <div className="h-24 w-24" />}
        <p className="font-mono text-[0.62rem] font-semibold tracking-wider">{code}</p>
      </div>
    </div>
  )
}

import { formatDayMonth } from '../lib/format'

const roomShort = (room: number | string) => {
  const name = String(room).replace(/^sala\s*/i, '').split(/\s+-\s+/)[0]
  return /^\d$/.test(name) ? name.padStart(2, '0') : name
}

export function PaperDetails({ date, time, room, seats, className = '' }: { date: string; time: string; room: number | string; seats: string[]; className?: string }) {
  const cells = [
    ['Data', formatDayMonth(date)],
    ['Hora', time || '—'],
    ['Sala', roomShort(room)],
  ]
  return (
    <dl className={`grid grid-cols-[auto_auto_minmax(0,1fr)] gap-x-7 gap-y-3.5 ${className}`}>
      {cells.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-sm text-muted">{label}</dt>
          <dd className="clock mt-0.5 truncate text-[2.1rem]">{value}</dd>
        </div>
      ))}
      <div className="col-span-3">
        <dt className="text-sm text-muted">{seats.length === 1 ? 'Poltrona' : 'Poltronas'}</dt>
        <dd className="clock mt-0.5 flex flex-wrap gap-x-4 gap-y-1 text-[2.1rem] text-accent">{seats.map((seat) => <span key={seat}>{seat}</span>)}</dd>
      </div>
    </dl>
  )
}

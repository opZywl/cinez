import { Link } from 'react-router'
import { sessionLabel, type Session } from '../data/catalog'
import { brl } from '../lib/format'

interface Props {
  session: Session
  film?: string
  onClick?: () => void
}

export function SessionChip({ session: s, film, onClick }: Props) {
  const caption = [...(s.tags ?? []).slice(0, 2), s.price && brl(s.price)].filter(Boolean).join(' · ')
  const box = 'flex min-w-[5.4rem] flex-col items-center justify-center rounded-[7px] px-3 pt-2 pb-1.5 text-center'
  if (s.soldOut) {
    return (
      <span className={`${box} text-subtle shadow-[inset_0_0_0_1.5px_var(--color-line)]`} title={s.blockMessage || 'Sessão lotada'}>
        <span className="clock text-[1.75rem] line-through decoration-2">{s.time}</span>
        <span className="mt-0.5 text-xs leading-tight">Lotada</span>
      </span>
    )
  }
  return (
    <Link
      viewTransition
      to={`/compra/${s.id}/assentos`}
      onClick={onClick}
      title={[sessionLabel(s), s.midnightMessage].filter(Boolean).join(' · ')}
      aria-label={[film ? `${film} às ${s.time}` : s.time, sessionLabel(s), s.midnightMessage && 'madrugada', s.price && brl(s.price)].filter(Boolean).join(', ')}
      className={`${box} bg-fg text-ink transition-colors duration-150 hover:bg-seat hover:text-white focus-visible:bg-seat focus-visible:text-white`}
    >
      <span className="clock text-[1.75rem]">{s.time}</span>
      {caption && <span className="mt-0.5 text-xs leading-tight">{caption}</span>}
    </Link>
  )
}

export function SessionGroups({ sessions, film, onPick }: { sessions: Session[]; film?: string; onPick?: () => void }) {
  const formats = [...new Set(sessions.map((s) => s.format))]
  return (
    <div className="space-y-4">
      {formats.map((format) => (
        <div key={format} role="group" aria-label={format}>
          <p className="mb-1.5 text-sm font-semibold">{format}</p>
          <div className="flex flex-wrap gap-1.5">
            {sessions.filter((s) => s.format === format).map((s) => <SessionChip key={s.id} session={s} film={film} onClick={onPick} />)}
          </div>
        </div>
      ))}
    </div>
  )
}

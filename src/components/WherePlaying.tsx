import { useQueries } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import { sessionLabel, type Session } from '../data/catalog'
import { scheduleOptions } from '../data/ingresso'
import { DEMO_CINEMA, useCinemas } from '../data/program'
import { isPast } from '../lib/format'
import { useCinemaStore } from '../store/cinema'
import { DayPicker } from './FilmDetails'

const filters = ['Legendado', 'Dublado', '3D', 'VIP', 'Tarde', 'Noite'] as const
type Filter = (typeof filters)[number]
const dayOf = (s: Session) => s.day ?? s.date

function matches(s: Session, filter: Filter) {
  const hour = Number(s.time.split(':')[0])
  switch (filter) {
    case 'Tarde': return hour >= 12 && hour < 18
    case 'Noite': return hour >= 18 || hour < 6
    case 'VIP': return s.tags?.includes('VIP') || /\bvip\b/i.test(String(s.room))
    case '3D': return s.tags?.includes('3D')
    default: return s.format === filter
  }
}

export default function WherePlaying({ filmId, date }: { filmId: string; date?: string }) {
  const cinemas = useCinemas().list.filter((c) => c.id !== DEMO_CINEMA.id)
  const queries = useQueries({ queries: cinemas.map((c) => scheduleOptions(c.id)) })
  const [picked, setPicked] = useState(date)
  const [active, setActive] = useState<Filter[]>([])
  const setCinema = useCinemaStore((s) => s.setCinema)
  const sessions = queries.map(({ data }) => (data?.sessions ?? []).filter((s) => s.filmId === filmId && !isPast(s.date, s.time)))
  const days = [...new Set(sessions.flat().map(dayOf))].sort()
  const day = picked && days.includes(picked) ? picked : days[0]
  function toggle(key: Filter) {
    const exclusive = { Legendado: 'Dublado', Dublado: 'Legendado', Tarde: 'Noite', Noite: 'Tarde' }
    const opposite = key === '3D' || key === 'VIP' ? undefined : exclusive[key]
    setActive((prev) => prev.includes(key) ? prev.filter((f) => f !== key) : [...prev.filter((f) => f !== opposite), key])
  }

  return (
    <section className="mt-6 space-y-4" aria-label="Onde passa">
      <h3 className="eyebrow">Onde passa</h3>
      {day && <DayPicker days={days} value={day} onSelect={setPicked} />}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filtros de sessão">
        {filters.map((key) => (
          <button key={key} aria-pressed={active.includes(key)} onClick={() => toggle(key)}
            className="rounded-full border border-line px-3 py-2 text-sm text-muted hover:border-accent/50 aria-pressed:border-accent aria-pressed:bg-accent/10 aria-pressed:text-accent">
            {key}
          </button>
        ))}
        {!!active.length && <button className="px-2 text-sm text-accent hover:underline" onClick={() => setActive([])}>Limpar filtros</button>}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-live="polite">
        {cinemas.map((cinema, i) => {
          const query = queries[i]
          const times = sessions[i].filter((s) => dayOf(s) === day && active.every((key) => matches(s, key)))
          return (
            <section key={cinema.id} aria-label={cinema.name} className="rounded-2xl border border-line bg-ink/50 p-3">
              <h4 className="font-semibold lg:min-h-12">{cinema.name}</h4>
              <p className="mb-3 text-xs text-subtle">{cinema.city}</p>
              {query.isPending ? <p className="text-sm text-muted">Consultando…</p> : query.isError && !query.data ? (
                <p className="text-sm text-muted">Programação indisponível. <button className="text-accent hover:underline" onClick={() => query.refetch()}>Tentar de novo</button></p>
              ) : !times.length ? <p className="text-sm text-muted">{active.length ? 'Sem sessões com esses filtros.' : 'Sem sessões nesse dia.'}</p> : (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-1">
                  {times.map((s) => s.soldOut ? (
                    <div key={s.id} title={s.blockMessage || 'Sessão lotada'} className="rounded-xl border border-line p-2 opacity-60">
                      <span className="font-semibold text-muted line-through tabular-nums">{s.time}</span>
                      <span className="block text-xs text-muted">Lotada</span>
                    </div>
                  ) : (
                    <Link key={s.id} to={`/compra/${s.id}/assentos`} viewTransition onClick={() => setCinema(cinema.id)}
                      title={s.midnightMessage}
                      className="rounded-xl border border-line bg-elevated p-2 transition hover:border-accent/60 hover:bg-accent/10">
                      <span className="font-semibold text-accent tabular-nums">{s.time}</span>
                      <span className="block text-xs text-muted">{sessionLabel(s)}{s.midnightMessage ? ' · madrugada' : ''}</span>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          )
        })}
      </div>
    </section>
  )
}

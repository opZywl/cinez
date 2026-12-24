import { useQueries } from '@tanstack/react-query'
import { useState } from 'react'
import type { Session } from '../data/catalog'
import { scheduleOptions } from '../data/ingresso'
import { DEMO_CINEMA, useCinemas } from '../data/program'
import { isPast } from '../lib/format'
import { offeredFilters, sessionMatches, toggleFilter } from '../lib/sessionFilters'
import { useCinemaStore } from '../store/cinema'
import { DayPicker } from './DayPicker'
import { SessionGroups } from './SessionChip'
import { Button } from './ui'

const dayOf = (s: Session) => s.day ?? s.date

export default function WherePlaying({ filmId, date }: { filmId: string; date?: string }) {
  const cinemas = useCinemas().list.filter((c) => c.id !== DEMO_CINEMA.id)
  const queries = useQueries({ queries: cinemas.map((c) => scheduleOptions(c.id)) })
  const [picked, setPicked] = useState(date)
  const [active, setActive] = useState<string[]>([])
  const setCinema = useCinemaStore((s) => s.setCinema)
  const sessions = queries.map(({ data }) => (data?.sessions ?? []).filter((s) => s.filmId === filmId && !isPast(s.date, s.time)))
  const days = [...new Set(sessions.flat().map(dayOf))].sort()
  const day = picked && days.includes(picked) ? picked : days[0]
  const offered = offeredFilters(sessions.flat().filter((s) => dayOf(s) === day))

  return (
    <section className="mt-7" aria-label="Onde passa">
      {day && <DayPicker days={days} value={day} onSelect={setPicked} />}
      {!!offered.length && (
        <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Filtros de sessão">
          {offered.map((key) => (
            <button key={key} type="button" className="chip" aria-pressed={active.includes(key)} onClick={() => setActive((prev) => toggleFilter(prev, key))}>{key}</button>
          ))}
          {!!active.length && <Button variant="link" size="sm" className="px-2" onClick={() => setActive([])}>Limpar filtros</Button>}
        </div>
      )}
      <div className="mt-3" aria-live="polite">
        {cinemas.map((cinema, i) => {
          const query = queries[i]
          const times = sessions[i].filter((s) => dayOf(s) === day && sessionMatches(s, active))
          return (
            <section key={cinema.id} aria-label={cinema.name} className="grid gap-x-8 gap-y-4 border-b border-line py-6 md:grid-cols-[minmax(0,17rem)_minmax(0,1fr)]">
              <div>
                <h3 className="headline text-[1.9rem]">{cinema.name}</h3>
                <p className="mt-1.5 text-muted">{cinema.city}</p>
              </div>
              {query.isPending ? <p className="text-muted">Consultando…</p> : query.isError && !query.data ? (
                <p className="text-muted">
                  Programação indisponível
                  {query.errorUpdatedAt ? `, tentativa às ${new Date(query.errorUpdatedAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}` : ''}.{' '}
                  <button type="button" className="font-semibold text-accent underline decoration-2 underline-offset-4 hover:text-fg" onClick={() => query.refetch()}>Tentar de novo</button>
                </p>
              ) : times.length
                ? <SessionGroups sessions={times} onPick={() => setCinema(cinema.id)} />
                : <p className="text-muted">{active.length ? 'Sem sessões com esses filtros.' : 'Sem sessões nesse dia.'}</p>}
            </section>
          )
        })}
      </div>
    </section>
  )
}

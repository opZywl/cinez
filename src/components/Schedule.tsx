import { useState, type ReactNode } from 'react'
import { ArrowRight, ArrowUpRight, ChevronDown, Play, Search, X } from 'lucide-react'
import { Link } from 'react-router'
import { sessionLabel, type Film, type Session } from '../data/catalog'
import { DEMO_CINEMA, type Program } from '../data/program'
import { filmFacts } from '../lib/filmFacts'
import { matchFilm } from '../lib/filmSearch'
import { brl, formatDayMonth, isPast } from '../lib/format'
import { offeredFilters, sessionMatches, toggleFilter } from '../lib/sessionFilters'
import { CinemaPicker } from './CinemaPicker'
import { DayPicker } from './DayPicker'
import { Poster } from './Poster'
import { SessionGroups } from './SessionChip'
import { Button, Section } from './ui'

export interface Selection {
  film: Film
  date?: string
  trailer?: boolean
}

export function Schedule({ program, onSelect }: { program: Program; onSelect: (s: Selection) => void }) {
  const [selected, setSelected] = useState('')
  const [byTime, setByTime] = useState(false)
  const [query, setQuery] = useState('')
  const [filters, setFilters] = useState<string[]>([])
  const { cinema, days, films, status } = program
  const day = days.includes(selected) ? selected : days[0]
  const all = day ? program.sessionsOn(day) : []
  const next = all.filter((s) => !isPast(s.date, s.time) && sessionMatches(s, filters))
  const visible = matchFilm(films, query)
  const ids = new Set(visible.map((film) => film.id))
  const lineup = visible
    .filter((film) => (filters.length ? next : all).some((s) => s.filmId === film.id))
    .map((film) => ({ film, times: next.filter((s) => s.filmId === film.id) }))
  const premiereHits = query.trim().length >= 2 ? matchFilm(program.premieres, query).filter((film) => !ids.has(film.id)) : []
  const offered = offeredFilters(all.filter((s) => !isPast(s.date, s.time)))

  let notice: ReactNode
  if (status === 'loading') notice = <Skeleton label={`Carregando a programação do ${cinema.name}…`} />
  else if (status === 'error') {
    notice = (
      <Notice>
        <p className="headline text-4xl">A programação do {cinema.name} não respondeu.</p>
        {program.failedAt && <p>Última tentativa às {new Date(program.failedAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}.</p>}
        <Button onClick={program.retry}>Tentar de novo</Button>
      </Notice>
    )
  } else if (!day) notice = <Notice><p className="headline text-4xl">Nenhuma sessão programada no {cinema.name} por enquanto.</p></Notice>

  return (
    <Section id="em-cartaz" className="scroll-mt-16 pt-16 pb-20 sm:pt-24 sm:pb-28">
      <Heading program={program} />
      {day && <DayPicker value={day} onSelect={setSelected} days={days} className="mt-9 sm:mt-12" />}
      {status === 'ready' && !!day && (
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Organizar por" className="mr-2 flex rounded-control bg-fg/10 p-1 max-sm:mr-0 max-sm:w-full">
            {[false, true].map((mode) => (
              <button key={String(mode)} type="button" aria-pressed={byTime === mode} onClick={() => setByTime(mode)}
                className="min-h-9 rounded-[6px] px-3.5 text-[.9375rem] transition-colors hover:bg-fg/10 aria-pressed:bg-elevated aria-pressed:font-semibold max-sm:flex-1">
                {mode ? 'Por horário' : 'Por filme'}
              </button>
            ))}
          </div>
          {offered.length > 1 && (
            <div className="no-scrollbar flex gap-2 max-2xl:order-last max-2xl:w-full max-sm:-mx-(--side) max-sm:w-screen max-sm:overflow-x-auto max-sm:px-(--side) max-sm:py-0.5 sm:flex-wrap" role="group" aria-label="Filtros da programação">
              {offered.map((key) => (
                <button key={key} type="button" aria-pressed={filters.includes(key)} aria-label={`Mostrar só ${key}`} onClick={() => setFilters((prev) => toggleFilter(prev, key))} className="chip shrink-0">
                  {key}
                </button>
              ))}
              {!!filters.length && <Button variant="link" size="sm" className="px-2" onClick={() => setFilters([])}>Limpar filtros</Button>}
            </div>
          )}
          <label className="relative ml-auto w-full sm:w-72">
            <span className="sr-only">Buscar filme</span>
            <Search size={18} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-subtle" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar filme" className="field pr-10 pl-10.5" />
            {query && (
              <button type="button" aria-label="Limpar busca" onClick={() => setQuery('')} className="absolute top-1/2 right-1.5 grid size-9 -translate-y-1/2 place-items-center rounded-[6px] hover:bg-fg/10"><X size={17} /></button>
            )}
          </label>
        </div>
      )}
      {!!premiereHits.length && (
        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Estreias encontradas">
          {premiereHits.slice(0, 8).map((film) => (
            <Link key={film.id} to={`/filme/${film.id}`} className="chip">{film.title}{film.premiere ? `, estreia ${formatDayMonth(film.premiere)}` : ''}</Link>
          ))}
        </div>
      )}
      {notice ?? (byTime ? (
        <TimeTable sessions={next.filter((s) => ids.has(s.filmId))} films={visible} />
      ) : (
        <div className="mt-10 grid gap-x-12 gap-y-12 lg:grid-cols-2 2xl:grid-cols-3">
          {lineup.map(({ film, times }) => (
            <article key={film.id} className="grid min-w-0 grid-cols-[7rem_minmax(0,1fr)] grid-rows-[auto_1fr] items-start gap-x-4 sm:grid-cols-[12.5rem_minmax(0,1fr)] sm:gap-x-6">
              <button type="button" aria-label={[`Sobre ${film.title}`, film.rating && `classificação ${film.rating}`].filter(Boolean).join(', ')} className="group relative block w-full sm:row-span-2" onClick={() => onSelect({ film, date: day })}>
                <Poster film={film} sizes="(max-width: 640px) 112px, 200px" className="transition-transform duration-300 ease-glide group-hover:-translate-y-1.5" />
              </button>
              <div className="min-w-0">
                <h3 className="headline text-[2rem] wrap-break-word sm:text-[2.75rem]">
                  <Link to={`/filme/${film.id}`} className="decoration-[.05em] underline-offset-[.1em] hover:underline">{film.title}</Link>
                </h3>
                <p className="mt-2 text-muted">{filmFacts(film, 1).join(', ') || 'Em cartaz'}</p>
                {film.trailer && (
                  <button type="button" onClick={() => onSelect({ film, date: day, trailer: true })} aria-label={`Trailer de ${film.title}`}
                    className="mt-2.5 inline-flex min-h-8 items-center gap-1.5 font-semibold underline decoration-2 underline-offset-4 hover:text-accent">
                    <Play size={14} fill="currentColor" />Trailer
                  </button>
                )}
              </div>
              <div className="mt-4 min-w-0 max-sm:col-span-2">
                {times.length ? <SessionGroups sessions={times} film={film.title} /> : (
                  <Button variant="quiet" size="sm" onClick={() => onSelect({ film })}>Ver outros dias <ArrowRight size={17} /></Button>
                )}
              </div>
            </article>
          ))}
          {!lineup.length && <Notice className="col-span-full"><p className="headline text-4xl">Nenhuma sessão com essa busca.</p></Notice>}
        </div>
      ))}
    </Section>
  )
}

function Heading({ program: { cinema, cinemas } }: { program: Program }) {
  const [picking, setPicking] = useState(false)
  const facts = [cinema.address, cinema.rooms && `${cinema.rooms} salas`, cinema.phone].filter(Boolean)
  return (
    <>
      <h2 className="headline text-[clamp(2.9rem,7vw,7rem)]">
        Em cartaz no{' '}
        {cinemas.length > 1 ? (
          <button type="button" onClick={() => setPicking(true)} aria-haspopup="dialog" aria-label={`${cinema.name}, trocar cinema`}
            className="text-left text-accent underline decoration-[.05em] underline-offset-[.09em] transition-colors hover:text-fg">
            {cinema.name}<ChevronDown aria-hidden strokeWidth={2.6} className="ml-[.08em] inline size-[.62em] align-[-.02em]" />
          </button>
        ) : cinema.name}
      </h2>
      <p className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-1 text-muted">
        {facts.map((fact) => <span key={fact as string}>{fact}</span>)}
        {cinema.url && (
          <a href={cinema.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-fg underline decoration-2 underline-offset-4 hover:text-accent">
            Ver no Ingresso.com <ArrowUpRight size={16} />
          </a>
        )}
        {cinema.id === DEMO_CINEMA.id && cinemas.length > 1 && <span>Filmes e sessões de demonstração</span>}
      </p>
      <CinemaPicker open={picking} onClose={() => setPicking(false)} current={cinema} cinemas={cinemas} />
    </>
  )
}

function TimeTable({ sessions, films }: { sessions: Session[]; films: Film[] }) {
  const byId = new Map(films.map((film) => [film.id, film]))
  if (!sessions.length) return <Notice><p className="headline text-4xl">As sessões deste dia acabaram.</p></Notice>
  return (
    <ul className="mt-8 grid gap-x-12 lg:grid-cols-2 2xl:grid-cols-3">
      {sessions.map((s) => {
        const film = byId.get(s.filmId)!
        const row = 'group grid grid-cols-[5.6rem_minmax(0,1fr)_auto] items-center gap-4 border-b border-line py-3'
        const body = (
          <>
            <span className={`clock text-[2.75rem] ${s.soldOut ? 'line-through decoration-2' : 'group-hover:text-accent'}`}>{s.time}</span>
            <span className="min-w-0">
              <span className="headline block truncate pb-0.5 text-2xl leading-tight text-nowrap!">{film.title}</span>
              <span className="mt-0.5 block truncate text-sm text-muted">{sessionLabel(s)}{s.midnightMessage ? ' · madrugada' : ''}</span>
            </span>
            <span className="text-right font-semibold">{s.soldOut ? 'Lotada' : s.price ? brl(s.price) : <ArrowRight size={20} className="transition-transform group-hover:translate-x-1" />}</span>
          </>
        )
        return (
          <li key={s.id}>
            {s.soldOut
              ? <div className={`${row} text-subtle`} title={s.blockMessage || 'Sessão lotada'}>{body}</div>
              : <Link viewTransition to={`/compra/${s.id}/assentos`} title={s.midnightMessage} className={row}>{body}</Link>}
          </li>
        )
      })}
    </ul>
  )
}

function Notice({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div role="status" className={`mt-10 flex max-w-3xl flex-col items-start gap-4 border-t-2 border-fg pt-8 ${className}`}>{children}</div>
}

function Skeleton({ label }: { label: string }) {
  return (
    <div role="status" className="mt-12 grid gap-x-12 gap-y-12 lg:grid-cols-2">
      <span className="sr-only">{label}</span>
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="grid animate-pulse grid-cols-[7rem_1fr] gap-x-4 sm:grid-cols-[12.5rem_1fr] sm:gap-x-6" aria-hidden>
          <span className="aspect-[2/3] rounded-[4px] bg-fg/12" />
          <span className="space-y-4">
            <span className="block h-10 w-4/5 rounded-[4px] bg-fg/12" />
            <span className="block h-4 w-2/5 rounded-[4px] bg-fg/12" />
            <span className="flex gap-1.5 pt-4">{[0, 1, 2].map((k) => <span key={k} className="h-14 w-[5.4rem] rounded-[7px] bg-fg/12" />)}</span>
          </span>
        </div>
      ))}
    </div>
  )
}

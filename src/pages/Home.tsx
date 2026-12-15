import { useRef, useState, type ReactNode } from 'react'
import { ArrowRight, ArrowUpRight, Armchair, ChevronLeft, ChevronRight, CircleCheck, Clock3, LayoutGrid, MapPin, Play, Popcorn, Search, X } from 'lucide-react'
import { Link } from 'react-router'
import { SNACKS, sessionLabel, sessionTag, type Film } from '../data/catalog'
import type { Cinema } from '../data/cinemas'
import { useStates } from '../data/ingresso'
import { DEMO_CINEMA, useCinema, useProgram, type Program } from '../data/program'
import { snackStep } from '../lib/snacks'
import { useUpcoming } from '../data/tmdb'
import { BASE_URL } from '../lib/base'
import { brl, formatDayMonth, formatDuration, isPast } from '../lib/format'
import { useReveal } from '../lib/useReveal'
import { useCinemaStore } from '../store/cinema'
import { CinemaMap } from '../components/CinemaMap'
import { Marquee } from '../components/Marquee'
import { matchFilm } from '../lib/filmSearch'
import { offeredFilters, sessionMatches, toggleFilter } from '../lib/sessionFilters'
import { DayPicker, FilmDetails } from '../components/FilmDetails'
import { Poster } from '../components/Poster'
import { Scroller } from '../components/Scroller'
import { Button, ButtonLink, Section } from '../components/ui'

interface Selection {
  film: Film
  date?: string
  trailer?: boolean
}

export default function Home() {
  const program = useProgram()
  const [selection, setSelection] = useState<Selection>()
  const { cinema, films } = program
  return (
    <>
      <Marquee
        key={`${cinema.id}-${program.source}`}
        films={films.slice(0, 12)}
        status={program.status}
        place={cinema.id === DEMO_CINEMA.id ? undefined : cinema.name}
        onSelect={(film, trailer) => setSelection({ film, trailer })}
      />
      <Schedule program={program} onSelect={setSelection} />
      <Upcoming films={films} premieres={program.source === 'ingresso' ? program.premieres : undefined} onSelect={setSelection} />
      <Experience />
      {selection && <FilmDetails {...selection} cinemaId={cinema.id} onClose={() => setSelection(undefined)} />}
    </>
  )
}

function CinemaPicker({ current, cinemas }: { current: Cinema; cinemas: Cinema[] }) {
  const setCinema = useCinemaStore((s) => s.setCinema)
  const setCity = useCinemaStore((s) => s.setCity)
  const cityId = useCinemaStore((s) => s.cityId) || current.cityId
  const { data: states } = useStates()
  return (
    <div className="mt-8">
      {!!states?.length && (
        <label className="mb-4 block max-w-xs">
          <span className="sr-only">Cidade</span>
          <select value={cityId} onChange={(e) => setCity(e.target.value)} className="select-themed h-11 w-full rounded-2xl border border-line bg-surface px-4 text-sm">
            {states.map((state) => (
              <optgroup key={state.uf} label={state.name}>
                {state.cities.map((city) => <option key={city.id} value={city.id}>{city.name}</option>)}
              </optgroup>
            ))}
          </select>
        </label>
      )}
      {cinemas.length > 1 && <Scroller
        label="Cinema"
        active={current.id}
        fade={36}
        className="-mx-5 sm:mx-0"
        contentClassName="gap-2.5 px-5 py-1.5 sm:px-0"
      >
        {cinemas.map((c) => (
          <button
            key={c.id}
            aria-pressed={c.id === current.id}
            onClick={() => setCinema(c.id)}
            className="group relative flex w-[11.25rem] shrink-0 flex-col items-start gap-0.5 rounded-2xl border border-line bg-surface px-4 py-3 text-left transition duration-300 ease-apple hover:-translate-y-0.5 hover:border-fg/25 hover:bg-elevated aria-pressed:border-accent/70 aria-pressed:bg-[linear-gradient(150deg,rgb(255_191_105/.14),rgb(255_191_105/.04)_70%)] aria-pressed:shadow-[0_14px_36px_-20px_rgb(255_170_60/.75)] sm:w-[12.5rem] lg:w-auto"
          >
            <span className="flex w-full items-center justify-between gap-2">
              <span className="truncate text-[10.5px] font-semibold tracking-[.14em] text-subtle uppercase transition group-hover:text-muted group-aria-pressed:text-accent">{c.chain}</span>
              <CircleCheck size={15} aria-hidden className="shrink-0 text-accent opacity-0 transition group-aria-pressed:opacity-100" />
            </span>
            <span className="line-clamp-2 min-h-[2.5rem] text-sm leading-5 font-medium">{c.place}</span>
            <span className="flex items-center gap-1 text-xs text-subtle"><MapPin size={11} className="shrink-0" />{c.city}</span>
          </button>
        ))}
      </Scroller>}
      <p className="mt-3 flex min-w-0 items-center gap-2 text-sm text-muted">
        <MapPin size={15} className="shrink-0 text-accent" />
        <span className="truncate">{current.name} · {current.address}{current.rooms ? ` · ${current.rooms} salas` : ''}{current.phone ? ` · ${current.phone}` : ''}</span>
        {current.url && (
          <a href={current.url} target="_blank" rel="noreferrer" className="flex shrink-0 items-center gap-1 text-accent hover:underline">
            Ingresso.com <ArrowUpRight size={14} />
          </a>
        )}
      </p>
      <CinemaMap cinemas={cinemas} activeId={current.id} onSelect={setCinema} />
    </div>
  )
}

function Notice({ children }: { children: ReactNode }) {
  return <div role="status" className="mt-9 flex flex-col items-center gap-5 rounded-3xl border border-line bg-surface/50 px-5 py-14 text-center text-muted">{children}</div>
}

function Schedule({ program, onSelect }: { program: Program; onSelect: (s: Selection) => void }) {
  const [selected, setSelected] = useState('')
  const [byTime, setByTime] = useState(false)
  const [query, setQuery] = useState('')
  const [filters, setFilters] = useState<string[]>([])
  const { cinema, days, films, status } = program
  const day = days.includes(selected) ? selected : days[0]
  const all = day ? program.sessionsOn(day) : []
  const next = all.filter((s) => !isPast(s.date, s.time) && sessionMatches(s, filters))
  const visibleFilms = matchFilm(films, query)
  const filmIds = new Set(visibleFilms.map((film) => film.id))
  const filmById = new Map(visibleFilms.map((f) => [f.id, f]))
  const lineup = visibleFilms
    .filter((film) => (filters.length ? next : all).some((s) => s.filmId === film.id))
    .map((film) => ({ film, times: next.filter((s) => s.filmId === film.id) }))
  const premiereHits = query.trim().length >= 2 ? matchFilm(program.premieres, query).filter((film) => !filmIds.has(film.id)) : []
  const offered = offeredFilters(all.filter((s) => !isPast(s.date, s.time)))
  const sessions = next.filter((s) => filmIds.has(s.filmId)).flatMap((s) => {
    const film = filmById.get(s.filmId)
    return film ? [{ ...s, film }] : []
  })
  let content: ReactNode
  if (status === 'loading') content = <Notice>Carregando a programação do {cinema.name}…</Notice>
  else if (status === 'error') {
    content = (
      <Notice>
        <p>Não conseguimos carregar a programação do {cinema.name} agora.</p>
        <p className="text-sm text-muted">
          {cinema.city}
          {program.failedAt ? ` · tentativa às ${new Date(program.failedAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}` : ''}
        </p>
        <Button variant="accent" onClick={program.retry}>Tentar de novo</Button>
      </Notice>
    )
  } else if (!day) content = <Notice>Nenhuma sessão programada no {cinema.name} por enquanto.</Notice>
  return (
    <Section id="em-cartaz" className="scroll-mt-16 pt-16 pb-20 md:pt-20 md:pb-28">
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div className="shrink-0">
          <h2 className="headline text-4xl sm:text-5xl">Programação</h2>
          <div className="mt-5 flex gap-5 text-sm font-medium text-subtle">
            <button onClick={() => setByTime(false)} aria-pressed={!byTime} className="flex items-center gap-2 hover:text-fg aria-pressed:text-accent"><LayoutGrid size={16} />Por filme</button>
            <button onClick={() => setByTime(true)} aria-pressed={byTime} className="flex items-center gap-2 hover:text-fg aria-pressed:text-accent"><Clock3 size={16} />Por horário</button>
          </div>
        </div>
        {day && <DayPicker value={day} onSelect={setSelected} days={days} />}
      </div>
      <CinemaPicker current={cinema} cinemas={program.cinemas} />
      <div className="mt-5 flex flex-col gap-3">
        <label className="relative max-w-md">
          <span className="sr-only">Buscar filme</span>
          <Search size={16} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-subtle" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar filme ou título original"
            className="h-11 w-full rounded-2xl border border-line bg-surface pr-10 pl-10 text-sm outline-none placeholder:text-subtle focus:border-accent/60"
          />
          {query && <button type="button" aria-label="Limpar busca" onClick={() => setQuery('')} className="absolute top-1/2 right-3 -translate-y-1/2 text-subtle hover:text-fg"><X size={15} /></button>}
        </label>
        {!!offered.length && (
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filtros da programação">
            {offered.map((key) => (
              <button key={key} type="button" aria-pressed={filters.includes(key)} aria-label={`Mostrar só ${key}`} onClick={() => setFilters((prev) => toggleFilter(prev, key))}
                className="rounded-full border border-line px-3 py-1.5 text-sm text-muted hover:border-accent/50 aria-pressed:border-accent aria-pressed:bg-accent/10 aria-pressed:text-accent">
                {key}
              </button>
            ))}
            {!!filters.length && <button type="button" className="px-2 text-sm text-accent hover:underline" onClick={() => setFilters([])}>Limpar filtros</button>}
          </div>
        )}
      </div>
      {!!premiereHits.length && (
        <div className="mt-4 flex flex-wrap gap-2">
          {premiereHits.slice(0, 8).map((film) => (
            <Link key={film.id} to={`/filme/${film.id}`} className="rounded-full border border-line px-3 py-1.5 text-sm hover:border-accent/50">
              {film.title}{film.premiere ? ` · ${formatDayMonth(film.premiere)}` : ''}
            </Link>
          ))}
        </div>
      )}
      {content ?? (byTime ? (
        <div className="mt-9 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {sessions.map((s) => {
            const body = (
              <>
                <Poster film={s.film} bare sizes="70px" className="w-[70px] shrink-0 rounded-none" />
                <div className="min-w-0 flex-1">
                  <h3 className="truncate font-medium">{s.film.title}</h3>
                  <p className="mt-1 truncate text-xs text-muted">{sessionLabel(s)}{s.midnightMessage ? ' · madrugada' : ''}{s.price ? ` · ${brl(s.price)}` : ''}</p>
                </div>
                <span className="text-right text-xl font-semibold tracking-tight text-accent tabular-nums">
                  {s.time}
                  {s.soldOut && <span className="mt-0.5 block text-[10px] font-semibold tracking-wide text-muted">Lotada</span>}
                </span>
              </>
            )
            const className = `group ticket flex items-center gap-4 rounded-2xl bg-surface pr-4 transition [--stub:70px] ${s.soldOut ? 'opacity-60' : 'hover:bg-raised'}`
            return s.soldOut ? (
              <div key={s.id} className={className} title={s.blockMessage || 'Sessão lotada'}>{body}</div>
            ) : (
              <Link viewTransition key={s.id} to={`/compra/${s.id}/assentos`} className={className} title={s.midnightMessage}>{body}</Link>
            )
          })}
          {!sessions.length && <p className="col-span-full py-10 text-center text-muted">As sessões de hoje acabaram. Escolha outro dia.</p>}
        </div>
      ) : (
        <div className="mt-9 grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4 xl:grid-cols-6 xl:gap-x-5">
          {lineup.map(({ film, times }) => (
            <article key={film.id} className="min-w-0">
              <div className="relative">
                <button aria-label={`Sobre ${film.title}`} className="group block w-full" onClick={() => onSelect({ film, date: day })}>
                  <Poster film={film} sizes="(max-width: 640px) 46vw, (max-width: 1024px) 31vw, 235px"
                    className="ring-1 ring-fg/10 transition duration-500 group-hover:-translate-y-1 group-hover:shadow-2xl group-hover:ring-accent/50" />
                </button>
                {film.trailer && (
                  <button onClick={() => onSelect({ film, date: day, trailer: true })} aria-label={`Trailer de ${film.title}`}
                    className="absolute right-2 bottom-2 grid size-9 place-items-center rounded-full border border-fg/25 bg-black/70 backdrop-blur transition hover:text-accent">
                    <Play size={14} fill="currentColor" />
                  </button>
                )}
              </div>
              <h3 className="mt-4 truncate font-semibold tracking-tight" title={film.title}>
                <Link to={`/filme/${film.id}`} className="hover:text-accent">{film.title}</Link>
              </h3>
              <p className="mt-0.5 truncate text-[13px] text-subtle">{[film.genres[0], film.duration && formatDuration(film.duration)].filter(Boolean).join(' · ') || 'Em cartaz'}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {times.map((s) => s.soldOut ? (
                  <span key={s.id} title={s.blockMessage || 'Sessão lotada'} className="flex flex-col items-center rounded-lg border border-line px-2.5 py-1 text-[13px] leading-tight font-medium text-subtle line-through tabular-nums">
                    {s.time}
                    <span className="text-[9.5px] font-semibold tracking-wide no-underline opacity-80">Lotada</span>
                  </span>
                ) : (
                  <Link key={s.id} viewTransition to={`/compra/${s.id}/assentos`} title={[sessionLabel(s), s.midnightMessage].filter(Boolean).join(' · ')}
                    aria-label={`${film.title} às ${s.time}, ${sessionLabel(s)}${s.price ? `, ${brl(s.price)}` : ''}`}
                    className="flex flex-col items-center rounded-lg border border-line bg-elevated px-2.5 py-1 text-[13px] leading-tight font-medium text-accent-soft tabular-nums transition hover:bg-accent hover:text-ink">
                    {s.time}
                    <span className="text-[9.5px] font-semibold tracking-wide opacity-65">{[sessionTag(s), s.price && brl(s.price)].filter(Boolean).join(' · ')}</span>
                  </Link>
                ))}
                {!times.length && <button className="flex items-center gap-1 py-1.5 text-sm text-accent hover:underline" onClick={() => onSelect({ film })}>Outros dias <ArrowRight size={14} /></button>}
              </div>
            </article>
          ))}
          {!lineup.length && <p className="col-span-full py-10 text-center text-muted">Nenhuma sessão com essa busca.</p>}
        </div>
      ))}
    </Section>
  )
}

const sameTitle = (a: Film, b: Film) => a.title.localeCompare(b.title, 'pt-BR', { sensitivity: 'base' }) === 0

function Upcoming({ films, premieres, onSelect }: { films: Film[]; premieres?: Film[]; onSelect: (s: Selection) => void }) {
  const { data } = useUpcoming(premieres === undefined)
  const ref = useRef<HTMLDivElement>(null)
  const source = premieres ?? data
  const next = source?.filter((f) => !films.some((playing) => playing.id === f.id || sameTitle(playing, f)))
  if (!next?.length) return null
  const scroll = (dir: number) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * .8, behavior: 'smooth' })
  return (
    <Section className="pb-24">
      <div className="mb-8 flex items-center justify-between gap-3">
        <h2 className="headline text-3xl sm:text-4xl">Próximas estreias</h2>
        <div className="flex gap-2">
          <button onClick={() => scroll(-1)} className="grid size-10 place-items-center rounded-full border border-line hover:bg-raised" aria-label="Estreias anteriores"><ChevronLeft size={18} /></button>
          <button onClick={() => scroll(1)} className="grid size-10 place-items-center rounded-full border border-line hover:bg-raised" aria-label="Próximas estreias"><ChevronRight size={18} /></button>
        </div>
      </div>
      <div ref={ref} className="no-scrollbar flex snap-x gap-5 overflow-x-auto">
        {next.map((film) => (
          <button key={film.id} className="w-40 shrink-0 snap-start text-left sm:w-44" onClick={() => onSelect({ film })}>
            <Poster film={film} bare />
            <p className="mt-3 truncate text-sm font-medium" title={film.title}>{film.title}</p>
            {(film.premiere || film.releaseDate) && <p className="mt-1 text-xs text-brass">{formatDayMonth(film.premiere || film.releaseDate || '')}</p>}
            {film.presale && <p className="mt-0.5 text-[11px] font-semibold tracking-wide text-accent uppercase">Pré-venda</p>}
          </button>
        ))}
      </div>
    </Section>
  )
}

const views = [['C3', 'Frente'], ['F6', 'Centro'], ['J10', 'Fundo']]

function Experience() {
  const root = useRef<HTMLDivElement>(null)
  const menu = useRef<HTMLDialogElement>(null)
  const [seat, setSeat] = useState('F6')
  const cinema = useCinema()
  const offer = snackStep(cinema.id !== DEMO_CINEMA.id, cinema.bomboniere)
  useReveal(root)
  return (
    <div ref={root} className="lamp border-t border-line bg-surface/40">
      <Section id="a-sala" className="grid scroll-mt-16 items-center gap-8 py-16 md:grid-cols-2 md:gap-16 md:py-24">
        <div data-reveal>
          <p className="eyebrow flex items-center gap-2"><Armchair size={17} />A sala</p>
          <h2 className="headline mt-4 text-4xl sm:text-5xl">A vista da <em className="serif-accent text-accent-soft">sua poltrona.</em></h2>
          <p className="mt-5 max-w-md leading-relaxed text-muted">Compare três lugares antes de escolher. Na compra, explore a sala em 3D e experimente a vista de qualquer uma das 120 poltronas.</p>
          <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Prévia da vista">
            {views.map(([code, label]) => (
              <button key={code} aria-pressed={seat === code} onClick={() => setSeat(code)}
                className="rounded-full border border-line px-3 py-2.5 text-sm transition hover:bg-raised aria-pressed:border-accent/50 aria-pressed:bg-accent/10 aria-pressed:text-accent sm:px-4">
                {label} · {code}
              </button>
            ))}
          </div>
        </div>
        <div data-reveal className="relative aspect-[14/9] overflow-hidden rounded-3xl border border-line bg-ink shadow-2xl">
          {views.map(([code]) => (
            <img key={code} src={`${BASE_URL}vista-${code}.webp`} loading="lazy" alt={`Vista da poltrona ${code} na sala 3D`} aria-hidden={seat !== code}
              className="absolute inset-0 size-full object-cover transition duration-700 aria-hidden:scale-105 aria-hidden:opacity-0" />
          ))}
        </div>
      </Section>
      <Section id="bomboniere" className="grid scroll-mt-16 items-center gap-8 pb-20 md:grid-cols-2 md:gap-16 md:pb-28">
        <div data-reveal className="md:order-2">
          <p className="eyebrow flex items-center gap-2"><Popcorn size={17} />Bomboniere</p>
          <h2 className="headline mt-4 text-4xl sm:text-5xl">Pipoca quentinha, <em className="serif-accent text-accent-soft">sem fila.</em></h2>
          {offer === 'skip' ? (
            <p className="mt-5 max-w-md leading-relaxed text-muted">{cinema.name} não tem bomboniere. A compra segue direto para o pagamento.</p>
          ) : offer === 'counter' ? (
            <>
              <p className="mt-5 max-w-md leading-relaxed text-muted">{cinema.name} tem bomboniere. O cardápio e o preço ficam no balcão — a compra do ingresso não inclui lanche.</p>
              {cinema.url && <a href={cinema.url} target="_blank" rel="noreferrer" className="mt-6 inline-flex items-center gap-2 text-sm text-accent hover:underline">Ver o cinema <ArrowRight size={16} /></a>}
            </>
          ) : (
            <>
              <p className="mt-5 max-w-md leading-relaxed text-muted">Escolha seu combo junto com o ingresso. A gente leva tudo até sua poltrona antes do primeiro trailer.</p>
              <Button variant="ghost" className="mt-6" onClick={() => menu.current?.showModal()}>Ver cardápio <ArrowRight size={16} /></Button>
            </>
          )}
        </div>
        <img data-reveal className="aspect-[14/9] w-full rounded-3xl border border-line object-cover shadow-2xl" src={`${BASE_URL}pipoca.webp`} alt="Pipoca e refrigerante na poltrona de veludo" loading="lazy" />
      </Section>
      {offer === 'menu' && (
        <dialog ref={menu} aria-label="Cardápio da bomboniere" onClick={(e) => { if (e.target === menu.current) menu.current?.close() }}
          className="m-auto max-h-[85dvh] w-[min(92%,520px)] rounded-3xl border border-line bg-surface text-fg backdrop:bg-black/75 backdrop:backdrop-blur-md">
          <div className="px-6 pb-6">
            <div className="sticky top-0 flex items-center justify-between bg-surface py-5">
              <h2 className="headline text-3xl">Bomboniere</h2>
              <button className="grid size-9 place-items-center rounded-full bg-elevated" aria-label="Fechar cardápio" onClick={() => menu.current?.close()}><X size={18} /></button>
            </div>
            <ul className="divide-y divide-dashed divide-line">
              {SNACKS.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-5 py-3 text-sm">
                  <div><p className="font-medium">{s.name}</p><p className="text-subtle">{s.description}</p></div>
                  <span className="shrink-0 text-accent tabular-nums">{brl(s.price)}</span>
                </li>
              ))}
            </ul>
            <ButtonLink className="mt-5 w-full" variant="accent" to="/#em-cartaz" onClick={() => menu.current?.close()}>Escolher filme</ButtonLink>
          </div>
        </dialog>
      )}
    </div>
  )
}

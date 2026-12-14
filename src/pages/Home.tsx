import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { SNACKS, nextDays, nextSession, sessionsFor, type Film, type Session } from '../data/catalog'
import { useNowPlaying, useUpcoming } from '../data/tmdb'
import { brl, formatDayMonth, formatDuration, isPast } from '../lib/format'
import { useReveal } from '../lib/useReveal'
import { MotifArt, Poster } from '../components/Poster'
import { RatingBadge } from '../components/RatingBadge'
import { ButtonLink, Section } from '../components/ui'

const seatsUrl = (sessionId: string) => `/compra/${sessionId}/assentos`

export default function Home() {
  const { data, isLoading } = useNowPlaying()
  const films = data?.films ?? []
  const [trailer, setTrailer] = useState<Film | null>(null)

  return (
    <div>
      {films.length > 0 ? <Featured films={films.slice(0, 5)} onTrailer={setTrailer} /> : <div className="skeleton h-[78svh]" />}

      <NextSessions films={films} loading={isLoading} />

      <Section id="em-cartaz" className="scroll-mt-16 pt-20 pb-8">
        <SectionTitle eyebrow="Em cartaz" title="Todos os filmes desta semana.">
          {data?.source === 'local' && (
            <p className="max-w-xs text-xs text-subtle">Catálogo de demonstração. Configure o TMDB para ver os filmes reais em cartaz.</p>
          )}
        </SectionTitle>
        <div className="mt-10 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {isLoading
            ? Array.from({ length: 6 }, (_, i) => <div key={i} className="skeleton aspect-video rounded-2xl" />)
            : films.map((film) => <FilmCard key={film.id} film={film} onTrailer={setTrailer} />)}
        </div>
      </Section>

      <Upcoming />
      <RoomSection />
      <SnackSection />
      <TrailerModal film={trailer} onClose={() => setTrailer(null)} />
    </div>
  )
}

function SectionTitle({ eyebrow, title, children }: { eyebrow: string; title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h2 className="headline mt-2 text-3xl sm:text-4xl">{title}</h2>
      </div>
      {children}
    </div>
  )
}

const SLIDE_MS = 8000

function Featured({ films, onTrailer }: { films: Film[]; onTrailer: (f: Film) => void }) {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const film = films[index]
  const next = nextSession(film)
  const today = nextDays(1)[0]
  const todaySessions = sessionsFor(film, today).filter((s) => !isPast(s.date, s.time))

  useEffect(() => {
    if (paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = window.setTimeout(() => setIndex((i) => (i + 1) % films.length), SLIDE_MS)
    return () => window.clearTimeout(t)
  }, [index, paused, films.length])

  return (
    <section
      className="grain relative h-[78svh] min-h-[560px] max-h-[820px] overflow-hidden"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-roledescription="carrossel"
      aria-label="Destaques"
    >
      {films.map((f, i) => (
        <div
          key={f.id}
          aria-hidden={i !== index}
          className={`absolute inset-0 transition-opacity duration-[1400ms] ease-apple ${i === index ? 'opacity-100' : 'opacity-0'}`}
        >
          {f.backdrop ? (
            <img
              src={i === index ? (f.backdropHd ?? f.backdrop) : f.backdrop}
              alt=""
              width={1280}
              height={720}
              decoding="async"
              fetchPriority={i === 0 ? 'high' : 'low'}
              loading={i === 0 ? 'eager' : 'lazy'}
              className={`h-full w-full object-cover object-[center_20%] transition-transform duration-[9000ms] ease-linear ${i === index ? 'scale-105' : 'scale-100'}`}
            />
          ) : (
            <MotifArt motif={f.motif ?? 'orb'} palette={f.palette} wide className="h-full w-full" />
          )}
        </div>
      ))}
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-black/30" />
      <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/35 to-transparent" />

      <Section className="relative flex h-full flex-col justify-end pb-14">
        <div key={film.id} className="max-w-xl animate-[fade-up_.9s_var(--ease-apple)_both]">
          <p className="eyebrow text-white/70">Em cartaz{next ? ` · Sala ${next.room}` : ''}</p>
          {film.logo ? (
            <img src={film.logo} alt={film.title} className="mt-4 max-h-28 max-w-[340px] object-contain object-left drop-shadow-[0_4px_24px_rgba(0,0,0,0.6)]" />
          ) : (
            <h1 className="headline mt-3 text-4xl sm:text-5xl">{film.title}</h1>
          )}
          <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-white/75">
            {film.rating && <RatingBadge rating={film.rating} />}
            {film.score ? <span className="font-medium text-accent">★ {film.score.toFixed(1)}</span> : null}
            {film.year && <span>{film.year}</span>}
            {film.duration && <span>· {formatDuration(film.duration)}</span>}
            {film.genres.length > 0 && <span>· {film.genres.slice(0, 2).join(', ')}</span>}
          </div>
          <p className="mt-4 line-clamp-2 text-[0.95rem] leading-relaxed text-white/75">{film.overview}</p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            {next && (
              <ButtonLink to={seatsUrl(next.id)} variant="accent">
                Comprar ingresso
              </ButtonLink>
            )}
            {film.trailer && (
              <button
                onClick={() => onTrailer(film)}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-white/12 px-5 text-[0.95rem] font-medium backdrop-blur-md transition hover:bg-white/20"
              >
                <PlayIcon /> Trailer
              </button>
            )}
            {todaySessions.length > 0 && (
              <div className="flex items-center gap-1.5 sm:ml-2">
                <span className="mr-1 text-xs text-white/50">Hoje</span>
                {todaySessions.slice(0, 3).map((s) => (
                  <Link viewTransition key={s.id} to={seatsUrl(s.id)} className="rounded-full border border-white/20 px-2.5 py-1 text-xs tabular-nums text-white/85 transition hover:border-accent hover:text-accent">
                    {s.time}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="mt-10 hidden gap-3 md:flex md:justify-end" role="tablist" aria-label="Escolher destaque">
          {films.map((f, i) => (
            <button
              key={f.id}
              role="tab"
              aria-selected={i === index}
              aria-label={f.title}
              onClick={() => setIndex(i)}
              className={`group relative aspect-video w-36 overflow-hidden rounded-lg ring-1 transition duration-500 ${
                i === index ? 'ring-white/70' : 'opacity-55 ring-white/10 hover:opacity-90'
              }`}
            >
              {f.backdrop ? <img src={f.backdrop} alt="" loading="lazy" className="h-full w-full object-cover" /> : <MotifArt motif={f.motif ?? 'orb'} palette={f.palette} wide className="h-full w-full" />}
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent px-2 pt-4 pb-1.5 text-left text-[0.68rem] font-medium leading-tight">
                <span className="line-clamp-1">{f.title}</span>
              </span>
              {i === index && (
                <span
                  key={`${index}-${paused}`}
                  className="absolute bottom-0 left-0 h-0.5 bg-accent"
                  style={{ animation: paused ? 'none' : `progress ${SLIDE_MS}ms linear forwards`, width: paused ? '100%' : undefined }}
                />
              )}
            </button>
          ))}
        </div>
      </Section>
    </section>
  )
}

function NextSessions({ films, loading }: { films: Film[]; loading: boolean }) {
  const days = nextDays(2)
  const upcoming: { film: Film; session: Session }[] = []
  for (const d of days) {
    for (const film of films) for (const session of sessionsFor(film, d)) if (!isPast(session.date, session.time)) upcoming.push({ film, session })
    if (upcoming.length >= 10) break
  }
  upcoming.sort((a, b) => (a.session.date + a.session.time).localeCompare(b.session.date + b.session.time))
  const today = days[0]

  return (
    <Section className="pt-16">
      <SectionTitle eyebrow="Próximas sessões" title="Começando em breve." />
      <Rail className="mt-6">
        {loading
          ? Array.from({ length: 5 }, (_, i) => <div key={i} className="skeleton h-[104px] w-[300px] shrink-0 rounded-2xl" />)
          : upcoming.slice(0, 14).map(({ film, session }) => (
              <Link viewTransition
                key={session.id}
                to={seatsUrl(session.id)}
                className="group flex w-[300px] shrink-0 snap-start items-center gap-4 rounded-2xl border border-line bg-surface p-3 pr-4 transition hover:border-white/20 hover:bg-elevated"
              >
                <Backdrop film={film} className="w-28 shrink-0 rounded-lg" />
                <div className="min-w-0 flex-1">
                  <p className="text-2xl font-semibold tabular-nums tracking-tight">
                    {session.time}
                    {session.date !== today && <span className="ml-2 text-xs font-medium text-muted">amanhã</span>}
                  </p>
                  <p className="truncate text-sm font-medium">{film.title}</p>
                  <p className="text-xs text-muted">
                    Sala {session.room} · {session.format}
                  </p>
                </div>
                <span className="text-accent opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100">›</span>
              </Link>
            ))}
      </Rail>
    </Section>
  )
}

function Backdrop({ film, className = '', hd = false }: { film: Film; className?: string; hd?: boolean }) {
  return (
    <div className={`relative aspect-video overflow-hidden bg-elevated ${className}`}>
      {film.backdrop ? (
        <img src={hd ? (film.backdropHd ?? film.backdrop) : film.backdrop} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        <MotifArt motif={film.motif ?? 'orb'} palette={film.palette} wide className="absolute inset-0 h-full w-full" />
      )}
    </div>
  )
}

function FilmCard({ film, onTrailer }: { film: Film; onTrailer: (f: Film) => void }) {
  const next = nextSession(film)
  const today = nextDays(1)[0]
  const todaySessions = sessionsFor(film, today).filter((s) => !isPast(s.date, s.time))
  if (!next) return null
  return (
    <article className="group">
      <div className="relative overflow-hidden rounded-2xl ring-1 ring-white/8 transition duration-700 ease-apple group-hover:shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)] group-hover:ring-white/20">
        <Link viewTransition to={seatsUrl(next.id)} aria-label={`${film.title}: escolher poltrona`} className="block">
          <Backdrop film={film} className="transition duration-[1200ms] ease-apple group-hover:scale-105" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-4">
            {film.logo ? (
              <img src={film.logo} alt={film.title} loading="lazy" className="max-h-14 max-w-[60%] object-contain object-left drop-shadow-[0_2px_12px_rgba(0,0,0,0.7)]" />
            ) : (
              <p className="text-xl font-semibold leading-tight tracking-tight">{film.title}</p>
            )}
          </div>
        </Link>
        {film.rating && <RatingBadge rating={film.rating} className="absolute top-3 right-3" />}
        {film.trailer && (
          <button
            onClick={() => onTrailer(film)}
            aria-label={`Trailer de ${film.title}`}
            className="absolute right-3 bottom-3 flex h-9 items-center gap-1.5 rounded-full bg-black/55 px-3.5 text-xs font-medium text-white opacity-0 backdrop-blur-md transition group-hover:opacity-100 hover:bg-black/80 focus-visible:opacity-100"
          >
            <PlayIcon /> Trailer
          </button>
        )}
      </div>
      <div className="mt-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="line-clamp-1 font-medium">{film.title}</h3>
          <p className="mt-0.5 line-clamp-1 text-sm text-muted">
            {[film.duration && formatDuration(film.duration), film.genres.slice(0, 2).join(', ')].filter(Boolean).join(' · ') || 'Em cartaz'}
          </p>
        </div>
        {film.score ? <span className="shrink-0 text-sm font-medium text-accent">★ {film.score.toFixed(1)}</span> : null}
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {(todaySessions.length ? todaySessions : [next]).slice(0, 5).map((s) => (
          <Link viewTransition
            key={s.id}
            to={seatsUrl(s.id)}
            className="rounded-full border border-white/12 px-2.5 py-1 text-xs tabular-nums text-fg/80 transition hover:border-accent hover:text-accent"
          >
            {s.date === today ? s.time : `${formatDayMonth(s.date)} ${s.time}`}
          </Link>
        ))}
      </div>
    </article>
  )
}

function Upcoming() {
  const { data: all } = useUpcoming()
  const { data: playing } = useNowPlaying()
  const showing = new Set(playing?.films.map((f) => f.id))
  const data = all?.filter((f) => !showing.has(f.id))
  if (!data || data.length === 0) return null
  return (
    <Section className="pt-20">
      <SectionTitle eyebrow="Em breve" title="Próximas estreias." />
      <Rail className="mt-6">
        {data.map((film) => (
          <div key={film.id} className="w-[160px] shrink-0 snap-start sm:w-[180px]">
            <Poster film={film} bare className="opacity-90" />
            <p className="mt-3 line-clamp-1 text-sm font-medium">{film.title}</p>
            {film.releaseDate && <p className="text-xs text-accent">Estreia {formatDayMonth(film.releaseDate)}</p>}
          </div>
        ))}
      </Rail>
    </Section>
  )
}

function Rail({ children, className = '' }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const scroll = (dir: number) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.8, behavior: 'smooth' })
  const arrow = 'absolute top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-line bg-black/70 text-lg backdrop-blur-md transition hover:bg-black md:grid'
  return (
    <div className={`group/rail relative ${className}`}>
      <div ref={ref} className="-mx-5 flex snap-x gap-4 overflow-x-auto scroll-px-5 px-5 pb-2 [scrollbar-width:none] sm:-mx-8 sm:scroll-px-8 sm:px-8 [&::-webkit-scrollbar]:hidden">
        {children}
      </div>
      <button onClick={() => scroll(-1)} aria-label="Anterior" className={`${arrow} -left-5 opacity-0 group-hover/rail:opacity-100`}>
        ‹
      </button>
      <button onClick={() => scroll(1)} aria-label="Próximo" className={`${arrow} -right-5 opacity-0 group-hover/rail:opacity-100`}>
        ›
      </button>
    </div>
  )
}

function TrailerModal({ film, onClose }: { film: Film | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (film && !d.open) d.showModal()
    if (!film && d.open) d.close()
  }, [film])
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className="m-auto w-[min(1100px,calc(100%-2rem))] overflow-visible bg-transparent p-0 backdrop:bg-black/85 backdrop:backdrop-blur-sm open:animate-[dialog-in_.35s_var(--ease-apple)]"
    >
      {film?.trailer && (
        <div>
          <div className="mb-3 flex items-center justify-between text-fg">
            <p className="font-medium">{film.title}</p>
            <button onClick={onClose} aria-label="Fechar trailer" className="grid h-9 w-9 place-items-center rounded-full text-muted hover:bg-white/10 hover:text-fg">
              ✕
            </button>
          </div>
          <div className="aspect-video overflow-hidden rounded-2xl bg-black shadow-2xl">
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${film.trailer}?autoplay=1&rel=0&modestbranding=1`}
              title={`Trailer de ${film.title}`}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              className="h-full w-full"
            />
          </div>
        </div>
      )}
    </dialog>
  )
}

const PlayIcon = () => (
  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden>
    <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" />
  </svg>
)

function RoomSection() {
  const ref = useRef<HTMLElement>(null)
  useReveal(ref)
  return (
    <section ref={ref} id="a-sala" className="mt-24 scroll-mt-12 border-y border-line bg-surface py-24">
      <Section className="grid gap-12 md:grid-cols-[1.1fr_1fr] md:items-center">
        <div>
          <p data-reveal className="eyebrow">A sala</p>
          <h2 data-reveal className="headline mt-3 text-4xl sm:text-5xl">
            Escolha sua poltrona <span className="text-muted">de dentro da sala.</span>
          </h2>
          <p data-reveal className="mt-5 max-w-lg text-lg text-fg/70">
            Na hora de comprar, a sala abre em 3D. Marque suas poltronas, sente em qualquer uma e veja a tela exatamente como vai
            ver na sessão.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-line bg-line">
          {[
            ['120', 'poltronas reclináveis de couro'],
            ['13 m', 'de tela, laser 4K'],
            ['64', 'canais de som imersivo'],
            ['1,4 m', 'entre fileiras'],
          ].map(([big, small], i) => (
            <div key={big} data-reveal={i * 0.08} className="bg-surface p-6 sm:p-8">
              <p className="headline text-3xl text-fg sm:text-4xl">{big}</p>
              <p className="mt-2 text-sm text-muted">{small}</p>
            </div>
          ))}
        </div>
      </Section>
    </section>
  )
}

function SnackSection() {
  const ref = useRef<HTMLDivElement>(null)
  useReveal(ref)
  return (
    <div ref={ref}>
      <Section id="bomboniere" className="scroll-mt-16 py-24">
        <div className="grid items-center gap-12 md:grid-cols-2">
          <div>
            <p data-reveal className="eyebrow">Bomboniere</p>
            <h2 data-reveal className="headline mt-3 text-4xl sm:text-5xl">
              Pipoca feita na hora. <span className="text-muted">Entregue na sua poltrona.</span>
            </h2>
            <p data-reveal className="mt-5 text-lg text-fg/70">
              Adicione combos durante a compra do ingresso e pule a fila. A gente leva até você antes do trailer.
            </p>
          </div>
          <ul data-reveal className="divide-y divide-line rounded-3xl border border-line bg-surface px-7">
            {SNACKS.filter((s) => ['pipoca-g', 'combo-dupla', 'nachos', 'cha'].includes(s.id)).map((s) => (
              <li key={s.id} className="flex items-center justify-between py-5">
                <div>
                  <p className="font-medium">{s.name}</p>
                  <p className="text-sm text-muted">{s.description}</p>
                </div>
                <span className="tabular-nums text-fg/80">{brl(s.price)}</span>
              </li>
            ))}
          </ul>
        </div>
      </Section>
    </div>
  )
}

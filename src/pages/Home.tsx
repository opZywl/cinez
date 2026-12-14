import { useRef, useState } from 'react'
import { ArrowRight, Armchair, ChevronLeft, ChevronRight, Clock3, LayoutGrid, Play, Popcorn, X } from 'lucide-react'
import { Link } from 'react-router'
import { SNACKS, nextDays, sessionsFor, type Film } from '../data/catalog'
import { useNowPlaying, useUpcoming } from '../data/tmdb'
import { BASE_URL } from '../lib/base'
import { brl, formatDayMonth, formatDuration, isPast } from '../lib/format'
import { useReveal } from '../lib/useReveal'
import { Marquee } from '../components/Marquee'
import { DayPicker, FilmDetails } from '../components/FilmDetails'
import { Poster } from '../components/Poster'
import { Button, ButtonLink, Section } from '../components/ui'

interface Selection {
  film: Film
  date?: string
  trailer?: boolean
}

export default function Home() {
  const { data } = useNowPlaying()
  const [selection, setSelection] = useState<Selection>()
  const films = data?.films ?? []
  return (
    <>
      {!!films.length && <Marquee key={data?.source} films={films} onSelect={(film, trailer) => setSelection({ film, trailer })} />}
      <Schedule films={films} onSelect={setSelection} />
      <Upcoming films={films} />
      <Experience />
      {selection && <FilmDetails {...selection} onClose={() => setSelection(undefined)} />}
    </>
  )
}

function Schedule({ films, onSelect }: { films: Film[]; onSelect: (s: Selection) => void }) {
  const [selected, setSelected] = useState('')
  const [byTime, setByTime] = useState(false)
  const days = nextDays(7)
  const day = days.includes(selected) ? selected : days[0]
  const program = films.map((film) => ({
    film, times: sessionsFor(film, day).filter((s) => !isPast(s.date, s.time)),
  }))
  const sessions = program.flatMap(({ film, times }) => times.map((s) => ({ film, ...s })))
    .sort((a, b) => a.time.localeCompare(b.time))
  return (
    <Section id="em-cartaz" className="scroll-mt-16 pt-16 pb-20 md:pt-20 md:pb-28">
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div>
          <h2 className="headline text-4xl sm:text-5xl">Programação</h2>
          <div className="mt-5 flex gap-5 text-sm font-medium text-subtle">
            <button onClick={() => setByTime(false)} aria-pressed={!byTime} className="flex items-center gap-2 hover:text-fg aria-pressed:text-accent"><LayoutGrid size={16} />Por filme</button>
            <button onClick={() => setByTime(true)} aria-pressed={byTime} className="flex items-center gap-2 hover:text-fg aria-pressed:text-accent"><Clock3 size={16} />Por horário</button>
          </div>
        </div>
        <DayPicker value={day} onSelect={setSelected} days={days} />
      </div>
      {byTime ? (
        <div className="mt-9 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {sessions.map((s) => (
            <Link viewTransition key={s.id} to={`/compra/${s.id}/assentos`} className="group ticket flex items-center gap-4 rounded-2xl bg-surface pr-4 transition [--stub:70px] hover:bg-raised">
              <Poster film={s.film} bare sizes="70px" className="w-[70px] shrink-0 rounded-none" />
              <div className="min-w-0 flex-1">
                <h3 className="truncate font-medium">{s.film.title}</h3>
                <p className="mt-1 text-xs text-muted">Sala {s.room} · {s.format}</p>
              </div>
              <span className="text-xl font-semibold tracking-tight text-accent tabular-nums">{s.time}</span>
            </Link>
          ))}
          {!sessions.length && <p className="col-span-full py-10 text-center text-muted">As sessões de hoje acabaram. Escolha outro dia.</p>}
        </div>
      ) : (
        <div className="mt-9 grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4 xl:grid-cols-6 xl:gap-x-5">
          {program.map(({ film, times }) => (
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
              <h3 className="mt-4 truncate font-semibold tracking-tight" title={film.title}>{film.title}</h3>
              <p className="mt-0.5 truncate text-[13px] text-subtle">{[film.genres[0], film.duration && formatDuration(film.duration)].filter(Boolean).join(' · ') || 'Em cartaz'}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {times.map((s) => (
                  <Link key={s.id} viewTransition to={`/compra/${s.id}/assentos`} title={`Sala ${s.room} · ${s.format}`}
                    aria-label={`${film.title} às ${s.time}, sala ${s.room}, ${s.format}`}
                    className="rounded-lg border border-line bg-elevated px-2.5 py-1.5 text-[13px] font-medium text-accent-soft tabular-nums transition hover:bg-accent hover:text-ink">
                    {s.time}
                  </Link>
                ))}
                {!times.length && <button className="flex items-center gap-1 py-1.5 text-sm text-accent hover:underline" onClick={() => onSelect({ film })}>Outros dias <ArrowRight size={14} /></button>}
              </div>
            </article>
          ))}
        </div>
      )}
    </Section>
  )
}

function Upcoming({ films }: { films: Film[] }) {
  const { data } = useUpcoming()
  const ref = useRef<HTMLDivElement>(null)
  const next = data?.filter((f) => !films.some((playing) => playing.id === f.id))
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
      <div ref={ref} className="flex snap-x gap-5 overflow-x-auto [scrollbar-width:none]">
        {next.map((film) => (
          <div key={film.id} className="w-40 shrink-0 snap-start sm:w-44">
            <Poster film={film} bare />
            <p className="mt-3 truncate text-sm font-medium" title={film.title}>{film.title}</p>
            {film.releaseDate && <p className="mt-1 text-xs text-brass">{formatDayMonth(film.releaseDate)}</p>}
          </div>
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
          <p className="mt-5 max-w-md leading-relaxed text-muted">Escolha seu combo junto com o ingresso. A gente leva tudo até sua poltrona antes do primeiro trailer.</p>
          <Button variant="ghost" className="mt-6" onClick={() => menu.current?.showModal()}>Ver cardápio <ArrowRight size={16} /></Button>
        </div>
        <img data-reveal className="aspect-[14/9] w-full rounded-3xl border border-line object-cover shadow-2xl" src={`${BASE_URL}pipoca.webp`} alt="Pipoca e refrigerante na poltrona de veludo" loading="lazy" />
      </Section>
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
    </div>
  )
}

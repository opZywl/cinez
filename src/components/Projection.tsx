import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, Info, Play, X } from 'lucide-react'
import { Link } from 'react-router'
import { sessionLabel, sessionTag, stillOf, type Film, type Session } from '../data/catalog'
import { DEMO_CINEMA, type Program } from '../data/program'
import { filmFacts } from '../lib/filmFacts'
import { brl, dayLabel, formatDateLong, isPast } from '../lib/format'
import { useCinemaStore } from '../store/cinema'
import { Auditorium, ChairShape, EmptyChair, Leader } from './Auditorium'
import { MotifArt } from './Poster'
import { RatingBadge } from './RatingBadge'
import { Trailer } from './Trailer'
import { Button } from './ui'
import './projection.css'

const CHAIRS = 6
const SIDE_CHAIRS = 8
const wrap = (index: number, count: number) => ((index % count) + count) % count
const fitOf = (title: string) => (title.length <= 28 ? 1 : title.length <= 40 ? 0.82 : 0.64)

function nextShow(program: Program, film: Film) {
  for (const day of program.days) {
    const times = program.sessionsOn(day).filter((s) => s.filmId === film.id && !s.soldOut && !isPast(s.date, s.time))
    if (times.length) return { day, times }
  }
}

export function Projection({ program, film: only, onSelect }: { program: Program; film?: Film; onSelect?: (film: Film) => void }) {
  const films = only ? [only] : program.films.slice(0, 12)
  const [index, setIndex] = useState(0)
  const [watching, setWatching] = useState(false)
  const touch = useRef<[number, number]>(undefined)
  const count = films.length
  const current = count ? wrap(index, count) : 0
  const film = films[current]
  const { cinema } = program
  const heading = only ? null : <h1 className="sr-only">Cinez: filmes em cartaz no {cinema.name}</h1>
  const Title = only ? 'h1' : 'h2'
  const neighbors = count > 1 ? [stillOf(films[wrap(current + 1, count)]), stillOf(films[wrap(current - 1, count)])].filter(Boolean).join('\n') : ''

  useEffect(() => {
    if (!neighbors) return
    const timer = window.setTimeout(() => neighbors.split('\n').forEach((src) => { new Image().src = src }), 900)
    return () => window.clearTimeout(timer)
  }, [neighbors])

  if (!film) return <Auditorium aria-label="Filmes em destaque" aria-busy={program.status === 'loading'} screen={<Idle program={program} />}>{heading}</Auditorium>

  const move = (delta: number) => {
    setWatching(false)
    setIndex(wrap(current + delta, count))
  }
  const show = nextShow(program, film)
  const soldOut = !show && program.days.some((day) => program.sessionsOn(day).some((s) => s.filmId === film.id && s.soldOut))
  const still = stillOf(film) ?? film.poster
  const place = cinema.id === DEMO_CINEMA.id ? 'na sala de demonstração' : `no ${cinema.name}`

  return (
    <Auditorium
      still={still}
      focus={film.focus}
      glow={film.palette[1]}
      aria-label={only ? film.title : 'Filmes em destaque'}
      aria-roledescription={only ? undefined : 'carrossel'}
      onKeyDown={(event) => {
        if (count < 2 || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return
        event.preventDefault()
        move(event.key === 'ArrowLeft' ? -1 : 1)
      }}
      onTouchStart={(event) => {
        const { clientX, clientY } = event.touches[0]
        const own = event.touches.length > 1 || (event.target as Element).closest('.chair-row')
        touch.current = own ? undefined : [clientX, clientY]
      }}
      onTouchEnd={(event) => {
        const start = touch.current
        touch.current = undefined
        if (!start || count < 2) return
        const { clientX, clientY } = event.changedTouches[0]
        const across = start[0] - clientX
        if (Math.abs(across) > Math.max(48, 2 * Math.abs(start[1] - clientY))) move(Math.sign(across))
      }}
      screen={watching && film.trailer ? <Trailer film={film} className="absolute inset-0 size-full" /> : (
        <>
          {!still && <MotifArt wide motif={film.motif ?? 'orb'} palette={film.palette} className="absolute inset-0 size-full" />}
          <div className="projection-scrim" />
          <span key={film.id} className="cue" aria-hidden />
        </>
      )}
      rows={<Chairs film={film} times={show?.times} more={only ? '#sessoes' : '/#em-cartaz'} />}
    >
      {heading}
      {watching ? (
        <Button variant="film" className="z-1 m-3 self-end justify-self-end [grid-area:2/2] max-sm:[grid-area:2/1/3/-1]" onClick={() => setWatching(false)}><X size={18} />Fechar trailer</Button>
      ) : (
        <div className="projection-card">
          <div key={film.id} className="enter min-w-0" aria-live="polite" aria-atomic="true">
            <Title className="projection-title headline" style={{ '--fit': fitOf(film.title) } as CSSProperties}>{film.title}</Title>
            <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 font-medium">
              {film.rating && <RatingBadge rating={film.rating} />}
              {filmFacts(film, 1).map((fact) => <span key={fact}>{fact}</span>)}
              {film.director && <span className="max-md:hidden">Direção de {film.director}</span>}
            </p>
          </div>
          <div className="flex shrink-0 gap-2">
            {film.trailer && <Button variant="film" onClick={() => setWatching(true)}><Play size={16} fill="currentColor" />Trailer</Button>}
            {onSelect && <Button variant="film" onClick={() => onSelect(film)}><Info size={18} /><span className={film.trailer ? 'max-xl:sr-only max-sm:not-sr-only' : ''}>Sobre<span className="max-sm:sr-only"> o filme</span></span></Button>}
            {count > 1 && (
              <>
                <Button variant="film" size="icon" className="max-sm:ml-auto" aria-label="Filme anterior" onClick={() => move(-1)}><ArrowLeft size={19} /></Button>
                <Button variant="film" size="icon" aria-label="Próximo filme" onClick={() => move(1)}><ArrowRight size={19} /></Button>
              </>
            )}
          </div>
        </div>
      )}
      <p className="projection-day font-medium">
        {show ? dayName(show.day) : soldOut ? 'Sessões esgotadas' : 'Sem sessões'} {place}
      </p>
    </Auditorium>
  )
}

function dayName(day: string) {
  const label = dayLabel(day)
  const long = formatDateLong(day)
  return label === 'Hoje' || label === 'Amanhã' ? label : long.charAt(0).toUpperCase() + long.slice(1)
}

function Chairs({ film, times = [], more }: { film: Film; times?: Session[]; more: string }) {
  const shown = times.length > CHAIRS ? times.slice(0, CHAIRS - 1) : times
  const rest = times.length - shown.length
  const empty = (side: string) => Array.from({ length: SIDE_CHAIRS }, (_, i) => <EmptyChair key={`${side}${i}`} />)
  return (
    <div className="chair-row chair-row-front" role="group" aria-label={`Próximas sessões de ${film.title}`}>
      {empty('a')}
      {shown.map((s, i) => (
        <Link
          key={s.id}
          viewTransition
          to={`/compra/${s.id}/assentos`}
          className="chair"
          data-next={i === 0 || undefined}
          title={[sessionLabel(s), s.midnightMessage].filter(Boolean).join(' · ')}
          aria-label={[`${s.time} ${sessionTag(s)}`, film.title, sessionLabel(s), s.price && brl(s.price)].filter(Boolean).join(', ')}
        >
          <ChairShape />
          <span className="chair-text">
            <span className="clock text-[length:calc(var(--chair-width)*.285)]">{s.time}</span>{' '}
            <span className="text-[length:clamp(.75rem,calc(var(--chair-width)*.092),.875rem)] leading-none font-semibold">{sessionTag(s)}</span>
          </span>
        </Link>
      ))}
      {rest > 0 && (
        <Link to={more} className="chair" aria-label={`+${rest} horários de ${film.title}`}>
          <ChairShape />
          <span className="chair-text">
            <span className="clock text-[length:calc(var(--chair-width)*.285)]">+{rest}</span>{' '}
            <span className="text-[length:clamp(.75rem,calc(var(--chair-width)*.092),.875rem)] leading-none font-semibold">horários</span>
          </span>
        </Link>
      )}
      {empty('b')}
    </div>
  )
}

function Idle({ program }: { program: Program }) {
  const setCinema = useCinemaStore((s) => s.setCinema)
  if (program.status === 'loading') return <Leader label={`Carregando a programação do ${program.cinema.name}`} />
  let text: ReactNode = 'Nenhum filme em cartaz por aqui no momento.'
  if (program.status === 'error') text = `A programação do ${program.cinema.name} não respondeu.`
  return (
    <div className="absolute inset-0 grid place-items-center bg-[#26222a] px-6 text-center">
      <div role="status">
        <p className="headline text-4xl sm:text-6xl">{text}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {program.status === 'error' && <Button onClick={program.retry}>Tentar de novo</Button>}
          {program.cinema.id !== DEMO_CINEMA.id && <Button variant="quiet" onClick={() => setCinema(DEMO_CINEMA.id)}>Abrir a sala de demonstração</Button>}
        </div>
      </div>
    </div>
  )
}

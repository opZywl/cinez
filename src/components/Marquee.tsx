import { useRef, useState, type CSSProperties } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight, Play, Ticket } from 'lucide-react'
import type { Film } from '../data/catalog'
import { BASE_URL } from '../lib/base'
import { Poster } from './Poster'
import { FilmMeta } from './FilmDetails'
import { Button, ButtonLink } from './ui'
import './marquee.css'

interface Props {
  films: Film[]
  status?: 'loading' | 'ready' | 'error'
  place?: string
  onSelect: (film: Film, trailer?: boolean) => void
}

function wrap(index: number, count: number) {
  return ((index % count) + count) % count
}

const EMPTY = {
  loading: 'Carregando os filmes em cartaz…',
  error: 'Não conseguimos carregar os filmes agora.',
  ready: 'Nenhum filme em cartaz no momento.',
}

export function Marquee({ films, status = 'ready', place, onSelect }: Props) {
  const [index, setIndex] = useState(0)
  const start = useRef<number | null>(null)
  const drag = useRef(false)
  const count = films.length
  const current = count ? wrap(index, count) : 0
  const active = films[current]
  const move = (delta: number) => setIndex(wrap(current + delta, count))
  const heading = (
    <>
      <img className="marquee-room" src={`${BASE_URL}sala.webp`} alt="" fetchPriority="high" />
      <div className="enter">
        <p className="marquee-tag">{place ? `Em cartaz no ${place}` : 'Em cartaz'}</p>
        <h1 className="headline mt-3 text-balance">Hoje é dia de <em className="serif-accent text-accent">cinema.</em></h1>
      </div>
    </>
  )

  if (!active) {
    return (
      <section className="marquee" aria-label="Filmes em destaque" aria-busy={status === 'loading'}>
        {heading}
        <div className="marquee-stage grid place-items-center">
          <p role="status" className="text-sm text-muted">{EMPTY[status]}</p>
        </div>
      </section>
    )
  }

  return (
    <section
      className="marquee"
      aria-label="Filmes em destaque"
      aria-roledescription="carrossel"
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault()
          move(e.key === 'ArrowLeft' ? -1 : 1)
        }
      }}
    >
      {heading}
      <div className="marquee-stage enter-1">
        <div
          className="absolute inset-0 touch-pan-y select-none"
          onPointerDown={(e) => {
            if (!e.isPrimary || e.button !== 0) return
            start.current = e.clientX
            drag.current = false
          }}
          onPointerMove={(e) => {
            if (!e.isPrimary || start.current === null || !e.buttons) return
            const distance = e.clientX - start.current
            if (Math.abs(distance) < 7 && !drag.current) return
            drag.current = true
            e.currentTarget.setPointerCapture(e.pointerId)
            e.currentTarget.style.translate = `${Math.max(-85, Math.min(85, distance * 0.5))}px 0`
          }}
          onPointerCancel={(e) => {
            start.current = null
            e.currentTarget.style.translate = ''
          }}
          onPointerUp={(e) => {
            if (!e.isPrimary || start.current === null) return
            const delta = start.current - e.clientX
            if (Math.abs(delta) > 24) move(Math.sign(delta))
            start.current = null
            e.currentTarget.style.translate = ''
          }}
          onClickCapture={(e) => {
            if (drag.current && e.detail) e.stopPropagation()
          }}
        >
          {films.map((film, i) => {
            const offset = wrap(i - current + Math.floor(count / 2), count) - Math.floor(count / 2)
            const distance = Math.abs(offset)
            const hidden = distance > 2
            return (
              <button
                key={film.id}
                className="marquee-poster"
                style={{ '--offset': Math.max(-3, Math.min(3, offset)), '--distance': Math.min(3, distance) } as CSSProperties}
                aria-hidden={hidden}
                tabIndex={distance === 0 ? 0 : -1}
                aria-label={offset ? `Destacar ${film.title}` : `Ver sessões de ${film.title}`}
                onClick={() => offset ? setIndex(i) : onSelect(film)}
              >
                <Poster film={film} bare priority={!offset} sizes="(max-width: 640px) 48vw, 250px" />
              </button>
            )
          })}
        </div>
        {count > 1 && (
          <>
            <button className="marquee-arrow left-0" aria-label="Filme anterior" onClick={() => move(-1)}><ChevronLeft /></button>
            <button className="marquee-arrow right-0" aria-label="Próximo filme" onClick={() => move(1)}><ChevronRight /></button>
          </>
        )}
      </div>
      <div className="marquee-info enter-2">
        <div aria-live="polite" aria-atomic="true">
          <div key={active.id} className="animate-[fade-up_.4s_var(--ease-apple)_both]">
            <h2 className="truncate text-[1.375rem] font-semibold tracking-[-.035em] md:text-[1.7rem]" title={active.title}>{active.title}</h2>
            <FilmMeta film={active} compact />
          </div>
        </div>
        <div className="mt-5 flex justify-center gap-2.5 sm:gap-3">
          <Button variant="accent" size="lg" onClick={() => onSelect(active)}><Ticket size={18} />Ver sessões</Button>
          {active.trailer ? (
            <Button size="lg" variant="ghost" onClick={() => onSelect(active, true)}><Play size={15} fill="currentColor" />Trailer</Button>
          ) : (
            <ButtonLink size="lg" variant="ghost" to="/#em-cartaz"><CalendarDays size={17} />Programação</ButtonLink>
          )}
        </div>
        {count > 1 && (
          <div className="mt-4 flex justify-center" role="group" aria-label="Escolher destaque">
            {films.map((film, i) => (
              <button key={film.id} aria-label={film.title} aria-pressed={current === i} className="group grid h-8 place-items-center px-1.5" onClick={() => setIndex(i)}>
                <span className="h-1.5 w-1.5 rounded-full bg-fg/35 transition-all group-hover:bg-fg group-aria-pressed:w-5 group-aria-pressed:bg-accent" />
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

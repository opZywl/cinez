import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { ArrowUpRight, Play, Star, X } from 'lucide-react'
import { Link } from 'react-router'
import { sessionLabel, type Film } from '../data/catalog'
import { useFilmSessions } from '../data/program'
import { brl, dayLabel, dayNumber, formatDuration, isPast } from '../lib/format'
import { Poster } from './Poster'
import { Scroller } from './Scroller'
import { RatingBadge } from './RatingBadge'
import { Button, ButtonLink } from './ui'

const WherePlaying = lazy(() => import('./WherePlaying'))

export function FilmMeta({ film, compact = false }: { film: Film; compact?: boolean }) {
  return (
    <div className={`mt-2 flex flex-wrap items-center gap-2.5 text-sm text-muted ${compact ? 'justify-center' : ''}`}>
      {film.rating && <RatingBadge rating={film.rating} />}
      {film.score ? <span className="flex items-center gap-1 font-semibold text-accent"><Star size={14} fill="currentColor" />{film.score.toFixed(1)}</span> : null}
      {[film.genres.slice(0, compact ? 1 : 2).join(', '), film.duration && formatDuration(film.duration), film.year].filter(Boolean).map((s, i) => (
        <span key={s} className={i ? 'before:mr-2.5 before:text-subtle before:content-["·"]' : ''}>{s}</span>
      ))}
    </div>
  )
}

export function DayPicker({ value, onSelect, days }: { value: string; onSelect: (day: string) => void; days: string[] }) {
  return (
    <Scroller label="Dia da sessão" active={value} className="rounded-2xl border border-line bg-surface p-1.5" contentClassName="gap-1">
      {days.map((day) => (
        <button
          key={day}
          aria-pressed={day === value}
          onClick={() => onSelect(day)}
          className="flex min-w-14 flex-1 flex-col items-center gap-0.5 rounded-xl px-2 py-2 text-xs text-muted capitalize transition hover:bg-fg/5 hover:text-fg aria-pressed:bg-accent aria-pressed:font-medium aria-pressed:text-ink aria-pressed:shadow-[0_6px_20px_-8px_rgb(255_170_60/.65)] sm:min-w-16"
        >
          {dayLabel(day)}
          <span className="text-base leading-tight font-semibold tabular-nums">{dayNumber(day)}</span>
        </button>
      ))}
    </Scroller>
  )
}

interface DetailsProps {
  film: Film
  date?: string
  trailer?: boolean
  inRoom?: boolean
  cinemaId?: string
  onClose: () => void
}

export function FilmDetails({ film, date, trailer, inRoom, cinemaId, onClose }: DetailsProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const program = useFilmSessions(film, cinemaId)
  const [picked, setDay] = useState(date)
  const day = picked && program.days.includes(picked) ? picked : program.days[0]
  const [watching, setWatching] = useState(trailer)
  const [compare, setCompare] = useState(false)
  const scene = film.backdropHd ?? film.screen
  const times = day ? program.on(day).filter((s) => !isPast(s.date, s.time)) : []

  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  return (
    <dialog
      ref={dialog}
      aria-label={`Sobre ${film.title}`}
      onClose={onClose}
      onClick={(e) => { if (e.target === dialog.current) onClose() }}
      className={`m-auto max-h-[90dvh] ${compare ? 'w-[min(94%,1060px)]' : 'w-[min(94%,780px)]'} rounded-3xl border border-line bg-surface text-fg shadow-2xl backdrop:bg-black/75 backdrop:backdrop-blur-md open:animate-[dialog-in_.35s_var(--ease-apple)]`}
    >
      <div className="relative">
        <button onClick={onClose} aria-label="Fechar" className="absolute top-3 right-3 z-10 grid size-10 place-items-center rounded-full border border-fg/20 bg-ink/85 hover:text-accent"><X size={19} /></button>
        {compare ? (
          <div className="lamp p-5 sm:p-8">
            <Button variant="link" size="sm" className="mb-3 px-0" onClick={() => setCompare(false)}>← Voltar ao filme</Button>
            <h2 className="headline pr-8 text-3xl sm:text-4xl">{film.title}</h2>
            <Suspense fallback={<p role="status" className="mt-6">Consultando cinemas…</p>}>
              <WherePlaying filmId={film.id} date={day} />
            </Suspense>
          </div>
        ) : <>
          {watching && film.trailer ? (
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${film.trailer}?autoplay=1&rel=0`}
              title={`Trailer de ${film.title}`}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              className="aspect-video w-full bg-black"
            />
          ) : scene && (
            <div className="relative">
              <img src={scene} alt="" className="aspect-[2.7] w-full object-cover object-[center_30%]" />
              <div className="absolute inset-0 bg-gradient-to-t from-surface to-transparent" />
            </div>
          )}
          <div className="lamp p-5 sm:p-8">
            <div className="flex flex-col items-start gap-5 sm:flex-row sm:gap-7">
              {!scene && !watching && <Poster film={film} bare className="w-28 shrink-0 shadow-xl sm:w-44" />}
              <div>
                <h2 className="headline pr-8 text-3xl sm:text-4xl">{film.title}</h2>
                {film.originalTitle && <p className="mt-1 text-sm text-subtle">{film.originalTitle}</p>}
                <FilmMeta film={film} />
                {(film.country || film.distributor || film.presale || film.reexhibition) && (
                  <p className="mt-2 text-sm text-subtle">{[film.presale && 'Pré-venda', film.reexhibition && 'Reexibição', film.country, film.distributor].filter(Boolean).join(' · ')}</p>
                )}
                {film.tagline && <p className="serif-accent mt-5 text-lg text-accent-soft">{film.tagline}</p>}
                <p className="mt-3 text-sm leading-relaxed text-muted">{film.overview}</p>
                {film.ratingNote && <p className="mt-2 text-sm text-muted">{film.ratingNote}</p>}
                {film.director && <p className="mt-3 text-sm"><span className="mr-2 text-subtle">Direção</span>{film.director}</p>}
                {!!film.cast.length && <p className="mt-1 text-sm"><span className="mr-2 text-subtle">Elenco</span>{film.cast.join(', ')}</p>}
                {film.trailer && <Button variant="ghost" size="sm" className="mt-4" onClick={() => setWatching(!watching)}>
                  <Play size={14} />{watching ? 'Fechar trailer' : 'Assistir ao trailer'}
                </Button>}
              </div>
            </div>
            {!inRoom && (
              <div className="mt-7 border-t border-line pt-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-lg font-semibold">Escolha sua sessão</h3>
                  <div className="flex flex-wrap gap-2">
                    <ButtonLink to={`/filme/${film.id}`} variant="ghost" size="sm">Página do filme</ButtonLink>
                    {film.id.startsWith('ig-') && <Button variant="ghost" size="sm" onClick={() => {
                      setCompare(true)
                      dialog.current?.scrollTo(0, 0)
                    }}>Onde passa</Button>}
                  </div>
                </div>
                {day ? (
                  <>
                    <DayPicker days={program.days} value={day} onSelect={setDay} />
                    <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {times.map((s) => s.soldOut ? (
                        <div key={s.id} title={s.blockMessage || 'Sessão lotada'} className="min-w-0 rounded-xl border border-line bg-raised p-3 opacity-60">
                          <span className="flex items-center justify-between text-lg font-semibold text-muted line-through">{s.time}</span>
                          <span className="block text-xs text-muted">Lotada · {sessionLabel(s)}</span>
                        </div>
                      ) : (
                        <Link key={s.id} viewTransition to={`/compra/${s.id}/assentos`} title={s.midnightMessage} className="group min-w-0 rounded-xl border border-line bg-raised p-3 transition hover:border-accent/60 hover:bg-accent/10">
                          <span className="flex items-center justify-between text-lg font-semibold text-accent">{s.time}{s.price ? <span className="text-xs font-medium">{brl(s.price)}</span> : <ArrowUpRight size={16} />}</span>
                          <span className="block text-xs text-muted">{sessionLabel(s)}{s.midnightMessage ? ' · madrugada' : ''}</span>
                        </Link>
                      ))}
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-muted">Sem próximas sessões deste filme por aqui.</p>
                )}
              </div>
            )}
          </div>
        </>}
      </div>
    </dialog>
  )
}

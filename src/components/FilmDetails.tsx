import { lazy, Suspense, useState } from 'react'
import { ArrowLeft, MapPin, Play, X } from 'lucide-react'
import { stillOf, type Film } from '../data/catalog'
import { useFilmSessions } from '../data/program'
import { isPast } from '../lib/format'
import { DayPicker } from './DayPicker'
import { FilmCredits, FilmMeta } from './FilmMeta'
import { Poster } from './Poster'
import { SessionGroups } from './SessionChip'
import { Trailer } from './Trailer'
import { Button, ButtonLink, CloseButton, Dialog } from './ui'

const WherePlaying = lazy(() => import('./WherePlaying'))

interface DetailsProps {
  film: Film
  date?: string
  trailer?: boolean
  inRoom?: boolean
  cinemaId?: string
  onClose: () => void
}

export function FilmDetails({ film, date, trailer, inRoom, cinemaId, onClose }: DetailsProps) {
  const program = useFilmSessions(film, cinemaId)
  const [picked, setDay] = useState(date)
  const [watching, setWatching] = useState(!!trailer && !!film.trailer)
  const [compare, setCompare] = useState(false)
  const day = picked && program.days.includes(picked) ? picked : program.days[0]
  const times = day ? program.on(day).filter((s) => !isPast(s.date, s.time)) : []
  const still = stillOf(film)

  return (
    <Dialog open onClose={onClose} aria-label={`Sobre ${film.title}`} className={`max-h-[92dvh] w-[min(96vw,1040px)] overflow-x-hidden overflow-y-auto ${compare ? 'min-h-[70dvh]' : ''}`}>
      <CloseButton className="sticky top-4 z-20 mt-4 mr-4 -mb-15 ml-auto bg-elevated! hover:bg-fg!" onClick={onClose} />
      {compare ? (
        <div className="p-5 pt-6 sm:p-9">
          <Button variant="link" size="sm" className="px-0" onClick={() => setCompare(false)}><ArrowLeft size={17} />Voltar ao filme</Button>
          <h2 className="headline mt-3 max-w-[calc(100%-3.5rem)] text-[clamp(2.6rem,6vw,4.4rem)]">{film.title}</h2>
          <Suspense fallback={<p role="status" className="mt-8 text-muted">Consultando cinemas…</p>}>
            <WherePlaying filmId={film.id} date={day} />
          </Suspense>
        </div>
      ) : (
        <>
          {(watching || still) && (
            <div className={`relative aspect-video overflow-hidden bg-carbon ${watching ? '' : 'sm:aspect-[2.8]'}`}>
              {watching ? <Trailer film={film} className="absolute inset-0 size-full" /> : (
                <>
                  <img src={still} alt="" className="absolute inset-0 size-full object-cover" style={{ objectPosition: film.focus }} />
                  {film.trailer && <Button variant="film" className="absolute bottom-4 left-5 sm:bottom-6 sm:left-9" onClick={() => setWatching(true)}><Play size={16} fill="currentColor" />Assistir ao trailer</Button>}
                </>
              )}
            </div>
          )}
          <div className="p-5 sm:p-9">
            <div className="flex items-start gap-5">
              {!still && !watching && <Poster film={film} bare className="w-24 shrink-0 sm:w-36" />}
              <div className={`min-w-0 flex-1 ${still || watching ? '' : 'pr-14'}`}>
                <h2 className="headline text-[clamp(2.6rem,6vw,4.4rem)] wrap-break-word">{film.title}</h2>
                <FilmMeta film={film} className="mt-3.5" />
              </div>
            </div>
            {film.trailer && (watching || !still) && (
              <Button variant={watching ? 'quiet' : 'inverse'} className="mt-5" onClick={() => setWatching(!watching)}>
                {watching ? <><X size={18} />Fechar trailer</> : <><Play size={16} fill="currentColor" />Assistir ao trailer</>}
              </Button>
            )}
            <div className={`mt-8 grid gap-x-12 gap-y-9 ${inRoom ? '' : 'md:grid-cols-2'}`}>
              {!inRoom && (
                <div className="min-w-0 md:order-2">
                  {day ? (
                    <>
                      <DayPicker days={program.days} value={day} onSelect={setDay} />
                      <div className="mt-6"><SessionGroups sessions={times} film={film.title} /></div>
                    </>
                  ) : <p className="border-t-2 border-fg pt-5 text-lg">Sem próximas sessões deste filme por aqui.</p>}
                  <div className="mt-7 flex flex-wrap gap-2">
                    {film.id.startsWith('ig-') && (
                      <Button variant="quiet" size="sm" onClick={(event) => {
                        event.currentTarget.closest('dialog')?.scrollTo(0, 0)
                        setCompare(true)
                      }}><MapPin size={17} />Onde passa</Button>
                    )}
                    <ButtonLink to={`/filme/${film.id}`} variant="quiet" size="sm">Página do filme</ButtonLink>
                  </div>
                </div>
              )}
              <div className="min-w-0">
                {film.tagline && <p className="headline mb-4 text-[1.9rem]">{film.tagline}</p>}
                <p className="leading-relaxed">{film.overview}</p>
                <FilmCredits film={film} className="mt-6" />
              </div>
            </div>
          </div>
        </>
      )}
    </Dialog>
  )
}

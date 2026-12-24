import type { Film } from '../data/catalog'
import { useUpcoming } from '../data/tmdb'
import { formatDayMonth } from '../lib/format'
import { Poster } from './Poster'
import { Scroller } from './Scroller'

const sameTitle = (a: Film, b: Film) => a.title.localeCompare(b.title, 'pt-BR', { sensitivity: 'base' }) === 0

export function Upcoming({ films, premieres, onSelect }: { films: Film[]; premieres?: Film[]; onSelect: (film: Film) => void }) {
  const { data } = useUpcoming(premieres === undefined)
  const next = (premieres ?? data)?.filter((f) => !films.some((playing) => playing.id === f.id || sameTitle(playing, f)))
  if (!next?.length) return null
  return (
    <section aria-labelledby="estreias" className="pb-20 sm:pb-28">
      <h2 id="estreias" className="headline px-(--side) text-[clamp(2.4rem,4.6vw,4.4rem)]">Próximas estreias</h2>
      <Scroller label="Próximas estreias" className="mt-8" contentClassName="gap-5 px-(--side) sm:gap-6">
        {next.map((film) => {
          const date = film.premiere || film.releaseDate
          return (
            <button key={film.id} type="button" className="group flex w-36 shrink-0 flex-col items-stretch text-left sm:w-46" onClick={() => onSelect(film)}>
              <span className="headline block pb-2.5 text-[1.9rem]">{date ? formatDayMonth(date) : 'Em breve'}</span>
              <Poster film={film} bare sizes="184px" className="transition-transform duration-300 ease-glide group-hover:-translate-y-1.5" />
              <span className="mt-3 line-clamp-2 leading-snug font-medium">{film.title}</span>
              {film.presale && <span className="mt-1 block text-sm text-accent">Pré-venda aberta</span>}
            </button>
          )
        })}
      </Scroller>
    </section>
  )
}

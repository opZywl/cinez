import { Star } from 'lucide-react'
import type { Film } from '../data/catalog'
import { filmFacts } from '../lib/filmFacts'
import { RatingBadge } from './RatingBadge'

export function FilmMeta({ film, className = '' }: { film: Film; className?: string }) {
  return (
    <p className={`flex flex-wrap items-center gap-x-3 gap-y-1.5 font-medium ${className}`}>
      {film.rating && <RatingBadge rating={film.rating} />}
      {film.score ? <span className="flex items-center gap-1"><Star size={16} fill="currentColor" />{film.score.toFixed(1).replace('.', ',')}</span> : null}
      {filmFacts(film).map((fact) => <span key={fact}>{fact}</span>)}
      {film.presale && <span className="text-accent">Pré-venda</span>}
      {film.reexhibition && <span className="text-accent">Reexibição</span>}
    </p>
  )
}

export function FilmCredits({ film, className = '' }: { film: Film; className?: string }) {
  const rows = [
    ['Direção', film.director],
    ['Elenco', film.cast.join(', ')],
    ['Título original', film.originalTitle],
    ['País', film.country],
    ['Distribuição', film.distributor],
    ['Classificação', film.ratingNote],
  ].filter(([, value]) => value)
  if (!rows.length) return null
  return (
    <dl className={`grid grid-cols-[auto_minmax(0,1fr)] gap-x-5 gap-y-2 ${className}`}>
      {rows.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-muted">{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}

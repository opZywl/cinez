import { RATING_COLORS, type Rating } from '../data/catalog'

export function RatingBadge({ rating, className = '' }: { rating: Rating; className?: string }) {
  return (
    <span
      className={`inline-grid h-7 min-w-7 shrink-0 place-items-center rounded-[5px] px-1 font-display text-[1.3rem] leading-none font-bold tabular-nums [font-synthesis:none] ${rating === '12' ? 'text-carbon' : 'text-white'} ${className}`}
      style={{ background: RATING_COLORS[rating] }}
      title={rating === 'L' ? 'Livre para todos os públicos' : `Não recomendado para menores de ${rating} anos`}
    >
      {rating}
    </span>
  )
}

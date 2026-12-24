import type { Film } from '../data/catalog'

export function Trailer({ film, className = '' }: { film: Film; className?: string }) {
  return (
    <iframe
      src={`https://www.youtube-nocookie.com/embed/${film.trailer}?autoplay=1&rel=0`}
      title={`Trailer de ${film.title}`}
      allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
      allowFullScreen
      className={`border-0 bg-black ${className}`}
    />
  )
}

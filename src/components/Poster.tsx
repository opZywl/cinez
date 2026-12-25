import { useId, useState } from 'react'
import type { Film, Motif } from '../data/catalog'
import { RatingBadge } from './RatingBadge'

export function MotifArt({ motif, palette, className, wide = false }: { motif: Motif; palette: Film['palette']; className?: string; wide?: boolean }) {
  const uid = useId().replace(/:/g, '')
  const [bg, mid, hi] = palette
  const g = (n: string) => `${n}-${uid}`

  return (
    <svg viewBox={wide ? '-160 40 520 260' : '0 0 200 300'} preserveAspectRatio="xMidYMid slice" className={className} aria-hidden>
      <defs>
        <linearGradient id={g('bg')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={bg} />
          <stop offset="0.65" stopColor={mid} stopOpacity="0.55" />
          <stop offset="1" stopColor={bg} />
        </linearGradient>
        <radialGradient id={g('glow')} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={hi} />
          <stop offset="0.6" stopColor={hi} stopOpacity="0.25" />
          <stop offset="1" stopColor={hi} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={g('fade')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.45" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.85" />
        </linearGradient>
      </defs>
      <rect x="-1000" width="2200" height="300" fill={`url(#${g('bg')})`} />

      {motif === 'orb' && (
        <>
          <circle cx="100" cy="150" r="120" fill={`url(#${g('glow')})`} opacity="0.5" />
          <circle cx="100" cy="150" r="46" fill={hi} />
          <rect x="-1000" y="168" width="2200" height="132" fill={bg} opacity="0.92" />
          <line x1="-1000" y1="168" x2="1200" y2="168" stroke={hi} strokeWidth="0.8" />
          <circle cx="100" cy="190" r="46" fill={hi} opacity="0.12" />
        </>
      )}

      {motif === 'rails' && (
        <>
          <circle cx="100" cy="120" r="70" fill={`url(#${g('glow')})`} opacity="0.7" />
          {[-1, 1].map((s) => (
            <line key={s} x1={100 + s * 3} y1="122" x2={100 + s * 120} y2="300" stroke={hi} strokeWidth="1.6" />
          ))}
          {Array.from({ length: 12 }, (_, i) => {
            const t = Math.pow(i / 11, 2.2)
            const y = 124 + t * 176
            const w = 4 + t * 118
            return <line key={i} x1={100 - w} y1={y} x2={100 + w} y2={y} stroke={hi} strokeOpacity="0.35" strokeWidth={0.5 + t * 2.5} />
          })}
        </>
      )}

      {motif === 'waves' &&
        Array.from({ length: 14 }, (_, i) => {
          const y = 120 + i * 13
          const a = 4 + i * 0.6
          const d = `M -310 ${y} ` + Array.from({ length: 33 }, (_, k) => `Q ${k * 25 - 297.5} ${y + (k % 2 ? a : -a)} ${k * 25 - 285} ${y}`).join(' ')
          return <path key={i} d={d} fill="none" stroke={hi} strokeOpacity={0.15 + i * 0.05} strokeWidth="1.2" />
        })}
      {motif === 'waves' && <circle cx="140" cy="80" r="16" fill={hi} opacity="0.85" />}

      {motif === 'orbit' && (
        <>
          {[38, 62, 88].map((r, i) => (
            <ellipse key={r} cx="100" cy="140" rx={r} ry={r * 0.36} fill="none" stroke={hi} strokeOpacity={0.6 - i * 0.15} transform="rotate(-18 100 140)" />
          ))}
          <circle cx="100" cy="140" r="22" fill={mid} />
          <circle cx="100" cy="140" r="22" fill={`url(#${g('glow')})`} opacity="0.6" />
          <circle cx="172" cy="122" r="6" fill={hi} />
          {Array.from({ length: 26 }, (_, i) => (
            <circle key={i} cx={(i * 73) % 200} cy={(i * 131) % 260} r={i % 5 === 0 ? 1.2 : 0.6} fill="#fff" opacity="0.7" />
          ))}
        </>
      )}

      {motif === 'eclipse' && (
        <>
          <circle cx="100" cy="130" r="95" fill={`url(#${g('glow')})`} opacity="0.75" />
          <circle cx="100" cy="130" r="52" fill={hi} />
          <circle cx="106" cy="126" r="51" fill={bg} />
        </>
      )}

      {motif === 'gears' && (
        <>
          <circle cx="100" cy="135" r="90" fill={`url(#${g('glow')})`} opacity="0.4" />
          {[70, 52, 34].map((r, i) => (
            <circle key={r} cx="100" cy="135" r={r} fill="none" stroke={hi} strokeWidth={i === 0 ? 6 : 1.2} strokeDasharray={i === 0 ? '3 4' : undefined} strokeOpacity={0.8 - i * 0.2} />
          ))}
          <line x1="100" y1="135" x2="100" y2="92" stroke={hi} strokeWidth="2.5" strokeLinecap="round" />
          <line x1="100" y1="135" x2="128" y2="150" stroke={hi} strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="100" cy="135" r="4" fill={hi} />
        </>
      )}

      <rect x="-1000" width="2200" height="300" fill={`url(#${g('fade')})`} />
    </svg>
  )
}

interface PosterProps {
  film: Film
  className?: string
  bare?: boolean
  priority?: boolean
  sizes?: string
}

function sources(src?: string) {
  if (src?.includes('/t/p/w500/')) {
    return [342, 500, 780].map((w) => `${src.replace('/w500/', `/w${w}/`)} ${w}w`).join(', ')
  }
  if (src?.includes('/cartazes/')) return `${src.replace('.webp', '-384.webp')} 384w, ${src} 768w`
}

const lettering = (title: string) => (title.length <= 16 ? 17 : title.length <= 32 ? 13.5 : title.length <= 56 ? 10.5 : 8.2)

export function Poster({ film, className = '', bare = false, priority = false, sizes = '200px' }: PosterProps) {
  const [failed, setFailed] = useState<string[]>([])
  const { poster } = film
  const src = poster && failed.includes(poster) && poster.startsWith('/tmdb-img/')
    ? poster.replace('/tmdb-img/', 'https://image.tmdb.org/')
    : poster
  return (
    <div className={`@container relative aspect-[2/3] overflow-hidden rounded-[4px] bg-raised ${className}`}>
      {src && !failed.includes(src) ? (
        <img
          src={src}
          srcSet={sources(src)}
          sizes={sizes}
          alt={`Pôster de ${film.title}`}
          width={500}
          height={750}
          draggable={false}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          decoding="async"
          onError={() => setFailed((prev) => [...prev, src])}
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : (
        <>
          <MotifArt motif={film.motif ?? 'orb'} palette={film.palette} className="absolute inset-0 h-full w-full" />
          <p className="headline absolute inset-x-[8%] bottom-[7%] text-white uppercase" style={{ fontSize: `${lettering(film.title)}cqw` }}>{film.title}</p>
        </>
      )}
      {!bare && film.rating && <RatingBadge rating={film.rating} className="absolute top-2.5 right-2.5" />}
    </div>
  )
}

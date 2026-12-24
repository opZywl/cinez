import { useEffect, useRef, useState } from 'react'
import type { Cinema } from '../data/cinemas'
import { chooseZoom, cityPoints, inBrazil, worldPoint } from '../lib/geo'

const TILE = 256
const PIN = 28

export function CinemaMap({ cinemas, activeId, onSelect, className = '' }: { cinemas: Cinema[]; activeId: string; onSelect: (id: string) => void; className?: string }) {
  const spots = cityPoints(cinemas.filter((cinema): cinema is Cinema & { lat: number; lng: number } => cinema.lat != null && cinema.lng != null && inBrazil(cinema.lat, cinema.lng)))
  const box = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ width: 0, height: 224 })

  useEffect(() => {
    const el = box.current
    if (!el) return
    const apply = () => setSize({ width: el.clientWidth, height: el.clientHeight })
    apply()
    const observer = new ResizeObserver(apply)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const ready = spots.length > 0 && size.width >= 40
  const zoom = ready ? Math.min(chooseZoom(spots, size.width, size.height), spots.length === 1 ? 14 : 16) : 4
  const projected = ready ? spots.map((cinema) => ({ cinema, ...worldPoint(cinema.lat, cinema.lng, zoom) })) : []
  projected.forEach((pin, i) => {
    while (projected.slice(0, i).some((other) => Math.hypot(other.x - pin.x, other.y - pin.y) < PIN)) pin.x += PIN
  })
  const originX = ready ? (Math.min(...projected.map((pin) => pin.x)) + Math.max(...projected.map((pin) => pin.x))) / 2 - size.width / 2 : 0
  const originY = ready ? (Math.min(...projected.map((pin) => pin.y)) + Math.max(...projected.map((pin) => pin.y))) / 2 - size.height / 2 : 0
  const tiles = []
  if (ready) {
    const n = 2 ** zoom
    const x0 = Math.floor(originX / TILE)
    const x1 = Math.floor((originX + size.width) / TILE)
    const y0 = Math.max(0, Math.floor(originY / TILE))
    const y1 = Math.min(n - 1, Math.floor((originY + size.height) / TILE))
    for (let x = x0; x <= x1; x++) {
      for (let y = y0; y <= y1; y++) {
        const wrapped = ((x % n) + n) % n
        tiles.push({ key: `${wrapped}-${y}`, left: x * TILE - originX, top: y * TILE - originY, src: `https://tile.openstreetmap.org/${zoom}/${wrapped}/${y}.png` })
      }
    }
  }

  return (
    <div ref={box} className={`relative overflow-hidden bg-raised ${className}`}>
      <div className="absolute inset-0 grayscale contrast-[1.08]" aria-hidden>
        {tiles.map((tile) => (
          <img key={tile.key} alt="" src={tile.src} width={TILE} height={TILE} className="absolute max-w-none" style={{ left: tile.left, top: tile.top }} />
        ))}
      </div>
      {ready ? projected.map(({ cinema, x, y }) => {
        const left = x - originX
        const align = left > size.width - 96 ? 'right-0' : left < 96 ? 'left-0' : ''
        return <button
          key={cinema.id}
          type="button"
          aria-pressed={cinema.id === activeId}
          aria-label={`Escolher ${cinema.name}`}
          title={cinema.name}
          onClick={() => onSelect(cinema.id)}
          className="group absolute z-10 grid size-9 -translate-1/2 place-items-center aria-pressed:z-20"
          style={{ left, top: y - originY }}
        >
          <span className="size-5 rounded-full border-[3px] border-white bg-carbon shadow-[0_2px_6px_rgb(0_0_0/.4)] transition-transform group-hover:scale-125 group-aria-pressed:size-7 group-aria-pressed:bg-seat" />
          <span className={`${align} pointer-events-none absolute bottom-full mb-1 w-max max-w-44 truncate rounded-[5px] bg-carbon px-2 py-1 text-xs font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 group-aria-pressed:opacity-100`}>{cinema.name}</span>
        </button>
      }) : <p className="absolute inset-0 grid place-items-center px-6 text-center text-muted">Sem localização para mostrar no mapa.</p>}
      <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="absolute right-2 bottom-2 z-10 rounded-[5px] bg-white/90 px-2 py-1 text-xs text-carbon hover:underline">
        © OpenStreetMap
      </a>
    </div>
  )
}

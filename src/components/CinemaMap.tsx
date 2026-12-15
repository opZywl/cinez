import { useEffect, useRef, useState } from 'react'
import type { Cinema } from '../data/cinemas'
import { chooseZoom, cityPoints, inBrazil, worldPoint } from '../lib/geo'

const TILE = 256

export function CinemaMap({ cinemas, activeId, onSelect }: { cinemas: Cinema[]; activeId: string; onSelect: (id: string) => void }) {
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
    <div ref={box} hidden={!spots.length} className="relative mt-4 h-56 overflow-hidden rounded-3xl border border-line bg-[#0b0d12]">
      <div className="absolute inset-0" aria-hidden>
        {tiles.map((tile) => (
          <img key={tile.key} alt="" src={tile.src} width={TILE} height={TILE} className="absolute max-w-none [filter:invert(1)_hue-rotate(180deg)_brightness(.8)_contrast(.9)]" style={{ left: tile.left, top: tile.top }} />
        ))}
      </div>
      {projected.map(({ cinema, x, y }) => (
        <button
          key={cinema.id}
          type="button"
          aria-pressed={cinema.id === activeId}
          aria-label={`Ver ${cinema.name} no mapa`}
          onClick={() => onSelect(cinema.id)}
          className="absolute z-10 flex -translate-x-1/2 -translate-y-full flex-col items-center"
          style={{ left: x - originX, top: y - originY }}
        >
          {cinema.id === activeId && <span className="mb-1 max-w-36 truncate rounded-full bg-accent px-2 py-0.5 text-[10px] font-semibold text-ink">{cinema.place}</span>}
          <span className={`size-3 rounded-full border-2 border-white shadow ${cinema.id === activeId ? 'bg-accent' : 'bg-white/80'}`} />
        </button>
      ))}
      <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="absolute right-2 bottom-2 z-10 rounded-full bg-black/70 px-2 py-1 text-[10px] text-white/80 hover:text-white">
        © OpenStreetMap
      </a>
    </div>
  )
}

import { useState } from 'react'
import { BASE_URL } from '../lib/base'

const VIEWS: Record<string, string> = {
  B6: 'bem na frente, no centro',
  C11: 'na frente, do lado direito',
  F6: 'no meio da sala',
  F1: 'no meio, no canto esquerdo',
  J6: 'na última fila, no centro',
  J11: 'na última fila, do lado direito',
}
const ROWS = [...'ABCDEFGHIJ']
const NUMBERS = Array.from({ length: 12 }, (_, i) => i + 1)

export function RoomPreview() {
  const [seat, setSeat] = useState('F6')
  const [seen, setSeen] = useState(['F6'])
  const sit = (id: string) => {
    setSeat(id)
    setSeen((prev) => (prev.includes(id) ? prev : [...prev, id]))
  }
  return (
    <section id="a-sala" data-light="off" className="relative scroll-mt-16 overflow-hidden xl:min-h-[min(100svh,54rem)]">
      <div className="relative aspect-[4/3] overflow-hidden sm:aspect-video xl:absolute xl:inset-y-0 xl:right-0 xl:left-[26%] xl:aspect-auto">
        {seen.map((id) => (
          <img key={id} src={`${BASE_URL}vista-${id}.webp`} loading="lazy" width={1600} height={900} alt={id === seat ? `Vista da poltrona ${id} na sala 3D` : ''} aria-hidden={id !== seat}
            className="absolute inset-0 size-full object-cover transition-opacity duration-500 aria-hidden:opacity-0" />
        ))}
        <div className="absolute inset-0 bg-linear-to-t from-ink to-transparent to-30% xl:bg-linear-to-r xl:to-42%" />
      </div>
      <div className="relative -mt-10 flex flex-col justify-center gap-8 px-(--side) pb-16 sm:max-xl:flex-row sm:max-xl:items-end sm:max-xl:justify-between xl:mt-0 xl:min-h-[min(100svh,54rem)] xl:py-20">
        <div>
          <h2 className="headline max-w-[8.5em] text-[clamp(2.9rem,6.2vw,6.2rem)]">Veja a tela do seu lugar antes de comprar</h2>
          <p className="mt-5 max-w-[27rem] text-lg leading-relaxed text-muted">Toque em uma poltrona vermelha para sentar nela. Na compra, a sala em 3D mostra a vista de todos os lugares.</p>
        </div>
        <div className="w-max max-w-full shrink-0">
          <div aria-hidden className="mx-auto mb-3 h-1.5 w-[86%] rounded-full bg-fg" />
          <div role="group" aria-label="Escolher poltrona para ver a tela" className="grid grid-cols-[repeat(6,var(--seat))_calc(var(--seat)*.7)_repeat(6,var(--seat))] gap-[calc(var(--seat)*.2)] [--seat:clamp(16px,5.2vw,24px)]">
            {ROWS.flatMap((row, line) => NUMBERS.map((n) => {
              const id = `${row}${n}`
              const place = { gridColumn: n > 6 ? n + 1 : n, gridRow: line + 1 }
              if (!VIEWS[id]) return <span key={id} aria-hidden className="seat text-raised" style={place} />
              return (
                <button key={id} type="button" aria-pressed={seat === id} aria-label={`Poltrona ${id}, ${VIEWS[id]}`} onClick={() => sit(id)} style={place}
                  className="seat text-seat transition-colors hover:text-seat-bright aria-pressed:text-glow">
                  <span className="absolute -inset-2.5 z-1" />
                </button>
              )
            }))}
          </div>
          <p className="mt-4 font-medium" aria-live="polite"><span className="clock mr-2 inline-block text-2xl text-glow">{seat}</span>{VIEWS[seat]}</p>
        </div>
      </div>
    </section>
  )
}

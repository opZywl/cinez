import { useRef, useState } from 'react'
import { Sparkles, X } from 'lucide-react'
import { bestSeats, type SeatAvailability } from '../lib/bestSeats'
import { useBooking } from '../store/booking'
import { Button, Stepper } from './ui'

export function BestSeats({ room, disabled }: { room: SeatAvailability; disabled: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const seats = useBooking((state) => state.seats)
  const replaceSeats = useBooking((state) => state.replaceSeats)
  const [count, setCount] = useState(1)
  const suggestion = bestSeats(room, count)
  const ids = suggestion.map((s) => s.id)
  return (
    <>
      <button
        className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-accent/35 bg-accent/10 px-3 text-xs font-medium text-accent transition hover:bg-accent/20 disabled:opacity-40"
        disabled={disabled}
        onClick={() => {
          setCount(Math.min(room.max, seats.length || 2))
          dialog.current?.showModal()
        }}
      >
        <Sparkles size={14} />Melhores lugares
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="best-title"
        className="m-auto w-[min(92%,420px)] rounded-3xl border border-line bg-surface p-6 text-fg shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-sm"
      >
        <div className="flex items-center justify-between gap-4">
          <h2 id="best-title" className="headline text-3xl">Melhores lugares</h2>
          <button className="grid size-9 place-items-center rounded-full hover:bg-raised" aria-label="Fechar" onClick={() => dialog.current?.close()}><X size={18} /></button>
        </div>
        <p className="mt-3 text-sm text-muted">Buscamos lugares juntos, perto do centro e um pouco atrás do meio da sala.</p>
        <div className="my-5 flex items-center justify-between">
          Pessoas
          <Stepper label="pessoas" min={1} max={room.max} value={count} onChange={setCount} />
        </div>
        <div role="status" className="mb-5 rounded-2xl border border-line bg-ink/60 p-4 text-center text-sm text-muted">
          {ids.length ? <span className="text-lg font-semibold text-accent">{ids.join(' · ')}</span>
            : count > 1 ? 'Não há lugares juntos para esse grupo. Tente menos pessoas ou outro horário.'
              : 'Sem sugestões individuais. Confira as poltronas especiais no mapa.'}
        </div>
        <Button className="w-full" variant="accent" disabled={disabled || !ids.length} onClick={() => {
          replaceSeats(ids, room.max)
          dialog.current?.close()
        }}>{seats.length ? 'Substituir minha seleção' : 'Selecionar lugares'}</Button>
      </dialog>
    </>
  )
}

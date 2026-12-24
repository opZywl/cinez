import { useState } from 'react'
import { Flashlight } from 'lucide-react'
import { bestSeats, type SeatAvailability } from '../lib/bestSeats'
import { useBooking } from '../store/booking'
import { toolClass } from './buttonClass'
import { Button, CloseButton, Dialog, Stepper } from './ui'

export function BestSeats({ room, disabled }: { room: SeatAvailability; disabled: boolean }) {
  const seats = useBooking((state) => state.seats)
  const replaceSeats = useBooking((state) => state.replaceSeats)
  const [open, setOpen] = useState(false)
  const [count, setCount] = useState(1)
  const ids = bestSeats(room, count).map((s) => s.id)
  return (
    <>
      <button
        type="button"
        className={toolClass}
        disabled={disabled}
        onClick={() => {
          setCount(Math.min(room.max, seats.length || 2))
          setOpen(true)
        }}
      >
        <Flashlight size={17} />Melhores lugares
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} aria-labelledby="best-title" className="w-[min(94vw,29rem)] p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <h2 id="best-title" className="headline text-[2.9rem]">Melhores lugares</h2>
          <CloseButton onClick={() => setOpen(false)} />
        </div>
        <p className="mt-3 text-muted">Lugares juntos, perto do centro e um pouco atrás do meio da sala.</p>
        <div className="mt-6 flex items-center justify-between text-lg font-semibold">
          Pessoas
          <Stepper label="pessoas" min={1} max={room.max} value={count} onChange={setCount} />
        </div>
        <div role="status" className="mt-6 border-t-2 border-fg pt-4">
          {ids.length ? <p className="clock flex flex-wrap gap-x-5 gap-y-1 text-[2.9rem] text-accent">{ids.map((id) => <span key={id}>{id}</span>)}</p>
            : <p className="text-lg">{count > 1 ? 'Não há lugares juntos para esse grupo. Tente menos pessoas ou outro horário.' : 'Sem sugestões individuais. Confira as poltronas especiais no mapa.'}</p>}
        </div>
        <Button size="lg" className="mt-6 w-full" disabled={disabled || !ids.length} onClick={() => {
          replaceSeats(ids, room.max)
          setOpen(false)
        }}>{seats.length ? 'Substituir minha seleção' : 'Selecionar lugares'}</Button>
      </Dialog>
    </>
  )
}

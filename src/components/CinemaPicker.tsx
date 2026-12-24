import { ChevronDown } from 'lucide-react'
import type { Cinema } from '../data/cinemas'
import { useStates } from '../data/ingresso'
import { useCinemas } from '../data/program'
import { useCinemaStore } from '../store/cinema'
import { CinemaMap } from './CinemaMap'
import { CloseButton, Dialog } from './ui'

export function CinemaPicker({ open, onClose, current, cinemas }: { open: boolean; onClose: () => void; current: Cinema; cinemas: Cinema[] }) {
  return (
    <Dialog open={open} onClose={onClose} aria-labelledby="cinema-title" className="h-[min(90dvh,760px)] w-[min(96vw,1120px)] overflow-hidden">
      {open && <Picker onClose={onClose} current={current} cinemas={cinemas} />}
    </Dialog>
  )
}

function Picker({ onClose, current, cinemas }: { onClose: () => void; current: Cinema; cinemas: Cinema[] }) {
  const setCinema = useCinemaStore((s) => s.setCinema)
  const setCity = useCinemaStore((s) => s.setCity)
  const { cityId, region } = useCinemas()
  const { data: states } = useStates()
  const pick = (id: string) => {
    setCinema(id)
    onClose()
  }
  return (
    <div className="grid h-full grid-rows-[auto_auto_minmax(0,1fr)] md:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] md:grid-rows-[auto_minmax(0,1fr)]">
      <header className="flex items-start justify-between gap-4 p-5 pb-4 md:p-7 md:pb-5">
        <h2 id="cinema-title" className="headline text-[2.6rem]">Escolha o cinema</h2>
        <CloseButton className="md:hidden" onClick={onClose} />
      </header>
      <div className="relative h-40 md:col-start-2 md:row-span-2 md:row-start-1 md:h-auto">
        <CinemaMap cinemas={cinemas} activeId={current.id} onSelect={pick} className="size-full" />
        <CloseButton className="absolute top-4 right-4 z-20 bg-elevated! hover:bg-fg! max-md:hidden" onClick={onClose} />
      </div>
      <div className="thin-scrollbar overflow-y-auto px-5 pt-4 pb-6 md:px-7 md:pt-0">
        {!!states?.length && (
          <label className="relative mb-4 block">
            <span className="mb-1.5 block text-sm font-semibold">Cidade</span>
            <select value={cityId} onChange={(e) => setCity(e.target.value)} className="select-themed field appearance-none pr-10">
              {states.map((state) => (
                <optgroup key={state.uf} label={state.name}>
                  {state.cities.map((city) => <option key={city.id} value={city.id}>{city.name}</option>)}
                </optgroup>
              ))}
            </select>
            <ChevronDown size={18} className="pointer-events-none absolute right-3.5 bottom-3.5" />
          </label>
        )}
        <ul className="border-t border-line" aria-busy={region.isFetching}>
          {cinemas.map((c) => (
            <li key={c.id} className="border-b border-line">
              <button type="button" aria-pressed={c.id === current.id} onClick={() => pick(c.id)}
                className="group -mx-3 flex w-[calc(100%+1.5rem)] flex-col items-start rounded-control px-3 py-3.5 text-left transition-colors hover:bg-fg/8 aria-pressed:bg-fg aria-pressed:text-ink">
                <span className="text-sm text-muted group-aria-pressed:text-ink/75">{c.chain}</span>
                <span className="headline text-[1.7rem]">{c.place}</span>
                <span className="mt-1 text-sm text-muted group-aria-pressed:text-ink/75">{c.address?.replace(`, ${c.city}`, '') || c.city}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

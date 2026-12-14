import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { MAX_SEATS, TICKET_PRICES, getSnack, type TicketKind } from '../data/catalog'

interface BookingState {
  sessionId: string | null
  seats: string[]
  meia: number
  snacks: Record<string, number>
  bookingCode: string | null

  startSession: (id: string) => void
  toggleSeat: (id: string, max?: number) => boolean
  replaceSeats: (ids: string[], max: number) => void
  removeSeats: (ids: string[]) => void
  setMeia: (n: number) => void
  setSnack: (id: string, qty: number) => void
  confirm: () => string
  reset: () => void
}

const initial = { sessionId: null, seats: [], meia: 0, snacks: {}, bookingCode: null }

const seatOrder = new Intl.Collator('pt-BR', { numeric: true, sensitivity: 'base' }).compare

export const useBooking = create<BookingState>()(
  persist(
    (set, get) => ({
      ...initial,

      startSession: (id) => {
        if (get().sessionId !== id || get().bookingCode) set({ ...initial, sessionId: id })
      },

      toggleSeat: (id, max = MAX_SEATS) => {
        const { seats, meia } = get()
        if (seats.includes(id)) {
          const next = seats.filter((s) => s !== id)
          set({ seats: next, meia: Math.min(meia, next.length) })
          return false
        }
        if (seats.length >= max) return false
        set({ seats: [...seats, id].sort(seatOrder) })
        return true
      },

      replaceSeats: (ids, max) => {
        if (!ids.length || ids.length > max || new Set(ids).size !== ids.length) return
        set({ seats: [...ids].sort(seatOrder), meia: Math.min(get().meia, ids.length) })
      },

      removeSeats: (ids) => {
        const { seats, meia } = get()
        const next = seats.filter((s) => !ids.includes(s))
        if (next.length !== seats.length) set({ seats: next, meia: Math.min(meia, next.length) })
      },

      setMeia: (n) => set({ meia: Math.max(0, Math.min(n, get().seats.length)) }),

      setSnack: (id, qty) => {
        const snacks = { ...get().snacks }
        if (qty <= 0) delete snacks[id]
        else snacks[id] = Math.min(qty, 10)
        set({ snacks })
      },

      confirm: () => {
        const code = 'GC-' + Math.random().toString(36).slice(2, 8).toUpperCase()
        set({ bookingCode: code })
        return code
      },

      reset: () => set(initial),
    }),
    { name: 'cinez-booking', storage: createJSONStorage(() => sessionStorage) },
  ),
)

export interface LineItem {
  label: string
  qty: number
  unit: number
}

export function lineItems(s: Pick<BookingState, 'seats' | 'meia' | 'snacks'>, prices: Record<TicketKind, number> = TICKET_PRICES): LineItem[] {
  const items: LineItem[] = []
  const inteira = s.seats.length - s.meia
  const kinds: [TicketKind, number][] = [
    ['inteira', inteira],
    ['meia', s.meia],
  ]
  for (const [kind, qty] of kinds) {
    if (qty > 0) items.push({ label: kind === 'inteira' ? 'Inteira' : 'Meia-entrada', qty, unit: prices[kind] })
  }
  for (const [id, qty] of Object.entries(s.snacks)) {
    const snack = getSnack(id)
    if (snack && qty > 0) items.push({ label: snack.name, qty, unit: snack.price })
  }
  return items
}

export const totalOf = (items: LineItem[]) => items.reduce((sum, i) => sum + i.qty * i.unit, 0)

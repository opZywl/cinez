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
  toggleSeat: (id: string) => boolean
  setMeia: (n: number) => void
  setSnack: (id: string, qty: number) => void
  confirm: () => string
  reset: () => void
}

const initial = { sessionId: null, seats: [], meia: 0, snacks: {}, bookingCode: null }

const seatOrder = (a: string, b: string) => a[0].localeCompare(b[0]) || Number(a.slice(1)) - Number(b.slice(1))

export const useBooking = create<BookingState>()(
  persist(
    (set, get) => ({
      ...initial,

      startSession: (id) => {
        if (get().sessionId !== id || get().bookingCode) set({ ...initial, sessionId: id })
      },

      toggleSeat: (id) => {
        const { seats, meia } = get()
        if (seats.includes(id)) {
          const next = seats.filter((s) => s !== id)
          set({ seats: next, meia: Math.min(meia, next.length) })
          return false
        }
        if (seats.length >= MAX_SEATS) return false
        set({ seats: [...seats, id].sort(seatOrder) })
        return true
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

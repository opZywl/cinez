import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface User {
  name: string
  email: string
}

export interface SavedTicket {
  owner?: string
  code: string
  sessionId: string
  filmId: string
  filmTitle: string
  duration?: number
  poster?: string
  still?: string
  date: string
  time: string
  room: number | string
  format?: string
  cinema?: string
  seats: string[]
  total: number
  ticketPrice?: number
  purchasedAt: string
}

interface AccountState {
  user: User | null
  tickets: SavedTicket[]
  authOpen: boolean
  login: (user: User) => void
  logout: () => void
  addTicket: (t: SavedTicket) => void
  openAuth: () => void
  closeAuth: () => void
}

export const useAccount = create<AccountState>()(
  persist(
    (set, get) => ({
      user: null,
      tickets: [],
      authOpen: false,
      login: (user) => set({ user, authOpen: false }),
      logout: () => set({ user: null }),
      addTicket: (t) => {
        const { user, tickets } = get()
        if (user && !tickets.some((x) => x.code === t.code)) {
          set({ tickets: [{ ...t, owner: user.email.toLowerCase() }, ...tickets] })
        }
      },
      openAuth: () => set({ authOpen: true }),
      closeAuth: () => set({ authOpen: false }),
    }),
    { name: 'cinez-account', partialize: ({ user, tickets }) => ({ user, tickets }) },
  ),
)

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('')

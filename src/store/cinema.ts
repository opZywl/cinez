import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { CINEMAS } from '../data/cinemas'

interface CinemaState {
  cinemaId: string
  setCinema: (id: string) => void
}

export const useCinemaStore = create<CinemaState>()(
  persist(
    (set) => ({
      cinemaId: CINEMAS[0].id,
      setCinema: (cinemaId) => set({ cinemaId }),
    }),
    { name: 'cinez-cinema' },
  ),
)

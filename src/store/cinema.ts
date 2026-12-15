import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { CINEMAS } from '../data/cinemas'

interface CinemaState {
  cinemaId: string
  cityId: string
  setCinema: (id: string) => void
  setCity: (id: string) => void
}

export const useCinemaStore = create<CinemaState>()(
  persist(
    (set) => ({
      cinemaId: CINEMAS[0].id,
      cityId: CINEMAS[0].cityId,
      setCinema: (cinemaId) => set({ cinemaId }),
      setCity: (cityId) => set({ cityId }),
    }),
    { name: 'cinez-cinema' },
  ),
)

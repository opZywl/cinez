import { create } from 'zustand'
import type { Point } from './screenFrame'

interface Frame {
  points: Point[] | null
  setPoints: (points: Point[] | null) => void
}

export const useScreenPortal = create<Frame>((set) => ({
  points: null,
  setPoints: (points) => set({ points }),
}))

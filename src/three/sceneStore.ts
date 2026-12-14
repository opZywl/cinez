import { create } from 'zustand'

export type SceneMode = 'intro' | 'overview' | 'focus' | 'pov' | 'show'

interface SceneState {
  mode: SceneMode
  focusSeat: string | null
  hovered: string | null
  lights: number
  playing: boolean
  zoom: number
  setZoom: (zoom: number) => void
  showNumbers: boolean
  preview: boolean
  setMode: (mode: SceneMode) => void
  focus: (seat: string) => void
  setHovered: (seat: string | null) => void
  setLights: (v: number) => void
  setPlaying: (v: boolean) => void
  toggleNumbers: () => void
  setPreview: (v: boolean) => void
  resetScene: () => void
}

export const useScene = create<SceneState>()((set) => ({
  mode: 'intro',
  focusSeat: null,
  hovered: null,
  lights: 1,
  playing: false,
  zoom: 1,
  setZoom: (zoom) => set({ zoom: Math.min(1.15, Math.max(0.58, zoom)) }),
  showNumbers: false,
  preview: false,
  setMode: (mode) => set(mode === 'overview' ? { mode, focusSeat: null, preview: false } : { mode }),
  focus: (seat) => set({ focusSeat: seat, mode: 'focus', hovered: null }),
  setHovered: (hovered) => set({ hovered }),
  setLights: (lights) => set({ lights }),
  setPlaying: (playing) => set({ playing }),
  toggleNumbers: () => set((s) => ({ showNumbers: !s.showNumbers })),
  setPreview: (preview) => set({ preview }),
  resetScene: () =>
    set({ mode: 'intro', zoom: 1, focusSeat: null, hovered: null, lights: 1, playing: false, preview: false }),
}))

export const sceneLevel = { lights: 1, screen: 0 }

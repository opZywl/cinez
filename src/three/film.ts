import * as THREE from 'three'
import { coverFrame } from './screenCover'

const COLS = 24
const ROWS = 10
const CELL = 4
const CELLS = COLS * ROWS
const AIRINESS = 0.58

export type FilmGrid = Float32Array

const linear = Float32Array.from({ length: 256 }, (_, i) => new THREE.Color().setRGB(i / 255, 0, 0, THREE.SRGBColorSpace).r)
const luma = (grid: ArrayLike<number>, i: number) => 0.2126 * grid[i] + 0.7152 * grid[i + 1] + 0.0722 * grid[i + 2]

function soften(grid: FilmGrid): FilmGrid {
  const pass = (from: FilmGrid, count: number, step: number, lines: number, jump: number) => {
    const to = new Float32Array(from.length)
    for (let line = 0; line < lines; line++) {
      for (let n = 0; n < count; n++) {
        for (let channel = 0; channel < 3; channel++) {
          const at = (k: number) => from[(line * jump + Math.min(count - 1, Math.max(0, k)) * step) * 3 + channel]
          to[(line * jump + n * step) * 3 + channel] = (at(n - 2) + at(n + 2)) * 0.0625 + (at(n - 1) + at(n + 1)) * 0.25 + at(n) * 0.375
        }
      }
    }
    return to
  }
  return pass(pass(grid, COLS, 1, ROWS, COLS), ROWS, COLS, COLS, 1)
}

function grade(source: FilmGrid): FilmGrid {
  const grid = soften(source)
  let level = 0
  for (let i = 0; i < grid.length; i += 3) level += luma(grid, i) / CELLS
  const gain = THREE.MathUtils.clamp(0.3 / (level + 0.015), 0.8, 4)
  for (let i = 0; i < grid.length; i += 3) {
    const peak = Math.max(grid[i], grid[i + 1], grid[i + 2], 1e-4)
    const airy = [0, 1, 2].map((c) => Math.pow(grid[i + c] / peak, AIRINESS))
    const scale = (luma(grid, i) * gain) / luma(airy, 0)
    for (let c = 0; c < 3; c++) grid[i + c] = Math.min(1.2, airy[c] * scale)
  }
  return grid
}

export function filmFromPixels(data: ArrayLike<number>): FilmGrid {
  const grid = new Float32Array(CELLS * 3)
  const width = COLS * CELL
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const target = ((ROWS - 1 - row) * COLS + col) * 3
      let total = 0
      for (let y = 0; y < CELL; y++) {
        for (let x = 0; x < CELL; x++) {
          const i = ((row * CELL + y) * width + col * CELL + x) * 4
          const [r, g, b] = [linear[data[i]], linear[data[i + 1]], linear[data[i + 2]]]
          const weight = 0.08 + Math.max(r, g, b)
          total += weight
          grid[target] += r * weight
          grid[target + 1] += g * weight
          grid[target + 2] += b * weight
        }
      }
      for (let c = 0; c < 3; c++) grid[target + c] /= total
    }
  }
  return grade(grid)
}

export function filmFromImage(image: HTMLImageElement, screenAspect: number): FilmGrid | null {
  const canvas = document.createElement('canvas')
  canvas.width = COLS * CELL
  canvas.height = ROWS * CELL
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return null
  const { naturalWidth: w, naturalHeight: h } = image
  const { u, v, width, height } = coverFrame(w / h, screenAspect)
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(image, u * w, (1 - v - height) * h, width * w, height * h, 0, 0, canvas.width, canvas.height)
  try {
    return filmFromPixels(ctx.getImageData(0, 0, canvas.width, canvas.height).data)
  } catch {
    return null
  }
}

export function filmFromPalette(palette: [string, string, string]): FilmGrid {
  const [deep, main, accent] = palette.map((color) => new THREE.Color(color))
  const grid = new Float32Array(CELLS * 3)
  const color = new THREE.Color()
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const height = row / (ROWS - 1)
      const side = Math.abs(col / (COLS - 1) - 0.5) * 2
      color.copy(accent).lerp(main, Math.min(1, height * 1.5 + side * 0.3)).lerp(deep, side * 0.35)
      color.toArray(grid, (row * COLS + col) * 3)
    }
  }
  return grade(grid)
}

const texture = new THREE.DataTexture(new Uint16Array(CELLS * 4).fill(THREE.DataUtils.toHalfFloat(1)), COLS, ROWS, THREE.RGBAFormat, THREE.HalfFloatType)
texture.magFilter = THREE.LinearFilter
texture.minFilter = THREE.LinearFilter

export const film = { texture, mean: new THREE.Color() }

const current: FilmGrid = new Float32Array(CELLS * 3)
let goal: FilmGrid = current
let settled = true

export function showFilm(grid: FilmGrid) {
  goal = grid
  settled = false
}

export function easeFilm(step: number) {
  if (settled) return
  const data = texture.image.data as Uint16Array
  let gap = 0
  film.mean.setRGB(0, 0, 0)
  for (let i = 0; i < CELLS; i++) {
    for (let c = 0; c < 3; c++) {
      const k = i * 3 + c
      const missing = goal[k] - current[k]
      gap = Math.max(gap, Math.abs(missing))
      current[k] += missing * step
      data[i * 4 + c] = THREE.DataUtils.toHalfFloat(current[k])
    }
    film.mean.r += current[i * 3] / CELLS
    film.mean.g += current[i * 3 + 1] / CELLS
    film.mean.b += current[i * 3 + 2] / CELLS
  }
  settled = gap < 0.002
  texture.needsUpdate = true
}

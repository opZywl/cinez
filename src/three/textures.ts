import * as THREE from 'three'
import { seededRandom } from '../lib/format'

export const DISPLAY_FONT = '"Special Gothic Condensed One", "Arial Narrow", "Helvetica Neue", sans-serif'
const TEXT_FONT = '"Special Gothic", "Helvetica Neue", Arial, sans-serif'

const INK = '#141115'
const RED = '#dc2a13'
const WHITE = '#f5f6f7'
const BEAM = '#ffeb9c'

const MARK_FRAME = 'M54.5 4H27A23 23 0 0 0 4 27v10a23 23 0 0 0 23 23h27.500a5.500 5.500 0 0 0 0-11H30a11 11 0 0 1-11-11V26a11 11 0 0 1 11-11h24.500a5.500 5.500 0 0 0 0-11Z'
const MARK_SEAT = 'M29 20h22a10 10 0 0 1 10 10v4a10 10 0 0 1-10 10H29a5 5 0 0 1-5-5V25a5 5 0 0 1 5-5Z'

function drawMark(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, frame: string, seat: string) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(size / 64, size / 64)
  ctx.fillStyle = frame
  ctx.fill(new Path2D(MARK_FRAME))
  ctx.fillStyle = seat
  ctx.fill(new Path2D(MARK_SEAT))
  ctx.restore()
}

export function paintedTexture(width: number, height: number, paint: (ctx: CanvasRenderingContext2D) => void, fonts: string[] = []) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  const draw = () => {
    ctx.reset()
    paint(ctx)
    texture.needsUpdate = true
  }
  draw()
  const missing = fonts.filter((font) => !document.fonts.check(font))
  if (missing.length) void Promise.allSettled(missing.map((font) => document.fonts.load(font))).then(draw)
  return texture
}

export function grainTexture() {
  const size = 256
  const random = seededRandom('trama')
  const threads = () => Float32Array.from({ length: size }, () => random() - 0.5)
  const [warp, weft] = [threads(), threads()]
  const data = new Uint8Array(size * size * 4)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const over = (Math.floor(x / 2) + Math.floor(y / 2)) % 2 ? warp[x] : weft[y]
      data.fill(THREE.MathUtils.clamp(128 + over * 96 + (random() - 0.5) * 90, 0, 255), (y * size + x) * 4, (y * size + x + 1) * 4)
    }
  }
  const texture = new THREE.DataTexture(data, size, size)
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.magFilter = THREE.LinearFilter
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.anisotropy = 4
  texture.needsUpdate = true
  return texture
}

function fitTitle(ctx: CanvasRenderingContext2D, title: string, width: number, largest: number) {
  const words = title.split(/\s+/)
  let best = { size: 0, lines: [title] }
  for (let cut = 0; cut < Math.max(1, words.length); cut++) {
    const lines = [words.slice(0, cut).join(' '), words.slice(cut).join(' ')].filter(Boolean)
    ctx.font = `100px ${DISPLAY_FONT}`
    const widest = Math.max(...lines.map((line) => ctx.measureText(line).width))
    const size = Math.min((width / widest) * 100, largest / (lines.length > 1 ? 1.45 : 1))
    if (size * (lines.length > 1 ? 1.25 : 1) > best.size * (best.lines.length > 1 ? 1.25 : 1)) best = { size, lines }
  }
  return best
}

export function screenTitleTexture(caption: string) {
  const split = caption.lastIndexOf(' · ')
  const title = (split > 0 ? caption.slice(0, split) : caption).toLocaleUpperCase('pt-BR')
  const time = split > 0 ? caption.slice(split + 3) : ''
  const texture = paintedTexture(2048, 858, (ctx) => {
    const margin = 128
    drawMark(ctx, margin, 104, 128, RED, WHITE)
    const { size, lines } = fitTitle(ctx, title, 2048 - margin * 2, 340)
    ctx.fillStyle = WHITE
    ctx.textBaseline = 'alphabetic'
    ctx.font = `${size}px ${DISPLAY_FONT}`
    lines.forEach((line, i) => ctx.fillText(line, margin - size * 0.03, 742 - (lines.length - 1 - i) * size * 0.9))
    ctx.font = `600 54px ${TEXT_FONT}`
    ctx.textAlign = 'right'
    ctx.fillText(time, 2048 - margin, 186)
  }, [`100px ${DISPLAY_FONT}`, `600 54px ${TEXT_FONT}`])
  texture.anisotropy = 4
  return texture
}

export function packagingTexture(cup: boolean) {
  const texture = cup
    ? paintedTexture(1024, 512, (ctx) => {
        ctx.fillStyle = RED
        ctx.fillRect(0, 0, 1024, 512)
        drawMark(ctx, 512 - 84, 512 / 2 - 104, 176, WHITE, BEAM)
      })
    : paintedTexture(1536, 512, (ctx) => {
        ctx.fillStyle = WHITE
        ctx.fillRect(0, 0, 1536, 512)
        ctx.fillStyle = RED
        for (let x = 64; x < 1536; x += 256) ctx.fillRect(x, 0, 128, 512)
        ctx.fillStyle = WHITE
        ctx.beginPath()
        ctx.roundRect(768 - 170, 92, 340, 328, 54)
        ctx.fill()
        drawMark(ctx, 768 - 118, 256 - 118, 236, RED, INK)
      })
  texture.anisotropy = 8
  return texture
}

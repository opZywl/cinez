import * as THREE from 'three'

function canvas(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return [c, c.getContext('2d')!] as const
}

export function coneTexture() {
  const [c, ctx] = canvas(128, 256)
  const img = ctx.createImageData(128, 256)
  for (let y = 0; y < 256; y++) {
    const t = 1 - y / 255
    const spread = 0.08 + t * 0.9
    const fall = Math.pow(1 - t, 1.6) * (0.25 + 0.75 * Math.min(1, t * 12))
    for (let x = 0; x < 128; x++) {
      const u = (x / 127 - 0.5) * 2
      const g = Math.exp(-Math.pow(u / spread, 2) * 2.2)
      const a = Math.min(1, g * fall * 1.25)
      const i = (y * 128 + x) * 4
      img.data[i] = img.data[i + 1] = img.data[i + 2] = 255
      img.data[i + 3] = a * 255
    }
  }
  ctx.putImageData(img, 0, 0)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function radialTexture(inner = 'rgba(255,255,255,1)', size = 256) {
  const [c, ctx] = canvas(size, size)
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  g.addColorStop(0, inner)
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function screenTitleTexture(cinema: string, line: string) {
  const [c, ctx] = canvas(2048, 858)
  ctx.clearRect(0, 0, c.width, c.height)
  ctx.fillStyle = '#fff'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = '600 150px -apple-system, "SF Pro Display", Inter, Helvetica, Arial, sans-serif'
  ;(ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '4px'
  ctx.fillText(cinema, c.width / 2 + 2, c.height / 2 - 40)
  ctx.font = '500 46px -apple-system, "SF Pro Text", Inter, Helvetica, Arial, sans-serif'
  ;(ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '10px'
  ctx.globalAlpha = 0.7
  ctx.fillText(line.toUpperCase(), c.width / 2 + 5, c.height / 2 + 110)
  const tex = new THREE.CanvasTexture(c)
  tex.anisotropy = 4
  return tex
}

export function packagingTexture(cup: boolean) {
  const [c, ctx] = canvas(cup ? 1024 : 1536, 576)
  const cream = '#fff1d3'
  const gold = '#fbbd5f'
  ctx.fillStyle = '#8e0d25'
  ctx.fillRect(0, 0, c.width, c.height)
  if (!cup) {
    ctx.fillStyle = cream
    for (let x = 0; x < c.width; x += 128) ctx.fillRect(x, 0, 64, c.height)
  }
  for (const y of [0, c.height - 44]) {
    ctx.fillStyle = '#610d1c'
    ctx.fillRect(0, y, c.width, 44)
    ctx.fillStyle = gold
    ctx.fillRect(0, y + 9, c.width, 5)
    ctx.fillRect(0, y + 24, c.width, 10)
  }
  ctx.translate(c.width / 2, c.height / 2)
  ctx.scale(cup ? 0.88 : 1, 1)
  ctx.fillStyle = '#360f17'
  ctx.strokeStyle = gold
  ctx.beginPath()
  ctx.arc(0, 0, 182, 0, Math.PI * 2)
  ctx.fill()
  ctx.lineWidth = 10
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(0, 0, 164, 0, Math.PI * 2)
  ctx.lineWidth = 3
  ctx.stroke()
  ctx.fillStyle = cream
  ctx.font = '900 104px "DM Sans", Arial, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('Cinez', 0, 32, 284)
  ctx.fillStyle = gold
  ctx.font = 'bold 33px Arial'
  ctx.fillText('✦   ✦   ✦', 0, -65)
  ctx.fillRect(-76, 73, 152, 5)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

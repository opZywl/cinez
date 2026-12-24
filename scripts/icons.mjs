import { readFile, writeFile } from 'node:fs/promises'
import sharp from 'sharp'
import { MARK_CUSHION, MARK_FRAME } from '../src/lib/mark.ts'

const RED = '#dc2a13'
const out = (name) => new URL(`../public/${name}`, import.meta.url)

function draw(mark, radius = 0) {
  const scale = mark / 56
  const offset = Number((32 - 32 * scale).toFixed(3))
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="${radius}" fill="${RED}"/>
  <g transform="translate(${offset} ${offset}) scale(${Number(scale.toFixed(4))})">
    <path fill="#fff" d="${MARK_FRAME}"/>
    <path fill="#ffeb9c" d="${MARK_CUSHION}"/>
  </g>
</svg>
`
}

const png = (svg, size) =>
  sharp(Buffer.from(svg), { density: Math.max(72, (72 * size) / 64) * 2 })
    .resize(size, size)
    .png({ compressionLevel: 9, palette: true, quality: 100 })
    .toBuffer()

async function ico(svg, sizes) {
  const images = await Promise.all(sizes.map((size) => png(svg, size)))
  const head = Buffer.alloc(6 + 16 * sizes.length)
  head.writeUInt16LE(1, 2)
  head.writeUInt16LE(sizes.length, 4)
  let offset = head.length
  images.forEach((image, i) => {
    const at = 6 + 16 * i
    head.writeUInt8(sizes[i], at)
    head.writeUInt8(sizes[i], at + 1)
    head.writeUInt16LE(1, at + 4)
    head.writeUInt16LE(32, at + 6)
    head.writeUInt32LE(image.length, at + 8)
    head.writeUInt32LE(offset, at + 12)
    offset += image.length
  })
  return Buffer.concat([head, ...images])
}

const tab = draw(48, 15)
const app = draw(42, 14)
const files = {
  'favicon.svg': tab,
  'favicon.ico': await ico(tab, [16, 32, 48]),
  'icon-192.png': await png(app, 192),
  'icon-512.png': await png(app, 512),
  'icon-maskable-512.png': await png(draw(37), 512),
  'apple-touch-icon.png': await png(draw(42), 180),
}

for (const [name, data] of Object.entries(files)) {
  await writeFile(out(name), data)
  console.log(`${name} ${(await readFile(out(name))).length} bytes`)
}

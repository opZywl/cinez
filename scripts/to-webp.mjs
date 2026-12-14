import { readdir, readFile, writeFile, unlink } from 'node:fs/promises'
import { join, extname, basename } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const dir = fileURLToPath(new URL('../docs/screenshots/', import.meta.url))
const files = (await readdir(dir)).filter((name) => /\.(jpe?g|png)$/i.test(name))

if (files.length === 0) {
  console.log('Nenhum JPG/PNG para converter.')
  process.exit(0)
}

for (const name of files) {
  const input = join(dir, name)
  const outName = `${basename(name, extname(name))}.webp`
  const out = join(dir, outName)
  const buf = await sharp(await readFile(input)).webp({ quality: 100, effort: 6 }).toBuffer()
  await writeFile(out, buf)
  await unlink(input)
  console.log(`${name} → ${outName} (${Math.round(buf.length / 1024)} KB)`)
}

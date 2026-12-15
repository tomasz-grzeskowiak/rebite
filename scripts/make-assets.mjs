// Generates the app's static assets from the sources in /design.
// Run with `npm run assets` after changing a sticker or the icon.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = new URL('../', import.meta.url)
const out = (p) => fileURLToPath(new URL(`public/${p}`, root))
const src = (p) => fileURLToPath(new URL(`design/${p}`, root))

await mkdir(out('stickers'), { recursive: true })
await mkdir(out('icons'), { recursive: true })

// Stickers: 1254 px transparent PNG masters, shown at most ~330 px wide, so 640 px covers 2x screens.
for (const name of ['another', 'never-again', 'welcome', 'thinking', 'so-good', 'ordered']) {
  await sharp(await readFile(src(`stickers/${name}.png`)))
    .resize({ width: 640, withoutEnlargement: true })
    .webp({ quality: 82 })
    .toFile(out(`stickers/${name}.webp`))
}

// GIF surgery without a decoder: walk the blocks, drop the NETSCAPE2.0 loop
// block so the animation plays once, and optionally drop trailing frames so it
// stops on the punchline ("ANOTHER!", "DELICIOUS!").
function playOnce(gif, { keepFrames = Infinity } = {}) {
  let i = 13
  if (gif[10] & 0x80) i += 3 * 2 ** ((gif[10] & 7) + 1)
  const skipSubBlocks = (at) => {
    while (gif[at] !== 0) at += gif[at] + 1
    return at + 1
  }
  const parts = [gif.subarray(0, i)]
  let frameStart = i
  let frames = 0
  while (i < gif.length && gif[i] !== 0x3b) {
    if (gif[i] === 0x21) {
      const end = skipSubBlocks(i + 2)
      const isLoop = gif[i + 1] === 0xff && gif.subarray(i + 3, i + 14).toString() === 'NETSCAPE2.0'
      if (isLoop) {
        parts.push(gif.subarray(frameStart, i))
        frameStart = end
      }
      i = end
    } else if (gif[i] === 0x2c) {
      let at = i + 10
      if (gif[i + 9] & 0x80) at += 3 * 2 ** ((gif[i + 9] & 7) + 1)
      i = skipSubBlocks(at + 1)
      frames += 1
      if (frames <= keepFrames) parts.push(gif.subarray(frameStart, i))
      frameStart = i
    } else {
      throw new Error(`Unexpected GIF block 0x${gif[i].toString(16)} at ${i}`)
    }
  }
  parts.push(Buffer.from([0x3b]))
  return Buffer.concat(parts)
}

const animations = [
  // Kitchen scene: frame 8 is the "ANOTHER!" shout; frame 9 drops the bubble.
  { name: 'another-kitchen', keepFrames: 8 },
  { name: 'delicious' },
]
for (const { name, keepFrames } of animations) {
  const gif = await readFile(src(`stickers/${name}-animated.gif`))
  await writeFile(out(`stickers/${name}-once.gif`), playOnce(gif, { keepFrames }))
}

// Reduced motion: the kitchen shout as a still.
await sharp(await readFile(src('stickers/another-kitchen-animated.gif')), { page: 7 })
  .webp({ quality: 85 })
  .toFile(out('stickers/another-kitchen.webp'))

// App icons from the SVG master.
const icon = await readFile(src('icon.svg'))
const maskable = await readFile(src('icon-maskable.svg'))
for (const size of [192, 512]) {
  await sharp(icon, { density: 384 }).resize(size, size).png().toFile(out(`icons/icon-${size}.png`))
}
await sharp(maskable, { density: 384 }).resize(512, 512).png().toFile(out('icons/icon-maskable-512.png'))
await sharp(maskable, { density: 384 }).resize(180, 180).png().toFile(out('icons/apple-touch-icon.png'))
await writeFile(out('favicon.svg'), icon)

console.log('Assets written to public/')

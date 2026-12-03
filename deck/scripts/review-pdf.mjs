// Exports one PNG per slide and a 16:9 PDF with one page per slide.
// Every slide is captured with reduced motion, so the page is the final state,
// never a frame in the middle of an animation.
//
//   npm run dev            (in another terminal)
//   npm run review:pdf     [-- --lang en] [-- --theme light] [-- --url http://localhost:5173]
//   npm run review:pdf -- --per-slide
//
// It needs agent-browser and ImageMagick on the PATH. The output lives in
// review/ and is not committed.
import { spawnSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`)
  return i > -1 ? process.argv[i + 1] : fallback
}
const lang = arg('lang', 'es')
const theme = arg('theme', 'dark')
const base = arg('url', 'http://localhost:5173')
const perSlide = process.argv.includes('--per-slide')
if (theme !== 'dark' && theme !== 'light') throw new Error(`unknown theme "${theme}": use dark or light`)
const suffix = theme === 'dark' ? '' : `-${theme}`
const outDir = resolve('review', 'pdf', `${lang}${suffix}`)
const session = 'deck-pdf'

const { talk } = await import(pathToFileURL(resolve('src/show/talk.ts')).href)
mkdirSync(outDir, { recursive: true })

const run = (...args) => {
  const result = spawnSync('agent-browser', args, {
    env: { ...process.env, AGENT_BROWSER_SESSION: session },
    encoding: 'utf8',
  })
  if (result.status !== 0) {
    throw new Error(`agent-browser ${args.join(' ')} failed:\n${result.stderr || result.stdout}`)
  }
  return result
}
const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms)
const pad = (n) => String(n).padStart(2, '0')

// Reduced motion makes every scene show its final state, including the parable
// and the pilot, which otherwise wait for their animation to finish.
run('set', 'viewport', '1920', '1080')
run('set', 'media', theme, 'reduced-motion')

const files = []
let n = 0
for (const chapter of talk.chapters) {
  for (const slide of chapter.slides) {
    n += 1
    const lastStop = slide.layout === 'journey' ? 1 : 0
    const file = resolve(outDir, `${pad(n)}-${slide.id}.png`)
    run('open', `${base}/?lang=${lang}&theme=${theme}#/${chapter.id}/${slide.id}/${lastStop}`)
    run('reload')
    sleep(900)
    // The clock and the navigation arrows are controls, not part of the slide.
    run('eval', "document.querySelector('.layer[data-layer=\"overlay\"]')?.remove()")
    run('screenshot', file)
    files.push(file)
    console.log(`${pad(n)} ${slide.id}`)
  }
}
run('close')

const pdf = resolve('review', `deck-${lang}${suffix}.pdf`)
const montage = spawnSync('magick', ['-density', '144', ...files, pdf], { encoding: 'utf8' })
if (montage.status !== 0) {
  throw new Error(`magick failed:\n${montage.stderr || montage.stdout}`)
}
console.log(`\n${files.length} slides -> ${pdf}`)

if (perSlide) {
  const slidesDir = resolve(outDir, 'slides')
  mkdirSync(slidesDir, { recursive: true })
  for (const file of files) {
    const name = file.split('/').pop().replace(/\.png$/, '.pdf')
    const one = spawnSync('magick', ['-density', '144', file, resolve(slidesDir, name)], { encoding: 'utf8' })
    if (one.status !== 0) {
      throw new Error(`magick failed for ${file}:\n${one.stderr || one.stdout}`)
    }
  }
  console.log(`${files.length} single-slide PDFs -> ${slidesDir}`)
}

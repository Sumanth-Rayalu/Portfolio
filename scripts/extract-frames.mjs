import { copyFileSync, readdirSync, statSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'
import { milestones, segments } from './cinematic-edit.mjs'
import { directory, home, json, root, run, source, video } from './media.mjs'

const full = process.argv.includes('--full')
const { metadata, timestamps } = video()
if (milestones.finalApproach >= timestamps.at(-1)) {
  throw new Error('Calibrate cinematic-edit.mjs against the replacement footage before extracting.')
}

const width = 128
const height = 72
const pixels = width * height
const luminance = run('ffmpeg', [
  '-v', 'error', '-i', source, '-vf', `scale=${width}:${height},format=gray`,
  '-fps_mode', 'passthrough', '-f', 'rawvideo', '-threads', '1', 'pipe:1',
], 'buffer')
if (luminance.length !== pixels * timestamps.length) throw new Error('Motion analysis frame count differs from FFprobe.')

function difference(first, second) {
  let sum = 0
  // Weight the subject and surrounding architectural parallax over the dark edges.
  for (let y = 4; y < height - 8; y++) {
    for (let x = 24; x < width - 24; x++) {
      const offset = y * width + x
      sum += Math.abs(luminance[first * pixels + offset] - luminance[second * pixels + offset])
    }
  }
  return sum / ((height - 12) * (width - 48))
}

const anchors = new Set(Object.values(milestones).map((time) =>
  timestamps.reduce((nearest, entry, index) =>
    Math.abs(entry - time) < Math.abs(timestamps[nearest] - time) ? index : nearest, 0),
))
const selected = [0]
let phase = segments[0]
let schedule = 1 / phase.fps
for (let index = 1; index < timestamps.length; index++) {
  const time = timestamps[index]
  const nextPhase = segments.find(({ until }) => time < until)
  if (nextPhase !== phase) {
    phase = nextPhase
    schedule = timestamps[selected.at(-1)] + 1 / phase.fps
  }
  const next = timestamps[index + 1] ?? Infinity
  const onGrid = Math.abs(schedule - time) <= Math.abs(next - schedule) || time >= schedule
  const motion = !full && !onGrid && difference(selected.at(-1), index) > 3.4
  if (full || anchors.has(index) || onGrid || motion || index === timestamps.length - 1) {
    selected.push(index)
    if (onGrid) while (schedule <= time + (next - time) / 2 && Number.isFinite(next)) schedule += 1 / phase.fps
    if (motion) schedule = time + 1 / phase.fps
  }
}

const output = directory(full ? join(root, 'artifacts/comparison') : home)
const prefix = full ? '/artifacts/comparison/' : '/assets/obsidian/home/'
const variants = { desktop: { width: 1920, quality: 86 }, mobile: { width: 1280, quality: 81 } }
const totalBytes = {}
const targetDimensions = {}
const posterSizes = {}
const ranges = []
for (const index of selected) {
  const previous = ranges.at(-1)
  if (previous && previous.end + 1 === index) previous.end = index
  else ranges.push({ start: index, end: index })
}
const select = ranges.map(({ start, end }) => start === end ? `eq(n,${start})` : `between(n,${start},${end})`).join('+')
const filename = (index) => `frame_${String(index + 1).padStart(4, '0')}.webp`
const frames = selected.map((sourceIndex, index) => ({
  sourceIndex, time: timestamps[sourceIndex],
  desktop: `${prefix}desktop/${filename(index)}`,
  mobile: `${prefix}${full ? 'desktop' : 'mobile'}/${filename(index)}`,
}))
directory(join(output, 'posters'))

for (const [name, settings] of Object.entries(full ? { desktop: variants.desktop } : variants)) {
  const folder = directory(join(output, name))
  const quarterTurn = Math.abs(metadata.rotation % 180) === 90
  const nativeWidth = quarterTurn ? metadata.height : metadata.width
  const nativeHeight = quarterTurn ? metadata.width : metadata.height
  const sampleAspect = metadata.sampleAspect.split(':').map(Number)
  const aspect = nativeWidth / nativeHeight * (quarterTurn ? sampleAspect[1] / sampleAspect[0] : sampleAspect[0] / sampleAspect[1])
  const targetWidth = Math.floor(Math.min(nativeWidth, settings.width) / 2) * 2
  const targetHeight = Math.round(targetWidth / aspect / 2) * 2
  targetDimensions[name] = { width: targetWidth, height: targetHeight }
  const scale = `scale=${targetWidth}:${targetHeight}:flags=lanczos,setsar=1`
  run('ffmpeg', [
    '-hide_banner', '-loglevel', 'error', '-y', '-filter_threads', '4', '-i', source,
    '-vf', `select='${select}',${scale}`, '-fps_mode', 'passthrough', '-an',
    '-c:v', 'libwebp', '-quality', String(settings.quality), '-compression_level', '4',
    '-threads', '4', join(folder, 'frame_%04d.webp'),
  ])
  const names = new Set(selected.map((_, index) => filename(index)))
  for (const file of readdirSync(folder)) {
    if (/^frame_\d+\.webp$/.test(file) && !names.has(file)) unlinkSync(join(folder, file))
  }
  const sizes = [...names].map((file) => statSync(join(folder, file)).size)
  totalBytes[name] = { sum: sizes.reduce((sum, size) => sum + size, 0), max: Math.max(...sizes) }
  for (const [poster, index] of [['opening', 0], ['final', selected.length - 1]]) {
    const destination = join(output, 'posters', `${poster}-${name}.webp`)
    copyFileSync(join(folder, filename(index)), destination)
    posterSizes[`${poster}-${name}`] = statSync(destination).size
  }
  console.log(`${name}: ${selected.length} frames, ${(totalBytes[name].sum / 1e6).toFixed(2)} MB`)
}

json(join(output, 'manifest.json'), {
  version: 1, source: metadata, totalFrames: frames.length, frames,
  dimensions: full ? { ...targetDimensions, mobile: targetDimensions.desktop } : targetDimensions,
  bytes: totalBytes, posterBytes: posterSizes,
  milestones: { ...milestones, final: timestamps.at(-1) },
  finalPortraitIndex: frames.length - 1,
  extraction: {
    mode: full ? 'full' : 'adaptive', variants,
    luminanceThreshold: 3.4, segments: segments.map(({ until, fps }) => ({ until: Number.isFinite(until) ? until : 'end', fps })),
  },
})

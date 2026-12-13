import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { home } from './media.mjs'

const info = JSON.parse(readFileSync(join(home, 'manifest.json'), 'utf8'))
assert.equal(info.frames.length, info.totalFrames)
assert.equal(info.frames[0].time, 0)
assert.equal(info.frames[0].sourceIndex, 0)
assert.equal(info.finalPortraitIndex, info.totalFrames - 1)
assert.equal(info.frames.at(-1).sourceIndex, info.source.frames - 1)
assert.equal(info.frames.at(-1).time, info.milestones.final)

for (const name of ['desktop', 'mobile']) {
  let sum = 0
  let max = 0
  assert.equal(readdirSync(join(home, name)).filter((file) => /^frame_\d+\.webp$/.test(file)).length, info.totalFrames)
  info.frames.forEach((frame, index) => {
    const filename = `frame_${String(index + 1).padStart(4, '0')}.webp`
    assert.equal(frame[name], `/assets/obsidian/home/${name}/${filename}`)
    if (index) {
      assert(frame.time > info.frames[index - 1].time)
      assert(frame.sourceIndex > info.frames[index - 1].sourceIndex)
    }
    const bytes = readFileSync(join(home, name, filename))
    assert.equal(bytes.toString('ascii', 0, 4), 'RIFF')
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP')
    // FFmpeg writes lossy RGB frames in a VP8 chunk.
    assert.equal(bytes.toString('ascii', 12, 16), 'VP8 ')
    assert.equal(bytes.readUInt16LE(26) & 0x3fff, info.dimensions[name].width)
    assert.equal(bytes.readUInt16LE(28) & 0x3fff, info.dimensions[name].height)
    sum += bytes.length
    max = Math.max(max, bytes.length)
  })
  assert.deepEqual({ sum, max }, info.bytes[name])
  for (const [poster, frame] of [['opening', info.frames[0]], ['final', info.frames.at(-1)]]) {
    const file = readFileSync(join(home, 'posters', `${poster}-${name}.webp`))
    assert.equal(file.length, info.posterBytes[`${poster}-${name}`])
    assert(file.equals(readFileSync(join(home, name, frame[name].split('/').at(-1)))))
  }
}
console.log(`Validated ${info.totalFrames} frames per variant, their dimensions, timing and all four posters.`)

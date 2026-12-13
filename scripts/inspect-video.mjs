import { join } from 'node:path'
import { directory, json, review, run, source, video } from './media.mjs'

const { metadata, timestamps } = video()
directory(review)
json(join(review, 'source-metadata.json'), { ...metadata, timestamps })
run('ffmpeg', [
  '-hide_banner', '-loglevel', 'error', '-y', '-i', source,
  '-vf', 'fps=2,scale=320:-2,tile=4x7:padding=4:margin=4', '-frames:v', '1',
  join(review, 'contact-sheet.webp'),
])
console.log(JSON.stringify(metadata, null, 2))
console.log('Frame review: artifacts/video/contact-sheet.webp (0.5 seconds per tile, left to right).')

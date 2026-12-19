import { copyFileSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { directory, json, root, run } from './media.mjs'

const source = process.argv[2]
if (!source) throw new Error('Pass the path to the Aether cinematic MP4.')
const probe = JSON.parse(run('ffprobe', ['-v','error','-select_streams','v:0','-show_entries','stream=width,height,avg_frame_rate,nb_frames','-of','json',source])).streams[0]
if (probe.width !== 1920 || probe.height !== 1080 || probe.avg_frame_rate !== '24/1' || Number(probe.nb_frames) !== 312) {
  throw new Error('Expected the 1920 × 1080, 312-frame Aether source at 24 fps.')
}
const output = directory(join(root,'public/assets/aether/home'))
const prefix = '/assets/aether/home'
const filename = i => 'frame_' + String(i + 1).padStart(4,'0') + '.webp'
const dimensions = { desktop: { width:1920,height:1080 }, mobile:{ width:1280,height:720 } }
const bytes = {}
for (const [name, {width,height}] of Object.entries(dimensions)) {
  const folder = directory(join(output,name))
  run('ffmpeg',['-v','error','-y','-filter_threads','4','-i',source,'-vf',`scale=${width}:${height}:flags=lanczos,setsar=1`,'-fps_mode','passthrough','-an','-c:v','libwebp','-quality',name === 'desktop' ? '86':'81','-compression_level','4','-threads','4',join(folder,'frame_%04d.webp')])
  bytes[name] = Array.from({length:312},(_,i)=>statSync(join(folder,filename(i))).size).reduce((a,b)=>a+b,0)
  for(const [poster,i] of [['opening',0],['final',311]]) {
    copyFileSync(join(folder,filename(i)),join(directory(join(output,'posters')),`${poster}-${name}.webp`))
  }
  console.log(name, bytes[name], 'bytes')
}
const frames = Array.from({length:312},(_,i)=>({ sourceIndex:i,time:Number((i/24).toFixed(6)),desktop:`${prefix}/desktop/${filename(i)}`,mobile:`${prefix}/mobile/${filename(i)}` }))
const dark = JSON.parse(readFileSync(join(root, 'public/assets/obsidian/home/manifest.json'), 'utf8'))
const final = frames.at(-1).time
const milestones = Object.fromEntries(Object.entries(dark.milestones).map(([name,time]) => [name, time / dark.milestones.final * final]))
json(join(output,'manifest.json'), { version:1, totalFrames:frames.length, frames, dimensions, bytes, milestones, finalPortraitIndex:311 })

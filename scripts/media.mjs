import { existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'

export const root = fileURLToPath(new URL('..', import.meta.url))
export const source = [join(root, 'assets-source/home-avatar.mp4'), join(root, 'asset-source/home-avatar.mp4')]
  .find(existsSync)
export const home = join(root, 'public/assets/obsidian/home')
export const review = join(root, 'artifacts/video')

function binary(name) {
  const override = process.env[name.toUpperCase() + '_PATH']
  if (override) return override
  const tools = join(root, '.tools')
  const suffix = process.platform === 'win32' ? '.exe' : ''
  const local = existsSync(tools) && readdirSync(tools, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => join(tools, entry.name, 'bin', name + suffix))
    .find(existsSync)
  return local || name
}

export function run(name, args, encoding = 'utf8') {
  const result = spawnSync(binary(name), args, { cwd: root, encoding, maxBuffer: 96 * 1024 * 1024, windowsHide: true })
  if (result.error || result.status !== 0) {
    throw new Error(`${name}: ${result.error || String(result.stderr)}\nInstall FFmpeg and FFprobe or set FFMPEG_PATH and FFPROBE_PATH.`)
  }
  return result.stdout
}

export function video() {
  if (!source) throw new Error('Place home-avatar.mp4 in assets-source/ or asset-source/.')
  const probe = JSON.parse(run('ffprobe', [
    '-v', 'error', '-select_streams', 'v:0', '-show_streams', '-show_format', '-show_frames',
    '-show_entries', 'frame=best_effort_timestamp_time,duration_time:stream:format',
    '-of', 'json', source,
  ]))
  const stream = probe.streams[0]
  const start = Number(probe.frames[0].best_effort_timestamp_time)
  const timestamps = probe.frames.map((frame) => Number((Number(frame.best_effort_timestamp_time) - start).toFixed(6)))
  if (timestamps.some((time, index) => !Number.isFinite(time) || (index > 0 && time <= timestamps[index - 1]))) {
    throw new Error('FFprobe returned invalid or non-increasing presentation timestamps.')
  }
  const interval = timestamps[1] - timestamps[0]
  const metadata = {
    duration: Number(probe.format.duration), videoDuration: Number(stream.duration ?? probe.format.duration),
    width: stream.width, height: stream.height, fps: stream.avg_frame_rate, nominalFps: stream.r_frame_rate,
    frames: timestamps.length, codec: stream.codec_name, bytes: statSync(source).size,
    aspect: stream.display_aspect_ratio ?? `${stream.width}:${stream.height}`,
    sampleAspect: stream.sample_aspect_ratio ?? '1:1',
    pixelFormat: stream.pix_fmt, colourSpace: stream.color_space ?? null, colourRange: stream.color_range ?? null,
    primaries: stream.color_primaries ?? null, transfer: stream.color_transfer ?? null,
    rotation: Number(stream.side_data_list?.find((item) => 'rotation' in item)?.rotation ?? stream.tags?.rotate ?? 0),
    variableFrameRate: timestamps.slice(1).some((time, index) => Math.abs(time - timestamps[index] - interval) > 0.0001),
  }
  return { metadata, timestamps }
}

export function json(path, value) {
  writeFileSync(path, JSON.stringify(value, null, 2) + '\n')
}

export function directory(path) {
  mkdirSync(path, { recursive: true })
  return path
}

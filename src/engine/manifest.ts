export type Variant = 'desktop' | 'mobile'
export type Dimensions = { width: number; height: number }
export type Frame = Record<Variant, string> & { time: number; sourceIndex: number }
export type Milestones = Record<'opening' | 'approach' | 'arms' | 'orbit' | 'profile' | 'frontal' | 'portrait' | 'finalApproach' | 'final', number>

export interface Manifest {
  frames: Frame[]
  dimensions: Record<Variant, Dimensions>
  milestones: Milestones
  finalPortraitIndex: number
}

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Expected a manifest object.')
  return value as Record<string, unknown>
}

function number(value: unknown, integer = false) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || (integer && !Number.isInteger(value))) {
    throw new Error('Invalid manifest number.')
  }
  return value
}

function url(value: unknown) {
  if (typeof value !== 'string' || !/^\/(?:assets\/(?:obsidian|aether)\/home|artifacts\/comparison)\/(?:desktop|mobile)\/frame_\d+\.webp$/.test(value)) {
    throw new Error('Invalid frame path.')
  }
  return value
}

function size(value: unknown) {
  const entry = record(value)
  const width = number(entry.width, true)
  const height = number(entry.height, true)
  if (!width || !height) throw new Error('Invalid frame dimensions.')
  return { width, height }
}

export function parseManifest(value: unknown): Manifest {
  const entry = record(value)
  if (entry.version !== 1 || !Array.isArray(entry.frames) || !entry.frames.length || entry.totalFrames !== entry.frames.length) {
    throw new Error('Unsupported or empty frame manifest.')
  }
  const frames = entry.frames.map((raw: unknown) => {
    const frame = record(raw)
    return {
      time: number(frame.time), sourceIndex: number(frame.sourceIndex, true),
      desktop: url(frame.desktop), mobile: url(frame.mobile),
    }
  })
  const finalPortraitIndex = number(entry.finalPortraitIndex, true)
  if (frames[0].time !== 0 || frames[0].sourceIndex !== 0 || finalPortraitIndex !== frames.length - 1 ||
    frames.some((frame, index) => index > 0 && (frame.time <= frames[index - 1].time || frame.sourceIndex <= frames[index - 1].sourceIndex))) {
    throw new Error('Invalid frame ordering.')
  }
  const times = record(entry.milestones)
  const milestones = {
    opening: number(times.opening), approach: number(times.approach), arms: number(times.arms),
    orbit: number(times.orbit), profile: number(times.profile), frontal: number(times.frontal),
    portrait: number(times.portrait), finalApproach: number(times.finalApproach), final: number(times.final),
  }
  const orderedTimes = Object.values(milestones)
  if (milestones.opening !== 0 || milestones.final !== frames[finalPortraitIndex].time ||
    orderedTimes.some((time, index) => index > 0 && time < orderedTimes[index - 1])) {
    throw new Error('Invalid cinematic milestones.')
  }
  const dimensions = record(entry.dimensions)
  return { frames, milestones, finalPortraitIndex, dimensions: { desktop: size(dimensions.desktop), mobile: size(dimensions.mobile) } }
}

export function nearestFrame(frames: Frame[], time: number) {
  let low = 0
  let high = frames.length - 1
  while (low < high) {
    const middle = Math.floor((low + high) / 2)
    if (frames[middle].time < time) low = middle + 1
    else high = middle
  }
  return low > 0 && time - frames[low - 1].time <= frames[low].time - time ? low - 1 : low
}

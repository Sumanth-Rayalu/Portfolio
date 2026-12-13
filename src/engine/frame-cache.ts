import type { Dimensions, Frame, Variant } from './manifest'

export type DecodedFrame = { image: CanvasImageSource; width: number; height: number; close: () => void }

export async function decodeFrame(url: string, signal: AbortSignal): Promise<DecodedFrame> {
  const response = await fetch(url, { signal })
  if (!response.ok) throw new Error(`Frame request failed (${response.status}).`)
  const blob = await response.blob()
  signal.throwIfAborted()
  if (typeof createImageBitmap === 'function') {
    const image = await createImageBitmap(blob)
    return { image, width: image.width, height: image.height, close: () => image.close() }
  }
  const image = new Image()
  const objectUrl = URL.createObjectURL(blob)
  image.src = objectUrl
  try {
    await image.decode()
    return { image, width: image.naturalWidth, height: image.naturalHeight, close: () => image.removeAttribute('src') }
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

export class FrameCache {
  private entries = new Map<number, DecodedFrame>()
  bytes = 0

  constructor(private readonly budget: number) {}

  has(index: number) { return this.entries.has(index) }

  insert(index: number, frame: DecodedFrame, protectedIndex = -1) {
    this.remove(index)
    const bytes = frame.width * frame.height * 4
    if (bytes > this.budget) {
      frame.close()
      return
    }
    this.entries.set(index, frame)
    this.bytes += bytes
    for (const oldest of this.entries.keys()) {
      if (this.bytes <= this.budget) break
      if (oldest !== protectedIndex && oldest !== index) this.remove(oldest)
    }
    if (this.bytes > this.budget) this.remove(protectedIndex)
  }

  get(index: number) {
    const frame = this.entries.get(index)
    if (frame) {
      this.entries.delete(index)
      this.entries.set(index, frame)
    }
    return frame
  }

  nearest(index: number, frames: Frame[]) {
    let distance = Infinity
    let nearest = -1
    for (const candidate of this.entries.keys()) {
      const gap = Math.abs(frames[candidate].time - frames[index].time)
      if (gap < distance) {
        distance = gap
        nearest = candidate
      }
    }
    return nearest
  }

  clear() {
    for (const index of this.entries.keys()) this.remove(index)
  }

  private remove(index: number) {
    const frame = this.entries.get(index)
    if (!frame) return
    this.entries.delete(index)
    this.bytes -= frame.width * frame.height * 4
    frame.close()
  }
}

export function priorities(index: number, direction: number, length: number, radius: number, origins: number[] = []) {
  const nearby = [index]
  for (let offset = 1; offset <= radius; offset++) {
    nearby.push(index + offset * direction)
    if (offset <= Math.ceil(radius / 3)) nearby.push(index - offset * direction)
  }
  return [...new Set([...nearby, ...origins])].filter((item) => item >= 0 && item < length)
}

export class FrameQueue {
  readonly cache: FrameCache
  private active = new Map<number, AbortController>()
  private failures = new Set<number>()
  private order: number[] = []
  private target = -1
  private disposed = false
  private paused = false
  private readonly capacity: number
  displayed = -1
  peakBytes = 0
  requests = 0

  constructor(
    private readonly frames: Frame[],
    private readonly variant: Variant,
    private readonly available: () => void,
    private readonly concurrency: number,
    dimensions: Dimensions,
    budget: number,
  ) {
    const frameBytes = dimensions.width * dimensions.height * 4
    this.capacity = Math.max(2, Math.floor(budget / frameBytes))
    this.cache = new FrameCache(this.capacity * frameBytes)
  }

  seek(index: number, direction: number, radius: number, anchors: number[] = []) {
    if (this.target !== index) {
      this.target = index
      this.failures.delete(index)
    }
    this.order = priorities(index, direction, this.frames.length, radius, anchors).slice(0, this.capacity - 1)
    for (const [item, controller] of this.active) {
      if (!this.order.includes(item) && Math.abs(index - item) > radius + 2) controller.abort()
    }
    this.pump()
  }

  pause(paused: boolean) {
    this.paused = paused
    if (paused) for (const controller of this.active.values()) controller.abort()
    else this.pump()
  }

  destroy() {
    this.disposed = true
    for (const controller of this.active.values()) controller.abort()
    this.cache.clear()
  }

  private pump() {
    if (this.disposed || this.paused) return
    for (const index of this.order) {
      if (this.active.size >= this.concurrency) break
      if (this.cache.has(index) || this.active.has(index) || this.failures.has(index)) continue
      const controller = new AbortController()
      this.active.set(index, controller)
      this.requests++
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(8_000)])
      void decodeFrame(this.frames[index][this.variant], signal).then((frame) => {
        if (signal.aborted || this.disposed) {
          frame.close()
          if (!controller.signal.aborted) this.failures.add(index)
          return
        }
        this.cache.insert(index, frame, this.displayed)
        this.peakBytes = Math.max(this.peakBytes, this.cache.bytes)
        this.available()
      }).catch(() => {
        if (!controller.signal.aborted) this.failures.add(index)
      }).finally(() => {
        this.active.delete(index)
        this.pump()
      })
    }
  }
}

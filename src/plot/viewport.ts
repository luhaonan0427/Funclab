import { fitY, type Bounds } from '../math/plot.ts'
import type { Curve } from '../experiments/model.ts'

export function numeric(value: number, digits = 7) {
  if (value === 0) return '0'
  return Number(value.toPrecision(digits)).toString()
}

// Very narrow windows around a large offset can no longer resolve adjacent pixels.
export function validAxis(min: number, max: number) {
  return Number.isFinite(min) && Number.isFinite(max) && max > min
    && max - min < 1e100 && max - min >= Math.max(1e-12, Math.abs(min) * 1e-10, Math.abs(max) * 1e-10)
}

export function validView(b: Bounds) {
  return validAxis(b.xMin, b.xMax) && validAxis(b.yMin, b.yMax)
}

export function fittedView(fn: Curve, xMin: number, xMax: number): Bounds {
  const result = fitY(fn, xMin, xMax)
  if (result && validAxis(result.yMin, result.yMax)) return { xMin, xMax, ...result }
  return { xMin, xMax, yMin: -5, yMax: 5 }
}

export function zoom(b: Bounds, factor: number, x = .5, y = .5): Bounds {
  const dx = (b.xMax - b.xMin) * (1 - factor)
  const dy = (b.yMax - b.yMin) * (1 - factor)
  const next = {
    xMin: b.xMin + dx * x, xMax: b.xMax - dx * (1 - x),
    yMin: b.yMin + dy * (1 - y), yMax: b.yMax - dy * y,
  }
  return validView(next) ? next : b
}

export function grid(min: number, max: number, capacity: number) {
  const unit = (max - min) / Math.max(2, capacity)
  const scale = 10 ** Math.floor(Math.log10(unit))
  const step = ([1, 2, 2.5, 5, 10].find(n => n * scale >= unit) ?? 10) * scale
  // Bound the number of labels even at the limits of floating point precision.
  const start = Math.ceil(min / step)
  const count = Math.min(100, Math.floor(max / step) - start + 1)
  const ticks = Array.from({ length: count }, (_,i) => Number(((start + i) * step).toPrecision(14)))
  return { step, ticks }
}

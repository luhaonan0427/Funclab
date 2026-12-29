export type Bounds = { xMin: number; xMax: number; yMin: number; yMax: number }
type Curve = (x: number) => number | null

/** Estimate a useful vertical scale without letting a few samples near poles dominate. */
export function fitY(fn: Curve, xMin: number, xMax: number): Pick<Bounds, 'yMin' | 'yMax'> | null {
  const span = xMax - xMin
  if (!Number.isFinite(span) || span <= 0) return null
  const values: number[] = []
  for (let i = 0; i <= 512; i++) {
    const y = fn(xMin + span * (i / 512))
    if (y !== null && Number.isFinite(y)) values.push(y)
  }
  if (!values.length) return null
  values.sort((a, b) => a - b)
  const last = values.length - 1
  const cut = Math.floor(values.length * .05)
  const low = values[cut], high = values[last - cut]
  const middle = high - low
  let min = values[0], max = values[last]
  if (middle > 0) {
    if (low - min > 2 * middle) min = low
    if (max - high > 2 * middle) max = high
  }
  const scale = Math.max(Math.abs(min), Math.abs(max))
  const pad = min === max
    ? Math.max(1, scale * .1)
    : Math.max((max - min) * .12, scale * Number.EPSILON * 32, Number.MIN_VALUE)
  const yMin = min - pad, yMax = max + pad
  return Number.isFinite(yMax - yMin) && yMin < yMax ? { yMin, yMax } : null
}

/** SVG coordinates are relative to the top-left corner of the plot, in pixels. */
export function plotPath(fn: Curve, view: Bounds, width: number, height: number): string {
  const { xMin, xMax, yMin, yMax } = view
  const dx = xMax - xMin, dy = yMax - yMin
  if (![width, height, dx, dy].every(n => Number.isFinite(n) && n > 0)) return ''

  function sample(px: number) {
    const y = fn(xMin + (px / width) * dx)
    if (y === null) return NaN
    const py = (yMax - y) / dy * height
    return Number.isFinite(py) ? py : NaN
  }

  let path = ''
  let drawing = false
  function segment(x0: number, y0: number, x1: number, y1: number) {
    // Clip in y before serializing. A steep straight line can cross both borders.
    const start = Math.max(0, Math.min(height, y0))
    const end = Math.max(0, Math.min(height, y1))
    if (start === end && y0 !== y1) {
      drawing = false
      return
    }
    const at = (y: number) => x0 + (x1 - x0) * ((y - y0) / (y1 - y0))
    if (!drawing || start !== y0) {
      path += 'M' + (start === y0 ? x0 : at(start)).toFixed(2) + ' ' + start.toFixed(2)
    }
    path += 'L' + (end === y1 ? x1 : at(end)).toFixed(2) + ' ' + end.toFixed(2)
    drawing = end === y1
  }

  let budget = 0
  function trace(x0: number, y0: number, x1: number, y1: number, depth: number) {
    if (--budget < 0) {
      drawing = false
      return
    }
    const xm = (x0 + x1) / 2, ym = sample(xm)
    if ((y0 < 0 && ym < 0 && y1 < 0) || (y0 > height && ym > height && y1 > height)
      || (Number.isNaN(y0) && Number.isNaN(ym) && Number.isNaN(y1))) {
      drawing = false
      return
    }
    // A nearly linear segment is safe even when very steep. Subdivide large
    // steps once more to catch symmetric jumps whose midpoint lies on the chord.
    const rise = Math.abs(y1 - y0)
    const error = Math.abs(ym - y0 / 2 - y1 / 2)
    if (Number.isFinite(rise) && error <= Math.max(.3, rise * .005) && (depth || rise < 3)) {
      segment(x0, y0, x1, y1)
    } else if (depth < 11) {
      trace(x0, y0, xm, ym, depth + 1)
      trace(xm, ym, x1, y1, depth + 1)
    } else {
      // Persistent nonlinearity or a domain boundary: leave a gap, never bridge it.
      drawing = false
    }
  }

  const count = Math.max(128, Math.min(1536, Math.ceil(width / 4) * 2))
  let x0 = 0, y0 = sample(0)
  for (let i = 1; i <= count; i++) {
    const x1 = width * (i / count), y1 = sample(x1)
    budget = 31 // Limit refinement per interval even for pathological oscillations.
    trace(x0, y0, x1, y1, 0)
    x0 = x1
    y0 = y1
  }
  return path
}

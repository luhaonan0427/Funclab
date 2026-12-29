type Curve = (x: number) => number | null

function finite(value: number | null): value is number {
  return value !== null && Number.isFinite(value)
}

/** Compare both one-sided differences before accepting a tangent. */
export function slopeAt(fn: Curve, x: number): number | null {
  if (!finite(x)) return null
  const y = fn(x)
  if (!finite(y)) return null

  let previous: { left: number; right: number } | null = null
  let candidate: number | null = null
  let h = Math.max(1, Math.abs(x)) * Math.SQRT2 / 100
  for (let i = 0; i < 20; i++, h /= 2) {
    const a = fn(x - h), b = fn(x + h)
    if (!finite(a) || !finite(b)) {
      previous = candidate = null
      continue
    }
    const left = (y - a) / h, right = (b - y) / h
    if (!finite(left) || !finite(right)) return null
    if (previous) {
      // Extrapolate the two sides separately. A single central difference
      // would incorrectly give a horizontal tangent at the tip of |x|.
      const l = 2 * left - previous.left, r = 2 * right - previous.right
      const slope = (4 * (left + right) - previous.left - previous.right) / 6
      const tolerance = 1e-7 * Math.max(1, Math.abs(slope))
      const noise = Number.EPSILON * Math.max(Math.abs(y), Math.abs(a), Math.abs(b)) / h
      if (!finite(slope) || noise > tolerance) return null
      // At a flat extremum the relative gap can stay large while both
      // sides shrink toward zero. A tiny V-shaped cusp keeps its gap.
      const gap = Math.abs(l - r)
      const shrinking = Math.abs(left - right) < .8 * Math.abs(previous.left - previous.right)
      const agree = gap <= tolerance &&
        (shrinking || gap <= 1e-5 * Math.max(Math.abs(l), Math.abs(r)) + 12 * noise)
      if (agree && candidate !== null && Math.abs(candidate - slope) <= tolerance) {
        return Math.abs(slope) <= 4 * noise ? 0 : slope
      }
      candidate = agree ? slope : null
    }
    previous = { left, right }
  }
  return null
}

const budget = 4096

/** Signed midpoint sum for the rectangles actually displayed. */
export function midpoint(fn: Curve, a: number, b: number, n: number): number | null {
  const step = (b - a) / n
  if (!finite(step) || step <= 0 || !Number.isSafeInteger(n) || n < 1 || n > budget) return null
  let total = 0
  for (let i = 0; i < n; i++) {
    const height = fn(a + (i + .5) * step)
    if (!finite(height)) return null
    total += height * step
  }
  return finite(total) ? total : null
}

/** Adaptive Simpson integration on a finite closed interval, not a principal value. */
export function integrate(fn: Curve, a: number, b: number): number | null {
  const width = b - a
  if (!finite(width) || width <= 0) return null
  let remaining = budget
  const sample = (x: number) => remaining-- > 0 ? fn(x) : null
  // Always check the origin, even when it is not a quadrature node.
  if (a < 0 && b > 0 && !finite(sample(0))) return null

  function panel(x: number, z: number, fx: number, fy: number, fz: number, depth: number): number | null {
    const span = z - x
    const y = x + span / 2
    const u = sample(x + span / 4), v = sample(y + span / 4)
    if (!finite(u) || !finite(v)) return null
    const coarse = (fx + 4 * fy + fz) * span / 6
    const fine = (fx + 4 * u + 2 * fy + 4 * v + fz) * span / 12
    const correction = (fine - coarse) / 15
    if (!finite(correction)) return null
    if (Math.abs(correction) <= 1e-10 * (1 + Math.abs(fine))) return fine + correction
    if (!depth || y <= x || y >= z) return null
    const left = panel(x, y, fx, u, fy, depth - 1)
    if (left === null) return null
    const right = panel(y, z, fy, v, fz, depth - 1)
    return right === null ? null : left + right
  }

  // Unequal initial panels reduce periodic aliasing and refine both endpoints.
  let x = a, fx = sample(a), sum = 0
  for (let i = 1; i <= 8; i++) {
    const z = i === 8 ? b : i === 4 ? a + width / 2 : a + width * (1 - Math.cos(i * Math.PI / 8)) / 2
    const fy = sample(x + (z - x) / 2), fz = sample(z)
    if (!finite(fx) || !finite(fy) || !finite(fz)) return null
    const part = panel(x, z, fx, fy, fz, 24)
    if (!finite(part)) return null
    sum += part
    x = z
    fx = fz
  }
  return finite(sum) ? sum : null
}

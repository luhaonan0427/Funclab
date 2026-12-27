function finite(value: number): number {
  if (!Number.isFinite(value)) throw new RangeError('输入或计算结果超出有限数范围')
  return value
}

export function quadratic(x: number): number {
  finite(x)
  return finite(x ** 2)
}

/** 两点为 (x, x²) 和 (x+h, (x+h)²)。先化简差商，避免 h 很小时相减丢失精度。 */
export function secant(x: number, h: number): number {
  finite(x)
  finite(h)
  if (h === 0) throw new RangeError('割线的两个点不能重合')
  return finite(x + (x + h))
}

export function tangent(x: number): number {
  finite(x)
  return finite(2 * x)
}

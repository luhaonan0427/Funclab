function squareArea(a: number, b: number, varianceFactor: number): number {
  if (!Number.isFinite(a) || !Number.isFinite(b) || a >= b) {
    throw new RangeError('积分上下限必须是有限数，且下限小于上限')
  }
  const width = b - a
  const center = a / 2 + b / 2
  const area = width * (center ** 2 + (width ** 2 / 12) * varianceFactor)
  if (!Number.isFinite(area)) throw new RangeError('积分结果超出数值范围')
  return area
}

/** x² 的等宽中点和。n 个中点的均方等于区间中心的平方加上中点方差。 */
export function midpointSum(a: number, b: number, n: number): number {
  if (!Number.isSafeInteger(n) || n < 1) throw new RangeError('矩形数量必须为正的安全整数')
  // 中点方差为 (b-a)²(1-1/n²)/12。使用闭式避免逐个累加大量矩形的舍入误差。
  return squareArea(a, b, 1 - 1 / (n * n))
}

/** x² 定积分。用中心和宽度表示，避免两个非常接近的立方数相减。 */
export function exactIntegral(a: number, b: number): number {
  return squareArea(a, b, 1)
}

/** 采用弧度制。0 处原式未定义，不能把极限值 1 当作该点函数值。 */
export function sinc(x: number): number | null {
  if (!Number.isFinite(x)) throw new RangeError('自变量必须为有限数')
  return x === 0 ? null : Math.sin(x) / x
}

/** 在 0 两侧各取一个样本，h 是样本到 0 的距离。 */
export function limitSample(h: number): { left: number; right: number } {
  if (!Number.isFinite(h) || h <= 0) throw new RangeError('距离必须为正的有限数')
  const value = Math.sin(h) / h
  // sinc 为偶函数，两侧样本的高度相等。
  return { left: value, right: value }
}

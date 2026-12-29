import type { Params } from '../experiments/model.ts'

/** 两路单位振幅的正弦信号。频率单位 Hz，时间单位 s，水平初相以度输入。 */
export function position({ fx, fy, phase }: Params, t: number) {
  const angleX = 2 * Math.PI * fx * t + phase * (Math.PI / 180)
  const angleY = 2 * Math.PI * fy * t
  if (!(fx > 0 && fy > 0) || !Number.isFinite(fx) || !Number.isFinite(fy)
    || !Number.isFinite(phase) || !Number.isFinite(t)
    || !Number.isFinite(angleX) || !Number.isFinite(angleY)) {
    throw new RangeError('频率必须为正数，时间、初相和计算结果必须为有限数')
  }
  return { x: Math.sin(angleX), y: Math.sin(angleY) }
}

/** 最小正周期 T 同时满足 fx·T 和 fy·T 为整数。轨迹上的交点不能判定周期。 */
export function cycle({ fx, fy }: Params) {
  if (!Number.isSafeInteger(fx) || !Number.isSafeInteger(fy) || fx <= 0 || fy <= 0) {
    throw new RangeError('计算公共周期需要正整数频率')
  }
  let a = fx, b = fy
  while (b) [a, b] = [b, a % b]
  return { seconds: 1 / a, divisor: a, xCycles: fx / a, yCycles: fy / a }
}

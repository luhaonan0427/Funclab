import { quadratic, secant, tangent } from '../math/derivative.ts'
import { fmt, type Experiment } from './model.ts'

export const derivative: Experiment = {
  id: 'derivative', name: '导数', english: 'Derivative', title: '从割线到切线',
  legends: ['y = x²', '割线', '切线'],
  initial: { x: 0.5, h: 1.5 },
  fields: [
    { key: 'x', symbol: 'x₀', label: '切点横坐标', min: -1.5, max: 1.5, step: 0.1 },
    { key: 'h', symbol: 'h', label: '水平步长', min: 0.01, max: 1.5, step: 0.01 },
  ],
  demo: (_, t) => ({ h: 0.01 + 1.49 * (1 - t) ** 2 }),
  graph({ x, h }) {
    const y = quadratic(x)
    const m = secant(x, h)
    const slope = tangent(x)
    return {
      x: { min: -2.5, max: 3.25, step: 0.5 },
      y: { min: -1, max: x + 1.5 > 2.1 ? 10 : 5, step: x + 1.5 > 2.1 ? 2 : 1 },
      curve: quadratic,
      lines: [
        { fn: t => y + m * (t - x) },
        { fn: t => y + slope * (t - x), dashed: true },
      ],
      points: [
        { x, y, tag: 'A', move: t => ({ x: t }) },
        { x: x + h, y: quadratic(x + h), tag: 'B', secondary: true, move: t => ({ h: t - x }) },
      ],
      label: '割线斜率', result: fmt(m), detail: '切线斜率  f′(' + fmt(x) + ') = ' + fmt(slope),
    }
  },
  presets: [1, 0.5, 0.01].map(h => ({ label: 'h = ' + h, params: { x: 0.5, h } })),
  concept: '固定点 A，再把右侧的点 B 拉近。对 y = x²，割线斜率为 2x₀ + h。当 h 趋近于 0 时，割线趋近于斜率为 2x₀ 的切线。',
  question: '对 y = x²，当 A 的横坐标为 0.5，B 向 A 靠近时，割线斜率趋近多少？',
  options: ['0.5', '1', '2'], correct: 1,
  explanation: '切线斜率为 2 × 0.5 = 1。将步长改为 0.01 时，割线斜率已经达到 1.01。',
}

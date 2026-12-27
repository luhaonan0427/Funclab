import { sinc, limitSample } from '../math/limit.ts'
import { fmt, type Experiment } from './model.ts'

export const limit: Experiment = {
  id: 'limit', name: '函数极限', english: 'Function Limit', title: '左右逼近',
  legends: ['sin(x) / x', '取样点'],
  initial: { h: 1.5 },
  fields: [{ key: 'h', symbol: 'h', label: '取样距离', min: 0.01, max: 4, step: 0.01 }],
  demo: (_, t) => ({ h: 0.01 + 3.99 * (1 - t) ** 2 }),
  graph({ h }) {
    const { left, right } = limitSample(h)
    const move = (x: number) => ({ h: Math.abs(x) })
    return {
      x: { min: -6.5, max: 6.5, step: 2 }, y: { min: -0.4, max: 1.2, step: 0.2 },
      curve: sinc,
      points: [
        { x: -h, y: left, tag: '−h', guide: true, move },
        { x: h, y: right, tag: 'h', guide: true, move },
        { x: 0, y: 1, hollow: true },
      ],
      label: '两侧取样值', detail: 'f(−' + fmt(h) + ') = f(' + fmt(h) + ')',
      result: right.toFixed(6),
    }
  },
  presets: [1, 0.1, 0.01].map(h => ({ label: 'h = ' + h, params: { h } })),
  concept: '这里使用弧度制。在原点，sin(x) / x 的分母为零，空心点表示原式没有定义。两侧的取样值却都向 1 靠近。',
  question: '原点的函数值没有定义，sin(x) / x 在 x 趋近 0 时的极限是多少？',
  options: ['0', '1', '不存在'], correct: 1,
  explanation: '当 h 在弧度制下从正侧趋近 0 时，cos(h) ≤ sin(h) / h ≤ 1。利用夹逼定理和偶对称性，两侧极限都是 1。',
}

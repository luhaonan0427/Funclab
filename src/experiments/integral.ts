import { midpointSum, exactIntegral } from '../math/integral.ts'
import { fmt, type Experiment } from './model.ts'

export const integral: Experiment = {
  id: 'integral', name: '定积分', english: 'Definite Integral', title: '中点矩形求积',
  legends: ['y = x²', '中点矩形'],
  initial: { a: 0, b: 2, n: 8 },
  fields: [
    { key: 'a', symbol: 'a', label: '左端点', min: -2, max: 3, step: 0.1 },
    { key: 'b', symbol: 'b', label: '右端点', min: -2, max: 3, step: 0.1 },
    { key: 'n', symbol: 'n', label: '矩形数量', min: 1, max: 64, step: 1 },
  ],
  demo: (_, t) => ({ n: 1 + 63 * t ** 2 }),
  graph({ a, b, n }) {
    const exact = exactIntegral(a, b)
    const estimate = midpointSum(a, b, n)
    const error = exact - estimate
    const errorText = error < 1e-5 ? error.toExponential(2) : fmt(error, 7)
    const curve = (x: number) => x * x
    return {
      x: { min: -2.2, max: 3.2, step: 0.5 },
      y: { min: 0, max: b > 2.15 ? 10 : 5, step: b > 2.15 ? 2 : 1 },
      curve, bars: { a, b, n },
      points: [
        { x: a, y: curve(a), tag: 'a', guide: true, move: x => ({ a: x }) },
        { x: b, y: curve(b), tag: 'b', guide: true, move: x => ({ b: x }) },
      ],
      label: '近似面积', result: estimate.toFixed(5),
      detail: '积分值 ≈ ' + fmt(exact, 5) + '　误差 ' + errorText,
    }
  },
  presets: [2, 8, 32].map(n => ({ label: n + ' 个', params: { a: 0, b: 2, n } })),
  concept: '把区间等分成 n 份，以每一小段中点的函数值作矩形高度。矩形面积之和逼近曲线下的面积，精确积分为 (b³ − a³) / 3。',
  question: '在固定区间上用中点法计算 x² 的积分，矩形数量翻倍后，误差变为原来的多少？',
  options: ['一半', '不变', '四分之一'], correct: 2,
  explanation: '对 x²，中点法的误差为 (b − a)³ / (12n²)。将 n 翻倍，误差就缩小到原来的四分之一。',
}

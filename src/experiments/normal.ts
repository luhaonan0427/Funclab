import { pdf, probability } from '../math/normal.ts'
import { fmt, type Experiment } from './model.ts'

export const normal: Experiment = {
  id: 'normal', name: '正态分布', english: 'Normal Distribution', title: '概率密度曲线',
  legends: ['概率密度', '区间概率'],
  initial: { mu: 0, sigma: 1, a: -1, b: 1 },
  fields: [
    { key: 'mu', symbol: 'μ', label: '均值', min: -2, max: 2, step: 0.1 },
    { key: 'sigma', symbol: 'σ', label: '标准差', min: 0.4, max: 2, step: 0.1 },
    { key: 'a', symbol: 'a', label: '左端点', min: -4, max: 4, step: 0.1 },
    { key: 'b', symbol: 'b', label: '右端点', min: -4, max: 4, step: 0.1 },
  ],
  demo({ mu, sigma }, t) {
    const radius = 0.1 + t * (3 * sigma - 0.1)
    return { a: Math.max(-4, mu - radius), b: Math.min(4, mu + radius) }
  },
  graph({ mu, sigma, a, b }) {
    const curve = (x: number) => pdf(x, mu, sigma)
    const p = probability(a, b, mu, sigma)
    const step = sigma < 0.8 ? 0.2 : 0.1
    const top = Math.max(0.5, Math.ceil(1.12 * curve(mu) / step) * step)
    return {
      x: { min: -4, max: 4, step: 1 }, y: { min: 0, max: top, step },
      curve, shade: [a, b],
      points: [
        { x: a, y: curve(a), guide: true, move: x => ({ a: x }), tag: 'a' },
        { x: b, y: curve(b), guide: true, move: x => ({ b: x }), tag: 'b' },
      ],
      result: p < 0.00005 ? '< 0.01%' : p > 0.99995 ? '> 99.99%' : (100 * p).toFixed(2) + '%',
      label: '区间概率',
      detail: 'P(' + fmt(a) + ' ≤ X ≤ ' + fmt(b) + ')',
    }
  },
  presets: [1, 2, 3].map(k => ({ label: '±' + k + 'σ', params: { mu: 0, sigma: 1, a: -k, b: k } })),
  concept: '均值 μ 决定钟形曲线的中心，标准差 σ 决定分散程度。曲线下的总面积为 1，阴影面积表示区间概率。快捷示例使用标准正态分布。',
  question: '固定均值为 0，在区间 [−1, 1] 内，标准差从 1 增至 2，概率会怎样变化？',
  options: ['增大', '减小', '不变'], correct: 1,
  explanation: '曲线变宽、峰值降低。固定区间内的面积由约 68.27% 减至 38.29%。',
}

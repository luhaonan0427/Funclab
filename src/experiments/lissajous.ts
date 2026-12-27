import { cycle, position } from '../math/lissajous.ts'
import type { Experiment } from './model.ts'

export const lissajous: Experiment = {
  id: 'lissajous', name: '利萨如图形', english: 'Lissajous Figures', title: '两路振动的合成',
  legends: ['合成轨迹', 'x(t)', 'y(t)'],
  initial: { fx: 3, fy: 2, phase: 12 },
  fields: [
    { key: 'fx', symbol: 'fₓ', label: '水平频率 (Hz)', min: 1, max: 9, step: 1 },
    { key: 'fy', symbol: 'fᵧ', label: '竖直频率 (Hz)', min: 1, max: 9, step: 1 },
    { key: 'phase', symbol: 'φ', label: '水平初相 (°)', min: 0, max: 360, step: 1 },
  ],
  demo: (_, t) => ({ phase: 360 * t }),
  graph(params) {
    const { seconds, divisor, xCycles, yCycles } = cycle(params)
    return {
      // 通用单值图接口表示 x(t) 分量。平面合成轨迹由 Scope 按时间参数绘制。
      x: { min: 0, max: seconds, step: seconds / 4 }, y: { min: -1, max: 1, step: 0.5 },
      curve: t => position(params, t).x, points: [],
      label: '最小正周期',
      result: divisor === 1 ? '1 s' : '1/' + divisor + ' s',
      detail: '每周期水平振动 ' + xCycles + ' 次，竖直振动 ' + yCycles + ' 次',
    }
  },
  presets: [
    { label: '直线', params: { fx: 1, fy: 1, phase: 0 } },
    { label: '圆', params: { fx: 1, fy: 1, phase: 90 } },
    { label: '双环', params: { fx: 2, fy: 1, phase: 0 } },
    { label: '3 : 2', params: { fx: 3, fy: 2, phase: 12 } },
    { label: '6 : 4', params: { fx: 6, fy: 4, phase: 12 } },
  ],
  concept: '把两路简谐振动在同一时刻的读数作为横、纵坐标，就得到平面上的点。经过一个完整周期，两路振动的位移和速度都回到初始状态。只看位置重合，还不能断定运动已重复。',
  question: '固定初相，同时把水平、竖直频率从 3、2 Hz 调到 6、4 Hz，运动的最小正周期怎样变化？',
  options: ['变为一半', '不变', '变为两倍'], correct: 0,
  explanation: '频率比仍是 3∶2，所以整条轨迹不变。两路振动都加快一倍，走完相同轨迹只需原来一半时间。整数频率下，最小正周期为两频率最大公约数的倒数，从 1 s 缩短到 1/2 s。',
}

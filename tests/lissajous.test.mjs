import test from 'node:test'
import assert from 'node:assert/strict'
import { cycle, position } from '../src/math/lissajous.ts'
import { lissajous } from '../src/experiments/lissajous.ts'
import { validation } from '../src/experiments/model.ts'

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-12, a + ' ≠ ' + b)

test('利萨如 · 同频同相是直线，同频相差 90° 是单位圆，水平初相用度表示', () => {
  const [line, circle] = lissajous.presets
  for (let i = 0; i <= 100; i++) {
    const t = i / 100
    const a = position(line.params, t)
    const b = position(circle.params, t)
    near(a.x, a.y)
    near(b.x ** 2 + b.y ** 2, 1)
    near(b.x, Math.cos(2 * Math.PI * t))
    near(b.y, a.y)
    near(position({ ...line.params, phase: 360 }, t).x, a.x)
  }
})

test('利萨如 · 81 对频率最短周期，用逐个枚举水平振动次数独立验证', () => {
  for (let fx = 1; fx <= 9; fx++) {
    for (let fy = 1; fy <= 9; fy++) {
      const params = { fx, fy, phase: 117 }
      const { seconds, xCycles, yCycles } = cycle(params)
      let k = 1
      while ((k * fy) % fx !== 0) k++
      near(seconds, k / fx)
      assert.equal(xCycles, k)
      assert.equal(yCycles, k * fy / fx)
      for (const t of [0, 0.137, 0.316]) {
        const p = position(params, t)
        const q = position(params, t + seconds)
        near(p.x, q.x)
        near(p.y, q.y)
      }
    }
  }
})

test('利萨如 · 双环两次过原点不等于周期，倍频轨迹不变且周期减半', () => {
  const [, , loop, base, twice] = lissajous.presets
  for (const t of [0, 0.5]) {
    const { x, y } = position(loop.params, t)
    near(x, 0)
    near(y, 0)
  }
  assert.equal(cycle(loop.params).seconds, 1)
  assert.equal(cycle(twice.params).seconds, cycle(lissajous.initial).seconds / 2)
  for (let i = 0; i <= 101; i++) {
    const a = position(base.params, i / 101)
    const b = position(twice.params, i / 202)
    near(a.x, b.x)
    near(a.y, b.y)
  }
})

test('利萨如 · 频率、相位、时间边界与非法输入', () => {
  const p = lissajous.initial
  for (const fx of [0, -1, NaN, Infinity, 2.5, '3']) {
    assert.throws(() => cycle({ ...p, fx }), RangeError)
    assert.ok(validation(lissajous, { ...p, fx }))
  }
  for (const invalid of [NaN, Infinity, -Infinity, '1']) {
    assert.throws(() => position(p, invalid), RangeError)
    assert.throws(() => position({ ...p, fy: invalid }, 0), RangeError)
    assert.throws(() => position({ ...p, phase: invalid }, 0), RangeError)
  }
  for (const phase of [0, 360]) assert.equal(validation(lissajous, { fx: 9, fy: 1, phase }), '')
  for (const phase of [-1, 0.1, 361]) assert.ok(validation(lissajous, { ...p, phase }))
})

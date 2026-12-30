import test from 'node:test'
import assert from 'node:assert/strict'
import { findLab } from '../src/experiments/index.ts'
import { dragValue } from '../src/experiments/model.ts'
import { calculusLab } from '../src/plot/calculusLab.ts'
import { focusLimit, limitExamples } from '../src/plot/limitLab.ts'
import { validSnapshot } from '../src/plot/snapshots.ts'

const base = findLab('limit')
const custom = formula => calculusLab(base, formula)

test('函数极限 · 保留原课堂，显式选择同一个公式也能移动趋近点', () => {
  assert.equal(calculusLab(base), base)
  const lab = custom('sin(x)/x')
  const field = lab.fields.find(f => f.key === 'a')
  assert.equal(dragValue(field, -2.126, lab.initial), -2.13)
  const { limit, points } = lab.graph({ a: 2, h: 0.5 })
  assert.equal(limit.center, Math.sin(2) / 2)
  assert.equal(limit.left, Math.sin(1.5) / 1.5)
  assert.equal(limit.right, Math.sin(2.5) / 2.5)
  assert.ok(points.some(p => p.hollow && p.x === 0 && p.y === 1))
  for (const p of points.filter(p => !p.hollow)) assert.deepEqual(p.move(1.75), { h: 0.25 })
})

test('函数极限 · 可去间断、左右不同、发散和振荡都保留真实的两侧取样', () => {
  const sinc = Math.sin(0.25) / 0.25
  for (const [formula, a, left, right, holes] of [
    ['sin(x)/x', 0, sinc, sinc, [1]],
    ['(x^2-1)/(x-1)', 1, 1.75, 2.25, [2]],
    ['abs(x)/x', 0, -1, 1, [-1, 1]],
    ['1/x', 0, -4, 4, []],
    ['sin(1/x)', 0, Math.sin(-4), Math.sin(4), []],
  ]) {
    const lab = custom(formula)
    assert.equal(lab.initial.a, a, formula)
    const { limit, points } = lab.graph({ a, h: 0.25 })
    assert.deepEqual([limit.left, limit.center, limit.right], [left, null, right], formula)
    assert.deepEqual(points.filter(p => p.hollow).map(p => [p.x, p.y]), holes.map(y => [a, y]))
    assert.deepEqual(points.filter(p => !p.hollow).map(p => p.x), [a - 0.25, a + 0.25])
  }
})

test('函数极限 · 单侧或两侧超出定义域时不画虚假的取样点', () => {
  const lab = custom('sqrt(x)')
  assert.equal(lab.initial.a, 0)
  const { limit, points, notice } = lab.graph({ a: 0, h: 0.25 })
  assert.deepEqual([limit.left, limit.center, limit.right], [null, 0, 0.5])
  assert.ok(notice)
  assert.deepEqual(points.map(p => p.x), [0.25])
  const invalid = lab.graph({ a: -2, h: 1 })
  assert.ok(invalid.notice)
  assert.equal(invalid.points.length, 0)
})

test('局部放大只改变视图，极限示例也可送入导数和积分', () => {
  for (const {formula,a} of limitExamples) {
    const graph=custom(formula).graph({a,h:.01})
    const detail=focusLimit(graph,.05)
    assert.ok(detail.x.min<a-.01 && detail.x.max>a+.01)
    assert.deepEqual(detail.limit,graph.limit)
    assert.deepEqual(detail.points,graph.points)
    assert.equal(focusLimit(graph,.01),graph)
    for (const id of ['derivative','integral']) {
      const lab=calculusLab(findLab(id),formula)
      assert.equal(lab.graph(lab.initial).notice,undefined,id+' '+formula)
    }
  }
  const moved=custom('sin(x)/x').graph({a:2,h:.01})
  assert.equal(focusLimit(moved,.05).points.length,2)
})

test('函数极限 · 0.3 − 0.2 应命中 0.1 处的极点，避免产生伪数值', () => {
  const { limit, points } = custom('1/(x-0.1)').graph({ a: 0.3, h: 0.2 })
  assert.equal(limit.left, null)
  assert.equal(limit.right, 2.5)
  assert.deepEqual(points.map(p => p.x), [0.5])
})

test('极限记录 · 兼容单参数旧记录，校验自定义公式、参数边界和步长', () => {
  assert.ok(validSnapshot('limit', { h: 1 }))
  assert.ok(!validSnapshot('limit', { a: 0, h: 1 }))
  for (const params of [{ a: -10, h: 0.01 }, { a: 10, h: 4 }, { a: 1.23, h: 0.45 }]) {
    assert.ok(validSnapshot('limit', params, 'x^2'))
  }
  for (const params of [{ h: 1 }, { a: 0.001, h: 1 }, { a: -10.01, h: 1 },
    { a: 10.01, h: 1 }, { a: 0, h: 0 }, { a: 0, h: 4.01 }, { a: 0, h: 0.011 }]) {
    assert.ok(!validSnapshot('limit', params, 'sin(x)/x'))
  }
  assert.ok(!validSnapshot('limit', { a: 0, h: 1 }, 'sin('))
})

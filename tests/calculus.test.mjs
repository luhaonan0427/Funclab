import test from 'node:test'
import assert from 'node:assert/strict'
import { compileExpression as f } from '../src/math/expression.ts'
import { slopeAt, integrate, midpoint } from '../src/math/calculus.ts'

function close(actual, expected, eps = 1e-7) {
  assert.ok(Number.isFinite(actual) && Math.abs(actual - expected) <= eps,
    'expected ' + expected + ', got ' + actual)
}

test('自定义导数 · 三角、复合、幂、反比例与常量', () => {
  close(slopeAt(f('sin(x)'), 0), 1)
  close(slopeAt(f('cos(x)'), 1), -Math.sin(1))
  close(slopeAt(f('e^(-x^2)'), 1), -2 / Math.E)
  close(slopeAt(f('x^3 - 3x'), -2), 9)
  close(slopeAt(f('1/x'), .5), -4)
  close(slopeAt(f('sqrt(x)'), .25), 1)
  close(slopeAt(f('4'), -1), 0)
  close(slopeAt(f('x^2'), 0), 0)
  close(slopeAt(f('x^4'), 0), 0)
  close(slopeAt(f('1-cos(x)'), 0), 0)
  close(slopeAt(f('sin(800*pi*x)'), 0), 800 * Math.PI, 1e-4)
})

test('自定义导数 · 不在尖点、跳跃、竖直切线或无定义处报告有限斜率', () => {
  for (const expression of ['abs(x)', 'floor(x)', 'sign(x)', 'sqrt(x)', 'cbrt(x)', '1/x', 'ln(x)']) {
    assert.equal(slopeAt(f(expression), 0), null, expression)
  }
  assert.equal(slopeAt(f('abs(x-1)+x'), 1), null)
  assert.equal(slopeAt(f('0.000000001*abs(x)'), 0), null)
  assert.equal(slopeAt(f('tan(x)'), Math.PI / 2), null)
  close(slopeAt(f('abs(x)'), -.001), -1)
})

test('自定义定积分 · 闭区间、负值、正负抵消与端点平方根', () => {
  close(integrate(f('x^2'), 0, 2), 8 / 3)
  close(integrate(f('sin(x)'), 0, Math.PI), 2)
  close(integrate(f('-cos(x)'), 0, Math.PI / 2), -1)
  close(integrate(f('x^3'), -2, 2), 0)
  close(integrate(f('sqrt(x)'), 0, 2), 4 * Math.SQRT2 / 3)
  close(integrate(f('abs(x-.25)'), 0, 1), .3125)
  close(integrate(f('1/x'), .5, 1.5), Math.log(3))
  close(integrate(f('tan(x)'), 0, 1.5), -Math.log(Math.cos(1.5)))
})

test('自定义定积分 · 不返回跨极点的抵消假象或区间外的数值', () => {
  for (const [expr, a, b] of [
    ['1/x', -1, 1], ['1/x', -1, 2], ['1/(x-.173)', 0, 1],
    ['1/(x-.373)^2', 0, 1], ['ln(x)', 0, 1], ['sqrt(x)', -1, 1],
    ['tan(x)', 0, 2], ['tan(x)', -2, 2], ['tan(x)', 1, Math.PI / 2],
  ]) assert.equal(integrate(f(expr), a, b), null, expr)
  assert.equal(integrate(f('x'), 1, 1), null)
  assert.equal(integrate(f('x'), 1, 0), null)
  assert.equal(integrate(f('x'), 0, Infinity), null)
})

test('中点矩形 · 保留符号，拒绝无效中点和非法数量', () => {
  close(midpoint(f('-x²'), 0, 2, 8), -2.65625)
  close(midpoint(f('x'), -1, 1, 4), 0)
  assert.equal(midpoint(f('1/x'), -1, 1, 3), null)
  for (const n of [0, 1.1, 1e8, -1, Infinity]) assert.equal(midpoint(f('x'), 0, 1, n), null)
})

test('数值积分 · 高频欠采样时受预算保护', () => {
  let calls = 0
  const total = integrate(x => {
    calls++
    return Math.cos(100000 * x)
  }, -3, 3)
  assert.equal(total, null)
  assert.ok(calls <= 4096)
})

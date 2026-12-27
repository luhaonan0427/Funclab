import test from 'node:test'
import assert from 'node:assert/strict'
import { pdf, cdf, probability } from '../src/math/normal.ts'
import { sinc, limitSample } from '../src/math/limit.ts'
import { quadratic, secant, tangent } from '../src/math/derivative.ts'
import { exactIntegral, midpointSum } from '../src/math/integral.ts'

function near(actual, expected, tolerance = 1e-12) {
  assert.ok(Math.abs(actual - expected) <= tolerance,
    `expected ${actual} to be within ${tolerance} of ${expected}`)
}

test('正态分布 · 中心高度、累积概率和一个标准差区间', () => {
  near(pdf(0), 1 / Math.sqrt(2 * Math.PI))
  assert.equal(cdf(0), 0.5)
  near(cdf(1), 0.8413447460685429)
  near(probability(-1, 1), 0.6826894921370859)
  near(probability(499, 501, 500, 1), 0.6826894921370859)
  near(pdf(500, 500, 2), pdf(0) / 2)
  near(probability(498, 502, 500, 2), probability(-1, 1))
  assert.equal(probability(500, 500, 500, 1), 0)
})

test('正态分布 · 分段交界、极窄区间和尾部保留有效数字', () => {
  near(cdf(-2), 0.02275013194817921, 1e-15)
  near(cdf(2 - 1e-12), cdf(2), 1e-13)
  near(probability(-1e-15, 1e-15), 2e-15 * pdf(0), 1e-29)
  near(probability(9, 10), 1.128512207423599e-19, 1e-32)
  near(probability(-10, -9), probability(9, 10), 1e-32)
  assert.equal(probability(-100, 100), 1)
})

test('正态分布 · 拒绝非数值、非正标准差及逆向区间', () => {
  for (const x of [NaN, Infinity, -Infinity, '0', null]) {
    assert.throws(() => pdf(x), RangeError)
    assert.throws(() => cdf(0, x), RangeError)
    assert.throws(() => probability(0, x), RangeError)
  }
  for (const sigma of [0, -1, NaN, Infinity]) {
    assert.throws(() => probability(0, 0, 0, sigma), RangeError)
  }
  assert.throws(() => probability(1, -1), RangeError)
})

test('极限 · 原点空缺，两侧取样随距离缩小趋近 1', () => {
  assert.equal(sinc(0), null)
  near(sinc(Math.PI / 2), 2 / Math.PI)
  let error = Infinity
  for (const h of [1, 0.1, 0.01, 0.001, 0.0001, 0.00001]) {
    const { left, right } = limitSample(h)
    near(left, sinc(-h))
    near(right, sinc(h))
    assert.ok(Math.abs(1 - right) < error)
    error = Math.abs(1 - right)
  }
  assert.ok(error < 1e-10)
})

test('极限 · 拒绝非正距离和非有限数', () => {
  for (const h of [0, -1, Infinity, NaN]) assert.throws(() => limitSample(h), RangeError)
  assert.throws(() => sinc(Infinity), RangeError)
})

test('导数 · 正负方向的割线斜率收敛到切线斜率', () => {
  assert.equal(quadratic(-3), 9)
  assert.equal(tangent(-3), -6)
  for (const h of [-2, -0.5, 0.5, 2]) {
    near(secant(-3, h), (quadratic(-3 + h) - quadratic(-3)) / h)
  }
  near(secant(1, 1e-15), tangent(1), 2e-15)
  near(secant(1, -1e-15), tangent(1), 2e-15)
})

test('导数 · 两点重合、非有限数及溢出均被拒绝', () => {
  assert.throws(() => secant(1, 0), RangeError)
  assert.throws(() => secant(NaN, 1), RangeError)
  assert.throws(() => tangent(Infinity), RangeError)
  assert.throws(() => quadratic(Number.MAX_VALUE), RangeError)
})

test('积分 · 中点和与逐个相加的矩形面积一致', () => {
  for (const [a, b] of [[-2, 3], [-3, -1], [0, 1]]) {
    near(exactIntegral(a, b), (b ** 3 - a ** 3) / 3)
    for (const n of [1, 2, 7, 32, 100]) {
      const width = (b - a) / n
      let sum = 0
      for (let i = 0; i < n; i++) sum += width * (a + (i + 0.5) * width) ** 2
      near(midpointSum(a, b, n), sum)
    }
  }
})

test('积分 · 矩形数翻倍，x² 的中点和误差缩小到四分之一', () => {
  const exact = exactIntegral(0, 1)
  near(exact, 1 / 3)
  near(midpointSum(0, 1, 1), 0.25)
  near(exact - midpointSum(0, 1, 16), (exact - midpointSum(0, 1, 8)) / 4)
})

test('积分 · 拒绝空区间、逆向区间、非法矩形数和非有限数', () => {
  for (const n of [0, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(() => midpointSum(0, 1, n), RangeError)
  }
  assert.throws(() => midpointSum(1, 1, 2), RangeError)
  assert.throws(() => exactIntegral(1, 0), RangeError)
  assert.throws(() => exactIntegral(0, Infinity), RangeError)
})

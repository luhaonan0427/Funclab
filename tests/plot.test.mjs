import test from 'node:test'
import assert from 'node:assert/strict'
import { fitY, plotPath } from '../src/math/plot.ts'

const view = { xMin: -5, xMax: 5, yMin: -5, yMax: 5 }
const width = 701, height = 390

function pieces(fn) {
  const path = plotPath(fn, view, width, height)
  assert.doesNotMatch(path, /NaN|Infinity/)
  return path.split('M').slice(1).map(part => {
    const points = part.split('L').map(pair => pair.split(' ').map(Number))
    for (const [x, y] of points) {
      assert.ok(x >= 0 && x <= width && y >= 0 && y <= height)
    }
    return points
  })
}

test('函数绘图 · 渐近线两侧不相连，即使极点不在采样点上', () => {
  const cases = [
    [x => 1 / x, [0]],
    [x => 1 / (x - .173), [.173]],
    [Math.tan, [-3, -1, 1, 3].map(k => k * Math.PI / 2)],
  ]
  for (const [fn, poles] of cases) {
    const parts = pieces(fn)
    assert.equal(parts.length, poles.length + 1)
    poles.forEach((pole, i) => {
      const px = width * (pole + 5) / 10
      assert.ok(parts[i].at(-1)[0] < px && parts[i + 1][0][0] > px)
    })
  }
})

test('函数绘图 · 跳变、未定义点和根号定义域', () => {
  const stairs = pieces(Math.floor)
  assert.equal(stairs.length, 10)
  for (const points of stairs) assert.ok(points.every(([, y]) => y === points[0][1]))
  assert.equal(pieces(Math.sign).length, 2)
  assert.equal(pieces(x => x === 0 ? null : Math.sin(x) / x).length, 2)
  const root = pieces(Math.sqrt)
  assert.equal(root.length, 1)
  assert.deepEqual(root[0][0], [width / 2, height / 2])
})

test('函数绘图 · 很陡的连续直线仍应从视窗底部画至顶部', () => {
  const line = pieces(x => 1e8 * (x - .173))
  assert.equal(line.length, 1)
  assert.equal(line[0][0][1], height)
  assert.equal(line[0].at(-1)[1], 0)
  assert.ok(Math.abs(line[0][0][0] - width * .5173) < .01)
  assert.equal(pieces(() => 1e300).length, 0)
})

test('函数绘图 · 自适应纵轴保留常用曲线、微小波动和大偏置，抑制极点离群值', () => {
  for (const [fn, min, max] of [
    [x => x * x, 0, 25], [Math.sin, -1, 1], [() => 3, 3, 3],
    [x => 1e-8 * Math.sin(x), -1e-8, 1e-8],
    [x => 1e9 + x, 1e9 - 5, 1e9 + 5],
  ]) {
    const { yMin, yMax } = fitY(fn, -5, 5)
    assert.ok(yMin < min && yMax > max)
    if (min !== max) assert.ok(yMax - yMin < 1.5 * (max - min))
  }
  const pole = fitY(x => 1 / (x - .173), -5, 5)
  assert.ok(pole.yMin < -1 && pole.yMax > 1 && pole.yMax - pole.yMin < 15)
})

test('函数绘图 · 空视窗、非法值与高频振荡均有界', () => {
  for (const value of [null, Infinity, -Infinity, NaN]) {
    assert.equal(plotPath(() => value, view, width, height), '')
    assert.equal(fitY(() => value, -5, 5), null)
  }
  assert.equal(plotPath(Math.sin, view, 0, height), '')
  assert.equal(plotPath(Math.sin, { ...view, xMax: -5 }, width, height), '')
  assert.equal(fitY(Math.sin, 1, 0), null)
  let count = 0
  plotPath(x => { count++; return Math.sin(1e6 * x) }, view, 8000, height)
  assert.ok(count < 50000)
})

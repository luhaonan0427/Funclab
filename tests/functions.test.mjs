import test from 'node:test'
import assert from 'node:assert/strict'
import { findLab } from '../src/experiments/index.ts'
import { validation } from '../src/experiments/model.ts'
import { compileExpression } from '../src/math/expression.ts'
import { plotPath } from '../src/math/plot.ts'
import { calculusLab } from '../src/plot/calculusLab.ts'
import { examples, initialFormula } from '../src/plot/catalog.ts'
import { drawing, isPlotView } from '../src/plot/drawing.ts'
import { validSnapshot } from '../src/plot/snapshots.ts'
import { zoom } from '../src/plot/viewport.ts'
import { parseRecords } from '../src/records.ts'

test('常用函数 · 每个预设都能画出曲线，并能直接在导数、定积分实验中使用', () => {
  for (const { formula } of examples) {
    const { view } = drawing(formula)
    assert.ok(isPlotView(view), formula)
    assert.match(plotPath(compileExpression(formula), view, 720, 400), /^M.+L/, formula)
    for (const id of ['derivative', 'integral']) {
      const lab = calculusLab(findLab(id), formula)
      assert.equal(validation(lab, lab.initial), '')
      const graph = lab.graph(lab.initial)
      assert.ok(Number.isFinite(Number(graph.result)), id + ' ' + formula)
      assert.equal(graph.notice, undefined, id + ' ' + formula)
      for (const point of graph.points) {
        // An open endpoint excludes this y; a different branch can still define f(x).
        if (point.hollow && formula.startsWith('if(')) assert.notEqual(graph.curve(point.x), point.y)
        else assert.equal(graph.curve(point.x), point.hollow ? null : point.y)
      }
    }
  }
})

test('带入自由绘图 · 保留正态分布的均值与标准差、极限函数的原点空缺', () => {
  for (const mu of [-1.2, 0, 1.5]) {
    const params = { mu, sigma: 0.7, a: -2, b: 2 }
    const original = findLab('normal').graph(params).curve
    const plot = compileExpression(initialFormula('normal', params))
    for (const x of [-1, mu, 2]) assert.ok(Math.abs(plot(x) - original(x)) < 1e-12)
  }
  const sinc = compileExpression(initialFormula('limit', { h: 1 }))
  assert.equal(sinc(0), null)
  assert.equal(sinc(1), Math.sin(1))
  const lab = calculusLab(findLab('derivative'),'sin(x) / x')
  assert.ok(lab.graph(lab.initial).points.some(p=>p.hollow && p.x===0 && p.y===1))
})

test('切换函数 · x² 保留原版实验，改变步长或矩形数不覆盖自选位置', () => {
  for (const id of ['derivative', 'integral']) {
    const base = findLab(id)
    const custom = calculusLab(base, 'sin(x)')
    const position = id === 'derivative' ? { x: -3.25 } : { a: -4.25, b: -0.75 }
    for (const preset of custom.presets) {
      const params = { ...custom.initial, ...position, ...preset.params }
      assert.equal(validation(custom, params), '')
      for (const key in position) assert.equal(params[key], position[key])
    }
    assert.equal(calculusLab(base, 'x^2'), base)
    assert.ok(validation(base, { ...base.initial, ...position }))
  }
})

test('自定义导数 · 割线与切线独立重算，尖点仍可读割线，未定义点不作图', () => {
  const derivative = formula => calculusLab(findLab('derivative'), formula).graph({ x: 0, h: 0.5 })
  const sine = derivative('sin(2x)')
  const [secant, tangent] = sine.lines
  assert.equal(secant.fn(0.5), Math.sin(1))
  assert.ok(Math.abs(tangent.fn(1) - 2) < 1e-7)
  const cusp = derivative('|x|')
  assert.equal(cusp.result, '1')
  assert.equal(cusp.lines.length, 1)
  assert.ok(cusp.notice)
  const hole = derivative('1/x')
  assert.equal(hole.result, '—')
  assert.ok(hole.points.every(point => point.x !== 0))
  assert.equal(hole.lines.length, 0)
})

test('自定义积分 · 横轴两侧的矩形按符号相加，跨越极点时隐藏矩形和读数', () => {
  const params = { a: -2, b: 1, n: 3 }
  const integral = formula => calculusLab(findLab('integral'), formula).graph(params)
  const signed = integral('2x')
  assert.deepEqual(signed.bars, params)
  assert.equal(Number(signed.result), -3)
  assert.match(signed.detail, /≈ -3/)
  assert.ok(signed.y.min < -4 && signed.y.max > 2)
  const singular = integral('1/x')
  assert.equal(singular.bars, undefined)
  assert.equal(singular.result, '—')
  assert.ok(singular.notice)
})

test('实验记录 · 恢复公式和缩放视图，兼容旧记录，跳过非法公式、视图和参数', () => {
  const formula = 'sin(2x)+x'
  const params = zoom(drawing(formula).view, 0.5, 0.25, 0.75)
  const plot = { id: 'plot', createdAt: 3, lab: 'plot', params, formula }
  const lab = { id: 'custom', createdAt: 2, lab: 'derivative', params: { x: -5.25, h: 1 }, formula }
  const old = { id: 'old', createdAt: 1, lab: 'integral', params: { a: 0, b: 1, n: 4 } }
  const saved = [plot, lab, old]
  const read = rows => parseRecords(JSON.stringify(rows), validSnapshot)
  assert.deepEqual(read(saved), { items: saved, invalid: false })
  for (const bad of [
    { ...plot, formula: 'sin(' }, { ...plot, formula: undefined }, { ...plot, formula: 1 },
    { ...plot, params: { ...params, xMax: params.xMin } },
    { ...lab, formula: 'x^2' }, { ...lab, params: { x: 0, h: 0 } },
    { lab: 'limit', params: { h: 1 }, formula },
  ]) {
    assert.deepEqual(read([...saved, { ...bad, id: 'bad', createdAt: 4 }]), { items: saved, invalid: true })
  }
})

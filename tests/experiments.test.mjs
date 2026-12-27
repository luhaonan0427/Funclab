import test from 'node:test'
import assert from 'node:assert/strict'
import { labs, findLab, validRecord } from '../src/experiments/index.ts'
import { validation, dragValue, snap } from '../src/experiments/model.ts'
import { parseRecords } from '../src/records.ts'

test('模块注册 · 五个主题均有唯一入口、字段和可解答的小测', () => {
  assert.deepEqual(labs.map(lab => lab.id), ['normal', 'limit', 'derivative', 'integral', 'lissajous'])
  for (const lab of labs) {
    assert.equal(findLab(lab.id), lab)
    assert.deepEqual(lab.fields.map(field => field.key).sort(), Object.keys(lab.initial).sort())
    assert.ok(lab.question && lab.explanation && lab.options[lab.correct])
  }
  for (const id of ['missing', '', '__proto__', 'toString']) {
    assert.equal(findLab(id), undefined)
    assert.equal(validRecord(id, { h: 1 }), false)
  }
})

test('预设 · 5 个初始场景和 17 个快捷示例均合法且图上结果正确', () => {
  const expected = {
    normal: ['68.27%', '68.27%', '95.45%', '99.73%'],
    limit: ['0.664997', '0.841471', '0.998334', '0.999983'],
    derivative: ['2.5', '2', '1.5', '1.01'],
    integral: ['2.65625', '2.50000', '2.65625', '2.66602'],
    lissajous: ['1 s', '1 s', '1 s', '1 s', '1 s', '1/2 s'],
  }
  for (const lab of labs) {
    const scenes = [lab.initial, ...lab.presets.map(preset => preset.params)]
    assert.equal(scenes.length, expected[lab.id].length)
    scenes.forEach((params, index) => {
      assert.equal(validation(lab, params), '')
      assert.ok(validRecord(lab.id, params))
      const graph = lab.graph(params)
      assert.equal(graph.result, expected[lab.id][index], lab.id + ' 场景 ' + index)
      for (const point of graph.points) {
        assert.ok(graph.x.min <= point.x && point.x <= graph.x.max)
        assert.ok(graph.y.min <= point.y && point.y <= graph.y.max)
        assert.equal(graph.curve(point.x), point.hollow ? null : point.y)
      }
    })
  }
})

test('参数校验 · 缺少字段、多余字段、非数、越界、偏离步长和端点相撞均被拒绝', () => {
  for (const lab of labs) {
    assert.ok(validation(lab, {}))
    assert.ok(validation(lab, { ...lab.initial, extra: 1 }))
    for (const { key, min, max, step } of lab.fields) {
      for (const value of ['1', NaN, Infinity, min - step, max + step, lab.initial[key] - step / 2]) {
        const params = { ...lab.initial, [key]: value }
        assert.ok(validation(lab, params), lab.id + '.' + key)
        assert.equal(validRecord(lab.id, params), false)
      }
    }
  }
  for (const id of ['normal', 'integral']) {
    const lab = findLab(id)
    assert.match(validation(lab, { ...lab.initial, a: 1, b: 1 }), /左端点/)
    assert.match(validation(lab, { ...lab.initial, a: 1, b: 0 }), /左端点/)
  }
})

// 图形标记产生原始坐标，随后按该实验的字段范围和步长吸附。
function drag(id, index, target) {
  const lab = findLab(id)
  const next = { ...lab.initial }
  const patch = lab.graph(next).points[index].move(target)
  for (const [key, raw] of Object.entries(patch)) {
    const field = lab.fields.find(f => f.key === key)
    next[key] = dragValue(field, raw, next)
  }
  assert.equal(validation(lab, next), '')
  return next
}

test('图上拖动 · 正态与积分的端点按步长吸附，不能互相穿过', () => {
  assert.equal(drag('normal', 0, -1.267).a, -1.3)
  assert.equal(drag('normal', 0, 3).a, 0.9)
  assert.equal(drag('normal', 1, -3).b, -0.9)
  assert.equal(drag('integral', 0, -4).a, -2)
  assert.equal(drag('integral', 1, 5).b, 3)
  assert.equal(drag('integral', 0, 2).a, 1.9)
  assert.equal(drag('integral', 1, 0).b, 0.1)
  const integral = findLab('integral')
  const count = integral.fields.find(field => field.key === 'n')
  assert.equal(dragValue(count, 5.6, integral.initial), 6)
})

test('图上拖动 · 极限取绝对距离，导数 B 点以 A 为参照，最小间隔为 0.01', () => {
  assert.equal(drag('limit', 0, -0.127).h, 0.13)
  assert.equal(drag('limit', 1, 0).h, 0.01)
  assert.equal(drag('derivative', 0, -0.724).x, -0.7)
  assert.equal(drag('derivative', 1, 0.831).h, 0.33)
  assert.equal(drag('derivative', 1, -1).h, 0.01)
})

test('动态演示 · 五组连续帧吸附到步长后保持有效，最后一帧对应预期场景', () => {
  const end = {
    normal: { mu: 0, sigma: 1, a: -3, b: 3 },
    limit: { h: 0.01 },
    derivative: { x: 0.5, h: 0.01 },
    integral: { a: 0, b: 2, n: 64 },
    lissajous: { fx: 3, fy: 2, phase: 360 },
  }
  for (const lab of labs) {
    const params = { ...lab.initial }
    for (let frame = 0; frame <= 100; frame++) {
      const changes = lab.demo(params, frame / 100)
      for (const { key, step } of lab.fields) {
        if (key in changes) params[key] = snap(changes[key], step)
      }
      assert.equal(validation(lab, params), '', lab.id + ' 帧 ' + frame)
      assert.doesNotMatch(lab.graph(params).result, /NaN|Infinity/)
    }
    assert.deepEqual(params, end[lab.id])
  }
})

test('实验记录 · 包含 5 个主题的真实快照可往返，过期数据单独跳过', () => {
  const saved = labs.map((lab, i) => ({
    id: 'demo-' + i, createdAt: 1800000000000 + i, lab: lab.id, params: lab.presets[2].params,
  }))
  const restored = parseRecords(JSON.stringify(saved), validRecord)
  assert.equal(restored.invalid, false)
  assert.deepEqual(restored.items, [...saved].reverse())
  for (const item of restored.items) {
    const lab = findLab(item.lab)
    assert.equal(lab.graph(item.params).result, lab.graph(lab.presets[2].params).result)
  }
  const mixed = [...saved, { ...saved[0], lab: 'removed' }, { ...saved[1], params: { h: 0 } }]
  assert.deepEqual(parseRecords(JSON.stringify(mixed), validRecord), { ...restored, invalid: true })
})

test('课堂演示 · 同一阴影区间内，标准差从 1 增至 2，概率降到 38.29%', () => {
  const lab = findLab('normal')
  const wide = lab.graph({ ...lab.initial, sigma: 2 })
  assert.deepEqual(wide.shade, [-1, 1])
  assert.equal(wide.result, '38.29%')
  assert.ok(wide.curve(0) < lab.graph(lab.initial).curve(0))
  assert.equal(lab.options[lab.correct], '减小')
})

test('课堂演示 · sin(x)/x 原点空缺，左右样本同时逼近 1', () => {
  const lab = findLab('limit')
  let error = 1
  for (const preset of lab.presets) {
    const { curve, points: [left, right, hole] } = lab.graph(preset.params)
    assert.equal(curve(0), null)
    assert.ok(hole.hollow && hole.x === 0 && hole.y === 1)
    assert.equal(left.x, -right.x)
    assert.equal(left.y, right.y)
    assert.ok(Math.abs(1 - right.y) < error)
    error = Math.abs(1 - right.y)
  }
  assert.equal(Number(lab.options[lab.correct]), 1)
})

test('课堂演示 · 当 h 为 0.01 时，割线斜率 1.01 接近切线斜率 1', () => {
  const lab = findLab('derivative')
  const { points: [a, b], lines: [secant, tangent], result } = lab.graph({ x: 0.5, h: 0.01 })
  assert.equal(secant.fn(a.x), a.y)
  assert.ok(Math.abs(secant.fn(b.x) - b.y) < 1e-12)
  assert.equal(tangent.fn(a.x), a.y)
  assert.equal(tangent.fn(1) - tangent.fn(0), Number(lab.options[lab.correct]))
  assert.equal(result, '1.01')
})

test('课堂演示 · 区间 [0, 2] 中点矩形数翻倍，面积误差降至四分之一', () => {
  const lab = findLab('integral')
  const error = n => {
    const graph = lab.graph({ a: 0, b: 2, n })
    assert.deepEqual(graph.bars, { a: 0, b: 2, n })
    assert.match(graph.detail, /2\.66667/)
    return 8 / 3 - Number(graph.result)
  }
  assert.ok(Math.abs(error(4) / error(2) - 0.25) < 1e-12)
  assert.equal(lab.options[lab.correct], '四分之一')
})

test('回归 · 非整数计数无法通过输入或历史记录进入积分模块', () => {
  const lab = findLab('integral')
  const params = { ...lab.initial, n: 2.0000001 }
  assert.match(validation(lab, params), /整数/)
  assert.equal(validRecord(lab.id, params), false)
  assert.equal(validRecord(lab.id, { a: 1.000000001, b: 1.000000002, n: 2 }), false)
})

test('回归 · 极小积分误差保留有效数字，步长演示不改变导数纵轴', () => {
  const info = findLab('integral').graph({ a: 0, b: 0.1, n: 64 })
  assert.match(info.detail, /2\.03e-8/)
  const { graph } = findLab('derivative')
  assert.deepEqual(graph({ x: 1, h: 0.01 }).y, graph({ x: 1, h: 1.5 }).y)
})

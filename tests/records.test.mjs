import test from 'node:test'
import assert from 'node:assert/strict'
import { MAX_RECORDS, parseRecords } from '../src/records.ts'

const sample = { id: 'abc', createdAt: 1800000000000, lab: 'limit', params: { h: 0.1 } }
const isValid = (lab, params) => lab === 'limit' && params.h > 0

test('实验记录 · 区分首次使用和损坏的本地内容', () => {
  for (const raw of [null, '[]']) {
    assert.deepEqual(parseRecords(raw, isValid), { items: [], invalid: false })
  }
  for (const raw of ['', 'invalid', '{', 'null', '{}', '42']) {
    assert.deepEqual(parseRecords(raw, isValid), { items: [], invalid: true })
  }
})

test('实验记录 · 先检查结构，损坏项不影响其他有效记录', () => {
  const bad = [
    { id: '  ' }, { id: 2 }, { lab: '' }, { lab: false },
    { createdAt: 0 }, { createdAt: -1 }, { createdAt: 0.1 },
    { createdAt: 8640000000000001 }, { createdAt: '12345' },
    { params: null }, { params: [] }, { params: { h: '1' } }, { params: { h: null } },
    { params: { h: 1, ['__proto__']: 1 } },
  ].map(patch => ({ ...sample, ...patch }))
  const data = JSON.stringify([null, ...bad, sample]).replace('"h":null', '"h":1e400')
  let calls = 0
  const result = parseRecords(data, () => { calls++; return true })
  assert.equal(calls, 1)
  assert.deepEqual(result, { items: [sample], invalid: true })
})

test('实验记录 · 忽略未知模块、越界值和校验抛错的记录', () => {
  const data = JSON.stringify([
    { ...sample, id: 'other', lab: 'unknown' },
    { ...sample, id: 'zero', params: { h: 0 } },
    { ...sample, id: 'old', lab: 'old' },
    sample,
  ])
  const result = parseRecords(data, (lab, params) => {
    if (lab === 'old') throw new RangeError('过期参数')
    return isValid(lab, params)
  })
  assert.deepEqual(result, { items: [sample], invalid: true })
})

test('实验记录 · 按 id 保留最新有效版本，排序后最多显示 40 条', () => {
  assert.equal(MAX_RECORDS, 40)
  const rows = Array.from({ length: 50 }, (_, i) => ({ ...sample, id: String(i), createdAt: i + 1 }))
  const newer = { ...rows[0], createdAt: 100, params: { h: 0.01 } }
  const raw = JSON.stringify([rows[0], newer, ...rows])
  const result = parseRecords(raw, isValid)
  assert.deepEqual(result, { items: [newer, ...rows.slice(-39).reverse()], invalid: false })
})

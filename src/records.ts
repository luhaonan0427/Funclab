export type Snapshot = {
  id: string
  createdAt: number
  lab: string
  params: Record<string, number>
  formula?: string
}

export const MAX_RECORDS = 40

function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function isParams(value: unknown): value is Record<string, number> {
  return isObject(value) && Object.entries(value).every(([key, n]) =>
    key.trim() !== '' && !['__proto__', 'prototype', 'constructor'].includes(key) && Number.isFinite(n)
  )
}

function readSnapshot(value: unknown): Snapshot | null {
  if (!isObject(value)) return null
  const { id, createdAt, lab, params, formula } = value
  if (typeof id !== 'string' || !id.trim() || typeof lab !== 'string' || !lab.trim()) return null
  // 毫秒时间戳必须可以被 Date 格式化，避免一条错误数据导致整页显示失败。
  if (typeof createdAt !== 'number' || !Number.isInteger(createdAt) || createdAt <= 0 ||
      !Number.isFinite(new Date(createdAt).getTime())) return null
  if (!isParams(params)) return null
  if (formula !== undefined) {
    if (typeof formula !== 'string' || !formula.trim() || formula.length>256) return null
    return { id, createdAt, lab, params, formula }
  }
  return { id, createdAt, lab, params }
}

/** 只读恢复浏览器记录。跳过损坏项，按 id 保留最新的有效版本。 */
export function parseRecords(
  raw: string | null,
  isValid: (lab: string, params: Record<string, number>, formula?:string) => boolean,
): { items: Snapshot[]; invalid: boolean } {
  if (raw === null) return { items: [], invalid: false }
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { items: [], invalid: true }
  }
  if (!Array.isArray(parsed)) return { items: [], invalid: true }

  let invalid = false
  const latest = new Map<string, Snapshot>()
  for (const value of parsed) {
    const record = readSnapshot(value)
    try {
      if (record && isValid(record.lab, record.params, record.formula)) {
        const previous = latest.get(record.id)
        if (!previous || record.createdAt > previous.createdAt) latest.set(record.id, record)
        continue
      }
    } catch {
      // 模块校验抛错时也只跳过当前记录。
    }
    invalid = true
  }

  const items = Array.from(latest.values())
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, MAX_RECORDS)
  return { items, invalid }
}

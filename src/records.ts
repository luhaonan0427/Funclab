export type ExperimentState = {
  lab: string
  params: Record<string, number>
  formula?: string
  reference?: Record<string, number>
  pinned?: string
  probe?: number
  radius?: number
}

export type Snapshot = ExperimentState & { id: string; createdAt: number }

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
  const { id, createdAt, lab, params, formula, reference, pinned, probe, radius } = value
  if (typeof id !== 'string' || !id.trim() || typeof lab !== 'string' || !lab.trim()) return null
  // 毫秒时间戳必须可以被 Date 格式化，避免一条错误数据导致整页显示失败。
  if (typeof createdAt !== 'number' || !Number.isInteger(createdAt) || createdAt <= 0 ||
      !Number.isFinite(new Date(createdAt).getTime())) return null
  if (!isParams(params)) return null
  const record: Snapshot = {id, createdAt, lab, params}
  if (formula !== undefined) {
    if (typeof formula !== 'string' || !formula.trim() || formula.length>256) return null
    record.formula=formula
  }
  if (reference !== undefined) {
    if (!isParams(reference)) return null
    record.reference=reference
  }
  if (pinned !== undefined) {
    if (typeof pinned !== 'string' || !pinned.trim() || pinned.length>256) return null
    record.pinned=pinned
  }
  if (probe !== undefined) {
    if (typeof probe !== 'number' || !Number.isFinite(probe)) return null
    record.probe=probe
  }
  if (radius !== undefined) {
    if (typeof radius !== 'number' || !Number.isFinite(radius)) return null
    record.radius=radius
  }
  return record
}

/** 只读恢复浏览器记录。跳过损坏项，按 id 保留最新的有效版本。 */
export function parseRecords(
  raw: string | null,
  isValid: (lab: string, params: Record<string, number>, formula?:string, state?:ExperimentState) => boolean,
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
      if (record && isValid(record.lab, record.params, record.formula, record)) {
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

export type Params = Record<string, number>
export type Field = {
  key: string
  symbol: string
  label: string
  min: number
  max: number
  step: number
}
export type Curve = ((x: number) => number | null) & {readonly boundaries?:readonly number[]}
export type LimitSamples = {
  a: number
  h: number
  left: number | null
  center: number | null
  right: number | null
}
export type Axis = { min: number; max: number; step: number }
export type Marker = {
  x: number
  y: number
  /** Where to send the horizontal coordinate during a drag. */
  move?: (x: number) => Params
  tag?: string
  guide?: boolean
  hollow?: boolean
  secondary?: boolean
}
export type Graph = {
  x: Axis
  y: Axis
  curve: Curve
  lines?: { fn: Curve; dashed?: boolean }[]
  shade?: [number, number]
  bars?: { a: number; b: number; n: number }
  points: Marker[]
  result: string
  limit?: LimitSamples
  notice?: string
  detail: string
  label: string
}
export type Experiment = {
  id: string
  name: string
  english: string
  title: string
  legends: [string, string, string?]
  initial: Params
  fields: Field[]
  graph: (params: Params) => Graph
  demo: (params: Params, t: number) => Params
  presets: { label: string; params: Params }[]
  concept: string
  question: string
  options: string[]
  correct: number
  explanation: string
}

export function fmt(n: number, digits = 2) {
  return Number(n.toFixed(digits)).toString().replace('-', '−')
}

// An interaction always produces a complete, valid set of parameters.
export function validation(lab: Experiment, p: Params) {
  if (Object.keys(p).length !== lab.fields.length) return '参数数量不符'
  for (const { key, label, min, max, step } of lab.fields) {
    const v = p[key]
    if (!Number.isFinite(v) || v < min || v > max) return label + '应在 ' + min + ' 至 ' + max + ' 之间'
    if (step === 1 && !Number.isSafeInteger(v)) return label + '必须为整数'
    if (v !== snap(v, step)) return label + '需要按 ' + step + ' 递增'
  }
  if ('a' in p && 'b' in p && p.a >= p.b) return '左端点必须小于右端点'
  return ''
}

// Our smallest unit is 0.01. Normalize floating-point products before comparing.
export function snap(value: number, step: number) {
  return Number((Math.round(value / step) * step).toFixed(6))
}

export function dragValue(field: Field, raw: number, params: Params) {
  const { min, max, step, key } = field
  const from = key === 'b' ? params.a + step : min
  const to = key === 'a' && 'b' in params ? params.b - step : max
  const v = Math.min(to, Math.max(from, Math.round(raw / step) * step))
  return Number(v.toFixed(6))
}

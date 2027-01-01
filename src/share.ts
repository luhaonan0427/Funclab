import type { Params } from './experiments/model.ts'
import { validSnapshot } from './plot/snapshots.ts'
import type { ExperimentState } from './records.ts'

// File copies and the classroom projection always produce a public Pages link.
// Only this explicit allowlist is serialized, never the surrounding history.
export const classroom = 'https://luhaonan0427.github.io/Funclab/'

function keys(lab:string, formula?:string) {
  switch (lab) {
    case 'plot': return ['xMin','xMax','yMin','yMax']
    case 'normal': return ['mu','sigma','a','b']
    case 'limit': return formula ? ['a','h'] : ['h']
    case 'derivative': return ['x','h']
    case 'integral': return ['a','b','n']
    case 'lissajous': return ['fx','fy','phase']
    default: return []
  }
}

export function shareUrl(s:ExperimentState) {
  if (!validSnapshot(s.lab,s.params,s.formula,s)) throw new Error('当前实验参数无效')
  const fields=keys(s.lab,s.formula)
  const group=(params:Params)=>fields.map(k=>params[k]).join(',')
  const query=new URLSearchParams({v:'1',p:group(s.params)})
  if (s.formula) query.set('f',s.formula)
  if (s.reference) query.set('r',group(s.reference))
  if (s.pinned) query.set('g',s.pinned)
  if (s.probe!==undefined) query.set('x',String(s.probe))
  if (s.radius!==undefined) query.set('z',String(s.radius))
  return classroom+'#'+s.lab+'?'+query.toString().replaceAll('%2C',',')
}

function scalar(raw:string) {
  // Reject missing values instead of letting Number('') silently produce 0.
  return /^-?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(raw) ? Number(raw) : NaN
}

export function readShare(input:string):ExperimentState|null {
  if (input.length>5500) return null
  const value=input.trim()
  const hash=value.startsWith(classroom+'#') ? value.slice(classroom.length) : value
  const match=/^#([a-z]+)\?(.+)$/.exec(hash)
  if (!match || match[2].includes('#')) return null
  const [,lab,raw]=match
  const query=new URLSearchParams(raw)
  const allowed=new Set(['v','p','f','r','g','x','z'])
  for (const k of query.keys()) if (!allowed.delete(k)) return null
  if (query.get('v')!=='1' || !query.has('p')) return null

  const formula=query.get('f')??undefined
  const fields=keys(lab,formula)
  if (!fields.length) return null
  function group(key:string) {
    const values=query.get(key)!.split(',')
    if (values.length!==fields.length) return null
    return Object.fromEntries(fields.map((k,i)=>[k,scalar(values[i])]))
  }
  const params=group('p')
  if (!params) return null
  const s:ExperimentState={lab,params}
  if (formula!==undefined) s.formula=formula
  if (query.has('r')) {
    const reference=group('r')
    if (!reference) return null
    s.reference=reference
  }
  if (query.has('g')) s.pinned=query.get('g')!
  if (query.has('x')) s.probe=scalar(query.get('x')!)
  if (query.has('z')) s.radius=scalar(query.get('z')!)
  return validSnapshot(lab,params,formula,s) ? s : null
}

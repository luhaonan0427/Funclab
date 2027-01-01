import { findLab } from '../experiments/index.ts'
import type { ExperimentState } from '../records.ts'
import { validation, type Params } from '../experiments/model.ts'
import { compileExpression } from '../math/expression.ts'
import { calculus, calculusLab } from './calculusLab.ts'
import { isPlotView } from './drawing.ts'

export function validSnapshot(id:string, params:Params, formula?:string, state?:ExperimentState) {
  const { reference,pinned,probe,radius }=state ?? {}
  try {
    if (id==='plot') {
      if (!formula || reference!==undefined || radius!==undefined) return false
      compileExpression(formula)
      if (pinned!==undefined) compileExpression(pinned)
      return isPlotView(params) && (probe===undefined || Number.isFinite(probe))
    }
    const base = findLab(id)
    if (!base || pinned!==undefined || probe!==undefined) return false
    if (formula!==undefined && (!calculus(id) || !formula)) return false
    if (radius!==undefined && !(id==='limit' && formula && !reference &&
        radius>=.05 && radius<=3.75 && params.h<radius)) return false
    const lab=calculusLab(base,formula)
    return !validation(lab,params) && (reference===undefined || !validation(lab,reference))
  } catch {
    return false
  }
}

import { findLab, validRecord } from '../experiments/index.ts'
import { validation, type Params } from '../experiments/model.ts'
import { compileExpression } from '../math/expression.ts'
import { calculus, calculusLab } from './calculusLab.ts'
import { isPlotView } from './drawing.ts'

export function validSnapshot(id:string, params:Params, formula?:string) {
  if (formula===undefined) return validRecord(id,params)
  try {
    if (id==='plot') {
      compileExpression(formula)
      return isPlotView(params)
    }
    const base = findLab(id)
    return !!base && calculus(id) && !validation(calculusLab(base,formula),params)
  } catch {
    return false
  }
}

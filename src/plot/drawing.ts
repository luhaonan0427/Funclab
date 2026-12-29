import { compileExpression } from '../math/expression.ts'
import type { Bounds } from '../math/plot.ts'
import { fittedView, validView } from './viewport.ts'
import { examples } from './catalog.ts'

export type Drawing = { formula: string; view: Bounds }

export function drawing(formula:string):Drawing {
  const domain = examples.find(e=>e.formula===formula)?.domain ?? [-6,6]
  return {formula,view:fittedView(compileExpression(formula),domain[0],domain[1])}
}

export function isPlotView(params:Record<string,number>):params is Bounds {
  return Object.keys(params).length===4 && validView({
    xMin:params.xMin, xMax:params.xMax, yMin:params.yMin, yMax:params.yMax,
  })
}

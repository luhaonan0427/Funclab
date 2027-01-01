import { compileExpression } from '../math/expression.ts'
import type { Bounds } from '../math/plot.ts'
import { fittedView, validView } from './viewport.ts'
import { examples } from './catalog.ts'
import { examplePoints, limitExample } from './limitLab.ts'

export type Drawing = { formula: string; view: Bounds; pinned?:string; probe?:number }

export function plotView(formula:string,xMin:number,xMax:number) {
  const fn=compileExpression(formula)
  const view=fittedView(fn,xMin,xMax)
  const margin=(view.yMax-view.yMin)*.1
  for (const {x,y} of examplePoints(limitExample(formula),fn)) {
    if (x<xMin || x>xMax) continue
    view.yMin=Math.min(view.yMin,y-margin)
    view.yMax=Math.max(view.yMax,y+margin)
  }
  return view
}

export function drawing(formula:string):Drawing {
  const domain = examples.find(e=>e.formula===formula)?.domain ?? [-6,6]
  return {formula,view:plotView(formula,domain[0],domain[1])}
}

export function isPlotView(params:Record<string,number>):params is Bounds {
  return Object.keys(params).length===4 && validView({
    xMin:params.xMin, xMax:params.xMax, yMin:params.yMin, yMax:params.yMax,
  })
}

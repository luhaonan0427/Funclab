import type { Experiment, Graph, Axis, Curve, Marker, Params } from '../experiments/model.ts'
import { compileExpression } from '../math/expression.ts'
import { integrate, midpoint, slopeAt } from '../math/calculus.ts'
import { grid, numeric, fittedView } from './viewport.ts'
import { coordinate, examplePoints, limitExample, limitLab } from './limitLab.ts'

export const baseFormula = 'x^2'
export const calculus = (id:string) => id==='limit' || id==='derivative' || id==='integral'

function axis(min:number,max:number): Axis {
  return {min,max,step:grid(min,max,8).step}
}

// Keep both selected points visible. For integrals include y=0 and all rectangle tops.
function axes(curve:Curve, from:number, to:number, heights:number[], focusInterval=false) {
  const x = axis(Math.min(-2.5,from-.4),Math.max(3.25,to+.4))
  // Growth outside the integration interval should not flatten the rectangles.
  const {yMin,yMax} = focusInterval ? fittedView(curve,from,to) : fittedView(curve,x.min,x.max)
  const low = Math.min(yMin,...heights), high = Math.max(yMax,...heights)
  const pad = (high-low)*.06
  return {x,y:axis(low-pad,high+pad)}
}

function sample(fn:Curve, x:number) {
  const v = fn(x)
  return v!==null && Math.abs(v)<1e98 ? v : null
}

function derivativeGraph(curve:Curve,{x,h}:Params):Graph {
  const second = coordinate(x,h)
  const a = sample(curve,x), b = sample(curve,second)
  const slope = a===null ? null : slopeAt(curve,x)
  const m = a!==null && b!==null ? (b-a)/h : null
  const points:Marker[] = []
  const lines:NonNullable<Graph['lines']> = []
  if(a!==null) {
    points.push({x,y:a,tag:'A',move:v=>({x:v})})
    if(m!==null) lines.push({fn:v=>a+m*(v-x)})
    if(slope!==null) lines.push({fn:v=>a+slope*(v-x),dashed:true})
  }
  if(b!==null) points.push({x:second,y:b,tag:'B',secondary:true,move:v=>({h:v-x})})
  return {
    ...axes(curve,x,x+1.5,points.map(p=>p.y)), curve, points, lines,
    label:'割线斜率', result:m===null?'—':numeric(m),
    detail:slope===null?'切线斜率不可用':'切线斜率  f′(' + numeric(x) + ') ≈ ' + numeric(slope),
    notice:m===null?'选点超出定义域或数值范围，请调整切点或步长。':
      slope===null?'此处可能不可导，或数值不稳定，未绘制切线。':undefined,
  }
}

function integralGraph(curve:Curve,{a,b,n}:Params):Graph {
  const points:Marker[] = []
  const left = sample(curve,a), right = sample(curve,b)
  if(left!==null) points.push({x:a,y:left,tag:'a',guide:true,move:v=>({a:v})})
  if(right!==null) points.push({x:b,y:right,tag:'b',guide:true,move:v=>({b:v})})
  const total = left!==null && right!==null ? integrate(curve,a,b) : null
  const sum = total===null ? null : midpoint(curve,a,b,n)
  const step = (b-a)/n
  const heights = Array.from({length:n},(_,i)=>sample(curve,a+(i+.5)*step))
  const range = axes(curve,a,b,[0,...points.map(p=>p.y),...heights.map(v=>v??0)],total!==null)
  if (total===null || sum===null || heights.includes(null)) {
    return {
      ...range,curve,points,label:'中点和',result:'—',detail:'积分值不可用',
      notice:'区间内可能有无定义点、间断或数值不收敛。请调整端点，本实验不计算反常积分。',
    }
  }
  return {
    ...range,curve,points,bars:{a,b,n},label:'中点和',result:numeric(sum),
    detail:'积分值 ≈ '+numeric(total)+'　差值 ≈ '+numeric(Math.abs(total-sum),4),
  }
}

// The original x² lesson, its exact formulas and its quiz remain unchanged.
export function calculusLab(lab:Experiment, formula?:string):Experiment {
  if (!calculus(lab.id) || !formula) return lab
  if (lab.id==='limit') return limitLab(lab,formula)
  if (formula===baseFormula) return lab
  const curve = compileExpression(formula)
  const derivative = lab.id==='derivative'
  const example = limitExample(formula)
  const singular = !!example?.holes || ['1/x','ln(x)','tan(x)','log(x)','sin(1/x)'].includes(formula.toLowerCase().replace(/\s/g,''))
  const initial = {...lab.initial}
  if (singular) {
    if (derivative) initial.h=example?.a===1 ? 1.5 : .5
    else if (example?.a===1) {initial.a=1.5; initial.b=2.5}
    else {initial.a=.5; initial.b=1.5}
  }
  const key = derivative?'h':'n'
  return {
    ...lab, initial,
    fields: lab.fields.map(f=>['a','b','x'].includes(f.key) ? {...f,min:-10,max:10,step:.01} : f),
    presets: lab.presets.map(p=>({label:p.label, params:{[key]:p.params[key]}})),
    graph(p) {
      const graph = derivative ? derivativeGraph(curve,p) : integralGraph(curve,p)
      for (const marker of examplePoints(example,curve)) {
        if (graph.y.min<=marker.y && graph.y.max>=marker.y) graph.points.push(marker)
      }
      return graph
    },
    legends: derivative ? ['f(x)','割线','切线'] : ['f(x)','正值矩形','负值矩形'],
    concept: derivative
      ? '拖动 A 选择切点，拖动 B 改变步长。实线表示两点间的平均变化率，虚线表示切线。切线斜率由两侧的差商估算。'
      : '矩形高度取每小段中点的函数值。横轴下方的矩形按负值计入。下方读数给出中点和与独立数值积分的差值。',
  }
}

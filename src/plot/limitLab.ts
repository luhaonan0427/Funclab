import type { Curve, Experiment, Graph, LimitSamples, Marker, Params } from '../experiments/model.ts'
import { compileExpression } from '../math/expression.ts'
import { fittedView, grid, numeric } from './viewport.ts'
import { isSinc } from './catalog.ts'

type LimitExample = {
  formula: string
  display: string
  topic: string
  a: number
  holes?: number[]
  explanation: string
}

export const limitExamples: LimitExample[] = [
  { formula:'sin(x)/x', display:'sin x / x', topic:'经典极限', a:0, holes:[1],
    explanation:'在弧度制下，原式在 0 处无定义。由夹逼定理可得两侧极限都是 1，空心点表示缺失的函数值。' },
  { formula:'(x^2-1)/(x-1)', display:'(x² − 1) / (x − 1)', topic:'可去间断', a:1, holes:[2],
    explanation:'当 x ≠ 1 时，约去公因子 x − 1 后得到 x + 1。所以极限是 2，原式在 1 处仍无定义。' },
  { formula:'if(x=0,2,sin(x)/x)', display:'f(0) = 2', topic:'单点改值', a:0, holes:[1],
    explanation:'实心点表示 f(0) = 2。只要 x ≠ 0，函数就与 sin(x)/x 相同，左右极限仍是 1。空心点和实心点分开，说明函数在这里不连续。' },
  { formula:'if(x<0,-1,1)', display:'−1 或 1', topic:'阶跃函数', a:0, holes:[-1],
    explanation:'当 x < 0 时，函数值恒为 −1。当 x ≥ 0 时，函数值恒为 1。尽管 f(0) 有定义，左右极限不同，双侧极限仍不存在。' },
  { formula:'abs(x)/x', display:'|x| / x', topic:'左右不同', a:0, holes:[-1,1],
    explanation:'在 0 的左侧，|x| / x 恒为 −1，右侧恒为 1。左右极限不同，因此双侧极限不存在。' },
  { formula:'1/x', display:'1 / x', topic:'无穷极限', a:0,
    explanation:'x 从左侧趋近 0 时，1/x 趋向负无穷，从右侧趋近时则趋向正无穷。两侧都没有有限极限。' },
  { formula:'sin(1/x)', display:'sin(1 / x)', topic:'持续振荡', a:0,
    explanation:'x 越靠近 0，振荡越密。取 x = 1/(2πn + π/2) 或 1/(2πn + 3π/2)，当 n 增大时两列都趋近 0，函数值却分别恒为 1 和 −1。' },
  { formula:'sqrt(x)', display:'√x', topic:'右侧逼近', a:0,
    explanation:'实数范围内，√x 只在 x ≥ 0 时有定义。x 从右侧趋近 0 时，函数值趋近 0。左侧没有可取的实数样本。' },
]

export function limitExample(formula:string) {
  const compact = formula.toLowerCase().replace(/\s/g,'').replaceAll('²','^2').replaceAll('|x|','abs(x)').replaceAll('==','=')
  const key = isSinc(compact)?'sin(x)/x':compact
  return limitExamples.find(ex=>ex.formula===key)
}

/** Mark only analytically known holes. Never infer a missing value from a few pixels. */
export function examplePoints(example:LimitExample|undefined,curve:Curve):Marker[] {
  const markers:Marker[]=example?.holes?.map(y=>({x:example.a,y,hollow:true}))??[]
  for (const x of curve.boundaries??[]) {
    const y=curve(x)
    if (visible(y)) markers.push({x,y})
  }
  return markers
}

// Controls use hundredths. The table divides h by up to 1000. Round the
// coordinate before evaluating so 0.3 - 0.2 hits a hole at exactly 0.1.
export const coordinate = (a:number,offset:number)=>Number((a+offset).toFixed(6))

export function sampleLimit(curve:Curve,a:number,h:number):LimitSamples {
  return {a,h,left:curve(coordinate(a,-h)),center:curve(a),right:curve(coordinate(a,h))}
}

export const formatSample = (value:number|null,digits=8)=>value===null?'无定义':numeric(value,digits)

const visible = (v:number|null):v is number => v!==null && Math.abs(v)<1e98

function limitWindow(curve:Curve,{a,center}:LimitSamples,markers:Marker[],radius:number) {
  const min=coordinate(a,-radius), max=coordinate(a,radius)
  const points=markers.filter(p=>p.x>=min && p.x<=max)
  const {yMin,yMax} = fittedView(curve,min,max)
  const heights = points.map(p=>p.y)
  if (visible(center)) heights.push(center)
  const low=Math.min(yMin,...heights), high=Math.max(yMax,...heights)
  const pad = (high-low)*.08
  return {points,x:{min,max,step:grid(min,max,8).step}, y:{min:low-pad,max:high+pad,step:grid(low-pad,high+pad,8).step}}
}

// Keep the zoom level fixed during drags. Return to the full chart before the
// sample handles leave the view, or when comparing with another experiment.
export function focusLimit(graph:Graph,radius:number):Graph {
  if (!graph.limit || graph.limit.h>=radius) return graph
  return {...graph,...limitWindow(graph.curve,graph.limit,graph.points,radius)}
}

function graphAt(curve:Curve,example:LimitExample|undefined,{a,h}:Params):Graph {
  const limit = sampleLimit(curve,a,h)
  const {left,center,right} = limit
  const points:Marker[] = []
  const move = (x:number)=>({h:Math.abs(x-a)})
  if (visible(left)) points.push({x:coordinate(a,-h),y:left,tag:'a−h',guide:true,move})
  if (visible(right)) points.push({x:coordinate(a,h),y:right,tag:'a+h',guide:true,move,secondary:true})
  points.push(...examplePoints(example,curve))
  const notice = left===null && right===null ? '两侧取样均无定义或超出数值范围，请调整趋近点或取样距离。'
    : left===null || right===null ? (left===null?'左':'右')+'侧取样无定义或超出数值范围，可调整 a 或 h。'
    : !visible(left) || !visible(right) ? '取样值过大，图中省略超出显示范围的点。' : undefined
  return {
    curve,limit,notice,...limitWindow(curve,limit,points,4.5),
    label:'左、右取样值',result:formatSample(left)+' / '+formatSample(right),
    detail:'f('+a+') = '+formatSample(center),
  }
}

export function limitLab(base:Experiment,formula:string):Experiment {
  const curve=compileExpression(formula)
  const example=limitExample(formula)
  const boundary=curve.boundaries.find(x=>Math.abs(x)<=10 && x===Number(x.toFixed(2)))
  return {
    ...base,
    initial:{a:example?.a??boundary??0,h:1},
    fields:[{key:'a',symbol:'a',label:'趋近点',min:-10,max:10,step:.01},...base.fields],
    legends:['f(x)','左侧取样','右侧取样'],
    graph:p=>graphAt(curve,example,p),
    concept:'虚线标出趋近点 a。拖动任一取样点或减小 h，让两点从左右靠近 a。比较两侧的变化，再看 f(a) 是否有定义。',
  }
}

import { useId, useRef, useState, useLayoutEffect, type PointerEvent } from 'react'
import { fmt, type Graph, type Curve, type Params } from '../experiments/model.ts'
import { plotPath } from '../math/plot.ts'
import { grid, numeric } from '../plot/viewport.ts'

function ticks(min: number, max: number, step: number) {
  const list = []
  for (let i = Math.ceil(min / step); i <= Math.floor(max / step + 1e-7); i++) list.push(i * step)
  return list
}

type Props = { data: Graph; reference?: Graph; title: string; change: (patch: Params) => void; custom?:boolean }

export function Chart({ data, reference, title, change, custom }: Props) {
  const svg = useRef<SVGSVGElement>(null)
  const [probe, setProbe] = useState<number|null>(null)
  const dragging = useRef<((x:number)=>Params) | null>(null)
  const [box, setBox] = useState({ width: 700, height: 350 })
  const id = useId().replaceAll(':', '')
  const { curve, points, shade, bars } = data
  function mergedAxis(key:'x'|'y') {
    const axis=data[key]
    if (!reference) return axis
    const min=Math.min(axis.min,reference[key].min),max=Math.max(axis.max,reference[key].max)
    return {min,max,step:grid(min,max,8).step}
  }
  const x = mergedAxis('x')
  const y = mergedAxis('y')
  const closeUp = !!data.limit && x.max-x.min<1
  const xLabel = (v:number)=>fmt(v,closeUp?5:2)
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      if (width && height) setBox({ width, height })
    })
    observer.observe(svg.current!)
    return () => observer.disconnect()
  }, [])
  const { width, height } = box
  const small = width < 480
  const l = custom ? (small?55:72) : (small?35:43), r = width - (small ? 15 : 23), t = 16, b = height - 34
  const X = (v: number) => l + (v - x.min) / (x.max - x.min) * (r - l)
  const Y = (v: number) => b - (v - y.min) / (y.max - y.min) * (b - t)
  const near = points.length >= 2 && Math.abs(X(points[0].x) - X(points[1].x)) < 64
  const axisStep = x.step * ((r - l) / ((x.max - x.min) / x.step) < 31 ? 2 : 1)
  const xs = custom ? grid(x.min,x.max,Math.floor((r-l)/45)).ticks : ticks(x.min, x.max, axisStep)
  const ys = custom ? grid(y.min,y.max,Math.floor((b-t)/36)).ticks : ticks(y.min, y.max, y.step)
  const bounds = {xMin:x.min,xMax:x.max,yMin:y.min,yMax:y.max}
  function stroke(fn:Curve, straight=false) {
    return custom ? {d:plotPath(fn,bounds,r-l,b-t),transform:'translate('+l+' '+t+')'}
      : {d:path(fn,x.min,x.max,straight?1:480)}
  }
  function label(v:number) {
    if (!custom) return fmt(v)
    const value = numeric(v,5)
    return value.length>8?v.toExponential(1):value
  }

  function path(fn: Curve, start = x.min, end = x.max, n = 480) {
    let result = ''
    let gap = true
    for (let i = 0; i <= n; i++) {
      const v = start + (end - start) * i / n
      const w = fn(v)
      if (w === null) { gap = true; continue }
      result += (gap ? 'M' : 'L') + X(v).toFixed(2) + ' ' + Y(w).toFixed(2)
      gap = false
    }
    return result
  }
  function steps({a,b,n}:NonNullable<Graph['bars']>, fn:Curve) {
    const step = (b-a)/n
    return 'M'+X(a)+' '+Y(0) + Array.from({length:n},(_,i)=>
      'V'+Y(fn(a+(i+.5)*step)!)+'H'+X(a+(i+1)*step)).join('')+'V'+Y(0)
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const el = e.currentTarget
    const left = e.clientX - el.getBoundingClientRect().left
    const value = x.min + (left - l) / (r - l) * (x.max - x.min)
    if (dragging.current===null) {
      const top = e.clientY-el.getBoundingClientRect().top
      const overHandle = e.target instanceof Element && e.target.closest('.handle')
      if (left < l || left > r || top < t || top > b || overHandle) setProbe(null)
      else setProbe(Math.abs(left-X(0))<3 ? 0 : Number(value.toFixed(closeUp?4:2)))
      return
    }
    // The list of visible handles can change as we cross a domain boundary.
    change(dragging.current(value))
  }
  function end() { dragging.current = null }
  function leave(e: PointerEvent<SVGSVGElement>) {
    if (e.pointerType==='mouse') setProbe(null)
  }
  function cursor(v:number) {
    const value = curve(v)
    const px=X(v)
    const py=value===null ? Y(1) : Y(value)
    const ty=py<t+51 ? b-49 : t+3
    const tx=px>l+(r-l)/2 ? px-116 : px+8
    return <g pointerEvents="none" className="probe">
      <line x1={px} x2={px} y1={t} y2={b} stroke="#64748f" strokeDasharray="3 4"/>
      {value!==null && py>=t && py<=b && <circle cx={px} cy={py} r="4" stroke="white" strokeWidth="1.6" fill="var(--accent)"/>}
      <rect x={tx} y={ty} width="108" height="46" rx="6" fill="#172443"/>
      <text x={tx+10} y={ty+18}>x = {xLabel(v)}</text>
      <text x={tx+10} y={ty+36}>{value===null?'原式无定义':'y ≈ '+(custom?label(value):fmt(value,5))}</text>
    </g>
  }

  return <svg className="graph" ref={svg} role="img" aria-label={title + '，' + data.label + ' ' + data.result + '，' + data.detail +
      (probe===null ? '' : '，x = '+xLabel(probe)+'，'+(curve(probe)===null?'原式无定义':'y ≈ '+fmt(curve(probe)!,5)))}
    tabIndex={0} aria-description="左右键沿曲线读数，按 Esc 隐藏"
    onKeyDown={e=>{
      if (e.key==='Escape') { setProbe(null); return }
      if (!['ArrowLeft','ArrowRight'].includes(e.key)) return
      e.preventDefault()
      const step=(e.shiftKey ? .01 : .1)*(closeUp ? .01 : 1)
      const next=(probe??data.limit?.a??0)+(e.key==='ArrowRight'?step:-step)
      setProbe(Number(Math.max(x.min,Math.min(x.max,next)).toFixed(closeUp?4:2)))
    }}
    onBlur={()=>setProbe(null)}
    onPointerDown={e=>{if (dragging.current===null) move(e)}}
    onPointerLeave={leave} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}>
    <defs>
      <clipPath id={id + '-plot'}><rect x={l} y={t-2} width={r-l} height={b-t+4}/></clipPath>
      <linearGradient id={id + '-shade'} x1="0" y1="0" x2="0" y2="1">
        <stop stopColor="var(--accent)" stopOpacity=".45"/>
        <stop offset="1" stopColor="var(--accent)" stopOpacity=".11"/>
      </linearGradient>
    </defs>
    {ys.map(v=><g key={v}>
      <line className={v === 0 ? 'axis' : 'grid'} x1={l} x2={r} y1={Y(v)} y2={Y(v)}/>
      <text x={l-8} y={Y(v)+4} textAnchor="end">{label(v)}</text>
    </g>)}
    {xs.map(v=><g key={v}>
      <line className="grid" x1={X(v)} x2={X(v)} y1={t} y2={b}/>
      <text x={X(v)} y={b+23} textAnchor="middle">{xLabel(v)}</text>
    </g>)}
    <path className="axis" fill="none" d={'M'+l+' '+t+'V'+b+'H'+r} />
    <g clipPath={'url(#'+id+'-plot)'}>
      {shade && <path d={path(curve, shade[0], shade[1], 220)+'L'+X(shade[1])+' '+Y(0)+'H'+X(shade[0])+'Z'} fill={'url(#'+id+'-shade)'} />}
      {bars && Array.from({ length: bars.n }, (_,i)=>{
        const step = (bars.b - bars.a) / bars.n
        const x0 = bars.a + i * step
        const sample = curve(bars.a + (i+.5)*step)
        if (sample===null) return null
        const y0 = Y(sample)
        const w = X(x0+step)-X(x0)
        return <rect key={i} className="midpoint-bar" x={X(x0)} y={Math.min(y0,Y(0))} width={w - Math.min(w * 0.12, 1.3)} height={Math.abs(Y(0)-y0)} fill={sample<0?'#168584':'var(--accent)'} opacity=".44"/>
      })}
      {reference && <g stroke="#69758a" strokeWidth="1.8" strokeDasharray="6 4" fill="none">
        {reference.shade && <path d={path(reference.curve)}/>}
        {reference.bars && <path d={steps(reference.bars,reference.curve)}/>}
        {reference.lines?.map((line,i)=><path key={i} {...stroke(line.fn,true)}/>)}
        {reference.points.filter(p=>!p.hollow).map((p,i)=><g key={i}>
          <line x1={X(p.x)} x2={X(p.x)} y1={Y(0)} y2={Y(p.y)}/>
          <circle cx={X(p.x)} cy={Y(p.y)} r={6} strokeDasharray="none" fill="white"/>
        </g>)}
      </g>}
      {data.limit && <line className="approach-line" x1={X(data.limit.a)} x2={X(data.limit.a)} y1={t} y2={b}/>}
      {points.map((p,i)=>p.guide && <line key={i} className="guide" style={p.secondary?{stroke:'var(--other)'}:undefined}
        x1={X(p.x)} x2={X(p.x)} y1={Y(0)} y2={Y(p.y)}/>)}
      <path {...stroke(curve)} className="curve" />
      {data.limit && data.limit.center!==null && data.limit.center>=y.min && data.limit.center<=y.max &&
        <circle cx={X(data.limit.a)} cy={Y(data.limit.center)} r="4" fill="#52617c" stroke="white" strokeWidth="1.5"/>}
      {data.lines?.map((line,i)=><path key={i} {...stroke(line.fn,true)} className={line.dashed ? 'tangent' : 'secant'} />)}
    </g>
    {points.map((p,i)=>{
      const px = X(p.x), py = Y(p.y)
      const tagOffset = near ? (i === 0 ? -18 : 18) : 0
      const color = p.secondary ? 'var(--other)' : 'var(--accent)'
      return <g key={i} className={p.move ? 'handle' : p.hollow?'hole':'closed-point'} pointerEvents={p.move?undefined:'none'}
        onPointerDown={p.move ? e=>{
          if (e.button !== 0 || !e.isPrimary) return
          setProbe(null)
          dragging.current = p.move!
          svg.current?.setPointerCapture(e.pointerId)
        } : undefined}>
        {p.tag && <text className="point-name" textAnchor="middle" x={Math.max(l, Math.min(r, px+tagOffset))} y={py < t+22 ? py+26 : py-15} style={{fill:color}}>{p.tag}</text>}
        {p.move && <circle r="18" cx={px} cy={py} fill="transparent"/>}
        {p.move && <circle className="halo" r="10.5" cx={px} cy={py} fill={color}/>}
        <circle cx={px} cy={py} r={p.hollow?5:6} stroke={p.hollow?color:'white'} strokeWidth="2.5" fill={p.hollow?'white':color}/>
      </g>
    })}
    {probe!==null && probe>=x.min && probe<=x.max && cursor(probe)}
  </svg>
}

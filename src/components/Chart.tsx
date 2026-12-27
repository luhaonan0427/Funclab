import { useId, useRef, useState, useLayoutEffect, type PointerEvent } from 'react'
import { fmt, type Graph, type Curve, type Params } from '../experiments/model.ts'

function ticks(min: number, max: number, step: number) {
  const list = []
  for (let i = Math.ceil(min / step); i <= Math.floor(max / step + 1e-7); i++) list.push(i * step)
  return list
}

type Props = { data: Graph; title: string; change: (patch: Params) => void }

export function Chart({ data, title, change }: Props) {
  const svg = useRef<SVGSVGElement>(null)
  const dragging = useRef<number | null>(null)
  const [box, setBox] = useState({ width: 700, height: 350 })
  const id = useId().replaceAll(':', '')
  const { x, y, curve, points, shade, bars } = data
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
  const l = small ? 32 : 43, r = width - (small ? 15 : 23), t = 16, b = height - 34
  const X = (v: number) => l + (v - x.min) / (x.max - x.min) * (r - l)
  const Y = (v: number) => b - (v - y.min) / (y.max - y.min) * (b - t)
  const near = points.length >= 2 && Math.abs(X(points[0].x) - X(points[1].x)) < 64
  const axisStep = x.step * ((r - l) / ((x.max - x.min) / x.step) < 31 ? 2 : 1)
  const xs = ticks(x.min, x.max, axisStep)
  const ys = ticks(y.min, y.max, y.step)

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
  function move(e: PointerEvent<SVGSVGElement>) {
    if (dragging.current === null) return
    const el = e.currentTarget
    const left = e.clientX - el.getBoundingClientRect().left
    const value = x.min + (left - l) / (r - l) * (x.max - x.min)
    const patch = points[dragging.current]?.move?.(value)
    if (patch) change(patch)
  }
  function end() { dragging.current = null }

  return <svg className="graph" ref={svg} role="img" aria-label={title + '，' + data.label + ' ' + data.result + '，' + data.detail}
    onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}>
    <defs>
      <clipPath id={id + '-plot'}><rect x={l} y={t-2} width={r-l} height={b-t+4}/></clipPath>
      <linearGradient id={id + '-shade'} x1="0" y1="0" x2="0" y2="1">
        <stop stopColor="var(--accent)" stopOpacity=".45"/>
        <stop offset="1" stopColor="var(--accent)" stopOpacity=".11"/>
      </linearGradient>
    </defs>
    {ys.map(v=><g key={v}>
      <line className={v === 0 ? 'axis' : 'grid'} x1={l} x2={r} y1={Y(v)} y2={Y(v)}/>
      <text x={l-10} y={Y(v)+4} textAnchor="end">{fmt(v)}</text>
    </g>)}
    {xs.map(v=><g key={v}>
      <line className="grid" x1={X(v)} x2={X(v)} y1={t} y2={b}/>
      <text x={X(v)} y={b+23} textAnchor="middle">{fmt(v)}</text>
    </g>)}
    <path className="axis" fill="none" d={'M'+l+' '+t+'V'+b+'H'+r} />
    <g clipPath={'url(#'+id+'-plot)'}>
      {shade && <path d={path(curve, shade[0], shade[1], 220)+'L'+X(shade[1])+' '+Y(0)+'H'+X(shade[0])+'Z'} fill={'url(#'+id+'-shade)'} />}
      {bars && Array.from({ length: bars.n }, (_,i)=>{
        const step = (bars.b - bars.a) / bars.n
        const x0 = bars.a + i * step
        const y0 = Y(curve(x0 + step/2)!)
        const w = X(x0+step)-X(x0)
        return <rect key={i} x={X(x0)} y={y0} width={w - Math.min(w * 0.12, 1.3)} height={Y(0)-y0} fill="var(--accent)" opacity=".44"/>
      })}
      {points.map((p,i)=>p.guide && <line key={i} className="guide" x1={X(p.x)} x2={X(p.x)} y1={Y(0)} y2={Y(p.y)}/>)}
      <path d={path(curve)} className="curve" />
      {data.lines?.map((line,i)=><path key={i} d={path(line.fn, x.min, x.max, 1)} className={line.dashed ? 'tangent' : 'secant'} />)}
    </g>
    {points.map((p,i)=>{
      const px = X(p.x), py = Y(p.y)
      const tagOffset = near ? (i === 0 ? -18 : 18) : 0
      const color = p.secondary ? 'var(--other)' : 'var(--accent)'
      return <g key={i} className={p.move ? 'handle' : 'hole'}
        onPointerDown={p.move ? e=>{
          if (e.button !== 0 || !e.isPrimary) return
          dragging.current = i
          svg.current?.setPointerCapture(e.pointerId)
        } : undefined}>
        {p.tag && <text className="point-name" textAnchor="middle" x={Math.max(l, Math.min(r, px+tagOffset))} y={py < t+22 ? py+26 : py-15} style={{fill:color}}>{p.tag}</text>}
        {p.move && <circle r="18" cx={px} cy={py} fill="transparent"/>}
        {p.move && <circle className="halo" r="10.5" cx={px} cy={py} fill={color}/>}
        <circle cx={px} cy={py} r={p.hollow?5:6} stroke={p.hollow?color:'white'} strokeWidth="2.5" fill={p.hollow?'white':color}/>
      </g>
    })}
  </svg>
}

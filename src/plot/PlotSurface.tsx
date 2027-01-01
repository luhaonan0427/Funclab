import { useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import type { Curve } from '../experiments/model.ts'
import { plotPath, type Bounds } from '../math/plot.ts'
import { grid, numeric, validView, zoom } from './viewport.ts'
import { Icon } from '../components/Icons.tsx'
import { examplePoints, limitExample } from './limitLab.ts'

type Props = {
  fn: Curve
  formula: string
  view: Bounds
  change: (b: Bounds) => void
  reset: () => void
  reference?: Curve
  probe: number
  locked?: boolean
  setProbe: (x: number) => void
}

export function PlotSurface({fn, formula, view, change, reset, reference, probe, locked, setProbe}: Props) {
  const paper = useRef<SVGSVGElement>(null)
  const drag = useRef<{ x: number; y: number; view: Bounds } | null>(null)
  const [size, setSize] = useState({ w: 720, h: 400 })
  useLayoutEffect(()=>{
    const observer = new ResizeObserver(([entry])=>{
      const { width: w, height: h } = entry.contentRect
      if (w && h) setSize({w,h})
    })
    observer.observe(paper.current!)
    return ()=>observer.disconnect()
  },[])
  const { w, h } = size
  const { xMin, xMax, yMin, yMax } = view
  const dx = xMax - xMin, dy = yMax - yMin
  const X = (x: number) => (x - xMin) / dx * w
  const Y = (y: number) => (yMax - y) / dy * h
  const sx = Math.max(...[xMin,xMax].map(v=>numeric(v,Math.max(4, Math.ceil(Math.log10(Math.abs(v)/dx))+3)).length))
  const xs = grid(xMin, xMax, Math.floor(w / Math.max(54, sx * 9)))
  const ys = grid(yMin, yMax, Math.floor(h / 48))
  const path = useMemo(()=>plotPath(fn,view,w,h),[fn,view,w,h])
  const markers = examplePoints(limitExample(formula),fn).filter(({x,y})=>xMin<=x && xMax>=x && yMin<=y && yMax>=y)
  const baseline = useMemo(()=>reference && plotPath(reference,view,w,h),[reference,view,w,h])
  const px = X(probe), value = fn(probe)
  const py = value === null ? null : Y(value)
  const xAxis = Math.min(h-24, Math.max(8,Y(0)))
  const yAxis = Math.min(w-12, Math.max(8,X(0)))
  const inside = px>=0 && px<=w

  useEffect(()=>{
    const el = paper.current!
    const wheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) return
      e.preventDefault()
      const rect = el.getBoundingClientRect()
      change(zoom(view, Math.exp(Math.sign(e.deltaY)*.18),
        (e.clientX - rect.left)/rect.width, (e.clientY - rect.top)/rect.height))
    }
    el.addEventListener('wheel',wheel,{passive:false})
    return ()=>el.removeEventListener('wheel',wheel)
  },[view,change])

  function read(e: PointerEvent<SVGSVGElement>) {
    const x = e.clientX - e.currentTarget.getBoundingClientRect().left
    const v = xMin + x/w*dx
    const nearest = Math.round(v / xs.step)*xs.step
    setProbe(Number((Math.abs(X(nearest)-x)<4 ? nearest : v).toPrecision(12)))
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    if (!e.isPrimary) return
    const start = drag.current
    if (!start) {
      if (!locked && e.pointerType === 'mouse') read(e)
      return
    }
    const tx = (start.x-e.clientX)/w*dx, ty = (e.clientY-start.y)/h*dy
    const v = start.view
    const next = { xMin:v.xMin+tx, xMax:v.xMax+tx, yMin:v.yMin+ty, yMax:v.yMax+ty }
    if (validView(next)) change(next)
  }
  const stop = ()=>{drag.current = null}

  return <div className="paper">
    <svg ref={paper} tabIndex={0} aria-label={'函数图像 '+formula+'，左右方向键读数，加减键缩放'} role="img"
      onPointerDown={e=>{
        if (e.button!==0 || !e.isPrimary) return
        read(e)
        drag.current = {x:e.clientX, y:e.clientY, view}
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerMove={move} onPointerCancel={stop} onPointerUp={stop} onLostPointerCapture={stop}
      onKeyDown={e=>{
        if (e.key==='ArrowRight' || e.key==='ArrowLeft') {
          e.preventDefault()
          const v = (inside ? probe : (xMin+xMax)/2) + (e.key==='ArrowRight'?1:-1)*xs.step/(e.shiftKey?100:10)
          setProbe(Math.abs(v)<xs.step*1e-10 ? 0 : Number(Math.min(xMax, Math.max(xMin,v)).toPrecision(12)))
        }
        if (e.key==='+' || e.key==='=') change(zoom(view, .7))
        if (e.key==='-') change(zoom(view, 1/.7))
        if (e.key==='Home') {e.preventDefault();reset()}
      }}>
      <g className="paper-minor">
        {grid(xMin,xMax,dx/(xs.step/4)).ticks.map(v=><line key={v} x1={X(v)} x2={X(v)} y2={h}/>)}
        {grid(yMin,yMax,dy/(ys.step/4)).ticks.map(v=><line key={'h'+v} y1={Y(v)} y2={Y(v)} x2={w}/>)}
      </g>
      <g className="paper-major">
        {xs.ticks.map(v=><line key={v} x1={X(v)} x2={X(v)} y2={h}/>)}
        {ys.ticks.map(v=><line key={'h'+v} y1={Y(v)} y2={Y(v)} x2={w}/>)}
      </g>
      <g className="paper-axis">
        {xMin<=0 && xMax>=0 && <line x1={X(0)} x2={X(0)} y2={h}/>}
        {yMin<=0 && yMax>=0 && <line y1={Y(0)} y2={Y(0)} x2={w}/>}
      </g>
      {xs.ticks.map(v=>{
        const label = numeric(v,14)
        const x = X(v) - (v===0 ? 11:0)
        if (x<4*label.length+4 || x>w-4*label.length-4) return null
        return <text key={v} x={x} y={xAxis+17} textAnchor="middle">{label.replace('-', '−')}</text>
      })}
      {ys.ticks.map(v=>{
        const label = numeric(v,14)
        const y = Y(v)
        if (v===0 || y<12 || y>h-12 || Math.abs(y-xAxis-15)<15) return null
        const left = yAxis>8*label.length+14
        return <text key={v} x={yAxis+(left?-9:9)} y={y+4} textAnchor={left?'end':'start'}>{label.replace('-', '−')}</text>
      })}
      {baseline && <path d={baseline} className="fixed-path"/>}
      <path d={path} className="primary-path"/>
      {markers.map(({x,y,hollow})=>
        <circle key={x+':'+y} className={hollow?'open-point':'closed-point'} cx={X(x)} cy={Y(y)} r="5"
          stroke={hollow?'var(--accent)':'white'} strokeWidth="2.5" fill={hollow?'white':'var(--accent)'}/>)}
      {inside && <g className="locator">
        <line x1={px} x2={px} y2={h}/>
        {py!==null && py>=0 && py<=h && <>
          <circle cx={px} cy={py} r="11" opacity=".16"/>
          <circle cx={px} cy={py} r="5.5" stroke="white" strokeWidth="2.3"/>
        </>}
      </g>}
    </svg>
    <div className="map-tools">
      <button title="放大" aria-label="放大" onClick={()=>change(zoom(view,.7))}><Icon name="plus"/></button>
      <button title="缩小" aria-label="缩小" onClick={()=>change(zoom(view,1/.7))}><Icon name="minus"/></button>
      <button title="重置视图" aria-label="重置视图" onClick={reset}><Icon name="fit"/></button>
    </div>
    {!path && !markers.some(p=>!p.hollow) && <div className="empty-plot" role="status">此范围内没有可见曲线，请调整坐标范围或检查定义域。</div>}
  </div>
}

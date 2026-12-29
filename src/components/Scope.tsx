import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { cycle, position } from '../math/lissajous.ts'
import type { Params } from '../experiments/model.ts'
import { Icon } from './Icons.tsx'
import './scope.css'

type Props = { halt:boolean; params: Params; change: (patch: Params) => void; reference?: Params }

// 三幅图共用时间采样。横纵坐标都用 [-100, 100]，两张信号图的横轴是一个周期。
function traces(params: Params) {
  const { seconds, xCycles, yCycles } = cycle(params)
  const n = Math.max(360, 128 * Math.max(xCycles, yCycles))
  let xy = '', horizontal = '', vertical = ''
  for (let i = 0; i <= n; i++) {
    const p = position(params, seconds * (i / n))
    const x = 100 * p.x, y = -100 * p.y
    const time = (100 * i / n).toFixed(3)
    xy += x.toFixed(3) + ',' + y.toFixed(3) + ' '
    horizontal += time + ',' + (-x).toFixed(3) + ' '
    vertical += time + ',' + y.toFixed(3) + ' '
  }
  return { xy, x: horizontal, y: vertical, seconds }
}

const clamp = (v: number) => Math.max(0, Math.min(1, v))
const reading = (v: number) => Math.abs(v) < 0.005 ? '0.00' : v.toFixed(2).replace('-', '−')
const ticks = [-100, -50, 0, 50, 100]

export function Scope({ halt, params, change, reference }: Props) {
  const { fx, fy, phase } = params
  const paths = useMemo(() => traces({ fx, fy, phase }), [fx, fy, phase])
  const overlay = useMemo(() => reference && traces(reference).xy, [reference])
  const [playing, setPlaying] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [progress, setProgress] = useState(0)
  const drag = useRef({ clientX: 0, phase: 0 })
  const time = progress * paths.seconds
  const point = position(params, time)
  const px = 100 * point.x, py = -100 * point.y

  // 时间按 1/8 倍速播放，方便看清高频信号。时间读数仍是实际物理时间。
  useEffect(() => {
    if (halt) { setPlaying(false); return }
    if (!playing) return
    let frame: number, last = performance.now()
    function animate(now: number) {
      const elapsed = Math.min(100, Math.max(0, now - last))
      last = now
      setProgress(value => (value + elapsed / (8000 * paths.seconds)) % 1)
      frame = requestAnimationFrame(animate)
    }
    const stop = () => setPlaying(false)
    const preference = matchMedia('(prefers-reduced-motion: reduce)')
    preference.addEventListener('change', stop)
    frame = requestAnimationFrame(animate)
    return () => {
      cancelAnimationFrame(frame)
      preference.removeEventListener('change', stop)
    }
  }, [playing, paths.seconds, halt])

  function seek(event: PointerEvent<SVGSVGElement>) {
    const box = event.currentTarget.getBoundingClientRect()
    setPlaying(false)
    setProgress(clamp((event.clientX - box.left) / box.width))
  }

  return <div className="scope">
    <div className="scope-plots">
      <svg className="scope-xy" viewBox="-119 -117 238 234" role="img"
        aria-label={'合成轨迹，水平 ' + fx + ' Hz，竖直 ' + fy + ' Hz，水平初相 ' + phase + '°'}
        onPointerDown={e => {
          if (e.button !== 0 || !e.isPrimary) return
          e.currentTarget.setPointerCapture(e.pointerId)
          drag.current = { clientX: e.clientX, phase }
          change({ phase })
        }}
        onPointerMove={e => {
          if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
          const { width, height } = e.currentTarget.getBoundingClientRect()
          const delta = (e.clientX - drag.current.clientX) / Math.min(width, height)
          change({ phase: Math.round(360 * clamp(drag.current.phase / 360 + delta)) })
        }}>
        <title>左右拖动改变水平初相</title>
        {ticks.map(t => <path key={t} d={'M' + t + ' -100v200M-100 ' + t + 'h200'}
          stroke={t ? '#dce3eb' : '#a8b3c2'} vectorEffect="non-scaling-stroke" />)}
        <g fill="#5a6981" fontSize="10" textAnchor="middle">
          <text x="-100" y="112">−1</text><text x="0" y="112">0</text><text x="100" y="112">1</text>
          <text x="-110" y="-97">1</text><text x="-110" y="103">−1</text>
          <text x="110" y="3" fill="var(--scope-x)">x</text>
          <text x="0" y="-106" fill="var(--scope-y)">y</text>
        </g>
        {overlay && <polyline points={overlay} fill="none" stroke="#69758a" strokeWidth="1.7"
          strokeDasharray="5 5" vectorEffect="non-scaling-stroke" pointerEvents="none"/>}
        <polyline points={paths.xy} fill="none" stroke="var(--scope-ink)" strokeWidth="1.85" strokeLinejoin="round"/>
        <g strokeDasharray="3 3" fill="none">
          <line x1={px} y1={py} x2={px} y2="0" stroke="var(--scope-x)" />
          <line x1={px} y1={py} x2="0" y2={py} stroke="var(--scope-y)" />
        </g>
        <circle cx={px} cy="0" r="2.8" fill="var(--scope-x)" />
        <circle cx="0" cy={py} r="2.8" fill="var(--scope-y)" />
        <circle cx={px} cy={py} r="8" fill="var(--scope-ink)" opacity=".18" />
        <circle className="scope-marker" cx={px} cy={py} r="4.4" fill="var(--scope-ink)" stroke="white" strokeWidth="1.6"/>
      </svg>
      <div className="scope-signals">
        {(['x','y'] as const).map(axis =>
          <div key={axis} className={'scope-signal signal-' + axis}>
            <div className="scope-read"><b>{axis}(t)</b><span>{reading(point[axis])}</span></div>
            <div className="scope-wave">
              <svg viewBox="0 -125 100 250" preserveAspectRatio="none" aria-hidden="true"
                onPointerDown={e => {
                  if (e.button !== 0 || !e.isPrimary) return
                  e.currentTarget.setPointerCapture(e.pointerId)
                  seek(e)
                }}
                onPointerMove={e => { if (e.currentTarget.hasPointerCapture(e.pointerId)) seek(e) }}>
                <title>拖动时间线取样</title>
                <path d="M0 -100h100M0 100h100M25 -100v200M50 -100v200M75 -100v200"
                  stroke="#dce3eb" vectorEffect="non-scaling-stroke"/>
                <path d="M0 0h100" stroke="#a8b3c2" vectorEffect="non-scaling-stroke"/>
                <polyline points={paths[axis]} fill="none" stroke="currentColor" strokeWidth="2.2"
                  strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
                <line x1={progress * 100} y1="-125" x2={progress * 100} y2="125"
                  stroke="#6d7789" strokeDasharray="4 3" vectorEffect="non-scaling-stroke"/>
              </svg>
              <i style={{ left: progress * 100 + '%', top: 50 - 40 * point[axis] + '%' }} />
            </div>
            <div className="scope-time"><span>0</span><span>T</span></div>
          </div>
        )}
      </div>
    </div>
    <div className="scope-player">
      <button type="button" title="时间按 1/8 倍速播放"
        aria-label={playing ? '暂停轨迹' : '播放轨迹'} disabled={halt} onClick={() => setPlaying(!playing)}>
        <Icon name={playing ? 'pause' : 'play'} size={15}/>{playing ? '暂停' : '播放'}
      </button>
      <input type="range" min="0" max="1000" step="1" value={Math.round(progress * 1000)}
        aria-label="周期内时间" aria-valuetext={time.toFixed(4) + ' 秒'}
        style={{ backgroundSize: progress * 100 + '% 100%' }}
        onPointerDown={() => setPlaying(false)}
        onChange={e => { setPlaying(false); setProgress(e.target.valueAsNumber / 1000) }}/>
      <span>⅛×　t = {time.toFixed(3)} s</span>
    </div>
  </div>
}

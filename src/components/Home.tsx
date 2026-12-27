import { memo, useEffect, useRef, useState } from 'react'
import { labs } from '../experiments/index.ts'
import type { Params } from '../experiments/model.ts'
import { position } from '../math/lissajous.ts'
import { Icon } from './Icons.tsx'
import { Illustration } from './Illustration.tsx'
import './home.css'

const catalog: Record<string, [string, string]> = {
  normal: ['概率统计', '钟形曲线下的概率'],
  limit: ['微积分', '从两侧逼近一个点'],
  derivative: ['微积分', '从割线到切线'],
  integral: ['微积分', '用矩形估算面积'],
  lissajous: ['振动与波', '两个方向的简谐振动'],
}
const filters = ['全部', ...new Set(labs.map(lab=>catalog[lab.id][0]))]
const ratios = [[3, 2], [5, 4], [1, 2]]
const screen = (p: Params, t: number) => {
  const {x, y} = position(p,t)
  return [315 + 248 * x, 160 - 129 * y]
}

// The fine threads compare nearby initial phases. Only the bright path carries the moving point.
const Threads = memo(function Threads({ params }: { params: Params }) {
  return <>
    <defs>
      <linearGradient id="spectrum" x1="0" x2="1" y1=".1" y2=".8">
        <stop stopColor="#67f2e6"/><stop offset=".3" stopColor="#42c7ff"/>
        <stop offset=".6" stopColor="#8995ff"/><stop offset=".82" stopColor="#d9a4ff"/>
        <stop offset="1" stopColor="#ffbfa7"/>
      </linearGradient>
    </defs>
    <g stroke="url(#spectrum)" fill="none">
      {Array.from({length: 24},(_,i)=>{
        const p = {...params,phase:params.phase-(23-i)*1.6}
        const coords = Array.from({length:641},(_,j)=>screen(p,j/640).map(n=>n.toFixed(1)).join(','))
        return <polyline key={i} points={coords.join(' ')} opacity={i===23?1:.16+i*.018} strokeWidth={i===23?2.6:.83}/>
      })}
    </g>
  </>
})

function Feature({ enter }: { enter:(params:Params)=>void }) {
  const [params, set] = useState<Params>({ fx:3, fy:2, phase:12 })
  const [paused, pause] = useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)
  const marker = useRef<SVGGElement>(null)
  const time = useRef(.049)
  useEffect(()=>{
    let frame: number
    let start = performance.now()
    function draw(now:number) {
      if (!paused) time.current = (time.current + Math.min(64,now-start)/18500) % 1
      start = now
      marker.current?.setAttribute('transform','translate('+screen(params,time.current).join(' ')+')')
      if (!paused) frame = requestAnimationFrame(draw)
    }
    draw(start)
    return ()=>cancelAnimationFrame(frame)
  },[params, paused])
  return <section className="feature" aria-labelledby="featured">
    <div className="intro">
      <div className="kicker"><Icon name="wave" size={21}/>精选实验<span>振动与波</span></div>
      <h1 id="featured">利萨如图形</h1>
      <p>两个垂直方向的振动，<br/>能画出怎样的轨迹？</p>
      <button className="launch" onClick={()=>enter(params)}>进入实验 <Icon name="arrow" size={19}/></button>
    </div>
    <div className="osc">
      <svg viewBox="0 0 630 320" role="img" aria-label={'水平与竖直频率比 '+params.fx+' 比 '+params.fy+' 的利萨如轨迹，细线表示相邻初相，预览横向拉伸'}>
        <path d="M10 160H620 M315 8V312" stroke="#c6ddff" strokeWidth=".8" opacity=".4" strokeDasharray="4 5"/>
        <Threads params={params}/>
        <g ref={marker}>
          <circle r="13" fill="white" fillOpacity=".16"/><circle r="5.5" fill="white"/>
        </g>
      </svg>
      <div className="osc-controls">
        <button aria-label={paused?'播放轨迹':'暂停轨迹'} onClick={()=>pause(!paused)}><Icon name={paused?'play':'pause'} size={15}/></button>
        <span>频率比</span>
        {ratios.map(([fx,fy])=><button key={fx} aria-pressed={fx===params.fx}
          onClick={()=>set({fx,fy,phase:12})}>{fx} : {fy}</button>)}
      </div>
    </div>
  </section>
}

type Props = { go:(id:string,params?:Params)=>void }
export function Home({go}:Props) {
  const [filter, setFilter] = useState('全部')
  const [list, setList] = useState(false)
  return <div className="home">
    <Feature enter={p=>go('lissajous',p)}/>
    <div className="directory">
      <h2>探索实验</h2>
      <nav aria-label="实验分类">
        {filters.map(name=><button key={name} onClick={()=>setFilter(name)} aria-pressed={name===filter}>{name}</button>)}
      </nav>
      <div className="view">
        <button aria-label="网格视图" aria-pressed={!list} onClick={()=>setList(false)}><Icon name="grid" size={17}/></button>
        <button aria-label="列表视图" aria-pressed={list} onClick={()=>setList(true)}><Icon name="list" size={18}/></button>
      </div>
    </div>
    <div className={list?'catalog as-list':'catalog'}>
      {labs.filter(lab=>filter==='全部'||filter===catalog[lab.id][0]).map(lab=>
        <button key={lab.id} data-lab={lab.id} className="topic" onClick={()=>go(lab.id)}>
          <span className="art"><Illustration id={lab.id}/></span>
          <span className="metadata"><b>{lab.name}</b><small>{catalog[lab.id][1]}</small></span>
          <Icon name="diagonal" size={17}/>
        </button>
      )}
    </div>
  </div>
}

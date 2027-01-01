import { useEffect, useEffectEvent, useState } from 'react'
import { labs } from '../experiments/index.ts'
import { dragValue, snap, validation, type Experiment, type Params } from '../experiments/model.ts'
import { lessons } from '../lessons.ts'
import { Icon } from './Icons.tsx'
import { Control } from './Controls.tsx'
import { Chart } from './Chart.tsx'
import { Scope } from './Scope.tsx'
import { Formula } from './Formula.tsx'
import { Quiz } from './Quiz.tsx'
import { FunctionDialog } from '../plot/FunctionInput.tsx'
import { baseFormula, calculus } from '../plot/calculusLab.ts'
import { initialFormula } from '../plot/catalog.ts'
import { LimitReadings, LimitReadout } from '../plot/LimitReadings.tsx'
import { focusLimit } from '../plot/limitLab.ts'

type Props = {
  lab: Experiment
  params: Params
  go: (id:string)=>void
  update: (p:Params)=>void
  pin?: Params
  setPin: (p?:Params)=>void
  blocked: boolean
  save: ()=>void
  share: ()=>void
  radius: number
  setRadius: (value:number)=>void
  formula?:string
  applyFormula: (source?:string)=>void
  plot: ()=>void
}

export function Workbench({ lab, params, go, update, pin, setPin, blocked, save, share, radius, setRadius, formula, applyFormula, plot }:Props) {
  const { id } = lab
  const custom = !!formula
  const shownFormula = calculus(id) ? formula ?? initialFormula(id,params) : undefined
  const prompt = id==='limit' ? '改变趋近点，观察左右两侧的函数值。' :
    id==='integral' ? '改变积分区间，观察正负面积如何相抵。' : '移动切点，比较割线与切线的斜率。'
  const [picker,setPicker]=useState(false)
  const graph = focusLimit(lab.graph(params),radius)
  const reference = pin && lab.graph(pin)
  const lesson = lessons[id]
  const [step, setStep] = useState(-1)
  const task = lesson.steps[step]
  const ready = task && Object.entries(task.target).every(([k,v])=>params[k]===v)
  const scope = id==='lissajous'
  const [error, setError] = useState('')
  const [start, setStart] = useState<Params|null>(null)
  const playing = !!start

  // Sample from the same starting state at any refresh rate.
  const sample = useEffectEvent((initial:Params,t:number)=>{
    const values = lab.demo(initial,t)
    const next = {...initial}
    for (const field of lab.fields) {
      if (field.key in values) next[field.key] = snap(values[field.key],field.step)
    }
    if (!validation(lab,next)) update(next)
  })
  useEffect(()=>{
    if (!start) return
    if (blocked) { setStart(null); return }
    const started = performance.now()
    let frame:number
    function play(time:number) {
      const t = Math.max(0,Math.min(1,(time-started)/5200))
      sample(start!,t)
      if (t<1) frame = requestAnimationFrame(play)
      else setStart(null)
    }
    frame = requestAnimationFrame(play)
    return ()=>cancelAnimationFrame(frame)
  },[start,blocked])

  function edit(patch: Params, dragging = false) {
    setStart(null)
    const next = { ...params }
    for (const field of lab.fields) {
      if (field.key in patch) {
        const input = patch[field.key]
        next[field.key] = dragging ? dragValue(field, input, params) : input
      }
    }
    const message = validation(lab, next)
    setError(message)
    if (!message) {
      if (radius && next.h>=radius) setRadius(0)
      update(next)
    }
  }

  const drag = (patch:Params)=>edit(patch,true)
  return <>
      <div className="lab-heading between">
        <div className="selector" title="切换实验">
          <h1>{lab.name}</h1><Icon name="down" size={20}/>
          <select value={id} aria-label="切换实验" onChange={e=>go(e.target.value)}>
            {labs.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </div>
        <p>{custom ? prompt : lesson.question}</p>
        {custom?<button className="tutorial" onClick={()=>applyFormula()}>{id==='limit'?'返回课堂示例':'返回 x² 示例'}</button>
          :<button className="tutorial" aria-expanded={!!task} onClick={()=>{setStart(null);setStep(task?-1:0)}}><Icon name="book" size={16}/>实验引导</button>}
        <button className="save" onClick={()=>{setStart(null);save()}}><Icon name="save" size={17}/>保存实验</button>
        <button className="share" aria-label="分享实验" title="分享实验或打印实验单" onClick={()=>{setStart(null);share()}}><Icon name="share" size={17}/><span>分享实验</span></button>
      </div>
      {task && <section className="guide-step" aria-label="实验引导">
        <p aria-live="polite"><b>{step+1} / {lesson.steps.length}</b>{task.task}</p>
        <div>
          {ready?<span>参数已匹配</span>:<button onClick={()=>edit(task.target)}>载入这一步</button>}
          {step>0 && <button onClick={()=>setStep(step-1)}>上一步</button>}
          {step+1<lesson.steps.length?<button onClick={()=>setStep(step+1)}>下一步</button>
            :<button onClick={()=>setStep(-1)}>结束引导</button>}
        </div>
      </section>}
      <div className="workspace">
        <section className={'visual panel'+(custom?' custom-graph':'')} aria-labelledby="graph-title">
          {shownFormula && <div className="current-function">
            <span><i>f(x)</i> = {shownFormula===baseFormula?'x²':shownFormula}</span>
            <button onClick={()=>{setStart(null);setPicker(true)}}><Icon name="switch" size={17}/>切换函数</button>
          </div>}
          <div className="between graph-heading">
            <div className="graph-name">
              <h2 id="graph-title">{lab.title}</h2>
              {graph.limit && !pin && !playing && (radius>0 || graph.limit.h<=1.5) &&
                <button className="quiet focus-limit" aria-pressed={!!radius}
                  onClick={()=>setRadius(radius?0:Math.max(.05,params.h*2.5))}>
                  <Icon name={radius?'fit':'plus'} size={15}/>{radius?'恢复全图':'局部放大'}
                </button>}
            </div>
            <div className="legend">
              {reference && <span><i className="key reference-key"/>对照</span>}
              {lab.legends.map((label,i)=><span key={label}><i className={'key key-'+i}/>{label}</span>)}
            </div>
          </div>
          <div className="plot">{scope
            ?<Scope halt={blocked || playing} params={params} change={drag} reference={pin}/>
            :<Chart data={graph} title={lab.title} change={drag} reference={reference} custom={custom}/>}
          </div>
          <div className="chart-tools between">
            {scope?<span><Icon name="drag" size={16}/>横拖改初相，点波形取时</span>:
              <button className="quiet open-plot" onClick={plot}><Icon name="function" size={17}/>{shownFormula?'带入自由绘图':'在自由绘图中打开'}</button>}
            <button className="run" onClick={()=>{ setError('');setRadius(0);setStart(playing?null:params) }}>
              <Icon name={playing?'pause':'play'} size={16}/>{playing?'停止演示':scope?'扫描初相':'动态演示'}
            </button>
          </div>
          {graph.notice && <p className="formula-error" role="status">{graph.notice}</p>}
          {graph.limit ? <LimitReadout limit={graph.limit} playing={playing}/> : <div className="readout">
            <div><span>{graph.label}</span><strong aria-live={playing?'off':'polite'}>{graph.result}</strong></div>
            <div className="equation">{graph.detail}
              {id==='limit' && <small>距 1 还差 {(1-graph.points[1].y).toFixed(6)}</small>}
            </div>
          </div>}
          {pin && reference && <div className="comparison">
            <span>对照　{reference.result}{id==='integral' && '　'+reference.detail}　{lab.fields.map(f=>f.symbol+' = '+pin[f.key]).join('，')}</span>
            <div><button onClick={()=>edit(pin)}>恢复对照</button><button onClick={()=>setPin(undefined)}>清除对照</button></div>
          </div>}
        </section>

        <section className="panel controls" aria-labelledby="controls-title">
          <div className="between controls-heading">
            <h2 id="controls-title"><Icon name="settings" size={20}/>参数调节</h2>
            <button className="quiet" onClick={()=>{setRadius(0);edit(lab.initial)}}><Icon name="reset" size={15}/>重置</button>
          </div>
          <div className="fields">
            {lab.fields.map(field=><Control key={id+field.key} field={field} value={params[field.key]}
              onSlide={value=>edit({ [field.key]: value },true)}
              onCommit={value=>edit({ [field.key]: value })}/>)}
          </div>
          {error && <p role="alert" className="error">{error}，已保留上次有效值。</p>}
          <div className="presets">
            <p>{id==='normal'?'标准正态区间 · μ = 0，σ = 1':'快捷示例'}</p>
            <div>
              {lab.presets.map(p=><button className="secondary" key={p.label} onClick={()=>edit(p.params)}
                aria-pressed={Object.entries(p.params).every(([k,v])=>v===params[k])}>{p.label}</button>)}
            </div>
          </div>
          {scope && <p className="motion-note">时间按 1/8 倍速播放。扫描初相时，只改变水平方向的起始角度。</p>}
          {(custom || lab.fields.length <= 2) && <p className="concept">{lab.concept}</p>}
          <button className="primary" onClick={()=>{setStart(null);setRadius(0);setPin(params)}}><Icon name="pin" size={17}/>{pin?'更新对照':'固定对照'}</button>
        </section>
      </div>

      {picker && shownFormula && <FunctionDialog formula={shownFormula} limit={id==='limit'} apply={applyFormula} close={()=>setPicker(false)}/>}
      {graph.limit && formula ? <LimitReadings curve={graph.curve} formula={formula} limit={graph.limit}/> :
      custom?<div className="numerics-note">
        {id==='integral'?'中点和与数值积分都属于近似计算。注意检查函数在整个闭区间上的定义域。':
          '切线斜率通过左右差商估算。尖点或剧烈振荡处的结果可能不可靠。'}
        快速振荡和很窄的间断可能被采样遗漏。
      </div>:<>
      <Quiz lab={lab}/>
      <section className="lesson">
        <div><h2>动手试一试</h2>
          <ol>{lesson.steps.map(s=><li key={s.task}>{s.task}</li>)}</ol>
          <details><summary>进一步探索</summary><p>{lesson.challenge}</p></details>
        </div>
        <div><h2>背后的原理</h2><Formula id={id}/>
          <p>{lesson.why}</p><p className="caveat">{lesson.caveat}</p>
        </div>
      </section>
      </>}
  </>
}

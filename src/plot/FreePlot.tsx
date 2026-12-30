import { useMemo, useRef, useState } from 'react'
import { Icon } from '../components/Icons.tsx'
import { Modal } from '../components/Modal.tsx'
import { compileExpression } from '../math/expression.ts'
import type { Bounds } from '../math/plot.ts'
import { drawing, type Drawing } from './drawing.ts'
import { Examples, ExpressionInput, Syntax } from './FunctionInput.tsx'
import { PlotSurface } from './PlotSurface.tsx'
import { fittedView, numeric, validAxis, validView } from './viewport.ts'

type Props = {
  sketch: Drawing
  update: (sketch: Drawing)=>void
  save: ()=>void
  send: (target:'limit'|'derivative'|'integral')=>void
}

function RangeDialog({view, change, close}: {view:Bounds; change:(b:Bounds, fit:boolean)=>void; close:()=>void}) {
  const [fit,setFit] = useState(true)
  const [error,setError] = useState('')
  return <Modal title="坐标范围" close={close}>
    <form className="range-editor" onSubmit={e=>{
      e.preventDefault()
      const fields = new FormData(e.currentTarget)
      const next = {...view}
      for (const key of Object.keys(view) as (keyof Bounds)[]) {
        if (fields.has(key)) next[key] = Number(fields.get(key))
      }
      if (!validAxis(next.xMin,next.xMax) || (!fit && !validView(next))) {
        setError('上限须大于下限，请检查范围是否过大或过小。')
        return
      }
      change(next,fit)
    }}>
      {(['xMin','xMax','yMin','yMax'] as const).map(key=><label key={key}>
        {key[0]} {key.endsWith('Min')?'下限':'上限'}
        <input type="number" name={key} defaultValue={view[key]} required step="any" disabled={fit && key.startsWith('y')}/>
      </label>)}
      <label><input type="checkbox" checked={fit} onChange={e=>setFit(e.target.checked)}/> 自动调整纵轴</label>
      {error && <p className="formula-error" role="alert">{error}</p>}
      <button className="primary">应用范围</button>
    </form>
  </Modal>
}

function read(value:number|null) {
  return value===null ? '无定义' : numeric(value,9)
}

export function FreePlot({sketch,update,save,send}: Props) {
  const {formula,view} = sketch
  const panel = useRef<HTMLElement>(null)
  const [pinned, setPinned] = useState('')
  const [range, setRange] = useState(false)
  const [pending, setPending] = useState(false)
  const [revision, setRevision] = useState(0)
  const [probe, setProbe] = useState(()=> (view.xMin+view.xMax)/2)
  const fn = useMemo(()=>compileExpression(formula),[formula])
  const reference = useMemo(()=>pinned ? compileExpression(pinned) : undefined,[pinned])
  const change = (view:Bounds)=>update({formula,view})
  function apply(next:string) {
    const plot = pinned ? {formula:next,view} : drawing(next)
    update(plot)
    setPending(false)
    setProbe((plot.view.xMin+plot.view.xMax)/2)
    setRevision(v=>v+1)
    if (panel.current && panel.current.getBoundingClientRect().top < 0) {
      panel.current.scrollIntoView({block:'start'})
    }
  }
  return <div className="free-plot">
    <div className="lab-heading between">
      <h1>自由绘图</h1>
      <p>输入公式或选择常用函数，拖动画布移动视图。</p>
      <button className="tutorial" disabled={pending && !pinned} aria-pressed={!!pinned} onClick={()=>setPinned(pinned?'':formula)}>
        <Icon name="pin" size={16}/>{pinned?'清除对照':'固定对照'}
      </button>
      <button className="save" disabled={pending} onClick={save}><Icon name="save" size={17}/>保存实验</button>
    </div>
    <div className="workspace">
      <section ref={panel} className="panel drawing-panel" aria-label="绘图画布">
        <ExpressionInput key={revision} formula={formula} apply={apply} pending={setPending}/>
        {pinned && <div className="pinned-formula"><i className="key reference-key"/>
          <span>对照　{pinned}　{pinned===formula?'换一个函数即可比较':'f(x) = '+read(reference!(probe))}</span>
          <button onClick={()=>apply(pinned)}>恢复对照</button>
        </div>}
        <PlotSurface {...{fn,formula,view,change,probe,setProbe,reference}}
          reset={()=>{const initial=drawing(formula); update(initial); setProbe((initial.view.xMin+initial.view.xMax)/2)}}/>
        <div className="plot-reader">
          <label>x = <input type="number" aria-label="读数横坐标" step="any" key={probe} defaultValue={numeric(probe,12)}
            onKeyDown={e=>{if (e.key==='Enter') e.currentTarget.blur()}}
            onBlur={e=>{
              const x=e.currentTarget.valueAsNumber
              if (Number.isFinite(x)) setProbe(x)
              else e.currentTarget.value=String(probe)
            }}/></label>
          <span>f(x) = <output>{read(fn(probe))}</output></span>
          <button className="quiet" onClick={()=>setRange(true)}><Icon name="settings" size={16}/>坐标范围</button>
        </div>
        <div className="plot-send">
          <span>用当前函数做实验</span>
          <button className="secondary" disabled={pending} onClick={()=>send('limit')}>研究极限<Icon name="arrow" size={16}/></button>
          <button className="secondary" disabled={pending} onClick={()=>send('derivative')}>研究导数<Icon name="arrow" size={16}/></button>
          <button className="secondary" disabled={pending} onClick={()=>send('integral')}>研究定积分<Icon name="arrow" size={16}/></button>
        </div>
      </section>
      <aside className="panel example-panel">
        <h2><Icon name="switch" size={19}/>常用函数</h2>
        <Examples formula={formula} apply={apply}/>
        <Syntax/>
      </aside>
    </div>
    {range && <RangeDialog view={view} close={()=>setRange(false)} change={(next,fit)=>{
      change(fit ? fittedView(fn,next.xMin,next.xMax) : next)
      setProbe((next.xMin+next.xMax)/2)
      setRange(false)
    }}/>}
  </div>
}

import { useMemo, useRef, useState } from 'react'
import qrcode from 'qrcode-generator'
import { findLab } from '../experiments/index.ts'
import type { Params } from '../experiments/model.ts'
import { compileExpression } from '../math/expression.ts'
import { calculusLab } from '../plot/calculusLab.ts'
import { isPlotView } from '../plot/drawing.ts'
import { focusLimit, formatSample } from '../plot/limitLab.ts'
import { PlotSurface } from '../plot/PlotSurface.tsx'
import { numeric } from '../plot/viewport.ts'
import type { ExperimentState } from '../records.ts'
import { shareUrl } from '../share.ts'
import { Chart } from './Chart.tsx'
import { Icon } from './Icons.tsx'
import { Modal } from './Modal.tsx'
import { Scope } from './Scope.tsx'

const questions: Record<string,string> = {
  normal:'固定均值和区间，只改变标准差。阴影面积怎样变化？结合两次读数说明原因。',
  limit:'把 h 连续缩小两次。左右读数分别怎样变化？它们和趋近点处的函数值有何关系？',
  derivative:'保持切点不变，减小步长。割线斜率如何变化？哪些现象会让你怀疑这里不可导？',
  integral:'保持区间不变，改变矩形数量。中点和怎样变化？图中哪些面积应带负号？',
  lissajous:'固定两个频率，改变水平初相。画出前后两条轨迹并标出一个周期内的起点。',
  plot:'在图中选两个横坐标，比较对应的函数值。固定这条曲线，再改动一个系数，观察图像怎样变化。',
}

function describe(s:ExperimentState) {
  const {formula,params,pinned,reference,radius}=s
  const base=findLab(s.lab)
  if (base) {
    const lab=calculusLab(base,formula)
    const graph=focusLimit(lab.graph(params),radius??0)
    const ref=reference && lab.graph(reference)
    const settings=(p:Params)=>lab.fields.map(f=>f.symbol+' = '+p[f.key]).join('　')
    const summary=formula?'f(x) = '+formula:(s.lab==='limit'?'f(x) = sin(x)/x':(['derivative','integral'].includes(s.lab)?'f(x) = x²':''))
    const result=graph.label+'　'+graph.result
    return {
      heading:lab.name, summary, result, detail:graph.detail, notice:graph.notice,
      settings:settings(params)+(radius?'　局部放大 ±'+numeric(radius):''),
      comparison:reference && ref ? settings(reference)+'　·　'+ref.result:'',
      figure:s.lab==='lissajous'
        ? <Scope halt params={params} reference={reference} change={()=>{}}/>
        : <Chart data={graph} title={lab.title} custom={!!formula} reference={ref} change={()=>{}}/>,
    }
  }
  if (!formula || !isPlotView(params)) throw new Error('无法读取绘图范围')
  const fn=compileExpression(formula)
  const other=pinned?compileExpression(pinned):undefined
  const x=s.probe??(params.xMin+params.xMax)/2
  const interval=(a:number,b:number)=>'['+numeric(a)+', '+numeric(b)+']'
  return {
    heading:'自由绘图',summary:'f(x) = '+formula,
    settings:'x ∈ '+interval(params.xMin,params.xMax)+'　y ∈ '+interval(params.yMin,params.yMax),
    result:'f('+numeric(x,12)+') = '+formatSample(fn(x),9),
    comparison:other?pinned+'　·　对照读数 '+formatSample(other(x),9):'',
    figure:<PlotSurface fn={fn} formula={formula} view={params} probe={x} reference={other}
      setProbe={()=>{}} change={()=>{}} reset={()=>{}}/>,
  }
}

function qrImage(url:string) {
  // Very dense codes become difficult to scan from the back of a classroom.
  if (url.length>480) return ''
  try {
    const qr=qrcode(0,'M')
    qr.addData(url,'Byte')
    qr.make()
    const modules=qr.getModuleCount()+8
    return {src:qr.createDataURL(8,32),width:Math.floor(216/modules)*modules,large:Math.floor(480/modules)*modules}
  } catch {
    return ''
  }
}

type Props = {state:ExperimentState; close:()=>void}

export function ShareDialog({state,close}:Props) {
  const url=shareUrl(state)
  const qr=useMemo(()=>qrImage(url),[url])
  const info=useMemo(()=>describe(state),[state])
  const field=useRef<HTMLInputElement>(null)
  const [message,setMessage]=useState('')
  const [large,setLarge]=useState(false)
  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setMessage('链接已复制，可以发给同学。')
    } catch {
      field.current?.focus()
      field.current?.select()
      setMessage('已选中链接，请按 Ctrl+C、⌘C 或长按复制。')
    }
  }
  return <>
    <Modal title="分享实验" close={close}>
      <div className={'share-preview'+(qr?'':' no-code')+(large?' expanded':'')}>
        {qr && <button type="button" className="qr" aria-label={large?'缩小二维码':'放大二维码'} aria-pressed={large} onClick={()=>setLarge(!large)}>
          <img src={qr.src} width={large?qr.large:qr.width} height={large?qr.large:qr.width} alt="当前实验二维码"/>
          <span>联网扫码 · 点击{large?'缩小':'放大'}</span>
        </button>}
        <div className="share-content">
          <h3>{info.heading}</h3>
          {info.summary && <p className="share-formula">{info.summary}</p>}
          <p>{info.settings}</p>
          <p className="share-result">{info.result}</p>
          {info.comparison && <p className="share-ref">对照　{info.comparison}</p>}
          {!qr && <p>当前公式较长或无法生成二维码，请复制完整链接。</p>}
        </div>
      </div>
      <div className="share-link">
        <input ref={field} aria-label="当前实验链接" readOnly value={url} onFocus={e=>e.target.select()}/>
        <button className="primary" onClick={copy}><Icon name="copy" size={16}/>复制链接</button>
      </div>
      <p className="share-note" role="status">{message||'链接仅含当前实验设置，任何收到链接的人都能查看。'}</p>
      <div className="print-action">
        <button className="secondary" onClick={()=>window.print()}><Icon name="print" size={17}/>打印实验单</button>
        <span>含图像、读数和思考题，可另存为 PDF。</span>
      </div>
      <p className="share-offline">断网时，可在离线版「实验记录」中粘贴链接载入。</p>
    </Modal>
    <article className={'worksheet'+(info.summary.length+info.comparison.length>150?' compact-sheet':'')} aria-hidden="true" inert>
      <header><div><strong>FuncLab　数视工坊</strong>　/　课堂实验单</div><span>姓名　　　　　　　　　日期　　　　　　　</span></header>
      <section className="sheet-title">
        <div>
          <h1>{info.heading}</h1>
          {info.summary && <p className="share-formula">{info.summary}</p>}
          <p>{info.settings}</p>
          {info.comparison && <p className="share-ref">对照　{info.comparison}</p>}
        </div>
        {qr && <figure><img src={qr.src} alt=""/><figcaption>扫码复现实验</figcaption></figure>}
      </section>
      <div className="sheet-graph">{info.figure}</div>
      <section className="sheet-data">
        <strong>{info.result}</strong>{info.detail && <span>{info.detail}</span>}
      </section>
      {info.notice && <p>{info.notice}</p>}
      <section className="sheet-question">
        <h2>观察与解释</h2>
        <p>{questions[state.lab]}</p>
        <div>我的预测</div><div>第二次读数</div><div>我的解释</div><div className="extra-line"/>
      </section>
      <footer>数视工坊　·　{state.lab==='limit'?'有限次取样只能帮助观察，不能证明极限存在。':'记录改动的参数，再比较两次结果。'}</footer>
    </article>
  </>
}

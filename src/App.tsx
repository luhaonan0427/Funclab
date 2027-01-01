import { useEffect, useMemo, useState } from 'react'
import { labs, findLab } from './experiments/index.ts'
import type { Params } from './experiments/model.ts'
import { MAX_RECORDS, type Snapshot, type ExperimentState } from './records.ts'
import { Icon, Logo } from './components/Icons.tsx'
import { Home } from './components/Home.tsx'
import { Workbench } from './components/Workbench.tsx'
import { Modal } from './components/Modal.tsx'
import { Records, readRecords, writeRecords } from './components/Records.tsx'
import { FreePlot } from './plot/FreePlot.tsx'
import { drawing, isPlotView } from './plot/drawing.ts'
import { baseFormula, calculusLab } from './plot/calculusLab.ts'
import { initialFormula } from './plot/catalog.ts'
import { readShare } from './share.ts'
import { ShareDialog } from './components/ShareDialog.tsx'

// Hash links work on Pages subpaths as well as in the offline file.
function labFromUrl() {
  const key = window.location.hash.slice(1).split('?')[0]
  return key==='plot' ? key : findLab(key)?.id ?? 'home'
}

function App() {
  const [id, setId] = useState(labFromUrl)
  const [all, setAll] = useState<Record<string, Params>>(()=>Object.fromEntries(labs.map(lab=>[lab.id, lab.initial])))
  const [history, setHistory] = useState(readRecords)
  const [modal, setModal] = useState<'guide'|'history'|'share'|null>(null)
  const [toast, setToast] = useState('')
  const [pins, setPins] = useState<Record<string, Params|undefined>>({})
  const [full, setFull] = useState(false)
  const [formulas,setFormulas] = useState<Record<string,string|undefined>>({})
  const [sketch,setSketch] = useState(()=>drawing('sin(x)'))
  const [revision,setRevision] = useState(0)
  const [radius,setRadius] = useState(0)
  const formula = formulas[id]
  const lab = useMemo(()=>{
    const base = findLab(id)
    return base && calculusLab(base,formula)
  },[id,formula])
  const params = all[id]
  const { items, warning } = history
  function loadState(record:ExperimentState) {
    const target=record.lab
    if (target==='plot' && record.formula && isPlotView(record.params)) {
      setSketch({formula:record.formula,view:record.params,pinned:record.pinned,probe:record.probe})
    } else {
      setFormulas(prev=>({...prev,[target]:record.formula}))
      setPins(prev=>({...prev,[target]:record.reference}))
      setAll(prev=>({...prev,[target]:record.params}))
      if (target==='limit') setRadius(record.radius??0)
    }
    setRevision(v=>v+1)
    setId(target)
    setModal(null)
  }
  useEffect(()=>{
    const navigate = ()=>{
      setModal(null)
      setToast('')
      const hash=window.location.hash
      if (hash.includes('?')) {
        const record=readShare(hash)
        if (!record) {
          setToast('分享链接无效或版本不兼容，未载入参数。')
          return
        }
        loadState(record)
        setToast('已载入分享的实验，可继续调整')
      } else setId(labFromUrl())
    }
    navigate()
    window.addEventListener('hashchange', navigate)
    return ()=>window.removeEventListener('hashchange', navigate)
  },[])
  useEffect(()=>{
    document.title = (id==='plot'?'自由绘图':lab?.name ?? '数视工坊') + ' · FuncLab'
    window.scrollTo(0,0)
    document.querySelector<HTMLElement>('main')?.focus({preventScroll:true})
  },[id])
  useEffect(()=>{
    if(!toast) return
    const timer = setTimeout(()=>setToast(''), 2800)
    return ()=>clearTimeout(timer)
  },[toast])

  useEffect(()=>{
    const changed = ()=>setFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', changed)
    return ()=>document.removeEventListener('fullscreenchange', changed)
  },[])
  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      setToast('当前浏览器无法全屏，可使用浏览器菜单中的全屏功能。')
    }
  }

  function go(next:string, initial?:Params) {
    if (initial) setAll(current=>({...current,[next]:initial}))
    setModal(null)
    setId(next)
    window.location.hash = next==='home'?'':next
  }
  // A changed experiment is no longer the one embedded in an incoming URL.
  function detachLink() {
    if (window.location.hash.includes('?')) {
      try { window.history.replaceState(null,'','#'+id) }
      catch { window.location.replace('#'+id) }
    }
  }
  function openDrawing(source?:string) {
    if(source) {
      setSketch(drawing(source))
      setRevision(v=>v+1)
    }
    go('plot')
  }
  function applyFunction(target:string,source?:string) {
    // An explicit limit formula, even sin(x)/x, enables a movable approach point.
    if (target!=='limit' && source===baseFormula) source=undefined
    const nextLab=calculusLab(findLab(target)!,source)
    setFormulas(prev=>({...prev,[target]:source}))
    setPins(prev=>({...prev,[target]:undefined}))
    if (target==='limit') setRadius(0)
    setRevision(v=>v+1)
    go(target,nextLab.initial)
  }
  function restore(record:ExperimentState) {
    loadState(record)
    go(record.lab)
    window.scrollTo(0,0)
  }
  function current():ExperimentState {
    if (id==='plot') return {lab:id,formula:sketch.formula,params:sketch.view,pinned:sketch.pinned,probe:sketch.probe}
    return {lab:id,params,formula,reference:pins[id],radius:id==='limit' && radius ? radius:undefined}
  }
  const share=()=>setModal('share')
  function save() {
    const record: Snapshot = { id: crypto.randomUUID?.() ?? String(Date.now()), createdAt: Date.now(), ...current() }
    const result = writeRecords([record, ...items].slice(0, MAX_RECORDS))
    setHistory(result)
    setToast(result.warning || '已保存到实验记录')
  }
  return <div className="app" data-lab={id}>
    <header className="masthead">
      <div className="shell">
        <button className="identity" aria-label="FuncLab 首页" onClick={()=>go('home')}><Logo/>FuncLab<span>数视工坊</span></button>
        <nav aria-label="主导航">
          <button aria-current={id==='home'?'page':undefined} onClick={()=>go('home')}><Icon name="grid" size={17}/>实验目录</button>
          <button className="plot-nav" aria-current={id==='plot'?'page':undefined} onClick={()=>openDrawing()}><Icon name="function" size={18}/>自由绘图</button>
          <button aria-label="实验记录" onClick={()=>setModal('history')}>
            <Icon name="history"/><span>实验记录</span>
            {items.length>0 && <b>{items.length}</b>}
          </button>
        </nav>
        <div className="actions">
          <button aria-label="使用指南" onClick={()=>setModal('guide')}><Icon name="book"/><span>使用指南</span></button>
          <button className="full" title={full?'退出全屏':'全屏演示'} aria-label={full?'退出全屏':'全屏演示'} onClick={fullscreen}>
            <Icon name={full?'shrink':'full'} size={18}/>
          </button>
        </div>
      </div>
    </header>
    <main className="shell" tabIndex={-1}>
      {id==='plot'?<FreePlot key={revision} sketch={sketch} update={next=>{detachLink();setSketch(next)}} save={save} share={share} send={target=>applyFunction(target,sketch.formula)}/>
        :lab?<Workbench key={id+revision} lab={lab} params={params} go={go} blocked={!!modal}
        formula={formula} applyFormula={source=>applyFunction(id,source)}
        plot={()=>openDrawing(formula??initialFormula(id,params))}
        update={next=>{detachLink();setAll(previous=>({...previous,[id]:next}))}}
        radius={id==='limit'?radius:0} setRadius={next=>{if(id==='limit'){detachLink();setRadius(next)}}}
        pin={pins[id]} setPin={pin=>{detachLink();setPins({...pins,[id]:pin})}} save={save} share={share}/>:<Home go={go}/>}
      {warning && <p className="warning" role="status">{warning}</p>}
    </main>
    <footer className="shell between"><span>FuncLab　数视工坊</span><button onClick={()=>setModal('guide')}>如何使用？</button></footer>

    {modal==='share' && id!=='home' && <ShareDialog state={current()} close={()=>setModal(null)}/>}
    {modal==='history' && <Modal title="实验记录" close={()=>setModal(null)}>
      {warning && <p className="warning">{warning}</p>}
      <Records records={items} restore={restore} remove={recordId=>setHistory(writeRecords(items.filter(r=>r.id!==recordId)))}/>
    </Modal>}
    {modal==='guide' && <Modal title="使用指南" close={()=>setModal(null)}>
      <div className="instructions">
        <h3>自由绘图与切换函数</h3><p>在「自由绘图」输入公式，按回车绘制，再带入极限、导数或定积分。也可在这三个实验中直接点「切换函数」。研究极限时，调节趋近点 a 和取样距离 h，对比两侧读数。有限次取样不能证明极限存在。点标题旁的返回按钮可恢复课堂引导。</p>
        <h3>01　选一个实验</h3><p>在目录浏览五个实验，或从实验标题旁切换。「实验引导」会检查当前参数是否符合每一步的目标。切换时会保留本次打开后各实验的参数。「重置」只恢复当前主题的默认值。精选入口会带入预览的频率和初相，细线展示相邻初相，预览横向放大。</p>
        <h3>02　调整参数，观察图形</h3><p>拖动实心点、轨迹或滑块，也可以点击数值框输入，按回车确认。选中滑块后用方向键微调。点图可读取函数值。「动态演示」和「扫描初相」会从起始示例开始连续改变参数，手动调节可停止。</p>
        <h3>03　固定对照</h3><p>固定当前结果后，改变一个参数。灰色虚线标出对照，读数下方保留原参数。保存或分享实验时会一起保留对照。</p>
        <h3>04　验证猜想，保存结果</h3><p>选择「想一想」中的答案获取反馈。点击「保存实验」，之后在「实验记录」中可恢复或删除。记录保存在浏览器本地。</p>
        <h3>05　把实验带到课堂</h3><p>选择「分享实验」，复制链接、展示二维码或打印实验单。手机扫码需要联网。离线时可打开本地网页版，在「实验记录」中粘贴链接载入。链接只包含当前实验的设置，收到链接的人都能查看。</p>
        {lab && <><h3>当前实验 · {lab.name}</h3><p>{lab.concept}</p></>}
      </div>
    </Modal>}
    {toast && <div className="toast" role="status">{toast}</div>}
  </div>
}

export default App

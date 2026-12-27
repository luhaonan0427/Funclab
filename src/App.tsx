import { useEffect, useState } from 'react'
import { labs, findLab } from './experiments/index.ts'
import type { Params } from './experiments/model.ts'
import { MAX_RECORDS, type Snapshot } from './records.ts'
import { Icon, Logo } from './components/Icons.tsx'
import { Home } from './components/Home.tsx'
import { Workbench } from './components/Workbench.tsx'
import { Modal } from './components/Modal.tsx'
import { Records, readRecords, writeRecords } from './components/Records.tsx'

// Hash links work on Pages subpaths as well as in the offline file.
function labFromUrl() {
  return findLab(window.location.hash.slice(1))?.id ?? 'home'
}

function App() {
  const [id, setId] = useState(labFromUrl)
  const [all, setAll] = useState<Record<string, Params>>(()=>Object.fromEntries(labs.map(lab=>[lab.id, lab.initial])))
  const [history, setHistory] = useState(readRecords)
  const [modal, setModal] = useState<'guide'|'history'|null>(null)
  const [toast, setToast] = useState('')
  const [pins, setPins] = useState<Record<string, Params|undefined>>({})
  const [full, setFull] = useState(false)
  const lab = findLab(id)
  const params = all[id]
  const { items, warning } = history
  useEffect(()=>{
    const navigate = ()=>{
      setModal(null)
      setToast('')
      setId(labFromUrl())
    }
    window.addEventListener('hashchange', navigate)
    return ()=>window.removeEventListener('hashchange', navigate)
  },[])
  useEffect(()=>{
    document.title = (lab?.name ?? '交互科学实验室') + ' · FuncLab'
    window.scrollTo(0,0)
    document.querySelector<HTMLElement>('main')?.focus({preventScroll:true})
  },[lab])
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
  function save() {
    const record: Snapshot = { id: crypto.randomUUID?.() ?? String(Date.now()), createdAt: Date.now(), lab:id, params }
    const result = writeRecords([record, ...items].slice(0, MAX_RECORDS))
    setHistory(result)
    setToast(result.warning || '已保存到实验记录')
  }
  return <div className="app" data-lab={id}>
    <header className="masthead">
      <div className="shell">
        <button className="identity" aria-label="FuncLab 首页" onClick={()=>go('home')}><Logo/>FuncLab</button>
        <nav aria-label="主导航">
          <button aria-current={lab?undefined:'page'} onClick={()=>go('home')}><Icon name="grid" size={17}/>实验目录</button>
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
      {lab?<Workbench key={id} lab={lab} params={params} go={go} blocked={!!modal}
        update={next=>setAll(previous=>({...previous,[id]:next}))}
        pin={pins[id]} setPin={pin=>setPins({...pins,[id]:pin})} save={save}/>:<Home go={go}/>}
      {warning && <p className="warning" role="status">{warning}</p>}
    </main>
    <footer className="shell between"><span>FuncLab　交互科学实验室</span><button onClick={()=>setModal('guide')}>如何使用？</button></footer>

    {modal==='history' && <Modal title="实验记录" close={()=>setModal(null)}>
      {warning && <p className="warning">{warning}</p>}
      <Records records={items} restore={record=>go(record.lab,record.params)} remove={recordId=>setHistory(writeRecords(items.filter(r=>r.id!==recordId)))}/>
    </Modal>}
    {modal==='guide' && <Modal title="使用指南" close={()=>setModal(null)}>
      <div className="instructions">
        <h3>01　选一个实验</h3><p>在目录浏览五个实验，或从实验标题旁切换。「实验引导」会检查当前参数是否符合每一步的目标。切换时会保留本次打开后各实验的参数。「重置」只恢复当前主题的默认值。精选入口会带入预览的频率和初相，细线展示相邻初相，预览横向放大。</p>
        <h3>02　调整参数，观察图形</h3><p>拖动实心点、轨迹或滑块，也可以点击数值框输入，按回车确认。选中滑块后用方向键微调。点图可读取函数值。「动态演示」和「扫描初相」会从起始示例开始连续改变参数，手动调节可停止。</p>
        <h3>03　固定对照</h3><p>固定当前结果后，改变一个参数。灰色虚线标出对照，读数下方保留原参数。可以恢复或清除。刷新后对照消失。</p>
        <h3>04　验证猜想，保存结果</h3><p>选择「想一想」中的答案获取反馈。点击「保存实验」，之后在「实验记录」中可恢复或删除。记录保存在浏览器本地。</p>
        {lab && <><h3>当前实验 · {lab.name}</h3><p>{lab.concept}</p></>}
      </div>
    </Modal>}
    {toast && <div className="toast" role="status">{toast}</div>}
  </div>
}

export default App

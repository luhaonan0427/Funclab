import { useEffect, useState } from 'react'
import { labs, findLab } from './experiments/index.ts'
import { dragValue, snap, validation, type Params } from './experiments/model.ts'
import { MAX_RECORDS, type Snapshot } from './records.ts'
import { Icon, Logo, Thumbnail } from './components/Icons.tsx'
import { Chart } from './components/Chart.tsx'
import { Control } from './components/Controls.tsx'
import { Quiz } from './components/Quiz.tsx'
import { Modal } from './components/Modal.tsx'
import { Records, readRecords, writeRecords } from './components/Records.tsx'

// Hash links work on Pages subpaths as well as in the offline file.
function labFromUrl() {
  return findLab(window.location.hash.slice(1))?.id ?? labs[0].id
}

function App() {
  const [id, setId] = useState(labFromUrl)
  const [all, setAll] = useState<Record<string, Params>>(()=>Object.fromEntries(labs.map(lab=>[lab.id, lab.initial])))
  const [history, setHistory] = useState(readRecords)
  const [modal, setModal] = useState<'guide'|'history'|null>(null)
  const [toast, setToast] = useState('')
  const [error, setError] = useState('')
  const [playing, setPlaying] = useState(false)
  const [full, setFull] = useState(false)
  const lab = findLab(id)!
  const params = all[id]
  const graph = lab.graph(params)
  const { items, warning } = history
  useEffect(()=>{
    const navigate = ()=>{
      setPlaying(false)
      setError('')
      setId(labFromUrl())
    }
    window.addEventListener('hashchange', navigate)
    return ()=>window.removeEventListener('hashchange', navigate)
  },[])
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

  // Stop the demonstration on any manual input. Only one module changes at a time.
  useEffect(()=>{
    if (!playing) return
    const started = performance.now()
    let frame: number
    function play(time: number) {
      const t = Math.max(0, Math.min(1, (time-started)/5200))
      setAll(previous=>{
        const p = previous[id]
        const values = lab.demo(p, t)
        const next = { ...p }
        for (const field of lab.fields) {
          if (field.key in values) {
            next[field.key] = snap(values[field.key], field.step)
          }
        }
        if (validation(lab, next)) return previous
        return { ...previous, [id]: next }
      })
      if (t < 1) frame = requestAnimationFrame(play)
      else setPlaying(false)
    }
    frame = requestAnimationFrame(play)
    return ()=>cancelAnimationFrame(frame)
  },[playing, id, lab])

  function switchLab(next: string) {
    setPlaying(false)
    setError('')
    setId(next)
    if (window.location.hash !== '#' + next) window.location.hash = next
  }
  function edit(patch: Params, dragging = false) {
    setPlaying(false)
    const next = { ...params }
    for (const field of lab.fields) {
      if (field.key in patch) {
        const input = patch[field.key]
        next[field.key] = dragging ? dragValue(field, input, params) : input
      }
    }
    const message = validation(lab, next)
    setError(message)
    if (!message) setAll({ ...all, [id]: next })
  }
  function save() {
    setPlaying(false)
    const record: Snapshot = { id: crypto.randomUUID?.() ?? String(Date.now()), createdAt: Date.now(), lab: id, params }
    const result = writeRecords([record, ...items].slice(0, MAX_RECORDS))
    setHistory(result)
    setToast(result.warning || '已保存到实验记录')
  }
  function restore(record: Snapshot) {
    switchLab(record.lab)
    setAll({ ...all, [record.lab]: record.params })
    setModal(null)
    setToast('已恢复实验参数')
  }
  function open(dialog: 'guide'|'history') {
    setPlaying(false)
    setModal(dialog)
  }

  return <div className="app" data-lab={id}>
    <header className="masthead">
      <div className="shell between">
        <div className="identity">
          <Logo/>
          <span className="wordmark">Func<span>Lab</span></span>
          <span className="subtitle">交互数学实验室</span>
        </div>
        <div className="actions">
          <button aria-label="实验记录" onClick={()=>open('history')}>
            <Icon name="history" size={19}/><span>实验记录</span>
            {items.length>0 && <b>{items.length}</b>}
          </button>
          <button aria-label="使用指南" onClick={()=>open('guide')}><Icon name="book"/><span>使用指南</span></button>
          <button className="full" aria-label={full?'退出全屏':'全屏演示'} onClick={fullscreen}>
            <Icon name={full?'shrink':'full'} size={17}/><span>{full?'退出全屏':'全屏演示'}</span>
          </button>
        </div>
      </div>
    </header>
    <main className="shell">
      <h1 className="sr-only">交互数学实验室</h1>
      <nav className="topics" aria-label="切换实验">
        {labs.map(item=><button key={item.id} data-lab={item.id} className="topic" aria-pressed={id===item.id} onClick={()=>switchLab(item.id)}>
          <Thumbnail id={item.id}/>
          <span>{item.name}<small>{item.english}</small></span>
        </button>)}
      </nav>

      <div className="workspace">
        <section className="visual panel" aria-labelledby="graph-title">
          <div className="between graph-heading">
            <h2 id="graph-title">{lab.title}</h2>
            <div className="legend">
              {lab.legends.map((label,i)=><span key={label}><i className={'key key-'+i}/>{label}</span>)}
            </div>
          </div>
          <div className="plot"><Chart data={graph} title={lab.title} change={patch=>edit(patch,true)}/></div>
          <div className="chart-tools between">
            <span><Icon name="drag" size={16}/>拖动曲线上的实心点</span>
            <button className="run" onClick={()=>{ setError('');setPlaying(!playing) }}>
              <Icon name={playing?'pause':'play'} size={16}/>{playing?'停止演示':'动态演示'}
            </button>
          </div>
          <div className="readout">
            <div><span>{graph.label}</span><strong aria-live={playing?'off':'polite'}>{graph.result}</strong></div>
            <div className="equation">{graph.detail}</div>
          </div>
        </section>

        <section className="panel controls" aria-labelledby="controls-title">
          <div className="between controls-heading">
            <h2 id="controls-title"><Icon name="settings" size={20}/>参数调节</h2>
            <button className="quiet" onClick={()=>edit(lab.initial)}><Icon name="reset" size={15}/>重置</button>
          </div>
          <div className="fields">
            {lab.fields.map(field=><Control key={id+field.key} field={field} value={params[field.key]}
              onSlide={value=>edit({ [field.key]: value },true)}
              onCommit={value=>edit({ [field.key]: value })}/>)}
          </div>
          {error && <p role="alert" className="error">{error}，已保留上次有效值。</p>}
          <div className="presets">
            <p>{id==='normal'?'标准正态区间':'快捷示例'}</p>
            <div>
              {lab.presets.map(p=><button className="secondary" key={p.label} onClick={()=>edit(p.params)}
                aria-pressed={Object.entries(p.params).every(([k,v])=>v===params[k])}>{p.label}</button>)}
            </div>
          </div>
          {lab.fields.length < 4 && <p className="concept">{lab.concept}</p>}
          <button className="primary" onClick={save}><Icon name="save" size={18}/>保存实验</button>
        </section>
      </div>
      <Quiz key={id} lab={lab}/>
      {warning && <p className="warning" role="status">{warning}</p>}
    </main>

    {modal==='history' && <Modal title="实验记录" close={()=>setModal(null)}>
      {warning && <p className="warning">{warning}</p>}
      <Records records={items} restore={restore} remove={recordId=>setHistory(writeRecords(items.filter(r=>r.id!==recordId)))}/>
    </Modal>}
    {modal==='guide' && <Modal title="使用指南" close={()=>setModal(null)}>
      <div className="instructions">
        <h3>01　选一个实验</h3><p>在上方切换主题。切换时会保留本次打开后各实验的参数。「重置」只恢复当前主题的默认值。</p>
        <h3>02　调整参数，观察图形</h3><p>拖动实心点或滑块，也可以点击数值框输入，按回车确认。选中滑块后用方向键微调。「动态演示」会从起始示例开始连续改变参数，手动调节可停止。</p>
        <h3>03　验证猜想，保存结果</h3><p>选择「想一想」中的答案获取反馈。点击「保存实验」，之后在「实验记录」中可恢复或删除。记录保存在浏览器本地。</p>
        <h3>当前实验 · {lab.name}</h3><p>{lab.concept}</p>
      </div>
    </Modal>}
    {toast && <div className="toast" role="status">{toast}</div>}
  </div>
}

export default App

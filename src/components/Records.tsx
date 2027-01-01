import { useState } from 'react'
import { findLab } from '../experiments/index.ts'
import { calculusLab } from '../plot/calculusLab.ts'
import { validSnapshot } from '../plot/snapshots.ts'
import { MAX_RECORDS, parseRecords, type ExperimentState, type Snapshot } from '../records.ts'
import { readShare } from '../share.ts'
import { Illustration } from './Illustration.tsx'
import { Icon } from './Icons.tsx'

const key = 'funclab.records.v1'

export function readRecords() {
  try {
    const { items, invalid } = parseRecords(localStorage.getItem(key), validSnapshot)
    return { items, warning: invalid ? '已跳过损坏或不兼容的记录。' : '' }
  } catch {
    return { items: [], warning: '当前浏览器禁止本地存储，记录仅在本次打开时保留。' }
  }
}

export function writeRecords(items: Snapshot[]) {
  try {
    localStorage.setItem(key, JSON.stringify(items))
    return { items, warning: '' }
  } catch {
    return { items, warning: '本地存储不可用，本次变更无法在刷新后保留。' }
  }
}

type Props = {
  records: Snapshot[]
  restore: (item: ExperimentState) => void
  remove: (id: string) => void
}

export function Records({ records, restore, remove }: Props) {
  const [confirm, setConfirm] = useState<string | null>(null)
  const [invalid,setInvalid]=useState(false)
  return <>
    <form className="load-link" onSubmit={e=>{
      e.preventDefault()
      const shared=readShare(String(new FormData(e.currentTarget).get('share')))
      if (shared) restore(shared)
      else setInvalid(true)
    }}>
      <input type="text" name="share" aria-label="实验分享链接" placeholder="粘贴实验链接，离线也可载入" autoComplete="off"
        required onChange={()=>setInvalid(false)} aria-invalid={invalid}/>
      <button className="secondary" type="submit">载入实验</button>
    </form>
    {invalid && <p role="alert" className="formula-error">请粘贴完整的 FuncLab 分享链接，检查参数和版本。</p>}
    <p className="muted">只保存在此浏览器，最多保留最近 {MAX_RECORDS} 条。切换设备或打开另一个副本可能看不到记录。</p>
    {!records.length && <div className="empty">
      <Icon name="history" size={36}/>
      <h3>还没有实验记录</h3>
      <p>调好参数后，选择「保存实验」即可在这里恢复。</p>
    </div>}
    {records.map(record=>{
      const base = findLab(record.lab)
      const lab = base && calculusLab(base,record.formula)
      const name = lab?.name ?? '自由绘图'
      return <div key={record.id} className="entry" data-lab={record.lab}>
        <div className="entry-info">
          <span className="thumbnail">{lab?<Illustration id={lab.id}/>:<Icon name="function"/>}</span>
          <div>
            <h3>{name}{lab && ' · '+lab.graph(record.params).result}</h3>
            {record.formula && <div>f(x) = {record.formula}</div>}
            {(record.reference||record.pinned) && <div className="record-note">已含对照{record.pinned?' · '+record.pinned:''}</div>}
            {record.probe!==undefined && <div>读数位置 x = {record.probe}</div>}
            {lab && <div>{lab.fields.map(f=>f.symbol+' = '+record.params[f.key]).join('，')}</div>}
            <time>{new Date(record.createdAt).toLocaleString('zh-CN',{hour12:false})}</time>
          </div>
        </div>
        <div className="entry-actions">
          {confirm === record.id ? <>
            <button className="secondary" onClick={()=>setConfirm(null)}>取消</button>
            <button className="secondary danger" onClick={()=>{remove(record.id);setConfirm(null)}}>确认删除</button>
          </> : <>
            <button className="secondary" onClick={()=>restore(record)}>恢复</button>
            <button className="icon-btn" aria-label={'删除'+name+'记录'} onClick={()=>setConfirm(record.id)}><Icon name="trash" /></button>
          </>}
        </div>
      </div>
    })}
  </>
}

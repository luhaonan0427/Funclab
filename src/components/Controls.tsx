import { useState } from 'react'
import type { Field } from '../experiments/model.ts'

type Props = {
  field: Field
  value: number
  onSlide: (value: number) => void
  onCommit: (value: number) => void
}

export function Control({ field, value, onSlide, onCommit }: Props) {
  const [edit, setEdit] = useState<string | null>(null)
  const { key, label, symbol, min, max, step } = field
  const pretty = Number.isInteger(step) ? String(value) : value.toFixed(step === 0.1 ? 1 : 2)
  const percent = (value - min) / (max - min) * 100
  return <div className="control">
    <div className="control-head">
      <label htmlFor={'field-'+key}>{label} <i>{symbol}</i></label>
      <input type="text" className="number" id={'field-'+key} aria-label={label + '数值'}
        inputMode="decimal" autoComplete="off" maxLength={12} value={edit ?? pretty}
        onFocus={event=>event.currentTarget.select()}
        onChange={e=>setEdit(e.target.value)}
        onBlur={()=>{
          if (edit !== null) {
            const input = edit.trim().replace('−', '-')
            onCommit(input ? Number(input) : NaN)
          }
          setEdit(null)
        }}
        onKeyDown={e=>{
          if(e.key === 'Enter') e.currentTarget.blur()
          if(e.key === 'Escape') { setEdit(null); e.preventDefault() }
        }}
      />
    </div>
    <input type="range" aria-label={label} min={min} max={max} step={step} value={value}
      style={{backgroundSize: percent + '% 100%'}} onChange={e=>onSlide(e.target.valueAsNumber)}/>
  </div>
}

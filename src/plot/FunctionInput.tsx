import { useState } from 'react'
import { compileExpression } from '../math/expression.ts'
import { examples } from './catalog.ts'
import { limitExamples } from './limitLab.ts'
import { Icon } from '../components/Icons.tsx'
import { Modal } from '../components/Modal.tsx'

type Choice = { formula: string; apply: (formula:string)=>void }

export function ExpressionInput({formula, apply, submit='绘制', pending}: Choice & {submit?:string; pending?:(dirty:boolean)=>void}) {
  const [draft, setDraft] = useState(formula)
  const [error, setError] = useState('')
  function edit(value:string) {
    setDraft(value)
    setError('')
    pending?.(value.trim()!==formula)
  }
  return <>
    <form className="expression-form" onSubmit={e=>{
      e.preventDefault()
      const source = draft.trim().replace(/^(?:y|f\s*\(\s*x\s*\))\s*=/i,'').trim()
      try {
        compileExpression(source)
        setError('')
        setDraft(source)
        apply(source)
      } catch (err) {setError(err instanceof Error ? err.message : '无法识别，请检查表达式')}
    }}>
      <label className="expression-code">
        <span>f(x) =</span>
        <input aria-label="函数表达式" type="text" autoComplete="off" spellCheck={false}
          placeholder="例如 sin(2x) + x/3" aria-invalid={!!error} value={draft}
          onChange={e=>edit(e.target.value)}
          onKeyDown={e=>{if(e.key==='Escape') edit(formula)}}/>
      </label>
      <button type="submit" className="draw-action">{submit}<Icon name="arrow" size={17}/></button>
    </form>
    {error && <p role="alert" className="formula-error">{error}</p>}
    {draft.trim()!==formula && <p className="unsent">按回车或点击「{submit}」更新。当前仍使用 <b>{formula}</b>。</p>}
  </>
}

export function Examples({formula,apply,limit}:Choice & {limit?:boolean}) {
  const choices=limit?examples.filter(ex=>!limitExamples.some(item=>item.formula===ex.formula)):examples
  return <div className="function-examples">
    {choices.map(ex=><button key={ex.formula} aria-pressed={formula===ex.formula}
      type="button" onClick={()=>apply(ex.formula)} aria-label={(ex.label.endsWith('函数')?ex.label:ex.label+'函数')+' '+ex.formula}>
      <svg viewBox="0 0 40 32" aria-hidden="true" width="37" height="30" fill="none">
        <path d="M1 16H39M20 1V31" stroke="#d7dfed" strokeWidth="1"/>
        <path d={ex.thumbnail} stroke={ex.color} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
      <span><small>{ex.label}</small><b>{ex.display}</b></span>
    </button>)}
  </div>
}

export function Syntax() {
  return <details className="expression-help">
    <summary><Icon name="book" size={15}/>公式输入说明</summary>
    <p>用 <code>x</code> 表示变量。例如 <code>2x + sin(3x)</code>、<code>(x-1)^2</code>、<code>e^(-x²)</code>。三角函数用弧度，可写 <code>π</code> 或 <code>pi</code>。</p>
    <p>支持 <code>sqrt</code>、<code>cbrt</code>、<code>abs</code>、<code>sin</code>、<code>cos</code>、<code>tan</code>、<code>asin</code>、<code>exp</code>、<code>min</code>、<code>max</code> 等。<code>ln</code> 是自然对数，<code>log</code> 以 10 为底。</p>
    <p>分段函数写成 <code>if(x&lt;0,-1,1)</code>，即负数取 −1，其余取 1。条件可用 &lt;、≤、=、≠、≥、&gt;，也可以嵌套。试试 <code>if(x=0,2,sin(x)/x)</code>，看函数值与极限有何不同。</p>
    <p>分母含乘积时请加括号，例如 <code>1/(2x)</code>。只支持单变量实函数，最长 256 个字符。</p>
  </details>
}

export function FunctionDialog({formula, apply, close, limit}:Choice & {close:()=>void; limit?:boolean}) {
  return <Modal title="切换函数" close={close}>
    <div className="picker">
      <ExpressionInput formula={formula} apply={apply} submit="应用"/>
      <Syntax/>
      {limit && <>
        <h3>极限示例</h3>
        <div className="limit-examples">
          {limitExamples.map(ex=><button key={ex.formula} aria-pressed={formula===ex.formula}
            type="button" onClick={()=>apply(ex.formula)} aria-label={ex.topic+' '+ex.formula}>
            <span>{ex.topic}<small>x → {ex.a}</small></span>
            <b>{ex.display}</b>
          </button>)}
        </div>
      </>}
      <h3>常用函数</h3>
      <Examples formula={formula} apply={apply} limit={limit}/>
    </div>
  </Modal>
}

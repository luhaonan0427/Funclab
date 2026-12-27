import { useState } from 'react'
import type { Experiment } from '../experiments/model.ts'
import { Icon } from './Icons.tsx'

export function Quiz({ lab }: { lab: Experiment }) {
  const [choice, choose] = useState<number | null>(null)
  const right = lab.correct === choice
  return <section className="quiz panel">
    <div className="quiz-top">
      <div className="bulb"><Icon name="bulb" size={23}/></div>
      <div className="question">
        <h2>想一想</h2>
        <p>{lab.question}</p>
      </div>
      <div className="options" role="group" aria-label="选择答案">
        {lab.options.map((opt,i)=><button key={i} className="secondary" aria-pressed={choice===i} onClick={()=>choose(i)}>{opt}</button>)}
      </div>
    </div>
    <div aria-live="polite">
      {choice!==null && <p className={right?'feedback right':'feedback'}>
        <strong>{right?'回答正确。':'再想一想。'}</strong>
        {right?lab.explanation:lab.concept}
      </p>}
    </div>
  </section>
}

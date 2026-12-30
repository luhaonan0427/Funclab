import type { Curve, LimitSamples } from '../experiments/model.ts'
import { coordinate, formatSample, limitExample, sampleLimit } from './limitLab.ts'

export function LimitReadout({limit,playing}:{limit:LimitSamples;playing:boolean}) {
  const {a,h,left,center,right}=limit
  return <div className="limit-readout" aria-live={playing?'off':'polite'}>
    <div><span>左侧 f({coordinate(a,-h)})</span><strong>{formatSample(left)}</strong></div>
    <div><span>趋近点 f({a})</span><strong>{formatSample(center)}</strong></div>
    <div><span>右侧 f({coordinate(a,h)})</span><strong>{formatSample(right)}</strong></div>
  </div>
}

export function LimitReadings({curve,formula,limit}:{curve:Curve;formula:string;limit:LimitSamples}) {
  const {a,h}=limit
  const example=limitExample(formula)
  const rows=[limit,...[10,100,1000].map(divisor=>sampleLimit(curve,a,coordinate(0,h/divisor)))]
  return <section className="limit-details panel">
    <div>
      <h2>逐步靠近 a = {a}</h2>
      <table aria-label="左右取样对照">
        <thead><tr><th>距离 h</th><th>左侧 f(a − h)</th><th>右侧 f(a + h)</th></tr></thead>
        <tbody>{rows.map(row=><tr key={row.h}>
          <td>{row.h}</td><td>{formatSample(row.left,12)}</td><td>{formatSample(row.right,12)}</td>
        </tr>)}</tbody>
      </table>
    </div>
    <div>
      <h2>{example?.a===a ? example.topic : '两侧都趋向同一个值吗？'}</h2>
      <p>{example?.a===a ? example.explanation :
        '把取样距离每次缩小到上一行的十分之一，比较左右两列。即使 f(a) 没有定义，两侧仍可能趋近同一个值。'}</p>
      <p className="limit-caution">有限次取样不能证明极限存在。表中最多显示 12 位有效数字，取样距离很小时要留意舍入误差和图像中难以看清的振荡。</p>
    </div>
  </section>
}

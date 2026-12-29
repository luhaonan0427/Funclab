import { createElement as el, type ReactNode } from 'react'

// Native MathML keeps fractions, limits and subscripts selectable in an offline build.
const row = (...parts:ReactNode[])=>el('mrow',null,...parts)
const op = (s:string)=>el('mo',null,s)
const v = (s:string)=>el('mi',null,s)
const n = (s:number)=>el('mn',null,s)
const f = (upper:ReactNode,lower:ReactNode)=>el('mfrac',null,upper,lower)
const pow = (base:ReactNode,power:number)=>el('msup',null,base,n(power))
const sub = (a:string,b:string)=>el('msub',null,v(a),v(b))
const x0 = el('msub',null,v('x'),n(0))
const plus = op('+'), minus = op('−'), eq = op('=')
const term = (...p:ReactNode[])=>row(op('('),...p,op(')'))
const formulas:Record<string,ReactNode[]> = {
  normal: [row(v('P'),term(v('μ'),minus,v('σ'),op('≤'),v('X'),op('≤'),v('μ'),plus,v('σ')),op('≈'),n(68.27),op('%'))],
  limit: [row(el('munder',null,v('lim'),row(v('x'),op('→'),n(0))),f(row(v('sin'),term(v('x'))),v('x')),eq,n(1))],
  derivative: [row(f(row(pow(term(x0,plus,v('h')),2),minus,pow(x0,2)),v('h')),eq,n(2),x0,plus,v('h'))],
  integral: [row(v('E'),eq,f(pow(term(v('b'),minus,v('a')),3),row(n(12),pow(v('n'),2))))],
  lissajous: [
    row(v('x'),eq,v('sin'),term(n(2),v('π'),sub('f','x'),v('t'),plus,v('φ'))),
    row(v('y'),eq,v('sin'),term(n(2),v('π'),sub('f','y'),v('t'))),
  ],
}
export function Formula({id}:{id:string}) {
  return <div className="formula">{formulas[id].map((formula,i)=>el('math',{key:i,display:'block'},formula))}</div>
}

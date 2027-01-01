// Parse only mathematical notation. The returned closures run at every plot sample.
type Term = (x: number) => number
type Binary = (a: number, b: number) => number

const unary = new Map<string, Term>([
  ['sin', Math.sin], ['cos', Math.cos],
  ['tan', a => Math.abs(Math.cos(a)) < 4 * Number.EPSILON ? NaN : Math.tan(a)],
  ['asin', Math.asin], ['acos', Math.acos], ['atan', Math.atan],
  ['arcsin', Math.asin], ['arccos', Math.acos], ['arctan', Math.atan],
  ['sinh', Math.sinh], ['cosh', Math.cosh], ['tanh', Math.tanh],
  ['asinh', Math.asinh], ['acosh', Math.acosh], ['atanh', Math.atanh],
  ['sqrt', Math.sqrt], ['√', Math.sqrt], ['cbrt', Math.cbrt], ['∛', Math.cbrt],
  ['exp', Math.exp], ['ln', Math.log], ['log', Math.log10], ['log10', Math.log10],
  ['lg', Math.log10], ['log2', Math.log2], ['abs', Math.abs], ['sign', Math.sign],
  ['floor', Math.floor], ['ceil', Math.ceil], ['round', Math.round],
])
const power: Binary = (a, b) => a === 0 && b === 0 ? NaN : a ** b
const pairs = new Map<string, Binary>([['min', Math.min], ['max', Math.max], ['pow', power]])
const comparisons = new Map<string, (a:number, b:number)=>boolean>([
  ['<=', (a,b)=>a<=b], ['>=', (a,b)=>a>=b], ['!=', (a,b)=>a!==b], ['==', (a,b)=>a===b],
  ['<', (a,b)=>a<b], ['>', (a,b)=>a>b], ['=', (a,b)=>a===b],
])
const names = [...unary.keys(), ...pairs.keys(), 'if', 'pi', 'π', 'e', 'x'].sort((a,b)=>b.length-a.length)
const superscripts = '⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻ˣ'

function tokenize(source: string): string[] {
  if (typeof source !== 'string' || !source.trim()) throw new Error('请输入含 x 的表达式，例如 sin(x)')
  if (source.length > 256) throw new Error('公式过长，请限制在 256 个字符以内')
  const text = source
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻ˣ]+/g, s => '^' + Array.from(s, c => '0123456789+-x'[superscripts.indexOf(c)]).join(''))
    .normalize('NFKC').toLowerCase()
    .replace(/≤/g,'<=').replace(/≥/g,'>=').replace(/≠/g,'!=')
    .replace(/[−–—]/g, '-').replace(/[×·⋅]/g, '*').replace(/÷/g, '/').replace(/\*\*/g, '^')
    .replace(/^\s*(?:y|f\s*\(\s*x\s*\))\s*=/, '')
  const tokens: string[] = []
  const number = /^(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?/
  for (let i = 0; i < text.length;) {
    const c = text[i]
    if (/\s/.test(c)) { i++; continue }
    if (tokens.length >= 160) throw new Error('公式过于复杂，请减少运算或括号')
    const rest = text.slice(i)
    const value = rest.match(number)?.[0]
    if (value && !Number.isFinite(Number(value))) throw new Error('数字超出可计算范围')
    const token = value ?? rest.match(/^(?:[<>=!]=|[<>=])/)?.[0]
      ?? ('+-*/^(),|'.includes(c) ? c : names.find(name => rest.startsWith(name)))
    if (!token) {
      const word = rest.match(/^[a-z]+/)?.[0] ?? c
      throw new Error('不支持「' + word + '」，请使用 x、数字或常见数学函数')
    }
    tokens.push(token)
    i += token.length
  }
  return tokens
}

// Propagate invalid intermediate values, even when a later operation could hide a hole.
function apply(fn: Term, arg: Term): Term {
  return x => {
    const a = arg(x)
    return Number.isFinite(a) ? fn(a) : NaN
  }
}

function combine(fn: Binary, left: Term, right: Term): Term {
  return x => {
    const a = left(x), b = right(x)
    return Number.isFinite(a) && Number.isFinite(b) ? fn(a, b) : NaN
  }
}

/** Compile a real-valued y=f(x) in radians. Invalid syntax throws; undefined samples return null. */
export function compileExpression(source: string) {
  const tokens = tokenize(source)
  const boundaries=new Set<number>()
  let at = 0
  function take(token: string) {
    if (tokens[at] !== token) return false
    at++
    return true
  }
  function parenthesized() {
    const inner = sum()
    if (!take(')')) throw new Error('请检查括号是否成对，函数参数是否正确')
    return inner
  }
  // Compile both branches but only sample the selected one. At x=0 the
  // expression if(x=0,2,sin(x)/x) has a value even though sin(x)/x does not.
  function piecewise(): Term {
    const hint = '分段函数写作 if(条件, 成立时的值, 其他值)，例如 if(x<0,-1,1)'
    if (!take('(')) throw new Error(hint)
    const begin=at
    const left = sum()
    const operator=at
    const compare = comparisons.get(tokens[at++])
    if (!compare) throw new Error(hint)
    const right = sum()
    // A single changed value between adjacent pixels is otherwise invisible.
    // Only record an explicit x versus number, never guess a limit or a root.
    const lhs=tokens.slice(begin,operator), rhs=tokens.slice(operator+1,at)
    const literal=lhs.join('')==='x'?rhs:rhs.join('')==='x'?lhs:[]
    if (literal.length===1 || (literal.length===2 && ['+','-'].includes(literal[0]))) {
      const boundary=Number(literal.join(''))
      if (Number.isFinite(boundary)) boundaries.add(boundary)
    }
    if (!take(',')) throw new Error(hint)
    const yes = sum()
    if (!take(',')) throw new Error(hint)
    const no = sum()
    if (!take(')')) throw new Error(hint)
    return x => {
      const a = left(x), b = right(x)
      if (!Number.isFinite(a) || !Number.isFinite(b)) return NaN
      return compare(a,b) ? yes(x) : no(x)
    }
  }
  function atom(): Term {
    const name = tokens[at++]
    if (!name) throw new Error('公式不完整，请补充数字、x 或函数')
    if (name === 'x') return x => x
    if (name === 'if') return piecewise()
    if (name === 'π' || name === 'pi') return () => Math.PI
    if (name === 'e') return () => Math.E
    if (name === '(') return parenthesized()
    if (name === '|') {
      const inner = sum(true)
      if (!take('|')) throw new Error('绝对值符号 | 需要成对出现')
      return apply(Math.abs, inner)
    }
    const one = unary.get(name)
    if (one) {
      if (take('(')) return apply(one, parenthesized())
      if (name === '√' || name === '∛' || tokens[at] === 'x') return apply(one, signedPower())
      throw new Error('请用括号写出函数参数，例如 ' + name + '(x)')
    }
    const pair = pairs.get(name)
    if (pair) {
      const hint = name + ' 需要两个参数，例如 ' + name + '(x, 2)'
      if (!take('(')) throw new Error(hint)
      const left = sum()
      if (!take(',')) throw new Error(hint)
      const right = sum()
      if (!take(')')) throw new Error(hint)
      return combine(pair, left, right)
    }
    const n = Number(name)
    if (Number.isFinite(n)) return () => n
    throw new Error('「' + name + '」前缺少数字、x 或函数')
  }
  // Power associates right and binds more tightly than a leading minus: -x² = -(x²).
  function signedPower(): Term {
    if (take('-')) return apply(a => -a, signedPower())
    if (take('+')) return signedPower()
    const base = atom()
    return take('^') ? combine(power, base, signedPower()) : base
  }
  function product(inBars: boolean) {
    let left = signedPower()
    for (;;) {
      const next = tokens[at]
      if (take('/')) left = combine((a,b)=>a/b, left, signedPower())
      else if (take('*') || next === '(' || (!inBars && next === '|') || names.includes(next)) {
        left = combine((a,b)=>a*b, left, signedPower())
      } else return left
    }
  }
  function sum(inBars = false) {
    let left = product(inBars)
    while (tokens[at] === '+' || tokens[at] === '-') {
      const op: Binary = tokens[at++] === '+' ? (a,b)=>a+b : (a,b)=>a-b
      left = combine(op, left, product(inBars))
    }
    return left
  }

  const evaluate = sum()
  if (at !== tokens.length) throw new Error('请检查「' + tokens[at] + '」附近的运算符和括号')
  const valueAt = (x:number) => {
    if (!Number.isFinite(x)) return null
    const y = evaluate(x)
    return Number.isFinite(y) ? y || 0 : null
  }
  return Object.assign(valueAt,{boundaries:[...boundaries]})
}

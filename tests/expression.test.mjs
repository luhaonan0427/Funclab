import test from 'node:test'
import assert from 'node:assert/strict'
import { compileExpression as compile } from '../src/math/expression.ts'

function check(source, x, expected) {
  const actual = compile(source)(x)
  assert.ok(Number.isFinite(actual) && Math.abs(actual - expected) < 1e-12,
    source + ' at ' + x + ' yielded ' + actual + ', expected ' + expected)
}

test('表达式 · 普通写法、全角输入、常量和科学计数法', () => {
  check('Y = 2X + 1', 3, 7)
  check('ｆ（ｘ）＝－２×（ｘ＋１）²÷４', 3, -8)
  check('1.25e-3x + .5 + 2E+2', 8, 200.51)
  check('π · x − pi*x + e', 0.5, Math.E)
  check('42', -9, 42)
  check('exp(-((x-1)/2)^2/2)/(2*sqrt(2*pi))', 3, Math.exp(-0.5) / (2 * Math.sqrt(2*Math.PI)))
})

test('表达式 · 乘方右结合，一元负号在乘方之后运算', () => {
  check('-x^2', -3, -9)
  check('(-x)**2', -3, 9)
  check('x^-2', 2, 0.25)
  check('2^3^2', 0, 512)
  check('x⁻² + x³', 2, 8.25)
  check('2ˣ', 3, 8)
  check('2 - 6 / 3 * 4 + x', 1, -5)
})

test('表达式 · 相邻因子、绝对值和根号', () => {
  check('2x(x+1)(x-1)', 2, 12)
  check('2sin(πx) + xcos(pi*x)', 0.5, 2)
  check('sin x / x', 1, Math.sin(1))
  check('2|x-1| + |-x|', -1, 5)
  check('||x|-3|', -1, 2)
  check('|x| |x+1|', -2, 2)
  check('√(x+5) + ∛x', -1, 1)
  check('√x', 9, 3)
})

test('表达式 · 三角、双曲、对数和取整函数', () => {
  check('tan(x)', Math.PI / 4, 1)
  check('asin(x) + acos(x)', 0.5, Math.PI / 2)
  check('arctan(1)', 0, Math.PI / 4)
  check('sinh(x) / cosh(x)', 1.25, Math.tanh(1.25))
  check('ln(e) + log(100) + log2(8) + log10(10)', 0, 7)
  check('ceil(x)+round(x)+floor(x)+sign(x)', 0.8, 3)
  check('pow(x,2)+min(abs(x),3)+max(-1,x)', -2, 5)
  check('max(0，min(x，1))', 5, 1)
})

test('表达式 · 定义域外的样本与非有限中间值不会画成实点', () => {
  const f = compile('sin(x)/x')
  assert.equal(f(0), null)
  assert.equal(f(1), Math.sin(1))
  assert.equal(f(NaN), null)
  assert.equal(f(Infinity), null)
  for (const [source, x] of [
    ['ln(x)', 0], ['log(x)', -1], ['x^0', 0], ['sqrt(x)', -1],
    ['tan(x)', Math.PI/2], ['atanh(x)',1], ['exp(x)', 900], ['1/(1/x)',0],
    ['sqrt(-1)^0',0], ['exp(ln(x))',0], ['acos(x)',2], ['min(x,1/0)',1],
  ]) assert.equal(compile(source)(x), null, source)
})

test('表达式 · 拒绝错误语法、未知名称和过长输入', () => {
  for (const source of [
    '', 'y =', 'sin(', '1..2', '3 4', '2+*x', 'x^', '(x', 'x)', '|x', 'x|',
    'min(x)', 'max(,x)', 'pow(x,2,3)', 'sin(x,x)', 'someFunction(x)', 'x+y',
    'x=3', 'x;1', 'Math.sin(x)', 'x[0]', 'x.constructor', 'this', '1e999',
    '1'.repeat(257), '('.repeat(81)+'x'+')'.repeat(81),
  ]) assert.throws(() => compile(source), /[\u4e00-\u9fff]/, source)
})

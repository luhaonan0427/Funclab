import test from 'node:test'
import assert from 'node:assert/strict'
import { compileExpression as compile } from '../src/math/expression.ts'
import { slopeAt } from '../src/math/calculus.ts'
import { plotPath } from '../src/math/plot.ts'
import { findLab } from '../src/experiments/index.ts'
import { calculusLab } from '../src/plot/calculusLab.ts'
import { drawing } from '../src/plot/drawing.ts'

test('分段函数 · 比较符、数学符号、嵌套、隐式乘法和优先级',()=>{
  for (const [op,expected] of [['<',[1,0,0]],['>',[0,0,1]],['<=',[1,1,0]],['≤',[1,1,0]],
    ['>=',[0,1,1]],['≥',[0,1,1]],['=',[0,1,0]],['==',[0,1,0]],['!=',[1,0,1]],['≠',[1,0,1]]]) {
    assert.deepEqual([-1,0,1].map(compile('if(x'+op+'0,1,0)')),expected)
  }
  assert.deepEqual([-2,0,2].map(compile('2if(x+1<0,-x,if(x^2>=4,x^2,3))')),[4,6,8])
  assert.equal(compile('if(|x|≤1, min(3, x+1), x²)')(-1),0)
  assert.equal(compile('ｉｆ（ｘ＜０，－１，１）')(0),1)
})

test('分段函数 · 仅执行命中分支，条件无定义时不猜测结果',()=>{
  const f=compile('if(x=0,2,sin(x)/x)')
  assert.equal(f(0),2)
  assert.equal(f(1),Math.sin(1))
  assert.equal(compile('if(x≠0,1/x,9)')(0),9)
  assert.equal(compile('if(1/x>0,1,-1)')(0),null)
  assert.equal(compile('if(x<0,sqrt(x),3)')(-1),null)
  assert.equal(slopeAt(f,0),null)
  assert.equal(slopeAt(compile('if(x<0,-1,1)'),0),null)
})

test('分段函数 · 比较只可用于条件，拒绝脚本、缺项和非法分支',()=>{
  for (const source of ['x<1','x=0','if(x,1,2)','if(x<1,2)','if(x<1,2,3,4)',
    'if(0<x<1,2,3)','if(x===0,1,2)','if(x=0,1,alert(x))','if(x=0,1,window.x)',
    'if(x=0,1,x=>x)','if(x>1&&x<2,1,0)','if(x<0,0,x=3)','if(x=1,,1)']) {
    assert.throws(()=>compile(source),source)
  }
})

test('分段函数 · 单点改值和阶跃函数的空实心点、两侧取样与绘图范围',()=>{
  for (const [formula,left,center,right,hole] of [
    ['if(x=0,2,sin(x)/x)',Math.sin(.1)/.1,2,Math.sin(.1)/.1,1],
    ['if(x<0,-1,1)',-1,1,1,-1],
  ]) {
    const g=calculusLab(findLab('limit'),formula).graph({a:0,h:.1})
    assert.deepEqual(g.limit,{a:0,h:.1,left,center,right})
    assert.ok(g.points.some(p=>p.hollow && p.y===hole && p.x===0))
    assert.ok(g.points.some(p=>!p.hollow && p.y===center && p.x===0))
    const {view}=drawing(formula)
    assert.ok(view.yMin<Math.min(hole,center) && view.yMax>Math.max(hole,center))
    const segments=plotPath(compile(formula),view,720,400).split('M').filter(Boolean)
    assert.ok(segments.length>=2,'间断处不画竖线')
  }
})

test('导数取样 · 先按控件精度计算 B，0.1 + 0.2 必须命中 0.3 处的孔',()=>{
  const p={x:.1,h:.2}
  const derivative=source=>calculusLab(findLab('derivative'),source).graph(p)
  const missing=derivative('1/(x-.3)')
  assert.equal(missing.result,'—')
  assert.match(missing.notice,/定义域/)
  assert.ok(!missing.points.some(point=>point.tag==='B'))
  const specific=derivative('if(x=.3,1,0)')
  assert.equal(specific.result,'5')
  assert.equal(specific.points.find(point=>point.tag==='B').x,.3)
})

test('分段函数 · 手写条件里的非网格孤立点仍入图，复杂比较不臆测断点',()=>{
  const formula='if(x=1.23,7,if(-2=x,7,sin(x)))'
  const lab=calculusLab(findLab('limit'),formula)
  assert.equal(lab.initial.a,1.23)
  assert.equal(lab.graph(lab.initial).limit.center,7)
  const marks=lab.graph(lab.initial).points.filter(p=>!p.move)
  assert.deepEqual(marks,[{x:1.23,y:7},{x:-2,y:7}])
  assert.ok(drawing(formula).view.yMax>7)
  assert.deepEqual(compile('if(x^2<4,1,-1)').boundaries,[])
  assert.deepEqual(compile('if(x=1+2,1,-1)').boundaries,[])
})

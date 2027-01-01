import test from 'node:test'
import assert from 'node:assert/strict'
import { labs } from '../src/experiments/index.ts'
import { drawing } from '../src/plot/drawing.ts'
import { validSnapshot } from '../src/plot/snapshots.ts'
import { parseRecords } from '../src/records.ts'
import { classroom, readShare, shareUrl } from '../src/share.ts'

const normal={lab:'normal',params:{mu:0,sigma:2,a:-1,b:1},reference:{mu:0,sigma:1,a:-1,b:1}}
const plot={lab:'plot',formula:'if(x≤0,π+sin(x),√(x))',params:drawing('sin(x)').view,pinned:'cos(x) + x',probe:0}
const limit={lab:'limit',formula:'if(x=0,2,sin(x)/x)',params:{a:0,h:.01},radius:.05}

test('课堂分享 · 五个实验和自由绘图在链接与离线片段中往返一致',()=>{
  const states=labs.map(lab=>({lab:lab.id,params:lab.initial,reference:lab.initial}))
  for (const s of [...states,normal,plot,limit,
    {lab:'derivative',formula:'1/(x-.3)',params:{x:.1,h:.2},reference:{x:1.22,h:.5}},
    {lab:'integral',formula:'2x+sin(2πx)',params:{a:-1.11,b:2.22,n:32}},
    {lab:'plot',params:{xMin:1e22,xMax:2e22,yMin:-3e-8,yMax:3e-8},formula:'x*1e-30',probe:1.2e22},
  ]) {
    const url=shareUrl(s)
    assert.ok(url.startsWith(classroom+'#'))
    assert.deepEqual(readShare(url),s)
    assert.deepEqual(readShare(new URL(url).hash),s)
    assert.deepEqual(readShare('  '+url+'\n'),s)
  }
  assert.equal(shareUrl(normal),classroom+'#normal?v=1&p=0,2,-1,1&r=0,1,-1,1')
})

test('课堂分享 · 只携带本次实验设置，不携带记录标识、时间或无关字段',()=>{
  const url=shareUrl({...plot,createdAt:114355,id:'local-id',extra:'private',params:{...plot.params}})
  assert.equal(url,shareUrl(plot))
  assert.equal(new URL(url).search,'')
  assert.doesNotMatch(url,/local-id|114355|private|file:|[^\x20-\x7e]/)
  assert.deepEqual(readShare(url),plot)
})

test('课堂分享 · 拒绝未知版本、重复字段、非法来源和不完整参数',()=>{
  const valid=shareUrl(normal)
  for (const value of ['', '#limit','#home?v=1&p=0',valid.replace('v=1','v=2'),
    valid+'&v=1',valid+'&r=1,2,3,4',valid+'&redirect=evil',valid+'#plot',
    valid.replace('p=0,','p=,'),valid.replace('p=0','p=0,0'),
    valid.replace('p=0','p=0x1'),valid.replace('p=0','p=NaN'),valid.replace('p=0','p=1e309'),
    valid.replace('r=0,1','r=1,0'),valid.replace('r=0,1','r=1'),
    'https://example.invalid/'+new URL(valid).hash, valid.replace('https','http'),
    valid+'&'+'a'.repeat(6000),'#__proto__?v=1&p=0',
    '#plot?v=1&p=0,1,0,9&f=sin%ZZ','#limit?v=1&p=0,1&f=window.alert(1)',
    '#integral?v=1&p=0,1,2.5','#plot?v=1&p=2,1,0,9&f=x',
  ]) assert.equal(readShare(value),null,value.slice(0,120))
})

test('课堂分享 · 拒绝不属于该实验的选项、失效的局部放大和越界对照',()=>{
  for (const value of [
    shareUrl(normal)+'&g=x',shareUrl(normal)+'&x=1',shareUrl(normal)+'&f=x',
    shareUrl(plot)+'&r=0,1,2,3',shareUrl(plot)+'&z=1',
    shareUrl(limit)+'&r=1,1',shareUrl(limit).replace('z=0.05','z=0.01'),
    shareUrl(limit).replace('z=0.05','z=9'),shareUrl(plot).replace('x=0','x='),
    '#derivative?v=1&p=0.5,1&r=3,1','#plot?v=1&p=0,1,0,1&f=x&g=alert(x)',
    '#limit?v=1&p=0.5&z=1','#limit?v=1&p=0.5&f=',
  ]) assert.equal(readShare(value),null,value)
  assert.throws(()=>shareUrl({...normal,reference:{...normal.reference,b:-3}}))
})

test('课堂分享 · 新旧本地记录混合，损坏的附加字段仅影响单条记录',()=>{
  const old={lab:'limit',params:{h:.1},id:'a',createdAt:123}
  const records=[normal,limit,plot].map((s,i)=>({...s,id:String(i),createdAt:1000-i}))
  const invalid=[{...normal,reference:[]},{...normal,reference:{mu:1}},{...plot,pinned:'bad()'},
    {...plot,probe:null},{...limit,radius:0},{...normal,pinned:1},{...limit,radius:'1'}]
  const input=[old,...records,...invalid.map(s=>({...s,id:'bad',createdAt:2000}))]
  assert.deepEqual(parseRecords(JSON.stringify(input),validSnapshot),{items:[...records,old],invalid:true})
})

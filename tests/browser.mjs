import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

const channels = process.env.BROWSER_CHANNEL ? [process.env.BROWSER_CHANNEL] : ['chrome','msedge','shell']
let browser
for (const channel of channels) {
  try {
    browser = await chromium.launch({ channel: channel === 'shell' ? undefined : channel, headless: true })
    break
  } catch (error) {
    if (channel === channels.at(-1)) throw error
  }
}

try {
  console.log('浏览器内核版本', browser.version())
  const page = await browser.newPage({ offline: true, viewport: { width: 1366, height: 800 } })
  const errors = []
  const remote = []
  page.on('pageerror', e=>errors.push(e.message))
  page.on('request', req=>{ if (/^https?:/.test(req.url())) remote.push(req.url()) })
  page.setDefaultTimeout(4500)
  const url = pathToFileURL('dist/index.html').href
  await page.goto(url)
  const by = selector => page.locator(selector)
  const button = name => page.getByRole('button', { name, exact: true })
  const result = () => by('.readout strong').innerText()
  const labs = ['normal', 'limit', 'derivative', 'integral', 'lissajous']
  const active = id => by('.app[data-lab="' + id + '"]').waitFor()
  const topic = async id => {
    if (!await by('.home').isVisible()) await button('实验目录').click()
    await by('.topic[data-lab="' + id + '"]').click()
    await active(id)
  }
  const checkWidth = async (width, id) => {
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),
      '横向溢出 ' + id + ' ' + width)
  }
  const field = async (key, text) => {
    const el = by('#field-' + key)
    await el.fill(text)
    await el.press('Enter')
  }

  await active('home')
  assert.equal(await by('.home .topic').count(), labs.length)
  await button('微积分').click()
  assert.equal(await by('.topic').count(),3)
  await button('列表视图').click()
  await by('.as-list').waitFor()
  await button('全部').click()
  await button('网格视图').click()
  await button('5 : 4').click()
  await by('.launch').click()
  await active('lissajous')
  assert.equal(await by('#field-fx').inputValue(),'5')
  assert.equal(await by('#field-fy').inputValue(),'4')
  await by('.scope-wave svg').first().click()
  await button('播放轨迹').waitFor()
  const time = by('.scope-player input')
  assert.ok(Math.abs(Number(await time.inputValue())-500)<10)
  await time.press('Home')
  await time.press('ArrowRight')
  assert.equal(await time.inputValue(),'1')
  const rect = await by('.scope-xy').boundingBox()
  await page.mouse.move(rect.x+rect.width/2,rect.y+rect.height/2)
  await page.mouse.down()
  await page.mouse.move(rect.x+rect.width/2+40,rect.y+rect.height/2)
  await page.mouse.up()
  assert.ok(Number(await by('#field-phase').inputValue())>12)
  console.log('✓ 筛选、列表、预览参数带入、点击波形、键盘单步、拖动初相')
  await button('重置').click()
  assert.equal(await result(), '1 s')
  await field('fx','0')
  await by('[role=alert]').waitFor()
  assert.equal(await by('#field-fx').inputValue(), '3')
  await field('phase','360')
  assert.equal(await by('#field-phase').inputValue(), '360')
  await field('phase','361')
  await by('[role=alert]').waitFor()
  assert.equal(await by('#field-phase').inputValue(), '360')
  await button('重置').click()
  assert.equal(await by('#field-phase').inputValue(), '12')
  console.log('✓ 首屏进入利萨如图形、频率和相位边界、重置')

  await topic('normal')
  assert.equal(await result(), '68.27%')
  const handle = by('.handle .halo').first()
  const center = await handle.boundingBox()
  const x = center.x + center.width / 2, y = center.y + center.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x - 90, y, { steps: 8 })
  await page.mouse.up()
  assert.ok(parseFloat(await result()) > 68.27)
  await button('重置').click()
  await field('sigma','0')
  assert.match(await by('[role=alert]').innerText(), /标准差/)
  assert.equal(await result(),'68.27%')
  await field('sigma','2')
  assert.equal(await result(),'38.29%')
  await button('减小').click()
  assert.match(await by('.feedback').innerText(),/回答正确/)
  await button('保存实验').click()
  console.log('✓ 离线打开、图上拖动、重置、输入校验和答题')

  await page.reload()
  await topic('derivative')
  await button('实验记录').click()
  await button('恢复').click()
  assert.equal(await result(),'38.29%')
  await button('实验记录').click()
  await button('删除正态分布记录').click()
  await button('确认删除').click()
  assert.ok(await by('.empty').isVisible())
  await button('关闭').click()
  await button('使用指南').click()
  await page.keyboard.press('Escape')
  assert.equal(await by('dialog[open]').count(),0)
  console.log('✓ 刷新后跨主题恢复记录、确认删除、关闭指南')

  await topic('limit')
  await by('.graph').focus()
  await by('.graph').press('ArrowLeft')
  await by('.graph').press('ArrowRight')
  assert.match(await by('.probe').textContent(),/原式无定义/)
  await by('.graph').press('Escape')
  assert.equal(await by('.probe').count(),0)
  const tasks = {
    normal:['68.27%','38.29%','68.27%'],
    limit:['0.841471','0.998334','0.999983'],
    derivative:['2','1.5','1.01'],
    integral:['2.65625','2.66406','2.66602'],
    lissajous:['1 s','1 s','1/2 s'],
  }
  for (const id of labs) {
    await by('select').selectOption(id)
    await active(id)
    await button('实验引导').click()
    for (const [index,expected] of tasks[id].entries()) {
      if (index>0) await button('下一步').click()
      if (await button('载入这一步').isVisible()) await button('载入这一步').click()
      assert.match(await by('.guide-step').innerText(), /参数已匹配/)
      assert.equal(await result(),expected)
    }
    await button('结束引导').click()
    await button('重置').click()
  }
  console.log('✓ 极限原点读数、键盘操作、选择器切换、15 个引导步骤与实际数值')

  const answers = {
    normal: '99.73%', limit: '0.999983', derivative: '1.01', integral: '2.66602', lissajous: '1/2 s',
  }
  for (const id of labs) {
    await topic(id)
    const initial = await result()
    await button('固定对照').click()
    await by('.comparison').waitFor()
    await by('.presets button').last().click()
    assert.equal(await result(),answers[id])
    await button('恢复对照').click()
    assert.equal(await result(),initial)
    await button('清除对照').click()
    await by('.comparison').waitFor({ state: 'hidden' })
    await by('.presets button').last().click()
    await button(id==='lissajous'?'扫描初相':'动态演示').click()
    if (id === 'lissajous') {
      // 扫描相位不会改变运动周期。
      await page.waitForFunction(()=>document.querySelector('#field-phase').value !== '12')
      assert.equal(await result(), '1/2 s')
    } else {
      await page.waitForFunction(expected=>document.querySelector('.readout strong').textContent!==expected,answers[id])
    }
    await button('停止演示').click()
    await button('重置').click()
  }
  console.log('✓ 五组固定对照、快捷示例、恢复与清除、动态演示和手动停止')
  await topic('integral')
  await field('n','2.0000001')
  assert.match(await by('[role=alert]').innerText(), /整数/)
  assert.equal(await result(), '2.65625')
  console.log('✓ 拒绝非整数矩形数量，保留有效结果')

  for (const width of [320,390,768,1024,1440]) {
    await page.setViewportSize({width, height:800})
    await page.goto(url)
    await active('home')
    await checkWidth(width, 'home')
    await button('自由绘图').click()
    await active('plot')
    await checkWidth(width, 'plot')
    assert.ok((await by('.paper svg[role=img]').boundingBox()).height>200)
    for (const id of labs) {
      await page.goto(url + '#' + id)
      await active(id)
      await checkWidth(width, id)
      const plot = by(id === 'lissajous' ? '.scope-xy' : '.graph')
      assert.ok((await plot.boundingBox()).height>150, '图形过小 ' + id + ' ' + width)
    }
  }
  console.log('✓ 5 个视口宽度 × 首页、自由绘图和 5 个主题无页面横向溢出')
  for (const id of labs) {
    await topic(id)
    assert.equal(new URL(page.url()).hash, '#' + id)
    await page.reload()
    await active(id)
  }
  const mobile = await browser.newPage({ offline:true, hasTouch:true, reducedMotion:'reduce', viewport:{width:390,height:844} })
  mobile.setDefaultTimeout(4500)
  mobile.on('pageerror',e=>errors.push(e.message))
  await mobile.goto(url)
  await mobile.getByRole('button',{name:'播放轨迹'}).waitFor()
  await mobile.locator('.launch').tap()
  await mobile.getByRole('button',{name:'播放轨迹'}).waitFor()
  await mobile.locator('.scope-wave svg').last().tap()
  assert.ok(Math.abs(Number(await mobile.locator('.scope-player input').inputValue())-500)<18)
  await mobile.getByRole('button',{name:'圆',exact:true}).tap()
  assert.equal(await mobile.locator('#field-phase').inputValue(),'90')
  await mobile.locator('.plot-nav').tap()
  await mobile.getByRole('button',{name:'反比例函数 1/x'}).tap()
  assert.equal(await mobile.locator('.plot-reader output').innerText(),'无定义')
  await mobile.locator('.paper > svg').tap({position:{x:80,y:140}})
  assert.ok(Number(await mobile.locator('.plot-reader output').innerText())<0)
  await mobile.close()
  console.log('✓ 触屏模拟、减少动态偏好、取样和触屏预设')
  await page.goto(url + '#missing')
  await active('home')
  console.log('✓ 五个主题的链接刷新后仍可直达，无效主题回到首页')

  await button('自由绘图').click()
  const formula = page.getByRole('textbox',{name:'函数表达式'})
  const draw = async source => {
    await formula.fill(source)
    await formula.press('Enter')
  }
  const path = () => by('.primary-path').getAttribute('d')
  assert.equal(await by('.function-examples button').count(),12)
  await button('复合函数 sin(x)/x').click()
  await by('.open-point').waitFor()
  assert.equal(await by('.plot-reader output').innerText(),'无定义')
  await button('正弦函数 sin(x)').click()
  await button('固定对照').click()
  await button('余弦函数 cos(x)').click()
  await by('.fixed-path').waitFor()
  assert.equal(await by('.plot-reader output').innerText(),'1')
  await button('清除对照').click()
  await draw('f(x) = sin(2x)+x')
  const drawn = await path()
  assert.match(drawn,/^M.+L/)
  await draw('sin(')
  await by('.formula-error').waitFor()
  assert.ok(await button('研究导数').isDisabled())
  assert.ok(await button('保存实验').isDisabled())
  assert.equal(await path(),drawn)
  await formula.press('Escape')
  assert.equal(await formula.inputValue(),'sin(2x)+x')
  await button('放大').click()
  assert.notEqual(await path(),drawn)
  await button('重置视图').click()
  assert.equal(await path(),drawn)
  await button('坐标范围').click()
  await by('input[name=xMin]').fill('9')
  await button('应用范围').click()
  await by('dialog .formula-error').waitFor()
  await by('input[name=xMin]').fill('-2')
  await by('input[name=xMax]').fill('2')
  await button('应用范围').click()
  const savedPath = await path()
  assert.notEqual(savedPath,drawn)
  await button('保存实验').click()
  await page.reload()
  await active('plot')
  await button('实验记录').click()
  await by('.entry[data-lab=plot] .secondary').click()
  assert.equal(await formula.inputValue(),'sin(2x)+x')
  await page.waitForFunction(d=>document.querySelector('.primary-path')?.getAttribute('d')===d,savedPath)
  console.log('✓ 切换预设、公式校验、固定对照、缩放、范围校验与刷新后恢复公式和视图')

  await button('研究导数').click()
  await active('derivative')
  await field('x','0')
  assert.match(await by('.equation').innerText(),/≈ 3$/)
  await button('切换函数').click()
  await button('绝对值函数 abs(x)').click()
  await field('x','0')
  assert.equal(await result(),'1')
  assert.equal(await by('.tangent').count(),0)
  assert.match(await by('.formula-error').innerText(),/不可导/)
  await button('切换函数').click()
  await draw('-2x')
  assert.equal(await result(),'-2')
  await button('带入自由绘图').click()
  assert.equal(await formula.inputValue(),'-2x')
  await button('研究定积分').click()
  await active('integral')
  assert.equal(await result(),'-4')
  assert.equal(await by('.midpoint-bar[fill="#168584"]').count(),8)
  await button('切换函数').click()
  await button('反比例函数 1/x').click()
  await field('a','-1')
  assert.equal(await result(),'—')
  assert.equal(await by('.midpoint-bar').count(),0)
  assert.match(await by('.formula-error').innerText(),/反常积分/)
  await button('返回 x² 示例').click()
  assert.equal(await result(),'2.65625')
  await button('实验引导').click()
  await by('.guide-step').waitFor()
  console.log('✓ 跨页面带入、任意公式重算、尖点无切线、负值矩形、跨极点提示与返回原示例')

  await page.evaluate(()=>localStorage.setItem('funclab.records.v1', '{invalid'))
  await page.reload()
  assert.match(await by('.warning').innerText(),/跳过/)
  await page.addInitScript(()=>Object.defineProperty(window, 'localStorage', {get() {throw Error('disabled')}}))
  await page.reload()
  await topic('lissajous')
  await button('保存实验').click()
  await button('实验记录').click()
  assert.equal(await by('.entry').count(),1)
  assert.match(await by('dialog .warning').innerText(), /无法在刷新后保留/)
  assert.deepEqual(remote,[])
  assert.deepEqual(errors,[])
  console.log('✓ 损坏数据与存储不可用时正常降级，未请求远程资源，无脚本异常')
} finally {
  await browser.close()
}

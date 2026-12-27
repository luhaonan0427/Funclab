import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

const channels = process.env.BROWSER_CHANNEL ? [process.env.BROWSER_CHANNEL] : ['chrome','msedge','chromium']
let browser
for (const channel of channels) {
  try {
    browser = await chromium.launch({ channel, headless: true })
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
  await page.goto(pathToFileURL('dist/index.html').href)
  const by = selector => page.locator(selector)
  const button = name => page.getByRole('button', { name, exact: true })
  const result = () => by('.readout strong').innerText()
  const topic = index => by('.topic').nth(index).click()
  const field = async (key, text) => {
    const el = by('#field-' + key)
    await el.fill(text)
    await el.press('Enter')
  }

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
  await topic(2)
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

  const answers = ['99.73%', '0.999983', '1.01', '2.66602']
  for (let i=0; i<4; i++) {
    await topic(i)
    await by('.presets button').last().click()
    assert.equal(await result(),answers[i])
    await button('动态演示').click()
    await page.waitForFunction(expected=>document.querySelector('.readout strong').textContent!==expected,answers[i])
    await button('停止演示').click()
    await button('重置').click()
  }
  console.log('✓ 四组快捷示例、动态演示和手动停止')
  await field('n','2.0000001')
  assert.match(await by('[role=alert]').innerText(), /整数/)
  assert.equal(await result(), '2.65625')
  console.log('✓ 拒绝非整数矩形数量，保留有效结果')

  for (const width of [320,390,768,1024,1440]) {
    await page.setViewportSize({width, height:800})
    for (let i=0; i<4; i++) {
      await topic(i)
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth), '横向溢出 '+width)
      assert.ok((await by('.graph').boundingBox()).height>150)
    }
  }
  console.log('✓ 5 个视口宽度 × 4 个主题无页面横向溢出')
  for (const [i, id] of ['normal','limit','derivative','integral'].entries()) {
    await topic(i)
    assert.equal(new URL(page.url()).hash, '#' + id)
    await page.reload()
    assert.equal(await by('.topic[aria-pressed=true]').getAttribute('data-lab'),id)
  }
  await page.goto(pathToFileURL('dist/index.html').href + '#missing')
  await page.waitForSelector('.topic[data-lab=normal][aria-pressed=true]')
  console.log('✓ 四个主题的链接刷新后仍可直达，无效主题回到正态分布')
  await page.evaluate(()=>localStorage.setItem('funclab.records.v1', '{invalid'))
  await page.reload()
  assert.match(await by('.warning').innerText(),/跳过/)
  await page.addInitScript(()=>Object.defineProperty(window, 'localStorage', {get() {throw Error('disabled')}}))
  await page.reload()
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

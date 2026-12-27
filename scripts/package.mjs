import { execFileSync } from 'node:child_process'
import { mkdirSync, existsSync } from 'node:fs'

const parts = process.argv.slice(2).map(v => v.trim())
const invalid = parts.some(value => !value || /[\\/:*?"<>|\x00-\x1F]/.test(value))
if (invalid || (parts.length && parts.length !== 3)) {
  console.error('用法：npm run package -- 组号 组名 项目名称。省略全部参数可生成预览包。')
  process.exit(1)
}

const dirty = execFileSync('git', ['status', '--porcelain'], { encoding:'utf8' })
if (dirty.trim()) {
  console.error('打包读取 Git 最新提交。请先核对工作区并提交需要交付的改动，以免源码与运行副本不一致。')
  process.exit(1)
}
mkdirSync('artifacts', { recursive:true })
const name = parts.length ? parts.join('_') : 'FuncLab-preview'
const output = 'artifacts/' + name + '.zip'
if (existsSync(output) && parts.length) {
  console.error('同名交付包已存在，请先将上一版另存。')
  process.exit(1)
}
// Only committed sources and the two freshly built outputs belong in the archive.
execFileSync('git', ['archive','--format=zip', '--output=' + output,
  '--prefix=dist/', '--add-file=dist/index.html', '--add-file=dist/THIRD_PARTY_NOTICES.txt',
  '--prefix=', 'HEAD'], { stdio:'inherit' })
console.log('已生成 ' + output)

// Keep the runtime licenses with the offline demo, including when copied alone.
import { readFile, writeFile } from 'node:fs/promises'

const notices = []
for (const pkg of ['react', 'react-dom', 'scheduler', 'qrcode-generator']) {
  const dir = 'node_modules/' + pkg
  const info = JSON.parse(await readFile(dir + '/package.json', 'utf8'))
  // qrcode-generator ships its copyright in dist/qrcode.mjs without a LICENSE file.
  const license = await readFile(pkg==='qrcode-generator'?'docs/licenses/qrcode-generator.txt':dir+'/LICENSE', 'utf8')
  notices.push(pkg + ' ' + info.version + ' (' + info.license + ')\n' + license)
}
const html = await readFile('dist/index.html', 'utf8')
const text = notices.join('\n\n')
await writeFile('dist/index.html', html + '\n<!--\n' + text.replaceAll('--', '—') + '\n-->\n')
await writeFile('dist/THIRD_PARTY_NOTICES.txt', text)

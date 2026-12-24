// Run from the demo worktree: node scripts/stable-demo.js
import { execFileSync } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const examples = {
  '001': ['void','Первая книга','Прокрутите страницу и нажмите на знак со стрелкой.'],
  '002': ['entropy','Русла между строк','Найдите знак в скобках и откройте развилку.'],
  '003': ['entropy','Кольца письма','Прокрутите до середины и выберите знак в кольцах.'],
  '004': ['c5a6e1c3d48d','Глубина маршрута','Раскройте секцию и вернитесь по обратной стрелке.'],
  '005': ['monolith','Печать ветви','Нажмите на печать и проследите, где она окажется.'],
  '006': ['void','Зеркальные подвесы','Подвигайте указателем или прокрутите страницу, чтобы сместить блик.'],
  '007': ['4d8eb02949f1','Послойный оттиск','Выберите знак и посмотрите, как проступает следующий лист.'],
  '008': ['abyss','Росчерк пера','Нажмите на глазок в складке, чтобы раскрыть следующий лист.']
}

const git = (...args) => execFileSync('git', args, { encoding:'utf8' }).trim()
const archive = resolve(git('rev-parse', '--git-common-dir'), '../.delivery/releases')
const tags = git('tag', '--list', '--sort=version:refname', 'checkpoint/[0-9]*')
if (!tags) throw Error('No Stable checkpoints found')
const releases = []
for (const tag of tags.split('\n')) {
  const number = tag.split('/')[1]
  const dir = `${archive}/${number}`
  const manifest = JSON.parse(await readFile(`${dir}/manifest.json`, 'utf8'))
  const site = await readFile(`${dir}/site/index.html`, 'utf8')
  if (manifest.action !== 'ship' || manifest.number !== number || manifest.head !== git('rev-parse', `${tag}^{commit}`)
      || !site.includes(`<small>v${number}</small>`)) throw Error(`Stable mismatch: ${tag}`)
  const [example,title,hint] = examples[number] || ['abyss','Новый выпуск',manifest.summary]
  releases.push({ number, site, example, title, hint })
}
const template = await readFile('scripts/stable-demo.html', 'utf8')
const data = JSON.stringify(releases).replaceAll('<', '\\u003c')
await mkdir('.delivery/demo', {recursive:true})
await writeFile('.delivery/demo/index.html', template.replace('RELEASES', () => data))
console.log(`${releases.length} Stable → ${resolve('.delivery/demo/index.html')}`)

import { build } from 'esbuild'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'

const [, , out, version = 'dev'] = process.argv

async function bundle(entry, define = {}, globalName) {
  const result = await build({
    entryPoints: [`src/${entry}.js`], bundle: true, minify: true,
    write: false, define, globalName, loader: { '.css':'text' }, legalComments: 'inline', target: 'es2020'
  })
  return result.outputFiles[0].text
}

async function render() {
  const plates=['ink','tide','rings','folds','seal','mobiles','press','quill',
    'folio','folio','relief','passage','print','print','works','exposure']
  const readers=Array.from({length:19},(_,i)=>`v${17+i}/reader`)
  const [images,editions]=await Promise.all([
    Promise.all(plates.map((file,i)=>bundle(`v${String(i+1).padStart(2,'0')}/${file}`,{},'matrix'))),
    Promise.all(readers.map(file=>bundle(file)))
  ])
  const app = await bundle('app', { PLATES: JSON.stringify(images), READERS: JSON.stringify(editions) })
  const html = await readFile('src/index.html', 'utf8')
  const license = await readFile('node_modules/fflate/LICENSE', 'utf8')
  return html.replace('BUILD', version).replace('SCRIPT', () => `/*! fflate: ${license} */\n${app}`)
}

if (out) {
  await mkdir(out, { recursive: true })
  await writeFile(`${out}/index.html`, await render())
} else {
  createServer(async (req, res) => {
    try {
      const page = await render()
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
      res.end(page)
    } catch (error) {
      res.writeHead(500).end(String(error))
    }
  }).listen(5174, '127.0.0.1')
}

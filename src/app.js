import { strToU8, zipSync } from 'fflate'
import { compose, filename } from './score.js'

const form = document.querySelector('form')
const field = document.querySelector('input')
const main = document.querySelector('main')
const frame = document.querySelector('iframe')
const [random, generate, download, back] = document.querySelectorAll('button')
let pages, lastSeed

function documents(seed) {
  const book = compose(seed)
  const code = `const book=${JSON.stringify(book)};${READER}`
  const files = Object.fromEntries(book.pages.map((_, i) => [filename(i), `<!doctype html>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="icon" href="data:,">
<style>
body{margin:0;height:${book.pages[i].flow.length*100}vh;background:${book.paper};scrollbar-width:none}
html{scrollbar-width:none}::-webkit-scrollbar{display:none}
canvas,nav{position:fixed;inset:0;width:100%;height:100%}
a{position:absolute;display:block;touch-action:manipulation;outline:none}
</style>
<body data-page="${i}"><canvas></canvas><nav></nav><script src="work.js"></script>`]))
  files['work.js'] = code
  return files
}

function open(seed) {
  generate.disabled = random.disabled = true
  form.querySelector('output').value = ''
  try {
    const next = documents(seed)
    frame.srcdoc = next['index.html'].replace(' src="work.js">',()=>`>${next['work.js']}`)
    pages = next
    field.value = lastSeed = seed
    main.hidden = false
    form.hidden = true
  } catch {
    form.querySelector('output').value = 'Could not generate. Try another seed.'
    if (lastSeed) field.value = lastSeed
  } finally {
    generate.disabled = random.disabled = false
  }
}

random.onclick = () => open(crypto.randomUUID())
form.onsubmit = event => {
  event.preventDefault()
  open(field.value || crypto.randomUUID())
}
back.onclick = () => {
  main.hidden = true
  main.querySelector('output').value = ''
  form.hidden = false
  field.select()
  field.focus()
}
download.onclick = () => {
  download.disabled = true
  const error = main.querySelector('output')
  error.value = ''
  try {
    const files = Object.fromEntries(Object.entries(pages).map(([name, text]) => [name, strToU8(text)]))
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([zipSync(files)], { type: 'application/zip' }))
    link.download = 'site.zip'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 30000)
  } catch {
    error.value = 'Could not create ZIP. Please try again.'
  } finally {
    download.disabled = false
  }
}

import assert from 'node:assert/strict'
import { once } from 'node:events'
import { existsSync, lstatSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { unzipSync } from 'fflate'
import { chromium } from 'playwright'
import { PNG } from 'pngjs'
import { diversity } from './diversity.mjs'
import { filename } from '../src/base.js'
import { pairing } from '../src/score.js'

const [, , out, number, ...seeds] = process.argv
const version = `v${number}`
const wide = { width: 1280, height: 800 }
assert(seeds.length && seeds.every(seed => !seed.includes('/')), 'Missing or unsafe seeds')

// Only serve the built index or the files actually extracted from this download.
async function serve(dir, names, run) {
  assert(lstatSync(dir).isDirectory())
  for (const name of names) assert(lstatSync(join(dir, name)).isFile())
  const server = createServer((req, res) => {
    const file = req.url.replace(/^\/(sample\/)?/, '') || 'index.html'
    if (!names.includes(file)) return res.writeHead(404).end()
    res.writeHead(200, { 'Content-Type': file==='work.js' ? 'text/javascript' : 'text/html; charset=utf-8' }).end(readFileSync(join(dir, file)))
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  try {
    return await run(`http://127.0.0.1:${server.address().port}/`)
  } finally {
    server.close()
  }
}

async function visit(url, options, run) {
  const page = await browser.newPage({ viewport: wide, serviceWorkers: 'block', ...options })
  page.setDefaultTimeout(8000)
  const errors = []
  page.on('pageerror', error => errors.push(error.stack))
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
  page.on('requestfailed', req => errors.push(`${req.url()} ${req.failure().errorText}`))
  page.on('response', res => { if (res.status() >= 400) errors.push(`${res.status()} ${res.url()}`) })
  await page.context().route('**/*', route => {
    const target = route.request().url()
    if (target.startsWith(url)) return route.continue()
    errors.push(`Unexpected request: ${target}`)
    return route.abort()
  })
  await page.context().routeWebSocket('**/*', socket => {
    errors.push(`Unexpected socket: ${socket.url()}`)
    return socket.close()
  })
  try {
    if (options.isMobile) await page.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
        return kind.includes('webgl') ? null : get.call(this, kind, ...args)
      }
    })
    await page.goto(url)
    return await run(page)
  } finally {
    await page.close()
    if (errors.length) throw Error(`${url}\n${errors.join('\n')}`)
  }
}

const button = (page, name) => page.getByRole('button', { name, exact: true })
const input = page => page.locator('form input')
const preview = page => page.frameLocator('iframe')
const link = frame => frame.locator('a[href]').first()
const current = frame => frame.locator('body').getAttribute('data-page')
const text = async frame => (await frame.locator('body').innerText()).replace(/\s/g, '').toLowerCase()

const recipe = frame => frame.locator('body').evaluate(() => ({ version: book.version, plate: book.plate, pages: book.pages }))

// The reader is chosen by the publication, not by the shell build number.
const controls = {
  19:'button.ensemble', 20:'input.incidence', 21:'button.reverse', 22:'button.unfold',
  23:'button.wind', 24:'button.term', 25:'input.lens', 26:'button.signature',
  27:'button.resolve', 28:'button.keep', 29:'button.actor'
}
const controlSelector = edition => edition>=30 ? 'button.probe' : controls[edition]
const stateAttribute = edition => edition===22 || edition===24 ? 'aria-expanded' : 'aria-pressed'
const isRange = edition => edition===20 || edition===25

function readingControl(frame, edition) {
  const selector=controlSelector(edition)
  if (!selector) return null // 017 and 018 only have links and annotations.
  const keys=frame.locator(selector)
  return edition===23 || edition>=29 ? keys.last() : keys.first()
}

async function entry(page) {
  await input(page).waitFor()
  assert.equal(await text(page), 'pseudolithrandomgenerate')
  assert.equal(await page.locator('h1:visible').textContent(), 'Pseudolith')
  assert.equal(await page.locator('input:visible').count(), 1)
  assert.equal(await page.getByRole('button').count(), 2)
  assert.equal(await page.locator('iframe:visible').count(), 0)
  return input(page).inputValue()
}

async function generate(page, seed, action = 'Generate') {
  if (seed !== undefined) await input(page).fill(seed)
  const start = performance.now()
  if (action === 'Enter') await input(page).press('Enter')
  else await button(page, action).click()
  const frame = preview(page)
  await frame.locator('body[data-page="0"] canvas').first().waitFor()
  await frame.locator('body').evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  const paint = Math.round(performance.now() - start)
  const first=await frame.locator('a').evaluateAll(nodes=>nodes.findIndex(a=>{
    const r=a.getBoundingClientRect()
    return r.bottom>0 && r.top<innerHeight && a.contains(document.elementFromPoint(
      (r.left+r.right)/2,(Math.max(0,r.top)+Math.min(innerHeight,r.bottom))/2))
  }))
  assert(first>=0,'No accessible link on the first screen')
  assert.equal(await frame.locator('body').evaluate(()=>scrollY),0)
  console.log(`${seed ?? 'repeat'} ${action}: canvas + paint ${paint}ms, clickable ${Math.round(performance.now() - start)}ms`)
  assert.equal(await text(page), `${version}randomdownloadgoback`)
  assert.equal(await page.locator('header small:visible').innerText(), version)
  assert.equal(await text(frame), '')
  return frame
}

async function download(page) {
  const [file] = await Promise.all([page.waitForEvent('download'), button(page, 'Download').click()])
  const bytes = readFileSync(await file.path())
  const files = unzipSync(bytes)
  assert(files['work.js']?.length)
  const names = Object.keys(files).filter(name=>name!=='work.js')
  assert(names.length >= 24 && names.length <= 48 && names.includes('index.html'))
  assert(names.every(name => /^(index|p[1-9]\d*)\.html$/.test(name)), `Unexpected ZIP paths: ${names}`)
  console.log(`ZIP ${bytes.length} bytes, ${names.length} pages`)
  return files
}

function same(a, b) {
  assert.deepEqual(Object.keys(a).sort(), Object.keys(b).sort())
  for (const name in a) assert.equal(Buffer.compare(a[name], b[name]), 0, `Changed ${name}`)
}

async function random(page) {
  await entry(page)
  const frame = await generate(page, 'ignore this field', 'Random')
  await link(frame).click()
  await frame.locator('body[data-page]:not([data-page="0"]) canvas').first().waitFor()
  const id = await current(frame)
  const files = await download(page)
  assert.equal(await current(frame), id)
  await button(page, 'Go Back').click()
  const seed = await entry(page)
  assert(seed && seed !== 'ignore this field')
  console.log('Random seed:', seed)
  await generate(page)
  same(files, await download(page))

  await link(frame).click()
  await frame.locator('body[data-page]:not([data-page="0"]) canvas').first().waitFor()
  await generate(page, undefined, 'Random')
  const next = await download(page)
  assert(Buffer.compare(files['work.js'], next['work.js']), 'Header Random repeated the previous site')
  await button(page, 'Go Back').click()
  const nextSeed = await entry(page)
  assert(nextSeed && nextSeed !== seed)
  await generate(page)
  same(next, await download(page))
  await button(page, 'Go Back').click()
  await generate(page, '')
  await button(page, 'Go Back').click()
  assert(await entry(page), 'Empty Generate did not record a seed')
}

// These are coverage cases, separate from the blind samples and contact sheets.
async function collection(page) {
  const editions=new Set(),plates=new Set()
  for(let i=0;i<5000 && editions.size<19;i++) {
    const seed=`sample/${i}`,{version,plate}=pairing(seed)
    if(editions.has(version) || plate!==version%16+1)continue
    const frame=await generate(page,seed)
    const result=await recipe(frame)
    assert.equal(result.version,version)
    assert.equal(result.plate,plate)
    editions.add(version);plates.add(plate)
    const image=frame.locator('article.body figure a.image').first()
    await image.scrollIntoViewIfNeeded()
    const target=await image.getAttribute('data-target')
    await image.press('Enter')
    await frame.locator(`body[data-page="${target}"] main`).waitFor()
    await button(page,'Go Back').click()
  }
  assert.equal(plates.size,16)
  assert.equal(editions.size,19)
  console.log('All 35 sources: 16 plates and 19 publications covered by 19 browser cases')
}

async function isolatedHistory(page) {
  const seed='6b0540c1cb3a'
  const first=await generate(page,seed)
  const {pages}=await recipe(first)
  const paths=[[0]]
  const visited=new Set([0])
  for (const path of paths) {
    if (path.length===7) break
    for (const id of pages[path.at(-1)].links) if (!visited.has(id)) {
      paths.push([...path,id]);visited.add(id)
    }
  }
  const six=paths.find(p=>p.length===7)
  assert(six)
  for (const id of six.slice(1)) {
    await first.locator(`a[href="${filename(id)}"]`).first().click()
    await first.locator(`body[data-page="${id}"]`).waitFor()
  }
  await button(page, 'Go Back').click()
  const second = await generate(page, 'entropy')
  await page.evaluate(() => history.back())
  await page.waitForTimeout(250)
  assert.equal(await current(second),'0','Old history leaked into the next work')
  const next=await link(second).getAttribute('data-target')
  await link(second).click()
  await second.locator(`body[data-page="${next}"]`).waitFor()
  await page.evaluate(() => history.back())
  await second.locator('body[data-page="0"]').waitFor()
  console.log('Back after switching from a six-level route to another work OK')
}

async function replay(page) {
  const a = 'Край <b id="probe">&</b> \u{1f310}'
  const results = []
  for (const seed of [a, 'other seed', a.normalize('NFC')]) {
    await generate(page, seed, 'Enter')
    assert.equal(await page.locator('#probe').count(), 0)
    const files = await download(page)
    for (const bytes of Object.values(files)) assert(!Buffer.from(bytes).includes(seed), 'Seed leaked into ZIP')
    results.push(files)
    await button(page, 'Go Back').click()
    assert.equal((await entry(page)).normalize('NFC'), seed.normalize('NFC'))
  }
  same(results[0], results[2])
  assert(Buffer.compare(results[0]['work.js'], results[1]['work.js']), 'B repeated A')
}

async function checkTargets(frame) {
  const usable = await frame.locator('a,button,input,summary').evaluateAll(nodes => {
    const boxes = nodes.map(a => a.getBoundingClientRect())
    if ([...document.querySelectorAll('h2')].some(title=>title.offsetWidth<44)) return false
    const height=document.body.scrollHeight
    return height>innerHeight*2 && !document.querySelector('nav,[data-fork],[data-last-stop]') &&
      nodes.every(a=>a.getAttribute('aria-label')?.trim() && (['relative','static'].includes(getComputedStyle(a).position) ||
        book.version===19 && a.matches('button.ensemble') && getComputedStyle(a).position==='absolute')) &&
      boxes.every((b,i) => b.width>=44 && b.height>=44 && b.left>=-.1 && b.top+scrollY>=-.1 &&
        b.right<=innerWidth+.1 && b.bottom+scrollY<=height+.5 && boxes.every((c,j) => i===j ||
          c.right<=b.left || c.left>=b.right || c.bottom<=b.top || c.top>=b.bottom))
  })
  assert(usable, 'Clipped, overlapping or too small links')
}

async function artwork(page, id) {
  await page.locator(`body[data-page="${id}"] canvas`).first().waitFor()
  assert.equal(await text(page), '')
  const selector=controlSelector(await page.evaluate(()=>book.version))
  const forbidden=selector ? `:is(input,button):not(${selector})` : 'input,button'
  assert.equal(await page.locator(`header, iframe, form, ${forbidden}`).count(), 0)
  assert.equal(await page.locator('a:not([href])').count(), 0)
  await link(page).waitFor()
  if (id!=='0') assert(await page.locator('a.back').evaluate(a=>{
    const r=a.getBoundingClientRect()
    return r.bottom<=0 || a.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))
  }),'The panel blocked the return link')
  await checkTargets(page)
}

async function routes(page, url, names, id, { version: edition, pages }) {
  assert.deepEqual(new Set(names),new Set(pages.map((_,i)=>filename(i))),'ZIP page list differs from preview')
  await artwork(page, '0')
  await page.locator(`a[href="p${id}.html"]`).first().press('Enter')
  await page.waitForURL(`${url}p${id}.html`)
  await artwork(page, id)
  await page.reload()
  await artwork(page, id)
  await page.goBack()
  await artwork(page, '0')
  await page.goForward()
  await artwork(page, id)

  const graph = new Map()
  const reachable = new Set(['index.html'])
  const distance = new Map([['index.html',0]])
  for (const name of reachable) {
    await page.goto(url + name)
    const index=name==='index.html' ? '0' : name.slice(1,-5)
    await artwork(page,index)
    const links = await page.locator('a').evaluateAll(nodes=>[...new Set(nodes.map(a=>a.getAttribute('href')))])
    assert(links.length>=3 && links.length<=6, `Wrong number of destinations on ${name}`)
    assert.deepEqual(new Set(links),new Set(pages[index].links.map(filename)),`Wrong destinations on ${name}`)
    const control=readingControl(page,edition)
    if (control) {
      await control.evaluate(key=>{
        if (key.type!=='range') return key.click()
        key.value=key.max
        key.dispatchEvent(new Event('input',{bubbles:true}))
      })
      await checkTargets(page)
      const other=await page.locator('a').evaluateAll(nodes=>nodes.map(a=>a.getAttribute('href')))
      assert.deepEqual(new Set(other),new Set(links),'Changing readings changed the destinations')
    }
    for (const target of links) {
      assert(names.includes(target), `${name} -> ${target}`)
      if (!reachable.has(target)) distance.set(target,distance.get(name)+1)
      reachable.add(target)
    }
    graph.set(name, links)
  }
  assert.deepEqual(reachable, new Set(names), 'Unreachable pages')
  const returning = new Set(['index.html'])
  for (const to of returning) for (const [from, links] of graph) if (links.includes(to)) returning.add(from)
  assert.deepEqual(returning, reachable, 'No route back')

  // Check real shortest distances including shortcuts, then walk both ways.
  const deepest = names.reduce((a,b)=>distance.get(a)>distance.get(b) ? a : b)
  const depth = distance.get(deepest)
  assert(depth>=9 && depth<=16, `${depth} steps to the farthest page`)
  const path = [deepest]
  while (path[0]!=='index.html') {
    const parent = graph.get(path[0])[0]
    assert.equal(distance.get(parent),distance.get(path[0])-1)
    path.unshift(parent)
  }
  await page.emulateMedia({ reducedMotion:'reduce' })
  await page.goto(url)
  let middle
  for (const [i,name] of path.entries()) {
    if (!i) continue
    await page.locator(`a[href="${name}"]`).first().click()
    await page.waitForURL(url+name)
    if (i===Math.floor(depth/2)) middle = await page.screenshot()
  }
  await page.reload()
  await artwork(page, deepest.slice(1,-5))
  const far = await page.screenshot()
  await page.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight))
  await page.waitForTimeout(100)
  const bottom = await page.screenshot()
  assert(!middle.equals(far) && !far.equals(bottom))
  for (let i=depth;i>0;i--) {
    await page.locator('a[aria-label="Home"],a[aria-label^="Return to page"]').click()
    await page.waitForURL(url+path[i-1])
  }
  await artwork(page,'0')
  console.log(`Deepest shortest route: ${depth} steps to ${deepest}, scroll, reload and return OK`)
  return [middle,far,bottom]
}

async function touchReading(page, edition) {
  const control=readingControl(page,edition)
  if (!control) return
  if (isRange(edition)) {
    const surface=page.locator(edition===20 ? '.engraving' : '.habitat')
    await surface.scrollIntoViewIfNeeded()
    const box=await surface.boundingBox()
    const photo=()=>surface.evaluate(c=>new Promise(resolve=>requestAnimationFrame(()=>resolve(c.toDataURL()))))
    const first=await photo()
    await page.touchscreen.tap(box.x+box.width*(edition===20 ? .12 : .76),box.y+box.height*.5)
    const value=Number(await control.inputValue())
    if (edition===20) assert(Math.abs(value-120)<8)
    else assert(Math.abs(value-76)<=2 || Math.abs(value-24)<=2)
    assert.notEqual(await photo(),first,'The surface did not respond to touch')
  } else if (edition<29) {
    const state=stateAttribute(edition)
    const initial=edition===26
    assert.equal(await control.getAttribute(state),String(initial))
    await control.tap()
    assert.equal(await control.getAttribute(state),String(!initial))
    await checkTargets(page)
    await (edition===23 ? page.locator('button.wind').first() : control).tap()
    assert.equal(await control.getAttribute(state),String(initial))
  } else {
    const probes=page.locator(controlSelector(edition))
    assert.equal(await probes.count(),2)
    const excerpt=()=>page.locator('.line p canvas.word').evaluateAll(words=>words.map(c=>c.toDataURL()))
    const first=await excerpt()
    await control.tap()
    assert.equal(await control.getAttribute('aria-pressed'),'true')
    assert.notDeepEqual(await excerpt(),first,'Both readings gave the same text')
    await probes.first().tap()
    assert.equal(await control.getAttribute('aria-pressed'),'false')
    assert.deepEqual(await excerpt(),first,'The first reading changed')
    await control.tap()
  }
}

async function exported(files, id, viewport, book) {
  const dir = mkdtempSync(join(tmpdir(), 'site-'))
  try {
    for (const [name, bytes] of Object.entries(files)) writeFileSync(join(dir, name), bytes)
    const names = Object.keys(files)
    return await serve(dir, names, async url => {
      const phone = { viewport: { width: 360, height: viewport.height }, deviceScaleFactor: 2,
        isMobile: true, hasTouch: true, reducedMotion: 'reduce' }
      const [deep, portrait] = await Promise.all([
        visit(url, { viewport }, page => routes(page, url, names.filter(name=>name!=='work.js'), id, book)),
        visit(url + 'sample/', phone, async page => {
          await artwork(page, '0')
          const shot = await page.screenshot()
          await touchReading(page,book.version)
          const crossref = page.locator('p a').first()
          const chapter = await crossref.getAttribute('href')
          await crossref.tap()
          await artwork(page,chapter.slice(1,-5))
          assert.equal(page.url(),url+'sample/'+chapter)
          await page.goBack()
          await artwork(page,'0')
          if (book.version>=29) assert.equal(await readingControl(page,book.version).getAttribute('aria-pressed'),'true','ZIP Back lost the reading')
          const leaf = page.locator('article.body figure a.image').last()
          const dest = await leaf.getAttribute('href')
          await leaf.scrollIntoViewIfNeeded()
          await checkTargets(page)
          const tile = await leaf.boundingBox()
          assert(tile.width>60 && tile.height>60 && await page.evaluate(()=>scrollY>0))
          await leaf.tap()
          await artwork(page,dest.slice(1,-5))
          assert.equal(page.url(),url+'sample/'+dest)
          await page.goBack()
          await artwork(page,'0')
          await page.locator(`a[href="p${id}.html"]`).first().tap()
          await artwork(page,id)
          assert.equal(page.url(),`${url}sample/p${id}.html`)
          return shot
        })
      ])
      return [...deep,portrait]
    })
  } finally {
    rmSync(dir, { recursive: true })
  }
}

function sheet(seed, shots) {
  const pictures = shots.map(shot => PNG.sync.read(shot))
  const { width, height } = pictures[0]
  const result = new PNG({ width: width * 3 + pictures[9].width, height: height * 3 })
  pictures.forEach((pic, i) => {
    assert(pic.data.some((value, k) => value !== pic.data[k % 4]), `Blank frame ${i}`)
    assert(pic.data.every((v,k)=>k%4!==3 || v===255), `Transparent pixels in frame ${i}`)
    if (i===10) {
      for (let y=0;y<height/2;y++) for (let x=0;x<width/2;x++) {
        pic.data.copy(result.data,4*((y+2*height)*result.width+3*width+x),4*(2*y*width+2*x),4*(2*y*width+2*x+1))
      }
      return
    }
    const x = i === 9 ? 3 * width : (i % 3) * width
    PNG.bitblt(pic, result, 0, 0, pic.width, pic.height, x, i===9 ? 0 : Math.floor(i/3)*height)
  })
  writeFileSync(join(out, `${seed}.png`), PNG.sync.write(result, { deflateLevel: 4 }))
}

async function sample(page, seed) {
  console.log('Checking seed:', seed)
  const frame = await generate(page, seed)
  const source = await page.locator('iframe').getAttribute('srcdoc')
  const clip = await page.locator('iframe').boundingBox()
  const shot = () => page.screenshot({ clip })
  const cover = await shot()
  const scroll = () => frame.locator('body').evaluate(() => scrollY)
  await checkTargets(frame)
  const book=await recipe(frame)
  const {version:edition,pages}=book
  assert(Number.isInteger(edition) && edition>=17 && edition<=35,`Unknown publication ${edition}`)
  console.log('Publication:',edition)
  const reading=readingControl(frame,edition)
  const selection=()=>isRange(edition) ? reading.inputValue() : reading.getAttribute(stateAttribute(edition))
  let expected
  if (reading) {
    if (isRange(edition)) {
      expected=edition===20 ? String(Number(await reading.inputValue())+1) : '100'
      await reading.press(edition===20 ? 'ArrowRight' : 'End')
    } else {
      expected=String(edition!==26)
      await reading.press('Enter')
    }
    assert.equal(await selection(),expected,'Keyboard did not change the reading')
    assert(await reading.evaluate(node=>document.activeElement===node),'Changing reading lost keyboard focus')
    assert.equal(await current(frame),'0','Switching readings changed the page')
  }
  const references=await frame.locator('h2 a').evaluateAll(nodes=>nodes.map(a=>Number(a.dataset.target)))
  assert.deepEqual(new Set(references),new Set(pages[0].links),'Reading lost a reference')
  const gloss=frame.locator('details').first()
  if (await gloss.count()) {
    await gloss.locator('summary').click()
    assert(await gloss.locator('p').isVisible(),'Annotation did not open')
  }
  const inside = frame.locator('article.body figure').first()
  await inside.scrollIntoViewIfNeeded()
  await frame.locator('body').evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
  const chapter=await shot()
  assert(!chapter.equals(cover),'Article repeated the lead')
  const heading=frame.locator('h2 a').first()
  await heading.evaluate(a=>a.scrollIntoView({block:'center'}))
  await page.mouse.move(2,2)
  const before=await scroll()
  assert(before>0,'Document did not scroll')
  const scrolled=await shot()
  assert(!cover.equals(scrolled),'No visual change on scroll')
  const destination=await heading.getAttribute('href')
  await heading.click()
  const motion = []
  for (const ms of [95,210,365,599]) {
    await frame.locator('body').evaluate((_,time) => {
      for (const animation of document.getAnimations()) {
        animation.pause()
        animation.currentTime = time
      }
    },ms)
    if (ms!==599) {
      assert.equal(await frame.locator('main').count(),2,'Destination did not unfold')
      motion.push(await shot())
    }
  }
  const arriving=frame.locator('main').last().locator('h1 canvas')
  const landing=await arriving.boundingBox()
  const name=await arriving.evaluate(c=>c.toDataURL())
  await frame.locator('body').evaluate(() => document.getAnimations().forEach(a => a.play()))
  await frame.locator('body[data-page]:not([data-page="0"]) canvas').first().waitFor()
  await page.mouse.move(2,2)
  const inner=await shot()
  const title=frame.locator('h1 canvas')
  assert.equal(await title.evaluate(c=>c.toDataURL()),name,'Arriving title changed')
  const end=await title.boundingBox()
  assert(Math.hypot(end.x-landing.x,end.y-landing.y)<1,'Title jumped at the end of the transition')
  assert.equal(await frame.locator('a.back').getAttribute('href'),'index.html')
  assert(!motion[0].equals(scrolled) && !motion[1].equals(motion[2]) && !motion[1].equals(inner), 'No intermediate frame')
  const id = await current(frame)
  assert.equal(destination,`p${id}.html`)
  assert.equal(await text(frame), '')
  await frame.locator('body').evaluate(() => scrollTo(0, innerHeight / 3))
  const position = await scroll()
  const files = await download(page)
  assert.equal(await current(frame), id)
  assert.equal(await scroll(), position)
  const pageSource = Buffer.from(files['index.html']).toString()
  const bundled = pageSource.replace(' src="work.js">',()=>`>${Buffer.from(files['work.js'])}`)
  assert(bundled===source,'ZIP differs from preview')
  await page.evaluate(() => history.back())
  await frame.locator('body[data-page="0"] a').first().waitFor()
  assert.equal(await scroll(),before,'Back did not restore the reading position')
  if (await gloss.count()) assert(await gloss.locator('p').isVisible(),'Back lost the open annotation')
  if (reading) assert.equal(await selection(),expected,'Back lost the reading')
  await page.evaluate(() => history.forward())
  await frame.locator(`body[data-page="${id}"] a`).first().waitFor()
  await button(page, 'Go Back').click()
  assert.equal(await entry(page), seed)
  const extra = await exported(files, id, { width: clip.width, height: clip.height }, book)
  sheet(seed, [cover, scrolled, ...motion, inner, ...extra, chapter])
  console.log(`${seed}: preview, scroll, transition, p${id}, ZIP / + /sample/, all routes, history, keyboard, touch OK`)
}

console.log(version, '1280x800 + portrait 360px @2x (reduced motion, no WebGL), no autoplay or external network', seeds)
const browser = await chromium.launch({ channel: existsSync(chromium.executablePath()) ? undefined : 'chrome',
  args: ['--autoplay-policy=user-gesture-required'] })
try {
  await serve(join(out, 'site'), ['index.html'], async url => {
    await Promise.all([
      visit(url, {}, random), visit(url, {}, replay),
      visit(url, { reducedMotion:'reduce' }, isolatedHistory),
      visit(url, { reducedMotion:'reduce' }, collection)
    ])
    console.log('Random -> Download -> Go Back -> Generate, empty Generate, Unicode/HTML A -> B -> A byte equality OK')
    await visit(url, { viewport:{width:1200,height:760}, deviceScaleFactor:1/3, reducedMotion:'reduce' }, page=>diversity(page,out))
    for (const seed of seeds) await visit(url, {}, page => sample(page, seed))
  })
} finally {
  await browser.close()
}

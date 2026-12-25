import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { randomBytes } from 'node:crypto'
import { PNG } from 'pngjs'
import assert from 'node:assert/strict'

// Collect the full sample before ranking. Pair scores only point the critic
// at similar pages; they cannot decide whether a design is new.
function nearest(seeds,masks) {
  const pairs=[]
  for (const [i,a] of masks.entries()) for (let j=0;j<i;j++) {
    const b=masks[j]
    let match=0,area=0
    for (let k=0;k<a.length;k++) if (a[k] || b[k]) {
      if (a[k]===b[k]) match++
      area++
    }
    pairs.push({seeds:[seeds[i],seeds[j]],overlap:match/area})
  }
  return pairs.sort((a,b)=>b.overlap-a.overlap).slice(0,3)
}

export async function diversity(page,out) {
  const seeds=Array.from({length:24},()=>randomBytes(6).toString('hex'))
  const layouts=new PNG({width:4*476,height:6*240})
  const lettering=new PNG({width:4*400,height:6*200})
  const blocks=[],words=[]
  await page.addStyleTag({content:'iframe{filter:grayscale(1)}'})
  for (const [i,seed] of seeds.entries()) {
    await page.fill('input',seed); await page.press('input','Enter')
    const frame=page.frameLocator('iframe')
    const row=Math.floor(i/4),col=i%4
    const data=await frame.locator('main').evaluate(main=>{
      const sample=document.createElement('canvas')
      sample.width=398;sample.height=198
      const c=sample.getContext('2d')
      // Remove rotation and colour before comparing actual title and body ink.
      function imprint(canvas,x,y,size) {
        const down=canvas.classList.contains('down')
        const w=down ? canvas.height : canvas.width, h=down ? canvas.width : canvas.height
        const width=Math.min(376,w*size/h)
        c.save();c.translate(x,y)
        if (down) {c.translate(0,size);c.rotate(-Math.PI/2)}
        c.drawImage(canvas,0,0,down?size:width,down?width:size);c.restore()
        return width
      }
      // Closed inserts and transparent underprints are not part of the reading.
      const visible=node=>node.checkVisibility({opacityProperty:true,visibilityProperty:true})
      const title=main.querySelector('h1 canvas.word')
      if (!title || !visible(title)) throw Error('Missing title for lettering proof')
      imprint(title,10,9,83)
      let x=10,y=106
      const runs=[...main.querySelectorAll('p canvas.word')].filter(visible)
      if (!runs.length) throw Error('Missing running text for lettering proof')
      for (const word of runs) {
        const down=word.classList.contains('down')
        if (x+20*(down ? word.height/word.width : word.width/word.height)>390) { x=10;y+=29 }
        if (y>170) break
        x+=imprint(word,x,y,20)+10
      }
      c.globalCompositeOperation='source-in';c.fillRect(0,0,398,198)
      c.globalCompositeOperation='destination-over';c.fillStyle='#fff';c.fillRect(0,0,398,198)
      const type=sample.toDataURL()
      sample.width=72;sample.height=236
      c.fillStyle='#fff';c.fillRect(0,0,72,236)
      // Cover art need not be a link. Count stacked prints by their common frame.
      const art='.image,.lead .packet,.lead canvas:not(.word,.punch,.radical,.pulse,.image *,.packet *)'
      for(const node of main.querySelectorAll(`h1,h2,p,${art}`)) {
        if (!visible(node)) continue
        const r=node.getBoundingClientRect()
        c.fillStyle=node.matches('p') ? '#aaa' : node.matches('h1,h2') ? '#555' : '#111'
        c.fillRect(r.x*72/innerWidth,r.y*236/main.offsetHeight,r.width*72/innerWidth,r.height*236/main.offsetHeight)
      }
      return {type,layout:sample.toDataURL()}
    })
    const read=url=>PNG.sync.read(Buffer.from(url.split(',')[1],'base64'))
    const type=read(data.type),layout=read(data.layout)
    const cover=PNG.sync.read(await page.locator('iframe').screenshot())
    assert(cover.width===400 && cover.height>=230)
    PNG.bitblt(cover,layouts,0,0,400,230,476*col,240*row)
    PNG.bitblt(layout,layouts,0,0,72,236,476*col+402,240*row)
    PNG.bitblt(type,lettering,0,0,398,198,400*col,200*row)
    blocks.push(layout.data.filter((_,k)=>k%4===0).map(x=>3-Math.floor(x/64)))
    words.push(type.data.filter((_,k)=>k%4===0).map(x=>Number(x<185)))
    await page.getByText('Go Back').click()
  }
  const report={seeds,layouts:nearest(seeds,blocks),lettering:nearest(seeds,words)}
  writeFileSync(join(out,'diversity.json'),JSON.stringify(report,null,2))
  writeFileSync(join(out,'layouts.png'),PNG.sync.write(layouts))
  writeFileSync(join(out,'lettering.png'),PNG.sync.write(lettering))
  console.log('24 blind samples; nearest layouts and lettering:',report.layouts[0],report.lettering[0])
}

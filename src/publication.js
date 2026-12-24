import { filename } from './score.js'
import { passage } from './text.js'
import { writing } from './script.js'
import { inlay } from './inlay.js'

const element = (tag,cls='')=>{
  const node=document.createElement(tag)
  node.className=cls
  return node
}

// Native line wrapping and normal document flow. Only the invented words
// and the moving illustrations are drawn; links never need hit testing.
export function publication(book,id) {
  const page=book.pages[id], {links,articles}=page
  const script=writing(element('canvas').getContext('2d'),book)
  const main=element('main')
  main.dataset.style=(book.binding+(id ? page.use : 0))%5
  main.dataset.depth=page.depth
  main.dir=book.hand===2 ? 'rtl' : 'ltr'
  if (page.direction<0) main.className='verso'
  const plates=[]

  function word(token,size=36,color=book.ink) {
    const count=book.vocabulary[token].length
    const canvas=element('canvas','word')
    canvas.width=Math.ceil(script.word(token,0,0,size,null,count))+4
    canvas.height=size+4
    script.word(token,2,canvas.height/2,size,color,count,count*size,canvas.getContext('2d'))
    return canvas
  }
  function link(target,cls,content) {
    const a=element('a',cls)
    a.href=filename(target)
    a.dataset.target=target
    a.setAttribute('aria-label',cls==='back' ? target ? `Return to page ${target}` : 'Home' : `Page ${target}`)
    a.append(content)
    return a
  }
  function paragraph(n) {
    const p=element('p')
    const cited=new Set()
    for (const token of passage(book,id,n)) {
      const target=token.id
      const cite=links.includes(target) && !cited.has(target) && cited.size<2
      const glyphs=word(target,40,cite ? book.foil : book.ink)
      const run=cite ? link(target,'citation',glyphs) : element('span')
      if (cite) cited.add(target)
      else run.append(glyphs)
      if (token.stop) run.classList.add('stop')
      p.append(run)
    }
    return p
  }
  function illustration(subject,cls) {
    const figure=element('figure',cls), canvas=element('canvas','print')
    const caption=element('figcaption')
    const destination=subject===id ? articles[0].subject : subject
    caption.append(link(destination,'caption',word(destination,52)),word(48+page.use))
    figure.append(link(destination,'image',canvas),caption)
    plates.push({canvas,subject,script:writing(canvas.getContext('2d'),book)})
    return figure
  }

  if (id) main.append(link(page.parent,'back',word(page.parent,48)))
  const lead=element('article','lead')
  const title=element('h1')
  title.append(word(id,384))
  const intro=element('div','intro')
  intro.append(paragraph(0))
  lead.append(title,illustration(id,'front'),intro)
  main.append(lead)
  let n=1
  const body=element('article','body')
  for (const {subject,paragraphs,inset,plate} of articles) {
    const heading=element('h2')
    heading.append(link(subject,'headline',word(subject,176)))
    if (plate && !inset) body.append(illustration(subject,'spread'))
    body.append(heading)
    if (inset) body.append(illustration(subject,'inset'))
    for (let k=0;k<paragraphs;k++) body.append(paragraph(n++))
  }
  main.append(body)

  function paint(time,mouse) {
    for(const {canvas,subject,script} of plates) {
      const rect=canvas.getBoundingClientRect()
      if (rect.bottom<0 || rect.top>innerHeight || !rect.width) continue
      const w=rect.width,h=rect.height
      const ratio=Math.min(2,devicePixelRatio,2400/Math.max(w,h))
      if (canvas.width!==Math.round(w*ratio) || canvas.height!==Math.round(h*ratio)) {
        canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
      }
      const c=canvas.getContext('2d')
      c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0)
      const t=time ? (innerHeight-rect.top)/(innerHeight+h)+mouse*.25 : .5
      inlay(c,book,subject,w,h,t,time,script)
    }
  }
  return {main,paint}
}

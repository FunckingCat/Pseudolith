import { filename,stream } from './score.js'
import { passage } from './text.js'
import { writing } from './script.js'
import { brush } from './brush.js'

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
  const r=stream(book.pages[0].seed^0x735)
  const rule=r(),vertical=rule<.23, verse=rule>.72
  const upright=r()<.32
  const accent=r()<.38
  const side=r()>.5
  const space=3+6*r()
  const shape=stream(page.seed^0x592)
  const line=script.strokes(id)[0]
  const slope=Math.abs(line[0][1]-line.at(-1)[1])
  main.dir=book.rtl ? 'rtl' : 'ltr'
  if (vertical) main.classList.add('columns')
  if (verse) main.classList.add('verse')
  main.style.setProperty('--pad',`clamp(20px,${space}vw,145px)`)
  main.style.setProperty('--line',`${1.2+book.orbit*.94}em`)
  main.style.setProperty('--gap',`${.27+.54*book.spread}em`)
  main.style.setProperty('--air',`${3+8*book.pen}vw`)
  main.style.setProperty('--type',`clamp(18px,${1.35+book.bend*.78}vw,28px)`)
  const cadence=stream(book.pages[0].seed^0xad53)
  const swing=cadence()**2*.32, stress=cadence(), echo=cadence()
  const plates=[]

  function word(token,size=36,color=book.ink,down=vertical) {
    const count=book.vocabulary[token].length
    const canvas=element('canvas',down ? 'word down' : 'word')
    const width=Math.ceil(script.word(token,0,0,size,null,count))+4
    canvas.width=down ? size+4 : width
    canvas.height=down ? width : size+4
    const c=canvas.getContext('2d')
    if (down) { c.translate(canvas.width,0);c.rotate(Math.PI/2) }
    script.word(token,2,(size+4)/2,size,color,count,count*size,c)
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
  function paragraph(n,topic) {
    const p=element('p')
    p.style.setProperty('--stagger',`${.4+shape()*3}em`)
    const cited=new Set()
    let sentence
    for (const token of passage(book,id,n,topic)) {
      const target=token.id
      const cite=links.includes(target) && !cited.has(target) && cited.size<2
      const glyphs=word(target,40,cite ? book.foil : book.ink)
      const run=cite ? link(target,'citation',glyphs) : element('span')
      if (cite) cited.add(target)
      else run.append(glyphs)
      if (token.stop) run.classList.add('stop')
      if (!sentence) {
        sentence=element('span','sentence')
        if (stress>.56) sentence.style.setProperty('--weight',`${.95+shape()*.63}em`)
        p.append(sentence)
      }
      if (target===topic && echo>.48) run.classList.add('refrain')
      sentence.append(run)
      if (token.stop) sentence=null
    }
    return p
  }
  function illustration(subject,cls) {
    const figure=element('figure',cls), canvas=element('canvas','print')
    const caption=element('figcaption')
    const destination=subject===id ? articles[0].subject : subject
    caption.append(link(destination,'caption',word(destination,52,book.ink,false)),word(48+page.use,36,book.foil,false))
    figure.append(link(destination,'image',canvas),caption)
    plates.push({canvas,subject,script:writing(canvas.getContext('2d'),book)})
    return figure
  }

  // Cut the writing area at the turn of a gesture. A fold either holds
  // a narrow marginal reading or runs the full width between paragraphs.
  function pair(a,b,share,flip=false) {
    const group=element('div','pair')
    const cut=Math.round(100*share)
    group.style.setProperty('--ratio',flip ? `${100-cut}fr ${cut}fr` : `${cut}fr ${100-cut}fr`)
    group.append(...(flip ? [b,a] : [a,b]))
    return group
  }
  function setPrint(subject,cls,extent) {
    const figure=illustration(subject,cls)
    figure.style.setProperty('--extent',`${extent}vw`)
    return figure
  }
  if (id) main.append(link(page.parent,'back',word(page.parent,48,book.ink,false)))
  const lead=element('article','lead')
  const title=element('h1')
  title.append(word(id,384,accent ? book.foil : book.ink,upright))
  const intro=element('div','intro')
  intro.append(paragraph(0))
  const fall=r(), cut=.32+r()*.21
  const front=setPrint(id,'front',29+25*r()+12*slope)
  const first=page.direction>0
  title.style.setProperty('--size',`${upright ? 6+5*book.bend : 8+9*slope}vw`)
  // Split the opening paragraph at its natural pauses. Some traditions
  // read the title between phrases, others annotate the first invocation
  // with an illustration or start the article before the title.
  const phrases=[...intro.firstChild.children]
  const splice=(start,end)=>{
    const group=element('p')
    group.style.setProperty('--stagger',`${.4+swing*9}em`)
    group.append(...phrases.slice(start,end))
    return group
  }
  const cutAt=f=>vertical ? Math.max(2,Math.min(phrases.length-2,Math.round(phrases.length*f)))
    : 1+Math.floor((phrases.length-1)*f)
  if (stress<.58 && phrases.length>=3) {
    const at=cutAt(page.axis)
    const initial=splice(0,at),after=splice(at)
    if (side) {
      const stanza=element('div','stanza')
      stanza.append(initial,title,after)
      if (!vertical) initial.style.setProperty('--indent',`${swing*100}%`)
      lead.append(pair(stanza,front,.45+book.orbit*.22,first))
    } else {
      const firstPart=pair(initial,title,upright ? .69 : cut,first)
      lead.append(firstPart,pair(after,front,.27+.4*slope,!first))
    }
  } else if (echo<.36) {
    lead.classList.add('rubric')
    const at=cutAt(shape())
    const left=splice(0,at),right=splice(at)
    if (upright) lead.append(pair(title,left,.28,side))
    else lead.append(title,left)
    intro.replaceChildren(front,right)
    lead.append(intro)
  } else if (upright) {
    const column=pair(title,front,.17+book.pen*.11,side)
    column.classList.add('upright')
    if (fall<.55) lead.append(pair(intro,column,cut,first))
    else lead.append(column,intro)
  } else if (fall<.35) {
    const imprint=pair(title,intro,cut,side)
    lead.append(...(first ? [front,imprint] : [imprint,front]))
  } else if (fall<.72) {
    const copy=element('div','opening')
    copy.append(title,intro)
    lead.append(pair(copy,front,cut,side))
  } else {
    lead.append(title,pair(intro,front,cut,first))
    title.style.marginInlineStart=`${page.axis*29}%`
  }
  main.append(lead)
  let n=1
  const body=element('article','body')
  if (stress<.26) body.classList.add('interlinear')
  const hang=r(), setting=r()
  const marginal=script.strokes(id).length>2 && r()<.65
  for (const {subject,paragraphs,inset,plate} of articles) {
    const entry=element('section')
    const heading=element('h2')
    heading.append(link(subject,'headline',word(subject,176,book.ink,hang<.25)))
    const reading=Array.from({length:paragraphs},()=>paragraph(n++,subject))
    if (marginal && reading.length>2) {
      const gloss=element('aside')
      gloss.append(reading.pop())
      reading.splice(1,0,gloss)
    }
    const tilt=book.pages[subject].axis
    const measure=.28+tilt*.23
    const flip=side!==(tilt<.48)
    if (inset || plate) {
      const image=setPrint(subject,inset ? 'inset' : 'spread',16+shape()*36)
      if (echo>.71 && reading.length>1) {
        const parallel=element('div','opening')
        parallel.append(...reading.splice(0,2))
        reading.unshift(pair(image,parallel,measure,flip))
      } else if (inset) reading[0]=pair(image,reading[0],measure,flip)
      else reading.splice(Math.floor(shape()*reading.length),0,image)
    }
    if ((hang<.25 || setting<.38 && !inset) && !reading[0].matches('.pair')) {
      const text=reading.shift()
      entry.append(pair(heading,text,hang<.25 ? .18 : measure,side))
    } else entry.append(heading)
    while (reading.length) {
      const item=reading.shift()
      if (reading.length && item.matches('p') && reading[0].matches('p') && shape()<setting) {
        const companion=reading.shift()
        if (stress>.62 && !vertical) companion.classList.add('comment')
        entry.append(pair(item,companion,.3+.44*tilt,flip))
      } else {
        if (item.matches('p')) {
          item.style.setProperty('--indent',`${Math.round(35*shape())}%`)
          item.style.setProperty('--tail',`${Math.round(25*tilt)}%`)
        }
        entry.append(item)
      }
    }
    body.append(entry)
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
      c.clearRect(0,0,w,h)
      brush(c,book,subject,w,h,t,time,script)
    }
  }
  return {main,paint}
}

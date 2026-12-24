import { filename,stream } from './score.js'
import { passage } from './text.js'
import { writing } from './script.js'
import { brush } from './brush.js'
import { cloth } from './loom.js'
import { depth } from './depth.js'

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
  const side=(r()>.5)!==(page.direction<0)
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
  const print=book.threaded ? cloth : book.embossed ? depth : brush
  const substrate=stream(book.pages[0].seed^0x9aca)
  const band=substrate(), grounding=substrate(), grain=substrate()
  if (band>.39) {
    const ground=element('canvas','ground')
    const span=57+94*grain
    const x=(100-span)*grounding
    ground.style.cssText=`width:${span}vw;inset-inline-start:${x}vw;height:${64+substrate()*85}vh;top:${(substrate()-.5)*38}vh;opacity:${.09+.18*band}`
    main.append(ground)
    plates.push({canvas:ground,subject:id,script})
  }
  if (grounding>.64) main.classList.add('reverse')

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
    plates.push({canvas,subject,script})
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
  // Treat the opening as a transcription, not a title next to a picture.
  // Typeset pauses, variant readings, fragments and cited plates as peers.
  const lead=element('article','lead')
  const title=element('h1')
  title.append(word(id,384,accent ? book.foil : book.ink,upright))
  const sheet=stream(book.pages[0].seed^0x79b453)
  const density=sheet(), intrusion=sheet(), platesPerLine=sheet()**2
  const span=s=>Math.min(12,Math.max(3,Math.round(s)))
  const fragments=[]
  const sequence=stream(book.pages[0].seed^0xcf78)
  const voice=sequence(), widthBias=sequence(), isolate=sequence()
  // In a concordance, an inflected term brings all its occurrences to the
  // foreground. Other manuscripts reserve the same contrast for quotations.
  const annotate=intrusion+stress>.95
  if (voice<.32) main.classList.add('recital')
  if (isolate<.45) main.classList.add('index')
  const sentences=[...paragraph(0).children]
  const spanName=upright ? span(2+4*slope) : span(5+7*sheet())
  title.style.setProperty('--size',`${upright ? 5+6*book.bend : spanName*(1+sheet())}vw`)
  // Derive the opening from the work's use: preserve a reading, compare
  // transcripts or inspect a woven impression. Each has its own gesture.
  const column=stream(book.pages[0].seed^0x3157)
  const edition=column(), rank=column(), align=column(), narrow=column()
  const measure=column()
  if (measure<.31) main.classList.add('marginalia')
  else if (measure>.65) main.classList.add('lacunae')
  if (edition<.37 && book.pen<.34) {
    // In a responsive reading, headings exchange the foreground with
    // citations from the same speakers before the first full paragraph.
    const voices=element('div','antiphon')
    const refrain=element('div','replies')
    const sources=links.slice(0,2+Math.floor(align*(links.length-1)))
    for (const [j,source] of sources.entries()) {
      const address=link(source,'headline',word(source,160,book.ink,false))
      address.style.fontSize=`clamp(28px,${2+8*book.pages[source].axis}vw,138px)`
      address.style.marginInlineStart=`${Math.round(shape()*47)}%`
      refrain.append(address)
      if (j%2 && sentences.length) {
        const p=element('p')
        p.append(sentences.shift());refrain.append(p)
      }
    }
    voices.append(refrain,title)
    lead.append(voices)
    const after=element('p')
    after.style.setProperty('--slot','2 / span 10')
    after.append(...sentences)
    if (after.childElementCount) lead.append(after)
    main.classList.add('alternate')
  } else if (edition<.37 && book.bend>.62) {
    // A cited name supplies its own sample. Uncited clauses keep their
    // prose rhythm; there is no compulsory row of one picture per link.
    const press=element('div','margins')
    const count=Math.floor(2*book.spread)+2
    press.style.setProperty('--across',count)
    let illustrated=false
    for (const sentence of sentences) {
      const p=element('p')
      p.append(sentence)
      const source=Number(sentence.querySelector('a')?.dataset.target)
      if (links.includes(source)) {
        const specimen=setPrint(source,'front',9+22*shape())
        if (rank<.5) press.append(specimen,p)
        else press.append(p,specimen)
        illustrated=true
      } else press.append(p)
    }
    if (!illustrated) press.prepend(setPrint(id,'front',19))
    const at=Math.floor(Math.min(3,press.children.length)*align)
    press.children[at].before(title)
    lead.append(press)
    main.classList.add('portfolio')
  } else if (edition<.37) {
    // Overprint the quoted names on a moving field. The reader can lift
    // the transcription to inspect the marks below it, even by keyboard.
    const field=element('div','fabric')
    const ground=element('figure','field')
    const transcript=element('div','transcript')
    const sheets=1+Math.floor(4*book.orbit**2)
    const lineCount=1+Math.floor(narrow*3)
    const cut=4+Math.round(rank*5)
    const swatches=[]
    const across=measure>.5
    for (let j=0;j<sheets;j++) {
      const canvas=element('canvas','print')
      const subject=j===0 ? id : links[(j-1)%links.length]
      swatches.push(`${1+Math.round(9*shape()**2)}fr`)
      ground.append(canvas)
      plates.push({canvas,subject,script})
    }
    ground.style[across ? 'gridTemplateColumns' : 'gridTemplateRows']=swatches.join(' ')
    const angle=Math.round((align-.5)*95)
    ground.style.setProperty('--tilt',`${angle}deg`)
    ground.style.setProperty('--border',`${Math.round(50*intrusion)}%`)
    if (measure<.4) field.classList.add('reverse-print')
    if (density<.45) field.classList.add('inset-print')
    if (voice>.56) field.classList.add('negative')
    field.style.setProperty('--extent',`${26+align*45}vw`)
    field.style.setProperty('--axis',`${Math.round(align*51)}%`)
    field.style.setProperty('--slope',`${Math.round((narrow-.5)*68)}deg`)
    if (narrow<.39) field.classList.add('full')
    if (align<.29 && !vertical) main.classList.add('verse')
    if (rank>.46) field.classList.add('inverted')
    transcript.append(title)
    for (const sentence of sentences.splice(0,lineCount)) {
      const p=element('p')
      p.append(sentence)
      transcript.append(p)
    }
    const lift=element('button','lift')
    lift.type='button'
    lift.setAttribute('aria-label','Inspect impression')
    lift.setAttribute('aria-pressed','false')
    lift.append(word(48+page.use,56,book.ink,false))
    lift.onclick=()=>lift.setAttribute('aria-pressed',String(field.classList.toggle('lifted')))
    // A cut is tied to each utterance. Expose the image between words,
    // not through one recurring full-width mask.
    for (const [j,fragment] of [...transcript.children].entries()) {
      const n=j ? Math.min(10,4+fragment.querySelectorAll('.word').length) : cut
      const start=1+Math.floor((13-n)*shape())
      fragment.style.setProperty('--part',`${start} / span ${n}`)
      fragment.style.setProperty('--rest',`${Math.round(shape()*7)}vw`)
      fragment.style.setProperty('--phonic',`${1.1+shape()**2*1.6}em`)
    }
    if (rank<.5 && lineCount>1) {
      const line=transcript.querySelector('p')
      line.classList.add('salutation')
      line.style.setProperty('--slot',side ? '1 / span 9' : '4 / span 9')
      lead.append(line)
    }
    if (rank>.75 && !upright) {
      title.style.setProperty('--size',`${9+4*narrow}vw`)
      title.style.setProperty('--slot',side ? '1 / span 6' : '5 / span 8')
      lead.append(title)
    }
    field.style.setProperty('--angle',`${Math.round(align*340)}deg`)
    field.append(ground,transcript,lift)
    lead.append(field)
    if (sentences.length) {
      const lower=element('p')
      lower.append(...sentences)
      lower.style.setProperty('--slot',side ? '2 / span 7' : '5 / span 8')
      lead.append(lower)
    }
    main.classList.add('facsimile')
  } else if (edition<.67) {
    // A polyglot gloss sets a single term in the gutter. Readings are
    // grouped by how the cited author treats that term, not page order.
    const variants=element('div','variants')
    if (align>.5 && narrow>.42) variants.classList.add('interleaved')
    if (book.pen<.4) variants.classList.add('parallel')
    variants.style.setProperty('--width',`${2+Math.floor(narrow*3)}`)
    const first=element('div','term')
    first.append(title)
    const other=element('div','interpretations')
    const cited=new Set()
    for (const sentence of sentences) {
      const subject=Number(sentence.querySelector('a')?.dataset.target)
      const p=element('p')
      p.append(sentence)
      if (links.includes(subject) && !cited.has(subject)) {
        const name=link(subject,'headline',word(subject,112,book.foil,false))
        name.style.fontSize=`${2+book.pages[subject].axis*5}vw`
        other.append(name)
        cited.add(subject)
      }
      if (shape()<rank*.5 && first.children.length<3 && other.children.length) first.append(p)
      else other.append(p)
    }
    if (rank<.58) {
      const specimen=setPrint(id,'front',16+rank*31)
      if (align>.7) other.children[1].before(specimen)
      else first.prepend(specimen)
    }
    variants.append(...(side ? [first,other] : [other,first]))
    const share=Math.round(31+narrow*23)
    variants.style.setProperty('--balance',side ? `${share}fr ${100-share}fr` : `${100-share}fr ${share}fr`)
    lead.append(variants)
    main.classList.add('glossary')
  } else {
    const pieces=[]
    while (sentences.length) {
      const count=Math.min(sentences.length,(vertical ? 3 : 1)+Math.floor(shape()*density*sentences.length))
      const part=element('p')
      part.style.setProperty('--pitch',`${1+sheet()**2*.91}em`)
      part.append(...sentences.splice(0,count))
      part.style.setProperty('--stagger',`${swing*7}em`)
      pieces.push(part)
    }
    fragments.push(pieces.shift())
    for (const piece of pieces) {
      if (piece.children.length===1 && shape()<stress) {
        piece.classList.add('exclamation')
        piece.style.setProperty('--scale',`${2+5*shape()}vw`)
      }
      fragments.push(piece)
    }
    // A term is cited at its full display size in some manuscripts. Others
    // print its response beside it, or let the paragraph stand alone.
    for (const {subject} of articles) {
      if (sheet()<intrusion*.67) {
        const excerpt=element('blockquote')
        const w=2+shape()*6
        excerpt.style.setProperty('--scale',`${w}vw`)
        excerpt.append(link(subject,'headline',word(subject,160,shape()<.5 ? book.ink : book.foil,sheet()<.23)))
        if (shape()<density) excerpt.append(word(48+book.pages[subject].use,64,book.ink,false))
        fragments.splice(Math.floor(shape()*(fragments.length+1)),0,excerpt)
      }
    }
    const motifs=Math.floor(platesPerLine*4+shape()*.9)
    for (let i=0;i<motifs;i++) {
      const plate=setPrint(i ? links[i%links.length] : id,'front',9+shape()*38)
      fragments.splice(Math.floor(shape()*(fragments.length+1)),0,plate)
    }
    const firstText=fragments.find(item=>item.matches('p'))
    if (fragments.length<4 || !motifs && intrusion<.48) {
      // The title belongs to a phrase rather than leading a whole sheet.
      const line=element('div','initial')
      const first=firstText.firstElementChild
      const tail=element('p')
      tail.append(first)
      line.append(...(side ? [title,tail] : [tail,title]))
      fragments.unshift(line)
    } else {
      const place=widthBias<.31 ? 0 : 1+Math.floor(sheet()*Math.min(3,fragments.length))
      fragments.splice(place,0,title)
    }
    const reading=fragments.filter(item=>item.tagName!=='P' || item.childElementCount)
    const total=reading.reduce((n,item)=>n+item.querySelectorAll('.word').length,0)
    const entries=Math.max(2,Math.min(5,Math.round(1+Math.sqrt(total)*density)))
    lead.style.setProperty('--beats',entries)
    let available=12
    for (const [j,item] of reading.entries()) {
      const words=item.querySelectorAll('.word').length
      let demand=item===title ? spanName : item.matches('figure') ? span(3+shape()*9)
        : span(Math.sqrt(words)*2.1+shape()*5-density*3)
      if (item.classList.contains('initial')) demand=12
      if (!j && item.matches('p')) demand=vertical ? 6 : Math.max(5,demand)
      if (item===title && j===1 && available>=4) demand=Math.min(available,demand)
      if (j===0 && item===title) demand=Math.min(7,demand)
      if (j===1 && reading[0]===title) demand=Math.min(available,demand)
      if (demand>available) available=12
      const rest=available-demand
      const gap=rest>1 && j && shape()<intrusion ? Math.floor(rest*shape()) : 0
      const fill=rest<3 || shape()<.2
      const width=fill && item!==title && !(vertical && !j && item.matches('p')) ? available-gap : demand
      const start=13-available+gap
      item.style.setProperty('--slot',`${start} / span ${width}`)
      item.style.setProperty('--raise',`${shape()**2*9}vw`)
      item.style.setProperty('--offset',`${shape()*22}%`)
      item.style.alignSelf=j<2 ? 'start' : ['start','center','end'][Math.floor(shape()*3)]
      if (item.matches('p') && (words<9 || density<.21)) item.classList.add('opening-line')
      if (voice>.64 && item.matches('p') && j && words>7) {
        const lines=[...item.children]
        const amount=lines.length
        for (const [k,sentence] of lines.entries()) {
          sentence.style.setProperty('--left',`${Math.round((1+Math.cos((k/amount+slope)*Math.PI))*14)}%`)
        }
        item.classList.add('shape')
      }
      lead.append(item)
      available-=width+gap
    }
  }
  main.append(lead)
  // The reader can unfold an alternative reading without leaving the work.
  let n=1
  const body=element('article','body')
  if (stress<.26) body.classList.add('interlinear')
  const hang=r(), setting=r()
  const marginal=script.strokes(id).length>2 && r()<.65
  for (const {subject,paragraphs,inset,plate} of articles) {
    const entry=element('section')
    const heading=element('h2')
    entry.style.setProperty('--rail',`${23+shape()*17}%`)
    heading.append(link(subject,'headline',word(subject,176,book.ink,hang<.25)))
    const reading=Array.from({length:paragraphs},()=>paragraph(n++,subject))
    if (marginal && reading.length>2) {
      const gloss=element('aside')
      gloss.append(reading.pop())
      reading.splice(1,0,gloss)
    }
    if (annotate && reading.length>=3) {
      const gloss=element('details'), summary=element('summary')
      summary.setAttribute('aria-label','Alternate reading')
      summary.append(word(48+book.pages[subject].use,60,book.foil,false))
      const note=paragraph(n++,subject)
      for (const a of note.querySelectorAll('a')) a.replaceWith(a.firstElementChild)
      gloss.append(summary,note)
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
    if (voice<.32 && !vertical) {
      const quotations=element('div','citations')
      const references=new Set()
      for (const a of entry.querySelectorAll('p .citation')) {
        if (references.has(a.href)) continue
        references.add(a.href)
        const address=Number(a.dataset.target)
        quotations.append(link(address,'headline',word(address,112,book.foil,false)))
      }
      entry.append(quotations)
    }
    if (main.classList.contains('alternate') && !vertical) {
      for (const p of entry.querySelectorAll(':scope > p')) {
        p.classList.add('speech')
        p.style.setProperty('--response',`${shape()*30}%`)
      }
    }
    body.append(entry)
  }
  main.append(body)

  function paint(time,mouse) {
    for(const {canvas,subject,script} of plates) {
      const rect=canvas.getBoundingClientRect()
      if (rect.bottom<0 || rect.top>innerHeight || !rect.width || !rect.height) continue
      const w=rect.width,h=rect.height
      const ratio=Math.min(2,devicePixelRatio,2400/Math.max(w,h))
      if (canvas.width!==Math.round(w*ratio) || canvas.height!==Math.round(h*ratio)) {
        canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
      }
      const c=canvas.getContext('2d')
      c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0)
      const t=time ? (innerHeight-rect.top)/(innerHeight+h)+mouse*.25 : .5
      c.clearRect(0,0,w,h)
      if (canvas.classList.contains('ground')) {
        c.translate(w*.5,h*.5)
        c.rotate((grain-.5)*2.8)
        const lens=1.3+1.6*band
        c.scale(lens,lens)
        c.translate(-w*.5,-h*.5)
      }
      print(c,book,subject,w,h,t,time,script)
    }
  }
  return {main,paint}
}

import {stream,filename} from '../base.js'
import {passage} from './text.js'
import {writing} from './script.js'
import {pleat} from './pleat.js'
import {cut as cutPaper} from './cut.js'
import {stencil} from './stencil.js'

function el(tag,cls,...contents) {
  const node=document.createElement(tag)
  node.className=cls
  node.append(...contents)
  return node
}

export function publication(book,id) {
  const page=book.pages[id], r=stream(book.pages[0].seed^0xb1ad)
  const local=stream(page.seed+187)
  const script=writing(el('canvas','').getContext('2d'),book)
  const main=el('main','manual')
  const surfaces=[]
  const {ink,stock}=book
  const hanging=r()<.27, broad=r(), cut=r(), seam=r(), bound=r()
  main.dir=book.rtl ? 'rtl' : 'ltr'
  main.style.setProperty('--pad',`max(18px,${2.5+5*r()}vw)`)
  main.style.setProperty('--size',`clamp(20px,${1.7+r()*.7}vw,34px)`)
  main.style.setProperty('--title',`clamp(66px,${8+13*book.pen}vw,290px)`)
  main.style.setProperty('--space',`${.39+book.bend*.46}em`)
  main.style.setProperty('--breadth',`${31+27*seam}%`)
  main.style.setProperty('--angle',`${page.direction*(2+5*book.spread)}deg`)
  if (broad<.32 && (bound<.26 || bound>=.8)) main.classList.add('vertical')
  if (stock<.48) main.classList.add('scallop')
  if (cut<.32) main.classList.add('loose')
  const apertures=r(), annotations=r(), atlas=r()
  if (annotations<.43) main.classList.add('annotated')
  if (apertures<.51) main.classList.add('pierced')
  if (book.orbit<.4) main.classList.add('endpaper')
  const tiles=new Map()
  function word(token,size,color=ink,down=false) {
    const count=book.vocabulary[token].length
    const canvas=el('canvas',down ? 'word down' : 'word')
    const width=Math.ceil(script.word(token,0,0,size,null,count))+4
    canvas.width=down ? size+4 : width
    canvas.height=down ? width : size+4
    const c=canvas.getContext('2d')
    if (size===52 && tiles.has(token)) {
      c.drawImage(tiles.get(token),0,0)
      return canvas
    }
    if (down) { c.translate(canvas.width,0);c.rotate(Math.PI/2) }
    script.word(token,2,(size+4)/2,size,color,count,count*size,c)
    if (size===52) tiles.set(token,canvas)
    return canvas
  }
  function link(target,cls,content) {
    const a=el('a',cls,content)
    a.href=filename(target);a.dataset.target=target
    a.setAttribute('aria-label',cls==='back' ? target ? `Return to page ${target}` : 'Home' : `Page ${target}`)
    return a
  }
  let number=0
  function note(target,limit=Infinity,source=id,clickable=true) {
    const p=el('p','copy'),marked=new Set()
    for (const token of passage(book,source,number++,target)) {
      const address=token.id, mention=page.links.includes(address) && !marked.has(address) && marked.size<2
      const text=word(address,52)
      const run=mention && clickable ? link(address,'name',text) : el('span','term',text)
      if (mention) marked.add(address)
      p.append(run)
      if (token.stop) {
        run.classList.add('stop')
        if (--limit<=0 && marked.size) break
      }
    }
    return p
  }
  function punch(mark) {
    const stamp=el('canvas','punch')
    stamp.width=stamp.height=120
    script.sign(mark,60,60,109,ink,1,stamp.getContext('2d'))
    return stamp
  }
  function plate(subject) {
    const canvas=el('canvas','model')
    surfaces.push({canvas,subject})
    return canvas
  }
  if (id) main.append(link(page.parent,'back',word(page.parent,52)))
  const title=el('h1','',word(id,372,ink,hanging))
  const titleLeaf=el('div','title',title)
  const dies=el('div','dies')
  // The repeated cut at the edge of two patterns is their index entry.
  for (const {subject,marks} of page.articles) {
    const tag=link(subject,'tag',punch(marks[0]))
    tag.append(word(subject,104))
    if (annotations<.43 && marks.length>1) dies.append(el('div','gloss',tag,note(subject,1)))
    else dies.append(tag)
  }
  const press=el('button','unfold',plate(id),el('span','tab',word(48+page.use,88)))
  if (apertures<.51) press.firstChild.after(stencil(book,script,id))
  press.type='button'
  press.setAttribute('aria-label','Open the cutaway')
  const specimen=el('div','specimen',press)
  const inner=el('div','inner',...book.vocabulary[id].map(punch),note(page.links[0],3,id,false))
  inner.id='inside'
  press.setAttribute('aria-controls',inner.id)
  specimen.append(inner)
  const intro=note(undefined,2)
  const companion=cut<.4 ? dies : intro, index=cut<.4 ? intro : dies
  titleLeaf.insertBefore(companion,cut<.4 ? title : null)
  const lead=el('article','lead')
  if (atlas>.68 && !hanging && annotations>.28) {
    lead.classList.add('concertina')
    lead.append(el('div','preface',title,intro),specimen,dies)
  } else if (hanging) {
    lead.classList.add('spine')
    lead.append(title,el('div','front',index,specimen,companion))
  } else if (seam<.32) {
    lead.append(titleLeaf,specimen,index)
  } else if (seam<.7) {
    lead.classList.add('jacket')
    lead.append(el('div','front',titleLeaf,index),specimen)
  } else {
    lead.classList.add('lap')
    lead.append(index,specimen,titleLeaf)
  }
  main.append(lead)

  // Sheets cut from the same edge nest together. Sometimes a whole sheet
  // carries one operation, sometimes several short entries share the fold.
  const body=el('article','body'), groups=new Map()
  const name=book.vocabulary[id], inserts=new Map()
  const detached=bound>=.26 && bound<.53, stepped=bound>=.53 && bound<.8
  if (detached) body.classList.add('proofs')
  if (stepped) body.classList.add('stepped')
  for(const [j,{subject,marks,plate:illustrated,paragraphs}] of page.articles.entries()) {
    const target=book.pages[subject]
    const start=name.indexOf(marks[0]), end=start+marks.length
    const edge=bound<.26 ? marks[0] : j
    if (!groups.has(edge)) groups.set(edge,el('div','folio'))
    const folio=groups.get(edge)
    const caption=link(subject,'legend',word(subject,220))
    const heading=el('h2','',caption,...marks.map(punch))
    const sheet=el('section','leaf')
    const printed=el('div','printed',...Array.from({length:paragraphs},()=>note(subject)))
    if (illustrated) {
      const image=link(subject,'image',plate(subject))
      const figure=el('figure','',image,el('figcaption','',word(48+target.use,68),word(subject,80)))
      if (detached) {
        // Pull the plates of one cut out of the prose. One long incision
        // can run through several sheets; shorter ones share a proof strip.
        if (!inserts.has(marks.length)) {
          const strip=el('div','pullout')
          inserts.set(marks.length,strip)
          folio.append(strip)
        }
        figure.style.setProperty('--extent',`${Math.round(20+local()*26)}vw`)
        inserts.get(marks.length).append(figure)
      } else if (stepped) printed.children[Math.min(start,paragraphs-1)].before(figure)
      else if (broad<.32 || target.direction<0 && broad<.71) printed.prepend(figure)
      else printed.children[Math.floor(local()*paragraphs)].after(figure)
    }
    const summary=el('summary','',punch(marks.at(-1)),word(48+target.use,88))
    summary.setAttribute('aria-label','Unfold construction note')
    const technique=note(id,3,subject,false)
    sheet.append(heading,printed,el('details','',summary,technique))
    if (stepped) {
      const shift=46/(name.length-1)
      sheet.style.setProperty('--before',`${start*shift}%`)
      sheet.style.setProperty('--after',`${(name.length-end)*shift}%`)
    }
    const tilt=(target.direction>0 ? 1 : -1)*(2+Math.floor(local()*9))
    sheet.style.setProperty('--lip',`${Math.abs(tilt)}%`)
    sheet.style.setProperty('--span',`${30+local()*26}%`)
    if (tilt<0) sheet.classList.add('counter')
    if (broad>.72) sheet.classList.add('full')
    if (atlas>.68 && illustrated) sheet.classList.add('protrude')
    if (marks.length>1) sheet.classList.add('repeated')
    if (detached && stock>.55) folio.prepend(sheet)
    else folio.append(sheet)
  }
  for(const folio of groups.values()) {
    if (!detached && folio.childElementCount>1) folio.classList.add('compound')
    body.append(folio)
  }
  main.append(body)

  let opened=false, amount=0, start=0, from=0
  function select(value,animate=false) {
    opened=value
    main.classList.toggle('open',opened)
    press.setAttribute('aria-expanded',String(opened))
    inner.hidden=!opened
    from=amount
    start=animate ? performance.now()/1000 : 0
    if (!animate) amount=Number(opened)
  }
  select(false)
  press.onclick=()=>{
    select(!opened,true)
    press.dispatchEvent(new Event('change',{bubbles:true}))
  }
  function paint(time,mouse) {
    if (start) {
      const t=time ? Math.min(1,Math.max(0,(time-start)/.78)) : 1
      amount=from+(Number(opened)-from)*t*t*(3-2*t)
      if(t===1) start=0
    }
    for(const surface of surfaces) {
      const {canvas,subject}=surface
      const rect=canvas.getBoundingClientRect()
      if (!rect.width || !rect.height || rect.bottom<0 || rect.top>innerHeight) continue
      const w=canvas.clientWidth,h=canvas.clientHeight
      const ratio=Math.min(1.7,devicePixelRatio,1440/Math.max(w,h))
      const drift=(innerHeight-rect.top-rect.bottom)/(innerHeight+h)
      const open=subject===id ? amount : time ? Math.max(0,1-Math.abs(drift)*1.6) : .74
      if (canvas.width!==Math.round(w*ratio) || canvas.height!==Math.round(h*ratio)) {
        canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
        surface.stills=null
      } else if (!time && surface.fixed===open) continue
      surface.fixed=time ? null : open
      const c=canvas.getContext('2d')
      c.resetTransform()
      c.clearRect(0,0,canvas.width,canvas.height)
      // In reduced motion, turn the same two impressions over rather than
      // rasterising the transparent folds again on every click.
      if (!time && subject===id) {
        surface.stills??=[]
        if (surface.stills[open]) {
          c.drawImage(surface.stills[open],0,0)
          continue
        }
      }
      c.scale(canvas.width/w,canvas.height/h)
      const render=book.vocabulary[subject][0]%2 ? cutPaper : pleat
      render(c,book,subject,w,h,open,time,time ? [mouse[0],mouse[1]+drift*.36] : [0,0])
      if (!time && subject===id) {
        const still=new OffscreenCanvas(canvas.width,canvas.height)
        still.getContext('2d').drawImage(canvas,0,0)
        surface.stills[open]=still
      }
    }
  }
  return {main,paint,select,readings:()=>main.classList.contains('open')}
}

import {stream,filename} from '../base.js'
import {passage} from '../v18/text.js'
import {writing} from './script.js'
import {metal} from './metal.js'
import {lathe} from './lathe.js'

function el(tag,cls,...contents) {
  const node=document.createElement(tag)
  node.className=cls
  node.append(...contents)
  return node
}

// The catalogue is bound by the material under examination. The principal
// cut and each cited fragment carry the actual strokes of their names.
export function publication(book,id) {
  const page=book.pages[id], r=stream(book.pages[0].seed^0x650)
  const local=stream(page.seed+187)
  const script=writing(el('canvas','').getContext('2d'),book)
  const main=el('main','specimen')
  const surfaces=[]
  const {stock,tone,ink}=book
  const hanging=r()<.25, tight=r()<.44, alternating=r()<.6
  const side=r()<.5, grain=r(), pitch=r()
  main.dir=book.rtl ? 'rtl' : 'ltr'
  if (side) main.classList.add('reverse')
  if (hanging) main.classList.add('hanging')
  if (tight) main.classList.add('dense')
  main.style.setProperty('--pad',`max(18px,${2.5+5*r()}vw)`)
  main.style.setProperty('--width',`${Math.round(22+28*book.orbit)}%`)
  main.style.setProperty('--area',`${Math.round(29+32*grain)}vw`)
  main.style.setProperty('--size',`clamp(18px,${1.4+pitch*.7}vw,28px)`)
  main.style.setProperty('--gap',`${.39+book.bend*.4}em`)
  main.style.setProperty('--title',`clamp(60px,${7+12*book.pen}vw,285px)`)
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
    a.append(content)
    return a
  }
  let number=0
  function note(target,limit=Infinity) {
    const p=el('p','copy'),marked=new Set()
    for (const token of passage(book,id,number++,target)) {
      const address=token.id, mention=page.links.includes(address) && !marked.has(address) && marked.size<2
      const text=word(address,52)
      const run=mention ? link(address,'name',text) : el('span','term',text)
      if (mention) marked.add(address)
      p.append(run)
      if (token.stop) {
        run.classList.add('stop')
        if (--limit<=0 && marked.size) break
      }
    }
    return p
  }
  function surface(subject,cls) {
    const canvas=el('canvas',cls)
    surfaces.push({canvas,subject,line:script.trace(subject)})
    return canvas
  }
  const title=el('h1','',word(id,372,ink,hanging))
  if (id) main.append(link(page.parent,'back',word(page.parent,52)))
  const lead=el('article','lead')
  const control=el('input','incidence')
  control.type='range';control.min=0;control.max=1000;control.value=Math.round(page.axis*1000)
  control.setAttribute('aria-label','Angle of illumination')
  const engraving=surface(id,'engraving')
  const mount=el('div','mount',engraving,control)
  const key=link(page.links[0],'key',word(page.links[0],110))
  const intro=note(undefined,1+Math.floor(book.bend*3))
  const colophon=el('div','colophon',key,word(48+page.use,64))
  const readings=el('div','readings')
  for(const subject of page.links) {
    const term=link(subject,'alternate',word(subject,112))
    term.style.fontSize=`clamp(18px,${1+book.pages[subject].axis*3}vw,52px)`
    readings.append(term)
  }
  // Drag the field or operate the rule underneath it. Vertical swipes still
  // belong to native scrolling; no global capture or scroll hijacking.
  const setAngle=e=>{
    const rect=engraving.getBoundingClientRect()
    control.value=Math.round(1000*(e.clientX-rect.left)/rect.width)
    control.dispatchEvent(new Event('input',{bubbles:true}))
  }
  engraving.onpointerdown=e=>{
    if (e.button!==0) return
    engraving.setPointerCapture(e.pointerId)
    setAngle(e)
  }
  engraving.onpointermove=e=>{ if (engraving.hasPointerCapture(e.pointerId)) setAngle(e) }
  const cut=stream(book.pages[0].seed^0x33518)
  const sweep=cut(),diagonal=cut(), broad=cut()<.46
  if (sweep<.29) {
    // Interrupt a transcription with its direct sources. The gloss and
    // its specimen share a baseline that only exists in this edition.
    main.classList.add('proof')
    const parallel=el('div','parallel')
    for (const [j,a] of [...readings.children].entries()) {
      const subject=Number(a.dataset.target)
      const row=el('div','variant',a)
      if (j%2 || diagonal>.42) row.append(note(subject,1))
      if (broad && j===1) row.prepend(title)
      parallel.append(row)
    }
    if (!broad) lead.append(title)
    const line=parallel.children[1]
    if (!broad || diagonal<.72) line.before(mount)
    else line.after(mount)
    lead.append(parallel,colophon,intro)
  } else if (sweep>.79) {
    main.classList.add('prismatic')
    const gate=el('div','gate',key,title)
    const caption=el('div','caption',readings,intro)
    lead.append(...(side ? [gate,mount,caption] : [caption,mount,gate]))
  } else if (stock<.27) {
    main.classList.add('frieze')
    lead.append(colophon,mount,el('div','preface',title,intro),readings)
  } else if (stock<.56) {
    main.classList.add('register')
    const panel=el('div','register-text',title,colophon,intro)
    lead.append(...(side ? [mount,panel] : [panel,mount]),readings)
  } else if (stock<.79) {
    main.classList.add('atlas')
    const samples=el('div','samples')
    for(const a of [...readings.children]) {
      a.prepend(surface(Number(a.dataset.target),'detail'))
      samples.append(a)
    }
    lead.append(el('div','preface',title,colophon),samples,mount,intro)
  } else {
    main.classList.add('scan')
    lead.append(readings,el('div','overlay',mount,title),colophon,intro)
  }
  main.append(lead)
  const body=el('article','body')
  for(const [j,act] of page.articles.entries()) {
    const {subject}=act,target=book.pages[subject]
    const heading=el('h2','',link(subject,'legend',word(subject,180)))
    const copy=el('div','transcription')
    const entry=el('section','leaf',heading)
    const right=alternating ? j%2===1 : target.direction<0
    if (diagonal>.59 && j%2===0) entry.classList.add('cross')
    if (sweep<.29 && act.plate) entry.classList.add('break')
    entry.style.setProperty('--cut',`${Math.round(target.axis*43)}%`)
    entry.style.setProperty('--depth',`${Math.round(19+39*local())}vw`)
    if (right) entry.classList.add('right')
    for(let i=0;i<act.paragraphs;i++) {
      const p=note(subject)
      if (broad && i===0) p.classList.add('extract')
      if (tone>.7 && i===1) p.prepend(link(subject,'rubric',word(subject,85)))
      copy.append(p)
    }
    if (target.water<.65) {
      const summary=el('summary','',word(48+target.use,50))
      summary.setAttribute('aria-label','Show second reading')
      const more=note(subject)
      for(const a of more.querySelectorAll('a')) a.replaceWith(a.firstElementChild)
      copy.append(el('details','',summary,more))
    }
    if (act.plate || act.inset || tone>.8) {
      const view=link(subject,'image',surface(subject,'plate'))
      const caption=el('figcaption','',word(subject,60),word(48+target.use,42))
      const figure=el('figure','',view,caption)
      if (grain<.33 || sweep>.79) copy.children[Math.floor(local()*act.paragraphs)].after(figure)
      else if (act.inset) entry.prepend(figure)
      else entry.append(figure)
      entry.classList.add('illustrated')
    }
    if (local()<pitch && !tight && !entry.classList.contains('cross')) entry.classList.add('paired')
    if (right && tone<.57) heading.after(copy)
    else entry.append(copy)
    body.append(entry)
  }
  main.append(body)
  function paint(time,mouse) {
    const t=control.valueAsNumber/1000
    for(const {canvas,subject,line} of surfaces) {
      const rect=canvas.getBoundingClientRect()
      if (!rect.width || !rect.height || rect.bottom<0 || rect.top>innerHeight) continue
      const w=rect.width,h=rect.height
      const ratio=Math.min(1.7,devicePixelRatio,1600/Math.max(w,h))
      if (canvas.width!==Math.round(w*ratio) || canvas.height!==Math.round(h*ratio)) {
        canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
      }
      const c=canvas.getContext('2d')
      c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0)
      const drift=time ? (innerHeight/2-rect.top-h/2)/(innerHeight+h) : 0
      const angle=Math.min(1,Math.max(0,t+drift*.22))
      const render=book.pages[subject].water<.42 ? lathe : metal
      const factor=Math.min(1,Math.sqrt(300000/(w*h)))
      c.scale(1/factor,1/factor)
      render(c,book,subject,w*factor,h*factor,line,angle,time,time ? mouse : [0,0])
    }
  }
  return {main,paint,control,readings:()=>control.value,select:value=>{control.value=value}}
}

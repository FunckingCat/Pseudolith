import {stream,filename} from '../base.js'
import {passage} from '../text.js'
import {writing} from './script.js'
import {assembly,draw} from './foundry.js'

function el(tag,cls,...contents) {
  const node=document.createElement(tag)
  node.className=cls
  node.append(...contents)
  return node
}

export function publication(book,id) {
  const {ink,dye,paper}=book, page=book.pages[id]
  const r=stream(book.pages[0].seed^0x3145), local=stream(page.seed+187)
  const script=writing(el('canvas','').getContext('2d'),book)
  const main=el('main','press'), shots=[], tiles=new Map()
  main.dir=book.rtl ? 'rtl' : 'ltr'
  const register=r(), density=r(), notch=r(), gauge=r()
  const pitch=book.orbit*.56+.44*register
  main.style.setProperty('--pad',`${1.2+register*4}vw`)
  main.style.setProperty('--gauge',`${Math.round(8+book.spread*29)}px`)
  main.style.setProperty('--size',`clamp(18px,${1.45+1.23*density}vw,38px)`)
  main.style.setProperty('--space',`${.3+book.bend*.45}em`)
  main.style.setProperty('--rule',`${1+Math.floor(gauge*8)}px`)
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
  function note(target,verse,limit,side) {
    const p=el('p','copy'),marked=new Set()
    for (const token of passage(book,id,verse,target,page.cast[side])) {
      const address=token.id, mention=page.links.includes(address) && !marked.has(address) && marked.size<2
      const text=word(address,52)
      p.append(mention ? link(address,'name',text) : el('span','term',text))
      if (mention) marked.add(address)
      if (token.stop) {
        p.lastElementChild.classList.add('stop')
        if (--limit<=0) break
      }
    }
    return p
  }
  if(id)main.append(link(page.parent,'back',word(page.parent,72)))
  function plate(subject,zoom,model=assembly(book,subject)) {
    const canvas=el('canvas','casting')
    const image=link(subject,'image',canvas)
    shots.push({canvas,model,zoom})
    return image
  }
  const lead=el('article','lead')
  const line=el('div','line')
  const probes=page.cast.map((die,i)=>{
    const key=el('button','probe',word(55+die%9,84))
    key.type='button'
    key.setAttribute('aria-label',i ? 'Cut through the assembly' : 'Fit the dies together')
    key.onclick=()=>{
      select(i)
      key.dispatchEvent(new Event('change',{bubbles:true}))
    }
    return key
  })
  const controls=el('div','tools',...probes)
  const model=assembly(book,id)
  const width=[model.W,model.H,model.D]
  const vertical=width[(5-model.axis)%3]>.92*width[(3-model.axis)%3]
  const title=el('h1',gauge>.6 ? 'slug' : '')
  const hero=plate(page.links[0],.89+gauge**3*.49,model)
  hero.classList.add('master')
  // Cut successive margins out of the remaining printable rectangle.
  // Thin dies put the inscription upright; flat dies push the register
  // across the sheet. Cut order decides which notes share an alignment.
  const bench=el('div','bench',controls,line)
  const cuts=[{node:title,tall:vertical,size:.11+.17*notch},
    {node:bench,tall:book.spread>.36,size:.21+.17*book.spread}]
  if(r()<.54)cuts.reverse()
  const extras=Math.min(3,Math.floor((1-pitch)*page.links.length*.86))
  for(let i=0;i<extras;i++) {
    const subject=page.links[i+1]
    const node=local()<register ? note(subject,20+i,1,i%2) : plate(subject,.9+notch*.45)
    cuts.splice(Math.floor(local()*(cuts.length+1)),0,{node,tall:local()<pitch,size:.16+.12*local()})
  }
  let slot=lead,w=1.65,h=1
  for(const {node,tall,size} of cuts) {
    const across=w/h>2.1 || w/h>.72 && tall || node.classList.contains('image') && w>1.3 && h<.86
    const first=local()<.5
    if(node===title)title.append(word(id,420,gauge>.6 ? paper : notch>.55 ? dye : ink,across))
    slot.classList.add(across ? 'across' : 'under')
    const rest=el('div','cut')
    const fraction=Math.min(.47,size/(across ? w/1.65 : h))
    const tracks=[fraction,1-fraction].map(n=>`minmax(${across ? '0' : 'min-content'},${n}fr)`)
    slot.style.setProperty('--tracks',(first ? tracks : tracks.reverse()).join(' '))
    slot.append(...(first ? [node,rest] : [rest,node]))
    if(across)w*=1-fraction
    else h*=1-fraction
    slot=rest
  }
  slot.append(hero)
  main.append(lead)

  const body=el('article','body'), chapters=[]
  const align=book.stock*.61+local()*.39
  const runs=Math.min(page.links.length-1,1+Math.floor(pitch*3))
  const lanes=Array.from({length:runs},()=>el('div','lane'))
  body.style.setProperty('--columns',lanes.map(()=>`minmax(0,${.6+local()}fr)`).join(' '))
  body.append(...lanes)
  const registerPlates=el('div','proofs')
  for(const [i,{subject,shared,plate:show,paragraphs}] of page.articles.entries()) {
    const die=page.cast.indexOf(shared[0]), section=el('section','')
    const heading=el('h2','',link(subject,'stamp',word(subject,220)))
    const count=1+Math.round((paragraphs-1)*(.32+density))
    const copy=Array.from({length:count},(_,j)=>note(subject,1+i*6+j,2+Math.floor(book.bend*6),j%2 ? 1-die : die))
    const figure=show && el('figure','',plate(subject,.85+notch*local()*.46),
      el('figcaption','',word(48+book.pages[subject].use,64),word(subject,68)))
    if(show)figure.style.setProperty('--depth',`${25+local()*45}vh`)
    if(show && align<.33)registerPlates.append(figure)
    else if(show && align>.65)copy.splice(Math.floor(local()*(count+1)),0,figure)
    const flow=el('div','flow',...copy)
    section.append(heading)
    if(show && !figure.parentElement) {
      section.classList.add('joint')
      section.style.setProperty('--share',`${30+local()*27}%`)
      if(local()<.5)section.append(figure,flow)
      else section.append(flow,figure)
    } else section.append(flow)
    if(align>.65)flow.classList.add('wrap')
    if(pitch<.34 && local()<.7) {
      section.style.setProperty('--start',`${Math.round(32*local())}%`)
      section.style.setProperty('--end',`${Math.round(23*local())}%`)
    }
    chapters.push({section,shared})
  }
  if(registerPlates.childElementCount) {
    if(book.rtl)body.prepend(registerPlates)
    else body.append(registerPlates)
  }
  main.append(body)
  let split=0,from=0,start=0
  // Pull the plates directly; a tap still follows the die's inscription.
  hero.draggable=false
  let pull, moved=false
  hero.onpointerdown=e=>{
    if(!e.isPrimary || e.button!==0)return
    pull={id:e.pointerId,x:e.clientX,at:split}
    moved=false
    hero.setPointerCapture(e.pointerId)
  }
  hero.onpointermove=e=>{
    if(e.pointerId!==pull?.id)return
    const dx=e.clientX-pull.x
    if(!moved && Math.abs(dx)<9)return
    moved=true
    split=Math.min(1,Math.max(0,pull.at+dx/Math.min(250,hero.clientWidth*.55)))
    hero.dispatchEvent(new Event('change',{bubbles:true}))
  }
  hero.onlostpointercapture=e=>{
    if(e.pointerId!==pull?.id)return
    pull=null
    if(!moved)return
    from=split;start=performance.now()/1000
    select(Number(split>.5))
    hero.dispatchEvent(new Event('change',{bubbles:true}))
  }
  hero.onclick=e=>{
    if(moved && e.detail){e.preventDefault();e.stopPropagation()}
  }
  function select(side) {
    if(Number(main.dataset.side)===side)return
    const die=page.cast[side]
    if(!main.hasAttribute('data-side'))split=side
    from=split;start=performance.now()/1000
    main.dataset.side=side
    probes.forEach((key,i)=>key.setAttribute('aria-pressed',String(i===side)))
    const order=chapters.slice().sort((a,b)=>b.shared.includes(die)-a.shared.includes(die))
    order.forEach(({section},i)=>lanes[i%runs].append(section))
    const opening=note(undefined,0,bench.parentNode.classList.contains('across') ? 3+Math.floor(density*4) : 1,side)
    line.replaceChildren(opening)
    const target=Number(opening.querySelector('a').dataset.target)
    hero.href=filename(target);hero.dataset.target=target;hero.setAttribute('aria-label',`Page ${target}`)
  }
  function paint(time,mouse) {
    const t=time ? Math.min(1,Math.max(0,(time-start)/.53)) : 1
    if(!pull || !moved)split=from+(Number(main.dataset.side)-from)*t*t*(3-2*t)
    for(const shot of shots) {
      const {canvas,model,zoom}=shot
      const subject=Number(canvas.parentElement.dataset.target)
      const rect=canvas.getBoundingClientRect()
      if(!rect.width || !rect.height || rect.bottom<0 || rect.top>=innerHeight)continue
      const k=Math.max(1.5,Math.min(devicePixelRatio,2))
      const w=Math.round(rect.width*k),h=Math.round(rect.height*k)
      const drift=time ? (innerHeight-rect.top-rect.bottom)/(innerHeight+rect.height) : 0
      const hover=canvas.parentElement.matches(':hover,:focus-visible')
      const yaw=time ? mouse[0]*.37+drift*.10+.019*Math.sin(time*1.25) : 0
      const pitch=time ? mouse[1]*.25+.06*drift : 0
      if(canvas.width!==w || canvas.height!==h){canvas.width=w;canvas.height=h}
      const c=canvas.getContext('2d')
      const travel=time ? mouse[model.axis%2]*.34+drift*.29 : 0
      draw(c,model,book,split*(1+travel),yaw,pitch,zoom*(hover ? 1.07 : 1),(ctx,[x,y],unit)=>{
        script.word(subject,x,y,unit*16,ink,book.vocabulary[subject].length,unit*62,ctx)
      })
    }
  }
  select(0)
  return {main,paint,select}
}

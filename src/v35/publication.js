import {stream,filename} from '../base.js'
import {passage} from '../text.js'
import {writing} from './script.js'
import {panorama} from './print.js'

function el(tag,cls,...contents) {
  const node=document.createElement(tag)
  node.className=cls
  node.append(...contents)
  return node
}

export function publication(book,id) {
  const page=book.pages[id], r=stream(book.pages[0].seed^0x35), local=stream(page.seed+187)
  const margin=3+r()*7, method=Math.floor(6*r()), density=r(), rise=r(), dark=r()>.39
  const binding=['inset','dusk','margin','scroll','foot','folio'][Math.floor(6*r())]
  const main=el('main',binding+(dark ? '' : ' day'))
  main.dir=book.rtl ? 'rtl' : 'ltr'
  main.style.setProperty('--pad',margin+'vw')
  main.style.setProperty('--size',`clamp(18px,${1.47+density*.77}vw,37px)`)
  main.style.setProperty('--measure',`${24+rise*12}%`)
  main.style.setProperty('--display',`${6+rise*6}vw`)
  main.style.setProperty('--space',`${.2+r()*.4}em`)
  const draw=writing(book),tiles=new Map(),views=[]
  const ink=dark ? book.ink : book.paper,mark=dark ? book.dye : book.colors[1]
  function word(token,size,color,down) {
    if(size!==56)return draw(token,size,color,down)
    const key=token+color
    if(!tiles.has(key))tiles.set(key,draw(token,size,color))
    const source=tiles.get(key),canvas=source.cloneNode()
    canvas.getContext('2d').drawImage(source,0,0)
    return canvas
  }
  function link(target,cls,content) {
    const a=el('a',cls,content)
    a.href=filename(target);a.dataset.target=target
    a.setAttribute('aria-label',cls==='back' ? target ? `Return to page ${target}` : 'Home' : `Page ${target}`)
    return a
  }
  function view(subject) {
    const image=el('canvas','vista')
    views.push({image,subject})
    return image
  }
  let verse=4
  function note(target,speaker,n,limit,lead=false) {
    const p=el('p','copy'),marked=new Set()
    for(const {id:token,stop} of passage(book,id,n,target,speaker)) {
      const mention=page.links.includes(token) && !marked.has(token) && marked.size<(lead ? 1 : 2)
      const tile=word(token,56,lead ? mention ? book.dye : book.ink : mention ? mark : ink)
      p.append(mention ? link(token,'name',tile) : el('span','term',tile))
      if(mention)marked.add(token)
      if(stop) {
        p.lastElementChild.classList.add('stop')
        if(--limit===0)break
      }
    }
    return p
  }
  const probes=['Near light','Distant light'].map((name,i)=>{
    const button=el('button','probe',word(55+page.cast[i]%9,76,book.ink))
    button.setAttribute('aria-label',name)
    button.onclick=()=>{
      select(i)
      button.dispatchEvent(new Event('change',{bubbles:true}))
    }
    return button
  })
  const line=el('div','line'),vertical=binding==='scroll' || binding==='margin' && rise>.37
  const title=el('h1','',word(id,300,book.ink,vertical))
  const lead=el('article','lead',el('div','horizon',view(id)),title,
    el('div','log',el('div','modes',...probes),line))
  if(id)lead.prepend(el('div','return',link(page.parent,'back',word(page.parent,72,book.ink))))
  // An observer can bind additional views into the opening spread. Their
  // shared marks identify the plates lit by the selected observer.
  const folds=stream(book.pages[0].seed^0x7d35)
  const leaves=folds()<.48 ? 0 : 1+Math.floor(folds()*3)
  const panels=[]
  if(leaves) {
    lead.classList.add('bound')
    const facing=el('div','facing')
    for(const subject of page.links.slice(0,leaves)) {
      const panel=link(subject,'image',view(subject))
      panel.style.flexGrow=.65+folds()*1.8
      panels.push(panel)
      facing.append(panel)
    }
    lead.append(facing)
  }
  main.append(lead)

  const body=el('article','body'),gallery=el('div','plates')
  const limit=2+Math.floor(r()*5), swap=r()>.5
  // Each account of the same view is bound differently: interleave plates,
  // collect them in a fold-out, or let some prose run past a fixed window.
  for(const [i,{subject,shared,plate,paragraphs}] of page.articles.entries()) {
    const heading=el('h2','',link(subject,'name',word(subject,176,mark)))
    const lines=Array.from({length:paragraphs},(_,j)=>note(subject,shared[j%shared.length],verse++,limit+j))
    const section=el('section','')
    const reverse=(i%2===0)!==swap
    const full=local()<.32, style=method===5 ? Math.floor(local()*5) : method
    section.style.setProperty('--split',`${32+local()*32}%`)
    section.style.setProperty('--indent',`${local()*23}%`)
    section.style.setProperty('--height',`${32+local()*52}vh`)
    if(reverse)section.classList.add('reverse')
    if(!plate && style!==1 && style!==2)section.classList.add('aside')
    else {
      const figure=el('figure','',link(subject,'image',view(subject)),
        el('figcaption','',word(subject,80,mark),...shared.map(v=>word(55+v%9,64,ink))))
      if(style===0) {
        section.classList.add('tide');lines.splice(full ? 0 : 1,0,figure)
      } else if(style===1) {
        section.classList.add('cliff')
        section.append(figure,el('div','diary',heading,...lines));body.append(section);continue
      } else if(style===2) {
        section.classList.add('leaf')
        if(!full) section.classList.add('narrow')
        lines.splice(reverse ? 0 : lines.length-1,0,figure)
      } else if(style===3) {
        figure.style.setProperty('--height',`${27+local()*44}vh`)
        gallery.append(figure);section.classList.add('aside')
      } else {
        section.classList.add('rift');lines.splice(Math.floor(local()*lines.length),0,figure)
      }
    }
    section.append(heading,...lines);body.append(section)
  }
  if(gallery.childElementCount) {
    if(swap)body.prepend(gallery)
    else body.append(gallery)
  }
  main.append(body)
  // Hold a point of the landscape to bring that distance into focus.
  // Releasing the pointer leaves the selected observer's account intact.
  let lens=null
  const horizon=lead.querySelector('.horizon')
  horizon.onpointerdown=e=>{
    if(!e.isPrimary || e.button!==0)return
    horizon.setPointerCapture(e.pointerId)
    horizon.onpointermove(e)
  }
  horizon.onpointermove=e=>{
    if(!horizon.hasPointerCapture(e.pointerId))return
    const box=horizon.getBoundingClientRect()
    lens=[(e.clientX-box.left)/box.width-.5,Math.min(1,Math.max(0,1-(e.clientY-box.top)/box.height))]
    horizon.dispatchEvent(new Event('change',{bubbles:true}))
  }
  horizon.onlostpointercapture=()=>{
    lens=null
    horizon.dispatchEvent(new Event('change',{bubbles:true}))
  }
  let focus=0
  function select(side) {
    if(Number(main.dataset.side)===side)return
    main.dataset.side=side
    probes.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===side)))
    const observer=page.cast[side]
    const related=page.links.filter(j=>book.pages[j].cast.includes(observer))
    for(const panel of panels) panel.classList.toggle('lit',related.includes(Number(panel.dataset.target)))
    const subject=related[side ? related.length-1 : 0]
    line.replaceChildren(note(subject,observer,side,binding==='margin' && !vertical ? 3 : 1,true))
  }
  function paint(time,mouse) {
    const target=lens ? lens[1] : Number(main.dataset.side)
    focus=time ? focus+(target-focus)*.135 : target
    for(const shot of views) {
      const {image,subject}=shot, box=image.getBoundingClientRect()
      if(!box.width || box.bottom<0 || box.top>=innerHeight) {
        if(box.bottom<-innerHeight || box.top>innerHeight*2)shot.print=null
        continue
      }
      const {clientWidth,clientHeight}=image
      const ratio=Math.min(Math.max(1,devicePixelRatio),1920/Math.max(clientWidth,clientHeight))
      const w=Math.round(clientWidth*ratio),h=Math.round(clientHeight*ratio)
      if(image.width!==w || image.height!==h){image.width=w;image.height=h;shot.print=null}
      shot.print??=panorama(book,subject,w,h)
      const travel=time ? (innerHeight-box.top-box.bottom)/(innerHeight+box.height) : 0
      const pan=(lens ? lens[0] : mouse[0])*1.18+travel*(book.rtl ? -.46 : .46)+Math.sin(time*.23)*.04
      shot.print(image.getContext('2d'),time,pan,mouse[1]*.8+travel,focus)
    }
  }
  select(0)
  return {main,paint,select}
}

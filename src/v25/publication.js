import {stream,filename} from '../base.js'
import {passage} from './text.js'
import {writing} from './script.js'
import {glass} from './glass.js'
import {silk} from './silk.js'
import {shoal} from './shoal.js'
import {exposures,gathering} from './exposures.js'

function el(tag,cls,...contents) {
  const node=document.createElement(tag)
  node.className=cls
  node.append(...contents)
  return node
}

export function publication(book,id) {
  const page=book.pages[id], r=stream(book.pages[0].seed^0x2599)
  const local=stream(page.seed+187), ink=book.ink
  const script=writing(el('canvas','').getContext('2d'),book)
  const main=el('main','journal'), surfaces=[]
  const axial=r()<.22, weight=r(), bank=r(), noteSize=r(), sweep=r()
  main.dir=book.rtl ? 'rtl' : 'ltr'
  main.style.setProperty('--pad',`max(18px,${2.5+5*r()}vw)`)
  main.style.setProperty('--size',`clamp(20px,${1.55+noteSize}vw,36px)`)
  main.style.setProperty('--title',`clamp(68px,${7+12*weight}vw,32vh)`)
  main.style.setProperty('--shore',`${Math.round(28+bank*21)}%`)
  main.style.setProperty('--gap',`${.49+book.bend*.31}em`)
  if(axial) main.classList.add('vertical')
  if(bank>.54) main.classList.add('east')
  if(sweep<.27) main.classList.add('brief')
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
  const render=subject=>book.pages[subject].use%2 ? silk : glass
  function specimen(subject,primary=false) {
    const canvas=el('canvas',primary ? 'habitat' : 'drawing')
    surfaces.push({canvas,subject,primary})
    return canvas
  }
  let number=0
  function note(target,limit=Infinity,plain=false) {
    const p=el('p','copy'),marked=new Set()
    for (const token of passage(book,id,number++,target)) {
      const address=token.id, mention=!plain && page.links.includes(address) && !marked.has(address) && marked.size<2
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
  if (id) main.append(link(page.parent,'back',word(page.parent,72)))
  const title=el('h1','',word(id,370,ink,axial))
  const sight=specimen(id,true)
  const lens=el('input','lens')
  lens.type='range';lens.min=0;lens.max=100;lens.value=0
  lens.setAttribute('aria-label','Focus on the interior')
  const scale=el('div','scale',word(55,74),lens,word(56,74))
  const field=el('div','field',sight,scale)
  const near=page.articles.reduce((a,b)=>a.overlap>b.overlap?a:b).subject
  const partner=link(near,'partner',word(near,140))
  const lead=el('article','lead')
  const invitation=el('div','cover',title,partner)
  const report=note(undefined,2)
  const method=stream(book.pages[0].seed^0x2555)()
  const interval=method<.27, gatheringMode=method>=.27 && method<.52
  const neighbors=el('div','company')
  for(const {subject,overlap} of page.articles) if (subject!==near) {
    const a=link(subject,'relative',word(subject,84))
    if(!gatheringMode && book.tone>.52 && overlap>.5) a.prepend(specimen(subject))
    if (!gatheringMode && sweep>.73 && overlap>.44) neighbors.append(el('div','entry',a,note(subject,1)))
    else neighbors.append(a)
  }
  if(interval) {
    main.classList.add('interval')
    lens.setAttribute('aria-label','Advance the motion study')
    field.prepend(scale)
    lead.append(invitation,field,el('div','excerpt',report,neighbors))
  } else if (gatheringMode) {
    main.classList.add('encounter')
    lens.setAttribute('aria-label','Observe the company at this moment')
    if (book.stock<.35) lead.append(invitation,field,neighbors,report)
    else if (book.spread<.32) lead.append(report,neighbors,field,invitation)
    else lead.append(neighbors,field,invitation,report)
  } else if(book.orbit>.66 && !axial) {
    lead.classList.add('notebook')
    const group=el('div','observations',invitation,report)
    for(const entry of [...neighbors.children]) {
      const line=el('div','aside',entry)
      if(entry.matches('a')) line.append(note(Number(entry.dataset.target),2))
      group.append(line)
    }
    lead.append(group,field)
  } else if(axial) lead.append(invitation,el('div','intro',report,field,neighbors))
  else if (book.pen<.31) {
    lead.classList.add('submerged')
    lead.append(invitation,field,report,neighbors)
  } else if (book.pen<.62) {
    lead.classList.add('pairs')
    lead.append(el('div','intro',invitation,report,neighbors),field)
  } else {
    lead.classList.add('panorama')
    lead.append(neighbors,field,invitation,report)
  }
  main.append(lead)

  // Compare groups seen together in the same interval. Illustrations sit
  // in the account, or in shared clearings between two accounts.
  const body=el('article','body'), sightings=new Map()
  const edition=stream(book.pages[0].seed^0x250a), grouping=edition(), chorus=edition(), gaps=edition()
  for(const encounter of page.articles) {
    const {overlap,subject}=encounter, earlier=book.pages[subject].arrive<page.arrive
    const group=grouping<.31 ? earlier : grouping<.69 ? Math.floor(overlap*2) : subject
    if (!sightings.has(group)) sightings.set(group,[])
    sightings.get(group).push({...encounter,earlier})
  }
  for (const group of sightings.values()) {
    const watch=el('div','watch'), plates=el('div','pool')
    if (group.length>1 && chorus>.47) watch.classList.add('choir')
    for(const {subject,earlier,plate,overlap,paragraphs} of group) {
      const heading=el('h2','',link(subject,'record',word(subject,200)))
      const section=el('section',earlier ? 'earlier' : 'later',heading)
      const texts=Array.from({length:paragraphs},()=>note(subject))
      const summary=el('summary','',word(48+book.pages[subject].use,84))
      summary.setAttribute('aria-label','Read a field note')
      if (plate) {
        const image=link(subject,'image',specimen(subject))
        const figure=el('figure','',image,el('figcaption','',word(subject,68),word(earlier?55:56,60)))
        figure.style.setProperty('--depth',`${Math.round(24+Math.min(1,overlap/2)*31)}vw`)
        if (group.length>1 && gaps<.41) plates.append(figure)
        else texts.splice(Math.floor(local()*(texts.length+1)),0,figure)
      }
      section.style.setProperty('--side',`${Math.round(Math.min(1,overlap/2)*37)}%`)
      const layout=stream(book.pages[subject].seed^0x178)()
      if (layout<.25) section.classList.add('dispatch')
      else if (layout<.48) section.classList.add('margin')
      else if (gaps>.68 && local()>.2) section.classList.add('shelf')
      else if(chorus<.36 || local()<.27) section.classList.add('curl')
      section.append(...texts,el('details','',summary,note(subject,3,true)))
      watch.append(section)
    }
    if (plates.childElementCount && gaps<.2) body.append(plates)
    body.append(watch)
    if (plates.childElementCount && gaps>=.2) body.append(plates)
  }
  main.append(body)

  // The field itself is a second way to move the focal plane. Keep native
  // vertical scrolling on touch screens and the range for keyboard access.
  function focusAt(e) {
    const rect=sight.getBoundingClientRect()
    const value=Math.max(0,Math.min(1,(e.clientX-rect.left)/rect.width))
    lens.value=Math.round((book.rtl ? 1-value : value)*100)
    lens.dispatchEvent(new Event('input',{bubbles:true}))
  }
  sight.onpointerdown=e=>{sight.setPointerCapture(e.pointerId);focusAt(e)}
  sight.onpointermove=e=>{if(sight.hasPointerCapture(e.pointerId)) focusAt(e)}
  let school,study,previous
  function paint(time,mouse) {
    const focal=lens.valueAsNumber/100
    if (gatheringMode && previous!==focal) {
      previous=focal
      const instant=page.arrive+focal*(page.depart-page.arrive)
      for(const link of lead.querySelectorAll('a')) {
        const peer=book.pages[link.dataset.target]
        link.classList.toggle('present',peer.arrive<=instant && instant<=peer.depart)
      }
    }
    for (const surface of surfaces) {
      const {canvas,subject,primary}=surface
      const rect=canvas.getBoundingClientRect()
      if (!rect.width || !rect.height || rect.bottom<0 || rect.top>innerHeight) continue
      const w=canvas.clientWidth,h=canvas.clientHeight, ratio=Math.min(1.6,devicePixelRatio,1440/Math.max(w,h))
      const drift=(innerHeight-rect.top-rect.bottom)/(innerHeight+h)
      const miniature=w<210
      const active=!!time && !miniature
      const focus=primary ? focal : active ? .5+.5*drift : .5
      if(canvas.width!==Math.round(w*ratio) || canvas.height!==Math.round(h*ratio)) {
        canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
      } else if(!active && surface.fixed===focus) continue
      surface.fixed=active ? -1 : focus
      const ctx=canvas.getContext('2d')
      ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0)
      ctx.clearRect(0,0,w,h)
      const cursor=active ? [mouse[0],mouse[1]+drift*.24] : [0,0]
      if (primary && (interval || gatheringMode)) {
        study??=(interval ? exposures : gathering)(book,id,render)
        study(ctx,w,h,active ? time : 0,cursor,focus)
        continue
      }
      if (primary && book.stock>.34) {
        school??=shoal(book,id,render)
        school(ctx,w,h,active ? time : 0,cursor,focus)
      }
      render(subject)(ctx,book,subject,w,h,active ? time : 0,cursor,focus)
    }
  }
  return {main,paint,lens,readings:()=>lens.value,select:value=>{lens.value=value}}
}

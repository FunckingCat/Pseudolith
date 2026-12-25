import { stream,filename } from './score.js'
import { passage } from './text.js'
import { writing } from './script.js'
import { light } from './light.js'
import { veil } from './veil.js'
import { prism } from './prism.js'

function element(tag,cls,...children) {
  const node=document.createElement(tag)
  node.className=cls
  node.append(...children)
  return node
}

// A continuous depth field. Words and apertures are native links; their
// current position in the text determines what the field is looking at.
export function publication(book,id) {
  const page=book.pages[id], r=stream(book.pages[0].seed^0x379200)
  const local=stream(page.seed+778)
  const main=element('main','environment')
  const screen=element('canvas','space')
  const script=writing(screen.getContext('2d'),book)
  const pulse=r(), offset=r(), vertical=r()<.22, reverse=page.direction<0
  const side=offset<.5 ? 'start' : 'end'
  main.dir=book.rtl ? 'rtl' : 'ltr'
  main.style.setProperty('--pad',`${3+5*r()}vw`)
  main.style.setProperty('--tracking',`${.32+.54*r()}em`)
  main.style.setProperty('--leading',`${1.43+.58*r()}em`)
  main.style.setProperty('--scale',`${Math.round(7+7*r())}vw`)
  main.style.setProperty('--side',side)
  main.append(screen)

  function word(token,size,color=book.ink,down=false) {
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
    const a=element('a',cls,content)
    a.href=filename(target)
    a.dataset.target=target
    a.setAttribute('aria-label',cls==='back' ? target ? `Return to page ${target}` : 'Home' : `Page ${target}`)
    return a
  }
  let paragraph=0
  function message(subject,limit=Infinity) {
    const p=element('p','copy'),cited=new Set()
    for (const token of passage(book,id,paragraph++,subject)) {
      const target=token.id
      const ref=page.links.includes(target) && !cited.has(target) && cited.size<3
      const signs=word(target,48,ref ? book.foil : book.ink)
      const entry=ref ? link(target,'citation',signs) : element('span','term',signs)
      if (ref) cited.add(target)
      p.append(entry)
      if (token.stop) {
        entry.classList.add('pause')
        if (--limit===0 && cited.size) break
      }
    }
    return p
  }
  if (id) main.append(link(page.parent,'back',word(page.parent,48)))
  const head=element('h1','name',word(id,378,book.ink,vertical))
  const address=page.articles[0].subject
  const call=link(address,'call',word(address,86,book.dye))
  const intro=message(undefined,1+Math.floor(pulse*2))
  const lead=element('article','lead')
  const surface=element('div','lens')
  lead.style.setProperty('--rest',`${Math.round(21+39*book.orbit)}svh`)
  // The channels of a broadcast share their spectrum, but not a single
  // sequence of panels. Each quotation can also be read as a whole voice.
  const channels=stream(book.pages[0].seed^0x177bb7)
  const bandwidth=channels(), timing=channels(), accent=channels(), pressure=channels()
  const divided=bandwidth<.32, chorus=timing>.68, narrow=accent<.38
  if (divided) main.classList.add('duplex')
  if (chorus) main.classList.add('chorus')
  if (narrow) main.classList.add('parallel')
  const channelsWide=2+Math.floor(pressure*3)
  main.style.setProperty('--streams',channelsWide)
  main.style.setProperty('--band',`${Math.round(30+27*timing)}%`)
  main.style.setProperty('--fall',`${Math.round(8+book.tilt*40)}vh`)
  main.style.setProperty('--lean',`${page.direction*Math.round(3+8*accent)}deg`)
  main.style.setProperty('--voice',`${Math.round(18+pressure*12)}px`)
  function utterance(target) {
    const answer=link(target,'call',word(target,128,book.ink))
    const pressure=book.pages[target].water
    answer.style.fontSize=`clamp(20px,${1.4+5.4*pressure**2}vw,92px)`
    return answer
  }
  if (divided) {
    // A listener can isolate an incoming field by holding the pointer
    // over a transmission or tabbing through its accompanying fragments.
    const slab=element('div','chamber',head,intro)
    const replies=element('div','voices')
    const take=Math.min(2+Math.floor(pulse*5),page.links.length)
    for (const target of page.links.slice(0,take)) {
      const answer=element('div','pairing',utterance(target))
      if (book.pages[target].axis>accent) answer.append(message(target,1))
      replies.append(answer)
    }
    lead.append(...(reverse ? [replies,slab] : [slab,replies]))
  } else if (chorus) {
    const reply=element('div','relay')
    for (const target of page.links) {
      const a=utterance(target)
      a.style.setProperty('--bias',`${Math.round(3+local()*37)}%`)
      reply.append(a)
    }
    lead.append(...(reverse ? [intro,reply,head] : [reply,head,intro]))
  } else if (narrow) {
    // Read a parallel translation in the margin without breaking the
    // flow of the original. The columns vary with the text, not the clock.
    const parallel=element('div','voices',intro)
    for (const source of page.links.slice(0,channelsWide-1)) {
      parallel.append(element('div','pairing',utterance(source),message(source,1)))
    }
    lead.append(...(side==='start' ? [head,parallel] : [parallel,head]))
  } else if (vertical) {
    lead.classList.add('upright')
    lead.append(head,call,surface,intro)
  } else if (pulse<.48) {
    lead.classList.add('signal')
    lead.append(intro,surface,head,call)
  } else {
    lead.classList.add('drift')
    lead.append(call,head,surface,intro)
  }
  if (reverse) main.classList.add('reverse')
  main.append(lead)

  const body=element('article','body'), regions=[],views=[]
  const continuous=r()<.46, annotations=r()<.64, flat=r()<.34
  for (const [j,article] of page.articles.entries()) {
    const {subject}=article, target=book.pages[subject]
    const heading=element('h2','',link(subject,'headline',word(subject,188,book.ink)))
    const region=element('section','record',heading)
    if (divided) region.classList.add('split')
    else if (narrow) region.classList.add('channels')
    else if (chorus) region.classList.add('call-response')
    else if (j%2===0 && book.scale>1) region.classList.add('rise')
    const share=target.axis*.54+.24
    region.style.setProperty('--width',`${Math.round(share*100)}%`)
    region.style.setProperty('--rail',`${Math.round((1-share)*(target.direction>0 ? .9 : .1)*100)}%`)
    region.style.setProperty('--rise',`${Math.round(10+local()*26)}vh`)
    if (!divided && !narrow && !chorus && (flat || continuous && j%2)) region.classList.add('broad')
    const contents=element('div','reading')
    for (let k=0;k<article.paragraphs;k++) contents.append(message(subject))
    if (annotations && article.paragraphs>=3) {
      const summary=element('summary','',word(48+target.use,50,book.dye))
      summary.setAttribute('aria-label','Open commentary')
      const note=message(subject)
      for (const a of note.querySelectorAll('a')) a.replaceWith(a.firstElementChild)
      contents.append(element('details','',summary,note))
    }
    region.append(contents)
    if (article.plate || article.inset) {
      const slice=element('canvas','projection')
      const scene=link(subject,'image',slice)
      scene.append(word(subject,104,book.ink))
      views.push({slice,subject})
      const caption=element('figcaption','',word(48+target.use,60,book.dye))
      const lens=element('figure','view',scene,caption)
      lens.style.setProperty('--cut',`${Math.floor(4+local()*24)}%`)
      lens.style.setProperty('--slit',`${Math.round(target.water*35)}%`)
      if (target.direction<0) lens.classList.add('reverse-cut')
      if (divided) {
        const field=element('div','transmission',heading,lens)
        region.prepend(field)
      } else if (narrow || chorus) contents.children[Math.floor(local()*article.paragraphs)].after(lens)
      else if (article.inset) heading.after(lens)
      else region.append(lens)
    }
    regions.push({region,subject})
    body.append(region)
  }
  main.append(body)

  const windowView=element('canvas','preview')
  screen.after(windowView)
  const planes=[element('canvas',''),element('canvas','')]
  const render=dest=>{
    const source=book.pages[dest]
    const mode=source.axis+book.tilt*.28
    if (mode<.43) return veil
    if (mode>.79) return prism
    return book.field===2 ? veil : light
  }
  let still
  function paint(time,mouse) {
    const w=screen.clientWidth,h=screen.clientHeight
    if (!w || !h) return
    const s=Math.min(devicePixelRatio,1.65,1840/Math.max(w,h))
    if (screen.width!==Math.round(w*s) || screen.height!==Math.round(h*s)) {
      screen.width=Math.round(w*s);screen.height=Math.round(h*s)
    }
    const c=screen.getContext('2d')
    c.setTransform(screen.width/w,0,0,screen.height/h,0,0)
    const focus=main.querySelector('a:focus-visible,a:hover')
    const point=time ? mouse : [0,0]
    const passage=h*.38
    let target=id,base=-lead.getBoundingClientRect().top,extent=lead.offsetHeight
    let next,blend=0,level=0
    for (const {subject,region} of regions) {
      const rect=region.getBoundingClientRect()
      const entering=h*.73-rect.top
      if (entering<passage) {
        if (entering>0) {
          next=subject
          const u=entering/passage
          blend=u*u*(3-2*u)
        }
        break
      }
      level++
      target=subject;base=entering-passage;extent=rect.height
    }
    function draw(dest,plane,position,opacity) {
      if (plane.width!==screen.width || plane.height!==screen.height) {
        plane.width=screen.width;plane.height=screen.height
      }
      const ctx=plane.getContext('2d')
      ctx.setTransform(plane.width/w,0,0,plane.height/h,0,0)
      ctx.fillStyle=book.paper;ctx.fillRect(0,0,w,h)
      const center=book.pages[dest].axis
      const light=ctx.createRadialGradient(w*center,h*.5,0,w*center,h*.5,Math.hypot(w,h)*.69)
      light.addColorStop(0,book.haze);light.addColorStop(1,book.paper)
      ctx.fillStyle=light;ctx.fillRect(0,0,w,h)
      render(dest)(ctx,book,dest,w,h,position,time,point)
      c.globalAlpha=opacity;c.drawImage(plane,0,0,w,h);c.globalAlpha=1
    }
    const key=`${level}:${base}:${extent}:${w}:${h}:${s}`
    if (time || still!==key) {
      const progress=Math.max(0,Math.min(1,base/extent))
      const distance=chorus ? progress**2 : narrow ? Math.sqrt(progress) : progress
      draw(target,planes[level%2],distance,1)
      if (blend) draw(next,planes[(level+1)%2],0,blend)
      still=time ? null : key
    }
    for (const {slice,subject} of views) {
      const rect=slice.parentElement.getBoundingClientRect()
      if (rect.bottom<0 || rect.top>h || !rect.width) continue
      const ratio=Math.min(1,780/rect.width)
      const width=Math.round(rect.width*ratio),height=Math.round(rect.height*ratio)
      if (slice.width!==width || slice.height!==height) {
        slice.width=width;slice.height=height
        const tile=document.createElement('canvas')
        tile.width=width;tile.height=height
        const frame=tile.getContext('2d')
        frame.fillStyle=book.paper;frame.fillRect(0,0,width,height)
        render(subject)(frame,book,subject,width,height,.22,0,[0,0])
        slice.getContext('2d').drawImage(tile,0,0)
      }
      const shift=time ? (rect.top/h-.4)*.13+mouse[0]*.034 : 0
      slice.style.transform=`scale(1.23) translateX(${shift*100}%)`
    }
    windowView.hidden=!focus
    if (focus) {
      const dest=Number(focus.dataset.target)
      const a=focus.getBoundingClientRect(),x=a.left+a.width/2,y=a.top+a.height/2
      const radius=Math.min(.59*Math.min(w,h),Math.max(a.width*.49,Math.min(w,h)*.3))
      const size=Math.round(Math.min(720,radius*2*s))
      if (windowView.width!==size) windowView.width=windowView.height=size
      const ctx=windowView.getContext('2d')
      ctx.fillStyle=book.paper;ctx.fillRect(0,0,size,size)
      render(dest)(ctx,book,dest,size,size,dest===target ? .76 : 0,time,point)
      windowView.style.cssText=`left:${x-radius}px;top:${y-radius}px;width:${radius*2}px;height:${radius*2}px`
    }
  }
  return {main,paint}
}

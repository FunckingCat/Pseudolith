import {stream,filename} from '../base.js'
import {passage} from './text.js'
import {writing} from './script.js'
import {mirror} from './mirror.js'
import {align} from './align.js'

function el(tag,cls,...contents) {
  const node=document.createElement(tag)
  node.className=cls
  node.append(...contents)
  return node
}

export function publication(book,id) {
  const page=book.pages[id], r=stream(book.pages[0].seed^0x271f)
  const local=stream(page.seed+187), ink=book.ink
  const script=writing(el('canvas','').getContext('2d'),book)
  const sky=el('canvas','reflection'), main=el('main','parallax',sky)
  const projections=[]
  const weight=r(), reading=r(), pivot=r(), turn=r(), height=r()
  main.dir=book.rtl ? 'rtl' : 'ltr'
  main.style.setProperty('--pad',`max(18px,${2+6*r()}vw)`)
  main.style.setProperty('--size',`clamp(20px,${1.68+.72*r()}vw,32px)`)
  main.style.setProperty('--title',`clamp(60px,${6+9*weight}vw,23vh)`)
  main.style.setProperty('--axis',`${Math.round(28+pivot*25)}%`)
  main.style.setProperty('--gap',`${.39+book.bend*.31}em`)
  if (reading<.29) main.classList.add('vertical')
  if (turn<.43) main.classList.add('reverse')
  if (height<.3) main.classList.add('continuous')
  const dispersion=r(),order=r()
  if(dispersion<.32) main.classList.add('cleft')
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
  // Each projection uses the name of its linked article.
  function cast(subject,active) {
    const canvas=el('canvas','facets')
    const name=word(subject,266)
    projections.push({canvas,subject,name,active})
    return canvas
  }
  const lead=el('article','lead')
  const title=el('h1','',word(id,330,ink,reading<.29))
  const next=page.articles.reduce((a,b)=>Math.abs(a.offset)<Math.abs(b.offset)?a:b).subject
  const match=link(next,'match',word(next,110))
  const move=el('button','resolve',cast(next,true))
  move.type='button'
  move.setAttribute('aria-label','Bring reflected inscription into focus')
  const account=el('div','account',note(next,1),note(next,3))
  const opening=el('div','opening',title,match)
  const left=el('div','left'),right=el('div','right')
  const marginal=order<.32 && reading>=.29
  for(const {subject,offset} of page.articles) if(!marginal && subject!==next) {
    const ref=link(subject,'correspondence',word(subject,100))
    const side=offset<0 ? left : right
    if (pivot>.68 || Math.abs(offset)<page.arc*.6 && weight<.41) side.append(el('div','facet',ref,note(subject,1)))
    else side.append(ref)
  }
  if (marginal) {
    lead.classList.add('marginalia')
    const records=el('div','records',opening)
    for (const {subject} of page.articles) if (subject!==next) {
      records.append(el('div','excerpt',link(subject,'correspondence',word(subject,110)),note(subject,2)))
    }
    lead.append(records,el('div','look',move,account))
  } else if(reading<.29) lead.append(opening,el('div','spine',left,move,account,right))
  else if (reading<.52) lead.append(left,opening,move,right,account)
  else if (reading<.79) lead.append(opening,el('div','translation',account,move),left,right)
  else lead.append(el('div','line',match,account),move,el('div','echo',left,title,right))
  main.append(lead)

  // A line crossing a plane can be read from either side. Read across a
  // pair of opposed inscriptions or down through the successive reflections.
  const body=el('article','body'), near=[],far=[]
  const edition=stream(book.pages[0].seed^0x2545), rhythm=edition(), stack=edition(), drift=edition()
  for (const {subject,paragraphs,offset,plate} of page.articles) {
    const heading=el('h2','',link(subject,'citation',word(subject,190)))
    const group=el('section',offset<0 ? 'receding' : 'approaching',heading)
    const blocks=Array.from({length:paragraphs},()=>note(subject))
    const depth=stream(book.pages[subject].seed^0x735)()
    if(depth<.24) group.classList.add('prism')
    else if(depth<.53) group.classList.add('medial')
    if(plate) {
      const image=link(subject,'image',cast(subject,false))
      const caption=el('figcaption','',word(subject,76),word(48+book.pages[subject].use,60))
      blocks.splice(Math.floor(local()*(paragraphs+1)),0,el('figure','',image,caption))
    }
    const cue=el('summary','',word(offset<0?55:56,88))
    cue.setAttribute('aria-label','Read the reverse inscription')
    group.append(...blocks,el('details','',cue,note(subject,3,true)))
    group.style.setProperty('--shift',`${Math.min(.6,Math.abs(offset/page.arc)*.56)*100}%`)
    group.style.setProperty('--height',`${Math.round(21+38*local())}vw`)
    if (depth>=.53 && stack>.72 && local()<.7) group.classList.add('doubled')
    else if (depth>=.53 && local()<drift) group.classList.add('drift')
    if (rhythm<.29 || rhythm<.58 && offset<0) near.push(group)
    else far.push(group)
  }
  if(near.length && far.length) {
    body.classList.add('parallel')
    body.append(el('div','side',...near),el('div','side',...far))
  } else {
    if (near.length) body.classList.add('slant')
    body.append(...near,...far)
  }
  main.append(body)

  let lock=0,from=0,start=0,target=0
  function select(on,animate=false) {
    target=Number(on)
    from=lock;start=animate?performance.now()/1000:0
    if (!animate) lock=target
    move.setAttribute('aria-pressed',String(on))
    main.classList.toggle('resolved',on)
  }
  select(false)
  move.onclick=()=>{
    select(!target,true)
    move.dispatchEvent(new Event('change',{bubbles:true}))
  }
  function paint(time,mouse) {
    if(start) {
      const t=time?Math.min(1,Math.max(0,(time-start)/1.07)):1
      lock=from+(target-from)*t*t*(3-2*t)
      if(t===1) {lock=target;start=0}
    }
    const width=innerWidth,height=innerHeight,ratio=Math.min(1.4,devicePixelRatio)
    const resize=sky.width!==Math.round(width*ratio)||sky.height!==Math.round(height*ratio)
    if(resize){sky.width=Math.round(width*ratio);sky.height=Math.round(height*ratio)}
    const pointer=time ? mouse : [0,0]
    if (time || resize || sky.fixed!==lock) {
      const ctx=sky.getContext('2d')
      ctx.setTransform(sky.width/width,0,0,sky.height/height,0,0)
      mirror(ctx,book,id,width,height,time,[pointer[0],pointer[1]*.6+(time ? Math.sin(scrollY/height)*.2 : 0)],lock)
      sky.fixed=time ? -1 : lock
    }
    for (const item of projections) {
      const {canvas,subject,name,active}=item
      const rect=canvas.getBoundingClientRect()
      if (!rect.width || !rect.height || rect.bottom<0 || rect.top>innerHeight) continue
      const w=canvas.clientWidth,h=canvas.clientHeight
      const level=active ? lock : time ? Math.max(0,1-Math.abs(height-rect.top-rect.bottom)/height) : .59
      if(canvas.width!==Math.round(w*ratio) || canvas.height!==Math.round(h*ratio)) {
        canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
        item.original=null
      } else if(!time && item.fixed===level) continue
      item.fixed=time ? -1 : level
      const c=canvas.getContext('2d')
      c.resetTransform();c.clearRect(0,0,canvas.width,canvas.height)
      if(!time && !level && item.original) {
        c.drawImage(item.original,0,0)
        continue
      }
      c.scale(canvas.width/w,canvas.height/h)
      const scale=Math.min(.72*w/name.width,.53*h/name.height)
      c.save();c.translate((w-scale*name.width)/2,(h-scale*name.height)/2)
      align(c,book,subject,name.width*scale,name.height*scale,time,pointer,level,name)
      c.restore()
      if(!time && !level) {
        item.original=new OffscreenCanvas(canvas.width,canvas.height)
        item.original.getContext('2d').drawImage(canvas,0,0)
      }
    }
  }
  return {main,paint,select,readings:()=>main.classList.contains('resolved')}
}

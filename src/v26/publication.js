import {stream,filename} from '../base.js'
import {passage} from './text.js'
import {writing} from './script.js'
import {tear} from './tear.js'
import {carbon} from './carbon.js'

function el(tag,cls,...contents) {
  const node=document.createElement(tag)
  node.className=cls
  node.append(...contents)
  return node
}

export function publication(book,id) {
  const page=book.pages[id], r=stream(book.pages[0].seed^0x26af)
  const local=stream(page.seed+187), ink=book.ink
  const script=writing(el('canvas','').getContext('2d'),book)
  const main=el('main','exchange'), surfaces=[]
  const axial=r()<.2, distance=r(), column=r(), tilt=r(), width=r()
  main.dir=book.rtl ? 'rtl' : 'ltr'
  main.style.setProperty('--pad',`max(18px,${2+5*r()}vw)`)
  main.style.setProperty('--size',`clamp(22px,${1.66+.89*r()}vw,38px)`)
  main.style.setProperty('--title',`clamp(65px,${8+13*distance}vw,28vh)`)
  main.style.setProperty('--measure',`${Math.round(27+column*31)}%`)
  main.style.setProperty('--gap',`${.39+book.bend*.31}em`)
  main.style.setProperty('--slant',`${Math.round(10*tilt-5)}deg`)
  if(axial) main.classList.add('vertical')
  if(column>.63) main.classList.add('slip')
  if(width<.42) main.classList.add('wide')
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
  const controls=[]
  function copy(subject,cls) {
    const canvas=el('canvas',cls)
    surfaces.push({canvas,subject})
    return canvas
  }
  function packet(author) {
    const envelope=el('div','packet')
    for (const subject of book.pages[author].layers) {
      const image=copy(subject,'impression')
      const r=stream(book.pages[subject].seed^0x5026)
      const x=(r()-.5)*36, y=(r()-.5)*31
      image.style.setProperty('--x',`${x}%`)
      image.style.setProperty('--y',`${y}%`)
      image.style.setProperty('--roll',`${(r()-.5)*40}deg`)
      envelope.append(image)
    }
    return envelope
  }
  function signature(subject) {
    const image=copy(subject,'seal'), label=word(subject,94)
    const button=el('button','signature',image,label)
    button.type='button'
    button.dataset.author=subject
    button.setAttribute('aria-label',`Include contribution ${subject}`)
    button.setAttribute('aria-pressed','true')
    controls.push(button)
    return button
  }
  const lead=el('article','lead'), letter=packet(id)
  const title=el('h1','',word(id,370,ink,axial))
  const recipient=page.copies[0]??page.links[0]
  const address=link(recipient,'address',word(recipient,110))
  const opening=note(undefined,2)
  const underprint=note(recipient,3,true)
  underprint.classList.add('draft')
  letter.append(underprint)
  const legends=el('div','legends')
  for(const author of page.layers) {
    const stamp=signature(author)
    if(author!==id && book.spread>.51) legends.append(el('div','annotation',stamp,note(author,1)))
    else legends.append(stamp)
  }
  const head=el('div','heading',address,title)
  const exchange=el('div','dispatch',letter,legends)
  if (axial) lead.append(head,el('div','post',opening,exchange))
  else if (book.pen<.3) lead.append(opening,exchange,head)
  else if (book.pen<.53) lead.append(head,opening,exchange)
  else if (book.pen<.78) lead.append(el('div','post',head,opening,legends),letter)
  else lead.append(address,el('div','poster',letter,title),legends,opening)
  main.append(lead)

  // Original messages and replies can be read in sequence, by contributor,
  // or as a common illustrated correspondence with marginal quotations.
  const body=el('article','body'), proof=el('div','prints'), letters=new Map()
  const edition=stream(book.pages[0].seed^0x260b), binding=edition(), split=edition(), flow=edition()
  for(const {subject,plate,paragraphs} of page.articles) {
    const sent=book.pages[subject], quoted=page.copies.includes(subject)
    const heading=el('h2','',link(subject,'nameplate',word(subject,210)))
    const entry=el('section',quoted ? 'source' : 'reply',heading)
    entry.dataset.author=subject
    const passages=Array.from({length:paragraphs},()=>note(subject))
    if(plate) {
      const image=link(subject,'image',packet(subject))
      const figure=el('figure','',image,el('figcaption','',word(subject,64),word(quoted?55:56,60)))
      figure.style.setProperty('--depth',`${Math.round(20+local()*27)}vw`)
      if(flow<.31) proof.append(figure)
      else passages.splice(Math.floor(local()*(paragraphs+1)),0,figure)
    }
    const summary=el('summary','',word(48+sent.use,76))
    summary.setAttribute('aria-label','Open a postscript')
    entry.append(...passages,el('details','',summary,note(subject,3,true)))
    entry.style.setProperty('--advance',`${Math.round(local()*31)}%`)
    if (sent.use<3 && split>.4) entry.classList.add('marginal')
    else if (local()<.45) entry.classList.add('column')
    const group=binding<.33 ? quoted : binding<.61 ? sent.copies[0] : subject
    if(!letters.has(group)) letters.set(group,el('div','bundle'))
    letters.get(group).append(entry)
  }
  for(const group of letters.values()) {
    if(group.childElementCount>1 && split<.64) group.classList.add('notes')
    if(proof.childElementCount && flow<.15 && !proof.parentNode) body.append(proof)
    body.append(group)
  }
  if(proof.childElementCount && !proof.parentNode) body.append(proof)
  main.append(body)

  function select(indices) {
    for(const [i,key] of controls.entries()) {
      const show=!indices.includes(i)
      key.setAttribute('aria-pressed',String(show))
      letter.children[i].classList.toggle('lifted',!show)
      for(const entry of body.querySelectorAll(`section[data-author="${key.dataset.author}"]`)) entry.classList.toggle('isolated',!show)
    }
    letter.classList.toggle('blank',indices.length===controls.length)
  }
  const readings=()=>controls.flatMap((button,i)=>button.getAttribute('aria-pressed')==='false' ? [i] : [])
  for(const [i,key] of controls.entries()) key.onclick=()=>{
    const current=readings()
    select(current.includes(i) ? current.filter(j=>j!==i) : [...current,i])
    key.dispatchEvent(new Event('change',{bubbles:true}))
  }
  function paint(time,mouse) {
    for(const surface of surfaces) {
      const {canvas,subject}=surface
      const rect=canvas.getBoundingClientRect()
      if (!rect.width || !rect.height || rect.bottom<0 || rect.top>innerHeight) continue
      const w=canvas.clientWidth,h=canvas.clientHeight
      const ratio=Math.min(1.45,devicePixelRatio,(letter.contains(canvas)?1100:760)/Math.max(w,h))
      const fixed=!time || canvas.classList.contains('seal') || !letter.contains(canvas)
      if(canvas.width!==Math.round(w*ratio) || canvas.height!==Math.round(h*ratio)) {
        canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
      } else if (fixed && surface.fixed) continue
      surface.fixed=fixed
      const ctx=canvas.getContext('2d')
      ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0)
      ctx.clearRect(0,0,w,h)
      const drift=(innerHeight-rect.top-rect.bottom)/(innerHeight+h)
      const render=book.pages[subject].use%2 ? carbon : tear
      render(ctx,book,subject,w,h,fixed ? 0 : time,fixed ? [0,0] : [mouse[0],mouse[1]+drift*.31],word)
    }
  }
  return {main,paint,select,readings}
}

import {stream,filename} from '../base.js'
import {passage} from './text.js'
import {writing} from './script.js'
import {print} from './heat.js'
import {bloom} from './bloom.js'

function el(tag,cls,...contents) {
  const node=document.createElement(tag)
  node.className=cls
  node.append(...contents)
  return node
}

export function publication(book,id) {
  const page=book.pages[id], r=stream(book.pages[0].seed^0x2800)
  const local=stream(page.seed+187), ink=book.ink
  const script=writing(el('canvas','').getContext('2d'),book)
  const main=el('main','almanac'), sheets=[]
  const width=r(), line=r(), verso=r(), open=r(), dotted=r()<.44
  main.dir=book.rtl ? 'rtl' : 'ltr'
  main.style.setProperty('--pad',`max(18px,${2.5+5*r()}vw)`)
  main.style.setProperty('--size',`clamp(21px,${1.7+.64*r()}vw,32px)`)
  main.style.setProperty('--title',`clamp(76px,${10+14*line}vw,28vh)`)
  main.style.setProperty('--axis',`${Math.round(25+width*28)}%`)
  main.style.setProperty('--gap',`${.39+book.bend*.31}em`)
  if (dotted) main.classList.add('dot')
  if (verso>.53) main.classList.add('reverse')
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
  function note(target,limit=Infinity,plain=false,hot=false,verse=number++) {
    const p=el('p','copy'),marked=new Set()
    for (const token of passage(book,id,verse,target,hot)) {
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
  const companion=page.articles.reduce((a,b)=>Math.abs(a.offset)>Math.abs(b.offset)?a:b).subject
  const title=el('h1','',word(id,338,ink,line<.16))
  const picture=el('canvas','thermal')
  const paper=print(book,id,word(companion,284))
  const pin=el('button','keep',word(48+page.use,110))
  pin.type='button'
  pin.setAttribute('aria-label','Keep the hidden verse visible')
  const credit=link(companion,'credit',word(companion,126))
  const panel=el('div','panel',pin,credit)
  const verse=number++
  const couplet=el('div','couplet',note(companion,2,false,false,verse),note(companion,2,false,true,verse))
  const links=el('div','metres')
  for(const entry of page.articles) if (entry.subject!==companion) {
    const ref=link(entry.subject,'metre',word(entry.subject,116))
    if(book.tone<.42) links.append(el('div','excerpt',ref,note(entry.subject,1)))
    else links.append(ref)
  }
  const lead=el('article','lead')
  if(open<.28) {
    lead.classList.add('flood')
    lead.append(panel,picture,title,couplet,links)
  } else if(open<.55) {
    lead.classList.add('verse')
    lead.append(el('div','prelude',title,links),picture,el('div','reading',panel,couplet))
  } else if(open<.8) {
    lead.classList.add('margin')
    lead.append(el('div','reading',panel,couplet,title),el('div','print',picture,links))
  } else {
    lead.classList.add('broadside')
    lead.append(links,el('div','overprint',picture,title),panel,couplet)
  }
  main.append(lead)

  // Longer poems interleave voices at the line break. Smaller ones gather
  // around a shared colour plate or run down a single margin.
  const body=el('article','body'), inked=[], cold=[]
  const spread=stream(book.pages[0].seed^0xf1a9), binding=spread(), gap=spread(), flow=spread()
  for (const {subject,offset,plate,paragraphs} of page.articles) {
    const opening=el('h2','',link(subject,'poem',word(subject,212)))
    const stanzas=Array.from({length:paragraphs},(_,j)=>note(subject,Infinity,false,j%2===1))
    const section=el('section',offset<0 ? 'morning' : 'noon',opening)
    if(plate) {
      const image=el('canvas','sample')
      sheets.push({subject,image})
      const figure=el('figure','',link(subject,'image',image),el('figcaption','',word(subject,76),word(48+book.pages[subject].use,70)))
      const after=Math.round((offset/page.arc+.5)*paragraphs)
      stanzas.splice(Math.max(0,after),0,figure)
    }
    const cue=el('summary','',word(55+book.pages[subject].use,68))
    cue.setAttribute('aria-label','Read the answering stanza')
    section.append(...stanzas,el('details','',cue,note(subject,3,true,true)))
    const beat=stream(book.pages[subject].seed^0x1833)()
    section.style.setProperty('--pause',`${Math.round(local()*27)}%`)
    section.style.setProperty('--extent',`${Math.round(22+beat*31)}vw`)
    if (beat<.31) section.classList.add('interlude')
    else if (flow+beat>1.3) section.classList.add('duet')
    else if (gap<.5) section.classList.add('mirror')
    if(binding<.35 && offset<0) cold.push(section)
    else inked.push(section)
  }
  if(inked.length && cold.length) {
    body.classList.add('opposed')
    body.append(el('div','side',...cold),el('div','side',...inked))
  } else if(binding>.74) {
    // Set all first stanzas together, then take up the longer versions.
    const prologue=el('div','prologue')
    for (const group of [...cold,...inked]) {
      const subject=Number(group.querySelector('.poem').dataset.target)
      const first=group.querySelector('p')
      prologue.append(el('div','source',link(subject,'metre',word(subject,116)),first))
    }
    body.append(prologue,...cold,...inked)
  } else body.append(...cold,...inked)
  main.append(body)

  function select(on,animate=false) {
    paper.pin(on,animate)
    pin.setAttribute('aria-pressed',String(on))
    main.classList.toggle('warm',on)
  }
  function rub(e) {
    const rect=picture.getBoundingClientRect()
    paper.rub((e.clientX-rect.left)/rect.width,(e.clientY-rect.top)/rect.height)
  }
  picture.onpointermove=picture.onpointerdown=rub
  pin.onclick=()=>{
    select(!main.classList.contains('warm'),true)
    pin.dispatchEvent(new Event('change',{bubbles:true}))
  }
  select(false)
  function paint(time,mouse) {
    const rect=picture.getBoundingClientRect()
    if (rect.width && rect.height && rect.bottom>=0 && rect.top<innerHeight) {
      const drift=(innerHeight-rect.top-rect.bottom)/(innerHeight+rect.height)
      paper.draw(picture,time,mouse,drift)
    }
    for(const sheet of sheets) {
      const {image,subject}=sheet
      const bounds=image.getBoundingClientRect()
      if(!bounds.width || !bounds.height || bounds.bottom<0 || bounds.top>innerHeight)continue
      const w=image.clientWidth,h=image.clientHeight, ratio=Math.min(1.42,devicePixelRatio,960/Math.max(w,h))
      const hot=main.classList.contains('warm')
      if (image.width!==Math.round(w*ratio)||image.height!==Math.round(h*ratio)) {
        image.width=Math.round(w*ratio);image.height=Math.round(h*ratio)
      } else if(sheet.hot===hot) continue
      sheet.hot=hot
      const c=image.getContext('2d')
      c.clearRect(0,0,image.width,image.height)
      bloom(c,book,subject,image.width,image.height,hot)
    }
  }
  return {main,paint,select,readings:()=>main.classList.contains('warm')}
}

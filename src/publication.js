import {stream,filename} from './score.js'
import {passage} from './text.js'
import {writing} from './script.js'
import {theatre} from './theatre.js'

function el(tag,cls,...contents) {
  const node=document.createElement(tag)
  node.className=cls
  node.append(...contents)
  return node
}

export function publication(book,id) {
  const page=book.pages[id], r=stream(book.pages[0].seed^0x29af)
  const local=stream(page.seed+187), ink=book.ink
  const script=writing(el('canvas','').getContext('2d'),book)
  const stage=theatre(book), shots=[]
  const main=el('main','comic')
  main.dir=book.rtl ? 'rtl' : 'ltr'
  main.style.setProperty('--pad',`${r()*7}vw`)
  main.style.setProperty('--size',`clamp(22px,${1.7+.64*r()}vw,32px)`)
  main.style.setProperty('--gutter',`${Math.round(4+r()*17)}px`)
  main.style.setProperty('--gap',`${.39+book.bend*.31}em`)
  main.style.setProperty('--radius',book.pen>.5 ? '0' : `${.3+book.pen*4}em`)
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
  let number=1
  function note(target,limit=Infinity,plain=false,speaker,verse=number++) {
    const p=el('p','copy'),marked=new Set()
    for (const token of passage(book,id,verse,target,speaker)) {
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
  const angle=(r()+page.use*.067)%1, cut=r(), framing=r()
  const title=el('h1','',word(id,300,ink,angle<.22))
  const line=el('div','line')
  const actors=page.cast.map((speaker,i)=>{
    const image=el('canvas','sprite')
    const key=el('button','actor',image,word(55+speaker%9,76))
    key.type='button'
    key.setAttribute('aria-label',`Read delegate ${speaker+1}`)
    key.onclick=()=>{
      select(i)
      key.dispatchEvent(new Event('change',{bubbles:true}))
    }
    return key
  })
  function shot(subject,solo=false) {
    const image=el('canvas','frame')
    shots.push({image,subject,solo})
    return link(subject,'image',image)
  }
  const credits=el('div','credits')
  for(const a of page.articles) credits.append(link(a.subject,'episode',word(a.subject,112)))
  const lead=el('article','lead')
  const cutaway=()=>shot(page.links[0],true)
  const landscape=angle>=.22 && angle<.44 ? el('canvas','horizon') : null
  if(angle<.22) {
    lead.classList.add('vertical')
    lead.append(title,line,...actors,credits,cutaway())
  } else if(angle<.44) {
    lead.classList.add('burst')
    lead.append(landscape,el('div','byline',title,credits),...actors,line)
  } else if(angle<.68) {
    lead.classList.add('reel')
    const replies=page.cast.map((speaker,i)=>{
      const target=page.articles.find(a=>a.shared.includes(speaker)).subject
      return el('div','reply',actors[i],note(target,2,false,speaker))
    })
    lead.append(line,replies[0],title,cutaway(),replies[1],credits)
  } else if(angle<.85) {
    lead.classList.add('aside')
    const frames=el('div','rushes',...page.links.map(subject=>shot(subject,true)))
    lead.append(el('div','booth',title,...actors),el('div','asideText',line,frames,credits))
  } else {
    lead.classList.add('reverse')
    lead.append(cutaway(),line,title,...actors,credits)
  }
  main.append(lead)

  // Cut on a change of speaker, not at a fixed paragraph count. In some
  // editions, paired encounters run as one long conversation across frames.
  const body=el('article','body'), strips=[]
  for(const {subject,shared,plate,paragraphs} of page.articles) {
    const section=el('section','')
    section.dataset.subject=subject
    const speaker=shared[0], other=page.cast.find(a=>a!==speaker)
    const r=stream(book.pages[subject].seed^0x7365)
    const framingHere=r(), solo=shared.length===1 && framingHere>.28
    const heading=el('h2','',link(subject,'episode',word(subject,176)))
    const lines=Array.from({length:paragraphs},(_,j)=>{
      const actor=j%2 ? other : speaker
      const p=note(subject,Infinity,false,actor)
      p.classList.add(actor===page.cast[0] ? 'first' : 'second')
      return p
    })
    const cue=el('summary','',word(55+speaker%9,68))
    cue.setAttribute('aria-label','Read a private reply')
    const post=el('details','',cue,note(subject,3,true,speaker))
    const figure=el('figure','')
    if(plate) {
      figure.append(shot(subject,solo),el('figcaption','',word(subject,76),word(55+speaker%9,72)))
      figure.style.setProperty('--height',`${Math.round(24+r()*42)}vh`)
    }
    section.append(heading)
    if(framingHere<cut*.8) {
      section.className='closeup'
      if(plate)section.append(figure)
      section.append(el('div','conversation',...lines,post))
    } else {
      section.className=framingHere>.67 ? 'alternating' : 'chorus'
      if(plate)lines.splice(Math.floor(local()*(paragraphs+1)),0,figure)
      section.append(...lines,post)
    }
    if(framing<.36 && shared.length===2) strips.unshift(section)
    else strips.push(section)
  }
  if(framing>.63) {
    const stripsByVoice=page.cast.map(()=>el('div','strip'))
    strips.forEach((section,i)=>{
      const shared=page.articles[i].shared
      const side=shared.length===2 ? i%2 : page.cast.indexOf(shared[0])
      stripsByVoice[side].append(section)
    })
    if(stripsByVoice.every(s=>s.childElementCount)) {
      body.classList.add('parallel')
      body.append(...stripsByVoice)
    } else body.append(...strips)
  } else body.append(...strips)
  main.append(body)

  const order=Array.from(body.children)
  function select(side) {
    const speaker=page.cast[side]
    if(Number(main.dataset.side)===side)return
    main.dataset.side=side
    // Move the chosen speaker's recollections ahead of second-hand accounts.
    if(body.classList.contains('parallel')) body.append(order[side],order[1-side])
    else {
      const witnessed=node=>book.pages[node.dataset.subject].cast.includes(speaker)
      body.append(...order.slice().sort((a,b)=>witnessed(b)-witnessed(a)))
    }
    actors.forEach((key,i)=>key.setAttribute('aria-pressed',String(i===side)))
    const opening=note(undefined,1,false,speaker,0)
    const reply=Number(opening.querySelector('a').dataset.target)
    line.replaceChildren(link(reply,'episode',word(reply,112)),opening)
  }
  function paint(time,mouse) {
    const side=Number(main.dataset.side)
    for(const [i,key] of actors.entries()) {
      const image=key.firstChild, rect=image.getBoundingClientRect()
      if(!rect.width || rect.bottom<0 || rect.top>=innerHeight) continue
      const c=image.getContext('2d')
      if(image.width!==100){image.width=100;image.height=80}
      c.clearRect(0,0,100,80)
      c.drawImage(stage.portrait(page.cast[i],(i===0)!==book.rtl ? 1 : -1,time,i===side),0,0)
    }
    if(landscape && landscape.clientWidth && landscape.getBoundingClientRect().bottom>=0) {
      const h=Math.max(60,Math.round(238*landscape.clientHeight/landscape.clientWidth))
      if(landscape.height!==h || landscape.width!==238){landscape.width=238;landscape.height=h}
      stage.panel(landscape,id,time,mouse,null,false,0)
    }
    for(const {image,subject,solo} of shots) {
      const rect=image.getBoundingClientRect()
      if(!rect.width || !rect.height || rect.bottom<0 || rect.top>=innerHeight)continue
      const k=Math.min(.38,300/Math.max(rect.width,rect.height))
      const w=Math.round(rect.width*k),h=Math.round(rect.height*k)
      if(image.width!==w || image.height!==h){image.width=w;image.height=h}
      const pair=book.pages[subject].cast
      const voice=pair.includes(page.cast[side]) ? page.cast[side] : page.cast[1-side]
      const drift=(innerHeight-rect.top-rect.bottom)/(innerHeight+rect.height)
      stage.panel(image,subject,time,mouse,voice,solo,drift)
    }
  }
  select(0)
  return {main,paint,select}
}

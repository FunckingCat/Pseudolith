import {stream,filename} from '../base.js'
import {passage} from '../text.js'
import {writing} from './script.js'
import {photogram} from './print.js'

function el(tag,cls,...contents) {
  const node=document.createElement(tag)
  node.className=cls
  node.append(...contents)
  return node
}

export function publication(book,id) {
  const page=book.pages[id], r=stream(book.pages[0].seed^0x30af)
  const local=stream(page.seed+187), ink=book.ink
  const script=writing(el('canvas','').getContext('2d'),book)
  const shots=[]
  const main=el('main','atlas')
  main.dir=book.rtl ? 'rtl' : 'ltr'
  const margin=r()*8, scale=r(), breadth=r(), density=r(), along=r()<.5
  main.style.setProperty('--pad',`${2+margin}vw`)
  main.style.setProperty('--size',`clamp(20px,${1.5+scale*1.6}vw,44px)`)
  main.style.setProperty('--gap',`${.25+density*.62}em`)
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
  function plate(subject,cls) {
    const image=el('canvas',cls)
    shots.push({image,subject})
    return image
  }
  const line=el('div','line')
  const probes=['Surface','Veins'].map((name,i)=>{
    const button=el('button','probe',word(55+page.cast[i]%9,76))
    button.setAttribute('aria-label',name)
    button.onclick=()=>{
      select(i)
      button.dispatchEvent(new Event('change',{bubbles:true}))
    }
    return button
  })
  const modes=el('div','modes',...probes)
  const down=breadth<.24
  const title=el('h1','',word(id,300,ink,down))
  const sample=plate(id,'specimen')
  const lead=el('article','lead')
  const caption=el('div','caption',title,line,modes)
  const press=r()
  if(press<.3) {
    lead.classList.add('bleed')
    const imprint=el('div','imprint',sample)
    lead.append(imprint,caption)
  } else if(press<.64) {
    const group=el('div','comparison',sample)
    for(const subject of page.links.slice(0,1+Math.floor(breadth*3))) {
      group.append(link(subject,'image',plate(subject,'impression')))
    }
    lead.classList.add('compare')
    lead.append(group,caption)
  } else {
    lead.classList.add('index')
    const index=el('div','indexWords')
    for(const subject of page.links) index.append(link(subject,'name',word(subject,108,book.dye)))
    lead.append(title,index,sample,line,modes)
  }
  lead.style.setProperty('--measure',`${30+Math.round(breadth*30)}%`)
  if(down)lead.classList.add('vertical')
  main.append(lead)

  // A leaf shared by both strains can be lifted out for comparison. Other
  // prints keep their annotations alongside, or push them into the margins.
  const body=el('article','body'), impressions=el('div','impressions')
  const columns=breadth<.25 ? 1 : breadth>.76 ? 3 : 2
  body.style.setProperty('--columns',columns)
  const gather=r(), join=r()
  for(const {subject,shared,plate:show,paragraphs} of page.articles) {
    const section=el('section','')
    const span=1+Math.floor(local()*columns)
    const full=local()<join ? columns : span
    section.style.setProperty('--span',full)
    section.style.setProperty('--indent',`${Math.round(local()*margin*3)}%`)
    const heading=el('h2','',link(subject,'name',word(subject,176,book.dye)))
    const lines=Array.from({length:paragraphs},(_,i)=>note(subject,Infinity,false,shared[i%shared.length]))
    if(show) {
      const figure=el('figure','',link(subject,'image',plate(subject,'impression')),
        el('figcaption','',word(subject,78),...shared.map(v=>word(55+v%9,60))))
      figure.style.setProperty('--height',`${Math.round(27+local()*62)}vh`)
      if(gather<.28 || shared.length===2 && gather<.6) impressions.append(figure)
      else lines.splice(Math.floor(local()*paragraphs),0,figure)
    }
    if(full>=2 || columns===1) {
      if(density<.35) section.className='banks'
      else if(density<.72) section.className='wrap'
      else section.className='margins'
    }
    const cue=el('summary','',word(55+shared[0]%9,68))
    cue.setAttribute('aria-label','Open field note')
    section.append(heading,...lines,el('details','',cue,note(subject,3,true)))
    body.append(section)
  }
  if(impressions.childElementCount) {
    if(along) body.prepend(impressions)
    else body.append(impressions)
  }
  main.append(body)
  function select(side) {
    if(Number(main.dataset.side)===side)return
    main.dataset.side=side
    probes.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===side)))
    const strain=page.cast[side]
    const relative=page.links.find(j=>book.pages[j].cast.includes(strain))
    line.replaceChildren(link(relative,'name',word(relative,94,book.dye)),note(relative,1,false,strain,side))
  }
  function paint(time,mouse) {
    for(const shot of shots) {
      const {image,subject}=shot, box=image.getBoundingClientRect()
      if(!box.width || box.bottom<0 || box.top>=innerHeight) continue
      const ratio=Math.min(devicePixelRatio,1440/Math.max(box.width,box.height))
      const w=Math.round(box.width*ratio),h=Math.round(box.height*ratio)
      if(image.width!==w || image.height!==h){image.width=w;image.height=h}
      const c=image.getContext('2d')
      shot.draw??=photogram(book,subject)
      shot.draw(c,w,h,time,mouse,(innerHeight-box.top-box.bottom)/(innerHeight+box.height),main.dataset.side==='1')
    }
  }
  select(0)
  return {main,paint,select}
}

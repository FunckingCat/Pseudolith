import {stream,filename} from '../base.js'
import {passage} from './text.js'
import {writing} from './script.js'
import {fusion} from './fusion.js'

function el(tag,cls,...contents) {
  const node=document.createElement(tag)
  node.className=cls
  node.append(...contents)
  return node
}

export function publication(book,id) {
  const page=book.pages[id], r=stream(book.pages[0].seed^0x2457)
  const local=stream(page.seed+187), ink=book.ink
  const script=writing(el('canvas','').getContext('2d'),book)
  const main=el('main','lexicon'), surfaces=[]
  const axial=r()<.2, weight=r(), cut=r(), leading=r(), print=r(), inset=r()
  main.dir=book.rtl ? 'rtl' : 'ltr'
  main.style.setProperty('--pad',`max(18px,${2+5*r()}vw)`)
  main.style.setProperty('--size',`clamp(21px,${1.7+r()*.84}vw,37px)`)
  main.style.setProperty('--title',`clamp(85px,${12+20*weight}vw,38vh)`)
  main.style.setProperty('--ratio',`${32+print*27}%`)
  main.style.setProperty('--gap',`${.32+book.bend*.44}em`)
  if(axial) main.classList.add('axial')
  if(print>.6) main.classList.add('reverse')
  if(inset<.4) main.classList.add('narrow')
  if(weight>.62) main.classList.add('heavy')
  if(book.stock<.38) main.classList.add('spliced')
  if(book.tone>.52) main.classList.add('broad')
  const prose=book.bend>.62, fragments=!prose && book.spread<.49
  if(prose) main.classList.add('excerpt')
  if(fragments) main.classList.add('directory')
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
  function letter(mark) {
    const canvas=el('canvas','radical')
    canvas.width=canvas.height=132
    script.sign(mark,66,66,123,ink,1,canvas.getContext('2d'))
    return canvas
  }
  function example(subject,relative) {
    const canvas=el('canvas','impression')
    const image=link(subject,'image',canvas)
    surfaces.push({canvas,subject,relative})
    return el('figure','',image,el('figcaption','',word(relative,90),word(subject,90)))
  }
  // Inserting the gloss between the two radicals changes the actual length
  // of a sentence. Several independent readings may stay open at once.
  function expansion(token) {
    const name=book.vocabulary[token.id], base=word(token.id,52)
    const key=el('button','term',base)
    key.type='button'
    key.setAttribute('aria-label',`Expand meaning of term ${token.id}`)
    key.setAttribute('aria-expanded','false')
    key.onclick=()=>{
      const open=key.getAttribute('aria-expanded')!=='true'
      key.setAttribute('aria-expanded',String(open))
      if(open) key.replaceChildren(letter(name[0]),...token.gloss.map(id=>word(id,52)),letter(name.at(-1)))
      else key.replaceChildren(base)
      key.dispatchEvent(new Event('change',{bubbles:true}))
    }
    return key
  }
  let number=0
  function note(target,limit=Infinity,source=id,plain=false) {
    const p=el('p','copy'),marked=new Set()
    let entry=false
    for(const token of passage(book,source,number++,target)) {
      const address=token.id
      if (!plain && token.gloss && !entry) {
        p.append(expansion(token));entry=true
      } else if (!plain && page.links.includes(address) && !marked.has(address) && marked.size<2) {
        p.append(link(address,'name',word(address,52)));marked.add(address)
      } else p.append(el('span','run',word(address,52)))
      if(token.stop) {
        p.lastElementChild.classList.add('stop')
        if(--limit<=0) break
      }
    }
    return p
  }
  if (id) main.append(link(page.parent,'back',word(page.parent,72)))
  const title=el('h1','',word(id,384,ink,axial))
  const double=page.articles.find(a=>a.roots.length===2).subject
  const opposite=link(double,'opposite',word(double,136))
  const head=el('div','headword',title,opposite)
  const index=el('div','index')
  for(const entry of page.articles) if (!prose && entry.subject!==double) {
    const {subject,roots}=entry
    const name=link(subject,'entry',word(subject,128))
    const mention=el('div','meaning',name)
    if(book.stock>=.38) mention.prepend(letter(roots[0]))
    if (!fragments && (leading>.56 || roots.length===2)) mention.append(note(subject,1))
    index.append(mention)
  }
  const lead=el('article','lead')
  const first=note(undefined,3)
  first.classList.add('opening')
  const impression=fragments ? null : example(double,id)
  // In running dictionaries example sentences are the index. The print
  // interrupts the sentence rather than occupying its own display column.
  if (prose) {
    const sample=note(double)
    sample.classList.add('sample')
    const stop=sample.querySelectorAll('.stop')
    const splice=stop[Math.floor(local()*(stop.length-1))]
    const inline=impression.querySelector('.image')
    inline.classList.add('inline')
    splice.after(inline)
    if(book.orbit<.45) lead.append(sample,head,first)
    else lead.append(head,sample,first)
  } else if (fragments) {
    if (leading<.37) lead.append(index,head,first)
    else if (print>.58) lead.append(first,head,index)
    else lead.append(head,index,first)
  } else if (axial) lead.append(head,el('div','column',first,impression,index))
  else if (cut<.32) lead.append(index,head,impression,first)
  else if (cut<.61) lead.append(el('div','column',head,first),impression,index)
  else lead.append(head,el('div','column',index,first),impression)
  if (!prose && !fragments && cut<.32) lead.classList.add('definitions')
  if (!prose && !fragments && !axial && cut>=.61) lead.classList.add('centre')
  main.append(lead)

  // The headword fixes the reading convention. Each family chooses how
  // to juxtapose its own examples, independently of the opening spread.
  const body=el('article','body'), families=new Map()
  const edit=stream(book.pages[0].seed^0xc00d), order=edit(), cadence=edit(), gather=edit()
  for(const article of page.articles) {
    const {roots,subject}=article
    const suffix=book.vocabulary[subject][0]!==roots[0]
    const key=order<.26 ? roots[0] : order<.5 ? roots.length : subject
    if (!families.has(key)) families.set(key,[])
    families.get(key).push({...article,suffix})
  }
  for (const group of families.values()) {
    const family=el('div','family'), prints=el('div','concordance')
    const pair=group.length>1
    const join=pair && cadence>.42
    if(join) family.classList.add('together')
    for (const {subject,paragraphs,roots,plate,suffix} of group) {
      const title=el('h2','',link(subject,'entry',word(subject,248)))
      const section=el('section','',title)
      const words=Array.from({length:paragraphs},()=>note(subject))
      const recipe=stream(book.pages[subject].seed^0xa472)
      const rhythm=(cadence*.54+recipe()*.46+(suffix ? .21 : 0))%1
      const layout=join ? 'parallel' : ['flowing','cutup','interlock','inset'][Math.floor(rhythm*4)]
      section.classList.add(layout)
      if(suffix) section.classList.add('suffix')
      if(roots.length===2) section.classList.add('twin')
      section.style.setProperty('--indent',`${Math.round(4+recipe()*26)}%`)
      section.style.setProperty('--depth',`${Math.round(19+recipe()*35)}vw`)
      const marks=roots.map(letter)
      if(layout==='flowing' || recipe()<.35) {
        words[0].classList.add('citation')
        words[0].prepend(...marks)
      } else section.append(el('div','formula',...marks))
      if(plate) {
        const image=example(subject,id)
        if (gather<.37 && pair) prints.append(image)
        else words.splice(Math.floor(recipe()*(paragraphs+1)),0,image)
      }
      const summary=el('summary','',word(48+book.pages[subject].use,84))
      summary.setAttribute('aria-label','Read a usage example')
      section.append(...words,el('details','',summary,note(id,3,subject,true)))
      family.append(section)
    }
    if(prints.childElementCount && gather<.2) body.append(prints)
    body.append(family)
    if(prints.childElementCount && gather>=.2) body.append(prints)
  }
  main.append(body)

  const terms=[...main.querySelectorAll('button.term')]
  function select(indices) {
    for (const i of indices) if (terms[i].getAttribute('aria-expanded')!=='true') terms[i].click()
  }
  function paint(time,mouse) {
    const open=main.querySelectorAll('button[aria-expanded=true]').length
    for (const surface of surfaces) {
      const {canvas,subject,relative}=surface
      const rect=canvas.getBoundingClientRect()
      if (!rect.width || !rect.height || rect.bottom<0 || rect.top>innerHeight) continue
      const w=canvas.clientWidth,h=canvas.clientHeight, ratio=Math.min(1.6,devicePixelRatio)
      if(canvas.width!==Math.round(w*ratio) || canvas.height!==Math.round(h*ratio)) {
        canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
      } else if(!time && surface.fixed===open) continue
      surface.fixed=time ? -1 : open
      const ctx=canvas.getContext('2d')
      ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0)
      const drift=time ? (innerHeight-rect.top-rect.bottom)/(innerHeight+h) : 0
      surface.print??=fusion(book,subject,word(relative,256),word(subject,256))
      surface.print(ctx,w,h,time,drift,time ? mouse : [0,0],open)
    }
  }
  const readings=()=>terms.flatMap((button,i)=>button.getAttribute('aria-expanded')==='true' ? [i] : [])
  return {main,paint,select,readings}
}

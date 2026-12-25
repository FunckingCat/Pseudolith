import {stream,filename} from './score.js'
import {passage} from './text.js'
import {writing} from './script.js'
import {scan} from './scan.js'
import {shadow} from './shadow.js'

function el(tag,cls,...contents) {
  const node=document.createElement(tag)
  node.className=cls
  node.append(...contents)
  return node
}

export function publication(book,id) {
  const page=book.pages[id], r=stream(book.pages[0].seed^0x650)
  const local=stream(page.seed+187)
  const script=writing(el('canvas','').getContext('2d'),book)
  const main=el('main','archive')
  const surfaces=[]
  const {stock,tone,ink}=book
  const hanging=r()<.25, tight=r()<.44
  const side=r()<.5, grain=r(), pitch=r()
  main.dir=book.rtl ? 'rtl' : 'ltr'
  if (side) main.classList.add('reverse')
  if (hanging) main.classList.add('hanging')
  main.style.setProperty('--pad',`max(18px,${2.5+5*r()}vw)`)
  main.style.setProperty('--width',`${Math.round(22+28*book.orbit)}%`)
  main.style.setProperty('--area',`${Math.round(29+32*grain)}vw`)
  main.style.setProperty('--size',`clamp(18px,${1.4+pitch*.7}vw,28px)`)
  main.style.setProperty('--gap',`${.39+book.bend*.4}em`)
  main.style.setProperty('--title',`clamp(60px,${7+12*book.pen}vw,285px)`)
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
  function note(target,limit=Infinity,source=id) {
    const p=el('p','copy'),marked=new Set()
    for (const token of passage(book,source,number++,target)) {
      const address=token.id, mention=page.links.includes(address) && !marked.has(address) && marked.size<2
      const text=word(address,52)
      const run=mention ? link(address,'name',text) : el('span','term',text)
      if (mention) marked.add(address)
      p.append(run)
      if (token.stop) {
        run.classList.add('stop')
        if (--limit<=0 && marked.size) break
      }
    }
    return p
  }
  function capture(subject,cls) {
    const canvas=el('canvas',cls)
    surfaces.push({canvas,subject})
    return canvas
  }
  if (id) main.append(link(page.parent,'back',word(page.parent,52)))
  const title=el('h1','',word(id,372,ink,hanging))
  const lead=el('article','lead')
  // Every overview is exposed twice. Peeling the front layer away changes
  // the statement as well as the image behind the caption.
  const pair=[id,page.witness]
  const switcher=el('button','reverse',word(48+page.use,56))
  switcher.type='button'
  const still=el('div','stereogram',...pair.map(subject=>capture(subject,'negative')))
  const label=el('div','source',switcher,link(page.witness,'signature',word(page.witness,108)))
  const account=el('div','account')
  const alternatives=pair.map(source=>note(source===id ? page.witness : id,2,source))
  const parallel=tone<.28 || (tone>=.52 && tone<.78)
  if (parallel) {
    account.classList.add('parallel')
    account.append(...alternatives)
  }
  function select(index) {
    main.classList.toggle('other',!!index)
    switcher.setAttribute('aria-pressed',String(!!index))
    switcher.setAttribute('aria-label',index ? 'Restore original view' : 'Switch witness')
    if (parallel) alternatives.forEach((p,i)=>p.classList.toggle('selected',i===index))
    else account.replaceChildren(alternatives[index])
  }
  select(0)
  switcher.onclick=()=>{
    select(Number(!main.classList.contains('other')))
    switcher.dispatchEvent(new Event('change',{bubbles:true}))
  }
  const credits=el('div','credits')
  for(const record of page.articles) {
    const subject=record.subject
    const a=link(subject,record.shared ? 'concurrent' : 'byline',word(subject,112))
    if (record.shared || stock<.21) a.prepend(capture(subject,'frame'))
    credits.append(a)
  }
  const strip=el('div','strip',still,label)
  if (tone<.28) {
    main.classList.add('contact')
    lead.append(credits,title,account,strip)
  } else if (tone<.52) {
    main.classList.add('poster')
    lead.append(el('div','bill',strip,title),account,credits)
  } else if (tone<.78) {
    main.classList.add('journal')
    lead.append(el('div','index',title,account,credits),strip)
  } else {
    main.classList.add('suspension')
    lead.append(el('div','issue',title,credits),strip,account)
  }
  main.append(lead)

  const body=el('article','body')
  let witnesses
  for(const [j,act] of page.articles.entries()) {
    const {subject}=act,target=book.pages[subject]
    const heading=el('h2','',link(subject,'legend',word(subject,180)))
    const entry=el('section',act.shared ? 'testimony' : 'elsewhere',heading)
    const transcript=el('div','transcript')
    for (let k=0;k<act.paragraphs;k++) transcript.append(note(subject))
    const other=note(undefined,3,subject)
    for (const a of other.querySelectorAll('a')) a.replaceWith(a.firstElementChild)
    const summary=el('summary','',word(48+target.use,50))
    summary.setAttribute('aria-label','Read witness statement')
    transcript.append(el('details','',summary,other))
    entry.style.setProperty('--shift',`${Math.round(target.axis*31)}%`)
    entry.style.setProperty('--crop',`${Math.round(17+local()*39)}vw`)
    if (j%2) entry.classList.add('odd')
    if (act.plate || act.inset) {
      entry.classList.add('illustrated')
      const image=link(subject,'image',capture(subject,'exposure'))
      const caption=el('figcaption','',word(subject,60),word(target.witness,52))
      const figure=el('figure','',image,caption)
      if (act.shared && tone<.5) entry.prepend(figure)
      else if (grain<.46) transcript.firstChild.after(figure)
      else entry.append(figure)
    }
    if (stock>.48 && !tight && (tone<.28 || tone>.78)) entry.classList.add('paired')
    if (target.direction<0) heading.after(transcript)
    else entry.append(transcript)
    if (tight && act.shared && page.links.length>3) {
      if (!witnesses) {
        witnesses=el('div','witnesses')
        body.append(witnesses)
      }
      witnesses.append(entry)
    } else body.append(entry)
  }
  main.append(body)

  function paint(time,mouse) {
    for(const image of surfaces) {
      const {canvas,subject}=image
      const rect=canvas.getBoundingClientRect()
      if (!rect.width || !rect.height || rect.bottom<0 || rect.top>innerHeight) continue
      if (time && image.painted && canvas.classList.contains('negative') && getComputedStyle(canvas).opacity==='0') continue
      const w=canvas.clientWidth,h=canvas.clientHeight
      const ratio=Math.min(1.5,devicePixelRatio,1280/Math.max(w,h))
      if (canvas.width!==Math.round(w*ratio) || canvas.height!==Math.round(h*ratio)) {
        canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);image.fixed=false
      }
      const fixed=!time || canvas.classList.contains('frame')
      if (fixed && image.fixed && image.w===w && image.h===h) continue
      image.painted=true;image.fixed=fixed;image.w=w;image.h=h
      const c=canvas.getContext('2d')
      c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0)
      const t=book.pages[subject].axis
      const drift=!fixed ? (innerHeight/2-(rect.top+rect.bottom)/2)/(innerHeight+h) : 0
      const render=book.pages[subject].event%2 ? shadow : scan
      render(c,book,subject,w,h,t+.26*drift,fixed ? 0 : time,fixed ? [0,0] : mouse)
    }
  }
  return {main,paint,select}
}

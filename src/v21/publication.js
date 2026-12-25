import {stream,filename} from '../base.js'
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
  const {stock,orbit,ink}=book
  const hanging=r()<.25, tight=r()<.44
  const side=r()<.5, grain=r(), pitch=r()
  main.dir=book.rtl ? 'rtl' : 'ltr'
  main.style.setProperty('--pad',`max(18px,${2.5+5*r()}vw)`)
  main.style.setProperty('--width',`${Math.round(22+28*book.orbit)}%`)
  main.style.setProperty('--area',`${Math.round(29+32*grain)}vw`)
  main.style.setProperty('--size',`clamp(22px,${1.65+pitch*.7}vw,32px)`)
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
  const pair=[id,page.witness]
  const title=el('h1','',word(id,372,ink,hanging))
  const signature=link(page.witness,'signature',word(page.witness,96))
  const switcher=el('button','reverse',...pair.map(subject=>capture(subject,'negative')))
  switcher.type='button'
  switcher.setAttribute('aria-label','Switch witness')
  switcher.style.setProperty('--seam',`${Math.round(13+24*book.bend)}%`)
  if (book.pen<.44) switcher.classList.add('cross')
  const account=el('div','account',...pair.map((source,i)=>note(pair[1-i],2,source)))
  function select(index) {
    main.classList.toggle('other',!!index)
    switcher.setAttribute('aria-pressed',String(!!index))
  }
  select(0)
  switcher.onclick=()=>select(Number(!main.classList.contains('other')))

  // Editors bind a name, evidence and testimony at different scales. A fold
  // is either read across two leaves or as a continuous column of fragments.
  const split=r(), opening=r(), exposure=r(), byVoice=r(), foot=r()
  function bind(parts,across,weight=.5) {
    if (parts.length===1) return parts[0]
    const box=el('div',across ? 'fold' : 'stack',...parts)
    if (across) box.style.setProperty('--share',`${Math.round(weight*100)}%`)
    return box
  }
  const mast=bind(side ? [signature,title] : [title,signature],hanging || pitch<.35,.55)
  mast.classList.add('mast')
  const same=[], distant=[]
  for(const {subject,shared} of page.articles) {
    const a=link(subject,shared ? 'concurrent' : 'byline',word(subject,112))
    if (shared || stock<.36) a.prepend(capture(subject,'frame'))
    if (stock>.68 && !shared) distant.push(bind([a,note(subject,1)],false))
    else (shared ? same : distant).push(a)
  }
  const peers=el('div','credits',...same)
  const credits=el('div','credits',...distant)
  if (stock<.48) peers.classList.add('panels')
  if (byVoice<.37) account.classList.add('columns')
  const intro=[mast,account], evidence=[switcher,peers]
  if (distant.length) {
    if (opening<.36) intro.unshift(credits)
    else if (opening<.72) evidence.push(credits)
    else intro.push(credits)
  }
  if (exposure<.33) evidence.reverse()
  // Bind a view to its own voice, or face the images with a separate digest.
  if (split<.5) {
    intro.splice(intro.indexOf(account),1,switcher)
    evidence.splice(evidence.indexOf(switcher),1,account)
  }
  const first=bind(intro,orbit>.68 && intro.length===2,.36+.23*grain)
  const second=bind(evidence,exposure>.68 && evidence.length===2,.37+.31*pitch)
  const spread=bind(side && split<.5 ? [second,first] : [first,second],split>.27 && split<.86,.31+.38*book.spread)
  const lead=el('article','lead',spread)
  if (foot<.35) lead.classList.add('broadside')
  main.append(lead)

  // Interleave the voices clause by clause, keep the two accounts facing
  // each other, or collect all marginal testimony in a separate volume.
  const body=el('article','body'), records=[], margin=[]
  for (const [j,act] of page.articles.entries()) {
    const {subject}=act,target=book.pages[subject]
    const heading=el('h2','',link(subject,'legend',word(subject,180)))
    const own=Array.from({length:act.paragraphs},()=>note(subject))
    const replies=Array.from({length:1+Number(act.shared)},()=>note(id,3,subject))
    const aside=el('aside','response',link(subject,'signature',word(subject,88)),...replies)
    const summary=el('summary','',word(48+target.use,50))
    summary.setAttribute('aria-label','Read witness statement')
    const additional=note(undefined,3,subject)
    for (const a of additional.querySelectorAll('a')) a.replaceWith(a.firstElementChild)
    aside.append(el('details','',summary,additional))
    let figure
    if (act.plate || act.inset) {
      const image=link(subject,'image',capture(subject,'exposure'))
      const caption=el('figcaption','',word(subject,60),word(target.witness,52))
      figure=el('figure','',image,caption)
      figure.style.setProperty('--crop',`${Math.round(18+local()*41)}vw`)
    }
    const entry=el('section',act.shared ? 'testimony' : 'elsewhere',heading)
    if (byVoice<.32) {
      if (figure) aside.prepend(figure)
      margin.push(aside)
      entry.append(...own)
    } else if (byVoice<.7 || act.shared && tight) {
      if (figure) own.splice(target.direction>0 ? 1 : 0,0,figure)
      const transcript=bind(own,false)
      const parts=target.direction<0 ? [transcript,aside] : [aside,transcript]
      entry.append(bind(parts,true,.29+target.axis*.56))
    } else {
      if (figure) own.splice(Math.floor(local()*own.length),0,figure)
      own.splice(j%2 ? 1 : 2,0,aside)
      entry.classList.add('exchange')
      entry.append(...own)
    }
    if (foot>.65 && j%2) entry.classList.add('offset')
    records.push(entry)
  }
  if (margin.length) {
    const chapters=bind(records,false), notes=bind(margin,false)
    body.append(bind(side ? [chapters,notes] : [notes,chapters],true,.33+.34*book.pen))
  } else if (tight && byVoice>=.7) {
    const left=records.filter((_,i)=>!(i%2)),right=records.filter((_,i)=>i%2)
    body.append(bind([bind(left,false),bind(right,false)],true,.33+.34*book.orbit))
  } else body.append(...records)
  main.append(body)

  function paint(time,mouse) {
    for(const image of surfaces) {
      const {canvas,subject}=image
      const rect=canvas.getBoundingClientRect()
      if (!rect.width || !rect.height || rect.bottom<0 || rect.top>innerHeight) continue
      const w=canvas.clientWidth,h=canvas.clientHeight
      const ratio=Math.min(1.5,devicePixelRatio,1280/Math.max(w,h))
      if (canvas.width!==Math.round(w*ratio) || canvas.height!==Math.round(h*ratio)) {
        canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);image.fixed=false
      }
      const fixed=!time || canvas.classList.contains('frame')
      if (fixed && image.fixed && image.w===w && image.h===h) continue
      image.fixed=fixed;image.w=w;image.h=h
      const c=canvas.getContext('2d')
      c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0)
      const t=book.pages[subject].axis
      const drift=!fixed ? (innerHeight/2-(rect.top+rect.bottom)/2)/(innerHeight+h) : 0
      const render=book.pages[subject].event%2 ? shadow : scan
      render(c,book,subject,w,h,t+.26*drift,fixed ? 0 : time,fixed ? [0,0] : mouse)
    }
  }
  return {main,paint,select,readings:()=>Number(main.classList.contains('other'))}
}

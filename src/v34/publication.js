import {stream,filename} from '../base.js'
import {passage} from '../text.js'
import {writing} from './script.js'
import {theatre} from './stage.js'

function el(tag,cls,...contents) {
  const node=document.createElement(tag)
  node.className=cls
  node.append(...contents)
  return node
}

export function publication(book,id) {
  const page=book.pages[id], r=stream(book.pages[0].seed^0x341e), local=stream(page.seed+71)
  const type=writing(book), stage=theatre(book,type), {word}=type, shows=[]
  const {ink,paper,light,dark,dye,foil}=book
  const main=el('main','festival')
  function contrast(color) {
    const [red,green,blue]=color.slice(1).match(/../g).map(s=>parseInt(s,16))
    return .3*red+.59*green+.11*blue>122 ? dark : light
  }
  main.style.setProperty('--dark',dark);main.style.setProperty('--light',light)
  const rail=r(), column=rail<.48, reverse=r()<.5
  const placement=Math.floor(6*r()), depth=.18+r()*.19
  const close=r(), scale=r(), meter=r(), chorus=r(), emphasis=r(), tilt=(r()-.5)*8
  const width=18+rail*28, height=81+r()*28
  const ticket=Math.floor(r()*5), inkTitle=emphasis<.47 || paper===light ? contrast(paper) : light
  main.classList.add('ticket'+ticket)
  main.style.setProperty('--echo',inkTitle===light ? dark : light)
  main.style.setProperty('--rail',`${width}vw`)
  main.style.setProperty('--opening',`${height}svh`)
  main.style.setProperty('--text',`clamp(18px,${1.42+scale*1.14}vw,44px)`)
  main.style.setProperty('--gap',`${.12+meter*.39}em`)
  main.style.setProperty('--align',meter<.28?'center':book.rtl?'end':'start')
  function link(target,cls,...content) {
    const a=el('a',cls,...content)
    a.href=filename(target);a.dataset.target=target
    a.setAttribute('aria-label',cls==='back' ? target ? `Return to page ${target}` : 'Home' : `Page ${target}`)
    return a
  }
  function paragraph(target,voice,verse,limit) {
    const p=el('p','copy'),marked=new Set()
    p.dir=book.rtl ? 'rtl' : 'ltr'
    for (const token of passage(book,id,verse,target,voice)) {
      const address=token.id, mention=page.links.includes(address) && !marked.has(address) && marked.size<2
      const text=word(address,72,mention ? paper : ink)
      p.append(mention ? link(address,'name',text) : el('span','term',text))
      if (mention) marked.add(address)
      if (token.stop) {
        p.lastElementChild.classList.add('stop')
        if (--limit<=0) break
      }
    }
    return p
  }
  function play(subject,lead=false) {
    const canvas=el('canvas','players')
    const image=link(subject,'image',canvas)
    const shot={canvas,draw:stage(lead?id:subject),image}
    shows.push(shot)
    if(lead) {
      // On the front stage the beasts spell the name of the current play;
      // the cast's next booking follows the selected soloist.
      const edge=placement%4
      const title=word(id,400,inkTitle)
      if(edge%2===0) {
        const vertical=el('canvas','word down');vertical.width=title.height;vertical.height=title.width
        const c=vertical.getContext('2d');c.translate(vertical.width,0);c.rotate(Math.PI/2);c.drawImage(title,0,0)
        shot.title=el('h1','',vertical)
      } else shot.title=el('h1','',title)
      image.style.setProperty('--depth',`${depth*100}%`)
      image.style.setProperty('--tilt',`${tilt}deg`)
      image.classList.add('marquee','edge'+edge)
      if(placement>3)image.classList.add('offset')
      image.append(shot.title)
      shot.edge=edge
    }
    return image
  }
  const line=el('div','line')
  const probes=['Lead the procession','Turn the company around'].map((name,i)=>{
    const role=48+page.cast[i]%16
    const label=el('canvas','word')
    label.width=label.height=122
    const c=label.getContext('2d')
    c.translate(11,11)
    type.sign(c,role,dark,5)
    type.sign(c,role,light)
    const button=el('button','probe',label)
    button.setAttribute('aria-label',name)
    button.onclick=()=>{
      select(i)
      button.dispatchEvent(new Event('change',{bubbles:true}))
    }
    return button
  })
  const stageLink=play(page.links[0],true)
  const call=ticket===2 ? el('div','call',probes[0],line,probes[1]) : el('div','call',el('div','duet',...probes),line)
  const lead=el('article','lead',stageLink,call)
  if(column)lead.classList.add('column')
  if(reverse)lead.classList.add('reverse')
  if(close>.5)call.classList.add('invert')
  if(id) main.append(link(page.parent,'back',word(page.parent,112,paper)))
  main.append(lead)

  // A bill can group several scenes on a common floor or give a soloist
  // the entire street. A shared role can pull the illustration out into
  // the interval between two groups instead of keeping it with its speech.
  const body=el('article','body'), acts=[]
  const deck=page.articles.slice()
  if(book.rtl)deck.reverse()
  let verse=4
  while(deck.length) {
    const rooms=Math.min(deck.length-(body.childElementCount ? 0 : 1),1+Math.floor(local()*(1+chorus*2.7)))
    const floor=el('div','floor'), intervals=[]
    const tracks=[]
    for(const entry of deck.splice(0,rooms)) {
      const {subject,shared,plate,paragraphs}=entry
      const wide=local(), split=29+Math.floor(local()*34)
      const act=el('section','act'), layout=el('div','number')
      const accent=[dark,foil,dye,ink][(subject+Math.floor(emphasis*4))%4]
      const face=accent===ink ? paper : contrast(accent)
      const heading=el('h2','',link(subject,'headline',word(subject,288,face)))
      heading.style.setProperty('--band',accent)
      heading.style.setProperty('--pitch',`${8+wide*15}vw`)
      const words=el('div','speech')
      for(let j=0;j<paragraphs;j++) words.append(paragraph(subject,shared[j%shared.length],verse++,2+Math.floor(meter*3)))
      if(meter>.69)words.classList.add('stagger')
      const format=(Math.floor(close*5)+Math.floor(local()*3)+entry.shared.length)%5
      if(plate) {
        const note=el('figcaption','',word(subject,110,ink),...shared.map(v=>word(55+v%9,84,ink)))
        const figure=el('figure','',play(subject),note)
        figure.style.setProperty('--show',`${33+Math.floor(local()*49)}svh`)
        if(emphasis<.26 && rooms>1) intervals.push(figure)
        else layout.append(figure)
      }
      if(!layout.childElementCount) layout.classList.add('recital')
      layout.classList.add('plan'+format)
      layout.style.setProperty('--split',`${split}%`)
      layout.style.setProperty('--turn',`${tilt*(subject%2?1:-1)}deg`)
      layout.append(heading,words);act.append(layout)
      tracks.push(`${1+wide*1.6}fr`)
      acts.push({act,shared});floor.append(act)
    }
    floor.style.gridTemplateColumns=tracks.join(' ')
    body.append(floor,...intervals)
  }
  main.append(body)
  let changed=0
  function select(side) {
    if(Number(main.dataset.side)===side)return
    const voice=page.cast[side]
    const next=page.links.filter(j=>book.pages[j].cast.includes(voice))
    const target=next[side ? next.length-1 : 0]
    stageLink.href=filename(target);stageLink.dataset.target=target
    stageLink.setAttribute('aria-label',`Page ${target}`)
    if(main.isConnected)changed=performance.now()/1000
    main.dataset.side=side
    probes.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===side)))
    line.replaceChildren(paragraph(target,voice,side,1))
    for(const {act,shared} of acts) {
      act.classList.toggle('solo',shared.includes(voice))
      if(chorus>.55)act.style.order=shared.includes(voice) ? 0 : 1
    }
  }
  function paint(time,mouse) {
    const progress=!time || !changed ? 1 : Math.min(1,Math.max(0,(time-changed)/.68))
    const k=(1-Math.cos(progress*Math.PI))*.5
    const mime=main.dataset.side==='1'? k:1-k
    for(const {canvas,image,draw,edge,title} of shows) {
      const box=canvas.getBoundingClientRect()
      if(!box.width || box.bottom<0 || box.top>=innerHeight) continue
      const ratio=Math.min(devicePixelRatio,1920/Math.max(box.width,box.height))
      const w=Math.round(box.width*ratio),h=Math.round(box.height*ratio)
      if(canvas.width!==w || canvas.height!==h){canvas.width=w;canvas.height=h}
      const inset=[0,0,0,0]
      if(title)inset[edge]=depth*(placement>3?.47:.79)
      const active=image.matches(':hover,:focus-visible') || progress<1
      draw(canvas.getContext('2d'),w,h,time,mouse,(innerHeight-box.top-box.bottom)/(innerHeight+box.height),mime,active,inset)
    }
  }
  select(0)
  return {main,paint,select}
}

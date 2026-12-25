import {stream,filename} from '../base.js'
import {passage} from './text.js'
import {writing} from '../v22/script.js'
import {cloud} from './cloud.js'
import {gale} from './gale.js'
import {plume} from './plume.js'

function el(tag,cls,...contents) {
  const node=document.createElement(tag)
  node.className=cls
  node.append(...contents)
  return node
}

export function publication(book,id) {
  const page=book.pages[id], r=stream(book.pages[0].seed^0x2320)
  const local=stream(page.seed+187), ink=book.ink
  const script=writing(el('canvas','').getContext('2d'),book)
  const sky=el('canvas','sky'), main=el('main','weather',sky)
  const hanging=r()<.28, wide=r(), gust=r(), fronts=r(), scale=r(), ridge=r()
  const field=r()<.5 ? cloud : gale
  main.dir=book.rtl ? 'rtl' : 'ltr'
  main.style.setProperty('--pad',`max(18px,${2+6*r()}vw)`)
  main.style.setProperty('--size',`clamp(20px,${1.45+r()*.8}vw,34px)`)
  main.style.setProperty('--title',`clamp(70px,${11+16*scale}vw,32vh)`)
  main.style.setProperty('--gutter',`${Math.round(23+24*wide)}%`)
  main.style.setProperty('--gap',`${.39+book.bend*.46}em`)
  if (hanging) main.classList.add('hanging')
  if (wide<.34) main.classList.add('eastern')
  const bend=book.bend, braided=fronts>=.32 && fronts<.69 && bend>.48
  if (fronts<.32) main.classList.add('frayed')
  if (field===cloud) main.classList.add('dense')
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
  // Recompose the actual sentences for a different front. Reading position,
  // headings, disclosures and the controls themselves belong to the station.
  const reports=[], trails=[]
  function report(target,limit=Infinity,linked=true) {
    const p=el('p','copy')
    reports.push({p,target,limit,linked})
    return p
  }
  function composeReport({p,target,limit,linked},index,phase) {
    const marked=new Set(), fragment=document.createDocumentFragment()
    const air=book.pages[target??id].fronts[phase]
    let line=el('span','line'), j=0
    for(const token of passage(book,id,index,target,phase)) {
      const address=token.id, mention=linked && page.links.includes(address) && !marked.has(address) && marked.size<2
      const text=word(address,52)
      line.append(mention ? link(address,'name',text) : el('span','term',text))
      if (mention) marked.add(address)
      if (token.stop) {
        const wave=Math.sin(j++*(.92+book.bend*2)+air.wind*3+index)
        line.style.setProperty('--drift',`${(1+wave)*gust*17}%`)
        fragment.append(line)
        if (--limit<=0) break
        line=el('span','line')
      }
    }
    const offset=Math.sin(air.wind*2+index*(.63+book.spread))
    p.style.setProperty('--channel',`${36+offset*19}%`)
    p.classList.toggle('lee',offset<0)
    p.replaceChildren(fragment)
  }
  if (id) main.append(link(page.parent,'back',word(page.parent,52)))
  const head=plume(word(id,390,ink,hanging),book,id)
  const title=el('h1','',head.out)
  const conditions=el('div','conditions')
  const controls=page.fronts.map(({verb},i)=>{
    const key=el('button','wind',word(55+i,90),word(48+verb,110))
    key.type='button'
    key.setAttribute('aria-label',['Current wind','Countercurrent','After the storm'][i])
    key.onclick=()=>{
      select(i,true)
      key.dispatchEvent(new Event('change',{bubbles:true}))
    }
    conditions.append(key)
    return key
  })
  const lead=el('article','lead')
  const bulletin=report(undefined,2)
  bulletin.classList.add('bulletin')
  const call=link(page.links[0],'call',word(page.links[0],110))
  const mast=el('div','mast',title,call)
  const names=el('div','names')
  for(const a of page.links.slice(1)) {
    const referral=link(a,'referral',word(a,118))
    if (wide>.6) referral.append(word(48+book.pages[a].use,52))
    if (wide<.42 && Math.abs(book.pages[a].pressure)>.38) {
      names.append(el('div','advisory',referral,report(a,1)))
    } else names.append(referral)
  }
  if (fronts<.32) lead.append(conditions,mast,bulletin,names)
  else if (ridge<.4) lead.append(names,conditions,mast,bulletin)
  else lead.append(mast,conditions,names,bulletin)
  if (hanging) mast.prepend(call)
  if (gust<.36) lead.classList.add('drift')
  if (wide<.42 && hanging) lead.prepend(names)
  main.append(lead)

  // An atmospheric imprint is not a thumbnail. The spelling of the place
  // is pulled away from the contour in proportion to its wind speed.
  function imprint(subject) {
    const canvas=el('canvas','wake')
    const shape=word(subject,240)
    trails.push({canvas,shape,subject})
    const image=link(subject,'image',canvas)
    return el('figure','',image,el('figcaption','',word(subject,74)))
  }
  const body=el('article','body'), streams=new Map()
  const layers=[]
  if (fronts<.32) body.classList.add('river')
  if (braided) body.classList.add('braid')
  for(const {subject,plate,paragraphs} of page.articles) {
    const remote=book.pages[subject]
    const heading=el('h2','',link(subject,'station',word(subject,220)))
    const section=el('section','',heading)
    const text=Array.from({length:paragraphs},()=>report(subject))
    if (plate) text.splice(Math.floor(local()*(paragraphs+1)),0,imprint(subject))
    const summary=el('summary','',word(48+remote.use,74))
    summary.setAttribute('aria-label','Read local observations')
    const extra=el('details','',summary,report(subject,3,false))
    if (braided) {
      // Exchange one report from each station before returning for the
      // next. Keep its name beside each subsequent observation.
      section.append(text.shift())
      text.push(extra)
      for(const [i,item] of text.entries()) {
        if(!layers[i]) layers[i]=el('div','stratum')
        const fragment=el('div','observation',item)
        if (item.matches('p')) fragment.prepend(link(subject,'referral',word(subject,94)))
        fragment.style.setProperty('--rise',`${Math.abs(remote.pressure)*17}vh`)
        layers[i].append(fragment)
      }
    } else section.append(...text,extra)
    const level=remote.fronts[0].wind
    section.style.setProperty('--indent',`${Math.abs(level)*41}%`)
    section.style.setProperty('--pause',`${5+local()*26}vh`)
    if(level<0) section.classList.add('against')
    if(ridge>.69) section.classList.add('crossing')
    if(wide>.67 && !hanging) section.classList.add('high')
    const bank=fronts>.69 ? Math.sign(level) : subject
    if(!streams.has(bank)) streams.set(bank,el('div','current'))
    streams.get(bank).append(section)
  }
  if (fronts>.69 && streams.size===2) body.classList.add('divide')
  if (braided) {
    body.append(el('div','stratum',...streams.values()),...layers)
  } else {
    if (fronts<=.69 && fronts>=.32) body.classList.add('inlets')
    body.append(...streams.values())
  }
  main.append(body)

  let phase=-1, wind=0, start=0, from=0
  function select(index,animate=false) {
    if(phase===index) return
    phase=index
    head.expose(page.fronts[index].wind)
    main.dataset.wind=index
    from=wind
    start=animate ? performance.now()/1000 : 0
    if(!start) wind=page.fronts[phase].wind
    controls.forEach((key,i)=>key.setAttribute('aria-pressed',String(i===phase)))
    reports.forEach((report,i)=>composeReport(report,i,index))
  }
  select(0)
  function paint(time,mouse) {
    if (start) {
      const t=time ? Math.min(1,Math.max(0,(time-start)/1.22)) : 1
      wind=from+(page.fronts[phase].wind-from)*t*t*(3-2*t)
      if(t===1) {wind=page.fronts[phase].wind;start=0}
    }
    const w=innerWidth,h=innerHeight, ratio=Math.min(1.4,devicePixelRatio)
    const changed=sky.width!==Math.round(w*ratio) || sky.height!==Math.round(h*ratio)
    if (changed) {
      sky.width=Math.round(w*ratio);sky.height=Math.round(h*ratio)
      sky.rest=null
    }
    if(time || changed || sky.still!==wind) {
      const c=sky.getContext('2d')
      c.setTransform(sky.width/w,0,0,sky.height/h,0,0)
      const altitude=time ? Math.sin(scrollY/h*.79)*.18 : 0
      if (!time && !phase && sky.rest) c.drawImage(sky.rest,0,0,w,h)
      else {
        field(c,book,id,w,h,wind,time,time ? [mouse[0],mouse[1]*.6+altitude] : [0,0])
        if (!time && !phase) {
          sky.rest=new OffscreenCanvas(sky.width,sky.height)
          sky.rest.getContext('2d').drawImage(sky,0,0)
        }
      }
      sky.still=time ? null : wind
    }
    for (const trail of trails) {
      const {canvas,subject,shape}=trail
      const rect=canvas.getBoundingClientRect()
      if (!rect.width || !rect.height || rect.bottom<0 || rect.top>h) continue
      const width=canvas.clientWidth,height=canvas.clientHeight
      if(canvas.width!==Math.round(width*ratio) || canvas.height!==Math.round(height*ratio)) {
        canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio)
      } else if(!time && trail.fixed===phase) continue
      trail.fixed=time ? -1 : phase
      const ctx=canvas.getContext('2d')
      ctx.setTransform(canvas.width/width,0,0,canvas.height/height,0,0)
      ctx.clearRect(0,0,width,height)
      const flow=book.pages[subject].fronts[phase].wind
      const size=Math.min(height*.72,width*.68*shape.height/shape.width), span=size*shape.width/shape.height
      for(let j=40;j>=0;j--) {
        const t=j/40, y=height*.5+t*height*.22*Math.sin(time*.6+t*3+flow)
        const x=width*.5+flow*width*.27*(t-.5)
        ctx.globalAlpha=j ? .14*(1-t) : .93
        ctx.drawImage(shape,x-span/2,y-size/2,span,size)
      }
    }
  }
  return {main,paint,select,readings:()=>Number(main.dataset.wind)}
}

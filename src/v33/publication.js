import {stream,filename} from '../base.js'
import {passage} from '../text.js'
import {writing} from './script.js'
import {linen,weave} from './loom.js'

function el(tag,cls,...contents) {
  const node=document.createElement(tag)
  node.className=cls
  node.append(...contents)
  return node
}

export function publication(book,id) {
  const page=book.pages[id], r=stream(book.pages[0].seed^0x6931), local=stream(page.seed+187)
  const main=el('main','cloth'), word=writing(book), shots=[]
  main.dir=book.rtl?'rtl':'ltr'
  if(book.dye.startsWith('#f') || book.dye.startsWith('#e')) main.classList.add('bright')
  main.style.backgroundImage=linen(book)
  const axis=r(), split=r(), gather=r(), cut=r(), weight=r(), column=r()
  const upright=axis<.22 || axis>.74 && split<.5
  const pad=1+r()*6
  main.style.setProperty('--pad',`${pad}vw`)
  main.style.setProperty('--size',`clamp(20px,${1.5+weight*1.35}vw,44px)`)
  main.style.setProperty('--gap',`${.2+r()*.72}em`)
  main.style.setProperty('--measure',`${.75+r()*.55}`)
  main.style.setProperty('--linen',`${172+r()*110}px`)
  function link(target,cls,content) {
    const a=el('a',cls,content)
    a.href=filename(target);a.dataset.target=target
    a.setAttribute('aria-label',cls==='back' ? target ? `Return to page ${target}` : 'Home' : `Page ${target}`)
    return a
  }
  function cloth(target,cls,subject=target) {
    const image=el('canvas','weft')
    shots.push({image,subject})
    return link(target,`image ${cls}`,image)
  }
  let number=1
  function note(target,limit,speaker,verse) {
    const p=el('p','copy'),marked=new Set()
    for (const token of passage(book,id,verse,target,speaker)) {
      const address=token.id, mention=page.links.includes(address) && !marked.has(address) && marked.size<2
      const text=word(address,52,mention?book.dye:book.ink)
      p.append(mention ? link(address,'name',text) : el('span','term',text))
      if (mention) marked.add(address)
      if (token.stop) {
        p.lastElementChild.classList.add('stop')
        if (--limit<=0) break
      }
    }
    return p
  }
  if(id) main.append(link(page.parent,'back',word(page.parent,72)))
  const probes=['Read the face','Unpick the reverse'].map((name,i)=>{
    const button=el('button','probe',word(55+page.cast[i]%9,76))
    button.setAttribute('aria-label',name)
    button.onclick=()=>{
      select(i)
      button.dispatchEvent(new Event('change',{bubbles:true}))
    }
    return button
  })
  const modes=el('div','modes',...probes), line=el('div','line')
  const title=el('h1',upright?'upright':'',word(id,300,book.ink,upright))
  const lead=el('article','lead')
  const subject=page.links[Math.floor(local()*page.links.length)]
  const panel=cloth(subject,'field',id)
  const caption=el('div','caption',line,modes)
  lead.style.setProperty('--part',`${22+split*21}%`)
  lead.style.setProperty('--depth',`${64+local()*27}svh`)
  lead.style.setProperty('--initial',`${7+cut*11}vw`)
  if(axis>.74 && split<.5) {
    lead.classList.add('selvedge')
    const echoes=el('div','echoes')
    for(const entry of page.articles) echoes.append(link(entry.subject,'name',word(entry.subject,105,book.dye)))
    lead.append(title,echoes,panel,caption)
  } else if(upright) {
    lead.classList.add('warp')
    lead.append(title,panel,caption)
  } else if(axis<.42) {
    lead.classList.add('frieze')
    lead.append(title,modes,panel,line)
  } else if(axis<.57 && gather>.43) {
    lead.classList.add('exchange')
    const other=page.links[(page.links.indexOf(subject)+1)%page.links.length]
    lead.append(title,panel,cloth(other,'field'),caption)
  } else if(axis<.74) {
    lead.classList.add('fold')
    const first=el('div','opening',title,caption)
    if(column<.5) lead.append(first,panel)
    else lead.append(panel,first)
    lead.style.gridTemplateColumns=column<.5?'var(--part) 1fr':'1fr var(--part)'
  } else {
    lead.classList.add('slit')
    const other=page.links[(page.links.indexOf(subject)+1)%page.links.length]
    lead.append(panel,el('div','opening',title,caption),cloth(other,'field'))
    lead.style.gridTemplateColumns=`${16+local()*22}% var(--part) 1fr`
  }
  main.append(lead)

  // Each witness contributes a strip. Some hands keep their testimonies in
  // parallel from top to bottom, others splice them across one common warp.
  const body=el('article','body'), lanes=[], accounts=[]
  const count=gather<.45?1:gather<.79?2:3
  for(let i=0;i<count;i++) lanes.push(el('div','strip'))
  body.style.gridTemplateColumns=lanes.map((_,i)=>`${i===0?1: .6+column*.95}fr`).join(' ')
  for(const [i,{subject,shared,plate,paragraphs}] of page.articles.entries()) {
    const lane=lanes[i%count], down=count===1 && cut<.28
    const section=el('section','')
    const theme=(cut+local()*(.13+split*.64))%1
    const heading=el('h2',down?'upright':'',link(subject,'name',word(subject,176,book.dye,down)))
    const lines=Array.from({length:paragraphs},(_,j)=>{
      const verse=number++, front=note(subject,Infinity,shared[j%shared.length],verse)
      accounts.push({front,subject,verse,voice:page.cast.find(v=>v!==shared[j%shared.length])})
      return front
    })
    const copy=el('div','testimony',...lines)
    const figure=el('figure','',cloth(subject,'fragment'),
      el('figcaption','',word(subject,78),...shared.map(v=>word(55+v%9,60))))
    figure.style.setProperty('--height',`${Math.round(27+local()*57)}svh`)
    section.style.setProperty('--indent',`${Math.round(local()*18)}%`)
    section.style.setProperty('--share',`${Math.round(31+local()*31)}%`)
    section.style.setProperty('--heading',`${4+column*5+local()*4}vw`)
    if(down) {
      section.className='border'
      section.append(heading,copy)
      if(plate) copy.insertBefore(figure,lines[local()<.6?0:1])
    } else if(theme<.32) {
      section.className='insert'
      section.append(heading,copy)
      if(plate) copy.insertBefore(figure,lines[Math.floor(local()*paragraphs)])
    } else if(theme<.67) {
      section.className='overcast'
      const facing=el('div','facing',heading)
      if(plate) facing.append(figure)
      if(local()<.5) section.append(facing,copy)
      else section.append(copy,facing)
    } else {
      section.className='course'
      section.append(heading)
      if(plate) section.append(figure)
      section.append(copy)
    }
    lane.append(section)
  }
  body.append(...lanes)
  main.append(body)
  let change=-Infinity
  function select(side) {
    if(Number(main.dataset.side)===side)return
    change=main.isConnected?performance.now():-Infinity
    if(main.dataset.side!==undefined) for(const entry of accounts) {
      entry.back??=note(entry.subject,Infinity,entry.voice,entry.verse+100)
      if(side) entry.front.replaceWith(entry.back)
      else entry.back.replaceWith(entry.front)
    }
    main.dataset.side=side
    probes.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===side)))
    const strain=page.cast[side], peers=page.links.filter(j=>book.pages[j].cast.includes(strain))
    const relative=peers[side?peers.length-1:0]
    line.replaceChildren(note(relative,1,strain,side))
  }
  function paint(time,mouse) {
    const reverse=main.dataset.side==='1'
    const progress=time?Math.min(1,(time*1000-change)/650):1
    for(const shot of shots) {
      const {image,subject}=shot, box=image.getBoundingClientRect()
      if(!box.width || box.bottom<0 || box.top>=innerHeight) continue
      const w=Math.round(box.width),h=Math.round(box.height)
      if(!shot.faces || image.width!==w || image.height!==h) {
        image.width=w;image.height=h;shot.faces=[]
      }
      const face=side=>shot.faces[+side]??=weave(book,subject,w,h,side)
      const c=image.getContext('2d'), cloth=face(reverse)
      const hover=time && mouse[0]>=-.5 && image.parentElement.matches(':hover')
      const point=hover?(mouse[0]+.5)*innerWidth-box.left:-1000
      if(!hover && progress===1 && shot.last===cloth) {
        if(time && box.bottom>0 && box.top+h*.79<innerHeight) {
          // Tension fades below the last course. Only the free ends sway.
          const hem=Math.round(h*.79), pull=.75*Math.sin(time*1.6+subject)+mouse[0]*.15
          c.clearRect(0,hem,w,h-hem)
          for(let y=hem;y<h;y+=5) {
            const drift=(pull+Math.sin(y*.04+time))*(y-hem)**2/(h*h)*38
            c.drawImage(cloth,0,y,w,5,drift,y,w,5)
          }
        }
        continue
      }
      c.clearRect(0,0,w,h)
      shot.last=progress===1 && !hover?cloth:null
      // Pull successive bundles aside, exposing the long floats below.
      if(shot.last) c.drawImage(cloth,0,0)
      else {
        c.drawImage(face(!reverse),0,0)
        for(let x=0;x<w;x+=5) {
          const slack=Math.max(0,1-Math.abs(x-point)/92)
          const edge=Math.max(0,Math.min(1,progress*1.45-.29*x/w-.15*Math.sin(x*17)))
          const pull=Math.round(slack*slack*(48+16*Math.sin(x*8+time*3)))
          const length=Math.max(0,Math.round(h*edge)-pull)
          c.clearRect(x,0,5,length)
          if(length) c.drawImage(cloth,x,pull,5,length,x,0,5,length)
        }
      }
    }
  }
  select(0)
  return {main,paint,select}
}

import {stream,filename} from '../base.js'
import {passage} from '../text.js'
import {writing} from './script.js'
import {refraction} from './refraction.js'

function el(tag,cls,...contents) {
  const node=document.createElement(tag)
  node.className=cls
  node.append(...contents)
  return node
}

// Split the available aperture according to the mass and direction of
// each fragment. Long parallel transmissions can interrupt one another.
function divide(parts,w,h,r) {
  if(parts.length===1)return parts[0]
  const cut=1+Math.floor(r()*(parts.length-1))
  const left=parts.slice(0,cut),right=parts.slice(cut)
  const mass=items=>items.reduce((sum,node)=>sum+Number(node.style.flexGrow),0)
  const ratio=mass(left)/mass(parts)
  const across=w*Math.min(ratio,1-ratio)>.18 && (w>1.3*h || w>h*.64 && r()<.52)
  const branch=(group,k)=>divide(group,across ? w*k : w,across ? h : h*k,r)
  const node=el('div',across ? 'split across' : 'split',branch(left,ratio),branch(right,1-ratio))
  node.style.flexGrow=mass(parts)
  return node
}

export function publication(book,id) {
  const page=book.pages[id], r=stream(book.pages[0].seed^0x329d), local=stream(page.seed+71)
  const draw=writing(book), main=el('main','receiver')
  const hue=165+book.stock*80, flare=(hue+70+book.orbit*153)%360
  const ink='#e1fcff', mark=`hsl(${flare} 100% 80%)`
  const density=r(), chord=r(), drop=r(), surge=r(), roll=r()
  main.dir=book.rtl ? 'rtl' : 'ltr'
  main.style.setProperty('--glow',`hsl(${hue} 100% 68%)`)
  main.style.setProperty('--tint',mark)
  main.style.setProperty('--water',`hsl(${hue+12} 83% 9%)`)
  main.style.setProperty('--type',`clamp(23px,${2.05+r()*1.7}vw,44px)`)
  main.style.setProperty('--space',`${.2+r()*.45}em`)
  main.style.setProperty('--rest',`${3+8*(1-density)}vh`)
  main.style.setProperty('--margin',`${3+r()*6}vw`)
  const words=new Map()
  function word(token,size=68,color=ink,down=false) {
    const canvas=el('canvas',down ? 'word down' : 'word')
    const key=`${token}/${size}/${color}/${down}`
    const cached=words.get(key)
    if(cached) {
      canvas.width=cached.width;canvas.height=cached.height
      canvas.getContext('2d').drawImage(cached,0,0)
    } else {
      draw(canvas,token,size,color,down)
      words.set(key,canvas)
    }
    return canvas
  }
  function link(target,cls,content) {
    const a=el('a',cls,content)
    a.href=filename(target);a.dataset.target=target
    a.setAttribute('aria-label',cls==='back' ? target ? `Return to page ${target}` : 'Home' : `Page ${target}`)
    return a
  }
  function prose(subject,verse,channel,limit) {
    const p=el('p','copy'), marked=new Set()
    let beat=0
    for(const token of passage(book,id,verse,subject,channel)) {
      const target=token.id, mention=page.links.includes(target) && !marked.has(target) && marked.size<2
      const text=word(target,68,mention ? mark : ink)
      text.style.setProperty('--lift',`${Math.sin(beat++*(1+book.orbit)+verse)*book.bend*.19}em`)
      p.append(mention ? link(target,'name',text) : el('span','term',text))
      if(mention)marked.add(target)
      if(token.stop) {
        p.lastElementChild.classList.add('stop')
        if(--limit<=0)break
      }
    }
    return p
  }
  const fields=[]
  function field(subject) {
    const canvas=el('canvas','field')
    fields.push({canvas,render:refraction(book,subject,canvas)})
    return canvas
  }
  function capture(subject) {
    const image=link(subject,'image',field(subject))
    const label=el('figcaption','',word(subject,85,mark),word(48+book.pages[subject].use))
    return el('figure','',image,label)
  }
  const lead=el('article','lead',field(id)), body=el('article','body')
  if(id)lead.append(link(page.parent,'back',word(page.parent,84,mark)))
  const title=el('h1','',word(id,330,ink,roll<.23))
  const polar=book.tone<.42
  const probes=page.cast.map((channel,i)=>{
    const pulse=el('canvas','pulse')
    pulse.width=448;pulse.height=polar ? 448 : 120
    const key=el('button',polar ? 'probe polar' : 'probe',pulse,word(55+channel%9,76))
    key.type='button'
    key.setAttribute('aria-label',`Tune to frequency ${channel+1}`)
    key.onclick=()=>{
      const current=Number(main.dataset.side)
      select(current%2===i ? current+2 : i)
      key.dispatchEvent(new Event('change',{bubbles:true}))
    }
    return key
  })
  const tuning=el('div',r()<.4 ? 'tuning stacked' : 'tuning',...probes)
  const line=el('div','line')
  const fragments=[line]
  function insert(node,mass) {
    node.style.flexGrow=mass
    fragments.splice(Math.floor(local()*(fragments.length+1)),0,node)
  }
  line.style.flexGrow=1+density
  insert(tuning,.65+r()*.8)
  insert(title,.9+3.4*r())
  if(density>.35) {
    const catchment=el('div','catchment')
    for(const subject of page.links.slice(0,Math.ceil(density*4))) {
      catchment.append(surge>.53 ? capture(subject) : link(subject,'call',word(subject,138,mark)))
    }
    insert(catchment,1+density)
  }
  if(fragments.slice(0,2).every(node=>node===title || node===tuning)) {
    fragments.splice(fragments.indexOf(line),1)
    fragments.unshift(line)
  }
  lead.style.setProperty('--depth',`${80+35*local()}svh`)
  lead.style.setProperty('--align',r()<.4 ? 'center' : r()<.5 ? 'flex-end' : 'flex-start')
  lead.append(divide(fragments,1,.65,local))
  main.append(lead,body)
  const permanent=fields.length

  // A frequency is shared by several pages. At a narrow bandwidth they
  // are read one after another; close overtones can share a measure.
  const frequency=subject=>stream(book.pages[subject].seed^0x0adc)()
  // Repeated tuning on the same carrier scans its broadcasts. Store both
  // the carrier and its harmonic in the history position.
  function select(setting) {
    const side=setting%2, harmonic=Math.floor(setting/2)%page.links.length
    const station=2*harmonic+side
    if(Number(main.dataset.side)===station)return
    main.dataset.side=station
    probes.forEach((key,i)=>key.setAttribute('aria-pressed',String(i===side)))
    const channel=page.cast[side], tune=stream(page.seed+side*739)
    const pitch=a=>(a.shared.includes(channel) ? 0 : 1)+(side ? 1-frequency(a.subject) : frequency(a.subject))
    const queue=page.articles.slice().sort((a,b)=>pitch(a)-pitch(b))
    queue.push(...queue.splice(0,harmonic))
    const reply=queue[0].subject
    line.replaceChildren(link(reply,'call',word(reply,175,mark)),prose(reply,side,channel,1+Math.floor(density*2)))
    fields.length=permanent
    body.replaceChildren()
    while(queue.length) {
      const band=[queue.shift()]
      while(queue.length && band.length<3 && Math.abs(pitch(queue[0])-pitch(band[0]))<chord*chord*1.35) band.push(queue.shift())
      const group=el('div','band')
      const span=band.length===1 ? 46+tune()*54 : 86+tune()*14
      group.style.width=`${span}%`
      group.style.marginInlineStart=`${(100-span)*tune()}%`
      const overlap=band.length>1, plates=el('div','plates')
      for(const {subject,shared,plate,paragraphs} of band) {
        const level=frequency(subject), strength=shared.includes(channel) ? 1 : .53
        const heading=el('h2','',link(subject,'call',word(subject,210,mark)))
        const section=el('section','',heading)
        section.style.flexGrow=1+level
        section.style.setProperty('--weight',`${34+level*62}%`)
        section.style.setProperty('--align',level<.34 ? 'flex-end' : level>.66 ? 'flex-start' : 'center')
        section.style.paddingBlockStart=`${tune()*(overlap ? 25 : 4)}vh`
        const lines=[]
        const duration=Math.max(1,Math.round(paragraphs*(.55+density*.77)*strength))
        for(let j=0;j<duration;j++) {
          const p=prose(subject,j+1+side*9,channel,2+Math.floor(density*6))
          const width=overlap ? 100 : 42+tune()*56
          p.style.width=`${width}%`
          p.style.marginInlineStart=`${(100-width)*(.5+.5*Math.sin(j+level*6))}%`
          lines.push(p)
        }
        if(plate || level<surge*.65) {
          const figure=capture(subject)
          figure.style.setProperty('--height',`${25+level*39+surge*22}svh`)
          if(drop<.32 && overlap)plates.append(figure)
          else if(level<drop && !overlap) {
            section.classList.add('duplex')
            section.append(figure)
          } else lines.splice(Math.floor(tune()*(duration+1)),0,figure)
        }
        section.append(el('div','tape',...lines))
        group.append(section)
      }
      if(plates.childElementCount) {
        if(roll<.5)body.append(plates,group)
        else body.append(group,plates)
      } else body.append(group)
    }
  }
  function paint(time,mouse) {
    const station=Number(main.dataset.side), side=station%2, harmonic=Math.floor(station/2)
    for(const {canvas,render} of fields) {
      const rect=canvas.getBoundingClientRect()
      if(!rect.width || !rect.height || rect.bottom<0 || rect.top>=innerHeight) continue
      const drift=(innerHeight-rect.top-rect.bottom)/(innerHeight+rect.height)
      const focus=canvas.parentElement.matches('a:hover,a:focus-visible')
      render(rect,time+harmonic*3,mouse,side,focus,drift)
    }
    if(lead.getBoundingClientRect().bottom<0)return
    for(const [i,text] of line.querySelectorAll('p .word').entries()) {
      const a=i*(.4+book.orbit)+side*2+time*.9+mouse[0]*2
      text.style.transform=`translateY(${.2*Math.sin(a)}em) rotate(${7*Math.cos(a)}deg)`
    }
    for(const [i,probe] of probes.entries()) {
      const pulse=probe.firstChild, c=pulse.getContext('2d'), on=side===i
      c.clearRect(0,0,pulse.width,pulse.height)
      c.strokeStyle=on ? mark : ink
      for(let j=-3;j<=3;j++) {
        c.beginPath();c.globalAlpha=j===0 ? 1 : on ? .46 : .17
        c.lineWidth=j ? 1.65 : polar ? 6 : 3.2
        for(let x=0;x<=448;x+=2) {
          const u=x/448-.5, f=page.cast[i]%6+4+(on ? harmonic : 0), phase=u*f*6.28+j*.21+time*(on ? 2 : .38)
          const envelope=Math.exp(-24*u*u)*(on ? 44 : 26)
          if(polar) {
            const angle=u*Math.PI*2, radius=155+j*8+envelope*Math.sin(phase)*.72+10*Math.cos(phase*3)
            c.lineTo(224+radius*Math.cos(angle),224+radius*Math.sin(angle))
          } else c.lineTo(x,60+j*3+envelope*Math.sin(phase))
        }
        c.stroke()
      }
    }
  }
  select(0)
  return {main,select,paint}
}

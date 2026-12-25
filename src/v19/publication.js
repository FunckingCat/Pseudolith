import {stream,filename} from '../base.js'
import {passage} from '../v18/text.js'
import {writing} from './script.js'
import {puff} from './puff.js'
import {cast as perform} from './cast.js'
import {pressure} from './pressure.js'
import {fan} from './fan.js'

function el(tag,cls,...contents) {
  const node=document.createElement(tag)
  node.className=cls
  node.append(...contents)
  return node
}

export function publication(book,id) {
  const page=book.pages[id], local=stream(page.seed+187), r=stream(book.pages[0].seed^0xe713)
  const script=writing(el('canvas','').getContext('2d'),book)
  const main=el('main','festival')
  const cast=[], palette=[book.ink,book.foil,book.ink]
  const backdrop=r(), spacing=r(), rhythm=r(), mass=r(), reverse=page.direction<0
  const vertical=r()<.17, play=book.stage, wide=spacing<.45
  main.dir=book.rtl ? 'rtl' : 'ltr'
  if (reverse) main.classList.add('reverse')
  if (wide) main.classList.add('wide')
  if (vertical) main.classList.add('vertical')
  main.style.setProperty('--pad',`max(18px,${2+r()*5}vw)`)
  main.style.setProperty('--swell',`${Math.round(9+rhythm*12)}vw`)
  main.style.setProperty('--gap',`${.3+book.spread*.63}em`)
  main.style.setProperty('--air',`${Math.round(4+spacing*8)}vw`)
  main.style.setProperty('--measure',`${Math.round(31+mass*23)}%`)
  main.style.setProperty('--accent',book.haze)
  main.style.setProperty('--side',reverse ? 'end' : 'start')
  function word(token,size,color=book.ink,down=false) {
    const count=book.vocabulary[token].length
    const canvas=el('canvas',down ? 'word down' : 'word')
    const width=Math.ceil(script.word(token,0,0,size,null,count))+4
    canvas.width=down ? size+4 : width
    canvas.height=down ? width : size+4
    const c=canvas.getContext('2d',{willReadFrequently:size>140})
    if (down) { c.translate(canvas.width,0);c.rotate(Math.PI/2) }
    script.word(token,2,(size+4)/2,size,color,count,count*size,c)
    if (size>140) puff(canvas,book)
    return canvas
  }
  function link(target,cls,content) {
    const a=el('a',cls,content)
    a.href=filename(target);a.dataset.target=target
    a.setAttribute('aria-label',cls==='back' ? target ? `Return to page ${target}` : 'Home' : `Page ${target}`)
    return a
  }
  let number=0
  function note(target,limit=Infinity) {
    const p=el('p','copy'),marked=new Set()
    for (const token of passage(book,id,number++,target)) {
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
  function performer(subject,cls) {
    const canvas=el('canvas',cls)
    cast.push({canvas,subject})
    return canvas
  }
  const title=el('h1','',word(id,372,play<.25 ? book.ink : palette[page.use%3],vertical))
  if (id) main.append(link(page.parent,'back',word(page.parent,52)))
  const lead=el('article','lead')
  const stage=performer(id,'performer')
  const acts=el('div','acts')
  const venue=el('div','venue',stage)
  const ticket=link(page.links[0],'admit',word(page.links[0],110))
  const intro=note(undefined,1+Math.floor(book.bend*3))
  const weight=.71+book.orbit*.68
  const score=stream(book.pages[0].seed^0xad1a)
  const scene=score(), dialogue=score(), solo=score(), width=score()
  const order=page.articles.slice().sort((a,b)=>book.pages[a.subject].use-book.pages[b.subject].use)
  const chorus=scene<.31, rehearsal=scene>.72
  const parallel=dialogue>.65 && !wide
  if (chorus) main.classList.add('chorus')
  if (rehearsal) main.classList.add('rehearsal')
  if (dialogue<.32) main.classList.add('exchange')
  if (parallel) main.classList.add('parallel')
  main.style.setProperty('--seats',Math.min(page.links.length,2+Math.floor(width*4)))
  for (const target of page.links) {
    const item=link(target,'role',word(target,92))
    item.style.setProperty('--weight',`${weight*(.67+book.pages[target].water*.89)}em`)
    if (chorus) {
      const portrait=performer(target,'performer')
      item.prepend(portrait)
    }
    if (rehearsal) {
      const speaking=el('div','speech',item)
      const line=note(target,1)
      for (const a of line.querySelectorAll('a')) a.replaceWith(a.firstElementChild)
      if (target%3!==0 || solo>.5) speaking.append(line)
      acts.append(speaking)
    } else acts.append(item)
  }
  // The target of a linked name is also an understudy. It takes over the
  // performance at focus; the cast switch invites everyone on stage.
  const toggle=el('button','ensemble',word(48+page.use,60))
  toggle.type='button'
  toggle.setAttribute('aria-label','Show ensemble')
  toggle.setAttribute('aria-pressed','false')
  toggle.onclick=()=>{
    const together=venue.classList.toggle('together')
    toggle.setAttribute('aria-pressed',String(together))
    venue.dispatchEvent(new Event('change',{bubbles:true}))
  }
  venue.append(toggle)
  const theatre=el('div','theatre',venue,ticket)
  if (chorus) {
    const top=el('div','chorus-head',title,ticket)
    if (backdrop<.4) lead.append(acts,top,venue,intro)
    else lead.append(top,acts,intro,venue)
  } else if (rehearsal) {
    const column=el('div','stage-wing',theatre,title)
    lead.append(...(reverse ? [column,acts] : [acts,column]),intro)
  } else if (play<.25) {
    main.classList.add('process')
    lead.append(acts,el('div','canopy',title,theatre),intro)
  } else if (play<.5) {
    main.classList.add('parade')
    lead.append(el('div','announcer',title,intro,acts),theatre)
  } else if (play<.77) {
    main.classList.add('bill')
    lead.append(el('div','double',ticket,title),acts,venue,intro)
  } else {
    main.classList.add('arena')
    lead.append(el('div','canopy',theatre,title),el('div','announcer',intro,acts))
  }
  main.append(lead)
  const body=el('article','body')
  const company=dialogue<.32 ? order : page.articles
  for(const [j,act] of company.entries()) {
    const {subject}=act,target=book.pages[subject]
    const heading=el('h2','',link(subject,'artist',word(subject,182,palette[target.use%3],rehearsal && vertical)))
    const bio=el('div','bio')
    const size=1+Math.floor(target.water*2)
    const entry=el('section','appearance',heading)
    entry.style.setProperty('--indent',`${Math.round(target.axis*35)}%`)
    entry.style.setProperty('--slope',`${target.direction*(2+5*local())}deg`)
    entry.style.setProperty('--size',`${Math.round(22+local()*26)}vw`)
    for(let i=0;i<act.paragraphs;i++) {
      if (dialogue<.32) {
        // The act is a conversation: a speaker and the previous speaker's
        // response are printed together, even across a change of cast.
        const source=i%2 ? company.at(j-1).subject : subject
        const cue=link(source,'cue',word(source,84))
        bio.append(el('div',i%2 ? 'line reply' : 'line',cue,note(source)))
      } else bio.append(note(subject))
    }
    if (rhythm<.6 && size>1) {
      const summary=el('summary','',word(48+target.use,50))
      summary.setAttribute('aria-label','Read performance notes')
      const more=note(subject)
      for(const a of more.querySelectorAll('a')) a.replaceWith(a.firstElementChild)
      bio.append(el('details','',summary,more))
    }
    const isolate=act.plate || act.inset || mass>.8 || rehearsal
    if (isolate) {
      const a=link(subject,'image',performer(subject,'performer'))
      const caption=el('figcaption','',word(subject,60),word(48+target.use,42))
      const figure=el('figure','',a,caption)
      if (chorus || dialogue<.32) {
        bio.children[Math.floor(local()*act.paragraphs)].after(figure)
      } else if ((j+target.use)%3===0) entry.prepend(figure)
      else entry.append(figure)
      entry.classList.add('portrait')
    }
    if (backdrop<.4 && j%2 || backdrop>.75 && target.direction>0) entry.classList.add('tinted')
    if (local()<spacing && !chorus && dialogue>=.32) entry.classList.add('paired')
    if (act.inset) heading.after(bio)
    else entry.append(bio)
    if (solo<.41 && j%2===0) entry.classList.add('aside')
    if (parallel && j%3!==2) {
      if (j%3===0) body.append(el('div','duet'))
      body.lastElementChild.append(entry)
    } else body.append(entry)
  }
  main.append(body)

  const wings=new Map()
  const stills=new Map()
  function paint(time,mouse) {
    const focus=main.querySelector('.lead a:focus-visible') || main.querySelector('.lead a:hover')
    const together=venue.classList.contains('together')
    for(const {canvas,subject} of cast) {
      const rect=canvas.getBoundingClientRect()
      if (!rect.width || !rect.height) continue
      if ((rect.bottom<0 || rect.top>innerHeight) && (!focus || canvas!==stage)) continue
      const w=rect.width,h=rect.height
      const ratio=Math.min(1.7,devicePixelRatio,1600/Math.max(w,h))
      if (canvas.width!==Math.round(w*ratio) || canvas.height!==Math.round(h*ratio)) {
        canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
      }
      const c=canvas.getContext('2d')
      const group=canvas===stage && together
      const performers=group ? page.links : [canvas===stage && focus ? Number(focus.dataset.target) : subject]
      const key=performers.join(' ')
      const still=canvas===stage && stills.get(key)
      if (!time && still && still.width===canvas.width && still.height===canvas.height) {
        c.resetTransform()
        c.clearRect(0,0,canvas.width,canvas.height)
        c.drawImage(still,0,0)
        canvas.dataset.performers=key
        continue
      }
      c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0)
      c.clearRect(0,0,w,h)
      const t=time ? (innerHeight-rect.top)/(innerHeight+h) : .5
      canvas.dataset.performers=key
      const cols=group ? Math.ceil(Math.sqrt(performers.length*Math.min(2,w/h))) : 1
      const rows=Math.ceil(performers.length/cols)
      const width=w/cols, height=h/rows
      for (const [i,actor] of performers.entries()) {
        const act=book.pages[actor]
        const draw=book.troupe<.37 ? perform : book.troupe>.79 ? fan : act.water<.17 ? perform : pressure
        const point=time ? mouse : [0,0]
        if (!group) {
          draw(c,book,actor,w,h,t,time,point)
          continue
        }
        // Each performer keeps its own geometry when the cast takes a bow.
        if (!wings.has(actor)) wings.set(actor,el('canvas',''))
        const tile=wings.get(actor)
        const row=Math.floor(i/cols)
        const count=Math.min(cols,performers.length-row*cols)
        if (tile.width!==Math.ceil(width) || tile.height!==Math.ceil(height)) {
          tile.width=Math.ceil(width);tile.height=Math.ceil(height)
        }
        const ctx=tile.getContext('2d')
        ctx.clearRect(0,0,width,height)
        draw(ctx,book,actor,width,height,t,time,point)
        const x=(i%cols+(cols-count)/2)*width
        c.drawImage(tile,x,row*height+height*.052*Math.sin(time+i*2),width,height)
      }
      if (!time && canvas===stage) {
        if (stills.size>=3) stills.delete(stills.keys().next().value)
        const copy=el('canvas','')
        copy.width=canvas.width;copy.height=canvas.height
        copy.getContext('2d').drawImage(canvas,0,0)
        stills.set(key,copy)
      }
    }
  }
  return {main,paint,readings:()=>venue.classList.contains('together'),select:on=>{if(on)toggle.click()}}
}

import { publication } from './publication.js'
import style from './publication.css'

const css=document.createElement('style')
css.textContent=style
document.head.append(css)

const preview=location.href==='about:srcdoc'
const visit=preview && crypto.randomUUID()
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let current,turn,mouse=0,pending=0

function draw() {
  pending=0
  if (!turn) current.paint(reduced.matches ? 0 : performance.now()/1000,mouse)
}
function redraw() {
  if (!pending) pending=requestAnimationFrame(draw)
}
function openNotes() {
  return Array.from(current.main.querySelectorAll('details'),note=>note.open)
}
function show(id,position=0,next=publication(book,id),notes=[]) {
  turn?.cancel()
  turn=null
  current=next
  current.main.querySelectorAll('details').forEach((note,i)=>note.open=!!notes[i])
  document.body.replaceChildren(current.main)
  document.body.dataset.page=id
  mouse=0
  scrollTo(0,position)
  draw()
}

// Each plume starts on a stroke of the actual title. Wet fibres spread
// out of the stroke; the dry ones follow the writing in a single sweep.
function transfer(title,wet,seed) {
  const sheet=document.createElement('canvas'), c=sheet.getContext('2d')
  const k=280/Math.max(title.width,title.height)
  const w=sheet.width=Math.ceil(title.width*k), h=sheet.height=Math.ceil(title.height*k)
  c.drawImage(title,0,0,w,h)
  const pixels=c.getImageData(0,0,w,h).data
  sheet.width=6*w; sheet.height=6*h
  c.translate(w*2,h*2)
  c.scale(2,2)
  if (h>w) c.transform(0,1,1,0,0,0)
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  const size=Math.min(w,h), side=seed%2 ? 1 : -1, phase=seed%13
  for (let i=0;i<w*h;i++) {
    if (!pixels[i*4+3] || random()>.43) continue
    const x=h>w ? Math.floor(i/w) : i%w, y=h>w ? i%w : Math.floor(i/w)
    const d=random()**2
    c.globalAlpha=.12+.4*random()
    c.strokeStyle=random()<.17 ? book.ink : book.dye
    c.lineWidth=.25+random()**6*1.9
    c.beginPath()
    c.moveTo(x,y)
    if (wet) {
      const push=(y-size/2)*1.9*d, drift=Math.sin(x*.087+phase)
      for (let j=1;j<=9;j++) {
        const v=push*j/9
        c.lineTo(x+drift*v*.48+random()*3,y+v+random()*3)
      }
    } else {
      const drag=side*d*size*2.6
      c.quadraticCurveTo(x+drag*.65,y+drag*.3,x+drag,y+drag*(y/size-.5)*.24)
    }
    c.stroke()
  }
  return sheet
}

function openImpression(link,next,seed) {
  const canvas=link.querySelector('canvas'),source=canvas.getBoundingClientRect()
  const {main}=next
  const layer=document.createElement('div')
  layer.className='arriving'
  layer.append(main)
  document.body.append(layer)
  next.paint(performance.now()/1000,0)
  const title=main.querySelector('h1 .word'), print=main.querySelector('.print')
  const dest=title.getBoundingClientRect(), plate=print.getBoundingClientRect()
  const x=source.x+source.width/2,y=source.y+source.height/2
  const upright=title.height>title.width
  const twist=canvas.matches('.word') ? 90*(Number(canvas.height>canvas.width)-Number(upright)) : 0
  const wet=(seed+Math.round(source.width/source.height))%2===0
  const tilt=((seed>>>8)%31-15)*(wet ? .75 : 1.7)
  const cx=wet ? x*.32+innerWidth*.34 : innerWidth*.5
  const cy=wet ? y*.32+innerHeight*.34 : y*.48+innerHeight*.26
  const zoom=Math.min(innerWidth/dest.width,innerHeight/dest.height)*(wet ? .69 : .91)
  const move=(rect,x,y,k,angle=0)=>`translate(${x-rect.x-rect.width/2}px,${y-rect.y-rect.height/2}px) rotate(${angle}deg) scale(${k})`
  const scale=canvas.matches('.word') ? Math.min(source.width,source.height)/Math.min(dest.width,dest.height)
    : Math.min(source.width/dest.width,source.height/dest.height)*.67
  const start=move(dest,x,y,scale,twist)
  const lift=move(dest,cx,cy,zoom,tilt)
  const slit=upright ? '.04,1.4' : '1.4,.04'
  const opening=wet ? move(plate,cx,cy,.08) : move(plate,x,y,slit,tilt)
  const timing={duration:600,easing:'cubic-bezier(.39,.07,.45,.95)'}
  const stain=transfer(title,wet,seed)
  stain.style.cssText=`position:absolute;left:${dest.x-dest.width}px;top:${dest.y-dest.height}px;width:${dest.width*3}px;height:${dest.height*3}px;opacity:0`
  layer.prepend(stain)
  canvas.animate([{opacity:1},{opacity:0,offset:.06},{opacity:0}],timing)
  stain.animate([{transform:start,opacity:0},{transform:lift,opacity:.94,offset:.4},
    {transform:move(dest,plate.x+plate.width/2,plate.y+plate.height/2,zoom*1.55,-tilt),opacity:0,offset:.88}],timing)
  title.animate([{transform:start},{transform:lift,offset:.4},{transform:'none',offset:.94},{transform:'none'}],timing)
  print.animate([{opacity:0},{transform:opening,opacity:0,offset:wet ? .18 : .36},
    {transform:move(plate,cx,cy,wet ? .88 : 1.36,-tilt),opacity:.74,offset:wet ? .55 : .63},
    {transform:'none',opacity:1}],timing)
  for (const node of main.querySelectorAll('.front figcaption,.lead blockquote,.back,.body,.ground')) {
    node.animate([{opacity:0},{opacity:0,offset:.61},{opacity:1}],timing)
  }
  for (const word of main.querySelectorAll('.lead .sentence>*')) {
    const rect=word.getBoundingClientRect()
    if (rect.y>innerHeight) continue
    const delay=wet ? .49+.3*Math.hypot(rect.x-cx,rect.y-cy)/Math.hypot(innerWidth,innerHeight)
      : .53+.17*Math.abs(rect.x-x)/innerWidth
    const emerge=wet ? move(rect,cx,cy,.35) : move(rect,x,rect.y,.65,tilt)
    word.animate([{opacity:0},{opacity:0,transform:emerge,offset:delay},
      {opacity:1,transform:'none',offset:Math.min(1,delay+.27)},{opacity:1}],timing)
  }
  return layer.animate([{backgroundColor:'transparent'},{backgroundColor:book.paper,offset:.36}],timing)
}

async function enter(link) {
  if (turn) return
  const target=Number(link.dataset.target)
  const next=publication(book,target)
  if (preview) history.replaceState({...history.state,position:scrollY,notes:openNotes()},'')
  if (!reduced.matches) {
    turn=openImpression(link,next,book.pages[target].seed)
    try { await turn.finished } catch { return }
  }
  if (!preview) return location.assign(link.href)
  history.pushState({visit,target},'')
  show(target,0,next)
}

document.onclick=event=>{
  const a=event.target.closest('a')
  if (!a || !preview && (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)) return
  event.preventDefault()
  enter(a)
}
if (preview) {
  history.scrollRestoration='manual'
  history.replaceState({visit,target:0},'')
  onpopstate=({state})=>{
    if (state?.visit===visit) show(state.target,state.position,undefined,state.notes)
    else show(0)
  }
}
onpageshow=event=>{
  if (event.persisted) show(Number(document.body.dataset.page),scrollY,undefined,openNotes())
}
onpointermove=event=>{
  if (event.pointerType==='mouse' && !reduced.matches) {
    mouse=event.clientX/innerWidth-.5
    redraw()
  }
}
onresize=onscroll=redraw
show(Number(document.body.dataset.page))
setInterval(()=>{
  if (!turn && !reduced.matches && !document.hidden && (!preview || frameElement?.offsetHeight)) redraw()
},66)

import { publication } from './publication.js'
import style from './publication.css'

const css=document.createElement('style')
css.textContent=style
document.head.append(css)

const preview=location.href==='about:srcdoc'
const visit=preview && crypto.randomUUID()
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let current,turn,mouse=[0,0],pending=0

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
function show(id,position=0,next=publication(book,id),notes=[],angle) {
  turn?.cancel()
  turn=null
  current=next
  current.main.querySelectorAll('details').forEach((note,i)=>note.open=!!notes[i])
  if (angle!==undefined) current.control.value=angle
  document.body.replaceChildren(current.main)
  document.body.dataset.page=id
  mouse=[0,0]
  scrollTo(0,position)
  draw()
}

// A travelling highlight reads the next inscription from one edge. The
// angle chosen on the source plate determines the cut.
function expose(link,next,seed) {
  const rect=link.getBoundingClientRect()
  const layer=document.createElement('div')
  layer.className='arriving'
  layer.append(next.main)
  document.body.append(layer)
  next.paint(performance.now()/1000,mouse)
  const timing={duration:600,easing:'cubic-bezier(.36,.03,.24,1)'}
  const horizontal=seed%2===0
  const slant=(current.control.valueAsNumber/1000-.5)*68
  const opening=(lo,hi,tilt)=>{
    const points=[[lo,0],[hi,0],[hi+tilt,100],[lo+tilt,100]]
    return 'polygon('+points.map(([x,y])=>horizontal ? `${x}% ${y}%` : `${y}% ${x}%`).join(',')+')'
  }
  const origin=horizontal ? (rect.left+rect.width/2)/innerWidth*100 : (rect.top+rect.height/2)/innerHeight*100
  const plate=next.main.querySelector('.engraving')
  plate.animate([{transform:'scale(2.1)',filter:'contrast(2) brightness(2)'},
    {transform:'scale(1.02)',filter:'contrast(.86)',offset:.81},{transform:'none',filter:'none'}],timing)
  const title=next.main.querySelector('h1 .word')
  title.animate([{filter:'blur(8px)',opacity:0},
    {filter:'blur(0px)',opacity:1,offset:.87},{filter:'none',opacity:1}],timing)
  return layer.animate([{clipPath:opening(origin,origin,0)},
    {clipPath:opening(origin-20,origin+20,slant),offset:.39},
    {clipPath:opening(-10,110,0),offset:.95},{clipPath:opening(-10,110,0)}],timing)
}

async function enter(link) {
  if (turn) return
  const target=Number(link.dataset.target)
  const next=publication(book,target)
  if (preview) history.replaceState({...history.state,position:scrollY,notes:openNotes(),angle:current.control.value},'')
  if (!reduced.matches) {
    turn=expose(link,next,book.pages[target].seed)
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
    if (state?.visit===visit) show(state.target,state.position,undefined,state.notes,state.angle)
    else show(0)
  }
}
onpageshow=event=>{
  if (event.persisted) show(Number(document.body.dataset.page),scrollY,undefined,openNotes(),current.control.value)
}
onpointermove=event=>{
  if (event.pointerType==='mouse' && !reduced.matches) {
    mouse=[event.clientX/innerWidth-.5,event.clientY/innerHeight-.5]
    redraw()
  }
}
for(const event of ['pointerover','pointerout','focusin','focusout','input']) document.addEventListener(event,redraw)
onpointerleave=()=>{ mouse=[0,0];redraw() }
onresize=onscroll=redraw
show(Number(document.body.dataset.page))
setInterval(()=>{
  if (!turn && !reduced.matches && !document.hidden && (!preview || frameElement?.offsetHeight)) redraw()
},42)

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
function show(id,position=0,next=publication(book,id),notes=[],side=0) {
  turn?.cancel()
  turn=null
  current=next
  current.select(side)
  current.main.querySelectorAll('details').forEach((note,i)=>note.open=!!notes[i])
  document.body.replaceChildren(current.main)
  document.body.dataset.page=id
  mouse=[0,0]
  scrollTo(0,position)
  draw()
}

// Two halves of a diagonal section pull apart at the chosen detail.
function cut(link,next) {
  const box=link.getBoundingClientRect()
  const layer=document.createElement('div')
  layer.className='arriving'
  layer.append(next.main)
  document.body.append(layer)
  next.paint(performance.now()/1000,mouse)
  const timing={duration:600,easing:'cubic-bezier(.49,.07,.17,1)'}
  const x=box.left+box.width*.5,y=box.top+box.height*.5
  const slope=(book.rtl ? -1 : 1)*(.18+.5*book.tone)
  const start=y-slope*x,end=start+slope*innerWidth
  function aperture(width) {
    return `polygon(0 ${start-width}px,100% ${end-width}px,100% ${end+width}px,0 ${start+width}px)`
  }
  const extent=Math.max(innerHeight-Math.min(start,end),start,end)
  for(const image of next.main.querySelectorAll('.casting')) {
    image.animate([{transform:`translate(${slope*60}vw, -48vh) scale(1.7)`},
      {transform:'translate(0,0) scale(1)',offset:.91}],timing)
  }
  const title=next.main.querySelector('h1')
  const rect=title.getBoundingClientRect()
  title.animate([{transform:`translate(${x-rect.left-rect.width/2}px,${y-rect.top-rect.height/2}px) scale(.24)`},
    {transform:'none',offset:.84}],timing)
  return layer.animate([
    {clipPath:aperture(0),background:book.dye},
    {clipPath:aperture(extent*.23),background:book.paper,offset:.46},
    {clipPath:aperture(extent+2),background:book.paper}
  ],timing)
}

async function enter(link) {
  if (turn) return
  const target=Number(link.dataset.target)
  const next=publication(book,target)
  history.replaceState({...history.state,position:scrollY,notes:openNotes(),side:Number(current.main.dataset.side)},'')
  if (!reduced.matches) {
    turn=cut(link,next)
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
    if (state?.visit===visit) show(state.target,state.position,undefined,state.notes,state.side)
    else show(0)
  }
}
onpageshow=event=>{
  if (event.persisted) show(Number(document.body.dataset.page),scrollY,undefined,openNotes(),Number(current.main.dataset.side))
}
onpointermove=event=>{
  if (event.pointerType==='mouse' && !reduced.matches) {
    mouse=[event.clientX/innerWidth-.5,event.clientY/innerHeight-.5]
    redraw()
  }
}
for(const event of ['pointerover','pointerout','focusin','focusout','change']) document.addEventListener(event,redraw)
onpointerleave=()=>{ mouse=[0,0];redraw() }
onresize=onscroll=redraw
const saved=preview ? null : history.state
show(Number(document.body.dataset.page),saved?.position,undefined,saved?.notes,saved?.side)
setInterval(()=>{
  if (!turn && !reduced.matches && !document.hidden && (!preview || frameElement?.offsetHeight)) redraw()
},42)

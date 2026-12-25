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
function show(id,position=0,next=publication(book,id),notes=[],phase=0) {
  turn?.cancel()
  turn=null
  current=next
  current.main.querySelectorAll('details').forEach((note,i)=>note.open=!!notes[i])
  current.select(phase)
  document.body.replaceChildren(current.main)
  document.body.dataset.page=id
  mouse=[0,0]
  scrollTo(0,position)
  draw()
}

// Wind carries the headline away from its source. The far pressure field
// arrives first; words lag behind according to their vertical distance.
function blow(link,next,wind) {
  const box=link.getBoundingClientRect()
  const layer=document.createElement('div')
  layer.className='arriving'
  layer.append(next.main)
  document.body.append(layer)
  next.paint(performance.now()/1000,mouse)
  const y=(box.top+box.bottom)/2, x=(box.left+box.right)/2
  const timing={duration:600,easing:'cubic-bezier(.36,.03,.24,1)'}
  for(const node of next.main.querySelectorAll('.lead>*,.back')) {
    const dy=(node.getBoundingClientRect().top-y)/innerHeight
    const shift=wind*(.3+Math.abs(dy))*innerWidth
    node.animate([{transform:`translate(${shift}px,${dy*115}px) skewX(${wind*41}deg)`,opacity:0},
      {transform:'none',opacity:1,offset:.94},{transform:'none',opacity:1}],timing)
  }
  next.main.querySelector('.sky').animate([{transform:`scale(1.7) translateX(${wind*15}%)`,filter:'blur(24px)'},
    {transform:'none',filter:'none'}],timing)
  const wave=radius=>`ellipse(${radius}% ${radius*(.18+Math.abs(wind))}% at ${x}px ${y}px)`
  return layer.animate([{clipPath:wave(0),opacity:.2},{clipPath:wave(180),opacity:1,offset:.64},
    {clipPath:wave(650),opacity:1}],timing)
}

async function enter(link) {
  if (turn) return
  const target=Number(link.dataset.target)
  const next=publication(book,target)
  if (preview) history.replaceState({...history.state,position:scrollY,notes:openNotes(),phase:Number(current.main.dataset.wind)},'')
  if (!reduced.matches) {
    turn=blow(link,next,book.pages[target].fronts[0].wind)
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
    if (state?.visit===visit) show(state.target,state.position,undefined,state.notes,state.phase)
    else show(0)
  }
}
onpageshow=event=>{
  if (event.persisted) show(Number(document.body.dataset.page),scrollY,undefined,openNotes(),Number(current.main.dataset.wind))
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
show(Number(document.body.dataset.page))
setInterval(()=>{
  if (!turn && !reduced.matches && !document.hidden && (!preview || frameElement?.offsetHeight)) redraw()
},42)

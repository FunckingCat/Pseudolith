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
function show(id,position=0,next=publication(book,id),notes=[],locked=false) {
  turn?.cancel()
  turn=null
  current=next
  current.main.querySelectorAll('details').forEach((note,i)=>note.open=!!notes[i])
  current.select(locked)
  document.body.replaceChildren(current.main)
  document.body.dataset.page=id
  mouse=[0,0]
  scrollTo(0,position)
  draw()
}

// The sightline of the selected word becomes the axis of the next mirror.
function reflect(link,next,offset) {
  const box=link.getBoundingClientRect()
  const layer=document.createElement('div')
  layer.className='arriving'
  layer.append(next.main)
  document.body.append(layer)
  next.paint(performance.now()/1000,mouse)
  const timing={duration:600,easing:'cubic-bezier(.36,.03,.19,1)'}
  const x=box.left+box.width*.5,y=box.top+box.height*.5
  const side=Math.sign(offset)
  const title=next.main.querySelector('h1')
  const dest=title.getBoundingClientRect()
  const delta=`translate(${x-dest.left-dest.width/2}px,${y-dest.top-dest.height/2}px)`
  title.animate([{transform:`${delta} scale(.25)`},{transform:'none',offset:.91},{transform:'none'}],timing)
  const surface=next.main.querySelector('.reflection')
  surface.style.transformOrigin=`${x}px ${y}px`
  surface.animate([{transform:`scale(2.7) rotate(${offset}rad)`},{transform:'none'}],timing)
  const split=t=>{
    const dx=innerWidth*t*1.5,dy=innerHeight*t*1.5
    return `polygon(${x-dx}px ${y-side*dy}px, ${x+dx}px ${y-side*dy}px, ${x+dx}px ${y+side*dy}px,${x-dx}px ${y+side*dy}px)`
  }
  return layer.animate([{clipPath:split(0),opacity:.1},{clipPath:split(.34),opacity:.87,offset:.46},
    {clipPath:split(1),opacity:1}],timing)
}

async function enter(link) {
  if (turn) return
  const target=Number(link.dataset.target)
  const next=publication(book,target)
  if (preview) history.replaceState({...history.state,position:scrollY,notes:openNotes(),locked:current.main.classList.contains('resolved')},'')
  if (!reduced.matches) {
    turn=reflect(link,next,book.pages[Number(document.body.dataset.page)].articles.find(a=>a.subject===target).offset)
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
    if (state?.visit===visit) show(state.target,state.position,undefined,state.notes,state.locked)
    else show(0)
  }
}
onpageshow=event=>{
  if (event.persisted) show(Number(document.body.dataset.page),scrollY,undefined,openNotes(),current.main.classList.contains('resolved'))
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

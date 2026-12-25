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
function show(id,position=0,next=publication(book,id),notes=[],indices=[]) {
  turn?.cancel()
  turn=null
  current=next
  current.main.querySelectorAll('details').forEach((note,i)=>note.open=!!notes[i])
  current.select(indices)
  document.body.replaceChildren(current.main)
  document.body.dataset.page=id
  mouse=[0,0]
  scrollTo(0,position)
  draw()
}

// A negative impression expands out of the selected word, then releases
// the two edges of the entry to expose its definitions in positive ink.
function invert(link,next,seed) {
  const box=link.getBoundingClientRect()
  const layer=document.createElement('div')
  layer.className='arriving'
  layer.append(next.main)
  document.body.append(layer)
  next.paint(performance.now()/1000,mouse)
  const vertical=seed%2===0, axis=vertical ? 'Y' : 'X'
  const centre=vertical ? box.top+box.height/2 : box.left+box.width/2
  const timing={duration:600,easing:'cubic-bezier(.44,.07,.17,1)'}
  layer.style.transformOrigin=vertical ? `50% ${centre}px` : `${centre}px 50%`
  for(const node of next.main.querySelectorAll('.lead>*,.back')) {
    const scale=vertical ? 'X' : 'Y'
    node.animate([{transform:`scale${scale}(.12)`},{transform:'none',offset:.91},{transform:'none'}],timing)
  }
  return layer.animate([{transform:`scale${axis}(.008)`,filter:'invert(1)'},
    {transform:`scale${axis}(.71)`,filter:'invert(1)',offset:.43},
    {transform:'none',filter:'invert(0)',offset:.88},
    {transform:'none',filter:'none'}],timing)
}

async function enter(link) {
  if (turn) return
  const target=Number(link.dataset.target)
  const next=publication(book,target)
  if (preview) history.replaceState({...history.state,position:scrollY,notes:openNotes(),indices:current.readings()},'')
  if (!reduced.matches) {
    turn=invert(link,next,book.pages[target].seed)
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
    if (state?.visit===visit) show(state.target,state.position,undefined,state.notes,state.indices)
    else show(0)
  }
}
onpageshow=event=>{
  if (event.persisted) show(Number(document.body.dataset.page),scrollY,undefined,openNotes(),current.readings())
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

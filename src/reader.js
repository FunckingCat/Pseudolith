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
function show(id,position=0,next=publication(book,id),notes=[],opened=false) {
  turn?.cancel()
  turn=null
  current=next
  current.main.querySelectorAll('details').forEach((note,i)=>note.open=!!notes[i])
  current.select(opened)
  document.body.replaceChildren(current.main)
  document.body.dataset.page=id
  mouse=[0,0]
  scrollTo(0,position)
  draw()
}

// The clicked leaf is the hinge of the new one. Its normal turns through
// the reader's plane before the inner folds settle against the paper.
function unfold(link,next,seed) {
  const box=link.getBoundingClientRect()
  const layer=document.createElement('div')
  layer.className='arriving'
  layer.append(next.main)
  document.body.append(layer)
  next.paint(performance.now()/1000,mouse)
  const x=(box.left+box.right)/2, y=(box.top+box.bottom)/2
  const side=seed%2===0, axis=side ? 'Y' : 'X'
  const turn=(side ? x<innerWidth/2 : y>innerHeight/2) ? 1 : -1
  layer.style.transformOrigin=`${x}px ${y}px`
  const timing={duration:600,easing:'cubic-bezier(.27,.01,.23,1)'}
  const fold=(angle,scale)=>`perspective(2200px) rotate${axis}(${turn*angle}deg) scale(${scale})`
  next.main.querySelector('.model').animate([
    {transform:`rotate(${turn*18}deg) scaleY(.1)`},
    {transform:'rotate(0) scaleY(1.05)',offset:.77},{transform:'none'}],timing)
  return layer.animate([
    {transform:fold(89,.09),filter:'brightness(.5)'},
    {transform:fold(62,.79),filter:'brightness(1.5)',offset:.38},
    {transform:fold(-3,1.02),filter:'brightness(.95)',offset:.83},
    {transform:fold(0,1),filter:'none',offset:.97},
    {transform:fold(0,1),filter:'none'}],timing)
}

async function enter(link) {
  if (turn) return
  const target=Number(link.dataset.target)
  const next=publication(book,target)
  if (preview) history.replaceState({...history.state,position:scrollY,notes:openNotes(),opened:current.main.classList.contains('open')},'')
  if (!reduced.matches) {
    turn=unfold(link,next,book.pages[target].seed)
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
    if (state?.visit===visit) show(state.target,state.position,undefined,state.notes,state.opened)
    else show(0)
  }
}
onpageshow=event=>{
  if (event.persisted) show(Number(document.body.dataset.page),scrollY,undefined,openNotes(),current.main.classList.contains('open'))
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

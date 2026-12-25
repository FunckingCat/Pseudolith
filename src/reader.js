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
function show(id,position=0,next=publication(book,id),side=0) {
  turn?.cancel()
  turn=null
  current=next
  current.select(side)
  document.body.replaceChildren(current.main)
  document.body.dataset.page=id
  mouse=[0,0]
  scrollTo(0,position)
  draw()
}

// The clicked word is thrown onto the boards, then the curtain opens
// along the direction of print. The new name has landed before the cut.
function cut(link,next) {
  const box=link.getBoundingClientRect()
  const layer=document.createElement('div')
  layer.className='arriving'
  layer.append(next.main)
  document.body.append(layer)
  next.paint(performance.now()/1000,mouse)
  const x=box.left+box.width/2,y=box.top+box.height/2
  const title=next.main.querySelector('h1'), dest=title.getBoundingClientRect()
  const dx=x-dest.left-dest.width/2,dy=y-dest.top-dest.height/2
  const wide=dest.width>dest.height
  const entrance=wide ? `inset(${y}px 0 ${innerHeight-y}px 0)` : `inset(0 ${innerWidth-x}px 0 ${x}px)`
  const direction=book.rtl ? -1 : 1
  const timing={duration:600,easing:'cubic-bezier(.5,0,.2,1)'}
  title.animate([
    {translate:`${dx}px ${dy}px`,scale:'.19',rotate:`${direction*105}deg`},
    {translate:`${dx*.18}px ${dy*.18}px`,scale:'1.2',rotate:`${direction*-8}deg`,offset:.56},
    {translate:'0px 0px',scale:'1',rotate:'0deg',offset:.91}
  ],timing)
  return layer.animate([{clipPath:entrance},{clipPath:'inset(0 0 0 0)'}],timing)
}

async function enter(link) {
  if (turn) return
  const target=Number(link.dataset.target)
  const next=publication(book,target)
  history.replaceState({...history.state,position:scrollY,side:Number(current.main.dataset.side)},'')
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
    if (state?.visit===visit) show(state.target,state.position,undefined,state.side)
    else show(0)
  }
}
onpageshow=event=>{
  if (event.persisted) show(Number(document.body.dataset.page),scrollY,undefined,Number(current.main.dataset.side))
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
show(Number(document.body.dataset.page),saved?.position,undefined,saved?.side)
setInterval(()=>{
  if (!turn && !reduced.matches && !document.hidden && (!preview || frameElement?.offsetHeight)) redraw()
},42)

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
function show(id,position=0,next=publication(book,id),notes=[],peer=false) {
  turn?.cancel()
  turn=null
  current=next
  current.main.querySelectorAll('details').forEach((note,i)=>note.open=!!notes[i])
  current.select(Number(peer))
  document.body.replaceChildren(current.main)
  document.body.dataset.page=id
  mouse=[0,0]
  scrollTo(0,position)
  draw()
}

// Successive strips catch the new viewpoint at different times. Both
// imprints stay on one surface; no duplicate DOM or speculative network.
function develop(link,next,seed) {
  const box=link.getBoundingClientRect()
  const layer=document.createElement('div')
  layer.className='arriving'
  layer.append(next.main)
  document.body.append(layer)
  next.paint(performance.now()/1000,mouse)
  const n=6+seed%11, vertical=seed%2===0
  const origin=vertical ? (box.left+box.width/2)/innerWidth : (box.top+box.height/2)/innerHeight
  const timing={duration:600,easing:'cubic-bezier(.36,.03,.24,1)'}
  const mask=t=>{
    const list=[]
    for(let i=0;i<n;i++) {
      const q=Math.max(0,Math.min(1,2.4*t-1.3*Math.abs((i+.5)/n-origin)))
      const a=i/n,b=(i+q)/n
      for (const [x,y] of [[a,0],[a,1],[b,1],[b,0]]) list.push(vertical ? `${100*x}% ${100*y}%` : `${100*y}% ${100*x}%`)
    }
    return `polygon(${list.join(',')})`
  }
  const stages=Array.from({length:11},(_,i)=>({clipPath:mask(i/10)}))
  next.main.querySelector('button.reverse').animate([{transform:'scale(1.3)',filter:'contrast(3) saturate(.1)'},
    {transform:'none',filter:'none'}],timing)
  return layer.animate(stages,timing)
}

async function enter(link) {
  if (turn) return
  const target=Number(link.dataset.target)
  const next=publication(book,target)
  if (preview) history.replaceState({...history.state,position:scrollY,notes:openNotes(),peer:current.main.classList.contains('other')},'')
  if (!reduced.matches) {
    turn=develop(link,next,book.pages[target].seed)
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
    if (state?.visit===visit) show(state.target,state.position,undefined,state.notes,state.peer)
    else show(0)
  }
}
onpageshow=event=>{
  if (event.persisted) show(Number(document.body.dataset.page),scrollY,undefined,openNotes(),current.main.classList.contains('other'))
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

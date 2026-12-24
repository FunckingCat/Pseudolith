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
function show(id,position=0,next=publication(book,id)) {
  turn?.cancel()
  turn=null
  current=next
  current.main.removeAttribute('style')
  document.body.replaceChildren(current.main)
  document.body.dataset.page=id
  mouse=0
  scrollTo(0,position)
  draw()
}

async function enter(link) {
  if (turn) return
  const target=Number(link.dataset.target)
  const next=publication(book,target)
  if (preview) history.replaceState({...history.state,position:scrollY},'')
  if (!reduced.matches) {
    // The title of the cited work opens at the word or print being read.
    const source=link.getBoundingClientRect()
    const {main}=next
    main.style.cssText='position:fixed;inset:0;pointer-events:none;background:var(--paper);z-index:2'
    document.body.append(main)
    next.paint(performance.now()/1000,0)
    const edge=`inset(${Math.max(0,source.top)}px ${innerWidth-source.right}px ${Math.max(0,innerHeight-source.bottom)}px ${source.left}px)`
    const timing={duration:600,easing:'cubic-bezier(.58,.04,.2,1)',fill:'forwards'}
    const across=book.binding%2===0
    const seam=across ? `inset(${Math.max(0,source.top)*.62}px 0 ${Math.max(0,innerHeight-source.bottom)*.62}px 0)`
      : `inset(0 ${(innerWidth-source.right)*.55}px 0 ${source.left*.55}px)`
    turn=main.animate([{clipPath:edge},{clipPath:seam,offset:.46},{clipPath:'inset(0)'}],timing)
    const title=main.querySelector('h1 .word')
    const dest=title.getBoundingClientRect()
    const dx=source.x+source.width/2-dest.x-dest.width/2
    const dy=source.y+source.height/2-dest.y-dest.height/2
    title.animate([{transform:`translate(${dx}px,${dy}px) scale(${Math.min(1,source.height/dest.height)})`},{transform:'none'}],{...timing,fill:'none'})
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
    if (state?.visit===visit) show(state.target,state.position)
    else show(0)
  }
}
onpageshow=event=>{
  if (event.persisted) show(Number(document.body.dataset.page),scrollY)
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

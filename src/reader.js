import { publication } from './publication.js'
import style from './publication.css'

const css=document.createElement('style')
css.textContent=style
document.head.append(css)

const preview=location.href==='about:srcdoc'
const visit=preview && crypto.randomUUID()
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let current,turn,mouse=[-2,-2],pending=0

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
  mouse=[-2,-2]
  scrollTo(0,position)
  draw()
}

// A picked thread releases its neighbours. Alternate bundles enter from
// opposite selvedges; their order follows the point that was pulled.
function cut(link,next) {
  const box=link.getBoundingClientRect()
  const layer=document.createElement('div')
  layer.className='arriving'
  layer.append(next.main)
  document.body.append(layer)
  next.paint(0,mouse)
  const across=book.pages[0].seed%2===0
  const origin=Math.min(1,Math.max(0,across?(box.top+box.height/2)/innerHeight:(box.left+box.width/2)/innerWidth))
  const count=26+book.pages[0].use*5
  const point=(x,y)=>across?`${x}% ${y}%`:`${y}% ${x}%`
  const frames=Array.from({length:13},(_,step)=>{
    const path=[]
    for(let i=0;i<count;i++) {
      const a=i*100/count,b=(i+1)*100/count+.08
      const delay=.37*Math.abs(i/count-origin)+.12*Math.abs(Math.sin(i*53))
      const amount=100*Math.max(0,Math.min(1,step/8-delay))
      const start=i%2?100:0,end=i%2?100-amount:amount
      path.push(point(0,0),point(start,a),point(end,a),point(end,b),point(start,b),point(start,a),point(0,0))
    }
    return {clipPath:`polygon(${path.join(',')})`}
  })
  return layer.animate(frames,{duration:600,easing:'ease-in-out',fill:'forwards'})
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
onpointerleave=()=>{ mouse=[-2,-2];redraw() }
onresize=onscroll=redraw
const saved=preview ? null : history.state
show(Number(document.body.dataset.page),saved?.position,undefined,saved?.side)
setInterval(()=>{
  if (!turn && !reduced.matches && !document.hidden && (!preview || frameElement?.offsetHeight)) redraw()
},42)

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

// A new transmission leaks through an expanding wavefront. Its call sign
// separates from the clicked phrase before settling into the new header.
function cut(link,next) {
  const box=link.getBoundingClientRect()
  const layer=document.createElement('div')
  layer.className='arriving'
  layer.append(next.main)
  document.body.append(layer)
  next.paint(performance.now()/1000,mouse)
  const x=box.left+box.width*.5,y=box.top+box.height*.5
  const title=next.main.querySelector('h1 canvas'), target=title.getBoundingClientRect()
  const dx=x-target.left-target.width/2, dy=y-target.top-target.height/2
  const timing={duration:600,easing:'cubic-bezier(.36,.03,.19,1)'}
  title.animate([
    {transform:`translate(${dx}px,${dy}px) scale(${box.width/target.width},.1)`},
    {transform:`translate(${dx*.4}px,${dy*.4}px) skewX(18deg) scale(1.2,.7)`,offset:.52},
    {transform:'none',offset:.94},{transform:'none'}
  ],timing)
  function front(reach,depth,phase) {
    const points=[]
    if(book.tone<.42) {
      const radius=Math.hypot(innerWidth,innerHeight)*depth
      for(let i=0;i<100;i++) {
        const a=i*Math.PI/50
        const r=radius*(1+.26*Math.sin(7*a+phase)+.12*Math.cos(13*a-phase))
        points.push(`${x+Math.cos(a)*r}px ${y+Math.sin(a)*r}px`)
      }
      return `polygon(${points.join(',')})`
    }
    for(const side of [-1,1]) for(let i=0;i<=44;i++) {
      const u=side*(i/22-1), px=x+u*innerWidth*reach
      const wave=Math.sin(u*(8+16*book.orbit)+phase+side)*Math.sin(u*6-phase)
      const py=y+side*innerHeight*depth*(1+wave*.42)
      points.push(`${px}px ${py}px`)
    }
    return `polygon(${points.join(',')})`
  }
  return layer.animate([
    {clipPath:front(.05,.004,0),filter:'brightness(3) blur(6px)'},
    {clipPath:front(1,.08,2),filter:'brightness(1.9) blur(2px)',offset:.32},
    {clipPath:front(1,.59,4),filter:'brightness(1.2) blur(0px)',offset:.68},
    {clipPath:front(1,1.8,6),filter:'none'}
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

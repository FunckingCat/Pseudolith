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
function show(id,position=0,next=publication(book,id),notes=[]) {
  turn?.cancel()
  turn=null
  current=next
  current.main.querySelectorAll('details').forEach((note,i)=>note.open=!!notes[i])
  document.body.replaceChildren(current.main)
  document.body.dataset.page=id
  mouse=[0,0]
  scrollTo(0,position)
  draw()
}

// Approach a reference through the exact projection it previewed. The
// outgoing plane passes the eye while the new writing comes into focus.
function enterField(link,next,seed) {
  const source=link.getBoundingClientRect()
  const x=source.x+source.width/2, y=source.y+source.height/2
  const layer=document.createElement('div')
  layer.className='arriving'
  layer.append(next.main)
  document.body.append(layer)
  next.paint(performance.now()/1000,mouse)
  const timing={duration:600,easing:'cubic-bezier(.49,.04,.22,1)',fill:'forwards'}
  const dir=seed%2 ? -1 : 1
  const slant=(seed%9-4)*9
  const aperture=seed%3===0 ? (r,x,y)=>`ellipse(${r*2}px ${r*.53}px at ${x}px ${y}px)`
    : seed%3===1 ? (r,x,y)=>`ellipse(${r*.48}px ${r*2}px at ${x}px ${y}px)`
    : (r,x,y)=>`circle(${r}px at ${x}px ${y}px)`
  const range=Math.hypot(innerWidth,innerHeight)
  const skyBefore=current.main.querySelector('.space')
  skyBefore.style.transformOrigin=`${x}px ${y}px`
  skyBefore.animate([{transform:'none'},
    {transform:`perspective(850px) translateZ(490px) rotateZ(${dir*11}deg)`,opacity:.14}],timing)
  const sky=next.main.querySelector('.space')
  sky.animate([{transform:`scale(.48) rotate(${slant}deg)`,filter:'saturate(240%) brightness(3)'},
    {transform:'scale(1.13)',filter:'brightness(1.4)',offset:.73},
    {transform:'none',filter:'none'}],{...timing,fill:'none'})
  const title=next.main.querySelector('h1 .word')
  const dest=title.getBoundingClientRect()
  const dx=x-(dest.x+dest.width/2),dy=y-(dest.y+dest.height/2)
  title.animate([{transform:`translate(${dx}px,${dy}px) scale(.15)`,opacity:0},
    {transform:`translate(${dx*.4}px,${dy*.4}px) scale(.69)`,opacity:.9,offset:.49},
    {transform:'none',opacity:1,offset:.94},{transform:'none'}],{...timing,fill:'none'})
  next.main.querySelectorAll('.lead p,.lead>.call,.answers,.body,.back').forEach(node=>{
    node.animate([{opacity:0,transform:`translateY(${dir*25}px)`},{opacity:0,offset:.42},
      {opacity:1,transform:'none'}],{...timing,fill:'none'})
  })
  return layer.animate([{clipPath:aperture(1,x,y)},
    {clipPath:aperture(range*.27,x,y),offset:.4},
    {clipPath:aperture(range*1.2,innerWidth/2,innerHeight/2)}],timing)
}

async function enter(link) {
  if (turn) return
  const target=Number(link.dataset.target)
  const next=publication(book,target)
  if (preview) history.replaceState({...history.state,position:scrollY,notes:openNotes()},'')
  if (!reduced.matches) {
    turn=enterField(link,next,book.pages[target].seed)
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
    if (state?.visit===visit) show(state.target,state.position,undefined,state.notes)
    else show(0)
  }
}
onpageshow=event=>{
  if (event.persisted) show(Number(document.body.dataset.page),scrollY,undefined,openNotes())
}
onpointermove=event=>{
  if (event.pointerType==='mouse' && !reduced.matches) {
    mouse=[event.clientX/innerWidth-.5,event.clientY/innerHeight-.5]
    redraw()
  }
}
for(const event of ['pointerover','pointerout','focusin','focusout']) document.addEventListener(event,redraw)
onpointerleave=()=>{ mouse=[0,0];redraw() }
onresize=onscroll=redraw
show(Number(document.body.dataset.page))
setInterval(()=>{
  if (!turn && !reduced.matches && !document.hidden && (!preview || frameElement?.offsetHeight)) redraw()
},42)

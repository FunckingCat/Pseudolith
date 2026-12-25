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
function show(id,position=0,next=publication(book,id),notes=[],focus=0) {
  turn?.cancel()
  turn=null
  current=next
  current.main.querySelectorAll('details').forEach((note,i)=>note.open=!!notes[i])
  current.lens.value=focus
  document.body.replaceChildren(current.main)
  document.body.dataset.page=id
  mouse=[0,0]
  scrollTo(0,position)
  draw()
}

// A lit specimen stays sharp while successive focal planes come into view.
function dive(link,next,seed) {
  const box=link.getBoundingClientRect()
  const layer=document.createElement('div')
  layer.className='arriving'
  layer.append(next.main)
  document.body.append(layer)
  next.paint(performance.now()/1000,mouse)
  const x=(box.left+box.right)/2, y=(box.top+box.bottom)/2
  const timing={duration:600,easing:'cubic-bezier(.36,.1,.24,1)'}
  layer.style.transformOrigin=`${x}px ${y}px`
  const target=next.main.querySelector('.habitat')
  const portrait=target.getBoundingClientRect()
  const dx=x-portrait.left-portrait.width/2, dy=y-portrait.top-portrait.height/2
  if (next.main.classList.contains('interval')) {
    const strip=next.main.querySelector('.field')
    strip.animate([{transform:`translateX(${x<innerWidth*.5 ? -80 : 80}vw)`},{transform:'none'}],timing)
    return layer.animate([{clipPath:`inset(${y}px 0 ${innerHeight-y}px)`},
      {clipPath:'inset(0 0 0)',offset:.95},{clipPath:'inset(0 0 0)'}],timing)
  }
  if (next.main.classList.contains('encounter')) {
    const radial=r=>`circle(${r}vmax at ${x}px ${y}px)`
    target.animate([{transform:'scale(3)',filter:'blur(8px)'},{transform:'none',filter:'none'}],timing)
    return layer.animate([{clipPath:radial(0)},{clipPath:radial(150)}],timing)
  }
  target.animate([{transform:`translate(${dx}px,${dy}px) scale(.43)`},
    {transform:`rotate(${seed%29-14}deg) scale(1.16)`,offset:.63},
    {transform:'none'}],timing)
  next.main.querySelector('.cover').animate([{opacity:0,filter:'blur(20px)'},
    {opacity:1,filter:'none',offset:.91},{opacity:1,filter:'none'}],timing)
  return layer.animate([{opacity:0,transform:'scale(2.4)'},
    {opacity:.72,transform:'scale(1.46)',offset:.38},
    {opacity:1,transform:'none',offset:.95},{opacity:1,transform:'none'}],timing)
}

async function enter(link) {
  if (turn) return
  const target=Number(link.dataset.target)
  const next=publication(book,target)
  if (preview) history.replaceState({...history.state,position:scrollY,notes:openNotes(),focus:current.lens.value},'')
  if (!reduced.matches) {
    turn=dive(link,next,book.pages[target].seed)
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
    if (state?.visit===visit) show(state.target,state.position,undefined,state.notes,state.focus)
    else show(0)
  }
}
onpageshow=event=>{
  if (event.persisted) show(Number(document.body.dataset.page),scrollY,undefined,openNotes(),current.lens.value)
}
onpointermove=event=>{
  if (event.pointerType==='mouse' && !reduced.matches) {
    mouse=[event.clientX/innerWidth-.5,event.clientY/innerHeight-.5]
    redraw()
  }
}
for(const event of ['pointerover','pointerout','focusin','focusout','input']) document.addEventListener(event,redraw)
onpointerleave=()=>{ mouse=[0,0];redraw() }
onresize=onscroll=redraw
show(Number(document.body.dataset.page))
setInterval(()=>{
  if (!turn && !reduced.matches && !document.hidden && (!preview || frameElement?.offsetHeight)) redraw()
},42)

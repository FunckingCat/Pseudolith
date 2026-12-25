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
function show(id,position=0,next=publication(book,id),notes=[],together=false) {
  turn?.cancel()
  turn=null
  current=next
  current.main.querySelectorAll('details').forEach((note,i)=>note.open=!!notes[i])
  if (together) current.main.querySelector('.ensemble').click()
  document.body.replaceChildren(current.main)
  document.body.dataset.page=id
  mouse=[0,0]
  scrollTo(0,position)
  draw()
}

// The act grows out of its own billing. Stop with the new page at its
// natural size so browser navigation and preview settle at the same place.
function changeCast(link,next,seed) {
  const source=link.getBoundingClientRect()
  const layer=document.createElement('div')
  layer.className='arriving'
  layer.append(next.main)
  document.body.append(layer)
  next.paint(performance.now()/1000,mouse)
  const x=source.left+source.width/2,y=source.top+source.height/2
  const pivot=`${x}px ${y}px`
  const timing={duration:600,easing:'cubic-bezier(.36,.04,.13,1)'}
  const sign=seed%2 ? 1 : -1
  const film=next.main.querySelector('.venue')
  const head=next.main.querySelector('h1 .word')
  const dest=head.getBoundingClientRect()
  const dx=x-dest.left-dest.width/2,dy=y-dest.top-dest.height/2
  head.animate([
    {transform:`translate(${dx}px,${dy}px) rotate(${sign*25}deg) scale(.14)`},
    {transform:`translate(${dx*.2}px,${dy*.2}px) rotate(${-sign*7}deg) scale(1.17,.85)`,offset:.56},
    {transform:'scale(.96,1.05)',offset:.79},{transform:'none',offset:.94},{transform:'none'}
  ],timing)
  film.animate([{transform:`translateY(${sign*82}vh) scale(1.5,.4)`},
    {transform:'scale(.86,1.15)',offset:.62},{transform:'scale(1.07,.91)',offset:.8},{transform:'none'}],timing)
  for(const [i,node] of next.main.querySelectorAll('.lead .role,.lead p,.admit,.back,.body').entries()) {
    node.animate([{opacity:0,transform:`translateY(${sign*60}px)`},
      {opacity:0,offset:.36+.04*i},{opacity:1,transform:'none'}],timing)
  }
  layer.style.transformOrigin=pivot
  return layer.animate([{transform:`rotate(${sign*12}deg) scale(.05,.01)`,borderRadius:'80%'},
    {transform:`rotate(${-sign*3}deg) scale(1.12,.78)`,borderRadius:'30%',offset:.47},
    {transform:'scale(.98,1.07)',borderRadius:'0',offset:.7},
    {transform:'none',offset:.91},{transform:'none'}],timing)
}

async function enter(link) {
  if (turn) return
  const target=Number(link.dataset.target)
  const next=publication(book,target)
  if (preview) history.replaceState({...history.state,position:scrollY,notes:openNotes(),together:!!current.main.querySelector('.together')},'')
  if (!reduced.matches) {
    turn=changeCast(link,next,book.pages[target].seed)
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
    if (state?.visit===visit) show(state.target,state.position,undefined,state.notes,state.together)
    else show(0)
  }
}
onpageshow=event=>{
  if (event.persisted) show(Number(document.body.dataset.page),scrollY,undefined,openNotes(),!!current.main.querySelector('.together'))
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

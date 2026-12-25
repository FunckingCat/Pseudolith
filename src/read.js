import { bind } from './bind.js'

export function read(typeset,style,transition) {
  const publication=bind(book,typeset,matrix)
  const css=document.createElement('style')
  css.textContent=style
  document.head.append(css)

  const preview=location.href==='about:srcdoc'
  const visit=preview && crypto.randomUUID()
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const rest=book.version===33 ? [-2,-2] : [0,0]
  let current,turn,mouse=rest,pending=0

  function draw() {
    pending=0
    if (!turn) current.paint(reduced.matches ? 0 : performance.now()/1000,mouse)
  }
  function redraw() {
    if (!pending) pending=requestAnimationFrame(draw)
  }
  function show(id,state,next=publication(id)) {
    turn?.cancel()
    turn=null
    current=next
    if (state?.reading!==undefined) current.select(state.reading)
    current.main.querySelectorAll('details').forEach((note,i)=>note.open=!!state?.notes?.[i])
    document.body.replaceChildren(current.main)
    document.body.dataset.page=id
    mouse=rest
    scrollTo(0,state?.position ?? 0)
    draw()
  }

  async function enter(link) {
    if (turn) return
    const target=Number(link.dataset.target)
    const next=publication(target)
    const notes=Array.from(current.main.querySelectorAll('details'),note=>note.open)
    const reading=current.readings ? current.readings() : current.select ? Number(current.main.dataset.side) : undefined
    history.replaceState({...history.state,position:scrollY,notes,reading},'')
    if (!reduced.matches) {
      const layer=document.createElement('div')
      layer.className='arriving'
      layer.append(next.main)
      document.body.append(layer)
      next.paint(performance.now()/1000,rest)
      turn=transition(link,next,layer,current)
      try { await turn.finished } catch { return }
    }
    if (!preview) return location.assign(link.href)
    history.pushState({visit,target},'')
    show(target,null,next)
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
      if (state?.visit===visit) show(state.target,state)
      else show(0)
    }
  }
  onpageshow=event=>{
    if (event.persisted) show(Number(document.body.dataset.page),history.state)
  }
  onpointermove=event=>{
    if (!reduced.matches) {
      mouse=[event.clientX/innerWidth-.5,event.clientY/innerHeight-.5]
      redraw()
    }
  }
  for(const event of ['pointerover','pointerout','focusin','focusout','input','change']) document.addEventListener(event,redraw)
  onpointerup=event=>{ if(event.pointerType!=='mouse'){mouse=rest;redraw()} }
  onpointerleave=()=>{ mouse=rest;redraw() }
  onresize=onscroll=redraw
  show(Number(document.body.dataset.page),preview ? null : history.state)
  setInterval(()=>{
    if (!turn && !reduced.matches && !document.hidden && (!preview || frameElement?.offsetHeight)) redraw()
  },42)
}

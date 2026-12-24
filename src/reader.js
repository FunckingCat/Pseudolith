import { eye, ligature, slant } from './quill.js'
import { studio } from './ink.js'
import { filename, stream } from './score.js'

const canvas = document.querySelector('canvas'), nav = document.querySelector('nav')
const ctx = canvas.getContext('2d', {alpha:false})
const {paint,sign} = studio(ctx,book)
const {paper,ink,dye,orbit,bend,pen,tidal} = book
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const preview = location.href === 'about:srcdoc'
const visit = preview && crypto.randomUUID()
let id = Number(document.body.dataset.page), busy = false, pending = 0

function grain() {
  const tile = document.createElement('canvas')
  tile.width = tile.height = 192
  const c = tile.getContext('2d'), pixels = c.createImageData(192,192), r = stream(807)
  for (let i=0;i<pixels.data.length;i+=4) {
    pixels.data[i] = pixels.data[i+1] = pixels.data[i+2] = r()<.5 ? 255 : 0
    pixels.data[i+3] = r()*(pen<.4 ? 25 : 14)
  }
  c.putImageData(pixels,0,0)
  return ctx.createPattern(tile,'repeat')
}
const texture = grain()

function seal(child) {
  const {joints} = book.pages[child]
  const tips = 3+joints.length
  const contour = new Path2D()
  const points = []
  const rotation = book.pages[child].tilt
  for (let i=0;i<tips*2;i++) {
    const joint = joints[i%joints.length]
    const angle = i*Math.PI/tips+rotation
    const radius = i%2 ? 34+joint.x*10 : Math.min(48,42+joint.weight*3)
    points.push([50+radius*Math.cos(angle),50+radius*Math.sin(angle)])
  }
  if (book.folded || book.printed) {
    // The press cuts notches in the block instead of rounding its edge.
    contour.rect(15,9,70,82)
    for (const {x,y} of joints) contour.rect(x<0 ? 6 : 84,46+y*63,10,9)
  } else if (orbit>.58 || book.closed) {
    const [x,y] = points.at(-1)
    contour.moveTo((x+points[0][0])/2,(y+points[0][1])/2)
    for (const [i,[u,v]] of points.entries()) {
      const [a,b] = points[(i+1)%points.length]
      contour.quadraticCurveTo(u,v,(a+u)/2,(b+v)/2)
    }
  } else {
    for (const point of points) contour.lineTo(...point)
  }
  contour.closePath()
  return contour
}

function portal(target) {
  const direction = book.pages[target].depth-book.pages[id].depth
  const outward = direction>=0
  const a = document.createElement('a')
  a.href = filename(target)
  const label = direction===0 ? 'Adjacent page' : outward ? 'Page' : 'Return to page'
  a.setAttribute('aria-label',target ? `${label} ${target}` : 'Home')
  const mark = document.createElement('canvas')
  mark.style.position = 'absolute'
  mark.width = mark.height = 200
  const c = mark.getContext('2d')
  c.scale(2,2)
  const {sign} = studio(c,book)
  // The cut belongs to the branch, not the current page. Only the arrow flips.
  const child = outward ? target : id
  a.child = child
  const contour = book.quill ? null : seal(child)
  function highlight(active) {
    if (busy) return
    c.clearRect(0,0,100,100)
    if (book.quill) return eye(c,book,sign,child,direction,active)
    c.lineJoin = orbit>.58 ? 'round' : 'bevel'
    const fg = active ? ink : paper, bg = active ? paper : ink
    c.fillStyle = bg
    c.fill(contour)
    c.lineWidth = 3
    c.strokeStyle = fg
    c.stroke(contour)
    sign(child,50,37,34,fg)
    c.lineWidth = outward ? 4 : 5
    c.strokeStyle = fg
    const arrow = direction===0 ? 'M33 67H67M40 60L33 67L40 74M60 60L67 67L60 74'
      : outward ? 'M36 67H64M55 58L64 67L55 76' : 'M64 59V67H36L45 58M36 67L45 76'
    c.stroke(new Path2D(arrow))
    if (active) {
      c.beginPath()
      c.arc(50,50,48,0,Math.PI*2)
      c.lineWidth = 3
      c.strokeStyle = dye
      c.stroke()
    }
  }
  a.onfocus = a.onmouseenter = () => highlight(true)
  a.onblur = a.onmouseleave = () => highlight(a.matches(':focus-visible,:hover'))
  highlight(false)
  a.append(mark)
  a.onclick = event => {
    if (!preview && (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)) return
    event.preventDefault()
    if (!busy) {
      highlight(false)
      enter(a,target)
    }
  }
  return a
}

function draw() {
  pending = 0
  const w = innerWidth, h = innerHeight, ratio = Math.min(2, devicePixelRatio)
  if (!w || !h || busy) return
  canvas.width = w*ratio
  canvas.height = h*ratio
  ctx.scale(ratio,ratio)
  const t = scrollY / (document.body.offsetHeight-h)
  const anchors = paint(id,w,h,t,pointer)
  ctx.fillStyle = texture
  ctx.fillRect(0,0,w,h)
  const side = Math.min(108,Math.max(66,Math.min(w,h)*.13),w/5,h/3)
  const positions = layout(anchors,nav.children.length,w,h,side)
  for (const [j,a] of Array.from(nav.children).entries()) {
    const [x,y,sx,sy,path] = positions[j]
    a.fold = path.fold
    a.guide = path.guide
    a.style.cssText = `width:${side}px;height:${side}px;left:${x-side/2}px;top:${y-side/2}px`
    if (book.quill) {
      a.guide = ligature(ctx,book,sign,path.guide,a.child,x,y,side)
      continue
    }
    ctx.strokeStyle = ink
    ctx.lineWidth = 1
    ctx.beginPath(); ctx.moveTo(sx,sy); ctx.lineTo(x,y); ctx.stroke()
  }
}

function layout(anchors,count,w,h,side) {
  const placed = []
  for (let j=0;j<count;j++) {
    const [sx,sy,path] = anchors[Math.floor(j*anchors.length/count)]
    let x,y
    // Snap to the closest free site if a stroke extends off paper or hits a neighbour.
    let best = Infinity
    function axis(value, limit, index) {
      const edge = side*.68
      return [value, ...placed.flatMap(p=>[p[index]-side*1.12,p[index]+side*1.12])]
        .map(pos=>Math.max(edge,Math.min(limit-edge,pos)))
    }
    for (const u of axis(sx,w,0)) {
      for (const v of axis(sy,h,1)) {
        if (placed.some(([a,b])=>Math.abs(a-u)<side*1.1 && Math.abs(b-v)<side*1.1)) continue
        const d = (sx-u)**2+(sy-v)**2
        if (d<best) { best=d; x=u; y=v }
      }
    }
    if (!isFinite(best)) throw Error('No free passage')
    placed.push([x,y,sx,sy,path])
  }
  return placed
}

function show(target) {
  pointer = null
  id = target
  document.body.dataset.page = id
  nav.replaceChildren(...book.pages[id].links.map(portal))
  draw()
}

async function enter(link,target) {
  busy = true
  if (!reduced.matches) {
    const {x,y,width} = link.getBoundingClientRect()
    const ox = x+width/2, oy = y+width/2
    const next = document.createElement('canvas')
    next.width = canvas.width
    next.height = canvas.height
    const c = next.getContext('2d')
    c.scale(next.width/innerWidth,next.height/innerHeight)
    const {paint} = studio(c,book)
    const anchors = paint(target,innerWidth,innerHeight,0)
    c.fillStyle = texture
    c.fillRect(0,0,innerWidth,innerHeight)
    document.body.append(next)
    const timing = {duration:600, easing:'cubic-bezier(.54,.12,.27,1)', fill:'forwards'}
    const dx = Math.max(ox,innerWidth-ox), dy = Math.max(oy,innerHeight-oy)
    let reveal
    if (book.hanging || book.printed) {
      const t = scrollY/(document.body.offsetHeight-innerHeight)
      const pressure = pointer
      reveal = next.animate([], {duration:timing.duration,fill:'forwards'})
      const transfer = () => {
        if (reveal.playState==='idle') return
        const time = reveal.currentTime/timing.duration
        paint(id,innerWidth,innerHeight,t,pressure,{time,x:ox,y:oy})
        paint(target,innerWidth,innerHeight,0,null,{time,x:ox,y:oy,back:true})
        c.fillStyle = texture
        c.fillRect(0,0,innerWidth,innerHeight)
        if (time<1) requestAnimationFrame(transfer)
      }
      transfer()
    } else {
      let aperture, end, pull
      if (link.fold) {
        const {x,y,width:w,height:h} = link.fold
        aperture = d => `inset(${y*d}px ${(innerWidth-x-w)*d}px ${(innerHeight-y-h)*d}px ${x*d}px)`
        end = 0
        pull = w<h ? 'scaleX(.2)' : 'scaleY(.2)'
      } else if (book.closed) {
        aperture = d => `circle(${d}px at ${ox}px ${oy}px)`
        end = Math.hypot(dx,dy)
        pull = `rotate(${target === book.pages[id].parent ? -90 : 90}deg) scale(2)`
      } else if (tidal) {
        const vertical = (innerWidth<innerHeight) !== book.across
        aperture = vertical ? d=>`inset(0px ${innerWidth-ox-d}px 0px ${ox-d}px)`
          : d=>`inset(${oy-d}px 0px ${innerHeight-oy-d}px 0px)`
        end = vertical ? dx : dy
        pull = vertical ? 'scaleX(3)' : 'scaleY(3)'
      } else {
        // Open the two strokes of the ligature itself, rather than a circular mask.
        const angle = slant(book,link.child)
        const point = (x,y) => `${ox+x*Math.cos(angle)-y*Math.sin(angle)} ${oy+x*Math.sin(angle)+y*Math.cos(angle)}`
        aperture = d => `path("M${point(-d,0)} Q${point(0,-d)} ${point(d,0)} Q${point(0,d)} ${point(-d,0)} Z")`
        end = Math.hypot(dx,dy)*2.1
        pull = `rotate(${angle}rad) scale(${1+bend},${1+pen})`
      }
      canvas.style.transformOrigin = `${ox}px ${oy}px`
      canvas.animate([{transform:'none'}, {transform:pull,opacity:.12}],timing)
      reveal = next.animate([{clipPath:aperture(link.fold ? 1 : width*.3)},{clipPath:aperture(end)}],timing)
    }
    const routes = book.pages[target].links
    const branch = book.pages[target].parent===id || book.pages[id].parent===target
    const mate = branch ? routes.indexOf(id) : -1
    for (const a of nav.children) {
      if (a!==link || mate<0) a.animate([{opacity:1},{opacity:0}],{...timing,duration:180})
    }
    if (mate>=0) {
      const [tx,ty] = layout(anchors,routes.length,innerWidth,innerHeight,width)[mate]
      nav.style.zIndex = '1'
      link.style.zIndex = '1'
      // Follow the support until the next material overtakes the old one.
      const frames = Array.from({length:25},(_,i)=>{
        const t = i/24
        const [u,v] = link.guide(t)
        const mix = Math.max(0,(t-.32)/.68)
        const blend = mix*mix*(3-2*mix)
        const lift = Math.sin(Math.PI*t)
        const scale = book.hanging || book.quill ? 1 : book.printed ? 1-.22*lift : 1+lift*Math.min(1.1,innerWidth/width*.25,innerHeight/width*.25)
        const margin = width*(scale*.5+.05)+lift*width*.32
        function position(value,origin,end,limit) {
          const delta = Math.min(1,t*6)*(value-origin)
          const pos = (origin+delta)*(1-blend)+end*blend
          return Math.max(margin,Math.min(limit-margin,pos))-origin
        }
        const x = position(u,ox,tx,innerWidth), y = position(v,oy,ty,innerHeight)
        return {transform:`translate(${x}px,${y}px) scale(${scale})`}
      })
      link.animate(frames,{...timing,easing:'cubic-bezier(.27,.4,.4,1)'})
    }
    try { await reveal.finished } catch { return } // History traversal cancelled this transition.
  }
  if (!preview) {
    location.assign(link.href)
    return
  }
  history.pushState({visit,target},'')
  scrollTo(0,0)
  reset()
  show(target)
}

function reset() {
  busy = false
  nav.style.zIndex = ''
  document.querySelector('body > canvas:last-child')?.remove()
  document.getAnimations().forEach(animation=>animation.cancel())
}
function redraw() {
  if (!pending) pending = requestAnimationFrame(draw)
}
if (preview) {
  history.replaceState({visit,target:id},'')
  onpopstate = ({state}) => {
    // srcdoc reuses the frame's history even after a different work is generated.
    reset()
    show(state?.visit===visit ? state.target : 0)
  }
}
onpageshow = event => { reset(); if (event.persisted) redraw() }
let pointer
if (book.hanging) {
  onpointermove = event => {
    if (busy || reduced.matches || event.pointerType!=='mouse') return
    pointer = {x:event.clientX,y:event.clientY}
    redraw()
  }
  document.onpointerleave = () => { pointer=null; redraw() }
}
onresize = onscroll = redraw
show(id)

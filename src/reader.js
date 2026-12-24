import { studio } from './ink.js'
import { filename, stream } from './score.js'

const canvas = document.querySelector('canvas'), nav = document.querySelector('nav')
const ctx = canvas.getContext('2d', {alpha:false})
const {paint} = studio(ctx,book)
const {paper,ink,dye,orbit,bend,pen,tidal} = book
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const preview = location.href === 'about:srcdoc'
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

function portal(target) {
  const outward = target !== book.pages[id].parent
  const a = document.createElement('a')
  a.href = filename(target)
  a.setAttribute('aria-label',outward ? `Page ${target}` : target ? `Return to page ${target}` : 'Home')
  const mark = document.createElement('canvas')
  mark.style.position = 'absolute'
  mark.width = mark.height = 200
  const c = mark.getContext('2d')
  c.scale(2,2)
  const {sign} = studio(c,book)
  const shape = new Path2D()
  if (orbit>.58) shape.arc(50,50,43,0,2*Math.PI)
  else if (bend>.48) {
    shape.moveTo(50,3); shape.lineTo(97,50); shape.lineTo(50,97); shape.lineTo(3,50); shape.closePath()
  } else shape.rect(12,9,76,82)
  function highlight(active) {
    c.clearRect(0,0,100,100)
    if (tidal) {
      const face = active ? paper : ink
      const mark = active ? ink : paper
      c.fillStyle = face
      c.strokeStyle = mark
      c.lineWidth = 3
      const seal = new Path2D('M26 7H74L86 50L74 93H26L14 50Z')
      c.fill(seal)
      c.stroke(seal)
      sign(target,50,35,34,mark)
      c.lineWidth = outward ? 4 : 6
      c.stroke(new Path2D(outward ? 'M37 70H65M56 61L65 70L56 79' : 'M67 59V71H33L44 60M33 71L44 82'))
      c.strokeStyle = active ? dye : ink
      c.lineWidth = 4
      const gap = active ? 0 : 6
      c.stroke(new Path2D(`M${24-gap} 12L${12-gap} 50L${24-gap} 88M${76+gap} 12L${88+gap} 50L${76+gap} 88`))
      return
    }
    c.fillStyle = active ? paper : ink
    c.fill(shape)
    c.lineWidth = 3
    c.strokeStyle = active ? ink : paper
    c.stroke(shape)
    const color = active ? ink : paper
    sign(target,50,42,33,color)
    c.strokeStyle = color
    c.lineWidth = 3.2
    c.stroke(new Path2D(outward ? 'M35 69H65M57 61L65 69L57 77' : 'M62 61V69H35M43 61L35 69L43 77'))
    if (active) {
      c.lineWidth = 3
      c.strokeStyle = dye
      c.strokeRect(2,2,96,96)
    }
  }
  a.onfocus = a.onmouseenter = () => highlight(true)
  a.onblur = a.onmouseleave = () => highlight(a.matches(':focus-visible,:hover'))
  highlight(false)
  a.append(mark)
  a.onclick = event => {
    if (!preview && (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)) return
    event.preventDefault()
    if (!busy) enter(a,target)
  }
  return a
}

function draw() {
  pending = 0
  const w = innerWidth, h = innerHeight, ratio = Math.min(2, devicePixelRatio)
  if (!w || !h) return
  canvas.width = w*ratio
  canvas.height = h*ratio
  ctx.scale(ratio,ratio)
  const t = scrollY / (document.body.offsetHeight-h)
  const anchors = paint(id,w,h,t)
  ctx.fillStyle = texture
  ctx.fillRect(0,0,w,h)
  const side = Math.min(96,Math.max(58,Math.min(w,h)*.109),w/5,h/3)
  const placed = []
  for (const [j,a] of Array.from(nav.children).entries()) {
    const [sx,sy,fold] = anchors[Math.floor(j*anchors.length/nav.children.length)]
    a.fold = fold
    let x,y
    // Snap to the closest free site if a stroke extends off paper or hits a neighbour.
    let best = Infinity
    function axis(value, limit, index) {
      const edge = side*.55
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
    placed.push([x,y])
    a.style.cssText = `width:${side}px;height:${side}px;left:${x-side/2}px;top:${y-side/2}px`
    ctx.strokeStyle = ink
    ctx.lineWidth = 1
    ctx.beginPath(); ctx.moveTo(sx,sy); ctx.lineTo(x,y); ctx.stroke()
  }
}

function show(target) {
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
    studio(c,book).paint(target,innerWidth,innerHeight,0)
    c.fillStyle = texture
    c.fillRect(0,0,innerWidth,innerHeight)
    document.body.append(next)
    const timing = {duration:600, easing:'cubic-bezier(.54,.12,.27,1)', fill:'forwards'}
    const dx = Math.max(ox,innerWidth-ox), dy = Math.max(oy,innerHeight-oy)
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
    } else if (orbit>.58) {
      aperture = d => `circle(${d}px at ${ox}px ${oy}px)`
      end = Math.hypot(dx,dy)
      pull = `rotate(${bend*160}deg) scale(4)`
    } else {
      aperture = bend>.48 ? d=>`polygon(${ox}px ${oy-d}px,${ox+d}px ${oy}px,${ox}px ${oy+d}px,${ox-d}px ${oy}px)`
        : d=>`inset(${oy-d*(.1+pen)}px ${innerWidth-ox-d}px ${innerHeight-oy-d*(.1+pen)}px ${ox-d}px)`
      end = bend>.48 ? dx+dy : Math.max(dx,dy/(.1+pen))
      pull = `scale(${1+5*pen},${2+5*bend})`
    }
    canvas.style.transformOrigin = `${ox}px ${oy}px`
    canvas.animate([{transform:'none'}, {transform:pull,opacity:.12}],timing)
    nav.animate([{opacity:1},{opacity:0}],{...timing,duration:180})
    const reveal = next.animate([{clipPath:aperture(link.fold ? 1 : width*.3)},{clipPath:aperture(end)}],timing)
    try { await reveal.finished } catch { return } // History traversal cancelled this transition.
  }
  if (!preview) {
    location.assign(link.href)
    return
  }
  history.pushState({target},'')
  scrollTo(0,0)
  reset()
  show(target)
}

function reset() {
  busy = false
  document.querySelector('body > canvas:last-child')?.remove()
  document.getAnimations().forEach(animation=>animation.cancel())
}
function redraw() {
  if (!pending) pending = requestAnimationFrame(draw)
}
if (preview) {
  history.replaceState({target:id},'')
  onpopstate = event => { reset(); show(event.state?.target ?? 0) }
}
onpageshow = reset
onresize = onscroll = redraw
show(id)

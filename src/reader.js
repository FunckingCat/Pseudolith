import { lens } from './refraction.js'
import { writing } from './script.js'
import { folio } from './folio.js'
import { filename, stream } from './score.js'

const canvas = document.querySelector('canvas'), nav = document.querySelector('nav')
const ctx = canvas.getContext('2d', {alpha:false})
const {paint} = folio(ctx,book)
const {paper,ink,dye,orbit,pen} = book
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
    pixels.data[i+3] = r()*(book.hand===2 ? 21 : pen<.4 ? 14 : 9)
  }
  c.putImageData(pixels,0,0)
  return ctx.createPattern(tile,'repeat')
}
const texture = grain()
function grainWash(c,w,h) {
  c.save()
  c.fillStyle = texture
  const pitch = book.hand===2 ? 1.23 : 1
  c.scale(pitch,pitch)
  c.fillRect(0,0,w/pitch,h/pitch)
  c.restore()
}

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
  if (book.hand===3) {
    // The press cuts notches in the block instead of rounding its edge.
    contour.rect(15,9,70,82)
    for (const {x,y} of joints) contour.rect(x<0 ? 6 : 84,46+y*63,10,9)
  } else if (orbit>.58 || book.hand===0) {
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
  const direction = book.pages[id].parent===target ? -1 : book.pages[target].depth>book.pages[id].depth ? 1 : 0
  const outward = direction>=0
  const a = document.createElement('a')
  a.href = filename(target)
  const label = direction===0 ? 'Adjacent page' : outward ? 'Page' : 'Return to page'
  a.setAttribute('aria-label',!target && !outward ? 'Home' : `${label} ${target}`)
  const mark = document.createElement('canvas')
  mark.style.position = 'absolute'
  mark.width = mark.height = 200
  const c = mark.getContext('2d')
  c.scale(2,2)
  // The same pictogram and outline mark both ends of a branch.
  const child = outward ? target : id
  const {sign} = writing(c,book)
  const contour = seal(child)
  function highlight(active) {
    if (busy) return
    c.clearRect(0,0,100,100)
    c.lineJoin = orbit>.58 ? 'round' : 'bevel'
    const fg = active ? ink : paper, bg = active ? paper : ink
    c.fillStyle = bg
    c.fill(contour)
    c.lineWidth = 3
    c.strokeStyle = fg
    c.stroke(contour)
    sign(child,50,37,33,fg)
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
  a.onfocus = a.onmouseenter = () => { highlight(true); redraw() }
  a.onblur = a.onmouseleave = () => { highlight(a.matches(':focus-visible,:hover')); redraw() }
  highlight(false)
  a.append(mark)
  const hit = document.createElement('span')
  hit.style.position = 'absolute'
  const ref = document.createElement('cite')
  const tab = document.createElement('i')
  a.append(ref,tab,hit)
  a.onclick = event => {
    if (!preview && (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)) return
    event.preventDefault()
    if (!busy) {
      highlight(false)
      enter(a,target,event.target===ref ? ref : event.target===hit ? hit : a)
    }
  }
  return a
}

function draw() {
  pending = 0
  const w = innerWidth, h = innerHeight, ratio = Math.min(2, devicePixelRatio)
  if (!w || !h || busy) return
  if (canvas.width!==Math.floor(w*ratio) || canvas.height!==Math.floor(h*ratio)) {
    canvas.width = w*ratio
    canvas.height = h*ratio
  }
  ctx.setTransform(ratio,0,0,ratio,0,0)
  const t = Math.max(0,Math.min(1,scrollY/(document.body.offsetHeight-h)))
  const selected = Array.from(nav.children).findIndex(a=>a.matches(':hover,:focus-visible'))
  const anchors = paint(id,w,h,t,reduced.matches ? 0 : performance.now()/1000,parallax,selected)
  grainWash(ctx,w,h)
  const side = Math.max(44,Math.min(58,Math.max(46,Math.min(w,h)*.078),w/6.6,h/6.9))
  const positions = layout(anchors,nav.children.length,w,h,side)
  for (const [j,a] of Array.from(nav.children).entries()) {
    const [x,y,sx,sy,path] = positions[j]
    a.guide = path.guide
    a.tip = path.tip
    const tab=a.children[2]
    a.firstChild.style.visibility=path.margin ? 'hidden' : 'visible'
    if (path.margin) {
      const [mx,my,tw,th]=path.margin
      tab.style.cssText=`position:absolute;left:${mx-x+side/2-tw/2}px;top:${my-y+side/2-th/2}px;width:${tw}px;height:${th}px`
    } else tab.style.display='none'
    const ref=a.children[1]
    if (path.ref) {
      const {x:rx,y:ry,w:width,h:height}=path.ref
      ref.style.cssText=`position:absolute;left:${rx-x+side/2}px;top:${ry-y+side/2}px;width:${width}px;height:${height}px`
    } else ref.style.display='none'
    const hit = a.lastElementChild
    if (path.cell) {
      const {x:cx,y:cy,w:width,h:height} = path.cell
      hit.style.cssText = `position:absolute;z-index:-1;left:${cx-x+side/2}px;top:${cy-y+side/2}px;width:${width}px;height:${height}px`
    } else hit.style.display = 'none'
    a.style.cssText = `width:${side}px;height:${side}px;left:${x-side/2}px;top:${y-side/2}px`
    if (path.margin) continue
    ctx.strokeStyle = ink
    ctx.lineWidth = 1
    ctx.beginPath(); ctx.moveTo(sx,sy); ctx.lineTo(x,y); ctx.stroke()
  }
}

function layout(anchors,count,w,h,side) {
  const placed = []
  for (let j=0;j<count;j++) {
    const [sx,sy,path] = anchors[Math.floor(j*anchors.length/count)]
    if (path.margin) {
      const [mx,my] = path.margin
      const x=Math.min(w-side/2,Math.max(side/2,mx))
      const y=Math.min(h-side/2,Math.max(side/2,my))
      placed.push([x,y,sx,sy,path])
      continue
    }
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
  id = target
  parallax = [0,0]
  document.body.dataset.page = id
  const flow = book.pages[id].flow
  document.body.style.height = `${flow.length*100}vh`
  document.body.dataset.fork = flow.indexOf('fork')
  document.body.dataset.chapter = flow.indexOf(1)
  document.body.dataset.lastStop = flow.lastIndexOf('walk')
  nav.replaceChildren(...book.pages[id].links.map(portal))
  draw()
}

async function enter(link,target,source) {
  busy = true
  if (!reduced.matches) {
    const {x,y,width} = link.getBoundingClientRect()
    const ox = x+width/2, oy = y+width/2
    const material = source.getBoundingClientRect()
    const fromText=source.tagName==='CITE'
    const focusX = material.width ? material.x+material.width*.5 : ox
    const focusY = material.height ? material.y+material.height*.38 : oy
    const next = document.createElement('canvas')
    next.width = canvas.width
    next.height = canvas.height
    const c = next.getContext('2d')
    c.scale(next.width/innerWidth,next.height/innerHeight)
    const {paint,opening} = folio(c,book)
    const anchors = paint(target,innerWidth,innerHeight,0,reduced.matches ? 0 : performance.now()/1000)
    grainWash(c,innerWidth,innerHeight)
    document.body.append(next)
    const timing = {duration:600, easing:'cubic-bezier(.54,.12,.27,1)', fill:'forwards'}
    const outline = opening(target)
    const aperture = (x,y,w,h) => `polygon(${outline.map(([u,v])=>`${x+w*u}px ${y+h*v}px`).join(',')})`
    const vertical = book.hand===1
    const wide = book.hand===2
    canvas.style.transformOrigin = `${ox}px ${oy}px`
    canvas.animate([{transform:'none'}, {transform:target===book.pages[id].parent ? 'scale(.76)' : 'scale(1.7)',opacity:.12}],timing)
    refract ??= lens()
    const reveal = (!fromText && refract?.(canvas,next,book,focusX/innerWidth,focusY/innerHeight,timing.duration,link.tip)) || next.animate([
      {clipPath:aperture(focusX,focusY,material.width*.52,material.height*.52)},
      {clipPath:aperture((ox+innerWidth/2)/2,(oy+innerHeight/2)/2,
        innerWidth*(vertical ? .19 : wide ? .85 : .49),innerHeight*(vertical ? .85 : wide ? .29 : .51)),offset:.62},
      {clipPath:aperture(innerWidth/2,innerHeight/2,innerWidth,innerHeight*.6)}
    ],timing)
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
        const scale = 1+lift*.36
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
  for (const layer of document.querySelectorAll('body > canvas:not(:first-child)')) layer.remove()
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
let refract
let parallax = [0,0]
onpointermove = event => {
  if (busy || reduced.matches || event.pointerType!=='mouse') return
  parallax=[event.clientX/innerWidth-.5,event.clientY/innerHeight-.5]
  redraw()
}
document.onpointerleave = () => { parallax=[0,0]; redraw() }
onresize = onscroll = redraw
show(id)
setInterval(()=>{
  if (!busy && !reduced.matches && !document.hidden && innerWidth && (!preview || frameElement?.offsetHeight)) redraw()
},66)

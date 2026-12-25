import {stream} from './score.js'

const cache = new WeakMap()
const {sin, cos, PI, floor, min, max} = Math

// Partition the stock, keeping neighbours overlapped along the knife cut.
function divide(r, w, h, count, overlap, bias) {
  const cells = [[0,0,w,h]]
  while (cells.length < count) {
    cells.sort((a,b)=>a[2]*a[3]-b[2]*b[3])
    const [x,y,a,b] = cells.pop(), t = .25+.48*r()
    if (a*bias > b*(.5+r())) cells.push([x,y,a*(t+overlap),b],[x+a*(t-overlap),y,a*(1-t+overlap),b])
    else cells.push([x,y,a,b*(t+overlap)],[x,y+b*(t-overlap),a,b*(1-t+overlap)])
  }
  return cells
}

// A ruled surface between two independently cut edges. A second partition
// in material coordinates leaves continuous bridges between the cavities.
function leaf(r, w, h, edge, density, color, trim, grain) {
  const n = 2+floor(r()*7), pin = .12+r()*.44
  const side = () => Array.from({length:n+1},(_,i)=>r()**1.5*pin + (i===n ? r()*.2 : 0))
  const top = side(), bottom = side(), wave = r()-.5
  function profile(a,u) {
    const i = min(n-1,floor(n*u)), t = n*u-i
    const f = edge<.31 ? min(1,max(0,t*8-3.5)) : edge<.6 ? t : t*t*(3-2*t)
    return a[i]*(1-f)+a[i+1]*f
  }
  const map = (u,v) => {
    const a=profile(top,u), b=profile(bottom,u)
    const y = a+v*max(.12,1-a-b)+wave*sin(PI*u)*.7
    return [w*u*(1-.28*Math.abs(wave)*cos(y*PI*2)), h*y]
  }
  const path = new Path2D(), outline=[]
  function aperture(x,y,a,b,round) {
    const rim = (u,v)=>{
      const p=map(x+a*u,y+b*v)
      if (x===0) outline.push(p)
      path.lineTo(...p)
    }
    const steps = 4+Math.ceil(a*n*(edge<.31?28:12))
    path.moveTo(...map(x,y+b*round))
    for (let i=1;i<=steps;i++) {
      const p=PI*i/steps
      rim((1-cos(p))/2,round*(1-sin(p)))
    }
    for (let i=1;i<b*14;i++) rim(1,round+i/(b*14)*(1-2*round))
    for (let i=0;i<=steps;i++) {
      const p=PI*i/steps
      rim((1+cos(p))/2,1-round*(1-sin(p)))
    }
    for (let i=1;i<b*14;i++) rim(0,1-round-i/(b*14)*(1-2*round))
    path.closePath()
  }
  aperture(0,0,1,1,edge>.65?r()*.22:0)
  const holes = divide(r,1,1,1+floor(15*density*r()),0,w/h)
  for(const [x,y,a,b] of holes) {
    const slits = r()<.19 ? 4+floor(10*r()) : 1
    const round = edge>.65 ? .15+.35*r() : 0
    const gap = slits>1 ? .52 : .04+.54*r()**2
    for(let i=0;i<slits;i++) aperture(.09+.82*(x+.04*a),.16+.68*(y+b*(i+gap/2)/slits),a*.75,b*.68*(1-gap)/slits,round)
  }
  for (let i=0;i<20;i++) {
    const [x,y] = map(.15+i*.011,.105)
    path.moveTo(x+1.5,y);path.arc(x,y,1.5,0,2*PI)
  }
  const ys=outline.map(p=>p[1])
  const pad=20-min(...ys), hinge=.46+r()*.35
  const sheet = new OffscreenCanvas(Math.ceil(w*1.15)+36,Math.ceil(max(...ys)+pad+20))
  const c=sheet.getContext('2d')
  c.translate(18,pad)
  c.shadowBlur=10;c.shadowOffsetX=3;c.shadowOffsetY=6;c.shadowColor='#11061cbd'
  c.fillStyle=color;c.fill(path,'evenodd');c.shadowColor='transparent'
  c.save();c.clip(path,'evenodd')
  const light=c.createLinearGradient(0,0,w,0)
  for(const [stop,ink] of [[0,'#1c0925bb'],[.18,'#20122117'],[hinge,'#220a2869'],[hinge+.001,'#ffffee75'],[.93,'#ffeeee00'],[1,'#13062028']]) light.addColorStop(stop,ink)
  c.fillStyle=light;c.fillRect(0,-pad,sheet.width,sheet.height)
  c.fillStyle=c.createPattern(grain,'repeat');c.fillRect(0,-pad,sheet.width,sheet.height)
  c.strokeStyle=trim;c.lineWidth=1
  c.beginPath()
  for(let i=0;i<=100;i++) c.lineTo(...map(.42+i*.005,.09))
  c.stroke(); c.restore()
  c.strokeStyle='#fffbec94';c.lineWidth=.85;c.stroke(path)
  const shade=new OffscreenCanvas(Math.ceil(sheet.width/4),Math.ceil(sheet.height/4))
  const s=shade.getContext('2d')
  s.scale(.25,.25);s.translate(18,pad)
  s.filter='blur(2px)';s.fillStyle='#10031c96';s.fill(path,'evenodd')
  return {sheet:sheet.transferToImageBitmap(),shade:shade.transferToImageBitmap(),pad,crease:Math.round(w*hinge),outline}
}

// Endpoints of the two panel axes projected onto the paper plane.
function fold(angle,phase,x,y) {
  const tip=angle*(.15+.45*cos(phase))
  return [cos(angle)+sin(angle)*x, sin(angle)*y, cos(tip)+sin(tip)*x, sin(tip)*y]
}

function assemble(book,id,w,h) {
  const r=stream(book.pages[id].seed), {spread,bend,orbit,pen,ink,foil,haze,dye,paper}=book
  const grain=new OffscreenCanvas(128,128), g=grain.getContext('2d'), fibers=g.createImageData(128,128)
  const noise=stream(73)
  for(let i=0;i<fibers.data.length;i+=4) {
    const k=noise()
    fibers.data.fill(k<.5?255:0,i,i+3);fibers.data[i+3]=49*Math.abs(k-.5)
  }
  g.putImageData(fibers,0,0)
  // Cut each letter on its own stock. A neighbouring word that borrows
  // the same mark inherits the same slits, but can hang it on another edge.
  const skew=(orbit-.5)*.53, spreadAngle=r()*PI, bias=r()
  const layers=[], hinges=[[0,0,r()*PI]]
  let left=Infinity, right=-Infinity, top=Infinity, bottom=-Infinity
  for (const [i,mark] of book.vocabulary[id].entries()) {
    const die=stream(book.pages[0].seed^Math.imul(mark+1,0x765d1))
    const [x,y,t]=hinges[r()<bias ? i : floor(r()*hinges.length)]
    const slope=t+(r()<.5 ? -1 : 1)*spreadAngle*(.25+1.3*r())
    const edge=bend*.6+.4*die(), reverse=die()<.5
    const count=2+floor(3*die()), a=220+die()*242, b=a*(.22+die()**2*.95)
    const reach=a*(.58+spread*.32)
    hinges.push([x+reach*cos(slope),y+reach*sin(slope),slope])
    const colors=[haze,foil,dye,die()>.6?paper:ink]
    for(let j=0;j<count;j++) {
      const z=j/(count-1), flip=reverse !== (j%2===0)
      const angle=slope+(flip?PI:0)
      const W=a*(.81+.34*die()), H=b*(.68+.54*die())
      const cx=x+.5*reach*cos(slope), cy=y+.5*reach*sin(slope)
      const X=cx-.5*(W*cos(angle)-H*sin(angle)),Y=cy-.5*(W*sin(angle)+H*cos(angle))
      const {outline,...surface}=leaf(die,W,H,edge,pen,colors[j],foil,grain)
      const lift=z**.75*(1.11+die()*.57), phase=die()*6
      for (const t of [0,lift*1.14]) {
        const [ax,ay,bx,by]=fold(t,phase,0,skew)
        for (const [u,v] of outline) {
          const q=min(u,surface.crease), p=u-q
          const dx=q*ax+p*bx, dy=v+q*ay+p*by
          const px=X+dx*cos(angle)-dy*sin(angle), py=Y+dx*sin(angle)+dy*cos(angle)
          left=min(left,px);right=max(right,px);top=min(top,py);bottom=max(bottom,py)
        }
      }
      layers.push({...surface,X,Y,angle,z,lift,phase,skew})
    }
  }
  const scale=min(w/(right-left+66),h/(bottom-top+66))*.965
  return {layers:layers.sort((a,b)=>a.z-b.z),cx:(left+right)/2,cy:(top+bottom)/2,scale}
}

export function cut(c,book,id,w,h,open,time,mouse) {
  const seed=book.pages[id].seed, width=min(800,980*w/h), height=width*h/w
  let model=cache.get(c)
  if(!model || model.seed!==seed || model.width!==width || model.height!==height) {
    if(model) for(const {sheet,shade} of model.layers) {sheet.close();shade.close()}
    model={seed,width,height,...assemble(book,id,width,height)}
    cache.set(c,model)
  }
  const scale=model.scale*w/width
  c.save();c.translate(w/2,h/2);c.scale(scale,scale);c.translate(-model.cx,-model.cy)
  for(const {sheet,shade,pad,crease,X,Y,angle,z,lift,phase,skew} of model.layers) {
    const a=lift*(.12+open+.033*sin(time+phase))
    const x=mouse[0]*.15, y=skew+mouse[1]*.2
    c.save()
    c.translate(X+(mouse[0]*44-12)*(z-.5),Y+(mouse[1]*44-14)*(z-.5))
    c.rotate(angle)
    function project(image,dx,dy) {
      const [ax,ay,bx,by]=fold(a,phase,dx,dy)
      const seam=crease+18, tail=sheet.width-seam, split=image.width*seam/sheet.width
      c.save();c.transform(ax,ay,0,1,0,0)
      c.drawImage(image,0,0,split,image.height,-18,-pad,seam,sheet.height)
      c.restore()
      c.transform(bx,by,0,1,crease*ax,crease*ay)
      c.drawImage(image,split,0,image.width-split,image.height,0,-pad,tail,sheet.height)
    }
    if(z) {
      c.save();c.globalAlpha*=sin(a)*.75
      project(shade,x+.13*sin(angle),y+.13*cos(angle))
      c.restore()
    }
    project(sheet,x,y)
    c.restore()
  }
  c.restore()
}

import {stream} from './score.js'

const {sin,cos,PI,abs,floor}=Math
const tau=2*PI

// A printing plate is deformed by successive local shears. The broad ridges
// turn first; later, small eddies split the fibres already caught in them.
function field(book,r) {
  const n=336, grid=new Float32Array((n+1)*(n+1)*2)
  const angle=r()*PI, u=cos(angle), v=sin(angle)
  const splay=(r()-.5)*book.spread*2
  const faults=[]
  const k=1+floor(9*book.orbit)
  const direction=r()<.5?-1:1, shear=r()*2-1
  const fold=(r()-.5)**3*59, pull=r()**2*.8
  for(let i=0;i<k+12;i++) {
    const radius=i<k ? .18+r()*.28 : .04+r()*.125
    faults.push([r()*1.25-.625,r()*1.25-.625,1/(radius*radius),
      (r()<book.bend ? -1:1)*direction*(1+r()*4.6),(.1+r()*.7)*shear])
  }
  for(let j=0,p=0;j<=n;j++) for(let i=0;i<=n;i++) {
    const x=(i/n-.5)*2.6,y=(j/n-.5)*2.6
    let a=x*u-y*v, b=x*v+y*u+splay*x*y
    if(abs(fold)>.05) {
      const arm=y+1/fold
      const s=arm*sin(x*fold), t=arm*cos(x*fold)-1/fold
      a=s*u-t*v;b=s*v+t*u
    }
    for(let f=0;f<faults.length;f++) {
      const fault=faults[f],dx=a-fault[0],dy=b-fault[1],t=(dx*dx+dy*dy)*fault[2]
      if(t>5) continue
      const g=(1-t*.2)**2/(1+2*t), ca=cos(fault[3]*g),sa=sin(fault[3]*g)
      a=fault[0]+(dx*ca-dy*sa)*(1+fault[4]*g)
      b=fault[1]+(dx*sa+dy*ca)*(1-fault[4]*g)
    }
    grid[p++]=a;grid[p++]=b
  }
  return {grid,n,pull}
}

function surface(w,h) {
  const canvas=document.createElement('canvas')
  canvas.width=Math.ceil(w);canvas.height=Math.ceil(h)
  return canvas.getContext('2d')
}

function plate(book,r,{grid,n,pull},w,h,ratio,z) {
  const c=surface(w*ratio*1.3,h*ratio*1.3)
  const wash=surface(w*.16,h*.16)
  c.translate(c.canvas.width/2,c.canvas.height/2)
  c.scale(ratio,ratio)
  wash.translate(wash.canvas.width/2,wash.canvas.height/2)
  wash.scale(.16/1.3,.16/1.3)
  const {haze,dye,foil,ink,paper,stock,pen,spread}=book
  const colors=[ink,haze,dye,foil,ink,paper]
  const a=tau*r(), dx=.56*w*cos(a), dy=.56*h*sin(a)
  const sheen=c.createLinearGradient(-dx,-dy,dx,dy)
  const bands=7+floor(8*stock)
  for(let i=0;i<=bands;i++) sheen.addColorStop(i/bands,colors[floor(r()*5)])
  const stride=2*(n+1), unit=n/2.6
  const pitch=(z-1)*(.05+r()*.44)*spread
  const veins=1+floor(5*spread+3*r()*(1-pull))
  const middle=(r()-.5)*.44
  const steps=292
  const fleck=stream(r()*2**32)
  const grain=new Path2D(),foam=new Path2D(),ribs=[]
  c.lineJoin='round'
  for(let j=0;j<veins;j++) {
    const y0=middle+((j+.5)/veins-.5)*(.5+spread)+(.5-r())*.12
    const width=.029+.085*pull+r()**2*.146*(1-pull)
    const crown=r()*tau,split=r()*tau,phase=tau*r(), freq=2+8*r()
    const free=.02+book.bend*r()*.18
    const count=floor((100+150*pen)*(1+.3*z)/veins)+9
    const tint=colors[floor(r()*4)]
    const core=(r()-.5)*.49
    const forks=Array.from({length:3+floor(9*book.bend)},()=>({
      knot:core+(fleck()-.5)*.52, lift:(fleck()-.5)*(.4+.27*book.bend),
      direction:fleck()<.5?-1:1, span:.13+fleck()*.31, curl:fleck()*4-2
    }))
    for(let i=0;i<count;i++) {
      const fork=forks[i%forks.length], branch=i<count*.53
      const p=r()*2-1,b=p*p*p
      const x0=core+(r()-.5)*.58, length=.12+(.65-pull*.37)*r()**1.5
      const lift=(r()-.5)*.011, dust=r()<.21
      const thick=r()<.06
      c.lineWidth=thick ? 1+r()*1.6 : .43+r()*.5
      c.globalAlpha=thick ? .1+r()*.15 : .15+.74*r()**2
      c.strokeStyle=r()<.58?sheen:colors[floor(r()*5)]
      const path=new Path2D(), rib=[]
      let broken=true
      const rip=r()*.24, missing=r()*.05
      for(let m=0;m<steps;m++) {
        const d=m/steps
        const x=branch?fork.knot+(d-.15)*fork.span*fork.direction:x0+(d-.5)*2*length
        if(abs(x)>1.24) continue
        const t=x*freq
        const fan=branch?Math.max(0,d-.15):0
        const y=y0+pitch*x+free*sin(crown+t*.63)+lift*sin(phase+t*2)
          +width*(b*(1.35+sin(phase+t))+.63*sin(split+t+p*3)+.19*cos(t*2+p*8))*(branch ? .38 : 1)
          +fork.lift*fan*fan*(1.3+.36*p+sin(fork.curl*fan*3)*.76)
          +b*pull*.175*cos(phase+t*.92)
        if(abs(y)>1.24 || (dust && r()<.44) || abs(sin(x*7+p*.22+rip))<missing) {broken=true;continue}
        const gx=x*unit+n/2,gy=y*unit+n/2
        const ix=floor(gx),iy=floor(gy),u=gx-ix,v=gy-iy
        const l=ix*2+iy*stride,q=l+stride
        const X=w*((grid[l]*(1-u)+grid[l+2]*u)*(1-v)+(grid[q]*(1-u)+grid[q+2]*u)*v)
        const Y=h*((grid[l+1]*(1-u)+grid[l+3]*u)*(1-v)+(grid[q+1]*(1-u)+grid[q+3]*u)*v)
        if(abs(X)>w*.66 || abs(Y)>h*.66) {broken=true;continue}
        if(i%9===0 && !dust && abs(X)<w*.52 && abs(Y)<h*.52) rib.push(m,X,Y)
        if(fleck()<.24) {
          const scatter=(.0007+fleck()**4*.068)*Math.min(w,h)
          const size=.47+fleck()**6*1.35
          const dot=fleck()<.52?grain:foam
          dot.rect(X+(fleck()-.5)*scatter,Y+(fleck()-.5)*scatter,size,size)
        }
        if(broken) path.moveTo(X,Y)
        else path.lineTo(X,Y)
        broken=false
      }
      if(rib.length>30) ribs.push(rib)
      c.stroke(path)
      if(i%3===0 && !dust) {
        wash.globalAlpha=.05
        wash.strokeStyle=i%2?tint:sheen
        wash.lineWidth=10+r()*Math.min(w,h)*.049
        wash.stroke(path)
      }
    }
  }
  c.globalAlpha=.48;c.fillStyle=ink;c.fill(grain)
  c.globalAlpha=.67;c.fillStyle=sheen;c.fill(foam)
  c.globalCompositeOperation='destination-over'
  c.globalAlpha=.72
  c.imageSmoothingQuality='high'
  c.drawImage(wash.canvas,-.65*w,-.65*h,w*1.3,h*1.3)
  c.globalAlpha=1
  c.globalCompositeOperation='destination-in'
  for(const [x,y] of [[.65*w,0],[0,.65*h]]) {
    const fade=c.createLinearGradient(-x,-y,x,y)
    fade.addColorStop(0,'transparent');fade.addColorStop(.12,'black')
    fade.addColorStop(.88,'black');fade.addColorStop(1,'transparent')
    c.fillStyle=fade;c.fillRect(-w,-h,2*w,2*h)
  }
  return {canvas:c.canvas,ribs}
}

// Only the loose filaments leave the plate. A crest travels along the grain
// instead of across the screen, including around the tightest eddies.
function loose(c,ribs,book,time,wind,w,h) {
  const radius=Math.min(w,h)*(.007+.029*wind*wind)
  const phase=time*.83+wind*3
  const dx=w*.4*cos(phase*.37),dy=h*.4*sin(phase*.37)
  const light=c.createLinearGradient(-dx,-dy,dx,dy)
  const colors=[book.dye,book.ink,book.foil,book.paper,book.ink,book.haze,book.foil]
  colors.forEach((color,i)=>light.addColorStop(i/6,color))
  c.strokeStyle=light
  c.lineWidth=.85
  c.beginPath()
  for(let i=0;i<ribs.length;i++) {
    const line=ribs[i]
    for(let k=0;k<line.length;k+=3) {
      const m=line[k], a=m*.028-phase+i
      const s=radius*sin(a*.54+i)*sin(a)
      const x=line[k+1]+s*cos(a*.37),y=line[k+2]+s*sin(a*.67)
      if(!k || m!==line[k-3]+1 || cos(a)<-.45) c.moveTo(x,y)
      else c.lineTo(x,y)
    }
  }
  c.stroke()
}

function paper(book,r,w,h,ratio) {
  const c=surface(w*ratio,h*ratio)
  c.fillStyle=book.paper;c.fillRect(0,0,c.canvas.width,c.canvas.height)
  c.scale(ratio,ratio)
  for(const color of [book.haze,book.dye,book.foil]) {
    const x=r()*w,y=r()*h, g=c.createRadialGradient(x,y,0,x,y,Math.max(w,h)*(.33+r()*.55))
    g.addColorStop(0,color);g.addColorStop(1,'transparent')
    c.fillStyle=g;c.globalAlpha=.13;c.fillRect(0,0,w,h)
  }
  const grain=surface(193,181), data=grain.createImageData(193,181)
  for(let i=0;i<data.data.length;i+=4) {
    data.data[i]=data.data[i+1]=data.data[i+2]=r()<.5?255:0
    data.data[i+3]=r()**2*20
  }
  grain.putImageData(data,0,0)
  c.resetTransform();c.globalAlpha=.83
  c.fillStyle=c.createPattern(grain.canvas,'repeat');c.fillRect(0,0,c.canvas.width,c.canvas.height)
  return c.canvas
}

let last
export function gale(c,book,id,w,h,wind,time,mouse) {
  const seed=book.pages[id].seed,ratio=Math.min(1.4,c.canvas.width/w)
  if(!last || last.seed!==seed || last.w!==w || last.h!==h || last.ratio!==ratio) {
    const r=stream(seed^0xb47c), map=field(book,r)
    const layers=[0,1,2].map(z=>plate(book,r,map,w,h,ratio,z))
    last={seed,w,h,ratio,layers,ground:paper(book,r,w,h,ratio)}
  }
  c.save()
  c.drawImage(last.ground,0,0,w,h)
  c.translate(w*.5,h*.5)
  for(let i=0;i<3;i++) {
    const z=i-1, t=time*(.21+i*.09)+i*2
    const x=wind*z*.17+mouse[0]*z*.085+.014*sin(t)
    const y=wind*(.06-.065*z)+mouse[1]*z*.085+.016*cos(t)
    const s=1+z*.26*wind+.016*sin(t*.71)
    c.save()
    c.transform(s,(.22*wind*z+.02*cos(t))*h/w,(-.36*wind*z+.03*sin(t))*w/h,s,w*x,h*y)
    c.globalAlpha*=.72+.22*wind*z+.055*sin(t)
    const layer=last.layers[i]
    c.drawImage(layer.canvas,-.65*w,-.65*h,w*1.3,h*1.3)
    c.globalAlpha*=.78
    loose(c,layer.ribs,book,time+i*2,wind,w,h)
    c.restore()
  }
  c.restore()
}

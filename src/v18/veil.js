import { stream } from '../base.js'

const {PI, sin, cos, min, max, abs, floor} = Math
const tau = PI*2, cache = new WeakMap()

// A torn front advances through successive fields of strain. Keep the seams
// between its threads: looking along a fold turns them into luminous edges.
function grow(seed) {
  const r=stream(seed), pick=n=>floor(n*r()), sign=()=>r()<.5 ? -1 : 1
  const count=4+floor(12*r()**2), tilt=tau*r(), mode=pick(4), sweep=sign()*(.5+r()*3)
  const climate=r()*1.7-.35
  const size=303000, points=new Float32Array(size*7)
  let i=0
  const weights=Array.from({length:count},()=>.28+r()**3)
  const total=weights.reduce((a,b)=>a+b)
  for(let n=0;n<count;n++) {
    const angle=tilt+(r()-.5)*(.2+r()*PI)+n*sweep
    const ax=cos(angle), ay=sin(angle), roll=(r()-.5)*PI
    const bx=cos(roll), by=sin(roll)
    const dist=.77+2.25*(n+r())/count
    const x0=(.18+.34*r())*cos(tilt+n*2.4), y0=(.15+.21*r())*sin(tilt+n*2.4)
    const radius=(.46+weights[n]*.49)*(3/count)**.31
    const width=.065+.6*r()**2, twist=sign()*(.25+3*r()), fold=.3+1.3*r()
    const bias=r()-.5, crack=.45+r()*.54, freq=3+8*r(), heat=climate+(r()-.5)*.81, spray=.26*r()**3
    const rule=r()<.88 ? mode : pick(4), form=r()*tau
    const end=n===count-1 ? points.length : i+7*floor(size*weights[n]/total)
    while(i<end) {
      const row=r()*2-1, seam=r()**5, shade=.35+r()**3*3, tail=r()**5*.09
      const split=(r()-.5)*seam*spray, band=r()**4
      const steps=80+pick(108)
      let prev=-1
      for(let j=0;j<steps && i<end;j++) {
        const u=(j+r()*.4)*2/steps-1, v=row+(.0006+.012*band)*(r()-.5)
        const a=u*freq+form, b=v*twist+form
        const tear=cos(a+2*sin(3*v))+sin(b*3+sin(a*.55))
        if(tear>crack*2 && r()<.94) {prev=-1;continue}
        let x=u, y=v*width, z=split+.075*sin(b*2+a*.7)+.031*sin(4*b-1.6*a)
        if(rule===0) {
          // Differential rotation: one side is trapped, the other escapes.
          const q=twist/(.29+(x-bias)**2+2*y*y+z*z)
          const d=x-bias, e=y+z*.55
          x=bias+d*cos(q)-e*sin(q); y=d*sin(q)+e*cos(q)
          z+=.36*cos(q*.65+form)
        } else if(rule===1) {
          // Alternating pleats; adjacent threads buckle into opposite half-spaces.
          y+=fold*.28*cos(a*.71+b*.53)+.07*sin(2*a+b)
          x+=.21*cos(b*2+y*5); z+=fold*.23*sin(a*.71+b*.53)
        } else if(rule===2) {
          // Inversion around a moving perforation opens a hollow throat.
          const d=x-bias, e=y+.22*sin(a*.63)
          const k=.23/(.036+d*d+e*e+z*z)
          x=.58*x+d*k; y=e*k+.31*y; z=(z+.09)*k-.19
        } else {
          // Fracture: travel in steps along a common cleavage plane.
          const k=floor(4*y+sin(a*.39+b*.26)+z)
          x+=k*.24; y+=.15*k+abs(u+bias)*.49; z+=.17*k+.31*cos(b+u*2)
        }
        const dust=tail*r()+seam*.09*r()**2
        const X=x+(r()-.5)*dust, Y=y*bx-z*by+(r()-.5)*dust
        const Z=by*y+bx*z+(r()-.5)*dust
        const power=shade*(1-u*u)*(.25+.75*abs(v))*(.28+1.28*r()**2)
        const hot=min(1,max(0,heat+.34*sin(b+.37*a)+.21*tear))
        const now=i
        points[i++]=(x0+radius*(X*ax-Y*ay))*dist
        points[i++]=(y0+radius*(X*ay+Y*ax))*dist
        points[i++]=(1+radius*Z*.9)*dist
        points[i++]=power*hot
        points[i++]=power*(1-hot)
        points[i++]=sin(a+b)*.013+split*.31
        points[i++]=cos(a*.7-b)*.018+z*.041
        if(prev>=0 && abs(points[prev+2]-points[now+2])<dist*.15) {
          for(let k=1;k<4 && i<end;k++) {
            const f=(k+.5*r())*.25
            for(let d=0;d<7;d++) points[i++]=points[now+d]+(points[prev+d]-points[now+d])*f
          }
        }
        prev=now
      }
    }
  }
  // Grains escaping a seam keep its drift but leave the focal plane.
  const loss=.09+r()*.29
  for(let k=0;k<points.length;k+=7) {
    if(r()<loss) {
      const d=.47*r()**2
      points[k]+=(r()-.5)*d; points[k+1]+=(r()-.5)*d; points[k+2]+=(r()-.5)*d
      points[k+5]+=(r()-.5)*d*.36
      points[k+6]+=(r()-.5)*d*.36
    }
    if(r()<.018) {
      const spark=1+72*r()**2
      points[k+3]*=spark; points[k+4]*=spark
    }
  }
  return points
}

// Map two independent densities to emitted colour, not layer opacity.
function spectrum(book) {
  const c=layer(1,1)
  const [ink,hot,cold,haze]=[book.ink,book.dye,book.foil,book.haze].map(color=>{
    c.fillStyle=color;c.fillRect(0,0,1,1);return c.getImageData(0,0,1,1).data
  })
  const table=new Uint32Array(65536)
  for(let k=1;k<65536;k++) {
    const a=k&255,b=k>>8,s=a+b
    const gain=1-Math.exp(-s*.043), core=1-Math.exp(-s*s*.00012)
    const alpha=min(1,(s*.042)**.7)
    let color=(255*alpha)<<24
    for(let i=0;i<3;i++) {
      const tint=(a*a*hot[i]+b*b*cold[i])/(a*a+b*b)
      const light=(.21*haze[i]*(1-gain)+tint*(.79+.21*gain))*(1-core)+ink[i]*core
      color|=min(255,light)<<8*i
    }
    table[k]=color
  }
  return table
}

function project(frame,t,phase,mouse) {
  const {points:p,w,h,red,blue,mist}=frame
  red.fill(0);blue.fill(0)
  const length=max(w,h), side=min(w,h), scale=.54*length+.29*side
  const pan=.24*mouse[0]+sin(phase*.27)*.036+.22*sin(t*4.2)
  const lift=.24*mouse[1]+cos(phase*.32)*.031-.15*t
  const turn=.42*t+sin(phase*.28)*.023+(mouse[0]-mouse[1])*.075+(h>w ? PI/2 : 0)
  const ax=cos(turn), ay=sin(turn), cx=w*.5+pan*scale*.49,cy=h*.5+lift*scale*.49
  const a=sin(phase*.47+t*4), b=cos(phase*.38+t*3), z=.77*t+.04*sin(phase*.24)
  const energy=(14+15*t)*scale*scale/(960*960)
  mist.clearRect(0,0,w/4,h/4)
  mist.save();mist.scale(.25,.25);mist.globalCompositeOperation='lighter'
  const angle=turn+frame.seed%117
  mist.rotate(angle)
  const mx=cos(angle),my=sin(angle)
  for(let i=0;i<p.length;i+=7) {
    const depth=p[i+2]-z
    if(depth<.12) continue
    const d=scale/depth, u=p[i]+p[i+5]*a+p[i+6]*b,v=p[i+1]+p[i+6]*a-p[i+5]*b
    const x=cx+d*(ax*u-ay*v-pan), y=cy+d*(ay*u+ax*v-lift)
    // A sparse sample scatters along the common incidence of light.
    if(i%512===0 && x>-scale && y>-scale && x<w+scale && y<h+scale) {
      const l=min(scale*.72,d*.42), r=l*(.045+i%19*.019)
      mist.globalAlpha=.19*min(1,p[i+3]+p[i+4])
      mist.drawImage(frame.flares[+(p[i+3]>p[i+4])],x*mx+y*my-l,y*mx-x*my-r,2*l,2*r)
    }
    if(x<0 || y<0 || x>=w-1 || y>=h-1) continue
    const ix=x|0, iy=y|0, k=ix+iy*w, dx=x-ix,dy=y-iy
    const light=energy*min(2,1.52/depth), hot=p[i+3]*light, cold=p[i+4]*light
    const a0=(1-dx)*(1-dy),a1=dx*(1-dy),a2=(1-dx)*dy,a3=dx*dy
    red[k]+=hot*a0;red[k+1]+=hot*a1;red[k+w]+=hot*a2;red[k+w+1]+=hot*a3
    blue[k]+=cold*a0;blue[k+1]+=cold*a1;blue[k+w]+=cold*a2;blue[k+w+1]+=cold*a3
  }
  mist.restore()
  const {pixels,table}=frame
  for(let k=0;k<pixels.length;k++) pixels[k]=table[min(255,red[k]) | min(255,blue[k])<<8]
  frame.ctx.putImageData(frame.image,0,0)
}

function layer(w,h) {
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  return canvas.getContext('2d')
}

export function veil(c,book,id,w,h,t,phase,mouse) {
  const seed=book.pages[id].seed, palette=[book.ink,book.dye,book.foil,book.haze].join()
  let frame=cache.get(c)
  const ratio=min(1.35,Math.sqrt(1050000/(w*h)))
  const W=max(1,Math.round(w*ratio/64))*64,H=max(1,Math.round(h*ratio/64))*64
  if(!frame || frame.seed!==seed || frame.w!==W || frame.h!==H || frame.palette!==palette) {
    const ctx=layer(W,H),image=ctx.createImageData(W,H)
    const points=frame?.seed===seed ? frame.points : grow(seed)
    frame={palette,seed,w:W,h:H,points,table:spectrum(book),ctx,image,
      pixels:new Uint32Array(image.data.buffer),red:new Float32Array(W*H),blue:new Float32Array(W*H),
      mist:layer(W/4,H/4),flares:[book.foil,book.dye].map(color=>{
        const f=layer(128,128), grad=f.createRadialGradient(64,64,0,64,64,64)
        grad.addColorStop(0,color);grad.addColorStop(.72,'transparent')
        f.fillStyle=grad;f.fillRect(0,0,128,128)
        return f.canvas
      }),glow:[2,4,8,16,32,64].map(n=>layer(W/n,H/n))}
    cache.set(c,frame)
  }
  project(frame,t,phase,mouse)
  c.save()
  c.globalCompositeOperation='lighter'
  let source=frame.ctx.canvas
  c.drawImage(source,0,0,w,h)
  c.drawImage(frame.mist.canvas,0,0,w,h)
  // Exact half-size reductions keep isolated glints stable in motion.
  c.globalAlpha*=.48
  for(const light of frame.glow) {
    light.globalCompositeOperation='copy'
    light.drawImage(source,0,0,light.canvas.width,light.canvas.height)
    source=light.canvas
    c.drawImage(source,0,0,w,h)
  }
  c.restore()
}

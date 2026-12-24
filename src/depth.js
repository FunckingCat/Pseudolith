import { stream } from './score.js'

const {PI,min,max,abs,cos,sin,floor,ceil,sqrt}=Math
const cache=new WeakMap(), frames=new WeakMap()

// Follow the crossings of the level, not the pixels. A shared edge has the
// same address from either side. Each closed circuit can also cut a hole.
function contour(field,N,z) {
  const path=new Path2D(),next=new Int32Array(N*N*2)
  const n=N*(N-1)
  for(let i=0;i<n;i++) {
    const a=field[i]>z,b=field[i+1]>z,d=field[i+N]>z,e=field[i+N+1]>z
    if(a===b && a===d && a===e) continue
    const u=i*2,r=u+3,v=u+2*N,l=u+1
    if(a && !b) next[u]=!d ? l : !e ? v : r
    if(b && !e) next[r]=!a ? u : !d ? l : v
    if(e && !d) next[v]=!b ? r : !a ? u : l
    if(d && !a) next[l]=!e ? v : !b ? r : u
  }
  for(let start=1;start<next.length;start++) {
    if(!next[start]) continue
    const xx=[],yy=[]
    let j=start
    do {
      const i=j>>1,vertical=j&1
      const t=(z-field[i])/(field[i+(vertical ? N : 1)]-field[i])
      const x=i%N+(vertical ? 0 : t),y=floor(i/N)+(vertical ? t : 0)
      xx.push(x);yy.push(y)
      const k=next[j];next[j]=0;j=k
    } while(j!==start)
    const m=xx.length
    if(m<8) continue
    let a,b,u,v
    for(let i=0;i<m;i++) {
      const p=(i+m-1)%m,q=(i+1)%m
      const x=(xx[p]+xx[i]*2+xx[q])*.25,y=(yy[p]+yy[i]*2+yy[q])*.25
      if(!i) {path.moveTo(x,y);a=x;b=y}
      else if(abs((x-a)*(v-b)-(y-b)*(u-a))>.22 || i===m-1) {
        path.lineTo(u,v);a=u;b=v
      }
      u=x;v=y
    }
    path.closePath()
  }
  return path
}

// The nib raises a fault instead of depositing colour. Its two cheeks can
// fuse, split around a hollow spine or break into separate pressure islands.
function relief(book,id,lines) {
  const {seed,tilt}=book.pages[id],r=stream(seed^0x97e2)
  const N=156,field=new Float32Array(N*N)
  const theta=tilt*.6,dx=cos(book.angle),dy=sin(book.angle)
  const slit=max(0,(book.pen-.36)*1.64),rate=1+floor(13*book.orbit**2)
  const bite=r()**1.5,angular=r(),nib=.36+book.bend*.83
  const span=8+book.spread*22,warp=r()**2*.28
  for(const line of lines) {
    const phi=r()*PI*2, power=.64+.36*r()
    let x0,y0
    for(let i=0;i<line.length;i++) {
      const [x,y]=line[i],u=x-.5,v=y-.5
      const a=theta+warp*5*(u*u+v*v)
      const X=N*(.5+.64*(u*cos(a)-v*sin(a))),Y=N*(.5+.64*(v*cos(a)+u*sin(a)))
      const steps=i ? max(1,ceil(Math.hypot(X-x0,Y-y0))) : 1
      for(let j=1;j<=steps;j++) {
        const f=(i-1+j/steps)/max(1,line.length-1)
        const x=i ? x0+(X-x0)*j/steps : X,y=i ? y0+(Y-y0)*j/steps : Y
        const pulse=sin(f*PI*2*rate+phi)
        const radius=span*(.54+.43*sin(PI*f)+.17*pulse)
        const height=power*(.81+.19*cos(2*PI*f+phi))*(1-bite*(.5+.5*pulse))
        const R=ceil(radius*max(1,nib)*1.35)
        for(let l=max(1,floor(y-R));l<min(N-1,y+R);l++) {
          for(let k=max(1,floor(x-R));k<min(N-1,x+R);k++) {
            const p=abs((k-x)*dx+(l-y)*dy)/radius,q=abs((k-x)*dy-(l-y)*dx)/(radius*nib)
            const d=angular<.35 ? p+q : angular<.67 ? sqrt(p*p+q*q) : max(p,q)
            const h=height*(1-d*.99)
            if(h>field[l*N+k]) field[l*N+k]=h
          }
        }
      }
      x0=X;y0=Y
    }
  }
  // Cut back through the highest pressure, exposing the paper on the axis.
  let highest=0
  for(const z of field) highest=max(highest,z)
  const step=book.orbit**2.5,frequency=4+floor(12*book.bend)
  for(let i=0;i<field.length;i++) if(field[i]>0) {
    const h=field[i]/highest,x=i%N,y=floor(i/N)
    const fault=sin((x*dy-y*dx)/N*2*PI*frequency+sin(y*.06))
    field[i]=min(h,1.08-slit*1.82+(1-h)*2.68)-step*max(0,fault)*.95
  }
  // Keep the outer ring at zero so every contour closes inside the grid.
  for(let n=0;n<3;n++) {
    const source=field.slice()
    for(let y=1;y<N-1;y++) for(let x=1;x<N-1;x++) {
      const i=y*N+x
      field[i]=(source[i]*4+source[i-1]+source[i+1]+source[i-N]+source[i+N])/8
    }
  }
  let peak=0,x0=N,y0=N,x1=0,y1=0
  for(let i=0;i<field.length;i++) peak=max(peak,field[i])
  for(let i=0;i<field.length;i++) if(field[i]>peak*.16) {
    const x=i%N,y=floor(i/N)
    x0=min(x0,x);y0=min(y0,y);x1=max(x1,x);y1=max(y1,y)
  }
  // Budget the number of cuts by the total length of the level lines.
  let length=0
  for(let i=0;i<field.length;i++) {
    field[i]=(field[i]/peak-.18)/.82
    if(i>=N) length+=abs(field[i]-field[i-1])+abs(field[i]-field[i-N])
  }
  const depth=.12+r()*.49,count=max(7,min(9+floor(7*r()),floor(9200/length)))
  return {x0,y0,x1,y1,N,field,depth,count}
}

function material(book) {
  const c=new OffscreenCanvas(512,1).getContext('2d',{willReadFrequently:true})
  const g=c.createLinearGradient(0,0,512,0)
  const {ink,dye,haze,foil,paper}=book
  for(const [offset,color] of [[0,ink],[.2,foil],[.36,dye],[.48,ink],[.57,dye],[.65,haze],[.68,paper],[.71,dye],[.84,foil],[1,ink]]) g.addColorStop(offset,color)
  c.fillStyle=g;c.fillRect(0,0,512,1)
  return new Uint32Array(c.getImageData(0,0,512,1).data.buffer)
}

function carve(book,id,script) {
  const lines=script.strokes(id)
  const {field,N,x0,y0,x1,y1,depth,count}=relief(book,id,lines)
  const canvas=new OffscreenCanvas(N,N),ctx=canvas.getContext('2d',{willReadFrequently:true})
  const image=ctx.createImageData(N,N),pixels=new Uint32Array(image.data.buffer)
  const nx=new Float32Array(N*N),ny=new Float32Array(N*N)
  for(let i=N;i<field.length-N;i++) {
    const dx=field[i+1]-field[i-1],dy=field[i+N]-field[i-N]
    const d=1/sqrt(.008+dx*dx+dy*dy)
    nx[i]=dx*d;ny[i]=dy*d
  }
  const layers=[],n=1+floor(book.bend*6)
  for(let i=0;i<count;i++) {
    const z=i/count
    const offset=book.orbit<.47 ? z : (floor(z*n)+.18*(z*n%1))/(n-.82)
    layers.push({z,offset,path:contour(field,N,z)})
  }
  return {canvas,ctx,image,pixels,field,nx,ny,layers,x0,y0,x1,y1,depth,colors:material(book)}
}

export function depth(out,book,id,w,h,t,phase,script) {
  const page=book.pages[id]
  if(!cache.has(page)) cache.set(page,carve(book,id,script))
  const scene=cache.get(page)
  const {canvas,ctx,image,pixels,field,nx,ny,layers,x0,y0,x1,y1,depth,colors}=scene
  const ratio=min(1.35,1040/max(w,h),sqrt(285000/(w*h)))
  const W=ceil(w*ratio),H=ceil(h*ratio)
  let frame=frames.get(out)
  if(!frame || frame.width!==W || frame.height!==H) {
    frame=new OffscreenCanvas(W,H)
    frames.set(out,frame)
  }
  const c=frame.getContext('2d',{willReadFrequently:true})
  c.setTransform(W/w,0,0,H/h,0,0)
  c.clearRect(0,0,w,h)
  // The moving reflection is sampled on the original pressure field.
  // Its creases stay registered across the independently shifting cuts.
  const lamp=phase*.43+book.angle+t,dx=cos(lamp)*.44,dy=sin(lamp)*.44
  for(let i=0;i<field.length;i++) {
    const v=.31+field[i]*.28+dx*nx[i]+dy*ny[i]
    pixels[i]=colors[min(511,max(0,floor(v*511)))]
  }
  ctx.putImageData(image,0,0)
  const angle=page.tilt*.6+book.lean*4+(w<h ? PI*.5 : 0)
  const a=angle+.41*sin(.38*phase)+(t-.5)*.81
  const X=depth*(.46+.44*abs(sin(angle))),Y=depth*(.49+.49*abs(cos(angle)))
  const sx=w*.91/(x1-x0)*(1-X),sy=h*.88/(y1-y0)*(1-Y)
  c.lineJoin='round'
  c.fillStyle=c.createPattern(canvas,'repeat')
  for(const {z,offset,path} of layers) {
    const b=a+book.pen**3*(z-.5)*2.3
    c.save()
    c.translate(w*(.5+X*sin(b)*(offset-.5)),h*(.5-Y*cos(b)*(offset-.5)))
    c.scale(sx,sy);c.translate(-(x0+x1)/2,-(y0+y1)/2)
    c.fill(path)
    c.strokeStyle=z>.65 ? book.ink : book.paper
    c.lineWidth=.82/sqrt(sx*sy);c.stroke(path)
    c.restore()
  }
  out.drawImage(frame,0,0,w,h)
}

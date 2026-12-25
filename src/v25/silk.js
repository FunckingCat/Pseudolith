import {stream} from '../base.js'

const {PI, sin, cos, abs, hypot, sqrt, max, min, floor} = Math
const tau = PI*2

// Follow the seams between two interfering currents. Intersections on
// shared edges belong to both cells; walking them gives ordered colonies.
function seams(r, book) {
  const n=48, field=[], points=new Map(), edges=new Map()
  const frequency=3.1+r()**2*9, cross=1.5+r()*8, bias=r()*1.25-.65
  const twist=book.bend*3.4, tilt=r()*PI, shear=r()*2-1
  const a=r()*tau,b=r()*tau,d=r()*tau, c=cos(tilt),s=sin(tilt)
  const pressure=.16+r()*1.32, lock=r()<.46, border=2+floor(3*r())*2
  const fold=book.stock+shear*.48, open=pressure<.75
  for(let j=0;j<=n;j++) for(let i=0;i<=n;i++) {
    const x=i*2/n-1,y=j*2/n-1,v=x*s+y*c
    const u=fold>.92 ? abs(x*c-y*s)-.38 : x*c-y*s
    const f=frequency*u+a+twist*sin(3*v+b)+shear*sin(4*u+d)
    const g=cross*v+b+2*shear*cos(3*u+a)
    const rim=open ? 0 : max(0,x**border+y**border-.48)
    field.push(cos(f)+(lock ? sin(f*.5+d)*cos(g) : cos(g))*pressure+bias+rim*7)
  }
  for(let j=0;j<n;j++) for(let i=0;i<n;i++) {
    const k=j*(n+1)+i, cell=[k,k+1,k+n+2,k+n+1], cuts=[]
    for(let t=0;t<4;t++) {
      const p=cell[t],q=cell[(t+1)%4]
      if((field[p]<0)===(field[q]<0)) continue
      const id=min(p,q)*2+(abs(p-q)===1)
      if(!points.has(id)) {
        const f=field[p]/(field[p]-field[q])
        const x=p%(n+1),y=floor(p/(n+1))
        points.set(id,[x+f*(q%(n+1)-x),y+f*(floor(q/(n+1))-y)])
        edges.set(id,[])
      }
      cuts.push(id)
    }
    for(let t=0;t<cuts.length;t+=2) {
      edges.get(cuts[t]).push(cuts[t+1]); edges.get(cuts[t+1]).push(cuts[t])
    }
  }
  const paths=[]
  // Walk the open fronts from their ends before collecting closed pockets.
  const ends=Array.from(points.keys()).filter(id=>edges.get(id).length===1)
  for(const start of [...ends,...points.keys()]) {
    if(!points.has(start)) continue
    let id=start,length=0
    const path=[]
    do {
      const [x,y]=points.get(id),prev=path.at(-1)
      if(prev) length+=hypot(x-prev.x,y-prev.y)
      path.push({x,y,length})
      points.delete(id)
      id=edges.get(id).find(q=>points.has(q))
    } while(id!==undefined)
    if(length>5) paths.push(path)
  }
  return paths
}

// A tuft is several translucent split hairs grown from a single bright root.
function tufts(book) {
  const sheet=new OffscreenCanvas(96*6,48*2),r=stream(715)
  const c=sheet.getContext('2d')
  for(const [row,color] of [book.dye,book.foil].entries()) for(let j=0;j<6;j++) {
    c.setTransform(1,0,0,1,16+j*96,24+row*48)
    const glow=c.createRadialGradient(0,0,0,0,0,15)
    glow.addColorStop(0,color);glow.addColorStop(1,'transparent')
    c.fillStyle=glow;c.globalAlpha=.44;c.fillRect(-15,-15,30,30)
    const bend=(j-2.5)*5
    c.save();c.scale(3,.8);c.globalAlpha=.21;c.fillRect(-5,-15,20,30);c.restore()
    const gloss=c.createLinearGradient(0,0,74,0)
    gloss.addColorStop(0,book.ink);gloss.addColorStop(.24,color);gloss.addColorStop(.65,color);gloss.addColorStop(1,'transparent')
    for(let i=0;i<26;i++) {
      const y=(r()-.5)*12, x=20+r()*58
      c.beginPath();c.moveTo(0,y*.18)
      c.bezierCurveTo(x*.31,y*1.85,x*.76,bend*1.6-y,x,bend+y)
      c.lineWidth=.38+r()*1.1;c.strokeStyle=i===0?book.ink:gloss
      c.globalAlpha=i===0?.79:.05+r()*.21;c.stroke()
    }
    c.beginPath();c.ellipse(1,0,3.8,1.9,0,0,tau)
    c.fillStyle=book.ink;c.globalAlpha=.98;c.fill()
  }
  return sheet.transferToImageBitmap()
}

function grow(book,seed) {
  const r=stream(seed),pods=[]
  let paths
  do paths=seams(r,book)
  while(!paths.length)
  const all=paths.flat(),xs=all.map(p=>p.x),ys=all.map(p=>p.y)
  const left=min(...xs),top=min(...ys),width=max(...xs)-left,height=max(...ys)-top
  const length=paths.reduce((sum,p)=>sum+p.at(-1).length,0)
  const step=length/(28+r()*55),size=min(.133, .075*sqrt(165/length))
  const current=r()*tau,drift=r()*1.5,flock=1+r()*4,rate=.6+book.orbit
  const pinch=.3+r()**2*4, rupture=r()**2, stagger=r(), molt=r()
  const widthBias=.83+.44*book.spread
  for(const path of paths) {
    const len=path.at(-1).length,count=max(2,Math.round(len/step))
    const flow=1-rupture*(.34+.42*r())
    const phase=r()*tau, zig=r()*2-1, dir=r()<.5?1:-1
    let k=1,prev
    for(let i=0;i<count;i++) {
      const u=(i+.5)/count,t=u*len*flow
      while(path[k].length<t) k++
      const a=path[k-1],b=path[k],f=(t-a.length)/(b.length-a.length)
      const x=(a.x+(b.x-a.x)*f-left)/width-.5,y=(a.y+(b.y-a.y)*f-top)/height-.5
      const angle=Math.atan2((b.y-a.y)/height,(b.x-a.x)/width)+(dir<0?PI:0)
      const wave=phase+tau*u*flock, mass=.06+.94*(.5+.5*cos(wave))**pinch
      const depth=sin(phase+u*tau),side=(i%2?1:-1)*stagger+cos(wave*.37)*(1-stagger)
      const split=.21+.7*(molt+(1-2*molt)*mass)
      const pod={x,y,angle,wave,depth,mass,side,split,prev,rate:rate*(.8+zig*.28),members:[]}
      pods.push(pod);prev=pod
      const n=(.12+mass)*2950*step/length
      for(let j=0;j<n;j++) {
        const along=r()+r()-1, theta=r()*tau, radius=sqrt(r())
        const across=sin(theta)*radius, z=cos(theta)*radius
        const hue=sin(theta+wave*.4+along*1.2)+zig*.6
        pod.members.push({
          along:along*len*flow/count*.95/sqrt(width*height), across, z,
          turn:current+across*drift+along*.45+(r()-.5)*.51,
          weight:.25+r()**2*.95, pulse:r()*tau,
          dye:hue>book.tone*1.1-.43 ? 0 : 1, shape:floor(r()*6)
        })
      }
    }
  }
  // The flow can collapse along one axis while a pressure pocket pushes
  // the shoal apart. The group retains its outline as the lens moves.
  const axis=r()*PI,c=cos(axis),s=sin(axis), pinchAxis=.15+.85*r()
  const pocket=r()*1.45-.5, slip=r()*1.2-.6
  for(const p of pods) {
    const u=p.x*c-p.y*s,v=p.x*s+p.y*c
    const drop=v*pinchAxis+slip*u+Math.sin(5*u)*pocket*.43
    p.x=u*c+drop*s;p.y=drop*c-u*s
    p.angle+=Math.atan(slip+2.15*pocket*Math.cos(5*u))
  }
  const px=pods.map(p=>p.x),py=pods.map(p=>p.y)
  const dx=(min(...px)+max(...px))*.5,dy=(min(...py)+max(...py))*.5
  const span=max(max(...px)-min(...px),max(...py)-min(...py))
  for(const p of pods) { p.x=(p.x-dx)/span; p.y=(p.y-dy)/span }
  return {size:size*widthBias,pods}
}

// Perspective falls away near the margins, including the last long hairs.
function project(x,w) {
  const d=max(0,abs(x/w)-.29)
  return w*.5+x*(.29+d/(1+d*6))/(.29+d)
}

const colonies=new WeakMap()
export function silk(c,book,id,w,h,time,mouse,focus) {
  if(!colonies.has(book)) colonies.set(book,{sheet:tufts(book),pages:new Map()})
  const {sheet,pages}=colonies.get(book),seed=book.pages[id].seed
  if(!pages.has(seed)) pages.set(seed,grow(book,seed))
  const {pods,size}=pages.get(seed)
  const short=min(w,h),sx=w*.72,sy=h*.71
  const base=c.getTransform(), baseAlpha=c.globalAlpha, mx=mouse[0]*short,my=mouse[1]*short
  c.save()
  for(const p of pods) {
    const t=time*p.rate,beat=sin(t-p.wave),kick=(.5+.5*cos(2*t-p.wave))**6
    const tide=sin(.85*t-p.wave*.48+2*p.depth)
    const side=focus*p.side*.22*p.split+beat*.024+tide*(.02+.04*focus)
    const run=(kick-.25)*(.018+.035*book.orbit)+.025*sin(t+p.depth*3)
    p.a=p.angle+beat*.18+kick*.15+focus*p.side*.6
    p.x0=p.x*sx+short*(cos(p.angle)*run-sin(p.angle)*side)+mx*(.046+p.depth*.065)
    p.y0=p.y*sy+short*(sin(p.angle)*run+cos(p.angle)*side)+my*(.046+p.depth*.065)
    p.width=size*(.14+p.mass*1.37)*short*(1-focus*.67*p.split)*(.92+.22*beat+kick*.31)
    p.flash=kick
  }
  // Fine tethers unwind as the two halves of each shoal pull apart.
  for(let j=-2;j<=2;j++) {
    c.strokeStyle=j===0?book.ink:j<0?book.foil:book.dye
    c.globalAlpha=(.13+focus*.13)*baseAlpha;c.lineWidth=short*.0011;c.beginPath()
    for(const p of pods) if(p.prev) {
      const q=p.prev
      const arm=j*.23,reach=(j*.24+p.flash*.21)*short*.11
      c.moveTo(project(q.x0-sin(q.a)*arm*q.width,w),project(q.y0+cos(q.a)*arm*q.width,h))
      c.quadraticCurveTo(project(p.x*sx+cos(p.a)*reach,w),project(p.y*sy+sin(p.a)*reach,h),
        project(p.x0-sin(p.a)*arm*p.width,w),project(p.y0+cos(p.a)*arm*p.width,h))
    }
    c.stroke()
  }
  c.globalCompositeOperation='lighter'
  for(const p of pods) {
    const ca=cos(p.a),sa=sin(p.a),t=time*p.rate,wide=.74+book.pen*.75
    for(const m of p.members) {
      const shimmer=sin(t*2.7-p.wave+m.across*3+m.pulse*.28)
      const sweep=sin(t*1.2+m.pulse+p.wave),pulse=cos(t*3+m.pulse)
      const x=m.along*(1-focus*p.split)*short+sweep*short*.009
      const y=(m.across+shimmer*.12)*p.width
      const px=project(p.x0+x*ca-y*sa+mx*m.z*.023,w)
      const py=project(p.y0+x*sa+y*ca+my*m.z*.023,h)
      const a=p.a+m.turn+shimmer*.35+p.flash*.52+focus*pulse*.4
      const scale=min(short*.00109*m.weight*(1+.25*m.z+.25*p.flash),min(px,w-px,py,h-py)/98)
      const u=scale*cos(a),v=scale*sin(a)
      c.globalAlpha=(.53+.15*p.depth+.12*m.z+.08*pulse+.12*shimmer)*baseAlpha
      c.setTransform(base.a*u+base.c*v,base.b*u+base.d*v,(base.c*u-base.a*v)*wide,(base.d*u-base.b*v)*wide,
        base.e+base.a*px+base.c*py,base.f+base.b*px+base.d*py)
      c.drawImage(sheet,m.shape*96,m.dye*48,96,48,-16,-24,96,48)
    }
  }
  c.restore()
}

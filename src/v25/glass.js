import {stream} from '../base.js'

const {sin,cos,PI,pow,abs}=Math
const tau=2*PI

// A crack can continue at a tip, split from the lip of an older cut,
// or delaminate parallel to it. Its two walls grow at different rates.
function fracture(book,id,time,mouse,focus) {
  const r=stream(book.pages[id].seed), sign=()=>r()<.5?-1:1
  const {pen,bend,orbit,spread,stock,tone}=book
  const order=r(), fork=r(), curl=r(), n=3+Math.floor(9*order**1.72)
  const angle=tau*r(), hand=sign(), pleat=1+Math.floor(5*r()**2)
  const t=time*(.52+.42*tone), yaw=mouse[0]*.54+.18*sin(t), pitch=mouse[1]*.49+.12*cos(t*1.3)
  const cuts=[]
  for(let i=0;i<n;i++) {
    const parent=cuts[Math.floor(i*r()**(1.7-fork))]
    const u=i?r()**(.45+fork):0, side=sign()
    const base=i?parent.rows[Math.round(parent.steps*u)]:null
    const branch=i && r()<fork
    const a=i?parent.a+(branch?side*(.48+r()*1.92):hand*(r()-.32)*(.35+orbit)):angle
    const len=i?(.18+.82*r())*(branch?1:1.26):1.55
    const width=len*(.14+.42*stock+.54*r()**2)/(1+.46*order)
    const dx=cos(a),dy=sin(a), bow=(r()-.5)*(.6+bend), bias=(r()-.5)*1.5
    const roll=r()*tau, twist=sign()*(.28+curl*4.8)*r(), phase=r()*tau
    const amp=.07+.33*r(), waves=1+Math.floor(r()*(pleat+2*orbit))
    const split=.1+r()*.26, end=.73+r()*.25, vent=.1+.74*r(), offset=r()*.4+.24
    const front=.23+r()*1.5, back=.3+r()*1.6
    const pockets=1+Math.floor((4*spread+3)*abs(sin(phase*3))**4)
    const steps=Math.ceil(17+len*29+waves*5+pockets*4), rows=[]
    const [x0,y0]=i?ray(base,side,branch?1:0):[0,0]
    const lift=(r()-.5)*len, open=side*focus*(.17+.28*spread)
    for(let j=0;j<=steps;j++) {
      const s=j/steps, arch=sin(PI*s), beat=t*1.9+phase-s*5
      const swell=pow(arch,front*(1-s)+back*s)*(1+amp*cos(s*waves*tau+phase+.62*sin(beat)))
      const theta=roll+s*twist+.34*sin(beat*.63)+open+(.08+.45*pen)*sin(s*waves*tau+beat*.4)
      const span=width*swell*(1+.14*focus)
      const depth=span*sin(theta), across=span*cos(theta)
      const reach=len*(s+.11*arch*sin(phase+s*5)), rise=len*(arch*(bow+.065*cos(beat))+open*s)
      const z=lift*s+depth*bias
      const x=x0+dx*reach-dy*rise+z*yaw, y=y0+dy*reach+dx*rise+z*pitch
      const shear=span*(.57*sin(phase+s*4)+.44*sin(theta))
      const wx=dx*shear-dy*across+yaw*depth, wy=dy*shear+dx*across+pitch*depth
      const fx=dx*depth*.65+dy*depth*.53-yaw*across, fy=dy*depth*.65-dx*depth*.53-pitch*across
      const aperture=s<=split||s>=end?0:pow(abs(sin(pockets*PI*(s-split)/(end-split))),.57)*(vent+focus*(.94-vent))
      rows.push({x,y,wx,wy,fx,fy,mid:offset+.086*sin(beat),aperture,phase:s*waves*tau+phase})
    }
    cuts.push({rows,steps,a,phase,tint:r(),grain:r(),striae:Math.floor(6+r()*21)})
  }
  return cuts
}

// v measures distance from the fracture to the free edge. A curved cross
// section turns over on itself, concentrating transmitted light in folds.
function ray(p,side,v) {
  const f=v<0?p.aperture*(1+v):p.aperture+(1-p.aperture)*v
  const q=(p.mid+(side>0?1-p.mid:-p.mid)*f)*2-1
  return section(p,q)
}

function section(p,q) {
  const b=(1-q*q)*(.64+.27*sin(p.phase+q*3))
  return [p.x+q*p.wx+b*p.fx,p.y+q*p.wy+b*p.fy]
}

export function glass(c,book,id,w,h,time,mouse,focus) {
  const cuts=fracture(book,id,time,mouse,focus), r=stream(book.pages[id].seed^0xe533b)
  const {ink,dye,foil}=book
  let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity
  // Sample the whole cross section, even where an open slit hides it.
  // |b''| < 8, so the error between samples at 1/8 spacing is < 1/64.
  for(const cut of cuts) for(const row of cut.rows) {
    const ex=abs(row.fx)/64, ey=abs(row.fy)/64
    for(let i=-8;i<=8;i++) {
      const [x,y]=section(row,i/8)
      left=Math.min(left,x-ex);right=Math.max(right,x+ex)
      top=Math.min(top,y-ey);bottom=Math.max(bottom,y+ey)
    }
  }
  const scale=.86*Math.min(w/(right-left),h/(bottom-top)), unit=Math.min(w,h)/690/scale
  const opacity=c.globalAlpha
  c.save()
  c.translate(w*(.5+.047*mouse[0]),h*(.5+.047*mouse[1]))
  c.scale(scale,scale)
  c.translate(-(left+right)/2,-(top+bottom)/2)
  c.globalCompositeOperation='lighter'
  c.lineJoin='round'
  function stroke(col,alpha,width) {
    c.strokeStyle=col;c.globalAlpha=opacity*alpha;c.lineWidth=unit*width;c.stroke()
  }
  function fill(col,alpha) {
    c.fillStyle=col;c.globalAlpha=opacity*alpha;c.fill()
  }
  for(const {rows,steps,phase,tint,grain,striae} of cuts) {
    const color=tint<.76?dye:foil, cold=tint<.76?foil:dye
    for(const side of [-1,1]) {
      const line=(v,start=0,end=steps)=>{
        c.beginPath()
        for(let i=start;i<=end;i++) c.lineTo(...ray(rows[i],side,v))
      }
      const {x:x0,y:y0}=rows[0], {x:x1,y:y1}=rows[steps]
      const shine=c.createLinearGradient(x0,y0,x1,y1)
      const peak=.46+.25*sin(time*.78+phase+side)
      for(const [pos,col] of [[0,color],[peak-.2,'transparent'],[peak-.07,color],[peak-.04,ink],[peak,cold],[peak+.09,'transparent'],[1,color]]) shine.addColorStop(pos,col)
      line(1)
      for(let j=steps;j>=0;j--) c.lineTo(...ray(rows[j],side,0))
      fill(shine,.3);stroke(color,.94,.98);stroke(ink,.59,.79)
      for(const v of [0,1]) {
        line(v)
        for(let j=steps;j>=0;j--) {
          const ripple=.08+.054*sin(rows[j].phase+time*.35)+.022*cos(j*.57)
          c.lineTo(...ray(rows[j],side,v?1-ripple:ripple))
        }
        fill(shine,.57)
        const glint=(.5+.43*sin(time*.78+phase+side+v*2))*steps
        line(v,Math.floor(glint-.064*steps),Math.ceil(glint+.064*steps))
        stroke(cold,.76,1.8);stroke(ink,.96,.96)
        const k=Math.floor(glint), [x,y]=ray(rows[k],side,v), [xx,yy]=ray(rows[k+1],side,v)
        const px=x+(xx-x)*(glint-k), py=y+(yy-y)*(glint-k)
        const radius=unit*(2+16*(.5+.5*cos(time*2.7+phase+side*2+v))**4)
        c.beginPath()
        for(let j=0;j<8;j++) {
          const a=j*PI/4+phase, d=j%2?unit:radius
          c.lineTo(px+cos(a)*d,py+sin(a)*d)
        }
        fill(ink,.93)
      }
      for(const v of [.04,.94]) {
        line(v);stroke(shine,.82,.92)
      }
      // Bowed fibres under tension become visible through the opening.
      c.beginPath()
      for(let j=0;j<striae;j++) {
        const u=j/striae, k=Math.floor(steps*(.17+.59*u))
        const reach=-focus*(.82+.18*cos(phase+j*grain+time*1.6))
        const pull=Math.round(steps*(.05+.1*grain)*sin(phase+u*5))
        c.moveTo(...ray(rows[k],side,.99))
        c.bezierCurveTo(...ray(rows[k+pull],side,.25),...ray(rows[k+pull],side,reach),...ray(rows[k+2],side,reach))
      }
      stroke(cold,.28+.62*focus,.96)
      for(let j=0;j<40;j++) {
        const p=rows[Math.floor(steps*r())], v=r()**4
        const [x,y]=ray(p,side,j%2?v:1-v)
        const flicker=.5+.5*cos(time*2.7+j*7.1+phase)
        const radius=(.37+r()**4*(.9+grain*1.6))*unit
        const px=x+unit*(r()-.5)*8, py=y+unit*(r()-.5)*8
        c.beginPath();c.arc(px,py,radius,0,tau);fill(j%3?ink:cold,.08+.79*flicker)
        if(j%16===0) {
          const R=unit*(5+19*flicker)
          const glow=c.createRadialGradient(x,y,0,x,y,R)
          glow.addColorStop(0,ink);glow.addColorStop(.14,j%32?cold:color);glow.addColorStop(1,'transparent')
          c.fillStyle=glow;c.globalAlpha=opacity*.64*flicker;c.fillRect(x-R,y-R,2*R,2*R)
          c.beginPath()
          for(let k=0;k<22;k++) {
            const d=unit*(.2+.67*r())
            c.rect(x+R*(r()-.5),y+R*(r()-.5),d,d)
          }
          fill(ink,.79)
        }
      }
    }
  }
  c.restore()
}

import {stream} from '../base.js'

const {PI,sin,cos,min,max,hypot,floor}=Math
const cache=new WeakMap()

// Bend a line of writing around a changing axis. Adjacent exposures are
// offset in depth, so the negative space opens and shuts with the light.
function winding(book,id,line) {
  const r=stream(book.pages[id].seed^0xaa95)
  const length=[0]
  for(let i=1;i<line.length;i++) length.push(length.at(-1)+hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]))
  const turns=(r()-.5)*8, offset=r()*PI, step=.27+book.orbit*.64
  const open=book.pen<.37, a=book.pages[id].tilt
  const points=[]
  for(let i=0,j=1;i<430;i++) {
    const v=i/429, dist=v*length.at(-1)
    while(length[j]<dist && j<line.length-1) j++
    const u=(dist-length[j-1])/(length[j]-length[j-1]||1)
    const x=(line[j-1][0]*(1-u)+line[j][0]*u-.5)
    const y=(line[j-1][1]*(1-u)+line[j][1]*u-.5)
    const spin=v*turns*PI+a*x+offset
    const r=.2+step*y*.48
    const p=open ? x : r*sin(spin)
    const q=open ? y*.75+sin(spin)*.17 : r*cos(spin)
    const z=open ? .35*cos(spin) : x*.86
    points.push({p,q,z,v})
  }
  return {points,angle:offset-a,count:14+floor(book.spread*47),height:.12+.5*r(),skew:r()-.5}
}

export function lathe(c,book,id,w,h,line,t,phase,[mx,my]) {
  if (!cache.has(c)) cache.set(c,winding(book,id,line))
  const {points,angle,count,height,skew}=cache.get(c)
  const a=angle+t*PI*1.6+sin(phase*.31)*.39+mx*.5
  const b=skew+my*.54+t*1.18
  const ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b)
  c.save()
  c.fillStyle=book.paper;c.fillRect(0,0,w,h)
  const light=c.createLinearGradient(w*t*.31,0,w*.94,h)
  for(const [k,color] of [book.ink,book.dye,book.foil,book.ink,book.haze,book.ink].entries()) light.addColorStop(k/5,color)
  c.translate(w*.5,h*.5)
  c.rotate(book.lean*1.5)
  const density=max(1,min(w,h)/600)
  for(let i=0;i<count;i++) {
    const s=i/(count-1)-.5
    c.strokeStyle=i===0 || i===count-1 ? book.ink : light
    c.globalAlpha=.45+.45*cos(s*5+t+phase*.39)**2
    c.lineWidth=(i%7===0?2.75:.87)*density
    c.beginPath()
    for (const {p,q,z,v} of points) {
      const x=p*ca-z*sa,y=q+s*height,z1=p*sa+z*ca+s*skew
      const scale=1.86/(1.9+z1*cb+y*sb)
      const ripple=sin(v*16+phase*.72+s*4)*s*.085
      c.lineTo((x+ripple)*scale*w,(y*cb-z1*sb)*scale*h)
    }
    c.stroke()
  }
  c.restore()
}

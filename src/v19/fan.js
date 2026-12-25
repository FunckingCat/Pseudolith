import {stream} from '../base.js'

const {PI,min,max,sin,cos,floor}=Math

// A company shares a family of folds. Pressure changes their reach and
// balance; the same individual keeps its colours when called out for a solo.
export function fan(c,book,id,w,h,t,phase,[mx,my]) {
  const seed=book.pages[id].seed,r=stream(seed^78)
  const unit=min(w,h), count=3+floor(r()**1.5*19)
  const flip=r()>.5 ? -1 : 1, skew=r()*.5, pace=phase*(.3+r()*.8)
  const delta=.37+2*book.bend, start=book.angle+pace*.16
  const colors=[book.foil,book.dye,book.haze,book.ink]
  c.save();c.translate(w/2,h/2)
  c.rotate(book.lean+sin(phase*.4)*.1)
  for (let i=0;i<count;i++) {
    const p=(i+.5)/count-.5, a=start+flip*p*2*PI*delta
    const z=sin(a+t*3), d=.9+.26*z
    const x=(p*skew+.13*cos(a))*w+unit*mx*.13*z
    const y=unit*(.18*sin(a)+my*.12*z+.04*sin(pace+i))
    const long=unit*(.33+.53*r())*d*book.scale, width=unit*(.06+r()**2*.27)*d
    const arc=long*(.09+.49*r()), kink=(r()-.5)*width
    c.save();c.translate(x,y);c.rotate(a+flip*.65*t+.3*sin(pace+i*book.orbit))
    const slip=new Path2D()
    slip.moveTo(-width/2,-long*.43)
    slip.bezierCurveTo(width*1.6,-arc, -width*1.5,arc,width*.34,long*.41)
    slip.quadraticCurveTo(width+kink,long*.49,width*.65,long*.21)
    slip.bezierCurveTo(-width*.65,arc,width*1.82,-arc,width*.54,-long*.41)
    slip.quadraticCurveTo(kink,-long*.65,-width/2,-long*.43)
    const color=colors[floor(r()*colors.length)]
    const fill=c.createLinearGradient(-width/2,-long*.3,width*.9,long*.4)
    const f=.5+.19*cos(phase+i*.18)
    for(const [offset,tone] of [[0,color],[f*.77,book.ink],[f,color],[f+.035,book.paper],[f+.16,color],[1,colors[(i+2)%4]]]) fill.addColorStop(offset,tone)
    c.shadowColor='rgba(36,5,21,.28)';c.shadowBlur=unit*.022;c.shadowOffsetY=unit*.015
    c.fillStyle=fill;c.fill(slip,'evenodd');c.shadowColor='transparent'
    c.clip(slip,'evenodd')
    c.globalAlpha=.48;c.fillStyle=book.paper
    const step=max(1.9,unit*(.004+r()*.011))
    for(let j=0;j<long*.7;j+=step) c.fillRect(-width,-long*.5+j,width*2,step*.23)
    c.restore()
  }
  c.restore()
}

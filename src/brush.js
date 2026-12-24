import { stream } from './score.js'
import { wash } from './wash.js'

const {PI,min,max,cos,sin,hypot}=Math

// Lay a dry pass across the wet impression. A single hair follows the
// entire gesture, lifting away from the others as the pen turns.
export function brush(c,book,id,w,h,t,phase,script) {
  const page=book.pages[id],r=stream(page.seed+7295)
  const side=min(w,h),lines=script.strokes(id)
  c.save()
  c.translate(w*.5,h*.5)
  c.rotate(page.tilt*.28+book.lean*(t-.5)+sin(phase*.42)*.045)
  for(const [j,line] of lines.entries()) {
    const width=side*(.004+r()**3*.087)*book.scale
    const pulse=r()*2*PI
    const points=line.map(([x,y],k)=>{
      const a=line[k-1]||line[k],b=line[k+1]||line[k]
      const dx=b[0]-a[0],dy=b[1]-a[1]
      const v=k/(line.length-1)
      const weight=width*sin(PI*v)**.47*(1.16-v)/max(.001,hypot(dx,dy))
      return [(x-.5)*w*.86,(y-.5)*h*.86,weight*dy,-weight*dx]
    })
    c.save()
    c.translate((t-.5)*side*(r()-.5)*.37,side*.018*sin(pulse+phase*.47))
    c.strokeStyle=j===lines.length-1 ? book.foil : book.ink
    for(let i=0;i<38;i++) {
      const u=r()*2-1, skip=r()**6
      c.beginPath()
      for(const [x,y,a,b] of points) {
        const v=u+skip*(r()-.5)*.3
        c.lineTo(x+a*v,y+b*v)
      }
      c.globalAlpha=.12+.72*r()
      c.lineWidth=max(.49,width*(1-u*u)*.153*r())
      c.stroke()
    }
    c.restore()
  }
  c.restore()
  c.save()
  c.globalAlpha=.85+.13*cos(phase*.38)
  wash(c,book,id,w,h,t,phase,script)
  c.restore()
}

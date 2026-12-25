import { stream } from '../base.js'

const {PI,sin,cos,min,max,abs,floor}=Math

// A projection is a ruled surface between two independent curves. The
// folds brighten where adjacent rays cross the same screen pixels.
export function prism(c,book,id,w,h,t,phase,[mx,my]) {
  const page=book.pages[id],r=stream(page.seed^0x9811)
  const n=2+floor(book.spread**2*9), radius=min(w,h)
  const originX=(page.axis-.5)*.8,originY=(r()-.5)*.55
  const drift=phase*.17+t*3
  c.save()
  c.translate(w*(.5+originX*.5),h*(.5+originY*.46))
  c.rotate(page.tilt+book.lean+t*.56+my*.22)
  c.globalCompositeOperation='lighter'
  for(let j=0;j<n;j++) {
    const near=(j+1)/n, hue=j%3 ? book.dye : book.foil
    const a=PI*2*r(),turn=(r()-.5)*(1+book.pen*5), k=r()**2*.8
    const u=(r()-.5)*1.46,v=(r()-.5)*.98
    const rate=1+floor(1+book.orbit*r()*6)
    const aperture=.18+.91*r(), focus=r()**3, curve=.12+r()*.65
    const size=radius*(.37+near*.74)*(1+t*.57)
    const samples=88+floor(book.bend*66)
    const start=a+sin(drift*.7+j)*.31+mx*.52
    const tint=c.createLinearGradient(-size*.46,0,size*.51,0)
    tint.addColorStop(0,book.haze);tint.addColorStop(.31,hue)
    tint.addColorStop(.48+.14*sin(drift+j),book.ink);tint.addColorStop(.71,hue);tint.addColorStop(1,book.haze)
    c.save()
    c.translate(mx*radius*(.14-.54*near)+u*size*.43,my*radius*(.12-.43*near)+v*size*.48)
    c.rotate(start)
    const edge=new Path2D(),tail=new Path2D(),rays=new Path2D()
    let last
    for(let i=0;i<=samples;i++) {
      const p=i/samples,q=p-.5
      const theta=q*turn+a+t*.85+sin(drift*.32)*.41
      const wave=sin(p*PI*rate+drift+turn)
      const z=1.6-.42*cos(theta)-.22*wave
      const x=size*(q*aperture+curve*cos(theta)*.6)/z
      const y=size*(v*.25+.58*sin(theta)+k*.32*wave)/z
      const X=size*(u+q*focus+.14*cos(theta*2+drift))
      const Y=size*(v+focus*wave*.34-.59*cos(theta+turn))
      edge.lineTo(x,y);tail.lineTo(X,Y)
      if(last) {
        const [l,b,L,B]=last
        const area=abs((x-l)*(Y-y)-(y-b)*(X-x))
        c.globalAlpha=min(.44,.028+.046*near+.018*size*size/(size*size*.055+area*samples))/Math.sqrt(n)
        c.fillStyle=tint
        c.beginPath();c.moveTo(l,b);c.lineTo(x,y);c.lineTo(X,Y);c.lineTo(L,B);c.closePath();c.fill()
      }
      if (i%7===0 || i===samples || abs(q)<.013) {rays.moveTo(x,y);rays.lineTo(X,Y)}
      last=[x,y,X,Y]
    }
    c.strokeStyle=tint
    for(const [path,width,alpha] of [[rays,.65,.27],[tail,1,.42],[edge,9,.055],[edge,3,.18],[edge,1.05,.94]]) {
      c.globalAlpha=alpha;c.lineWidth=width;c.stroke(path)
    }
    c.restore()
  }
  c.restore()
}

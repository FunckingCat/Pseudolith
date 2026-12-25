import {stream} from './score.js'

// Keep one small exposure from each neighbouring sighting. The two
// layers pass through one another; the lens selects their relative depth.
export function shoal(book,id,draw) {
  const page=book.pages[id], r=stream(page.seed^0x259c)
  const density=1+Math.floor(book.bend**2*9), yaw=r()*Math.PI
  const size=.12+.21*r(), distance=.32+.1*r(), band=r()<.5
  const film=page.articles.map(({subject,overlap})=>{
    const shade=new OffscreenCanvas(288,288)
    draw(subject)(shade.getContext('2d'),book,subject,288,288,0,[0,0],overlap/4)
    return {shade,phase:r()*6.28,frequency:.16+.35*r(),turn:r()-.5}
  })
  return (ctx,w,h,time,mouse,focus)=>{
    const short=Math.min(w,h)
    for (let i=0;i<density;i++) {
      const {shade,phase,frequency,turn}=film[i%film.length]
      const depth=i/density, t=time*frequency+phase+7*depth
      const angle=yaw+(depth-.5)*1.8+turn*.6*Math.sin(t)+focus*.73
      const u=band ? (depth-.5)*.81 : distance*Math.cos(angle)
      const v=band ? .34*Math.sin(angle*4) : distance*Math.sin(angle)
      const reach=short*size*(.84+.37*Math.sin(t*.72)+depth*.55)
      const x=w*(.5+u+.032*Math.sin(t)+mouse[0]*depth*.12)
      const y=h*(.5+v+.07*Math.cos(t)+mouse[1]*depth*.09)
      ctx.save();ctx.translate(x,y);ctx.rotate(angle+t*.1)
      ctx.globalAlpha=.19+.68*(1-Math.abs(depth-focus))
      ctx.drawImage(shade,-reach/2,-reach/2,reach,reach)
      ctx.restore()
    }
  }
}

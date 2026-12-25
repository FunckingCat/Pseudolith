import {stream} from './score.js'
import {actor} from './actor.js'

// Registered cut-outs: a delegate has the same drawing and costume in
// every scene, independent of which side of the panel they enter from.
export function theatre(book) {
  const {paper,ink,dye,foil}=book
  const cast=new Map()
  function portrait(id,face,time,talking) {
    if(!cast.has(id)) {
      const seed=book.pages[0].seed^Math.imul(id,0x31743f)
      const r=stream(seed), hue=Math.floor(r()*360)
      const colors=[paper,ink,`hsl(${hue} 98% 73%)`,`hsl(${hue+80+Math.floor(110*r())} 96% 54%)`]
      cast.set(id,{seed,colors,c:new OffscreenCanvas(100,80).getContext('2d')})
    }
    const {c,seed,colors}=cast.get(id)
    c.clearRect(0,0,100,80)
    actor(c,seed,100,80,time,talking,face,colors)
    return c.canvas
  }
  function panel(canvas,id,time,mouse,voice,solo,drift) {
    const r=stream(book.pages[id].seed), pair=book.pages[id].cast
    const w=canvas.width,h=canvas.height,c=canvas.getContext('2d')
    const x=Math.round(w*(.3+r()*.4)+mouse[0]*9),y=Math.round(h*(.16+r()*.6)+drift*7)
    c.imageSmoothingEnabled=false
    c.fillStyle=book.tone<.42 ? paper : foil;c.fillRect(0,0,w,h)
    const rays=book.stock<.48, step=4+r()*12
    c.fillStyle=dye
    if(rays) {
      const n=8+Math.floor(step*2),phase=time*.085+drift*.22
      for(let j=0;j<n;j++) {
        const a=j*2*Math.PI/n+phase
        c.beginPath();c.moveTo(x,y)
        for(const t of [a,a+r()*5/n]) c.lineTo(x+(w+h)*Math.cos(t),y+(w+h)*Math.sin(t))
        c.fill()
      }
    } else {
      const lean=r()-.5
      for(let i=0;i<w;i++) {
        const top=Math.round(y+(i-x)*lean+h*.15*Math.sin(i/step+time*.37))
        c.fillRect(i,top,1,h)
      }
    }
    c.fillStyle=ink
    for(let i=0;i<42;i++) {
      const a=(r()*w+time*step*.3)%w,b=r()*h
      c.fillRect(Math.floor(a),Math.floor(b),rays ? 1 : Math.ceil(r()*6),1)
    }
    // Sharp line screens sink below the cut-outs at different speeds.
    const levels=1+Math.floor(book.orbit*4)
    for(let j=0;j<levels;j++) {
      const rate=1+j,lambda=3+15*r(), phase=r()*23+drift*rate+time*.18
      c.fillStyle=[foil,paper,dye,paper][j]
      for(let i=0;i<w;i++) {
        const u=(i+mouse[0]*rate*6)/lambda
        const b=h*(.62+.31*j/levels+.12*Math.sin(u+phase)+.055*Math.cos(u*2.7-phase))
        c.fillRect(i,Math.floor(b),1,h)
      }
    }
    if(voice===null)return
    const side=pair.indexOf(voice)
    for(const j of [1-side,side]) {
      if(solo && j!==side)continue
      const large=j===side, face=solo ? 1 : j ? -1 : 1
      const size=Math.round(Math.min(w*(solo ? .93 : .58),h*1.14)*(large ? 1 : .68))
      const left=w*(solo ? .5 : j ? .74 : .26)-size/2
      const top=(h-size*.8)*(large ? .65 : .44)
      c.drawImage(portrait(pair[j],face,time,large),Math.round(left+mouse[0]*4),Math.round(top+mouse[1]*3),size,Math.round(size*.8))
    }
  }
  return {panel,portrait}
}

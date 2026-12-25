import {stream} from '../base.js'

// Six punches in a common die. A bit can shutter a window, move a
// tongue to the opposite side of the spine or swap a recess for a lug.
export function punch(book) {
  const r=stream(book.pages[0].seed^0x3131)
  const offset=Math.floor(r()*64),turn=Math.floor(r()*4),wall=.06+.11*r()
  const ribs=r(),arch=r(),skew=(r()-.5)*.4,wide=r()>.45, slope=r()-.5
  const marks=Array.from({length:64},(_,i)=>{
    const bits=(i*37+offset)%64, path=new Path2D()
    if(ribs<.37)path.rect(-wall/2,-.44,wall,.88)
    if(ribs>.7)path.rect(-wall/2,-.48,wall,.96)
    for(let k=0;k<6;k++) {
      const bit=bits>>k&1, row=k%3, right=k>=3
      const x=right ? .044 : -.42,y=row*.30-.42
      if(ribs<.37) {
        const l=bit ? .46 : .13+arch*.13
        const a=right ? wall/2 : -l
        path.roundRect(a,y,l-wall/2,.27,right ? [0,.16*arch,.02,0] : [.08,0,0,.16*arch])
        if(bit)path.roundRect(right ? .12 : -.38,y+.055,.26,.15,.08*arch)
      } else if(ribs>.7) {
        const side=right ? 1 : -1, reach=bit ? .47 : .20
        path.moveTo(0,y);path.lineTo(side*reach,y-.04);path.lineTo(side*reach,y+.23)
        path.lineTo(0,y+wall*.74);path.closePath()
      } else {
        const l=(wide ? .38 : .32)*(bit ? 1 : .35+arch*.24), side=bit ? 1 : -1
        const a=bit ? x : x+.33+slope*.1
        path.moveTo(a,y);path.lineTo(a+side*l,y)
        path.quadraticCurveTo(a+side*l,y+.26,a+side*l*(1-arch*.57),y+.26)
        path.lineTo(a,y+.26);path.lineTo(a,y+.26-wall*.89)
        path.lineTo(a+side*l*.48,y+.13);path.lineTo(a,y+wall*.63);path.closePath()
      }
    }
    return path
  })
  return (ctx,id,x,y,size,color)=>{
    ctx.save();ctx.translate(x,y);ctx.scale(size*.91,size*.91)
    ctx.transform(1,0,skew,1,0,0);ctx.rotate(turn*Math.PI/2)
    ctx.fillStyle=color;ctx.fill(marks[id],ribs<.37 ? 'evenodd' : 'nonzero');ctx.restore()
  }
}

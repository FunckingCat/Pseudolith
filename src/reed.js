import {stream} from './score.js'

// A letter is one bent reed. Six joints can grow independent shoots;
// the stem and the way a shoot turns are shared by the whole hand.
export function reed(book) {
  const r=stream(book.pages[0].seed^0xad85)
  const arch=r()*1.7-.85, twist=r()*2-1, curl=r()*2-1
  const slant=r()*Math.PI, width=.046+r()*.064, nib=r(), knot=r()<.45
  const style=r(), offset=Math.floor(r()*64)
  const signs=Array.from({length:64},(_,i)=>{
    const bits=(i*41+offset)%64, path=new Path2D(),tips=new Path2D()
    const roots=[]
    for(let j=0;j<6;j++) {
      const a=j*Math.PI/3, enabled=bits>>j&1
      const radius=.17+(enabled ? .04 : -.05)
      const xy=[radius*Math.cos(a),radius*Math.sin(a)]
      if(style>.34) {
        xy[0]=(j<3 ? -.11 : .11)+arch*.09*Math.cos(j*2.1)
        xy[1]=((j<3 ? j : 5-j)-1)*.21
      }
      roots.push(xy)
      const t=style<.34 ? a : (j<3 ? Math.PI : 0)+(1-j%3)*.64
      const x=xy[0]+(enabled ? .235 : .052)*Math.cos(t)
      const y=xy[1]+(enabled ? .235 : .052)*Math.sin(t)
      path.moveTo(...xy)
      if(!enabled || style>.71)path.lineTo(x,xy[1])
      else path.quadraticCurveTo(xy[0]+.13*Math.cos(t+curl),xy[1]+.13*Math.sin(t+curl),x,y)
      path.lineTo(x,y)
      if(enabled && (knot || width<.064)) {
        tips.moveTo(x+.062,y);tips.arc(x,y,.062,0,Math.PI*2)
      }
    }
    const order=style<.34 || twist<0 ? [0,1,2,3,4,5] : [2,1,0,3,4,5]
    path.moveTo(...roots[order[0]])
    for(const j of order.slice(1))path.lineTo(...roots[j])
    return {path,tips}
  })
  return (ctx,id,x,y,size,color)=>{
    const {path,tips}=signs[id]
    ctx.save();ctx.translate(x,y);ctx.scale(size*.86,size*.86);ctx.rotate(slant)
    ctx.fillStyle=ctx.strokeStyle=color
    ctx.lineJoin='round';ctx.lineCap=nib<.56 ? 'round' : 'butt'
    ctx.lineWidth=Math.max(width,Math.min(.094,1.35/size))
    ctx.stroke(path);ctx.fill(tips);ctx.restore()
  }
}

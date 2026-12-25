import {stream} from '../base.js'
import {cell} from '../v29/cell.js'
import {reed} from '../v29/reed.js'

export function writing(c,book) {
  const r=stream(book.pages[0].seed^0x299e)
  const hand=r()
  const stamp=hand<.29 ? cell(book) : hand<.57 ? reed(book) : filament(r)
  const breadth=.72+.27*r(), stack=r(), spacing=.03+.14*r(), rise=r()-.5
  function sign(id,x,y,size,color,opacity=1,ctx=c) {
    ctx.save();ctx.globalAlpha*=opacity
    stamp(ctx,id,x,y,size,color)
    ctx.restore()
    return size
  }
  function word(id,x,y,size,color,count=4,limit=count*size,ctx=c) {
    if(count<=0 || size<=0 || limit<=0) return 0
    const name=book.vocabulary[id], units=[]
    let span=0
    for(let i=0;i<count;i++) {
      const token=name[i]??((id+13*i)&63)
      // A suffix can sit below its root instead of taking up a new column.
      const pair=i+1<count && (stack<.23 && i>0 || stack>.78 && i===0)
      const scale=pair ? .48 : .91
      const w=scale*breadth
      const lift=pair ? -.26 : (i%2 ? rise : -rise)*.09
      units.push({token,x:span+w/2,y:lift,w,scale})
      if(pair) {
        i++
        units.push({token:name[i]??((id+13*i)&63),x:span+w/2,y:.26,w,scale})
      }
      span+=w+(i+1<count ? spacing : 0)
    }
    const h=Math.min(size,limit/span)
    if (color) for (const unit of units) {
      ctx.save();ctx.translate(x+(book.rtl ? span-unit.x : unit.x)*h,y+unit.y*h)
      ctx.scale(unit.w/unit.scale,1)
      stamp(ctx,unit.token,0,0,h*unit.scale,color)
      ctx.restore()
    }
    return h*span
  }
  return {sign,word}
}

// A continuous duct. A closed valve bends the pen back through the
// previous junction; an open one leaves a tapering crescent.
function filament(r) {
  const twist=r()*Math.PI, pitch=.16+.18*r(), offset=Math.floor(r()*64)
  const poles=Array.from({length:7},(_,i)=>[(i-3)*.127,(i%2 ? 1 : -1)*pitch*(.6+.4*r())])
  const marks=Array.from({length:64},(_,i)=>{
    const path=new Path2D(), code=(i*17+offset)%64
    path.moveTo(...poles[0])
    for(let k=0;k<6;k++) {
      const [x,y]=poles[k], [u,v]=poles[k+1]
      if(code>>k&1) path.bezierCurveTo(x+.34,y*1.6,u-.34,v*1.6,u,v)
      else path.quadraticCurveTo(x,(y+v)*.5,u,v)
    }
    return path
  })
  return (ctx,id,x,y,size,color)=>{
    ctx.save();ctx.translate(x,y);ctx.scale(size*.86,size*.86);ctx.rotate(twist)
    ctx.lineWidth=.065;ctx.strokeStyle=color;ctx.lineCap=ctx.lineJoin='round'
    ctx.stroke(marks[id]);ctx.restore()
  }
}

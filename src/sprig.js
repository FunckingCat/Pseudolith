import {stream} from './score.js'

// A radical starts at its joint. The third coordinate is nib pressure.
const roots = [
  [[[0,0,.7],[2,-4,1.3],[7,-5,.9],[10,3,.4]]],
  [[[0,0,.65],[4,5,1.25],[9,3,1],[9,-4,.45]]],
  [[[0,0,.55],[4,2,.8],[5,-5,1.2],[10,-3,.55]],[[7,4,1],[10,2,.45]]],
  [[[0,0,1.05],[8,-4,.5],[10,-2,1.15]],[[3,-1,.6],[5,4,1.25],[9,4,.5]]],
  [[[0,0,.65],[2,5,1.1],[6,3,.65],[7,-4,1.15],[10,-4,.45]]],
  [[[0,0,.55],[7,4,1.2],[10,2,.55]],[[3,-5,.95],[7,-3,.45]]],
  [[[0,0,.8],[6,-4,1.3],[5,4,.75],[10,4,1.15]]],
  [[[0,0,.7],[9,5,1.35],[10,-1,.65],[6,-4,.6]]]
]

export function sprig(book) {
  const r = stream(book.pen*2**32)
  const bound = r()<.4, style = Math.floor(book.spread*3)
  const bias = .38+.24*r(), pull = .7+.55*book.bend
  const tilt = .55*(book.orbit-.5), weight = .85+.25*r()
  const flip = book.rtl ? -1 : 1
  const cant = roots.map(()=>.48*(r()-.5)), curl = roots.map(()=>r()<.5 ? -1 : 1)
  const order = Array.from({length:64},(_,i)=>i)
  for(let i=63;i>0;i--) {
    const j=Math.floor(r()*(i+1))
    ;[order[i],order[j]]=[order[j],order[i]]
  }
  const cache = []

  function build(id) {
    const n = order[id], a = n>>3, b = n&7
    const pen = new Path2D()
    let left=Infinity, top=Infinity, right=-Infinity, bottom=-Infinity
    // Interpolate position and pressure together, then trace both banks in one fill.
    function mark(points, width=1) {
      const p = points.map(([x,y,d])=>[flip*(x-tilt*y),y,d*width*weight])
      const trail = [p[0]]
      for(let i=1;i<p.length-1;i++) {
        const start=trail.at(-1), mid=p[i], end=p[i+1]
        for(let j=1;j<=10;j++) {
          const t=j/10, u=1-t
          trail.push(mid.map((v,k)=>u*u*start[k]+2*u*t*v+t*t*(i===p.length-2 ? end[k] : (v+end[k])/2)))
        }
      }
      if(p.length===2)trail.push(p[1])
      const edges=[[],[]], angles=[]
      for(const [i,[x,y,d]] of trail.entries()) {
        const prev=trail[Math.max(i-1,0)], next=trail[Math.min(i+1,trail.length-1)]
        const theta=Math.atan2(next[1]-prev[1],next[0]-prev[0])
        const dx=d*Math.sin(theta), dy=d*Math.cos(theta)
        edges[0].push([x+dx,y-dy]); edges[1].push([x-dx,y+dy])
        left=Math.min(left,x-d); right=Math.max(right,x+d)
        top=Math.min(top,y-d); bottom=Math.max(bottom,y+d)
        angles.push(theta-Math.PI/2)
        if(i>0 && i<trail.length-1 && Math.cos(angles[i]-angles[i-1])<.94) {
          pen.moveTo(x+d,y);pen.arc(x,y,d,0,2*Math.PI)
        }
      }
      pen.moveTo(...edges[0][0])
      for(const p of edges[0])pen.lineTo(...p)
      pen.arc(...trail.at(-1),angles.at(-1),angles.at(-1)+Math.PI)
      for(const p of edges[1].reverse())pen.lineTo(...p)
      pen.arc(...trail[0],angles[0]+Math.PI,angles[0]+2*Math.PI)
      pen.closePath()
    }
    function root(index,project,width) {
      for(const stroke of roots[index])mark(stroke.map(([u,v,d])=>[...project(u,v*pull*curl[index]+u*cant[index]),d]),width)
    }
    const s = (a+b)%2 ? 1 : -1, h = (a+2*b)%4<2 ? 1 : -1
    const lift=((a*3+b*5)%7-3)*.1
    if(style===0) {
      if(bound) {
        const l=bias+lift*.36
        root(a,(u,v)=>[v*.78+s*(1-u*.12),-u*l*1.1])
        root(b,(u,v)=>[-v*.7+h*u*.15-s,u*(1-l)*1.1])
        mark([[s*3,h*1.35,.46],[s,0,1.1],[-s,-h*.4,.65],[-s*3,h*.75,.55]],.75)
        if(h<0)mark([[s*4,1,.9],[s*3.3,3,.48]],.87)
      } else {
        const angle=(s<0 ? 1.65 : 0)+lift*1.6
        const sweep=(side,u,v)=>{
          const t=angle+side*(.89+lift*.55)
          const d=u*(.7+side*h*.13), w=v*.69
          return [d*Math.cos(t)-w*Math.sin(t),d*Math.sin(t)+w*Math.cos(t)]
        }
        root(a,(u,v)=>sweep(-1,u,v))
        root(b,(u,v)=>sweep(1,u,v))
      }
    } else if(style===1) {
      if(bound) {
        root(a,(u,v)=>[u,v*.53+lift*u*.6])
        root(b,(u,v)=>[5+s*4-s*u*(.79+lift*.5),5.5+v*.49+lift*u*.5],.84)
        if(h>0)mark([[5+s*4,5.5,.64],[5+s*6,2,.95],[5+s*4,0,.5]],.85)
        else mark([[5-s*6,1,.5],[5-s*6,4,1],[5-s*4,6,.45]],.85)
      } else {
        const l=bias+lift*.6
        root(a,(u,v)=>[s*u*l,h*v*.59])
        root(b,(u,v)=>[s*(10-u*(1-l)),-h*v*.64+5],.92)
        if(l<.56)mark([[s*(10*l+1),0,.52],[s*9,-2*h,1],[s*10,0,.67]])
        if(l>.41)mark([[s*(10*l-1),5,.5],[s,5+2*h,.85],[0,5,.55]])
      }
    } else {
      if(bound) {
        mark([[h*2,-6,.5],[s*2,-1,1.12],[-s,5,.9],[h*3,6,.42]])
        root(a,(u,v)=>[s-u*(.62+lift*.5),-2*h+v*.68],.87)
        root(b,(u,v)=>[u*(.65-lift*.5),1.5*h+v*.65+lift*3],.85)
      } else {
        mark([[-3*s,4*h,.55],[-s,(5+lift*8)*h,1.18],[5*s,5*h,.85],[s*(4+h),(1+lift*8)*h,.46]])
        root(a,(u,v)=>[s*(-3+v*.54),h*(-4.8+u*(.85+lift*.4))],.95)
        root(b,(u,v)=>[s*(1.9+h*v*.53),h*(-4+u*.68+lift*3)],.84)
      }
    }
    return {pen,x:(left+right)/2,y:(top+bottom)/2,scale:.95/Math.max(right-left,bottom-top)}
  }
  return (ctx,id,x,y,size,color)=>{
    const g=cache[id]??=build(id)
    ctx.save()
    ctx.translate(x,y)
    ctx.scale(size*g.scale,size*g.scale)
    ctx.translate(-g.x,-g.y)
    ctx.fillStyle=color
    ctx.fill(g.pen)
    ctx.restore()
  }
}

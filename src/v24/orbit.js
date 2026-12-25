import {stream} from '../base.js'

const {PI, sin, cos, abs, floor, min, max, sign} = Math
const tau=2*PI

export function orbit(book) {
  const seed=book.pages[0].seed^0x0b17, r=stream(seed)
  const skew=r()*1.25-.62, axis=PI*r(), field=r(), depth=r()
  const facets=r(), bend=r(), density=r(), aspect=.31+.67*r()
  const shear=(r()-.5)*.8, weight=r(), cut=r(), tip=r()
  const power=.61+.83*facets, wave=t=>sign(t)*abs(t)**power
  const pile=field<.21, wheel=field<.43, cross=field<.7
  const eclipse=r(), focus=r(), contrast=r(), cache=[]

  function carve(id) {
    const g=stream(seed+Math.imul(id+1,0x9e3779b9))
    const count=2+floor(g()*.92+density*1.52), flip=g()<.5 ? 1 : -1
    // Use each pair of focal direction and aperture just once per alphabet.
    const pair=(id*29+seed)&63
    const bearing=axis+(pair&7)*PI/4, swing=(g()-.5)*PI*.6
    const gap=(pair>>3)*PI/4, turn=(.23+g()*.54)*PI
    const arcs=[]
    let left=Infinity, right=-Infinity, top=Infinity, bottom=-Infinity
    function add(arc) {
      arcs.push(arc)
      for(const [h,v] of arc) {
        left=min(left,h);right=max(right,h);top=min(top,v);bottom=max(bottom,v)
      }
    }
    // Move the foci inward, around a common hub, across one another or apart.
    for(let i=0;i<count;i++) {
      const arm=i ? (i%2 ? 1 : -1) : 0, u=i/(count-1)
      let x=0,y=0, angle=bearing+skew, a=1,b=aspect, start=gap
      let span=min(1,.32+.33*cut+.49*g()-.12*u)
      if (pile) {
        a=1-.65*u; b=a*(.6+.4*aspect+.31*swing)
        x=u*.5*cos(gap);y=u*.5*sin(gap)
        start+=i*turn*flip; angle+=swing*u
      } else if (wheel) {
        const t=bearing+i*flip*tau/count+arm*swing*.72
        a=.49+.46*g();b=a*aspect
        x=(a+.34*depth-.18)*cos(t);y=(a+.34*depth-.18)*sin(t)
        angle=t+skew+arm*swing*.56;start+=arm*turn
      } else if (cross) {
        a=1-u*.48;b=a*aspect
        x=arm*(.45+.53*g())*cos(bearing);y=arm*(.45+.53*g())*sin(bearing)
        angle+=i*flip*turn;start+=arm*PI*.5;span*=.97
      } else {
        const t=bearing+arm*(turn*.32)
        a=1-u*.48;b=a*(.61+.39*aspect)
        x=arm*(.41+depth*.84)*cos(t);y=arm*(.41+depth*.84)*sin(t)
        angle+=arm*swing; start=(arm<0 ? PI : 0)+gap*.5
        span*=.49+.18*g()+depth*.37
      }
      const bow=(bend-.5)*1.12*(i%2 ? flip : 1)
      const phase=start-PI*span, n=Math.ceil(span*88), stress=floor(g()*4)*.25
      const outer=[],inner=[]
      const split=span>.56 && stress<.25 && tip>.69
      // Deform both edges together; the bright fold travels around the opening.
      for(let j=0;j<=n;j++) {
        const t=phase+tau*span*j/n, c=wave(cos(t)), s=wave(sin(t))
        const peak=(.5+.5*cos(tau*(j/n-stress)))**(1+5*tip)
        const w=min(.72*b,(.034+.024*weight)*(.86+contrast*(2.65*peak-.38)))
        for(const side of [1,-1]) {
          const q=s*(b+side*w)*(1+skew*c*.48)
          const p=c*(a+side*w)+a*bow*(q/b)**2
          const v=y+p*sin(angle)+q*cos(angle), h=x+p*cos(angle)-q*sin(angle)+v*shear
          const edge=side>0 ? outer : inner
          edge.push([h,v])
        }
      }
      if(split) {
        const l=floor(n*.34), h=floor(n*.48)
        add(outer.slice(0,l).concat(inner.slice(0,l).reverse()))
        add(outer.slice(h).concat(inner.slice(h).reverse()))
      } else add(outer.concat(inner.reverse()))
    }
    // Place a counterweight in one of the clear sectors of this particular sign.
    if(g()<.31+.52*eclipse) {
      const cx=(left+right)/2,cy=(top+bottom)/2, size=max(right-left,bottom-top)
      let best=0, angle=0, x=0,y=0
      for(let j=0;j<12;j++) {
        const t=gap+j*PI/6, r=size*(j%2 ? .36 : .22), u=cx+r*cos(t), v=cy+r*sin(t)
        let d=Infinity
        for(const arc of arcs) for(let k=0;k<arc.length;k+=3) {
          const dx=arc[k][0]-u, dy=arc[k][1]-v
          d=min(d,dx*dx+dy*dy)
        }
        if(d>best) {best=d; angle=t+axis; x=u;y=v}
      }
      const a=min(size*(.155-.064*focus),Math.sqrt(best)*.63), b=a*(.22+.78*focus)
      const sweep=eclipse>.81 ? .69 : 1, outer=[], inner=[]
      for(let j=0;j<=32;j++) {
        const t=tau*sweep*j/32
        const p=a*cos(t), q=b*sin(t), dx=p*cos(angle)-q*sin(angle), dy=p*sin(angle)+q*cos(angle)
        outer.push([x+dx,y+dy])
        if(eclipse>.54 && focus>.34) inner.push([x+dx*.53,y+dy*.53])
      }
      add(outer.concat(inner.reverse()))
    }
    const stamp=new Path2D(), cx=(left+right)/2, cy=(top+bottom)/2
    const scale=.87/max(right-left,bottom-top)
    for (const arc of arcs) {
      stamp.moveTo((arc[0][0]-cx)*scale,(arc[0][1]-cy)*scale)
      for(const [x,y] of arc) stamp.lineTo((x-cx)*scale,(y-cy)*scale)
      stamp.closePath()
    }
    return stamp
  }
  return (ctx,id,x,y,size,color)=>{
    const {a,b,c,d}=ctx.getTransform(), em=size*Math.sqrt(abs(a*d-b*c))
    const stamp=cache[id]??=carve(id)
    ctx.save();ctx.translate(x,y);ctx.scale(size,size)
    ctx.fillStyle=ctx.strokeStyle=color
    ctx.lineJoin='round';ctx.lineWidth=min(.065,.013+(em<72 ? 1.65 : .68)/em)
    ctx.fill(stamp);ctx.stroke(stamp);ctx.restore()
  }
}

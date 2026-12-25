import {stream} from '../base.js'

const {PI, sin, cos, abs, min, max, hypot} = Math

// A hand folds a line, then answers it: from across the fold, from the
// next fold, or back along its inside. Pressure depends on the grain.
export function mark(book) {
  const seed=book.pages[0].seed^0x6d61726b, r=stream(seed), cache=[]
  const weight=r(), angle=PI*r(), join=r(), grain=PI*r(), handed=r()<.5 ? -1 : 1
  const flex=r(), double=r(), slant=(r()-.5)*1.32, depth=r(), width=.39+.87*r()
  const release=r(), cut=r(), tight=r(), blunt=r(), rise=.45+1.05*r(), spur=r()

  function write(id,small) {
    const g=stream(seed+Math.imul(id+1,0x9e3779b9))
    const code=(id*37+seed)&63, start=(code&3)/3, end=(code>>2&3)/3
    const flip=code&16 ? 1 : -1, high=code&32 ? 1 : -1
    const turn=angle+(g()-.5)*.15, strokes=[]
    function p(x,y) {
      x=handed*width*(x*flip+slant*y*high)+(g()-.5)*.055
      y=high*y*rise+(g()-.5)*.05
      return [cos(turn)*x-sin(turn)*y,sin(turn)*x+cos(turn)*y]
    }
    function line(...points) {
      for(let i=1;i<points.length;i++) strokes.push([points[i-1],points[i]])
    }
    const a=.27+.24*g(), b=.24+.15*g(), h=.13+.22*g()
    if(join<.33) {
      // Two displaced ends of a broken seam, with a binding stroke.
      const l=p(-b,-h), u=p(b,h)
      line(p(.37-start*.72,-.54),l,p(-a+.31*end,.14+.32*end))
      line(p(a-.27*start,-.42+.34*start),u,p(.4-end*.75,.52))
      if(depth<.5) {
        line(p(-.56,.36*end),p(.59,-.34*start))
      } else {
        const tie=p(.06-.13*end,.12-.25*start)
        line(g()<tight ? l : p(-.47,-h*.5),tie,g()<tight ? u : p(.48,h*.5))
      }
      if(start<.5) line(p(.37,-.29),p(.56,-.56))
      else line(p(-.52,.47),p(-.34,.33))
    } else if(join<.67) {
      const knee=p(a,-.23+.46*start), foot=p(.17-end*.59,.52)
      line(p(.24-.7*start,-.52),knee,foot)
      const root=g()<tight ? p(.06-end*.46,.34) : p(-.49,.14+.25*end)
      const neck=p(-.35+.32*end,-h)
      line(root,neck,p(.05+.21*end,-.51+start*.34))
      if(g()<.58) line(p(-.52,.04-h),p(.07,.1+.21*start))
    } else {
      const neck=p(-b,-h), knee=p(.12+.26*end,h)
      line(p(-.45+.84*start,-.56),neck,knee,p(.43-end*.86,.54))
      const tip=p(a,-.24-.24*end), heel=p(-.54,.14+.37*start)
      const notch=p(.09+.2*start,-.07-.24*end)
      if(g()<tight) {
        line(tip,notch,p(.15-.39*end,-.53+.15*start))
        line(heel,p(-.34+.29*start,.04+.17*end),p(-.21+.19*end,.44))
      } else {
        line(tip,notch,neck)
        line(p(-.02,.23+.13*end),p(-.36,.1+.23*start),heel)
      }
    }
    // A chipped corner leaves one or two short cuts in the widest margin.
    const span=strokes.flat()
    const bounds=(points,k)=>[min(...points.map(p=>p[k])),max(...points.map(p=>p[k]))]
    const [x0,x1]=bounds(span,0), [y0,y1]=bounds(span,1)
    const em=max(x1-x0,y1-y0)
    let room=0, corner
    for(let i=0;i<12;i++) {
      const a=i*PI/6+turn, x=(x0+x1)/2+cos(a)*(x1-x0)*.45, y=(y0+y1)/2+sin(a)*(y1-y0)*.45
      let d=Infinity
      for(const [[a,b],[c,e]] of strokes) {
        const t=max(0,min(1,((x-a)*(c-a)+(y-b)*(e-b))/((c-a)**2+(e-b)**2)))
        d=min(d,hypot(x-a-t*(c-a),y-b-t*(e-b)))
      }
      if(d>room) {corner=[x,y];room=d}
    }
    if(room>.226*em) {
      const [x,y]=corner, s=min(room*.41,.14*em), dx=s*cos(grain),dy=s*sin(grain)
      line([x-dx,y-dy],[x+dx,y+dy])
      if(room>.31*em && g()<spur) line([x-.62*dx+dy,y-.62*dy-dx],[x+.48*dx+dy,y+.48*dy-dx])
    }
    const grainy=stream(seed^id)
    const ink=new Path2D(), dust=new Path2D(), points=[]
    function fill(path,poly) {
      path.moveTo(...poly[0]);points.push(...poly)
      for(let i=1;i<poly.length;i++) path.lineTo(...poly[i])
      path.closePath()
    }
    for(const [i,[[x,y],[u,v]]] of strokes.entries()) {
      const dx=u-x, dy=v-y, len=hypot(dx,dy)
      if(len<.08*em) continue
      const across=abs(dx*sin(grain)-dy*cos(grain))/len
      const w=em*(small ? .038+.016*weight : .022+.025*weight)*(.72+.55*across)
      const bow=(.025+.18*flex)*(g()<depth ? 1 : -1)*(.5+g()*.7)
      const fork=g()<.12+.58*double, press=.13+.69*release+(g()-.5)*.17
      const l=min(.27,em/len*(i===0 ? 0 : .008+.038*cut)*g())
      const r=1-min(.22,em/len*(.015+.022*cut)*g())
      const broken=len>.47*em && g()<.15+.47*cut
      const at=.34+.32*g(), gap=(small ? .042 : .028)*em/len
      const head=g(), tail=g(), face=.55-blunt*1.25
      function point(t,s) {
        const d=4*bow*t*(1-t)+w/len*s
        return [x+t*dx-dy*d,y+t*dy+dx*d]
      }
      for(const [lo,hi] of broken ? [[l,at-gap],[at+gap,r]] : [[l,r]]) {
        const left=[],right=[],thread=[],edge=[]
        for(let j=0;j<=10;j++) {
          const t=lo+(hi-lo)*j/10, f=t<press ? t/press : (1-t)/(1-press)
          const pressure=(head*(1-t)+tail*t)*.46+.15+.8*max(0,f)**.62
          const s=fork ? max(0,t-.48)*1.39 : 0
          const k=(j===0 || j===10) ? face*min(w/len,.11) : 0
          const jitter=small ? 0 : (grainy()-.5)*.36
          left.push(point(t+k,pressure+jitter))
          right.push(point(t-k,-pressure+min(s,pressure)+jitter))
          if(fork) {
            thread.push(point(t-k,-pressure-s*.45+jitter))
            edge.push(point(t-k,-pressure-s*1.16+jitter))
          }
        }
        fill(ink,left.concat(right.reverse()))
        if(fork && hi>.57) fill(ink,thread.concat(edge.reverse()))
        if(!small) for(let j=0;j<20;j++) {
          const t=lo+(hi-lo)*grainy(), b=(grainy()<.5 ? -1 : 1)*(.72+grainy()*.72), f=(hi-t)*grainy()*.6
          fill(dust,[point(t,b),point(t+f,b+.16),point(t+f*.23,b+.31)])
        }
      }
    }
    const [left,right]=bounds(points,0), [top,bottom]=bounds(points,1)
    return {ink,dust,x:(left+right)/2,y:(top+bottom)/2,scale:.95/max(right-left,bottom-top)}
  }
  return (ctx,id,x,y,size,color)=>{
    const small=size<32, k=id+(small ? 64 : 0)
    const glyph=cache[k]??=write(id,small)
    ctx.save();ctx.translate(x,y);ctx.scale(size*glyph.scale,size*glyph.scale)
    ctx.translate(-glyph.x,-glyph.y);ctx.fillStyle=color;ctx.fill(glyph.ink)
    if(!small) {ctx.globalAlpha*=.5;ctx.fill(glyph.dust)}
    ctx.restore()
  }
}

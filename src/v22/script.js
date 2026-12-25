import {stream} from '../base.js'
import {dies} from '../v21/dies.js'
import {branch} from '../v21/branch.js'

const {PI, sin, cos, abs, min, max, hypot, floor} = Math
const mix = (a,b,t) => a+(b-a)*t
const along = (a,b,t) => [mix(a[0],b[0],t),mix(a[1],b[1],t)]

// Some editions bind the root and its modifiers in a single type body;
// others space out every component. Open the pairs in small running text.
export function writing(c,book) {
  const r=stream(book.pages[0].seed^0x7465), hand=r()
  if (hand<.19) return cursive(c,book)
  const stamp=hand<.43 ? branch(book) : dies(book)
  const paired=r()<.46, head=r()<.5, width=.68+.32*r(), gap=.03+.18*r()
  const pitch=r(), shift=r()-.5
  function sign(id,x,y,size,color,opacity=1,ctx=c) {
    ctx.save();ctx.globalAlpha*=opacity
    stamp(ctx,id,x,y,size,color)
    ctx.restore()
    return size
  }
  function word(id,x,y,size,color,count=4,limit=count*size,ctx=c) {
    if (!count || size<=0 || limit<=0) return 0
    const letters=book.vocabulary[id], units=[]
    let span=0
    for (let i=0;i<count;) {
      const n=paired && size>56 && (i || !head) && i+1<count ? 2 : 1
      const scale=n===2 ? .48 : (i===0 ? 1 : .73+.27*pitch)
      const advance=scale*width
      for (let j=0;j<n;j++,i++) units.push({
        token:letters[i]??((id+i*13)&63),
        u:span+advance/2, v:n===2 ? .51*(j-.5) : shift*(1-scale),scale
      })
      span+=advance+(i<count ? gap : 0)
    }
    const h=min(size,limit/span)
    if (color) {
      ctx.save();ctx.translate(x,y);ctx.scale(h*width,h)
      for (const {token,u,v,scale} of units) stamp(ctx,token,(book.rtl ? span-u : u)/width,v,scale,color)
      ctx.restore()
    }
    return h*span
  }
  return {sign,word}
}

// One flywheel per hand. The pen swings around a shifting axle, coasts
// through the join and takes the next impulse without leaving the sheet.
function cursive(c,book) {
  const {pen,bend,spread,orbit,rtl,vocabulary}=book
  const r=stream(book.pages[0].seed^0x20ac)
  const axis=(r()-.5)**3*4*PI, lean=(r()-.5)*.84, step=r()
  const rail=.12+.76*r(), pull=r(), gate=r(), drag=r()**2
  const turn=r()<.5 ? 1 : -1, recoil=r(), lift=r(), dwell=r()
  const facets=4+floor(14*bend), curve=.49*r()**.75+.01
  const power=.21+1.07*r(), aspect=.51+spread*.55, reach=r()
  const wave=a=>Math.sign(a)*abs(a)**power
  const nib=r()*PI, contrast=r(), cache=new Map()
  const ratio=.93+r()**3*1.03, stall=r()**2, sync=r(), bank=r()-.5
  const flight=r()**2, flip=r()<.5 ? 1 : -1, spring=r()**3

  function swing() {
    const count=1+floor(step*1.25+r()*1.65-.55*orbit*step), points=[]
    const direction=r()<recoil ? -turn : turn
    for(let i=0;i<count;i++) {
      const pos=(i+.5)/count-.5, side=r()<lift ? -1 : 1
      const angle=(.11+.52*orbit+r()*.59)/(1+.22*(count-1))*PI/Math.sqrt(ratio)
      const phase=(r()-.5)*PI*(.36+1.1*dwell)
      const h=(.57+r()*.43)*side, w=(.31+.35*r())/count
      const sense=direction*(i%2 && r()<recoil ? -1 : 1)
      const taps=max(3,Math.round((stall>.5 ? 7 : facets)*angle/PI))
      const drift=bank*angle*(1+orbit)*.45
      for(let j=0;j<=taps;j++) {
        const a=phase+angle*(2*j/taps-1)
        const x=pos+sense*w*(wave(sin(a*ratio))+drift*(2*j/taps-1)), y=h*wave(cos(a))*.5
        if(j && stall>.5) {
          const b=phase+angle*(2*(j-1)/taps-1)
          const v=mix(y,h*wave(cos(b))*.5,stall)
          points.push([x*cos(axis)-v*sin(axis)-lean*v,x*sin(axis)+v*cos(axis)])
        }
        points.push([x*cos(axis)-y*sin(axis)-lean*y,x*sin(axis)+y*cos(axis)])
      }
    }
    const xs=points.map(p=>p[0]), ys=points.map(p=>p[1])
    const left=min(...xs), top=min(...ys), dx=max(...xs)-left, dy=max(...ys)-top
    const beat=r()**2
    const width=max(.42,aspect*(.26+min(.84,dx*.72)+.16*(count-1))*(1+flight*(beat-.35)))
    const height=min(.87,.36+dy*.5+r()*.24)*(1-.42*flight*beat), y0=.065+(.87-height)*rail
    const back=points[0][0]-points.at(-1)[0]>dx*recoil*.57
    return {width,points:points.map(([x,y])=>[
      .065+width*(back ? 1-(x-left)/dx : (x-left)/dx),y0+height*(y-top)/dy])}
  }

  // Round the changes of direction, keeping every turn inside its triangle.
  function coast(points) {
    const line=[points[0]]
    let last=points[0], left=.023
    function advance(p) {
      let d=hypot(p[0]-last[0],p[1]-last[1])
      while(d>=left) {
        last=along(last,p,left/d);line.push(last)
        d-=left;left=.023
      }
      last=p;left-=d
    }
    for(let i=1;i<points.length-1;i++) {
      const p=points[i], a=along(p,points[i-1],curve), b=along(p,points[i+1],curve)
      advance(a)
      for(let j=1;j<=6;j++) {
        const t=j/6
        advance(along(along(a,p,t),along(p,b,t),t))
      }
    }
    advance(points.at(-1));line.push(points.at(-1))
    return line
  }

  // Reject lookalikes by comparing silhouettes on the small reading grid.
  const letters=[], masks=[]
  for(let tries=0;letters.length<64;tries++) {
    const shape=swing(), mask=new Set(), path=coast(shape.points)
    if(path.length>138+tries*.14 || path.length<30) continue
    for(const [x,y] of path) {
      const u=17*(.065+(x-.065)*.87/shape.width), v=y*17
      for(let j=floor(v)-1;j<=floor(v)+1;j++) for(let i=floor(u)-1;i<=floor(u)+1;i++) {
        if((i+.5-u)**2+(j+.5-v)**2<.76) mask.add(j*17+i)
      }
    }
    if(masks.some(other=>{
      let same=0
      for(const cell of mask) if(other.has(cell)) same++
      return same>min(.48,.325+tries*.00027)*(mask.size+other.size)
    })) continue
    letters.push(shape);masks.push(mask)
  }

  function run(id,count,single=false) {
    const key=single ? -1-id : count*64+(id&63)
    if(cache.has(key)) return cache.get(key)
    const stem=vocabulary[id&63], points=[]
    let offset=0
    for(let i=0;i<count;i++) {
      const mark=letters[(single ? id : stem[i]??id+i*13)&63]
      if(i) {
        const a=points.at(-1), b=mark.points[0]
        const gap=.13+reach**2*.45, level=mix((a[1]+b[1])/2,rail,pull)
        const y=mix(a[1],level,1-drag), v=mix(b[1],level,1-drag), x=offset+.065
        points.push([x+gap*gate,mix(y,.5+flip*.41,spring)],
          [x+gap*(1-gate),mix(v,.5-flip*.41,spring)])
        offset+=gap
      }
      for(const [x,y] of mark.points) points.push([offset+x,y])
      offset+=mark.width
    }
    const width=offset+.13, line=coast(points)
    if(rtl) for(const p of line) p[0]=width-p[0]
    if(single) for(const p of line) p[0]=.065+(p[0]-.065)*.87/offset
    const result={line,width:single ? 1 : width}
    cache.set(key,result)
    return result
  }

  // Constant shutter time. The biased aperture opens where movement slows.
  function beam(line,small) {
    const path=new Path2D(), gain=.027+.031*pen, rim=[]
    for(let i=0;i<line.length;i++) {
      const [x,y]=line[i], p=line[max(0,i-5)], q=line[min(i+5,line.length-1)]
      const dx=q[0]-p[0], dy=q[1]-p[1], speed=hypot(dx,dy)/.23
      const bias=abs(dx*cos(nib)+dy*sin(nib))/.23
      const load=mix(bias,(1-speed)**2+.36,sync*.78)
      const fade=min(1,(line.length-i)*.084,i*.084+.05)
      const light=gain*mix(1,min(1,load),.49+contrast*.51)
      const radius=small ? .032+.28*light : .004+light*fade
      const a=line[i-1]||line[i], b=line[i+1]||line[i]
      const u=b[0]-a[0], v=b[1]-a[1], d=hypot(u,v)||1
      if(d<.039) {
        path.moveTo(x+radius,y);path.arc(x,y,radius,0,2*PI)
      }
      rim.push([x,y,v/d*radius,-u/d*radius])
    }
    path.moveTo(rim[0][0]+rim[0][2],rim[0][1]+rim[0][3])
    for(const side of [1,-1]) {
      for(const [x,y,u,v] of rim) path.lineTo(x+side*u,y+side*v)
      rim.reverse()
    }
    path.closePath()
    return path
  }
  function ink(ctx,mark,x,y,w,h,color,opacity=1) {
    ctx.save()
    ctx.translate(x,y-h/2);ctx.scale(w/mark.width,h)
    ctx.globalAlpha*=opacity
    const small=h<=56
    ctx.fillStyle=color
    ctx.fill(mark[small]??=beam(mark.line,small))
    ctx.restore()
  }
  function sign(id,x,y,size,color,opacity=1,ctx=c) {
    if(color) ink(ctx,run(id,1,true),x-size/2,y,size,size,color,opacity)
    return size
  }
  function word(id,x,y,size,color,count=4,limit=count*size,ctx=c) {
    if(!count || limit<=0 || size<=0) return 0
    const mark=run(id,count), h=min(size,limit/mark.width), w=min(limit,h*mark.width)
    if(color) ink(ctx,mark,x,y,w,h,color)
    return w
  }
  return {sign,word}
}

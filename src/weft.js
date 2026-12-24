import { stream } from './score.js'

const {min,max,abs,cos,sin,floor,ceil}=Math
const faces=new WeakMap()

// Cancel shared edges as the dies lift off the bed. The two sides of a
// slit have distinct node numbers. At a corner take the rightmost exit.
function boundaries(mask,X,Y) {
  const edges=new Map(),paths=[]
  function node(i,j) {
    return (j && Y[j]===Y[j-1] ? j-1 : j)*32+(i && X[i]===X[i-1] ? i-1 : i)
  }
  function edge(a,b) {
    const back=edges.get(b)
    if(back?.delete(a)) {
      if(!back.size) edges.delete(b)
    } else {
      if(!edges.has(a)) edges.set(a,new Set())
      edges.get(a).add(b)
    }
  }
  for(let j=0;j<Y.length;j+=2) for(let i=0;i<X.length;i+=2,mask>>>=1) if(mask&1) {
    const a=node(i,j),b=node(i+1,j),c=node(i+1,j+1),d=node(i,j+1)
    edge(a,b);edge(b,c);edge(c,d);edge(d,a)
  }
  while(edges.size) {
    const first=edges.keys().next().value,points=[]
    let a=first,dx=0,dy=0
    do {
      const x=a%32,y=a>>5, options=edges.get(a)
      points.push([X[x],Y[y]])
      let b=options.values().next().value
      if(options.size>1) for(const k of options) if(dx*((k>>5)-y)>dy*(k%32-x)) b=k
      options.delete(b);if(!options.size) edges.delete(a)
      dx=b%32-x;dy=(b>>5)-y;a=b
    } while(a!==first)
    paths.push(points.filter(([x,y],i)=>{
      const [u,v]=points.at(i-1),[p,q]=points[(i+1)%points.length]
      return (x-u)*(q-y)!==(y-v)*(p-x)
    }))
  }
  return paths
}

// Compare each impression at reading size, after folding and carving.
// A scanline is a 16-bit word; crossing an edge flips its remaining bits.
function impression(strokes) {
  const rows=new Uint16Array(16)
  for(const line of strokes) for(const [i,[x,y]] of line.entries()) {
    const [u,v]=line.at(i-1)
    for(let j=ceil(min(y,v)*16-.5);j<max(y,v)*16-.5;j++) {
      const at=u*16+(j+.5-v*16)*(x-u)/(y-v)
      rows[j]^=-1<<ceil(at-.5)
    }
  }
  return rows
}

function distance(a,b) {
  let n=0
  for(let i=0;i<16;i++) for(let z=a[i]^b[i];z;z&=z-1) n++
  return n
}

// Bore through the broadest unbroken piece, leaving enough metal to
// survive reduction. The bearing and cross-section belong to the edition.
function bore(ink,strokes,sides,phase) {
  const run=new Uint8Array(16)
  let x,y,w,h,area=0
  for(let j=0;j<16;j++) for(let i=0;i<16;i++) {
    run[i]=ink[j]>>i&1 ? run[i]+1 : 0
    let depth=run[i]
    for(let k=i;k>=0 && depth>=5;k--) {
      depth=min(depth,run[k])
      const span=i+1-k
      if(depth>=5 && span>=5 && span*depth>area) {
        w=span;h=depth;area=w*h;x=i+1-w/2;y=j+1-h/2
      }
    }
  }
  if(area<30) return
  // A slit thinner than one sample must not acquire a bridge of ink.
  for(const pts of strokes) for(const [i,[u,v]] of pts.entries()) {
    const [p,q]=pts.at(i-1)
    const a=(u*16-x)/(w-1.6),b=(v*16-y)/(h-1.6)
    const dx=(p-u)*16/(w-1.6),dy=(q-v)*16/(h-1.6)
    const t=max(0,min(1,-(a*dx+b*dy)/(dx*dx+dy*dy)))
    if((a+t*dx)**2+(b+t*dy)**2<.25) return
  }
  return Array.from({length:sides},(_,i)=>{
    const a=phase+i*2*Math.PI/sides
    return [(x+cos(a)*(w-2.7)/2)/16,(y+sin(a)*(h-2.7)/2)/16]
  })
}

function foundry(book) {
  const seed=book.pages[0].seed^0x77656674
  const r=stream(seed),int=n=>floor(n*r())
  const cols=3+int(4),rows=max(3,ceil((13+int(7))/cols))
  const reverse=r()<.38, load=.38+r()*.24, inside=r(), reach=r()
  const dies=Array.from({length:2+int(4)},()=>[1+int(cols*.62),1+int(rows*.69),int(4)])
  const split=r(),transpose=r()<.5
  function rule(n,part) {
    const gap=.24+.14*r(),weights=Array.from({length:n},()=>.65+r()*.9)
    const sum=weights.reduce((a,b)=>a+b),line=[]
    let end=0
    for(let i=0;i<n;i++) {
      const cut=part && i && (split>.71 || i===floor(n/2)) ? gap/n : 0
      if(cut) line[i*2-1]-=cut/2
      line.push(end+cut/2,end+=weights[i]/sum)
    }
    return line
  }
  const X=rule(cols,split>.34),Y=rule(rows,split>.91)
  const round=r(),chisel=r()**1.5,heal=r(),angle=(r()-.5)*.8
  const curl=r()**2*(r()<.5 ? -1 : 1), rake=r()**2*(r()<.5 ? -1 : 1)
  const taper=(r()-.5)*1.3, arch=(r()-.5)*.8
  const width=.59+r()*.65, tracking=.04+.14*r(),lock=r()
  const height=r()**1.2*.54,baseline=r(),soft=r()<.58
  const punch=stream(seed^73542),sides=punch()<.43 ? 20 : 3+floor(punch()*4),phase=punch()*3
  function warp(x,y) {
    x-=.5;y-=.5
    let u=x*(1+taper*y)+angle*y,v=y
    if(abs(curl)>.42) {
      const arc=curl*(split>.71 ? 2.45 : 4.85), radius=1/arc+y*.32
      u=radius*sin(x*arc);v=radius*cos(x*arc)-1/arc
    } else {
      u+=rake*(.5-abs(y))
      v+=arch*(soft ? u*u*1.65 : abs(u))
    }
    return transpose ? [v,u] : [u,v]
  }
  function carve(points) {
    const line=[]
    for(const [j,[x,y]] of points.entries()) {
      const [u,v]=points.at(j-1),[p,q]=points[(j+1)%points.length]
      const turn=(x-u)*(q-y)-(y-v)*(p-x)
      const cut=(turn<0 ? heal : chisel)*.495
      const s=min(cut,.23/(abs(x-u)+abs(y-v))), t=min(cut,.23/(abs(x-p)+abs(y-q)))
      const k=round>.45 ? 7 : 1
      for(let i=0;i<=k;i++) {
        const a=(1-i/k)**2*s,b=(i/k)**2*t
        line.push([x+(u-x)*a+(p-x)*b,y+(v-y)*a+(q-y)*b])
      }
    }
    const edge=[]
    for(const [i,[x,y]] of line.entries()) {
      const [u,v]=line.at(i-1)
      const steps=ceil(max(abs(x-u),abs(y-v))*(soft ? 16 : 5))
      for(let j=0;j<steps;j++) edge.push(warp(u+(x-u)*j/steps,v+(y-v)*j/steps))
    }
    return edge
  }
  const upright=r(), twist=r()*Math.PI*.74
  const grain=stream(seed^0x29473), tooth=grain(), diagonal=grain()*.76-.38
  const incline=grain(), z=grain()*.24
  function cast(mask) {
    const outline=boundaries(mask,X,Y).map(carve)
    // Hinges are part of the die, not a rotation of the finished page.
    // A punch may swing open while the other parts keep their alignment.
    for (const [j,line] of outline.entries()) {
      if ((mask>>(j%12)&3)*.26<=upright) continue
      const [a,b]=line[0], k=(mask>>j&1) ? twist : -twist
      for (const p of line) {
        const x=p[0]-a,y=p[1]-b
        p[0]=a+x*cos(k)-y*sin(k);p[1]=b+y*cos(k)+x*sin(k)
      }
    }
    const all=outline.flat(),xx=all.map(p=>p[0]),yy=all.map(p=>p[1])
    const lo=min(...xx),top=min(...yy),w=max(...xx)-lo,h=max(...yy)-top
    const cap=1-height*((mask%7)/6),off=baseline*(1-cap)
    const flip=abs(curl)>.42 && mask%3===0
    const strokes=outline.map(line=>line.map(([x,y])=>{
      let u=(x-lo)/w,v=(y-top)/h
      if (incline<.42) {
        u=.5+(u-.5)*(.64+.36*v)+diagonal*v*(1-v)
        v=.5+(v-.5)*(.7+.3*Math.cos((u-.5)*Math.PI))
      } else if (incline>.7) {
        v=.5+(v-.5)*(.75+.25*Math.sin(u*Math.PI))+z*(u-.5)
      }
      return [flip && transpose ? 1-u : u,off+(flip && !transpose ? 1-v : v)*cap]
    }))
    return {strokes,width:max(.58,width*min(1.13,w))}
  }
  // Use either the plate or the pieces punched from it. Deepen or move a
  // die when a restrictive set of punches has exhausted its combinations.
  const stock=[],seen=new Set(),blank=new Uint16Array(16)
  for(let i=0;stock.length<176 && i<1600 && (i<720 || stock.length<64);i++) {
    let mask=0,area=0
    const goal=(load+.36*(r()-.5))*cols*rows
    for(let n=0;n<16 && area<goal;n++) {
      let [w,h,side]=dies[int(dies.length)]
      if(r()>reach || i>360) {w=1+int(w);h=1+int(h)}
      let x=int(cols-w+1),y=int(rows-h+1)
      if(r()>inside && i<360) {
        if(side%2) x=side===1 ? cols-w : 0
        else y=side===2 ? rows-h : 0
      }
      for(let j=y;j<y+h;j++) for(let k=x;k<x+w;k++) {
        const bit=1<<(j*cols+k)
        if(!(mask&bit)) {mask|=bit;area++}
      }
    }
    if(!reverse) {mask^=(1<<(cols*rows))-1;area=cols*rows-area}
    if(area<cols*rows*.27 || area>cols*rows*.72 || seen.has(mask)) continue
    seen.add(mask)
    const glyph=cast(mask),ink=impression(glyph.strokes)
    const hole=tooth>.45 && bore(ink,glyph.strokes,sides,phase)
    if(hole) {
      glyph.strokes.push(hole)
      const aperture=impression([hole])
      for(let j=0;j<16;j++) ink[j]^=aperture[j]
    }
    const weight=distance(ink,blank)
    const d=min(80,weight-14,206-weight)
    stock.push({glyph,ink,d})
  }
  const forms=[]
  while(forms.length<64) {
    let at=0
    for(let i=1;i<stock.length;i++) if(stock[i].d>stock[at].d) at=i
    const [{glyph,ink}]=stock.splice(at,1)
    forms.push(glyph)
    for(const item of stock) item.d=min(item.d,distance(ink,item.ink))
  }

  function finish({strokes,width}) {
    const path=new Path2D(),left=Array(20).fill(1),right=Array(20).fill(0)
    for(const pts of strokes) {
      path.moveTo(...pts[0])
      for(let i=0;i<pts.length;i++) {
        const [u,v]=pts[i],[x,y]=pts.at(i-1)
        if(i) path.lineTo(u,v)
        const steps=1+floor(abs(y-v)*20)
        for(let k=0;k<=steps;k++) {
          const row=max(0,min(19,floor((y+(v-y)*k/steps)*20))),pos=x+(u-x)*k/steps
          left[row]=min(left[row],pos);right[row]=max(right[row],pos)
        }
      }
      path.closePath()
    }
    return {path,strokes,left,right,width}
  }
  const cache=[]
  return {tracking,lock,type:id=>cache[id&63]??=finish(forms[(id*27+13)&63])}
}

export function stamps(book) {
  if(!faces.has(book)) faces.set(book,foundry(book))
  return faces.get(book)
}

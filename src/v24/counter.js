import {stream} from '../base.js'

const {PI, sin, cos, min, max, floor} = Math

// A punch either stays inside the casting, breaks through one bank,
// or passes right through, separating two pieces of the same imprint.
export function counter(book) {
  const seed=book.pages[0].seed, cache=[]
  const r=stream(seed^0x636e7472)
  const sweep=r(), soft=r()**1.5, pressure=r(), split=r()**2, drift=r()-.5
  const slant=r()-.5, upright=r()<.5, taper=r(), tongue=r(), tilt=r()
  const seal=.13+.63*r(), twist=r(), step=r(), pin=r()

  // Every new air cell grows on an exposed edge. A single walk around
  // the joined facets leaves no printing seams between adjacent cells.
  function colony(r) {
    const rim=[[0,0],[1,0],[0,1]], cells=[rim.slice()]
    const n=5+floor((2+3*soft)*r())
    for(let trial=0;cells.length<n && trial<32;trial++) {
      const i=floor(r()*rim.length), a=rim[i], b=rim[(i+1)%rim.length]
      const c=cells.find(t=>t.includes(a)&&t.includes(b)).find(v=>v!==a&&v!==b)
      const p=[a[0]+b[0]-c[0],a[1]+b[1]-c[1]]
      if(rim.some(v=>v[0]===p[0]&&v[1]===p[1])) continue
      rim.splice(i+1,0,p);cells.push([a,p,b])
    }
    const outer=[], outlines=[outer], used=new Set()
    const axis=slant*PI+(upright ? 0 : PI/2)+(r()<tilt ? 0 : PI)
    function map([x,y],k=1) {
      x+=(.5+drift*.7)*y;y*=.82+step*.48
      return [cos(axis)*x-sin(axis)*y,sin(axis)*x+cos(axis)*y,k]
    }
    const mix=([x,y],[u,v],t)=>[x+(u-x)*t,y+(v-y)*t]
    for(const [i,a] of rim.entries()) {
      const b=rim[(i+1)%rim.length], cell=cells.find(t=>t.includes(a)&&t.includes(b))
      const c=cell.find(v=>v!==a&&v!==b)
      outer.push(map(a))
      if(used.has(cell) || r()<.27+.79*seal) continue
      used.add(cell)
      const h=.3+.21*r(), mid=mix(a,b,.5)
      outer.push(map(mix(a,b,.2),pin),map(mix(mix(a,mid,.71),c,h)),map(mix(mix(b,mid,.71),c,h)),map(mix(b,a,.2),pin))
    }
    for(const cell of cells) {
      if(used.has(cell) || (outlines.length>1 && r()>seal*.69)) continue
      // Share a wall between neighbouring cavities. An exposed rim needs
      // the full wall to itself, especially on the reading-size imprint.
      const center=mix(mix(cell[0],cell[1],.5),cell[2],1/3)
      for(const [i,a] of cell.entries()) {
        const b=cell[(i+1)%3], c=cell[(i+2)%3], m=mix(a,b,.5)
        const exposed=rim[(rim.indexOf(a)+1)%rim.length]===b
        if(exposed) {
          center[0]+=(c[0]-m[0])*.16;center[1]+=(c[1]-m[1])*.16
        }
      }
      outlines.push(cell.map(v=>map(mix(v,center,.41+.05*pressure))))
    }
    return outlines
  }

  function cast(r) {
    if(sweep>.9 || (sweep>.6 && step<.26)) return colony(r)
    const fan=sweep>.44, n=2+floor(r()*(fan ? 2.3 : 2.7)), outlines=[]
    const axis=(upright ? 0 : PI/2)+(r()<tilt ? PI : 0)+(fan ? floor(r()*4)*PI/2 : (r()-.5)*twist*.42)
    const turn=min(n*1.89,1.9+r()*(1.9+sweep*2))
    const width=.57+r()*.52, hand=r()<.5 ? 1 : -1
    const lean=(.21+.68*r())*hand
    let left=[], right=[]
    const close=()=>{ outlines.push(left.concat(right.reverse()));left=[];right=[] }
    function point(x,y,b=1) {
      y-=n/2
      let a=axis
      if(fan) {
        a+=turn*y/n
        x=(x*.83+1.65)*(1+lean*y/n)
        y=0
      } else {
        x=width*x+(slant*.9+hand*.14)*y
        y+=drift*x
      }
      return [cos(a)*x-sin(a)*y,(sin(a)*x+cos(a)*y)*(fan ? 1+drift*1.48 : 1),b]
    }
    const spine=Array.from({length:n+1},()=>fan ? 0 : (r()-.5)*1.12)
    for(let i=0;i<n;i++) {
      const cut=n>2 && i>0 && i<n-1 && r()<split*.82
      const end=!fan && (i===0 || i===n-1) && (i===(hand===1 ? 0 : n-1) || r()<.32)
      const side=end || cut ? 2 : r()<seal*.78 ? 0 : r()<(fan ? .26 : .5) ? -1 : 1
      const h=.19+.095*(1-pressure)+.04*r()
      const depth=.04+r()*.51, w=.69+r()*.64
      const offset=(r()-.5)*.16, pointy=r()<tongue
      const at=(x,y,b)=>point(x+spine[i]*(1-y)+spine[i+1]*y,y+i,b)
      if(end) {
        // The end chamber vents axially: give the two horns a shared,
        // off-centre throat rather than repeating the side punch.
        const direction=i===0 ? -1 : 1, high=r()<.5 ? 1 : -1
        const u=(r()-.5)*.51*w
        for(const s of [-1,1]) {
          const bank=s<0 ? left : right, h=s===high ? .69+r()*.29 : .04+r()*.42
          const tip=(x,y,b)=>at(x*w,.5+y*direction,b)
          const edge=[tip(.55*s,-.5),tip(s*1.16,-.18),tip(s,h,1-pin),
            tip(s*.36+u,h,1-pin),tip(s*.3+u,-.28)]
          bank.push(...(i ? edge : edge.reverse()))
        }
        continue
      }
      if(!side) {
        const l=-w*.39+offset, t=w*.49+offset
        outlines.push([at(l,.5-h),at(t,.5-h),at(t,.5+h,pointy ? 0 : 1),at(l,.5+h*(pointy ? .04 : 1))])
      }
      for(const s of [-1,1]) {
        const bank=s<0 ? left : right, open=side===s || cut
        const outer=w*(.99+.19*r()), lip=.32+.5*(1-taper)
        if(!bank.length) bank.push(at(s*outer*(.59+.54*r()),0))
        if(open) {
          bank.push(at(s*outer*(.55+r()*.7),.5-h,1-pin))
          if(cut) continue
          bank.push(at(-s*w*depth,.5-h*.81),at(-s*w*depth,.5+h*(pointy ? .04 : .85)))
          bank.push(at(s*outer*(.4+.68*r()),.5+h,1-pin))
        } else {
          bank.push(at(s*outer,.14),at(s*outer,.5+offset),at(s*outer,.86))
        }
        bank.push(at(s*(i===n-1 ? outer*(.57+.63*r()) : lip),1))
      }
      if(cut) {
        close()
        left.push(at(-w,.5+h));right.push(at(w,.5+h))
      }
    }
    close()
    return outlines
  }

  // Fit the printed curve, not the much larger box of its control points.
  function outline(loops) {
    const path=new Path2D(), rings=[]
    let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity
    function include(x,y) {
      x0=min(x0,x);y0=min(y0,y);x1=max(x1,x);y1=max(y1,y)
    }
    for(const loop of loops) {
      const n=loop.length, samples=[]
      rings.push(samples)
      for(let i=0;i<n;i++) {
        const [x,y,b]=loop[i], [u,v]=loop[(i+n-1)%n], [p,q]=loop[(i+1)%n]
        const k=.5*soft*b
        const a=x+(u-x)*k,c=y+(v-y)*k,d=x+(p-x)*k,e=y+(q-y)*k
        if(i) path.lineTo(a,c)
        else path.moveTo(a,c)
        path.quadraticCurveTo(x,y,d,e)
        include(a,c);include(d,e)
        const curve=t=>[x+(a-x)*(1-t)**2+(d-x)*t*t,y+(c-y)*(1-t)**2+(e-y)*t*t]
        samples.push([a,c])
        if(k>.11) {
          for(const t of [.25,.5,.75]) samples.push(curve(t))
        }
        samples.push([d,e])
        for(const t of [(x-a)/(2*x-a-d),(y-c)/(2*y-c-e)]) {
          if(t>0 && t<1) include(...curve(t))
        }
      }
      path.closePath()
    }
    const x=(x0+x1)/2, y=(y0+y1)/2, scale=.94/max(x1-x0,y1-y0)
    // Even/odd crossings at twice the reading size. No browser-dependent
    // antialiasing or GPU readback participates in choosing a glyph.
    const mask=new Uint32Array(32)
    for(const ring of rings) {
      let [u,v]=ring.at(-1)
      for(const [p,q] of ring) {
        const a=16+32*scale*(v-y), b=16+32*scale*(q-y)
        for(let j=Math.round(min(a,b));j<Math.round(max(a,b));j++) {
          const cross=u+(p-u)*(j+.5-a)/(b-a)
          mask[j]^=-1<<Math.round(16+32*scale*(cross-x))
        }
        u=p;v=q
      }
    }
    return {path,x,y,scale,mask}
  }

  // Count different pixels; compare in dictionary order, regardless of
  // which page happens to request a letter first.
  function difference(a,b) {
    let total=0
    for(let i=0;i<32;i++) {
      let bits=a[i]^b[i]
      while(bits) { bits&=bits-1;total++ }
    }
    return total
  }
  const empty=new Uint32Array(32)
  function make(id) {
    const r=stream(seed^Math.imul(id+1,0x9e3779b9))
    let best,score=-Infinity
    for(let trial=0;trial<14;trial++) {
      const g=outline(cast(r))
      g.area=difference(g.mask,empty)
      let quality=min(1,g.area/(146+143*pressure))
      for(const other of cache) {
        quality=min(quality,difference(g.mask,other.mask)/max(183,.33*(g.area+other.area)))
        if(quality<=score) break
      }
      if(quality>score) { best=g;score=quality }
      if(score>=1) break
    }
    return best
  }
  return (ctx,id,x,y,size,color)=>{
    while(cache.length<=id) cache.push(make(cache.length))
    const g=cache[id]
    ctx.save();ctx.translate(x,y);ctx.scale(size*g.scale,size*g.scale);ctx.translate(-g.x,-g.y)
    ctx.fillStyle=color;ctx.fill(g.path,'evenodd');ctx.restore()
  }
}

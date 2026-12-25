import {stream} from '../base.js'

const cache = new WeakMap()
const {sin,cos,PI} = Math

// Split the unrolled print, then wrap the cuts back round a bent axis.
function fragments(book,seed) {
  const r=stream(seed), patches=[]
  let plate=0
  const angle=PI*(book.orbit+r()-.5), sweep=6.4*r()**1.5+.04
  const twist=(r()-.5)*3, swell=r()*3, phase=r()*6.28, shear=(r()-.5)*.8
  const wave=(r()-.5)*(.12+book.bend*.31), pitch=4+r()*8
  const rough=.004+.027*book.stock, width=(.4+.22*r())/(1+sweep*.14)
  const lean=(r()-.5)*.6, split=r(), force=.03+.21*r()
  function cut(left,right,top,bottom,area,depth) {
    if(depth>0 && (area>.27 || (area>.03 && r()<.72))) {
      const p=.16+.62*r(), gap=(r()-.45)*.15
      if(r()<split) {
        cut(left,left+(right-left)*(p-gap),top,bottom,area*p,depth-1)
        cut(left+(right-left)*p,right,top,bottom,area*(1-p),depth-1)
      } else {
        cut(left,right,top,top+(bottom-top)*(p-gap),area*p,depth-1)
        cut(left,right,top+(bottom-top)*p,bottom,area*(1-p),depth-1)
      }
      return
    }
    const u=(left+right)/2,v=(top+bottom)/2,turn=angle+(r()-.5)*force*3
    const dx=force*(r()-.5+u),dy=force*(r()-.5+v)
    function map(x,y) {
      const t=left+x*(right-left), a=sweep*t
      const s=(top+y*(bottom-top))*width*(1+.46*sin(swell*PI*t+phase))
      const X=sin(a)/sweep-s*sin(a+twist*t)+shear*s
      const Y=(cos(sweep*.35)-cos(a))/sweep+s*cos(a+twist*t)+wave*sin(t*pitch+phase)+lean*t
      return [cos(turn)*X-sin(turn)*Y+dx,sin(turn)*X+cos(turn)*Y+dy]
    }
    const grain=stream(seed^Math.floor(area*1e8))
    function ribbon(x,y,w,h,ragged) {
      const points=[]
      const edge=(x,y,dx,dy,len)=>{
        const n=Math.max(2,Math.ceil(len*(ragged?440:100)))
        let d=0
        for(let i=0;i<n;i++) {
          const t=i/n
          d=d*.91+(grain()-.5)*rough*.6
          const [a,b]=map(x+dx*t,y+dy*t)
          const tatter=ragged?sin(t*PI)*d:0
          points.push([a+tatter,b+tatter*.53])
        }
      }
      edge(x,y,w,0,w*(right-left));edge(x+w,y,0,h,h*(bottom-top)*width)
      edge(x+w,y+h,-w,0,w*(right-left));edge(x,y+h,0,-h,h*(bottom-top)*width)
      return points
    }
    const layer=plate++%3
    patches.push({points:ribbon(0,0,1,1,r()<.75),layer})
    if(area>.04) {
      const off=(r()-.5)*.9
      patches.push({points:ribbon(off,.38+r()*.63,.65+r()*.7,.2+r()*.81,false),layer:(layer+1)%3,dots:true})
      const n=1+Math.floor(r()**2*11), y=r()<.5?-.05:1.04
      for(let j=0;j<n;j++) {
        patches.push({points:ribbon(r()*.46-.27,y+Math.sign(y)*j*.042,.54+r()*.84,.008+r()*.02,false),layer:(layer+2)%3})
      }
    }
  }
  cut(-.5,.5,-.5,.5,1,3+Math.floor(r()*4))
  return patches
}

function path(points) {
  const p=new Path2D()
  for(const [x,y] of points) p.lineTo(x,y)
  p.closePath()
  return p
}

function print(book,seed,w,h,dpr) {
  const patches=fragments(book,seed),r=stream(seed^0x6da32)
  const main=patches.filter(p=>!p.dots).flatMap(p=>p.points)
  const xs=main.map(p=>p[0]),ys=main.map(p=>p[1])
  const x0=Math.min(...xs),y0=Math.min(...ys),width=Math.max(...xs)-x0,height=Math.max(...ys)-y0
  // Estimate the painted area and centre of mass before cropping.
  const scale=68
  const test=new OffscreenCanvas(scale,scale).getContext('2d',{willReadFrequently:true})
  test.scale(scale,scale)
  for(const p of patches) {
    p.points=p.points.map(([x,y])=>[(x-x0)/width,(y-y0)/height])
    test.globalAlpha=p.dots ? .35 : 1
    test.fill(path(p.points))
  }
  let area=0,cx=0,cy=0
  const probe=test.getImageData(0,0,scale,scale).data
  for(let i=0;i<scale*scale;i++) {
    const weight=probe[4*i+3]/(255*scale*scale)
    area+=weight
    cx+=weight*(i%scale+.5)/scale
    cy+=weight*(Math.floor(i/scale)+.5)/scale
  }
  const zoom=Math.sqrt((.32+r()*.08)/area)
  const ax=zoom>1 ? cx/area : .25+r()*.5, ay=zoom>1 ? cy/area : .25+r()*.5
  const W=w*dpr,H=h*dpr,unit=Math.sqrt(W*H)/800
  for(const p of patches) {
    p.points=p.points.map(([x,y])=>[(ax+(x-ax)*zoom)*W,(ay+(y-ay)*zoom)*H])
    p.path=path(p.points)
  }
  const colors=[book.foil,book.dye,book.ink]
  if(r()<.5) colors.reverse()
  return colors.map((color,i)=>{
    const sheet=new OffscreenCanvas(Math.ceil(W*1.14),Math.ceil(H*1.14))
    const c=sheet.getContext('2d')
    c.translate(W*.07,H*.07)
    c.fillStyle=color
    const step=unit*(4+book.pen*7+i*.8)
    for(const p of patches.filter(p=>p.layer===i)) {
      if(!p.dots) {c.fill(p.path);continue}
      c.save();c.clip(p.path)
      const xs=p.points.map(p=>p[0]),ys=p.points.map(p=>p[1])
      const x0=Math.max(-W*.07,Math.min(...xs)),x1=Math.min(W*1.07,Math.max(...xs))
      const y0=Math.max(-H*.07,Math.min(...ys)),y1=Math.min(H*1.07,Math.max(...ys))
      c.beginPath()
      for(let y=y0,j=0;y<y1;y+=step,j++) for(let x=x0+(j%2)*step*.5;x<x1;x+=step) {
        const rad=step*(.34+.16*sin(.011*x/unit+.018*y/unit+i))
        c.moveTo(x+rad,y);c.arc(x,y,rad,0,PI*2)
      }
      c.fill();c.restore()
    }
    c.globalCompositeOperation='destination-out'
    // Dry patches left by a squeegee moving along the torn edge.
    for(const p of patches) if(!p.dots && p.layer===i && p.points.length>100) {
      const [x,y]=p.points[Math.floor(r()*p.points.length)]
      c.save();c.translate(x,y);c.rotate(book.orbit*PI)
      for(let j=0;j<350;j++) {
        const a=unit*(.5+r()**4*2.7)
        c.fillRect((r()-r())*unit*185,(r()-r())*unit*88,a*(1+r()**8*8),a*r())
      }
      c.restore()
    }
    return sheet
  })
}

export function tear(c,book,id,w,h,time,mouse) {
  const page=book.pages[id],matrix=c.getTransform()
  const dpr=Math.max(1,Math.min(2,Math.round(Math.hypot(matrix.a,matrix.b))))
  let state=cache.get(c)
  if(state?.page!==page || state.w!==w || state.h!==h || state.dpr!==dpr) {
    state={page,w,h,dpr,sheets:print(book,page.seed,w,h,dpr)}
    if (time) cache.set(c,state)
  }
  c.save()
  const frame=new Path2D()
  frame.rect(0,0,w,h)
  c.clip(frame)
  c.scale(1/dpr,1/dpr)
  const alpha=c.globalAlpha
  state.sheets.forEach((sheet,i)=>{
    const t=time*(.73+book.bend*.35),z=i-1.22
    const x=(.037*mouse[0]*z+.009*(sin(t+i*2)-sin(i*2))-.07)*w*dpr
    const y=(.045*mouse[1]*z+.012*(cos(t*1.23+i*3)-cos(i*3))-.07)*h*dpr
    c.globalAlpha=alpha*(i===0?1:.94)
    c.drawImage(sheet,Math.round(x),Math.round(y))
  })
  c.restore()
}

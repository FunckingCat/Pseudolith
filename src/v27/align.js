import {stream} from '../base.js'

const cache=new WeakMap()
const {sin,cos,min,max,abs,PI}=Math

function surface(w,h) {
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  return canvas.getContext('2d')
}

// A coarse contact print decides the fractures, never the final contours.
function fracture(word,w,h,book,seed) {
  const r=stream(seed^0x61786973), tiles=[]
  const n=240, m=min(480,Math.ceil(h*n/w)), grid=surface(n,m)
  grid.imageSmoothingQuality='high'
  grid.drawImage(word,0,0,n,m)
  const data=grid.getImageData(0,0,n,m).data, points=[]
  for(let i=0;i<n*m;i++) if(data[4*i+3]>12)
    points.push({x:(i%n+.5)*w/n,y:(Math.floor(i/n)+.5)*h/m})
  const grain=PI*(r()-.5), turn=PI*(r()-.5), beat=1+Math.floor(4*r()), phase=PI*2*r()
  const amount=5+Math.floor(14*book.spread+5*r())
  const size=min(w,h), sx=word.width/w, sy=word.height/h
  function cut(poly,ink,count,level) {
    let x0=w, x1=0, y0=h, y1=0
    for(const p of ink) {
      x0=min(x0,p.x);x1=max(x1,p.x);y0=min(y0,p.y);y1=max(y1,p.y)
    }
    if(count>1 && ink.length>8) {
      const a=grain+turn*level, bias=.2+.8*book.bend
      const angle=(x1-x0>y1-y0 ? 0 : PI/2)+bias*a+(r()-.5)*book.orbit
      const nx=cos(angle), ny=sin(angle), dot=p=>p.x*nx+p.y*ny
      for(const p of ink) p.d=dot(p)
      ink.sort((a,b)=>a.d-b.d)
      const left=1+Math.floor(r()*(count-1)), target=ink.length*left/count
      let pivot=0, best=-Infinity
      for(let i=1;i<ink.length;i++) {
        const gap=ink[i].d-ink[i-1].d
        if(gap<=0) continue
        const score=gap*book.stock-abs(i-target)*(ink.at(-1).d-ink[0].d)/ink.length
        if(score>best) {pivot=i;best=score}
      }
      if(pivot) {
        const d=(ink[pivot].d+ink[pivot-1].d)/2, lo=[],hi=[]
        let p=poly.at(-1), u=dot(p)-d
        for(const q of poly) {
          const v=dot(q)-d
          if((u<0)!==(v<0)) {
            const f=u/(u-v), joint={x:p.x+(q.x-p.x)*f,y:p.y+(q.y-p.y)*f}
            lo.push(joint);hi.push(joint)
          }
          if(v<0)lo.push(q);else hi.push(q)
          p=q;u=v
        }
        cut(lo,ink.slice(0,pivot),left,level+1)
        cut(hi,ink.slice(pivot),count-left,level+1)
        return
      }
    }
    const l=max(0,Math.floor((x0-2*w/n)*sx)), t=max(0,Math.floor((y0-2*h/m)*sy))
    const face=surface(min(word.width,Math.ceil((x1+2*w/n)*sx))-l,min(word.height,Math.ceil((y1+2*h/m)*sy))-t)
    const {width,height}=face.canvas
    for(const p of poly) face.lineTo(p.x*sx-l,p.y*sy-t)
    face.clip();face.drawImage(word,-l,-t)
    const side=surface(width,height)
    side.drawImage(face.canvas,0,0)
    side.globalCompositeOperation='source-in'
    const shine=side.createLinearGradient(0,height*r(),width,height*r())
    const flip=r()<book.tone, glint=.18+.64*r()
    shine.addColorStop(0,flip ? book.dye : book.foil)
    shine.addColorStop(glint-.08,flip ? book.dye : book.foil)
    shine.addColorStop(glint,book.ink)
    shine.addColorStop(glint+.15,flip ? book.foil : book.dye)
    shine.addColorStop(1,flip ? book.foil : book.dye)
    side.fillStyle=shine;side.fillRect(0,0,width,height)
    const x=(l+width/2)/sx, y=(t+height/2)/sy
    const u=(x-w/2)/w, v=(y-h/2)/size
    const wave=phase+PI*(u*beat+v*book.bend*4)
    const z=.65*sin(wave)+.35*(2*r()-1)
    const axis=grain+book.bend*wave+turn*z
    // Threads attach to actual high points along the fractured ink edges.
    const rim=[]
    for(let i=0;i<8;i++) {
      const a=i*PI/4, dx=cos(a),dy=sin(a)
      let best=-Infinity, tip
      for(const p of ink) {
        const d=p.x*dx+p.y*dy
        if(d>best) {tip=p;best=d}
      }
      if(!rim.includes(tip))rim.push(tip)
    }
    tiles.push({face:face.canvas,side:side.canvas,x,y,w:width/sx,h:height/sy,z,wave,axis,rim,
      rise:.62*cos(wave)+.38*(2*r()-1),roll:(r()-.5)*.95,tilt:.36+r()*.78,
      length:.084+.21*r()**2, layers:5+Math.floor(17*r()**2)})
  }
  if(points.length) cut([{x:0,y:0},{x:w,y:0},{x:w,y:h},{x:0,y:h}],points,amount,0)
  return tiles.sort((a,b)=>a.z-b.z)
}

export function align(c,book,id,w,h,time,mouse,lock,word) {
  if(lock===1) {c.drawImage(word,0,0,w,h);return}
  const seed=book.pages[id].seed
  let model=cache.get(word)
  if(!model || model.seed!==seed || model.w!==w || model.h!==h) {
    model={seed,w,h,tiles:fracture(word,w,h,book,seed)}
    cache.set(word,model)
  }
  const open=1-lock*lock*(3-2*lock), size=min(w,h), alpha=c.globalAlpha
  const [mx,my]=mouse
  for(const p of model.tiles) {
    const pulse=sin(p.wave+time*(.34+book.orbit*.48))
    const z=p.z+.1*pulse
    const turn=open*(p.roll+.13*pulse), axis=p.axis+.19*pulse
    const tilt=open*(p.tilt+.12*pulse+.19*mx), fold=cos(tilt)-1
    const u=cos(axis), v=sin(axis), depth=size*p.length*sin(tilt)
    const dx=u*depth, dy=v*depth, a=1+fold*u*u,b=fold*u*v,d=1+fold*v*v
    const rw=abs(a)*p.w+abs(b)*p.h+abs(dx),rh=abs(b)*p.w+abs(d)*p.h+abs(dy)
    const sx=(abs(cos(turn))*rw+abs(sin(turn))*rh)/2
    const sy=(abs(sin(turn))*rw+abs(cos(turn))*rh)/2
    const border=.02*open
    const scale=min((1+open*(.13+.55*max(0,1-w/h)))/(1-.45*z*open),w*(.5-border)/sx,h*(.5-border)/sy)
    const padX=scale*sx+border*w, padY=scale*sy+border*h
    const x=p.x+open*(w*(.07*z+.13*mx*z)+.02*size*pulse)
    const y=p.y+open*h*(.3*p.rise+.14*my*z+.026*pulse)
    c.save()
    c.translate(max(padX,min(w-padX,x)),max(padY,min(h-padY,y)))
    c.rotate(turn);c.scale(scale,scale)
    c.translate(-dx/2,-dy/2)
    // A packet narrows towards its far rim; its ruling follows that taper.
    const taper=book.orbit*open*(.48+.38*cos(p.wave))
    c.lineWidth=.85/scale;c.strokeStyle=p.z>0 ? book.foil : book.dye
    c.globalAlpha=alpha*open*.56
    c.beginPath()
    for(const point of p.rim) {
      const px=point.x-p.x, py=point.y-p.y
      const tx=px*a+py*b,ty=px*b+py*d
      c.moveTo(tx,ty);c.lineTo(tx*(1-taper)+dx,ty*(1-taper)+dy)
    }
    c.stroke()
    c.transform(a,b,b,d,0,0)
    // The local projection contracts the depth axis by cos(tilt).
    const span=depth/cos(tilt)
    for(let i=p.layers;i>0;i--) {
      const f=(i/p.layers)**(.56+1.6*book.pen), k=1-taper*f
      c.globalAlpha=alpha*open*(i===p.layers ? .94 : .12+.54*(1-f)**3)
      c.drawImage(p.side,span*f*u-p.w*k/2,span*f*v-p.h*k/2,p.w*k,p.h*k)
    }
    c.globalAlpha=alpha*(1-open*(.15-.12*z))
    c.drawImage(p.face,-p.w/2,-p.h/2,p.w,p.h)
    c.restore()
  }
}

import {stream} from '../base.js'

const {PI,sin,cos}=Math, tau=2*PI

// A frond is a row of articulated chambers. Slits and pores are holes
// through this chamber only: another chamber behind it blocks the light.
function chamber(r,swelling,teeth,hollow,tail,flare) {
  const p=new Path2D(), a=.12+.62*swelling, b=.16+r()*.62
  p.moveTo(0,-.09)
  p.bezierCurveTo(a*.8,-.12,a*.5-flare,-1,a,-1)
  p.bezierCurveTo(a+.21+flare,-1,.88,-.08,1,-.04)
  p.lineTo(1,.04)
  p.bezierCurveTo(.8,.22,b+.14,.29,b,.36+flare)
  p.bezierCurveTo(.12,.52,.24,.14,0,.09)
  p.closePath()
  if(hollow>.46 || flare<0) {
    p.moveTo(a-.13,-.24)
    p.bezierCurveTo(a-.02,-1.14,a+.27,-.67,a+.12,-.29)
    p.quadraticCurveTo(a-.07,.03,a-.13,-.24)
    p.closePath()
  }
  for(let i=0;i<teeth;i++) {
    const u=i/teeth, x=a+(.94-a)*u, y=-.82*(1-u)**1.5
    const l=(.1+r()*.2)*(1-u)
    p.moveTo(x,y)
    p.quadraticCurveTo(x+.04,y-.6*l,x+l,y-2.6*l)
    p.quadraticCurveTo(x+.06,y-.5*l,x+.024,y+.15)
    p.closePath()
  }
  for(let i=0;i<hollow*11;i++) {
    const x=.25+i*.045
    const depth=.05+r()*.06
    if(hollow>.55) {
      p.moveTo(x+.012,.122)
      p.ellipse(x,.122,.012,depth,0,0,tau)
    } else {
      p.moveTo(x,.13)
      p.quadraticCurveTo(x+.1,-.05,a+.01*i,-depth*7)
      p.quadraticCurveTo(x+.1,0,x+.02,.13)
      p.closePath()
    }
  }
  for(let i=0;i<tail;i++) {
    const x=1.1+r()*.63, y=(i-tail*.5)*.51
    p.moveTo(.86,-.05)
    p.bezierCurveTo(1.16,-.5,1.14,y,x,y)
    p.bezierCurveTo(1.18,y-.13,1.16,-.42,.86,.025)
    p.closePath()
    p.moveTo(x+.016,y)
    p.ellipse(x,y,.016,.06,0,0,tau)
  }
  return p
}

function anatomy(event) {
  const r=stream(event), rows=1+Math.floor(13*r()**2), rays=1+Math.floor(Math.min(7,24/rows)*r()**2)
  const turn=r()<.5 ? PI : r()*2.4, links=2+Math.floor(3*r())
  const curl=r()*2-1, swell=r(), hollow=r(), comb=Math.floor(14*r()**3)
  const focus=r(), taper=r(), fork=r()*2.8-1.4, pulse=r()*4
  const fans=[], sparse=rows*rays<3, bloom=sparse && links<4
  const flare=sparse && !bloom ? -.08 : stream(event^0xb4e)()**2*.65-.11
  for(let j=0;j<rows;j++) {
    const u=rows===1 ? .5 : j/(rows-1)
    const size=(.82+r()*.36)*(.25+.75*(1-Math.abs(focus-u))**taper)
    const bones=[]
    for(let k=0;k<links;k++) {
      const tail=k===links-1 ? Math.floor(6*r()**2)+(bloom ? 5 : 0) : 0
      bones.push({shape:chamber(r,swell,comb,hollow,tail,flare),len:(.55+r())*size/links,
        girth:((bloom ? .27 : .09)+r()**2*.72)*(k===0 ? .7 : 1),bend:(r()-.5)*1.8})
    }
    fans.push({u,bones,twist:j*turn,spread:fork+.9*(u-.5),lag:u*pulse})
  }
  return {fans,rays,curl,sparse,reach:(.14+rows*.172)*(.6+r()),arch:r()*5-2.5}
}

// Bend the axial column, then sprout the fans in its moving normal plane.
// The only thing that changes between views is the projection.
function expose(body,book,now,yaw,pitch,roll,shift) {
  const parts=[], cy=cos(yaw),sy=sin(yaw),cp=cos(pitch),sp=sin(pitch)
  const cr=cos(roll),sr=sin(roll)
  function project(x,y,z) {
    x+=shift
    const X=x*cy-z*sy, Z=x*sy+z*cy, Y=y*cp-Z*sp
    const zoom=1+.14*Math.tanh(Z*cp+y*sp)
    return [(X*cr-Y*sr)*zoom,(X*sr+Y*cr)*zoom]
  }
  let x=0,y=0,z=0,previous
  for(const fan of body.fans) {
    const {u,twist,lag,bones,spread}=fan, beat=now-lag
    const axis=body.arch*(u-.5)+(.3+book.bend)*sin(beat+u*4)
    const ca=cos(axis),sa=sin(axis), stride=body.reach/body.fans.length
    x+=ca*stride; y+=sa*stride; z+=.42*cos(beat+u*6)*stride
    const root=project(x,y,z)
    if(previous) parts.push({a:previous,b:root,width:.018+.036*book.pen})
    previous=root
    for(let i=0;i<body.rays;i++) {
      let X=x,Y=y,Z=z,a=root,angle=spread+.74*sin(beat)
      for(const [k,bone] of bones.entries()) {
        const az=twist+tau*i/body.rays+k*body.curl+book.orbit*cos(beat-k*.6)
        angle+=bone.bend+body.curl*.77+(.28+book.bend*.45)*sin(beat-k*.92+i*.42)
        const n=cos(angle)*cos(az), d=sin(angle)
        X+=bone.len*(ca*d-sa*n); Y+=bone.len*(sa*d+ca*n); Z+=bone.len*cos(angle)*sin(az)
        const width=bone.len*bone.girth*(.48+book.pen)*(.37+.63*Math.abs(cos(az-yaw)))
        const b=project(X,Y,Z)
        parts.push({a,b,width,shape:bone.shape})
        a=b
      }
    }
  }
  return parts
}

function grain() {
  const g=new OffscreenCanvas(283,251).getContext('2d'), r=stream(9783)
  const img=g.createImageData(283,251)
  for(let i=0;i<img.data.length;i+=4) {
    img.data[i]=img.data[i+1]=img.data[i+2]=r()>.5 ? 255 : 0
    img.data[i+3]=r()**2*23
  }
  g.putImageData(img,0,0)
  return g.canvas
}

let last,body,noise
export function shadow(c,book,id,w,h,t,phase,mouse) {
  const {event,view}=book.pages[id], r=stream(view^121)
  if(last!==event) { body=anatomy(event); last=event }
  const yaw=(stream(view)()-.5)*4+(t-.5)*.8+mouse[0]*.78, pitch=(r()-.5)*2.1+mouse[1]*.8
  const roll=(r()-.5)*1.7+book.angle+(w<h ? PI/2 : 0)
  const now=phase*(.42+.45*book.orbit)+book.angle
  const {paper,ink,dye,foil,haze}=book
  const shots=[], count=body.sparse ? 5 : 3+Math.floor(book.spread*4)
  let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity
  for(let i=0;i<count;i++) {
    const u=i/(count-1), delay=u*(body.sparse ? .6+book.bend : .9+book.bend*1.6)
    const parts=expose(body,book,now-delay,yaw,pitch,roll,(u-.5)*(.2+book.orbit))
    shots.push(parts)
    for(const {a,b,width} of parts) {
      left=Math.min(left,a[0]-width,b[0]-width); right=Math.max(right,a[0]+width,b[0]+width)
      top=Math.min(top,a[1]-width,b[1]-width); bottom=Math.max(bottom,a[1]+width,b[1]+width)
    }
  }
  const scale=Math.min(w/(right-left),h/(bottom-top))*(.88+.17*r())
  const dx=w*.5-scale*(left+right)*.5, dy=h*.5-scale*(top+bottom)*.5
  c.save()
  c.globalAlpha=1; c.fillStyle=paper; c.fillRect(0,0,w,h)
  const light=c.createRadialGradient(w*.46,h*.38,0,w*.5,h*.5,Math.hypot(w,h)*.54)
  light.addColorStop(0,paper); light.addColorStop(.49,paper); light.addColorStop(.84,haze); light.addColorStop(1,ink)
  c.fillStyle=light; c.globalAlpha=.68; c.fillRect(0,0,w,h)
  for(let i=count-1;i>=0;i--) {
    c.globalAlpha=i ? .74-i*.27/count : .94
    c.fillStyle=!i ? ink : i>=(count/2) ? dye : foil
    for(const {a,b,width,shape} of shots[i]) {
      const x=(b[0]-a[0])*scale,y=(b[1]-a[1])*scale,len=Math.hypot(x,y)||1
      const s=Math.min(width*scale/len,2)
      c.save()
      c.transform(x,y,-y*s,x*s,a[0]*scale+dx,a[1]*scale+dy)
      if(shape) c.fill(shape,'evenodd')
      else c.fillRect(-.045,-.5,1.09,1)
      c.restore()
    }
  }
  noise??=grain()
  c.globalAlpha=1; c.fillStyle=c.createPattern(noise,'repeat'); c.fillRect(0,0,w,h)
  c.restore()
}

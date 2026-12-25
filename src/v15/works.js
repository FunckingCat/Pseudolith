import { writing } from '../v14/script.js'
import { stream } from '../base.js'

const {PI,min,max} = Math

// A conduit is an address. The name on the illuminated sign matches the
// destination printed in the dispatch and its margin.
export function works(c,book,id,w,h,t,phase,script) {
  const {pages,lean,spread,pen,orbit} = book
  const page=pages[id], r=stream(page.seed), air=book.vapour, lamp=book.signal
  const {sign,word}=script
  const unit=min(w,h), cx=w*page.axis, cy=h*(.27+.52*r())
  const freight=spread>.46, stack=(book.imprint+page.use+page.depth)%3
  const transit=phase*.046+t*.65
  const metal='#090d15', iron='#17232a'
  function rect(x,y,width,height,color,alpha=1) {
    c.globalAlpha=alpha;c.fillStyle=color;c.fillRect(x,y,width,height)
  }
  function line(x,y,x1,y1,color,weight=1) {
    c.beginPath();c.moveTo(x,y);c.lineTo(x1,y1);c.lineWidth=weight;c.strokeStyle=color;c.stroke()
  }
  function glow(x,y,radius,color) {
    const g=c.createRadialGradient(x,y,0,x,y,radius)
    g.addColorStop(0,color);g.addColorStop(1,'transparent')
    c.globalCompositeOperation='lighter'
    rect(x-radius,y-radius,2*radius,2*radius,g,.37)
    c.globalCompositeOperation='source-over'
  }
  c.save()
  c.beginPath();c.rect(0,0,w,h);c.clip()
  const light=c.createRadialGradient(cx,cy,1,cx,cy,max(w,h)*.8)
  light.addColorStop(0,book.flare);light.addColorStop(.24,air);light.addColorStop(.92,metal)
  rect(0,0,w,h,light)
  // Sliced girder fields. The setback of each wall follows the next arm.
  for (let z=0;z<4;z++) {
    const width=unit*(.028+.036*z), pitch=width*(.72+spread)
    const count=Math.ceil(w/pitch)+5
    c.save()
    c.translate((t-.5)*lean*unit*z*.36,0)
    for (let i=-3;i<count;i++) {
      const x=i*pitch, arm=page.spine[(i+3)%page.spine.length].at(-1)
      const reach=(.22+.55*r()+.22*arm[1])*h
      const base=z%2 ? -h*.2 : h*1.14
      const y=base+(z%2 ? reach : -reach)
      const a=.1+.18*z
      if (Math.abs(x-cx)<w*(.04+z*.051)) continue
      const d=width*(.35+r())
      rect(x,y,d,base-y,metal,a)
      rect(x,y,d*.12,base-y,iron,a)
      rect(x,y,d,2,book.flare,a*.33)
      for (let k=0;k<19;k++) {
        const offset=(base-y)*r(), x0=x+d*r()
        rect(x0,y+offset,d*r()*.3,.75+z*.43,r()<.3?lamp:book.flare,r()*.73)
      }
      if (z>1) {
        rect(x+d*.85,y+d*.6,2,base-y,metal)
        rect(x+d*.9,y+d*.6,1,base-y,book.flare,.45)
      }
    }
    c.restore()
  }
  // The cut of the plant determines what sits in the middle distance:
  // a furnace aperture, an open cable yard, or a suspended transfer platform.
  if (stack===0) {
    c.save()
    c.translate(cx,cy); c.rotate(lean*.53); c.scale(1,.48+orbit*.62)
    const size=unit*(.125+r()*.245)
    for (let j=0;j<13;j++) {
      c.strokeStyle=j%4 ? metal : lamp; c.globalAlpha=j%4 ? .71 : .55
      c.lineWidth=j%4 ? unit*.008 : unit*.003
      c.beginPath(); c.arc(0,0,size*(1+j*.029),0,2*PI); c.stroke()
    }
    c.rotate(t*.74+phase*.032)
    for (let j=0;j<132;j++) {
      c.rotate(2*PI/132)
      rect(-size*.012,size*.94,size*.024,size*(j%11 ? .063 : .52),metal)
      if (!(j%11)) rect(-size*.033,size*1.41,size*.065,size*.065,lamp)
    }
    glow(0,0,size*.9,book.flare); c.restore()
  } else if (stack===1) {
    const cables=6+page.branches*3
    for (let i=0;i<cables;i++) {
      const x=w*r(), y=h*(.26+.49*r())
      const size=unit*(.018+r()*.08)
      line(x,0,x,y,iron,size*.06)
      rect(x-size*.5,y,size,size*.71,metal)
      rect(x-size*.41,y+size*.09,size*.08,size*.53,lamp)
      rect(x-size*.22,y+size*.09,size*.6,size*.19,air)
      rect(x-size*.22,y+size*.38,size*.32,size*.14,book.flare)
    }
  } else {
    const y=h*(.25+.4*r()),d=unit*(.056+.08*pen)
    c.save(); c.translate(0,y); c.rotate(lean)
    rect(0,-d*.13,w*1.3,d,metal)
    for (let i=0;i<60;i++) {
      const x=i*w*.021
      rect(x,0,w*.016,d*r(),iron)
      if (i%2) rect(x,d*.72,w*.012,1.5,book.flare,.76)
      if (i%8===0) line(x,0,x+d*2,-h,metal,unit*.008)
    }
    const x=w*((transit+page.axis)%1)
    rect(x,0,d*.63,d*.72,lamp); glow(x,d*.31,d*1.6,lamp)
    c.restore()
  }
  // Suspended tracks step down through the mist and share a vanishing point.
  const count=page.links.length
  const orientation=page.direction
  for (let k=0;k<count;k++) {
    const joint=page.joints[k%page.joints.length]
    const s=(k+1)/count, d=unit*(.011+.09*s*s)
    const x=(orientation>0)!==(freight && k%2===1) ? w : 0
    const y=h*(.11+.78*s+joint.y*.5)+d*(t-.5)
    const vx=cx+(x-cx)*.07, vy=cy+(y-cy)*.075+(freight ? joint.x*h*.7 : 0)
    c.globalAlpha=.46+s*.53
    for (let j=0;j<3;j++) {
      const depth=d*(1-j*.35)
      line(vx,vy+depth*.12,x,y+depth,j===1 ? iron : metal,depth*.34)
    }
    line(vx,vy,x,y,lamp,max(1,d*.031))
    c.globalAlpha=.92
    for (let j=1;j<24;j++) {
      const p=(j/24)**2, a=vx+(x-vx)*p,b=vy+(y-vy)*p
      if (j%7===0) line(a,b,a,b-d*(.4+p),metal,p*2)
      rect(a,b+d*.55*p,p*d*.16,d*.05,book.flare,.65)
    }
    const u=(phase*(.07+.06*r())+r()+t*.5)%1
    const px=vx+(x-vx)*u, py=vy+(y-vy)*u
    glow(px,py,d*.59+6,lamp)
    rect(px,py,d*.18+1,2.4,'#ffffe8')
  }
  const side=orientation===1?0:w
  c.save()
  c.translate(side,0);c.scale(orientation,1)
  const span=w*(.08+.23*pen), height=h*(.48+.38*r())
  const x0=span*.87, y0=h*(.15+.18*r())
  rect(0,0,span*.7,h,metal)
  for (let j=0;j<22;j++) {
    const x=span*r(), d=span*(.02+.075*r())
    rect(x,0,d,h,j%3?iron:metal)
    rect(x+d,0,1.3,h,air,.7)
    for (let k=0;k<6;k++) rect(x-1,r()*h,d+2,1.5,metal)
  }
  for (let j=0;j<10;j++) {
    const y=y0+r()*height, sag=(.09+r()*.4)*h
    c.globalAlpha=.9;c.strokeStyle=metal;c.lineWidth=.6+1.5*r()
    c.beginPath(); c.moveTo(x0,y)
    c.quadraticCurveTo(w*(.46+.14*r()),y+sag,w*1.2,y-h*r()*.67); c.stroke()
  }
  const breadth=min(unit*.122,span*.82), top=h*(.09+.46*r())+unit*t*.08
  if (book.hand===2) {
    c.translate(x0,top);c.rotate(-PI/2);c.translate(-breadth,0)
  } else c.translate(x0,top)
  rect(0,0,breadth,breadth*3.47,metal)
  rect(breadth*.08,breadth*.08,breadth*.84,breadth*3.31,lamp)
  glow(breadth*.5,breadth*1.5,breadth*2.7,lamp)
  c.globalAlpha=1
  c.translate(breadth*.5,breadth*.47);c.scale(orientation,1)
  sign(page.district,0,0,breadth*.63,metal)
  c.translate(0,breadth*.79); c.rotate(PI/2)
  word(id,0,0,breadth*.56,metal,book.vocabulary[id].length,breadth*1.97)
  c.restore()
  const fall=(phase*unit*.41+t*h*.53)
  for (let i=0;i<190;i++) {
    const x=r()*w, y=(r()*h+fall*(.34+.66*r()))%h
    c.globalAlpha=r()*.33
    line(x,y,x+lean*unit*.013,y+unit*.025*r(),book.flare,.48)
  }
  c.restore()
}

export function print(c,book,id,w,h,t) {
  works(c,book,id,w,h,t,t*6,writing(c,book))
}

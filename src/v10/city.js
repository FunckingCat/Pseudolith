import { stream } from '../base.js'

const tau = Math.PI*2

// A district is generated in local coordinates so its roof, openings and
// insignia are identical on the skyline and on its own page.
function tower(c,book,id,x,y,height,sign) {
  const {masonry,basalt,haze,fire,sky,pages} = book
  const r = stream(pages[id].seed)
  const width = .18+.27*r()+.16*(masonry===0)
  const tiers = 2+Math.floor(r()*5)
  c.save()
  c.translate(x,y)
  c.scale(height,height)
  function block(x,y,w,h,color,alpha=1) {
    c.globalAlpha = alpha
    c.fillStyle = color
    c.fillRect(x,y,w,h)
  }
  function face(width,base,h) {
    const left = -width/2, top = base-h
    const seam = width*(r()-.8)*.45
    block(left,top,width,h+.002,basalt)
    block(left,top,seam-left,h,haze,.28+r()*.33)
    block(seam,top,width/2-seam,h,sky,.24)
    for (let j=0;j<13;j++) block(left+r()*width,top,width*(.006+.04*r()),h,basalt,.1+.35*r())
    const n = Math.max(3,Math.floor(width*31))
    for (let j=0;j<n;j++) {
      const x = left+width*(j+.5)/n
      block(x,top+.018,.006,h*.46,basalt)
      if (r()<.32) block(x,top+.018,.004,h*.18,fire)
    }
    block(left-.009,top-.004,width+.018,.009,haze,.91)
    block(left-.012,top+.005,width+.024,.012,basalt)
  }
  const crown = -.72
  for (let j=0;j<tiers;j++) {
    const f=j/tiers
    const span = masonry===0 ? 1-.64*f : masonry===1 ? .56+.2*Math.cos(f*9) : masonry===2 ? .4+.66*f : .86-.22*f
    face(span*width,crown*f,-crown/tiers)
  }
  c.globalAlpha = 1
  c.fillStyle = basalt
  c.beginPath()
  if (masonry===1) c.arc(0,crown,width*.44,Math.PI,tau)
  else if (masonry===2) {
    c.moveTo(-width*.73,crown-.19); c.quadraticCurveTo(0,crown+.04,width*.73,crown-.19)
    c.lineTo(width*.45,crown); c.lineTo(-width*.45,crown)
  } else {
    const tip = masonry===0 ? .16 : .38
    c.moveTo(-width*tip,crown); c.lineTo(-width*.09,-1)
    c.lineTo(width*.09,-1); c.lineTo(width*tip,crown)
  }
  c.fill()
  if (masonry===3) {
    c.lineWidth=.016; c.strokeStyle=fire; c.beginPath(); c.arc(0,-.94,width*.5,0,tau); c.stroke()
  }
  for (let j=0;j<4;j++) {
    const x=(r()-.5)*width*.36
    const h=.12+.23*r()
    block(x,crown-h,.003,h,basalt)
    block(x,crown-h,.009,.009,fire)
  }
  block(-width*.21,-.37,width*.42,.37,basalt)
  block(-width*.095,-.23,width*.19,.23,fire)
  block(-width*.077,-.213,width*.154,.213,sky,.73)
  c.globalAlpha=1
  sign(id,0,-.301,.086,fire)
  if (masonry>1) {
    for (const side of [-1,1]) {
      block(side*width*.42-.03,-.57,.06,.24,book.dye)
      sign(id,side*width*.42,-.506,.045,basalt)
    }
  }
  c.restore()
}

export function city(c,book,id,w,h,t,sign) {
  const {sky,haze,basalt,dusk,fire,pages,orbit,lean,masonry} = book
  const page = pages[id], r = stream(page.seed)
  const horizon = h*(.68+.08*orbit)
  const unit = Math.min(w,h)
  const wash = c.createLinearGradient(0,0,0,horizon)
  wash.addColorStop(0,sky); wash.addColorStop(1,haze)
  c.fillStyle = wash; c.fillRect(0,0,w,h)
  if (dusk) {
    c.fillStyle = '#fff'
    for (let i=0;i<190;i++) {
      c.globalAlpha = r()*.74; c.fillRect(w*r(),horizon*r(),1+r(),1)
    }
    c.globalAlpha = 1
  }
  const lightX = w*(1-page.axis)+unit*.09*t, lightY = h*(.19+.23*r())
  const disk = unit*(.065+.18*orbit)
  c.fillStyle = fire; c.beginPath(); c.arc(lightX,lightY,disk,0,tau); c.fill()
  if (masonry%2) {
    c.strokeStyle=basalt; c.lineWidth=unit*.006; c.beginPath()
    c.ellipse(lightX,lightY,disk*1.86,disk*.21,lean- .16,0,Math.PI); c.stroke()
  }
  for (let j=0;j<4;j++) {
    c.fillStyle = basalt; c.globalAlpha=.12+j*.077
    c.beginPath(); c.moveTo(0,horizon)
    const phase=r()*tau
    for (let i=0;i<=200;i++) {
      const a=i/200
      const rise = .14+.086*Math.sin(a*7+phase)+.055*Math.cos(a*17+phase)+.02*r()
      c.lineTo(w*a,horizon-h*(rise*(1.16-j*.19)+.043*Math.sin(36*a+t*j)))
    }
    c.lineTo(w,horizon); c.fill()
  }
  c.globalAlpha=1
  const offset = (t-.5)*w*.08
  for (let i=0;i<95;i++) {
    const x = w*r()+offset, height=h*(.022+r()**3*.19)
    c.fillStyle = basalt
    c.fillRect(x,horizon-height,height*(.14+.27*r()),height+1)
    if (r()<.4) c.fillRect(x,horizon-height*1.44,1,height*.5)
  }
  const fog = c.createLinearGradient(0,horizon-h*.32,0,horizon)
  fog.addColorStop(0,'transparent'); fog.addColorStop(1,haze)
  c.globalAlpha=.49; c.fillStyle=fog; c.fillRect(0,horizon-h*.32,w,h*.32); c.globalAlpha=1
  const districts = page.links.filter(k=>pages[k].depth>page.depth)
  if (!districts.length) districts.push(id)
  const anchors = []
  for (const [j,dest] of districts.entries()) {
    const x = w*((j+.5)/districts.length)+offset
    const height = Math.min(w/districts.length*1.25,h*(.36+r()*.26))
    tower(c,book,dest,x,horizon,height,sign)
    anchors.push([x,horizon-height*.58])
  }
  const floor = c.createLinearGradient(0,horizon,0,h)
  floor.addColorStop(0,sky); floor.addColorStop(1,basalt)
  c.fillStyle = floor; c.fillRect(0,horizon,w,h-horizon)
  if (masonry===0) {
    const x = anchors[0][0]
    for (let i=0;i<30;i++) {
      const p=i/30, half=unit*(.033+.48*p*p),y=horizon+(h-horizon)*p*p
      c.fillStyle=basalt; c.fillRect(x-half,y,half*2,5+p*16)
      c.fillStyle=haze; c.fillRect(x-half,y,half*2,.6+p*1.2)
    }
  } else {
    for (let j=0;j<490;j++) {
      const y = r(), x = r()
      c.fillStyle = Math.abs(x*w-lightX)<disk*r() ? fire : haze
      c.globalAlpha = .08+.47*r()
      c.fillRect(x*w+Math.sin(y*71+t*17)*5,horizon+y*(h-horizon),r()*unit*.09,.6+y*1.2)
    }
    c.globalAlpha=1
  }
  return anchors
}

// The institution seen from inside: the doors, banners and canopy are
// projected towards the same vanishing point as the offering on the dais.
export function hall(c,book,id,w,h,t,sign,section) {
  const {basalt,haze,sky,fire,dye,masonry,pages} = book
  const page = pages[id], r = stream(pages[page.district].seed)
  const cx = w*(.45+.1*r()), cy = h*(.51+.08*r()), unit=Math.min(w,h)
  const floor = c.createLinearGradient(0,cy,0,h)
  floor.addColorStop(0,haze); floor.addColorStop(1,basalt)
  c.fillStyle=basalt; c.fillRect(0,0,w,h)
  c.fillStyle=floor; c.fillRect(0,cy,w,h-cy)
  c.strokeStyle=basalt; c.lineWidth=1
  for (let j=-12;j<=12;j++) {
    c.beginPath(); c.moveTo(cx,cy); c.lineTo(cx+j*unit*.33,h); c.stroke()
  }
  const radius = unit*(.19+.13*r())
  const light = c.createLinearGradient(0,-1,0,1)
  light.addColorStop(0,sky); light.addColorStop(1,fire)
  const opening = new Path2D()
  for (const [x,y] of section) opening.lineTo(x,y)
  opening.closePath()
  const crown = cy-radius*.96
  const stretch = book.hand===1 ? .7 : book.hand===2 ? 1.53 : 1.1
  const rings = 3+masonry
  for (let j=rings;j>=0;j--) {
    c.save()
    c.translate(cx,crown)
    const size = radius*(1+j*(.094+t*.08))
    c.scale(size*stretch,size)
    if (book.hand===2) c.rotate(book.lean*j*.52)
    if (!j) {
      c.clip(opening)
      c.fillStyle=light
      c.fillRect(-1,-1,2,2)
    } else {
      c.strokeStyle = j===1 ? fire : j%2 ? sky : haze
      c.lineWidth = j%2 ? .07 : .009
      c.stroke(opening)
    }
    c.restore()
  }
  sign(page.district,cx,crown,radius*.53,basalt)
  const colonnade = book.hand===1 || book.hand===2
  if (!colonnade) {
    // The low galleries carry either cable-suspended lamps or an angular stair.
    for (const side of [-1,1]) {
      for (let i=0;i<7;i++) {
        const f=(i+.5)/7
        const x=cx+side*w*(.23+.28*f), y=cy+h*(.12+f*.23)
        if (book.hand===0) {
          const drop=cy*(.28+f*.7+.21*Math.sin(f*9+t*2))
          c.fillStyle=haze; c.fillRect(x,0,1,drop)
          c.fillStyle=fire; c.beginPath(); c.arc(x,drop,unit*(.006+f*.016),0,tau); c.fill()
          c.strokeStyle=sky; c.lineWidth=2; c.beginPath(); c.ellipse(x,y,unit*.056,unit*.01,0,0,tau); c.stroke()
        } else {
          const width = w*(.06+i*.006)
          c.fillStyle=basalt; c.fillRect(x-width/2,cy-h*.025*i,width,y-cy+h*.025*i)
          c.fillStyle=dye; c.fillRect(x-width/2,cy-h*.025*i,width,3)
          c.fillStyle=sky; c.fillRect(x-side*width*.4,cy-h*.025*i,width*.12,y-cy+h*.025*i)
        }
      }
    }
  }
  for (let i=0;colonnade && i<8;i++) {
    const z = .15*Math.pow(1.42,i+t*.6)
    const height=z*h, bottom=cy+height*.3
    for (const side of [-1,1]) {
      const x=cx+side*unit*z*.49
      const width=z*unit*(.064+.052*book.pen)
      c.save(); c.translate(x,bottom); c.scale(side,1)
      c.fillStyle=basalt; c.fillRect(-width*.8,-height,width*1.6,height)
      c.fillStyle=sky; c.fillRect(-width*.79,-height,width*.38,height)
      c.fillStyle=haze; c.fillRect(-width*.8,-height,width*.05,height)
      for (const offset of [0,.054,.78,.85]) {
        c.fillStyle=basalt; c.fillRect(-width,-height*offset-width*.32,width*2,width*.32)
        c.fillStyle=fire; c.fillRect(-width,-height*offset-width*.32,width*2,1.3*z)
      }
      if ((i+1)%3===0) {
        c.fillStyle=dye; c.fillRect(-width*2.1,-height*.78,width*1.2,height*.36)
        sign(page.district,-width*1.5,-height*.65,width*.8,basalt)
      }
      c.restore()
    }
  }
  for (let j=0;j<4;j++) {
    const width=unit*(.19+j*.062)
    c.fillStyle=basalt; c.fillRect(cx-width/2,h*.67+j*unit*.038,width,unit*.044)
    c.fillStyle=fire; c.fillRect(cx-width/2,h*.67+j*unit*.038,width,2)
  }
  return [cx,h*.67]
}

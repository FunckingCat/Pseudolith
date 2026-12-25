import { stream } from '../base.js'

const {PI, sin, cos, abs, min, max, floor} = Math

// Partition the stock before cutting. A new die may divide an old window.
function split(fields,r,bias) {
  const i = fields.reduce((a,f,i)=>f[2]*f[3]>fields[a][2]*fields[a][3] ? i : a,0)
  const [x,y,w,h] = fields.splice(i,1)[0], k = .24+r()*.52
  if (w*(bias+r())>h*(1.5-bias)) fields.push([x,y,w*k,h],[x+w*k,y,w*(1-k),h])
  else fields.push([x,y,w,h*k],[x,y+h*k,w,h*(1-k)])
}

// A sequence of long convex cuts and bites into the edge. The vertices
// travel with the die; the inset and pressure change from sheet to sheet.
function die(path,[x,y,w,h],seed,book,z,t) {
  const r = stream(seed), corners = 3+floor(book.orbit*5+r()*3)
  const a = r()*PI, round = r() < book.bend+.22, points = []
  const exp = min(1,.3+book.bend*.94)
  const s = .26 + .18*z + .085*t
  function pt(u,d,punch=0) {
    const angle = a+2*PI*u/corners
    const dx=cos(angle),dy=sin(angle), scale=min(.5,s*d)/max(abs(dx),abs(dy))**exp
    const X=x+w*(.5+scale*dx), Y=y+h*(.5+scale*dy)
    if (!punch) points.push([X,Y])
    else {
      path.moveTo(X+punch,Y)
      path.arc(X,Y,punch,0,2*PI)
    }
  }
  for (let i=0;i<corners;i++) {
    const d = .84+.28*r()+.14*cos(i*3+z*4+a)
    pt(i,d)
    if (r()<.06+book.pen*.56) {
      const bite = d*(.38+r()*.4)
      pt(i+.29,d); pt(i+.31,bite); pt(i+.71,bite); pt(i+.73,d)
      if (bite<.55 && book.hand!==3) {
        const radius=min(w,h)*.03
        pt(i+.51,bite+.17,radius)
        pt(i+.51,bite+.36,radius*.48)
      }
    }
  }
  const [u,v]=points.at(-1)
  if (round) path.moveTo((u+points[0][0])/2,(v+points[0][1])/2)
  else path.moveTo(...points[0])
  for (const [i,[x,y]] of points.entries()) {
    const [a,b]=points[(i+1)%points.length]
    if (round) path.quadraticCurveTo(x,y,(x+a)/2,(y+b)/2)
    else {
      path.lineTo(x,y)
      if (book.hand===3) path.lineTo(x,b)
    }
  }
  path.closePath()
}

export function inlay(c,book,id,w,h,t,phase,script) {
  const page=book.pages[id], r=stream(page.seed), m=min(w,h)
  const {paper,ink,dye,foil,signal,haze}=book
  const colors=[dye,foil,signal,haze]
  for (let i=3;i>0;i--) {
    const j=floor(r()*(i+1)); [colors[i],colors[j]]=[colors[j],colors[i]]
  }
  colors.splice(1,0,ink); colors.splice(4,0,paper)
  const count=1+floor(book.spread**2*8+r()*2), bias=book.pen*1.38
  const fields=[[-w*.12,-h*.12,w*1.24,h*1.24]]
  for (let i=1;i<count;i++) split(fields,r,bias)
  const middle=fields.slice()
  for (let i=0;i<page.branches;i++) split(middle,r,1-bias)
  const px=c.getTransform(), unit=m*Math.hypot(px.a,px.b)
  c.save()
  const bounds=new Path2D()
  bounds.rect(0,0,w,h); c.clip(bounds)
  c.fillStyle=colors[0]; c.fillRect(0,0,w,h)
  for (let i=0;i<6;i++) {
    const z=i/5, d=z-.45, cells=i>3 ? fields : middle
    c.save()
    c.translate(w*d*((t-.5)*.24+.055*sin(phase*.83+z)),h*d*((.5-t)*.33+.061*cos(phase*.62+z)))
    c.translate(w*.5,h*.5)
    c.rotate(page.tilt*(.35+(t-.5)*d*.7)+d*.04*cos(phase+z))
    c.translate(-w*.5,-h*.5)
    if (i) {
      const path=new Path2D()
      const span=max(w,h)
      path.rect(-span,-span,3*span,3*span)
      cells.forEach((f,j)=>die(path,f,(i>3 ? page.seed : page.seed^752)+j,book,z,t))
      c.fillStyle=colors[i]
      c.shadowColor='rgba(36,9,29,.56)'; c.shadowBlur=unit*.022
      c.shadowOffsetX=unit*.007; c.shadowOffsetY=unit*.014
      c.fill(path,'evenodd')
      c.shadowColor='transparent'
      c.clip(path,'evenodd')
      c.lineWidth=.004*m; c.strokeStyle='rgba(255,249,210,.62)'; c.stroke(path)
    } else {
      const disc=new Path2D()
      disc.arc(w*page.axis,h*.54,m*(.15+.45*book.orbit),0,2*PI)
      c.fillStyle=colors[3]; c.fill(disc)
      if (book.spread>.5) script.sign(id,w*.5,h*.5,m*1.17,ink)
    }
    for (const [j,[x,y,a,b]] of cells.entries()) {
      const size=min(a,b), k=page.links[j%page.links.length]
      if (!i && book.spread<=.5) script.sign(k,x+a*.53,y+b*.51,size*(.21+.28*book.orbit),ink)
      if (i===3 || i===5) script.sign(k,x+a*.16,y+b*.16,size*.17,i===3 ? paper : ink)
    }
    c.restore()
  }
  c.restore()
}

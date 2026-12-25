import { writing } from '../v14/script.js'
import { stream } from '../base.js'

const {PI,sin,cos,min,max,abs} = Math

// A printing matrix is a succession of cuts in a field. No object, camera
// or ground plane: each stroke alters the neighbouring lines' direction.
function matrix(book,page) {
  const r=stream(page.seed), root=stream(book.pages[0].seed^738)
  const shear=(root()-.5)*1.3, rigid=book.printed && root()<.76
  const lanes=2+Math.floor(root()*6)
  const tension=root()**2, interruptions=root()**3
  const forms=[]
  const cuts=page.spine.filter((_,i)=>!i || r()<.59).slice(0,lanes)
  for (const [j,line] of cuts.entries()) {
    const bend=(r()-.5)*.8
    const nodes=line.map(([x,y])=>[x+shear*y,y+bend*x])
    const dx=nodes.at(-1)[0]-nodes[0][0],dy=nodes.at(-1)[1]-nodes[0][1]
    const norm=max(.05,Math.hypot(dx,dy))
    const thickness=.062+r()**2*.31
    const pitch=20+Math.floor(root()*75)
    // A band can open, pinch to a point, or tear at a joint. Sibling
    // strokes inherit the pressure but not the position of the tear.
    const folds=nodes.map(()=>({
      twist:(r()-.5)*tension*5,
      pressure:1+tension*(r()*3-1.6),
      tear:r()<interruptions ? r()*.72 : 0
    }))
    const paths=[]
    for (let i=0;i<pitch;i++) {
      const u=i/pitch-.5
      const path=new Path2D()
      const offset=thickness*u, fracture=(i%13===0 ? r()-.5 : 0)*.055
      for (let k=0;k<nodes.length;k++) {
        const [x,y]=nodes[k]
        const {twist,pressure,tear}=folds[k]
        const s=(1+u*page.direction*.62)*offset*pressure
        const a=x+s*(dy+twist*dx)/norm+fracture,b=y+s*(twist*dy-dx)/norm+fracture
        if (!k || abs(u)*2<tear) path.moveTo(a,b)
        else if (rigid) {
          const [px,py]=nodes[k-1]
          const f=book.orbit*.63+.19
          path.lineTo(a+(px-x)*f,b+(py-y)*(1-f))
          path.lineTo(a,b)
        } else {
          const [px,py]=nodes[k-1]
          const warp=.1*sin(u*5+book.bend*PI+k)*(.34+book.orbit)
          path.bezierCurveTo(a+(px-x)*.7+warp,b+(py-y)*.83,a+(px-x)*.28,b+(py-y)*.28+warp,a,b)
        }
      }
      paths.push({path,weight:(.35+r()*.86)*thickness/pitch,breaks:r()>.87})
    }
    forms.push({paths,thickness,speed:root()*.6+.22,drop:r(),angle:Math.atan2(dy,dx),j})
  }
  return {forms,rigid}
}

const plates=new WeakMap()
export function exposure(c,book,id,w,h,t,phase,script) {
  const {pages,ink,dye,foil,paper,signal,lean,pen,spread}=book
  const page=pages[id]
  if (!plates.has(page)) plates.set(page,matrix(book,page))
  const {forms,rigid}=plates.get(page)
  const unit=min(w,h), r=stream(page.seed^2671)
  c.save()
  c.beginPath(); c.rect(0,0,w,h); c.clip()
  c.translate(w*.5,h*.5)
  const scale=unit*(1.04+spread*.19+t*.44)
  c.scale(scale,scale)
  c.rotate(page.tilt*.34+t*lean)
  c.lineCap=rigid ? 'square' : 'butt'
  c.lineJoin='bevel'
  // Diffuse the off-register pigment without blurring the typography.
  const bloom=book.bend*.31+.13
  for (const [j,line] of page.spine.slice(0,3).entries()) {
    const [u,v]=line.at(-1)
    const x=u*.65+sin(phase*.21+j)*.11, y=v*.65+cos(phase*.17+j)*.085
    const halo=c.createRadialGradient(x,y,0,x,y,bloom)
    halo.addColorStop(0,j ? dye : foil); halo.addColorStop(1,'transparent')
    c.fillStyle=halo;c.globalAlpha=book.dark ? .54 : .31
    c.fillRect(x-bloom,y-bloom,bloom*2,bloom*2)
  }
  c.globalAlpha=1
  // Cyan and ember behave as independent spot inks. Reserve the bright
  // key for one advancing edge, never tint every line equally.
  for (const form of forms) {
    const {paths,thickness,speed,drop,angle,j}=form
    const sweep=.5+.46*sin(phase*speed+drop*6+t*3)
    c.save()
    const split=(t-.15)*(.23+.16*spread)*(j%2 ? 1 : -1)
    c.translate(split*sin(angle),-split*cos(angle))
    const tint=j%2 ? foil : dye
    const light=c.createLinearGradient(-.52,-.37,.54,.43)
    light.addColorStop(0,ink);light.addColorStop(max(.01,sweep-.08),tint)
    light.addColorStop(sweep,signal);light.addColorStop(min(.99,sweep+.05),tint);light.addColorStop(1,ink)
    const register=(dx,dy,color,width,alpha)=>{
      c.save();c.translate(dx,dy)
      c.lineWidth=width;c.globalAlpha=alpha;c.strokeStyle=color
      c.stroke(paths[Math.floor(paths.length*.5)].path);c.restore()
    }
    if (!j && thickness<.2 || drop>.67) {
      register(.026,-.012,tint,thickness*1.03,.82)
      register(-.02,.022,foil,thickness*.69,.52)
      register(0,0,paper,thickness*.94,1)
    }
    for (const [k,p] of paths.entries()) {
      const ridge=abs(sweep-k/paths.length)
      c.strokeStyle=rigid && j%2===0 ? ink : light
      c.lineWidth=max(.49/scale,p.weight*(rigid ? .93 : .71))
      c.globalAlpha=rigid ? .9 : .39+.55*cos(k/paths.length*3+drop)**2
      if (p.breaks) c.setLineDash([.006,.001,.031,.013])
      c.stroke(p.path)
      if (p.breaks) c.setLineDash([])
      if (ridge<.017) {
        c.strokeStyle=signal;c.lineWidth=max(1/scale,.0028)
        c.globalAlpha=.78;c.stroke(p.path)
      }
    }
    c.restore()
  }
  // A sharp register in the foreground.
  const [x,y]=page.spine[0][1]
  c.translate(x*.52,y*.67)
  c.rotate(-page.tilt*.34)
  c.lineWidth=.0011
  for (let i=0;i<24;i++) {
    const u=(r()-.5)*.94,v=(r()-.5)*.68
    const l=.004+.08*r()**4
    c.fillStyle=i%4 ? ink : dye;c.globalAlpha=.46+r()*.43
    c.fillRect(u,v,l,.0013)
    if (i%7===0) c.fillRect(u,v-.012,.0013,.024)
  }
  c.globalAlpha=1
  const stamp=.072+pen*.039
  c.fillStyle=ink;c.fillRect(-stamp*.5,-stamp*.5,stamp,stamp)
  script.sign(page.district,0,0,stamp*.7,paper)
  c.restore()
}

export function print(c,book,id,w,h,t) {
  exposure(c,book,id,w,h,t,t*6,writing(c,book))
}

import { stream } from './score.js'

const {PI,sin,cos,min,hypot,atan2} = Math

// A district grows towards the cuts in a letter. Each new house loses its
// claim once a road passes close to it. Stems amalgamate instead of crossing.
function grow(page,book) {
  const r=stream(page.seed^99317)
  const shoots=[], trunks=[]
  const points=page.spine.flatMap(line=>line.slice(1).flatMap(([x,y],j)=>{
    const [u,v]=line[j]
    const n=6+Math.floor(hypot(x-u,y-v)*74)
    return Array.from({length:n},()=>{
      const a=r(),f=r()*2*PI,s=.014+book.spread*.12*r()
      return [u+a*(x-u)+s*cos(f),v+a*(y-v)+s*sin(f)]
    })
  }))
  const step=.018+.024*book.pen
  const joint=page.spine[0][0]
  trunks.push({x:joint[0],y:joint[1],q:0,weight:1})
  let frontier=points
  for (let turn=0;turn<90 && frontier.length;turn++) {
    const votes=new Map(),remaining=[]
    for (const point of frontier) {
      let best=Infinity,closest
      for (const node of trunks) {
        const d=(node.x-point[0])**2+(node.y-point[1])**2
        if (d<best) { best=d; closest=node }
      }
      if (best<(step*1.76)**2) continue
      remaining.push(point)
      const vote=votes.get(closest) || [0,0]
      vote[0]+=(point[0]-closest.x)/Math.sqrt(best)
      vote[1]+=(point[1]-closest.y)/Math.sqrt(best)
      votes.set(closest,vote)
    }
    const previous=trunks.length
    for (const [base,[u,v]] of votes) {
      const a=atan2(v,u)+(r()-.5)*book.bend*.83
      const x=base.x+step*cos(a),y=base.y+step*sin(a)
      if (trunks.some(n=>(x-n.x)**2+(y-n.y)**2<(step*.58)**2)) continue
      const node={x,y,q:base.q+1,base,weight:1}
      trunks.push(node)
      for (let n=base;n;n=n.base) n.weight++
    }
    if (trunks.length===previous) break
    frontier=remaining
  }
  for (const node of trunks.slice(1)) {
    const angle=atan2(node.y-node.base.y,node.x-node.base.x)
    const length=step*(.35+1.55*r())
    const count=2+Math.floor(r()*3)
    for (let i=0;i<count;i++) {
      const k=r(),side=r()<.5 ? 1 : -1
      const x=node.base.x+k*(node.x-node.base.x)-side*sin(angle)*step*.46
      const y=node.base.y+k*(node.y-node.base.y)+side*cos(angle)*step*.46
      shoots.push({x,y,angle,length:length*side,width:step*(.06+r()*.21),q:node.q})
    }
  }
  return {trunks,shoots}
}

const districts = new WeakMap()

export function settlement(c,book,page,x,y,unit,phase) {
  if (!districts.has(page)) districts.set(page,grow(page,book))
  const {trunks,shoots}=districts.get(page)
  const {ink,dye,foil}=book
  c.save()
  c.translate(x,y)
  const zoom=unit*1.18
  c.scale(zoom,zoom)
  c.rotate(page.tilt*.37)
  c.lineCap='round'
  for (const {x,y,base,weight,q} of trunks.slice(1)) {
    c.beginPath();c.moveTo(base.x,base.y);c.lineTo(x,y)
    c.strokeStyle=weight>12 ? ink : dye
    c.globalAlpha=.44+.26*sin(q*.28-phase*.92)
    c.lineWidth=(.52+Math.log2(weight)*.45)/unit
    c.stroke()
  }
  for (const s of shoots) {
    c.save()
    c.translate(s.x,s.y)
    c.rotate(s.angle)
    const light=sin(s.q*.29-phase)
    c.globalAlpha=.19+.26*(1+light)
    c.fillStyle=light>.83 ? foil : ink
    c.fillRect(0,0,s.width,s.length)
    c.restore()
  }
  c.restore()
  return trunks
}

// Resolve the branch only at rest. Neither an incoming wave nor moving the
// pointer toward a station should cause it to jump to the neighbouring arm.
export function stations(trunks,tips,origin,w,h,angle,dir) {
  const unit=min(w,h)*.68, [cx,cy]=origin
  const available=trunks.map(node=>{
    const x=unit*1.18*(node.x*cos(angle)-node.y*sin(angle))
    const y=unit*1.18*(node.y*cos(angle)+node.x*sin(angle))
    return {x:x+cx,y:y+cy,angle:atan2(y,x),radius:hypot(x,y),node}
  }).filter(({x,y})=>x>unit*.075 && x<w-unit*.075 && y>unit*.075 && y<h-unit*.075 &&
    (w<h*1.04 ? y>h*.25 : dir>0 ? x>w*.37 : x<w*.63))
  const chosen=[]
  for (const tip of tips) {
    if (!available.length) break
    const score=a=>{
      const separation=min(...chosen.map(b=>hypot(a.x-b.x,a.y-b.y)),unit*.32)
      return separation*(1+.41*cos(a.angle-tip.theta))+.21*a.radius-a.node.weight*.15
    }
    const best=available.reduce((a,b)=>score(a)>score(b) ? a : b)
    chosen.push(best)
    available.splice(available.indexOf(best),1)
  }
  return chosen
}

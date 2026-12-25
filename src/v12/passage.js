const {cos,sin,PI,atan2,hypot,min,max} = Math

// Assign a real arm of the inscription to each address. Start with the
// longest, then prefer tips far from the ones already occupied.
export function passages(page) {
  const strokes = page.spine.flatMap(line=>line.slice(1).map(([x,y],i)=>{
    const [u,v] = line[i]
    return {x,y,u,v,length:hypot(x-u,y-v)}
  }))
  const used = []
  const score = tip=>{
    const distance = used.map(p=>hypot(tip.x-p.x,tip.y-p.y))
    return min(1,...distance)*(.35+tip.length)
  }
  return page.links.map(id=>{
    const tip = strokes.reduce((a,b)=>score(a)>score(b) ? a : b)
    const reuse = used.filter(p=>p===tip).length
    used.push(tip)
    const {x,y,u,v} = tip
    const theta = atan2(y-v,x-u)+PI*.5*reuse
    return {x,y,u,v,theta,id}
  })
}

// Folding into a single junction gives radial navigation. A long stem instead
// carries two banks of alternating leaves; isolated arms retain their own sites.
function route(page,tip,i,w,h,travel) {
  const joint = page.joints[i%page.joints.length]
  const count = page.links.length, f = (i+.5)/count
  const unit = min(w,h)
  const vertical = w<h
  const angle = 2*PI*f+page.tilt+travel*page.direction*.74
  let x,y
  if (page.joints.length===1) {
    const r = .32+.075*sin(tip.theta+travel*PI)
    x = w*(.5+r*cos(angle))
    y = h*(.54+r*sin(angle))
  } else if (page.spine.length>count*2) {
    const a = .12+.76*f
    const b = .5+(i%2 ? -1 : 1)*(.18+.21*joint.weight/(1+joint.weight))
    x = w*(vertical ? b : a)
    y = h*(vertical ? a : b)
  } else {
    x = w*(.5+.34*Math.tanh(tip.x*3))
    y = h*(.5+.35*Math.tanh(tip.y*3))
  }
  // Far and near banks shear at different rates; the reading order is stable.
  const motion = unit*.093*sin(PI*travel)*page.direction
  return [x+motion*cos(tip.theta),y+motion*sin(tip.theta)]
}

// Repel coincident terminals before attaching the material, not just the
// link badge. Keep their stem fixed so the branch cannot drift into the title.
export function branches(page,tips,w,h,travel,cx,cy) {
  const unit=min(w,h), clearance=unit*.34
  const anchors=tips.map((tip,i)=>route(page,tip,i,w,h,travel))
  for (let step=0;step<12;step++) {
    for (const [i,a] of anchors.entries()) {
      for (let j=-1;j<anchors.length;j++) {
        if (j===i) continue
        const [x,y]=j<0 ? [cx,cy] : anchors[j]
        const distance=hypot(a[0]-x,a[1]-y)
        const push=max(0,clearance-distance)*(j<0 ? 1 : .53)
        if (!push) continue
        const angle=distance ? atan2(a[1]-y,a[0]-x) : tips[i].theta
        a[0]+=push*cos(angle)
        a[1]+=push*sin(angle)
      }
      a[0]=max(unit*.18,min(w-unit*.18,a[0]))
      a[1]=max(unit*.18,min(h-unit*.18,a[1]))
    }
  }
  return anchors
}

export function bridge(c,book,tip,root,end,size,phase) {
  const [x,y] = root,[u,v] = end
  const reach = min(size*.53,hypot(x-u,y-v)*.55)
  const midX = x+reach*cos(tip.theta), midY = y+reach*sin(tip.theta)
  const guide = f=>{
    const p = 1-f
    return [p*p*u+2*f*p*midX+f*f*x,p*p*v+2*f*p*midY+f*f*y]
  }
  c.save()
  c.beginPath()
  c.moveTo(x,y)
  c.quadraticCurveTo(midX,midY,u,v)
  c.globalAlpha *= .68
  c.strokeStyle = book.paper; c.lineWidth=3.5; c.stroke()
  c.strokeStyle = book.ink; c.lineWidth=1.1; c.stroke()
  c.strokeStyle = book.dye; c.lineWidth=2.3
  c.setLineDash([6,3,2,39]); c.lineDashOffset=-phase*(12+book.pen*18); c.stroke()
  c.restore()
  return guide
}

// Unroll the strands as a single swatch without the old navigation nodes.
export function print(c,book,id,w,h,t) {
  const page=book.pages[id],tips=passages(page)
  const ends=branches(page,tips,w,h,t,w*.5,h*.5)
  for(const [j,tip] of tips.entries()) {
    const [x,y]=ends[j]
    for(let i=-9;i<=9;i++) {
      const shift=i*w*.016
      bridge(c,book,tip,[w*.5+shift,h*.5],[2*x-w*.5,2*y-h*.5+shift],w,t*8+i)
    }
  }
}

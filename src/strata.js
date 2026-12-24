import { stream } from './score.js'

// Follow the shoreline of each flooded stroke. Edges are shared by neighbouring
// cells: 2*i runs east from vertex i, 2*i+1 south. A saddle keeps two islands.
function shore(field,n,level) {
  const next = new Map(), points = new Map()
  for (let i=0;i<field.length-n-1;i++) {
    const a=field[i], b=field[i+1], c=field[i+n+1], d=field[i+n]
    const mask=(a>level) | (b>level)<<1 | (c>level)<<2 | (d>level)<<3
    if (!mask || mask===15) continue
    const x=i%n, y=(i-x)/n, j=i*2
    const edges=[]
    if ((a>level)!==(b>level)) {
      points.set(j,[x+(level-a)/(b-a),y]); edges.push(j)
    }
    if ((b>level)!==(c>level)) edges.push(j+3)
    if ((c>level)!==(d>level)) edges.push(j+2*n)
    if ((d>level)!==(a>level)) {
      points.set(j+1,[x,y+(level-a)/(d-a)]); edges.push(j+1)
    }
    if (mask===5) edges.push(edges.shift())
    for (let k=0;k<edges.length;k+=2) {
      const p=edges[k], q=edges[k+1]
      const start=p===j ? a : p===j+3 ? b : p===j+2*n ? c : d
      if (start>level) next.set(p,q)
      else next.set(q,p)
    }
  }
  const loops=[]
  for (let i of next.keys()) {
    const path=[]
    while (next.has(i)) {
      path.push(points.get(i))
      const j=next.get(i); next.delete(i); i=j
    }
    if (path.length>5) loops.push(path)
  }
  return loops
}

// Ink spreads away from the pen. Each stroke has its own pressure and its
// own watershed. Opening a channel along the nib splits a ridge into banks.
const unit=64, mid=72, n=2*mid+1
function watershed({pen,bend,spread,hand},page,r) {
  const field=new Float32Array(n*n)
  const width=.045+.115*spread/(1+page.spine.length*.047), trench=Math.max(0,bend-.29)*2.9
  const fault=stream(page.seed^1811)
  const shear=fault()*1.25-.625, gap=.06+.24*fault(), fracture=fault()
  for (const [j,line] of page.spine.entries()) {
    let load=.14+.86*r()
    const offset=j && fault()<fracture ? Math.sign(line[1][0])*gap : 0
    for (let k=1;k<line.length;k++) {
      const [u0,y]=line[k-1], dy=line[k][1]-y
      const x=u0+offset+shear*y, dx=line[k][0]-u0+shear*dy
      const pressure=.1+.9*r(), radius=width*(j ? .48+.66*r() : 1.18)
      const left=Math.max(1,Math.floor(mid+(Math.min(x,x+dx)-radius)*unit))
      const right=Math.min(n-2,Math.ceil(mid+(Math.max(x,x+dx)+radius)*unit))
      const top=Math.max(1,Math.floor(mid+(Math.min(y,y+dy)-radius)*unit))
      const bottom=Math.min(n-2,Math.ceil(mid+(Math.max(y,y+dy)+radius)*unit))
      for (let row=top;row<=bottom;row++) {
        const v=(row-mid)/unit-y
        for (let col=left;col<=right;col++) {
          const i=row*n+col, u=(col-mid)/unit-x
          const s=Math.max(0,Math.min(1,(u*dx+v*dy)/(dx*dx+dy*dy)))
          const a=Math.abs(u-s*dx), b=Math.abs(v-s*dy)
          const d=(hand===1 ? a+b : hand===3 ? Math.max(a,b) : Math.sqrt(a*a+b*b))/radius
          if (d>=1) continue
          const h=load+(pressure-load)*s
          const z=h*(1-d**(.62+pen*3.9))-trench*Math.max(0,1-3*d)
          if (z>field[i]) field[i]=z
        }
      }
      load=pressure
    }
  }
  return field
}

// Slice across the relief. The two sides of the glyph control the height and
// drift of its shelves; open storeys expose the frame behind the cladding.
function relief(book,page) {
  const {pen,spread,orbit} = book
  const r=stream(page.seed), field=watershed(book,page,r)
  const layers=[], web=stream(page.seed^57021)
  const angle=orbit*6.28+.26*page.tilt, cs=Math.cos(angle), sn=Math.sin(angle)
  const pitch=.13+.77*web(), rise=110+1060*web()**2, count=5+Math.floor(spread*8)
  const side=Math.sign(book.lean), drift=side*(book.bend**2+web()**2)*.82
  let x0=Infinity, y0=Infinity, x1=-Infinity, y1=-Infinity, z=0
  let peak=0
  for (const v of field) peak=Math.max(peak,v)
  for (let j=0;j<count;j++) {
    const level=j/count
    const loops=shore(field,n,(.055+.92*level)*peak)
    const edge=new Path2D(), wall=new Path2D(), ribs=new Path2D(), lights=new Path2D()
    const bearing=Math.floor(level*page.cut.length/2)
    const profile=Math.abs(page.cut[bearing][0])
    const step=rise/count*(.35+2.7*r()**3)*profile
    const shift=page.cut.at(-1-bearing)[0]*96-drift*z
    z-=step
    const braces=new Path2D(), pylons=new Path2D(), wire=new Path2D()
    const open=web()<orbit**2*.63+.24
    const anchors=[]
    for (const loop of loops) {
      // Remove near-collinear samples before projecting the front faces.
      const points=[]
      for (let i=0;i<loop.length;i++) {
        const [u,v]=loop[i]
        if (points.length && i+1<loop.length) {
          const [a,b]=loop[i+1], [l,m]=loop[points.at(-1)[2]]
          if (Math.abs((u-l)*(b-m)-(v-m)*(a-l))<.05*(Math.abs(b-m)+Math.abs(a-l))) continue
        }
        const x=((u-mid)*cs-(v-mid)*sn)*(1000/unit)+shift
        const y=((u-mid)*sn+(v-mid)*cs)*(1000/unit)*pitch
        x0=Math.min(x,x0); x1=Math.max(x,x1)
        y0=Math.min(y+z,y0); y1=Math.max(y+z+step,y1)
        points.push([x,y,i])
      }
      if (level>.32 && points.length>8 && anchors.length<10) {
        const [x,y]=points[Math.floor(web()*points.length)]
        const mast=18+100*web()**2
        pylons.moveTo(x,y); pylons.lineTo(x,y-mast)
        pylons.moveTo(x+4,y); pylons.lineTo(x+4,y-mast*.68)
        lights.rect(x-2,y-mast-5,5,5)
        anchors.push([x,y-mast])
        y0=Math.min(y-mast+z,y0)
      }
      let [a,b]=points.at(-1)
      edge.moveTo(a,b)
      for (const [x,y] of points) {
        edge.lineTo(x,y)
        if (x<a) {
          wall.moveTo(a,b); wall.lineTo(x,y); wall.lineTo(x,y+step); wall.lineTo(a,b+step); wall.closePath()
          for (let s=Math.ceil(x/8)*8;s<a && step>9;s+=8) {
            const v=y+(b-y)*(s-x)/(a-x)
            if (open && s%24===0) {
              braces.moveTo(s,v); braces.lineTo(s,v+step)
              braces.moveTo(s+6,v); braces.lineTo(s+6,v+step)
            }
            if (r()<.7) {
              ribs.moveTo(s,v+2); ribs.lineTo(s,v+step*(.52+.48*r()))
            }
            if (r()<.38) lights.rect(s,v+step*.29,4,3)
          }
        }
        a=x; b=y
      }
      edge.closePath()
    }
    anchors.sort((a,b)=>a[0]-b[0])
    for (let k=1;k<anchors.length;k++) {
      const [x,y]=anchors[k-1], [a,b]=anchors[k]
      if (a-x<90) continue
      for (let m=0;m<2;m++) {
        wire.moveTo(x,y); wire.quadraticCurveTo((x+a)/2,Math.max(y,b)+(a-x)*(.22+.08*m),a,b)
      }
    }
    layers.push({edge,wall,ribs,lights,z,step,braces,wire,pylons,open})
  }
  return {layers,x0,x1,y0,y1,side}
}

const plates = new WeakMap()

export function strata(c,book,id,w,h,t,phase) {
  const {paper,ink,dye,foil}=book, page=book.pages[id]
  if (!plates.has(page)) plates.set(page,relief(book,page))
  const {layers,x0,x1,y0,y1,side}=plates.get(page)
  const spread=t*(y1-y0)*.57
  const s=Math.min(.86*w/(x1-x0),.82*h/(y1-y0+spread))
  c.save()
  const bounds=new Path2D()
  bounds.rect(0,0,w,h); c.clip(bounds)
  c.translate(w*.5,h*.5); c.scale(s,s); c.translate(-(x0+x1)/2,-(y0+y1)/2)
  c.lineJoin='round'; c.setLineDash([])
  const top=book.dark ? ink : paper, shade=book.dark ? paper : ink
  const fill=(path,color)=>{c.fillStyle=color; c.fill(path)}
  const line=(path,color,width)=>{c.strokeStyle=color; c.lineWidth=width; c.stroke(path)}
  c.save()
  c.translate(-side*59,37+spread*.5)
  const base=layers[0].edge
  line(base,foil,3)
  c.translate(side*8,-6)
  line(base,foil,9)
  c.translate(side*22,-20)
  fill(base,dye); line(base,dye,18)
  c.restore()
  for (const [j,{edge,wall,ribs,lights,z,step,braces,pylons,wire,open}] of layers.entries()) {
    c.save()
    c.translate(page.tilt*z*.12*t,z+(.5-j/(layers.length-1))*spread)
    if (open) line(braces,ink,3)
    else {
      fill(wall,shade)
      if (book.dark) {
        c.save(); c.globalAlpha*=.25; fill(wall,j%3 ? dye : foil); c.restore()
      }
    }
    line(ribs,j%3 ? dye : top,open ? 1.6 : 1.15)
    c.translate(0,step*.14); line(edge,dye,4); c.translate(0,-step*.14)
    fill(edge,j%4 ? top : foil)
    line(edge,shade,2)
    line(wire,dye,1.6)
    line(pylons,ink,2)
    c.globalAlpha*=.73+.27*Math.sin(phase*1.41+j)
    fill(lights,j%2 ? foil : top)
    c.restore()
  }
  c.restore()
}

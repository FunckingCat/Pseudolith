import { stream } from '../base.js'

const {PI,sin,cos,abs,min,max,sqrt} = Math
const tau = PI*2

// A roll of film grows around a bending axis. Its stretched edge inherits
// the notches of the type cutter. When the winding opens, the inner ply
// and the narrow webs joining the interrupted outer skins come into view.
function grow(book,page,t) {
  const {bend,spread,orbit,lean} = book
  // The casting stock is shared, but forks outside the root acquire their
  // own axis, lip and winding. A direct link still reconstructs the same piece.
  const r = stream(page.seed^317)
  const turn = r()**1.4*6.6 + page.tilt*.65 - t*1.7
  const twist = (r()-.5)*8 + 1.8*t
  const open = .3 + r()*.69
  const depth = .17 + .78*r(), scale = .22 + .23*r()
  const pitch = r()*tau + page.tilt*.48
  const lobes = 1+Math.floor(r()**1.45*2.9 + (scale<.275 ? 1 : 0))
  const start = PI*r()+page.tilt*.5, incline = .25+r()*1.04
  const wave = r()*.9, repeats = 1+Math.floor(3*r())
  const taper = r(), flutes = 2+Math.floor(r()*6)
  const gap = r(), count = 4+Math.floor(r()**2*22)
  const skew = r(), flare = r()**2, facet = r()**3
  const fold = r()**1.6, stagger = r()**2
  const drift = stream(page.seed)()*tau, layers = 2+Math.floor(spread*2)
  const spine = page.spine[0], meshes = []
  let trunk
  for (let lobe=0;lobe<lobes;lobe++) {
    const joint = page.joints[lobe%page.joints.length]
    const stem = lobe ? trunk[Math.floor((trunk.length-1)*(.5+joint.y*.68))] : {ox:0,oy:0,oz:0}
    const side = lobe%2 ? -1 : 1
    const angle = start + (lobe ? side*(.48+skew*1.78+lobe*.17) : 0) + joint.x*.41
    const reach = lobe ? .34 + min(.55,joint.weight*.4) : 1
    const cx = cos(angle), sx = sin(angle), cy = cos(incline), sy = sin(incline)
    let x = 0, y = 0
    // Short branches keep the pitch of the parent instead of packing the
    // same number of fins into a fraction of its length.
    const fins = lobe ? max(3,Math.round(count*reach)) : count
    const steps = lobe ? max(fins*3,32) : max(fins*4,68)
    const cols = Math.ceil((18+open*26)*(lobe ? .61 : 1))
    // Sample one fluted cross section. The offset along the axis folds
    // a flat band into fins, without changing where the next band starts.
    const section = Array.from({length:cols+1},(_,b)=>{
      const s = b/cols, a = (s-.5)*tau*open
      const cut = page.cut[Math.round(s*(page.cut.length-1))]
      const bulge = 1+facet*.43*cos(4*a)
      return {s, ridge:flutes*a, relief:1+.21*(abs(cut[0])-.75),
        x:bulge*cos(a), y:bulge*depth*sin(a),
        along:bulge*(lean*sin(a*2)+t*.38*cos(a)+fold*.63*sin(a*3+drift))}
    })
    const frames = []
    if (!lobe) trunk = frames
    for (let i=0;i<=steps;i++) {
      const a = i/steps, u = a-.5
      const theta = turn*u + wave*sin(tau*a*repeats+drift+joint.x*lobe*3)
      const dx = cos(theta), dy = sin(theta)
      x += dx/steps
      y += dy/steps
      const point = a*(spine.length-1), q = Math.floor(point)
      const arm = spine[q][0]+(point-q)*(spine[min(q+1,spine.length-1)][0]-spine[q][0])
      const bulge = .5+.5*cos(tau*(u-joint.y*.51))
      const k = .39+.61*(taper*bulge+(1-taper)*a)
      const radius = scale*k*(1+.25*sin(a*tau*repeats+drift)+.65*arm)
      frames.push({x,y,dx,dy,radius,roll:pitch+u*twist+joint.x+arm*2,
        ox:x*cx-y*cy*sx, oy:x*sx+y*cy*cx, oz:y*sy})
    }
    for (let layer=lobe ? layers-2 : 0;layer<layers;layer++) {
      const skin = layer===layers-1
      const ribs = skin ? fins : layer ? 2 : 1
      const rings = Math.ceil(steps*(skin ? 1 : .65)/ribs)
      const diameter = skin ? 1+t*.48 : .45+.27*layer
      const span = skin ? .965-gap*.62-t*.24 : 1
      for (let j=0;j<ribs;j++) {
        const grid = []
        for (let i=0;i<=rings;i++) {
          const v = i/rings, u = (j+v*span)/ribs
          const pos = u*steps, k = Math.floor(pos), f = pos-k
          const A = frames[k], B = frames[min(steps,k+1)]
          const x = A.x+(B.x-A.x)*f, y = A.y+(B.y-A.y)*f
          const dx = A.dx+(B.dx-A.dx)*f, dy = A.dy+(B.dy-A.dy)*f
          const roll = A.roll+(B.roll-A.roll)*f
          const lip = skin ? .085*sin(PI*v)+(.48*flare+1.18*fold)*(v-.5)+.2*stagger*cos(PI*j) : 0
          const radius = (A.radius+(B.radius-A.radius)*f)*(diameter+lip)
          const cs = cos(roll), sn = sin(roll)
          for (const point of section) {
            const s = point.s, radial = radius*(point.relief+.14*bend*cos(point.ridge+u*4))
            const across = radial*(point.x*cs-point.y*sn)
            const z = radial*(point.y*cs+point.x*sn)
            const along = radial*point.along
            const X = x-dy*across+dx*along, Y = y+dx*across+dy*along
            const h = Y*cy-z*sy
            grid.push({x:(X*cx-h*sx)*reach+stem.ox, y:(X*sx+h*cx)*reach+stem.oy,
              z:(Y*sy+z*cy)*reach+stem.oz, f:s*flutes*2+u*(8+13*orbit)+layer*2+(skin ? .75*sin(v*PI) : 0),
              l:0, edge:min(min(s,1-s)*radius*open*tau,min(v,1-v)*span/ribs)*reach})
          }
        }
        meshes.push({grid,cols,rings})
      }
    }
  }
  return meshes
}

// Scan-convert each pair of edges, retaining only the frontmost reflection.
function triangle(a,b,c,plate) {
  if (a.y>b.y) [a,b]=[b,a]
  if (a.y>c.y) [a,c]=[c,a]
  if (b.y>c.y) [b,c]=[c,b]
  const {w,z,light,film,etch} = plate
  if (a.y===c.y) return
  const iy = 1/(c.y-a.y), split = (b.y-a.y)*iy
  const width = b.x-a.x-(c.x-a.x)*split
  if (abs(width)<.00001) return
  const dz = (b.z-a.z-(c.z-a.z)*split)/width
  const dl = (b.l-a.l-(c.l-a.l)*split)/width
  const df = (b.f-a.f-(c.f-a.f)*split)/width
  const de = (b.edge-a.edge-(c.edge-a.edge)*split)/width
  for (let y=Math.ceil(a.y);y<c.y;y++) {
    const t = (y-a.y)*iy
    const x = a.x+(c.x-a.x)*t
    const u = y<b.y ? a : c
    const edge = u.x+(b.x-u.x)*(y-u.y)/(b.y-u.y)
    const lo = Math.ceil(min(x,edge)), hi = Math.ceil(max(x,edge))
    let d = a.z+(c.z-a.z)*t+(lo-x)*dz
    let l = a.l+(c.l-a.l)*t+(lo-x)*dl
    let f = a.f+(c.f-a.f)*t+(lo-x)*df
    let e = a.edge+(c.edge-a.edge)*t+(lo-x)*de
    for (let n=y*w+lo,end=y*w+hi;n<end;n++,d+=dz,l+=dl,f+=df,e+=de) {
      if (d<=z[n]) continue
      z[n]=d; light[n]=l; film[n]=f; etch[n]=e
    }
  }
}

function expose(meshes,plate) {
  let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity
  for (const {grid} of meshes) for (const a of grid) {
    left=min(left,a.x); right=max(right,a.x)
    top=min(top,a.y); bottom=max(bottom,a.y)
  }
  const {w,h,z} = plate
  const scale = .91*min(w/(right-left),h/(bottom-top))
  z.fill(-1e6)
  for (const {grid,cols,rings} of meshes) {
    const row = cols+1
    for (const a of grid) {
      a.x = w*.5+(a.x-(left+right)*.5)*scale
      a.y = h*.5+(a.y-(top+bottom)*.5)*scale
      a.z *= scale
      a.edge *= scale
    }
    for (let i=0;i<grid.length;i++) {
      const a = grid[i], j=i%row
      const r=grid[j<cols ? i+1 : i], l=grid[j ? i-1 : i]
      const b=grid[i<rings*row ? i+row : i], u=grid[i>=row ? i-row : i]
      const x=r.x-l.x, y=r.y-l.y, z=r.z-l.z
      const X=b.x-u.x, Y=b.y-u.y, Z=b.z-u.z
      const nx = y*Z-z*Y, ny = z*X-x*Z, nz = x*Y-y*X
      const norm = (nz<0 ? -1 : 1)/sqrt(nx*nx+ny*ny+nz*nz+1e-10)
      a.l = (.72*nx+.61*ny+.31*nz)*norm
      a.f += nz*norm*4
      if (i>=row && j) {
        triangle(grid[i-row-1],grid[i-1],a,plate)
        triangle(grid[i-row-1],grid[i-row],a,plate)
      }
    }
  }
}

function coat(book,w,h) {
  const canvas = document.createElement('canvas')
  canvas.width = 1024; canvas.height = 1
  const c = canvas.getContext('2d',{willReadFrequently:true})
  const g = c.createLinearGradient(0,0,1024,0)
  const {dye,foil,ink,paper,dark} = book
  const spectrum = [dye, dark ? ink : paper, foil, foil, dye, dye]
  spectrum.forEach((v,i)=>g.addColorStop(i/(spectrum.length-1),v))
  c.fillStyle=g; c.fillRect(0,0,1024,1)
  const color = c.getImageData(0,0,1024,1).data
  canvas.width=w; canvas.height=h
  return {book,w,h,c,canvas,color,image:c.createImageData(w,h),z:new Float32Array(w*h),
    gain:new Float32Array(w*h),light:new Float32Array(w*h),film:new Float32Array(w*h),etch:new Float32Array(w*h)}
}

// Only the latest projection is retained. Animation changes the light, not the mesh.
let plate
export function nacre(c,book,id,w,h,t,phase) {
  const k = min(1.75,sqrt(510000/(w*h)))
  const W = Math.ceil(w*k), H = Math.ceil(h*k)
  if (plate?.book!==book || plate.w!==W || plate.h!==H) {
    plate = coat(book,W,H)
  }
  const {canvas,image,color,z,light,film,etch,gain} = plate
  const data = image.data
  if (plate.id!==id || plate.t!==t) {
    expose(grow(book,book.pages[id],t),plate)
    plate.id=id; plate.t=t
    // Fixed grazing shadows and the worn edge of the bevel survive relighting.
    for (let n=0;n<z.length;n++) {
      const d = z[n], i = n*4
      if (d===-1e6) { data[i+3]=0; continue }
      const e = etch[n], f = film[n]
      const noise = ((Math.imul(n,7441243)^Math.imul(n,57247319)>>>11)&255)/255
      light[n] += .009*(noise-.5)
      film[n] = f*89+light[n]*173
      gain[n] = (.93+.12*noise+.04*cos(f*43)) * (1-(z[n-W*7-4]>d+8 ? .24 : 0)
        -(z[n+3]>d+4 ? .16 : 0)-(z[n-W*18+7]>d+14 ? .16 : 0)-(z[n+11*W]>d+12 ? .12 : 0))
      etch[n] = 112*max(0,1-e*.56) - 36*max(0,1-abs(e-2.7)*.53) + 54*max(0,1-abs(e-5.3))
      data[i+3]=255 - (z[n+1]<-1e5 || z[n-1]<-1e5 ? 46 : 0) - (z[n-W]<-1e5 || z[n+W]<-1e5 ? 46 : 0)
    }
  }
  const sweep = .115*sin(.71*phase), shift = 173*sweep+85*sin(.38*phase)
  for (let n=0;n<z.length;n++) {
    const i = n*4
    if (!data[i+3]) continue
    const a = light[n]+sweep, index = ((film[n]+shift)&1023)*4
    const key = (a+.5)**2, fill = (a-.38)**2, rim = (a-.76)**2
    const reflect = gain[n]*(.08+.26*(1-a)+.73/(1+key*47)+.56/(1+fill*81))
    const shine = gain[n]*(198/(1+key*870)+178/(1+rim*2900)+etch[n])
    data[i] = color[index]*reflect+shine
    data[i+1] = color[index+1]*reflect+shine
    data[i+2] = color[index+2]*reflect+shine
  }
  plate.c.putImageData(image,0,0)
  c.drawImage(canvas,0,0,w,h)
}

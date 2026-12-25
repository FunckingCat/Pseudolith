import {stream} from '../base.js'

const clamp = x => Math.max(0, Math.min(1, x))
const {sin, cos, abs, max, min, PI} = Math

export function bloom(c,book,id,w,h,hot) {
  const seed = book.pages[id].seed, r = stream(seed ^ 0x3e5a11)
  const {pen,bend,spread,orbit,stock,tone,foil,dye,ink,paper} = book
  const W = Math.ceil(w), H = Math.ceil(h)
  const canvas = new OffscreenCanvas(max(W,256),H)
  const ctx = canvas.getContext('2d',{willReadFrequently:true})
  const hue = 360*tone
  const paint = (offset,l=55) => `hsl(${hue+offset} 100% ${l}%)`
  function ramp(colors) {
    const g = ctx.createLinearGradient(0,0,256,0)
    for (const [at,color] of colors) g.addColorStop(at,color)
    ctx.fillStyle = g
    ctx.fillRect(0,0,256,1)
    return ctx.getImageData(0,0,256,1).data
  }
  const a = hot ? ramp([[0,paint(111)],[.34,paint(145)],[.57,paint(191,42)],[.73,ink],[1,paint(255,29)]])
    : ramp([[0,paint(55)],[.34,foil],[.79,foil],[.97,paint(-30)],[1,paint(-15,65)]])
  const b = hot ? ramp([[0,paint(220)],[.34,paint(182,46)],[.5,ink],[.7,paint(60)],[.94,paint(33,68)],[1,paper]])
    : ramp([[0,paint(-110)],[.4,dye],[.74,dye],[1,paint(100,59)]])

  // Stretch two sheets of pigment over the same buckled surface.
  const count = 3 + Math.floor(10*spread*spread+r()*3)
  const plates = [], axis = r()*PI, size = 1/Math.sqrt(count)
  for (let i=0;i<count;i++) {
    const angle = axis + (r()-.5)*orbit*4
    const wide = size*(.71+r()*.84), deep = size*(.26+r()*.54)
    plates.push({x:(r()-.5)*1.44,y:(r()-.5)*1.47,dx:cos(angle),dy:sin(angle),
      u:1/wide,v:1/deep,cut:r(),side:i%2})
  }
  const p = r()*6.28, q = r()*6.28, s = r()*6.28
  const torque = (stock-.5)*12*r()**2, shear = r()-.5
  const pitch = 5, cols = Math.ceil(W/pitch)+1, rows = Math.ceil(H/pitch)+1
  const grid = new Float32Array(cols*rows*3)
  function pressure(x,y,k) {
    const wave = sin(4*x-3*y+p) + .57*cos(5*y+q)
    const curl = cos(x*6+wave*1.65+s) + .4*sin(y*8+x*5+p)
    const twist = torque/(1+5*(x*x+y*y))
    const xx = x*x*x*x, yy = y*y*y*y
    const U = x*(1+.75*xx*xx) + shear*y + wave*(.02+.32*bend) + .08*stock*sin(11*y+3*curl)
    const V = y*(1+.75*yy*yy) + .4*shear*abs(x) + curl*(.035+.19*stock) + .05*orbit*cos(14*x+wave*4)
    const u = U*cos(twist) + V*sin(twist)
    const v = V*cos(twist) - U*sin(twist)
    let A = -2, B = -2
    for (const t of plates) {
      const X = u-t.x, Y = v-t.y
      const m = abs(X*t.dx+Y*t.dy)*t.u, n = abs(Y*t.dx-X*t.dy)*t.v
      const d = 1-max(m,n)-t.cut*min(m,n)
      if (t.side) B = max(B,d)
      else A = max(A,d)
    }
    grid[k++] = A
    grid[k++] = B
    grid[k++] = .5+.26*wave+.24*curl+.08*sin(13*u+9*v)
  }
  for (let j=0,k=0;j<rows;j++) for (let i=0;i<cols;i++,k+=3) pressure(2*i*pitch/W-1,2*j*pitch/H-1,k)

  // Interpolate pressure, not color: even the sharp banks get full-resolution grain.
  const img = ctx.createImageData(W,H), pixels = img.data
  const noise = stream(seed ^ 0x7727)
  const layer = {W,grid,pitch,cols,noise,pixels,hot,a,b,orbit,pen}
  for(let y=0;y<H;y++) scan(y,layer)
  ctx.putImageData(img,0,0)
  c.drawImage(canvas,0,0,W,H,0,0,w,h)
}

function scan(y,{W,grid,pitch,cols,noise,pixels,hot,a,b,orbit,pen}) {
  let dst = y*W*4
  const ty = y%pitch/pitch
  for (let x=0,k=Math.floor(y/pitch)*cols*3;x<W;x+=pitch,k+=3) {
    const l = k+3*cols
    let A = grid[k]+ty*(grid[l]-grid[k]), B = grid[k+1]+ty*(grid[l+1]-grid[k+1])
    let F = grid[k+2]+ty*(grid[l+2]-grid[k+2])
    const dA = (grid[k+3]+ty*(grid[l+3]-grid[k+3])-A)/pitch
    const dB = (grid[k+4]+ty*(grid[l+4]-grid[k+4])-B)/pitch
    const dF = (grid[k+5]+ty*(grid[l+5]-grid[k+5])-F)/pitch
    for (let dx=0;dx<min(pitch,W-x);dx++,A+=dA,B+=dB,F+=dF,dst+=4) {
      if(max(A,B)<-.64) continue
      const grain = noise()-.5, f = clamp(F)
      const da = .022+f*f*.54, db = .024+(1-f)*(1-f)*.64
      let alpha = clamp(A/da+.52+grain*.55)*(.68+.3*f)
      let beta = clamp(B/db+.55+grain*.57)*(.98-.32*f)
      if(alpha+beta===0) continue
      let ia = .22+.69*A+.67*(f-.5), ib = .21+.72*B+.75*(.5-f)
      if(hot) {
        // Heat reveals bands of deposited pigment, lifting a thin line of paper.
        const tide = (max(A,B)*(.45+orbit*.74)+min(A,B)*.105+F*(.27+pen))*(.9+pen*3.1)
        const bank = abs(tide-Math.round(tide))
        const edge = clamp((bank-.28)*30+grain*.55)
        const lift = clamp(1-abs(bank-.18)*65)
        alpha *= 1-.08*edge-.79*lift
        beta *= .94+.06*edge-.72*lift
        ia = ia*.37 + bank*.61 + .34*edge
        ib = ib*.4 + bank*.51 + .37*edge
      } else {
        const bleed = clamp((.31 + F*.34 - abs(A-B))*18)
        alpha *= 1-.28*bleed
        beta *= 1-.81*bleed
        ia += .33*bleed
      }
      const ia4 = (clamp(ia+grain*.045)*255|0)*4, ib4 = (clamp(ib+grain*.05)*255|0)*4
      const opacity = alpha+beta-alpha*beta
      const mix = beta*(1-alpha*.25)/opacity
      for(let ch=0;ch<3;ch++) pixels[dst+ch] = a[ia4+ch]*(1-mix)+b[ib4+ch]*mix+grain*21
      pixels[dst+3] = 255*opacity
    }
  }
}

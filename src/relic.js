import { stream } from './score.js'

const {PI,sin,cos} = Math
let patina

// Pitting at several scales, with fine drag marks from polishing the casting.
function tarnish() {
  const tile = document.createElement('canvas'), r = stream(371)
  tile.width = tile.height = 256
  const c = tile.getContext('2d')
  for (let d=64; d>=1; d/=2) {
    for (let j=0; j<45000/(d*d); j++) {
      const x = r()*256, y = r()*256
      c.fillStyle = r()<.57 ? '#100b0b' : '#fff3d4'
      c.globalAlpha = r()**2*(d<4 ? .58 : .16)
      c.fillRect(x,y,d*r()*(r()<.02 ? 28 : 1),d*r())
    }
  }
  return c.createPattern(tile,'repeat')
}

export function relic(c,book,id,x,y,size,t,sign) {
  const {pen,bend,spread,orbit,lean,ink,paper,foil,dye,dark} = book
  const {seed} = book.pages[id], r = stream(seed)
  const shade = dark ? paper : ink, light = dark ? ink : paper
  const count = 4+Math.floor(spread*5+r()*3)
  const kind = (seed+id)%3, enamel = pen>.48 ? dye : foil, metal = pen>.48 ? foil : dye
  const open = t*t*(3-2*t)
  patina ||= tarnish()
  c.save()
  c.translate(x,y)
  c.scale(size/1000,size/1000)
  c.lineJoin = bend>.45 ? 'round' : 'bevel'

  function ellipse(x,y,w,h=w) {
    const path = new Path2D()
    path.ellipse(x,y,w,h,0,0,2*PI)
    return path
  }
  function stroke(path,color,width) {
    c.lineWidth = width
    c.strokeStyle = color
    c.stroke(path)
  }
  function etch(path,width=2) {
    c.save()
    c.translate(0,width*.8)
    stroke(path,'#ffffd899',width)
    c.restore()
    stroke(path,'#100809ca',width)
  }
  // Cast edges, a slanting reflection and the harder lip of the bevel.
  function cast(path,w,color,slope=0) {
    if (typeof path==='string') path = new Path2D(path)
    const g = c.createLinearGradient(-w,-w*slope,w,w*slope)
    const stops = ['#120d13ed','#0004','#fff4d860','#fffeedce','#fff2','#310e0040','#090810b9','#000e','#fff4d875','#000b']
    const positions = [0,.08,.19,.24+pen*.1,.4,.52,.7,.84,.97,1]
    stops.forEach((value,i)=>g.addColorStop(positions[i],value))
    c.save()
    c.translate(3,5)
    stroke(path,'#10050866',7)
    c.restore()
    stroke(path,shade,5)
    for (const layer of [color,color===metal ? '#74563990' : '#44352350',g,patina]) {
      c.fillStyle = layer
      c.fill(path,'evenodd')
    }
    c.save()
    c.clip(path,'evenodd')
    stroke(path,'#110500ad',12)
    stroke(path,'#fffada99',8)
    stroke(path,'#0009',3)
    c.restore()
  }
  function boss(w) {
    cast(ellipse(0,0,w),w,metal)
    etch(ellipse(0,0,w*.86))
    const g = c.createRadialGradient(-w*.39,-w*.46,0,0,0,w*.8)
    const colors = [light,shade,shade,'#100a0d',metal]
    colors.forEach((v,i)=>g.addColorStop(i/4,v))
    c.fillStyle = g
    c.fill(ellipse(0,0,w*.74))
    sign(id,0,0,w*.75,light)
  }
  if (kind===0) {
    // The foot, lip and stopper share the same turned section.
    const neck = 71+52*r(), belly = 224+90*spread, shoulder = -120+170*r()
    function ring(y,w,h) {
      c.save()
      c.translate(0,y)
      cast(`M${-w} 0 Q0 -42 ${w} 0 v${h} Q0 ${h+44} ${-w} ${h} Z`,w,metal)
      cast(ellipse(0,0,w,21),w,metal)
      c.restore()
    }
    const ears = r()+orbit
    for (const side of [-1,1]) {
      if (ears<.45 || (side===1 && ears<.9)) continue
      c.save()
      c.scale(side,1)
      c.translate(neck-20,-173)
      const ear = new Path2D(bend>.38
        ? `M0 0 C${315+orbit*134} ${-50-bend*280} 310 130 106 293`
        : `M0 0 L${183+orbit*127} -65 L298 86 L106 293`)
      const shine = c.createLinearGradient(0,-140,0,280)
      const colors = [shade,light,metal,shade,metal,shade]
      colors.forEach((v,i)=>shine.addColorStop(i/5,v))
      stroke(ear,shade,51)
      stroke(ear,shine,43)
      stroke(ear,'#0009',30)
      stroke(ear,shine,23)
      stroke(ear,patina,42)
      etch(ear,5)
      c.restore()
    }
    ring(356,belly*.58,36)
    const body = new Path2D(`M${-neck} -231 H${neck} V-166 C${neck} ${shoulder} ${belly} ${shoulder-112} ${belly} 95 Q${belly} 272 118 360 Q0 390 -118 360 Q${-belly} 272 ${-belly} 95 C${-belly} ${shoulder-112} ${-neck} ${shoulder} ${-neck} -166Z`)
    cast(body,belly,enamel)
    c.save()
    c.clip(body)
    for (let j=-count;j<count;j++) {
      const a = j*PI/(2*count), b = a+PI/(2*count)
      const u = belly*sin(a), v = belly*sin(b), tip = neck*sin((a+b)/2+lean)
      const path = new Path2D(`M${u} 48 Q${u} 235 ${tip} 347 Q${v} 235 ${v} 48 Q${(u+v)/2} ${75+117*bend} ${u} 48Z`)
      etch(path,2+pen*3)
    }
    for (const y of [-71,-57,-51,14,20,34,306,318]) etch(new Path2D(`M-320 ${y-43} Q0 ${y+43} 320 ${y-43}`),3)
    const glaze = c.createLinearGradient(0,-231,0,360)
    const tones = ['#000b','#1112','#fff7cd55','#0000','#0003','#130806ab','#0003']
    tones.forEach((v,i)=>glaze.addColorStop(i/6,v))
    c.fillStyle = glaze
    c.fill(body)
    c.restore()
    boss(62)
    ring(-221,neck+26,26)
    c.fillStyle = shade
    c.fill(ellipse(0,-221,neck,16))
    c.translate(lean*190*open,-221-125*open)
    c.rotate(lean*open)
    cast('M-51 -6 Q0 -46 -36 -77 H36 Q0 -46 51 -6 Z',51,enamel)
    ring(-83,46,16)
    ring(-14,neck+21,13)
  } else if (kind===1) {
    // Riveted blades pivot around the same pin, each with a pierced tip.
    const reach = 640+60*r(), edge = 32+32*pen
    c.translate(0,279)
    c.rotate(lean*.53)
    for (let j=-count;j<=count;j++) {
      const a = j/count
      c.save()
      c.rotate(a*(.22+.24*spread+.58*open))
      const scallop = 195*(1-a*a)**3*(1-orbit)**3
      c.scale(edge/50,(reach-(reach-450)*a*a+25*cos(j*PI)-scallop)/700)
      cast(`M-16 0 L-44 -534 Q${-88*bend} -621 ${lean*110} -700 Q${90*bend} -605 46 -534 L16 0Z M-12 -564 Q0 -646 12 -564 Q0 -525 -12 -564Z`,50,j%2 ? metal : enamel)
      etch(new Path2D('M0 -88 L-29 -516 Q0 -477 29 -516 Z M0 -133 V-473'),3)
      c.restore()
    }
    cast('M-45 0 L-27 79 L-56 134 Q0 166 56 134 L27 79 L45 0Z',56,metal)
    boss(76)
  } else {
    // A rotating openwork sight inside a fixed graduated limb.
    c.translate(0,32)
    function hoop(y,w,d) {
      const band = ellipse(0,y,w)
      band.addPath(ellipse(0,y,w-d))
      cast(band,w,metal,.36)
    }
    hoop(-419,69,21)
    cast('M-55 -378 L-31 -445 H31 L55 -378Z',55,enamel)
    hoop(0,397,67)
    for (let j=0;j<count*20;j++) {
      c.rotate(PI/(count*10))
      etch(new Path2D(`M0 -385 V${j%5 ? -367 : -341}`),j%5 ? 2 : 5)
    }
    c.rotate(lean+r()*PI+open*(orbit+1.4))
    for (let j=0;j<count;j++) {
      c.rotate(2*PI/count)
      cast(`M-9 -18 Q${-200*bend} -224 -31 -324 H30 Q${-130*bend} -207 12 -18Z`,74,enamel)
    }
    hoop(0,329,26)
    hoop(0,104+orbit*149,13+17*pen)
    c.rotate(-open*4.8)
    cast('M0 -390 L45 -127 L21 201 Q96 282 0 322 Q-96 282 -21 201 L-45 -127Z M0 223 Q61 265 0 298 Q-61 265 0 223Z',47,metal)
    etch(new Path2D('M0 -332 V204'),5)
    boss(75)
  }
  c.restore()
}

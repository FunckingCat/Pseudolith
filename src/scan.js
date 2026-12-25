import {stream} from './score.js'

const {cos,sin,PI,min,max}=Math
const tau=2*PI
const cache=new WeakMap()

// Two photosensitive layers. Dense exposures bleach towards the base of the film.
function emulsion(book,r) {
  const c=document.createElement('canvas').getContext('2d',{willReadFrequently:true})
  const [ink,paper,dye,foil,haze]=[book.ink,book.paper,book.dye,book.foil,book.haze].map(color=>{
    c.fillStyle=color;c.fillRect(0,0,1,1)
    return c.getImageData(0,0,1,1).data
  })
  const colors=new Uint8ClampedArray(256*256*4)
  const warm=r()<.5,negative=r()<.44
  for (let k=0;k<3;k++) {
    const black=[5,12,14][k]+min(ink[k],paper[k])*.17
    const white=[246,219,182][k]+max(ink[k],paper[k])*.09
    const a=([253,74,13][k]*.82+.46*(warm?dye:foil)[k])/255
    const b=([9,150,178][k]*.58+.75*(warm?foil:dye)[k])/255
    for (let y=0;y<256;y++) for (let x=0;x<256;x++) {
      const v=x/64,u=y/64
      const light=v*v*a*a+u*u*b*b+.014*(u*u*u+v*v*v)
      colors[4*(x+y*256)+k]=black+haze[k]*.034+(white-black)*(negative ? Math.exp(-1.8*light) : 1-Math.exp(-light))
    }
  }
  for(let i=3;i<colors.length;i+=4) colors[i]=255
  return new Uint32Array(colors.buffer)
}

// A burst starts as a cross-section of a corrugated membrane. Store the
// displacement modes, not a finished exposure: the camera can orbit it.
function develop(book,event) {
  const r=stream(event),rand=()=>r()*2-1
  const count=1+Math.floor(19*r()**2.5),pan=rand()*.45
  const turn=rand()*PI/2,pace=rand(),decay=r()
  const speed=.15+book.bend**2*2.5,split=1+Math.floor(7*r()**2)
  const bursts=[]
  for(let i=0;i<count;i++) {
    const u=(i-(count-1)*.5)/(count-.4)
    const birth=u*.78+rand()*.06
    const center=sin(u*split*3)*pan*.8+rand()*(i? .28:.04)
    const depth=rand()*.23
    const size=(.78+.48*r())/count**.34
    const life=(.78+.45*r())*size/count**.14
    const radius=(.29+.23*r())*size**.8
    const points=Math.floor(1470*size**1.6)
    const modes=new Float32Array(points*7)
    const folds=1+Math.floor(book.orbit*6*r())
    const offset=r()*tau, skew=rand(), harmonic=1+Math.floor(4*r())
    const color=r(), rough=.002+book.pen*.01
    for(let n=0,j=0;n<points;n++,j+=7) {
      const v=tau*n/points,a=v*folds+offset
      const mass=(.86+r()**4*.62)*(1+.75*sin(5*v+offset)+.22*cos(19*v+offset))
      modes[j]=cos(v)+rough*rand()
      modes[j+1]=sin(harmonic*v+offset)+rough*rand()
      modes[j+2]=cos(a)+.035*sin(5*a+v)
      modes[j+3]=sin(a)+.025*cos(3*a-v)
      modes[j+4]=cos(v*19+3*a)+.3*sin(47*a)
      modes[j+5]=sin(v*19+3*a)+.3*cos(47*a)
      const hot=sin(v+offset)+color*1.6-.8>0
      modes[j+6]=hot ? mass : -mass
    }
    bursts.push({birth,center,depth,life,radius,skew,offset,modes})
  }
  return {bursts,turn,pace,speed,decay,colors:emulsion(book,stream(event^0xc62))}
}

function sensor(w,h) {
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  const ctx=canvas.getContext('2d')
  const image=ctx.createImageData(w,h)
  const grain=new Int8Array(w*h),random=stream(50603)
  for(let i=0;i<grain.length;i++) grain[i]=(random()+random()-1)*11
  return {ctx,image,grain,trail:new Float32Array(w),pixels:new Uint32Array(image.data.buffer),a:new Float32Array(w+1),b:new Float32Array(w+1)}
}

export function scan(c,book,id,w,h,t,phase,mouse) {
  const {event,view}=book.pages[id]
  let film=cache.get(c)
  if(film?.book!==book || film.event!==event) {
    film={book,event,...develop(book,event)}
    cache.set(c,film)
  }
  const {bursts,turn,pace,speed,decay,colors}=film
  const camera=stream(view^0x291e)
  const yaw=(camera()-.5)*1.1+.44*(t-.5)+mouse[0]*.28
  const angle=turn+(camera()-.5)*.51

  // Both views use the same negative even if the camera tilts.
  const span=w*Math.abs(cos(turn))+h*Math.abs(sin(turn))
  const length=w*Math.abs(sin(turn))+h*Math.abs(cos(turn))
  const scale=min(1,760/max(span,length),Math.sqrt(430000/(span*length)))
  const W=Math.ceil(span*scale),H=Math.ceil(length*scale)
  if(!film.sensor || film.sensor.image.width!==W || film.sensor.image.height!==H) film.sensor=sensor(W,H)
  const {ctx,image,pixels,grain,trail,a,b}=film.sensor
  const countScale=bursts.length**.28
  const now=phase*.33+book.angle
  const shutters=3+Math.floor(book.orbit**2*26)
  const curtain=.065+.31*book.pen,leak=.1+.68*book.orbit
  const noise=stream(event^0xc62)
  trail.fill(0)
  let flutter=0
  // Each line is a separate exposure. The gate intermittently slips back.
  for(let j=0;j<H;j++) {
    a.fill(0);b.fill(0)
    const row=(j-H*.5)/H
    const travel=row*shutters+now*.36
    const jump=travel-Math.floor(travel)
    flutter=.83*flutter+(noise()-.5)*.0035
    const time=row*1.12+.05*sin(now+row*6)+mouse[1]*.047+(jump-.5)*(.014+book.spread**2*.065)+flutter
    const gate=.97+.06*noise()+.14*sin(time*19)+.2*jump
    const flare=9*(1+sin(book.angle+row*7))
    for(const {birth,life,center,depth,offset,radius,skew,modes} of bursts) {
      const age=(time-birth-depth*yaw*.26)/life
      if(age<=-.5 || age>=.5) continue
      const envelope=(1-age*age*4)**(.15+decay*.88)*(1+age*(decay-.5)*3.6)
      const spin=offset+age*speed*2.5+yaw+sin(now+offset)*.24
      const wave=offset+age*(2+speed*2.5)+now*.5
      const x=W*(.5+center+depth*yaw+pace*age*life*.47+radius*(.37*sin(wave)+skew*age))
      const spread=radius*W*envelope
      const p=spread*cos(spin)*.87,q=spread*sin(spin)*.68
      const s=spread*cos(wave)*.36,f=spread*sin(wave)*.31
      const g=spread*.012*cos(4*wave),d=spread*.012*sin(4*wave)
      const gain=spread*760/modes.length*envelope/countScale*gate
      for(let k=0;k<modes.length;k+=7) {
        const y=x+p*modes[k]+q*modes[k+1]+s*modes[k+2]+f*modes[k+3]+g*modes[k+4]+d*modes[k+5]
        if(y<0 || y>=W) continue
        const i=y|0,mass=modes[k+6]
        const layer=mass>0 ? a : b
        const light=gain*Math.abs(mass),right=(y-i)*light
        layer[i]+=light-right;layer[i+1]+=right
      }
    }
    // Light spreads across the slit. Only the warm layer remembers earlier rows.
    let glow=0,scatter=0
    for(let i=W-1;i>=0;i--) {
      glow=glow*.92+a[i]*.08;scatter=scatter*.92+b[i]*.08
      a[i]=a[i]*.4+glow*.53;b[i]=b[i]*.4+scatter*.53
    }
    glow=0;scatter=0
    for(let i=0,k=j*W;i<W;i++,k++) {
      glow=glow*.92+a[i]*.08;scatter=scatter*.92+b[i]*.08
      const dust=grain[k]
      trail[i]+=(a[i]+b[i]-trail[i])*curtain
      const red=max(0,min(255,(a[i]+glow*.24+dust+flare+trail[i]*leak)|0))
      const blue=max(0,min(255,(b[i]+scatter*.34+dust+10)|0))
      pixels[k]=colors[red+blue*256]
    }
  }
  ctx.putImageData(image,0,0)
  const ax=Math.abs(cos(angle)),ay=Math.abs(sin(angle))
  const width=w*ax+h*ay+2,height=w*ay+h*ax+2
  c.save()
  c.beginPath();c.rect(0,0,w,h);c.clip()
  c.translate(w*.5,h*.5);c.rotate(angle)
  c.drawImage(ctx.canvas,-width*.5,-height*.5,width,height)
  c.restore()
}

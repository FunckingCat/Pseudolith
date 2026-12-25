import {stream} from '../base.js'

const cache=new WeakMap()
const {sin,cos,atan2,PI,min,max,floor}=Math

// One revolution around the plate. The narrow lights are split by the grating.
function spectrum(ctx,book) {
  const {dye,haze,foil,paper}=book
  ctx.fillStyle=paper;ctx.fillRect(0,0,1,1)
  const [red,green,blue]=ctx.getImageData(0,0,1,1).data
  const bright=red+green+blue>380
  const ink=bright ? book.ink : paper
  const atlas=new Uint32Array(192*2048)
  for (let k=0;k<3;k++) {
    const stops=k===2 ? (bright ? [paper,'#fff',paper,'#b7b7ba',paper,paper,'#fff',paper] :
      [paper,'#343842',paper,'#090910',paper,'#2d3034',paper]) : k ? [ink,dye,'#fd9255','#fff9da','#fff','#adebec',foil,'#15254e',ink,ink,
      '#29234e','#9752a8','#fe707a','#ffc966','#caff9a','#7ff7e7','#6795ff',dye,ink] :
      [ink,'#090911','#464853',haze,'#f8f6e8','#fff','#eaf0ee','#a89b8f','#58545b',ink,
        '#05070a','#11131c','#454853','#9fabb9','#ffffed','#eeeae7','#575863',ink,ink]
    const g=ctx.createLinearGradient(0,0,1024,0)
    stops.forEach((v,i)=>g.addColorStop(i/(stops.length-1),v))
    ctx.fillStyle=g;ctx.fillRect(0,0,1024,1)
    const ramp=ctx.getImageData(0,0,1024,1).data
    for(let j=0;j<64;j++) for(let i=0;i<1024;i++) {
      const a=j/49, red=min(255,ramp[4*i]*a), green=min(255,ramp[4*i+1]*a), blue=min(255,ramp[4*i+2]*a)
      const p=((k*64+j)<<11)+i
      atlas[p]=atlas[p+1024]=0xff000000|red|green<<8|blue<<16
    }
  }
  return atlas
}

// Rasterise the ruled facets in plate space. Store a reflection angle and a finish, not RGB.
function etch(book,id,w,h,points) {
  const {seed,tilt,direction}=book.pages[id], r=stream(seed^425)
  const {spread,bend,pen,orbit,angle}=book, size=min(w,h)
  const canvas=document.createElement('canvas')
  canvas.width=max(w,1024);canvas.height=h
  const ctx=canvas.getContext('2d',{willReadFrequently:true}), atlas=spectrum(ctx,book)
  const image=ctx.createImageData(w,h), field=new Uint32Array(w*h)
  const grain=new Float32Array(w*h), axis=angle+tilt, brush=stream(seed^37)
  const sx=cos(axis)*165/size,sy=sin(axis)*165/size
  const ripple=Float32Array.from({length:4096},(_,i)=>sin(i*PI/2048))
  for(let y=0,i=0;y<h;y++) {
    let scratch=0
    for(let x=0;x<w;x++,i++) {
      const grit=brush()*256
      scratch=scratch*.95+(floor(grit)-128)*.003
      grain[i]=scratch+(grit-floor(grit)-.5)*3
      const u=x*sx+y*sy, v=y*sx-x*sy
      const value=45+5*ripple[(12.38*u)&4095]+3*ripple[(24.77*v+1024)&4095]
      field[i]=((128+value+grain[i]*1.3)<<11)|((70+u*.94+36*ripple[(15*v)&4095])&1023)
    }
  }
  const samples=[],step=max(1.6,size*(.0075+orbit**5*.036))
  let x=points[0][0]*w,y=points[0][1]*h,left=0
  for(const [a,b] of points) {
    const dx=a*w-x,dy=b*h-y,d=Math.hypot(dx,dy)
    for(;left<d;left+=step) samples.push([x+dx*left/d,y+dy*left/d])
    left-=d;x=a*w;y=b*h
  }
  samples.push([x,y])
  const width=size*(.06+spread*.195), turn=(1+6*bend)*direction, wave=.5+pen*3
  const n=samples.length, fan=r(), twist=r()*PI, bias=r()*2-1
  const split=Math.sqrt(r())*min(1,spread*5), flute=r()*min(1,spread*2), pitch=.011+.043*r(), depth=r()
  function rail(side,v) {
    const smooth=1+floor(v*size*(.009+.09*fan)/step)
    return samples.map(([x,y],i)=>{
      const a=samples[max(0,i-smooth)],b=samples[min(n-1,i+smooth)],s=i*step/size
      const rot=atan2(b[1]-a[1],b[0]-a[0])+PI/2
      const phi=s*turn+angle, psi=sin(phi)+.55*cos(phi*wave+twist)
      const theta=rot+v*(psi*(.4+bend)+tilt+side*fan)+.5*side*v*depth
      const swell=.84+.43*sin(phi*1.37+side)+.21*cos(psi*4)
      const cut=s*size*pitch, rake=1+flute*flute*(side===direction ? 1 : .15)*(1.55*(cut-floor(cut))-.85)
      const reach=width*side*v*swell*(1+v*(rake-1))*(1+bias*side*.73)*min(1,(n-i)*step/width+.06,(i+1)*step/width+.06)
      return [x+cos(theta)*reach,y+sin(theta)*reach,cos(theta+axis)*228+psi*120+s*110, s*size]
    })
  }
  function triangle(a,b,c,va,vb,vc,shift,finish,gap) {
    const dx=b[0]-a[0],dy=b[1]-a[1],ex=c[0]-a[0],ey=c[1]-a[1],det=dx*ey-dy*ex
    if(!det)return
    const ux=ey/det,uy=-ex/det,vx=-dy/det,vy=dx/det
    let top=a,mid=b,base=c,temp
    if(top[1]>mid[1]) {temp=top;top=mid;mid=temp}
    if(mid[1]>base[1]) {temp=base;base=mid;mid=temp}
    if(top[1]>mid[1]) {temp=top;top=mid;mid=temp}
    const long=(base[0]-top[0])/(base[1]-top[1])
    const upper=(mid[0]-top[0])/(mid[1]-top[1]), lower=(base[0]-mid[0])/(base[1]-mid[1])
    for(let y=max(0,Math.ceil(top[1]));y<base[1]&&y<h;y++) {
      const xA=top[0]+long*(y-top[1]),xB=mid[0]+(y-mid[1])*(y<mid[1]?upper:lower)
      const x0=max(0,Math.ceil(min(xA,xB))),x1=min(w,max(xA,xB))
      let u=ux*(x0-a[0])+uy*(y-a[1]),v=vx*(x0-a[0])+vy*(y-a[1])
      for(let x=x0;x<x1;x++,u+=ux,v+=vx) {
        const i=y*w+x
        if(!(field[i]>>18))continue
        const q=va+u*(vb-va)+v*(vc-va),s=a[3]+u*(b[3]-a[3])+v*(c[3]-a[3])
        const line=s*pitch
        if(q>.13 && line-floor(line)<gap*q)continue
        const groove=q*width*(.07+pen*.17)+s*.008
        const cut=groove-floor(groove),tooth=s*.145-floor(s*.145)
        const shine=a[2]+u*(b[2]-a[2])+v*(c[2]-a[2])+shift+q*530
        const score=q>.72 ? (tooth<.24?-21:tooth<.36?9:0) : cut<.13?-10:cut<.27?5:0
        const grade=finish+score+grain[i]
        field[i]=(max(2,min(63,grade))<<11)|((shine+cut*18+grain[i]*1.6)&1023)
        if(q>.12+.3*depth&&q<.23+.6*depth||cut<.07&&q>.48)field[i]|=1<<17
      }
    }
  }
  const levels=[1,.973]
  for(let v=.94;v>.17;v-=.11+.28*r()) levels.push(v,v-.027)
  levels.push(.114,.077,.034,0)
  // Front to back: never shade the same facet pixel twice on a tangled word.
  for(const side of [-1,1]) {
    const gap=split*(side===direction ? .98 : 1-.86*flute)
    let next=rail(side,0)
    for(let j=levels.length-1;j>0;j--) {
      const a=levels[j-1],b=levels[j],prev=rail(side,a)
      const shift=side*226+r()*380, finish=b===0 ? 8 : a-b<.04 ? 57 : 26+21*r()
      for(let i=n-1;i>0;i--) {
        const light=shift+orbit*orbit*orbit*56*cos(i*47+j)
        triangle(prev[i-1],next[i],next[i-1],a,b,b,light,finish,gap)
        triangle(prev[i-1],prev[i],next[i],a,a,b,light,finish,gap)
      }
      next=prev
    }
  }
  return {book,id,w,h,points,canvas,ctx,atlas,image,field,pixels:new Uint32Array(image.data.buffer)}
}

export function metal(c,book,id,w,h,points,t,phase,mouse) {
  const W=max(1,Math.round(w)),H=max(1,Math.round(h))
  let data=cache.get(c)
  if(!data||data.book!==book||data.id!==id||data.w!==W||data.h!==H||data.points!==points) {
    data=etch(book,id,W,H,points); cache.set(c,data)
  }
  const {field,atlas,pixels,ctx,canvas,image}=data
  const offset=(1024*t+mouse[0]*245+mouse[1]*133+48*sin(phase*.66))&1023
  for(let i=0;i<field.length;i++) pixels[i]=atlas[field[i]+offset]
  // Subpixel glints at the tool edges should not flicker between black and white.
  for(let i=W+1;i<pixels.length-W-1;i++) {
    if(field[i]>>18)continue
    const a=atlas[field[i-1]+offset], b=atlas[field[i+1]+offset]
    const d=atlas[field[i-W]+offset], e=atlas[field[i+W]+offset]
    const blur=((a&0xf8f8f8)+(b&0xf8f8f8)+(d&0xf8f8f8)+(e&0xf8f8f8))>>>3
    pixels[i]=0xff000000|blur+((pixels[i]&0xfefefe)>>>1)
  }
  ctx.putImageData(image,0,0)
  c.drawImage(canvas,0,0,W,H,0,0,w,h)
}

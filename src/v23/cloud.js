import {stream} from '../base.js'

const {sin,cos,PI,min,max,floor,abs} = Math
const mix = (a,b,t) => a+(b-a)*t
const clamp = x => min(1,max(0,x))
const smooth = t => t*t*(3-2*t)

// A torn sheet of air. Advect coordinates through a train of eddies,
// then fold progressively finer filaments along the local shear.
function pressure(r,book,cols,rows,scale,angle,near) {
  const grid = new Float32Array(65536)
  for(let i=0;i<grid.length;i++) grid[i]=r()-.5
  function noise(x,y) {
    const i=floor(x), j=floor(y), u=smooth(x-i), v=smooth(y-j)
    const a=i&255, b=(i+1)&255, c=(j&255)<<8, d=((j+1)&255)<<8
    return mix(mix(grid[a+c],grid[b+c],u),mix(grid[a+d],grid[b+d],u),v)
  }
  const eddies = Array.from({length:floor(1+book.bend*6)},()=>({
    x:r()-.5,y:r()-.5, strength:(r()-.5)*8, size:12+r()*100
  }))
  const inversion=book.stock**3
  const shear=(.085+book.stock*.18)*(1-.7*inversion), ripple=.038+r()*.2
  const folds=3+r()*12, pitch=1+book.orbit*book.orbit*5, phase=r()*6.28
  const strain=(r()-.5)*3, arch=(r()-.5)*3, tilt=r()-.5
  const bias=(r()-.5)*.24, side=r()<.5?-1:1, drift=r()*6.28
  const stride=4*(Math.ceil(cols/5)+1)
  const mesh=new Float32Array(stride*(Math.ceil(rows/5)+1))
  const rough=(.095+.18*r())*(1-.38*inversion), breaks=r()**2*.15, pitch2=4+book.bend*16
  const a=cos(angle)/scale, b=sin(angle)/scale
  for(let y=0,k=0;y<rows+5;y+=5) for(let x=0;x<cols+5;x+=5) {
    let u=(x-cols/2)*a-(y-rows/2)*b, v=(x-cols/2)*b+(y-rows/2)*a
    for(const e of eddies) {
      const dx=u-e.x,dy=v-e.y, t=e.strength*(1-inversion*.88)/(1+e.size*(dx*dx+dy*dy))
      const s=2*t/(1+t*t), c=1-t*s
      u=e.x+dx*c-dy*s; v=e.y+dx*s+dy*c
    }
    u+=shear*noise(u*3+71,v*3)
    v+=shear*noise(u*3,v*3-11)
    const bend=sin(u*folds+phase+tilt*v*4)
    const across=v*(1+strain*u)+arch*u*u+bias+ripple*bend
    // In a temperature inversion the wave is trapped between two ceilings.
    const trapped=1.14*v+.19*sin(29*v+1.6*bend+u*5)+bias
    const q=mix(across,trapped,inversion)+breaks*sin(v*pitch2+u*(folds-9)+2*bend)
    mesh[k++]=q
    mesh[k++]=.6*u+.18*sin(7*v+u*3+drift)+.24*bend+side*.08
    mesh[k++]=(3*u+x/scale)*(1-.84*inversion)
    mesh[k++]=(q*.6+v)*pitch+y/scale
  }
  const field=new Float32Array(cols*rows*2)
  const line=new Float32Array(stride)
  for(let y=0,k=0;y<rows;y++) {
    const base=floor(y/5)*stride
    for(let i=0;i<stride;i++) line[i]=mix(mesh[base+i],mesh[base+i+stride],y%5*.2)
    for(let x=0;x<cols;x++) {
      const i=floor(x/5)*4, t=x%5*.2
      const q=mix(line[i],line[i+4],t), drift=mix(line[i+1],line[i+5],t)
      const u=mix(line[i+2],line[i+6],t), v=mix(line[i+3],line[i+7],t)
      const n=noise(u*2,v*3), m=noise(u*5+n,v*8+n*4)
      const curl=noise(u*11+n,v*24+m*3), dust=noise(u*35+m,v*58+curl)
      const depth=n+.54*m+.32*curl+.16*dust
      field[k++]=side*(q+rough*depth*(near ? .78 : 1.21))
      field[k++]=drift+.1*m-.12*curl+.04*n
    }
  }
  return field
}

// Opacity and scattering at the interface are different on the two sides.
function pigments(ctx,book) {
  function rgb(col) {
    ctx.fillStyle=col; ctx.fillRect(0,0,1,1)
    return [...ctx.getImageData(0,0,1,1).data.slice(0,3)]
  }
  const [paper,ink,haze,dye,foil]=[book.paper,book.ink,book.haze,book.dye,book.foil].map(rgb)
  const dark=paper[1]<ink[1]
  const pale=dark?ink:paper, deep=dark?paper:ink
  const tint=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t))
  const cold=dark ? tint(deep,haze,.19) : tint(tint(deep,haze,.46),paper,.23), fire=tint(dye,pale,.28)
  const bloom=tint(pale,foil,.17), ash=tint(haze,paper,.47)
  const vapor=tint(foil,haze,.28), depth=tint(tint(deep,foil,.11),paper,dark ? 0 : .15)
  const split=book.orbit*.58+.1, edge=.34+.65*(1-book.stock)
  const width=.009+.054*book.bend**3
  const far=new Float32Array(4096), front=new Float32Array(4096)
  for(let i=0;i<1024;i++) {
    const q=(i-512)/550
    const glow=(x,w)=>1/(1+(x/w)**2)
    let air=tint(cold,ash,smooth(clamp(.58+q)))
    air=tint(air,depth,.98*glow(q-.22,.13))
    air=tint(air,vapor,.52*glow(q-.35,.05))
    air=tint(air,dye,.95*glow(q+.096,.082))
    air=tint(air,fire,.96*glow(q-.025,.067))
    air=tint(air,pale,glow(q,.023))
    far.set(air,4*i)
    far[4*i+3]=glow(q,.019)+.13*glow(q+.14,.02)
    let mist=tint(depth,paper,smooth(clamp(q*2.4)))
    mist=tint(mist,haze,.74*glow(q-.11,.048))
    mist=tint(mist,pale,.61*glow(q-.166,.023))
    mist=tint(mist,foil,.93*glow(q+.022,.033+width))
    mist=tint(mist,bloom,edge*glow(q,width))
    mist=tint(mist,dye,.78*glow(q+.142,.018))
    const alpha=.74*smooth(clamp(.62+q*(7+24*book.pen)))+.23*glow(q,.012)+.19*glow(q+.027,.045)
      +split*(.39*glow(q+.14,.026)+.34*glow(q+.21,.022))
    front.set(mist,4*i)
    front[4*i+3]=clamp(alpha-.35*glow(q-.12,.092)+.08*glow(q+.55,.18))
  }
  return {far,front,bloom}
}

function prepare(book,seed,w,h) {
  const scale=min(.84,Math.sqrt(295000/(w*h)))
  const W=Math.ceil(w*scale), H=Math.ceil(h*scale), size=Math.sqrt(W*H)
  const pad=Math.ceil(size*.1)+2, cols=W+2*pad, rows=H+2*pad
  const r=stream(seed^0xb4e379), angle=book.orbit*PI+(r()-.5)*1.5
  const buffer=document.createElement('canvas')
  buffer.width=W;buffer.height=H
  const ctx=buffer.getContext('2d',{alpha:false,willReadFrequently:true})
  const colors=pigments(ctx,book)
  const rear=pressure(r,book,cols,rows,size*1.1,angle,false)
  const fore=pressure(r,book,cols,rows,size,angle+(r()-.5)*2.3,true)
  const slope=r()*1.7-.85,reverse=r()<.5
  const grit=new Int8Array(W*H)
  for(let i=0;i<grit.length;i++) grit[i]=(r()+r()-1)*(6+book.pen*7)
  return {seed,w,h,W,H,size,cols,pad,rear,fore,grit,ctx,colors,
    image:ctx.createImageData(W,H), beam:new Float32Array(W+2),slope,reverse}
}

function column(field,i,stride,y,wind) {
  return mix(field[i],field[i+stride],y)+wind*mix(field[i+1],field[i+stride+1],y)
}

const pigment = q => min(1023,max(0,512+q*550))<<2

let cache
export function cloud(c,book,id,w,h,wind,time,mouse) {
  const seed=book.pages[id].seed
  if(!cache || cache.seed!==seed || cache.w!==w || cache.h!==h) cache=prepare(book,seed,w,h)
  const {W,H,size,cols,pad,rear,fore,grit,colors,ctx,image,beam,slope,reverse}=cache
  const {far,front,bloom}=colors, data=image.data
  const dx=pad-size*(mouse[0]*.025+.012*sin(.19*time)),dy=pad-size*(mouse[1]*.025+.009*sin(.31*time))
  const nx=pad-size*(mouse[0]*.113+.031*sin(.26*time)),ny=pad-size*(mouse[1]*.113+.027*sin(.21*time))
  const flow=.86*wind+.093*sin(time*.27), surge=-wind+.082*sin(time*.39)
  const stride=cols*2, sx=dx-floor(dx), sy=dy-floor(dy), fx=nx-floor(nx), fy=ny-floor(ny)
  const step=slope<0 ? 1 : -1, fade=3/size
  const start=step>0 ? 0 : W-1, left=step>0 ? 0 : 1
  const rx=step>0 ? sx : 1-sx, px=step>0 ? fx : 1-fx
  beam.fill(0)
  // Sweep from the light source. Each column inherits the shaft cast by
  // the previous slice until a denser front extinguishes it.
  for(let row=0;row<H;row++) {
    const y=reverse?H-row-1:row
    const back=(floor(dy)+y)*stride+2*floor(dx), near=(floor(ny)+y)*stride+2*floor(nx)
    // Adjacent bilinear samples share a column, also in a right-to-left sweep.
    let offset=(start+left)*2
    let r=column(rear,back+offset,stride,sy,flow), f=column(fore,near+offset,stride,fy,surge)
    for(let x=start;x>=0 && x<W;x+=step) {
      offset+=2*step
      const nr=column(rear,back+offset,stride,sy,flow), nf=column(fore,near+offset,stride,fy,surge)
      const i=pigment(mix(r,nr,rx)), j=pigment(mix(f,nf,px))
      r=nr; f=nf
      const a=front[j+3], p=y*W+x, grain=grit[p]
      const l=mix(beam[x+1],beam[x+1+step],abs(slope))
      const light=beam[x+1]=l*(1-fade*(1+a*2))+fade*far[i+3]*7.6
      const bright=min(.93,light)*(.91-.52*a)
      const bg=(1-bright)*(1-a), fg=(1-bright)*a
      data[p*4]=far[i]*bg+front[j]*fg+bloom[0]*bright+grain
      data[p*4+1]=far[i+1]*bg+front[j+1]*fg+bloom[1]*bright+grain
      data[p*4+2]=far[i+2]*bg+front[j+2]*fg+bloom[2]*bright+grain
      data[p*4+3]=255
    }
  }
  ctx.putImageData(image,0,0)
  c.drawImage(ctx.canvas,0,0,w,h)
}

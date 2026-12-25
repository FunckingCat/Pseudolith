import {stream} from './score.js'

const {sin,cos,sqrt,abs,min,max,PI} = Math

// A strip of incident light. Slits split into unequal spectral tails at grazing angles.
function spectrum(c,book,r) {
  const rgb=color=>{
    c.fillStyle=color
    c.fillRect(0,0,1,1)
    return c.getImageData(0,0,1,1).data.map(v=>v*v/255)
  }
  const colors=[book.haze,book.dye,book.foil,book.ink].map(rgb)
  const table=new Float32Array(4096*4)
  const ratio=.02+.96*r()
  for(let n=0;n<31;n++) {
    const at=r()*4096, width=10+290*r()**4, side=r()<.5 ? -1 : 1
    const strength=.16+r()**2*(width<50 ? 2.6 : 1.28)
    const color=colors[n%4===0 ? 0 : r()<ratio ? 1 : 2]
    for(let i=0;i<4096;i++) {
      const x=((i-at+6144)%4096-2048)*side/width
      const v=strength*Math.exp(x<0 ? x*6 : -x)
      for(let j=0;j<3;j++) table[4*i+j]+=v*(color[j]+colors[3][j]*max(0,1-abs(x)*16)*.42)
    }
  }
  return {table,colors}
}

// Each layer cuts a different depth interval through (z-a(x,y))² = f(x,y).
// f<0 is air; folds, saddles and cavities are changes of sign, not placed shapes.
function medium(r,book,cols,rows,layer) {
  const angle=book.angle+r()*PI, k=(5+10*r()**2)*(layer ? .82 : 1.45)
  const twist=book.bend*2.7, stretch=.37+1.55*book.spread
  const freq=1+3*r(), bias=r()*.4-(layer ? 0 : .16), mode=r(), skew=r()-.5
  const p=r()*6,q=r()*6, slope=r()*6
  const dx=cos(angle)*k,dy=sin(angle)*k, lx=cos(slope),ly=sin(slope)
  const grid=new Float32Array(cols*rows*6)
  function sample(x0,y0,step,t,phase) {
    const j=t*3+phase*.18, z=p+3*t+.42*sin(j+q)
    for(let y=0;y<rows;y++) {
      const v=y0+y*step
      for(let x=0;x<cols;x++) {
        const u=x0+x*step
        const a=u*dx+v*dy+p, b=(v*dx-u*dy)*stretch+q
        const h=a+twist*sin(b*.71+z)+skew*cos(a*.8-z)
        const g=b+skew*sin(a*1.65-z)+.65*cos(h*.69+j*.6)
        const m=sin(h), n=cos(g), l=sin(g*.63-h*.53-z)
        const fold=abs(m*.9-n*.5+l*.5)
        const wake=cos((h*.47+g*.64)*freq+z)
        let f
        if(mode<.26) f=m+n*.52+l*.27+.15*wake
        else if(mode<.54) f=m*n+cos(h)*l*.8+.3*wake
        else if(mode<.8) f=.68-abs(m+n*.68)+l*.39+.15*wake
        else f=.54-fold+min(.32,wake*.53)+.18*l
        const i=(y*cols+x)*6
        grid[i]=f-bias
        grid[i+1]=.42*l+.23*wake+.52*sin(.66*h+z)+.21*cos(b*1.52-z)
          +max(0,mode-.5)*(.73*fold+.32*abs(l*.26+wake))
      }
    }
    const stride=cols*6
    const scale=1/(2*k*step)
    for(let i=stride+6;i<grid.length-stride-6;i+=6) {
      grid[i+2]=(grid[i+6]-grid[i-6])*scale
      grid[i+3]=(grid[i+stride]-grid[i-stride])*scale
      grid[i+4]=(grid[i+7]-grid[i-5])*scale
      grid[i+5]=(grid[i+stride+1]-grid[i-stride+1])*scale
    }
  }
  return {grid,row:new Float32Array(cols*6),sample,lx,ly,scale:k,offset:q,sections:4+Math.floor(20*r()**2)}
}

// Interpolate the field and its derivatives, not the light: keep the folds sharp.
function expose(plane,layer,lamps,t,phase,mouse) {
  const {image,cols,pitch,width:w,height:h,glass}=plane
  const {data}=image
  const unit=1/sqrt(w*h)
  data.fill(0)
  const {grid,lx,ly,scale,offset,sections}=glass
  const {table,colors}=lamps
  const fog=colors[0],rim=colors[layer ? 1 : 2]
  const depth=layer ? 1 : .32
  const pixel=unit*scale
  const slide=phase*.18+offset+2*t
  const shift=sin(slide)*.08+t*.42+.14*(lx*mouse[0]+ly*mouse[1])
  glass.sample((-w*.5-pitch)*unit-depth*(.19*mouse[0]+.23*t),
    (-h*.5-pitch)*unit+depth*(.83*t-.17*mouse[1]),unit*pitch,t,phase)
  const row=glass.row
  const strength=layer ? 1.44 : 1.06
  const stride=cols*6
  for(let y=0;y<h;y++) {
    const a=1+Math.floor(y/pitch), dy=y/pitch-a+1
    const base=a*stride
    for(let j=6;j<stride-6;j++) row[j]=grid[base+j]+dy*(grid[base+stride+j]-grid[base+j])
    let index=y*w*4
    for(let x=0,j=6;x<w;x+=pitch,j+=6) {
      const end=min(w-x,pitch)
      let f=row[j],z=row[j+1],fx=row[j+2],fy=row[j+3],zx=row[j+4],zy=row[j+5]
      if(f<=0 && row[j+6]<=0) {index+=end*4;continue}
      const df=(row[j+6]-f)/pitch,dz=(row[j+7]-z)/pitch
      const dfx=(row[j+8]-fx)/pitch,dfy=(row[j+9]-fy)/pitch
      const dzx=(row[j+10]-zx)/pitch,dzy=(row[j+11]-zy)/pitch
      for(let i=0;i<end;i++,index+=4,f+=df,z+=dz,fx+=dfx,fy+=dfy,zx+=dzx,zy+=dzy) {
        if(f<=0) continue
        const shell=sqrt(f), thick=2*shell
        const nx=fx+thick*zx,ny=fy+thick*zy
        const inv=1/sqrt(nx*nx+ny*ny+thick*thick)
        const cosI=thick*inv, incidence=(nx*lx+ny*ly)*inv
        const fresnel=1-cosI
        // Refract the back face through the front, then cut it into optical sections.
        const ray=incidence*(.81-.41*cosI)
        const back=z-shell+ray*.68
        const u=(ray+.14*back+.09*(z+shell)+shift)*4096
        const ix=(u&4095)*4, iy=((back*1131+shift*2100)&4095)*4
        const slice=(back+shift*.2)*sections
        const d=abs(slice-Math.round(slice))
        const cut=max(0,1-d*(layer ? 6.5 : 4.5))
        const band=(z+shell)*(4+offset)+offset
        const accent=abs(band-Math.round(band))
        const dist=f/(pixel*(abs(fx)+abs(fy))+.001)
        const edge=max(0,1-dist*.44)
        const fine=min(1,dist*.19)
        const light=strength*(.56+min(.44,accent*2.7))*(.09+fine*(fresnel*fresnel+incidence*incidence*.68))
        const sheen=strength*(.08+fine*cut*(.31+incidence*incidence)+.18*edge)
        const tint=strength*(.1+.4*fresnel+cut*.13)
        const flare=edge*(.32+incidence*incidence*.72)+fine*cut*cut*fresnel*.14+max(0,1-accent*20)*light
        const dispersion=4*((ray*23)|0)
        data[index]=table[(ix+dispersion)&16383]*light+table[iy]*sheen+tint*fog[0]+flare*rim[0]
        data[index+1]=table[ix+1]*light+table[iy+1]*sheen+tint*fog[1]+flare*rim[1]
        data[index+2]=table[((ix-dispersion)&16383)+2]*light+table[iy+2]*sheen+tint*fog[2]+flare*rim[2]
        data[index+3]=min(1,dist)*(layer ? 239-70*cosI : 221)
      }
    }
  }
}

const scenes=new WeakMap()
export function light(c,book,id,w,h,t,phase,mouse) {
  const seed=book.pages[id].seed
  let cache=scenes.get(c)
  if(!cache || cache.book!==book || cache.seed!==seed || cache.w!==w || cache.h!==h) {
    const r=stream(seed)
    const glow=new OffscreenCanvas(Math.ceil(w/18),Math.ceil(h/18))
    const blur=glow.getContext('2d',{willReadFrequently:true})
    const lamps=spectrum(blur,book,r)
    const layers=[0,1].map(i=>{
      const ratio=min(1,sqrt((i ? 338000 : 91000)/(w*h)))
      const width=Math.round(w*ratio),height=Math.round(h*ratio)
      const pitch=i ? 6 : 4,cols=Math.ceil(width/pitch)+3,rows=Math.ceil(height/pitch)+3
      const plane=new OffscreenCanvas(width,height),ctx=plane.getContext('2d',{willReadFrequently:true})
      const glass=medium(r,book,cols,rows,i)
      return {glass,cols,pitch,width,height,plane,ctx,image:ctx.createImageData(width,height)}
    })
    cache={book,seed,w,h,lamps,layers,glow,blur}
    scenes.set(c,cache)
  }
  const {lamps,layers,glow,blur}=cache
  blur.filter='blur(1px)'
  for(let i=0;i<layers.length;i++) {
    expose(layers[i],i,lamps,t,phase,mouse)
    layers[i].ctx.putImageData(layers[i].image,0,0)
  }
  // Composite locally so the glow never adds to the caller’s paper.
  const {ctx,plane,width,height}=layers[1]
  ctx.globalCompositeOperation='destination-over'
  ctx.drawImage(layers[0].plane,0,0,width,height)
  blur.clearRect(0,0,glow.width,glow.height)
  blur.drawImage(plane,0,0,glow.width,glow.height)
  ctx.globalCompositeOperation='lighter'
  ctx.globalAlpha=.44
  ctx.drawImage(glow,0,0,width,height)
  ctx.globalAlpha=1
  c.drawImage(plane,0,0,w,h)
}

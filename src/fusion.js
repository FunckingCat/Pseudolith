import {stream} from './score.js'

// Distance to the nearest boundary turns the ink and the counter into two
// sides of a single surface. The two sweeps share the same 3/4 chamfer.
function distance(source,size) {
  const c=document.createElement('canvas').getContext('2d',{willReadFrequently:true})
  c.canvas.width=c.canvas.height=size
  c.drawImage(source,0,0,size,size)
  const pixels=c.getImageData(0,0,size,size).data
  const sign=new Int8Array(size*size), field=new Float32Array(size*size)
  for(let i=0;i<field.length;i++) sign[i]=pixels[i*4+3]>110 ? 1 : -1
  field.fill(size*3)
  for(const d of [1,-1]) {
    for(let i=d===1 ? 0 : field.length-1;i>=0 && i<field.length;i+=d) {
      const x=i%size, above=i-d*size
      if(x>0 && x<size-1 && above>=0 && above<field.length) {
        if(sign[i]!==sign[i-d] || sign[i]!==sign[above]) field[i]=1.5
        else field[i]=Math.min(field[i],field[i-d]+3,field[above]+3,field[above-1]+4,field[above+1]+4)
      }
    }
  }
  for(let i=0;i<field.length;i++) field[i]=sign[i]*Math.min(96,field[i])/3
  return field
}

// Two impressions slide through the same screen. Where the counters touch,
// the second word becomes the interior of the first one.
export function fusion(book,subject,left,right) {
  const r=stream(book.pages[subject].seed^0xe2a)
  const size=256, a=distance(left,size), b=distance(right,size)
  const rows=1+Math.floor(r()**2*5), columns=1+Math.floor(r()**2*6)
  const shear=(r()-.5)*1.5, wavelength=2+r()*9, sign=r()<.5 ? 1 : -1
  const twist=book.spread*(r()-.5)*2, folds=r()*3, ruled=r()<.5
  const c=document.createElement('canvas').getContext('2d',{willReadFrequently:true})
  const colors=[book.ink,book.paper,book.dye,book.foil].map(color=>{
    c.fillStyle=color;c.fillRect(0,0,1,1)
    return new Uint32Array(c.getImageData(0,0,1,1).data.buffer)[0]
  })
  const polar=book.orbit<.39, whirl=book.orbit*3
  let img,px,map
  return (ctx,w,h,time,drift,mouse,open)=>{
    const scale=Math.min(1.5,Math.sqrt(330000/(w*h)))
    const W=Math.ceil(w*scale), H=Math.ceil(h*scale)
    if (!img || W!==img.width || H!==img.height) {
      c.canvas.width=W;c.canvas.height=H
      img=c.createImageData(W,H);px=new Uint32Array(img.data.buffer)
      if(polar) {
        map=new Float32Array(W*H*2)
        for(let y=0,k=0;y<H;y++) for(let x=0;x<W;x++) {
          const dx=(x-W*.5)/W,dy=(y-H*.5)/H,d=Math.hypot(dx,dy)
          map[k++]=(Math.atan2(dy,dx)/Math.PI+whirl*d)*columns
          map[k++]=rows*(d-.3)
        }
      }
    }
    const t=time*.52+drift+open*2.7
    const mix=.5+.38*Math.sin(t+mouse[0]*2)
    const cx=128+55*Math.cos(t)+40*mouse[0], cy=128+33*Math.sin(t*.8)+40*mouse[1]
    const tilt=twist*Math.sin(t*.7)
    for(let y=0,k=0;y<H;y++) {
      const scan=(y/H-.5)*rows
      const x0=256*(shear*scan+tilt*Math.sin(folds*scan+t)*.28)
      const offset=ruled ? 0 : Math.floor(scan*4)%2*72
      for(let x=0;x<W;x++,k++) {
        const u=polar ? map[2*k]+t*.08 : (x/W-.5)*columns, v=polar ? map[2*k+1] : scan
        const i=(128+256*u+x0+offset)&255, j=(128+256*v+tilt*u*87)&255
        const f=a[i+j*size],g=b[((cx+256*u-x0)&255)+((cy+256*v-tilt*u*87)&255)*size]
        const z=sign*(f+(g-f)*mix)
        const stripes=Math.cos(z/wavelength*6+t)>0
        const flip=ruled ? f*g<0 : f>g+2
        px[k]=colors[Math.abs(z)<.79 ? 2 : flip && stripes && z>1 ? 3 : Number((z>0)!==flip)]
      }
    }
    c.putImageData(img,0,0)
    ctx.drawImage(c.canvas,0,0,w,h)
  }
}

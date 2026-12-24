import { stream } from './score.js'

const {min,max,sin,cos,sqrt,abs,floor,PI}=Math
const cache=new WeakMap()

// The hand controls how puddles meet. Smaller eddies feed into larger
// folds when tracing the water back to the original brush pressure.
function bed(book,id,W,H,lines) {
  const {water,seed}=book.pages[id]
  const r=stream(seed^0xab92), count=2+floor(water*14)
  const tilt=(r()-.5)*2.1, pull=.04+r()*.32, eddy=.08+r()*.15
  const pools=[], scale=sqrt(5/count), drift=r()*6
  for (let j=0;j<count;j++) {
    const u=j/(count-1)-.5, v=r()-.5, a=u*5.6+drift
    const line=lines[j%lines.length]
    const [sx,sy]=line[floor(r()*line.length)]
    const mix=book.bend**2
    const x=(sx-.5)*(1-mix)*1.58+mix*cos(a)*.56+u*tilt*.23
    const y=(sy-.5)*(1-mix)*1.58+mix*sin(a)*.52+v*.45
    const b=book.angle+sin(a)*book.spread*PI+tilt
    const l=scale*(.24+.32*r()), d=scale*(.07+.19*r())
    pools.push([x,y,cos(b)/l,sin(b)/l,-sin(b)/d,cos(b)/d,.5+r()*.7,r()])
  }
  const dice=stream(seed^0x33f1)
  const map=new Float32Array(65536), dry=dice(), shear=dice(), mix=dice()
  for (let i=0;i<65536;i++) map[i]=r()-.5
  function noise(x,y) {
    const i=floor(x),j=floor(y),k=(i+256*j)&65535
    x-=i; y-=j; x*=x*(3-2*x); y*=y*(3-2*y)
    return (map[k]*(1-x)+map[k+1&65535]*x)*(1-y)+(map[k+256&65535]*(1-x)+map[k+257&65535]*x)*y
  }
  const L=256, wet=new Float32Array(L*L), stain=new Float32Array(L*L), current=new Float32Array(L*L)
  const left=new Uint8Array(L).fill(255), right=new Uint8Array(L)
  for (let j=0,i=0;j<L;j++) for (let k=0;k<L;k++,i++) {
    let x=(k/L-.5)*2.68,y=(j/L-.5)*2.68+pull*.74+.045
    for (let s=32;s>=2;s*=.5) {
      const a=noise((x+y*.6)*s,y*s), b=noise((y-x*.6)*s,72+x*s)
      x+=a*eddy*4/s; y+=b*eddy*4/s
    }
    const force=noise(x*13,1.7*y)*1.6+noise(x*32,y*3)*(.5+shear*.87)
    y-=pull*(.74+force)
    let sum=0,pigment=0
    for (let z=0;z<count;z++) {
      const p=pools[z],dx=x-p[0],dy=y-p[1]
      const q=1.6-(dx*p[2]+dy*p[3])**2-(dx*p[4]+dy*p[5])**2
      if (q>0) { sum+=q*p[6]; pigment+=q*p[6]*p[7] }
    }
    // Mobile pigment slips into narrow capillaries. Denser grains stay put.
    const above=i-L, fibre=noise(k*(.18+shear*.29),j*.013)
    const drip=j ? min(1.17,wet[above])-.012-.16*dry**2-max(0,.36-fibre)**2*(1.3+dry*4) : 0
    if (sum<=0 && drip<=0) continue
    const border=max(abs(k-128),abs(j-128))+fibre*10
    const load=sum ? sum+(.27+.66*dry)*noise(x*6,y*6)+.29*noise(x*17,y*17) : 0
    if (j && drip>load) {
      stain[i]=stain[above]; current[i]=current[above]*.88+fibre*.19
    } else {
      stain[i]=pigment/(sum+.01)+.59*noise(x*4,y*3)
      current[i]=force+noise(x*9,y*4)*.68
    }
    wet[i]=max(load,drip)-max(0,border-91)**2*.014
    if (wet[i]>.14) {
      left[j]=min(left[j],k); right[j]=max(right[j],k)
    }
  }
  const canvas=document.createElement('canvas')
  canvas.width=W; canvas.height=H
  const pen=canvas.getContext('2d',{willReadFrequently:true})
  const palette=[book.ink,book.foil,book.dye,book.haze]
  palette.forEach((color,i)=>{
    pen.fillStyle=color; pen.fillRect(i,0,1,1)
  })
  const colors=pen.getImageData(0,0,4,1).data
  return {book,seed,left,right,mix,wet,stain,current,map,canvas,pen,colors,image:pen.createImageData(W,H),fall:new Float32Array(W)}
}

function sample(field,n,u,v) {
  return (field[n]*(1-u)+field[n+1]*u)*(1-v)+(field[n+256]*(1-u)+field[n+257]*u)*v
}

export function wash(c,book,id,w,h,t,phase,script) {
  const seed=book.pages[id].seed, tr=c.getTransform(), px=Math.hypot(tr.a,tr.b)
  const width=min(w,h*1.83), height=min(h,w*1.53), size=min(840,max(width,height)*px)
  const W=max(4,Math.round(size*min(1,sqrt(width/height)))), H=max(1,Math.round(size*min(1,sqrt(height/width))))
  let page=cache.get(c)
  if (!page || page.book!==book || page.seed!==seed || page.canvas.width!==W || page.canvas.height!==H) {
    page=bed(book,id,W,H,script.strokes(id)); cache.set(c,page)
  }
  const {left,right,mix,wet,stain,current,map,canvas,pen,colors,image,fall}=page, out=image.data
  // Only visit spans that the travelling front can reach during a swell.
  out.fill(0)
  for (let k=0;k<W;k++) fall[k]=sin(k/W*17-phase*.51+t*4)+sin(k/W*49+phase*.87)*.41
  for (let j=0;j<H;j++) {
    const row=10+j/H*236-(t-.45)*13
    let lo=255,hi=0
    for (let a=max(0,floor(row)-7);a<min(256,row+8);a++) {
      lo=min(lo,left[a]); hi=max(hi,right[a])
    }
    if (hi<lo) continue
    const start=max(0,floor((lo-15)*W/236)), end=min(W,(hi-5)*W/236)
    const front=sin(j/H*13-phase*.87-t*5), wave=front*.12+sin(j/H*31-phase*.65)*.038+t*.23
    const drift=sin(j/H*12-phase*.57)*2+sin(j/H*27-phase)*.73
    for (let k=start,i=j*W+k;k<end;k++,i++) {
      const grain=map[i&65535], fuzz=map[(k>>1)+(j>>1)*379&65535]
      const x=10+k/W*236+drift+grain*.26+fuzz*.43
      const y=row+fall[k]*(front*1.9+2)+grain*.45-fuzz*.81
      const n=(x|0)+(y|0)*256,u=x-(x|0),v=y-(y|0)
      const q=sample(wet,n,u,v)+wave+.04*grain-.58
      if (q<0) continue
      const pressure=sample(current,n,u,v), hue=sample(stain,n,u,v)
      const rim=max(0,1-q*16), vein=max(0,1-abs(q-.45-pressure*.4)*13)
      const fold=max(0,1-abs(pressure+.2+wave)*11), depth=min(1,q*2.7)
      const dark=min(1,max(0,q*(.37+mix*.45)-pressure*.56-.21)+vein*.69+rim*.56+fold*.38)
      const red=min(1,max(0,(hue-.31-.22*mix)*8))
      for (let m=0;m<3;m++) {
        const color=colors[m+4]*(1-red)+colors[m+8]*red
        out[4*i+m]=colors[m]*dark+(1-dark)*(color*depth+colors[m+12]*(1-depth))
      }
      out[i*4+3]=255*(.13+min(.81,q*.62)+rim*.58+vein*.39+fold*.41+grain*.16)
    }
  }
  pen.putImageData(image,0,0)
  c.drawImage(canvas,(w-width)/2,(h-height)/2,width,height)
}

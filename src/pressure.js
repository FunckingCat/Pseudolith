import {stream} from './score.js'

const {sin,cos,sqrt,PI,min,max,abs,round}=Math
const canvas=(w,h)=>new OffscreenCanvas(w,h).getContext('2d',{willReadFrequently:true})

// A pen turns between unequally spaced baselines. Pull individual joints back
// into the next stroke, then twist the entire drawing, including its counters.
function pattern(book,page,r) {
  const {bend,spread,pen,orbit}=book
  const rows=2+Math.floor(spread*4+r()), cross=r()<.5
  const angle=page.tilt*.65+(cross ? PI/2 : 0)+(r()-.5)*.8
  const curl=(r()-.5)*bend*5, bow=(r()-.5)*1.5
  const left=.12+.4*r(), wide=.55+.65*r(), skew=(r()-.5)*.68
  const weight=(.57+.72*pen)/sqrt(rows)*.56
  const turn=.05+.85*bend, strokes=[],knots=[]
  for(let i=0;i<rows;i++) {
    const y=i/(rows-1)-.5, sign=i%2 ? -1 : 1
    let a=-.5+r()*left,b=.5-r()*.36
    if(i===0 || i===rows-1) {if(r()<.4) a-=.24*r();else b+=.24*r()}
    for (const x of sign>0 ? [a,b] : [b,a]) knots.push([x*wide+skew*y,y+(r()-.5)*.22,weight*(.32+r()*1.14)])
  }
  const branch=(start,end,layer,bendX,bendY)=>{
    const [x,y,w]=start,[u,v,z]=end
    const line=[]
    for(let i=0;i<=24;i++) {
      const a=i/24,b=1-a,p=x*b+u*a+bendX*a*b*4,q=y*b+v*a+bendY*a*b*4
      const phi=angle+curl*(p*p+q*q), s=q+p*p*bow
      const width=(w*b+z*a)*(1-.34*sin(PI*a)*orbit)
      line.push([(p*cos(phi)-s*sin(phi))*page.direction,p*sin(phi)+s*cos(phi),width])
    }
    strokes.push({line,layer})
  }
  const gap=r()*orbit
  for(let i=1;i<knots.length;i++) {
    const a=knots[i-1],b=knots[i], odd=i%2
    if(!odd && r()<gap) continue
    if(odd && r()<orbit*.55 && i+1<knots.length) {
      const x=b[0]
      b[0]=knots[i+1][0];knots[i+1][0]=x
    }
    branch(a,b,0,odd ? 0 : (i%4===2?1:-1)*turn*.35,(r()-.5)*turn*.65)
  }
  const count=1+Math.floor(r()*page.links.length)
  for(let i=0;i<count;i++) {
    const n=Math.floor(r()*knots.length),p=knots[n],q=knots[(n+2+Math.floor(r()*(knots.length-2)))%knots.length]
    const x=p[0]+(q[0]-p[0])*r(),y=p[1]+(q[1]-p[1])*r()
    const layer=i===0||r()<.47 ? 1 : 0
    const rad=weight*(.2+.63*r()), sign=r()<.5 ? 1 : -1
    branch([x,y,rad],[q[0]+sign*r()*.33,q[1]+(r()-.5)*.6,rad*(.45+1.4*r())],layer,(r()-.5)*.7,(r()-.5)*.7)
  }
  // Ligatures lace distant stems. Nested returns pinch out long counters.
  const split=stream(page.seed^0xb8a2)
  const cluster=1+Math.floor(split()**2*4)
  const n=strokes.length
  for(let j=0;j<1+pen*3;j++) {
    const source=Math.floor(split()*n)
    const {line,layer}=strokes[source]
    const [x,y]=line[3+Math.floor(split()*19)]
    const [u,v]=strokes[(source+1+Math.floor(split()*(n-1)))%n].line[Math.floor(split()*25)]
    const length=Math.hypot(u-x,v-y)
    if(length<.23) continue
    const offset=(split()<.5?-1:1)*(.21+split()*.32)
    const finish=.65+.35*split()
    for(let k=0;k<cluster;k++) {
      const width=weight/(2.4+cluster*1.65), l=[]
      for(let m=0;m<=32;m++) {
        const t=m/32*finish,arc=4*t*(1-t)*offset*(1-k*.19)/length
        l.push([x+(u-x)*t+(v-y)*arc,y+(v-y)*t-(u-x)*arc,width*(1.15-.48*t)])
      }
      strokes.push({line:l,layer})
    }
  }
  return strokes
}

// Stitch slits across the grain before inflating the two pieces separately.
function cut(lines,w,h,unit,r,nib,angle) {
  const c=canvas(w,h),cuts=new Path2D()
  c.rotate(angle); c.scale(1,nib); c.lineCap='round'
  const ca=cos(angle),sa=sin(angle)
  for(const {line,stitch} of lines) {
    for(let i=1;i<line.length;i++) {
      const [x,y,d]=line[i-1],[u,v,e]=line[i]
      c.lineWidth=(d+e)/2
      c.beginPath(); c.moveTo(x*ca+y*sa,(y*ca-x*sa)/nib); c.lineTo(u*ca+v*sa,(v*ca-u*sa)/nib); c.stroke()
      if(i===12 && stitch && r()<.72) {
        const l=Math.hypot(u-x,v-y)||1, a=(u-x)/l,b=(v-y)/l
        const len=d*(.14+.15*r()), count=1+Math.floor(r()*3)
        for(let j=0;j<count;j++) {
          const q=(j-(count-1)*.5)*d*.19
          cuts.moveTo(x-b*len+a*q,y+a*len+b*q)
          cuts.quadraticCurveTo(x+a*(q+len*.6),y+b*(q+len*.6),x+b*len+a*q,y-a*len+b*q)
        }
      }
    }
  }
  c.resetTransform()
  c.globalCompositeOperation='destination-out'
  c.lineWidth=max(3,unit*.008);c.stroke(cuts)
  const mask=canvas(w,h)
  mask.filter=`blur(${max(1.3,unit*.0045)}px)`
  mask.drawImage(c.canvas,0,0)
  return mask.getImageData(0,0,w,h)
}

// Solve -Δu=4 in the open chambers, u=0 at the welds. On a disc the
// solution is R²-r²; its square root is a hemisphere. Start on a coarse grid.
function inflate(alpha,w,h) {
  const u=new Float32Array(w*h)
  const limit=new Float32Array(w*h)
  for(let i=0;i<limit.length;i++) limit[i]=min(1,max(0,(alpha[i*4+3]-110)/57))
  for(let s=32;s>=1;s/=2) {
    const dy=w*s
    if(s<32) {
      for(let y=s;y<h-s;y+=s) for(let x=s,i=y*w+x;x<w-s;x+=s,i+=s) {
        if(!limit[i]) {u[i]=0;continue}
        const dx=x&s ? s:0,d=y&s ? dy:0
        u[i]=(u[i-d-dx]+u[i-d+dx]+u[i+d-dx]+u[i+d+dx])*.25
      }
    }
    for(let n=0;n<(s>=8?16:6);n++) {
      for(let y=s;y<h-s;y+=s) for(let x=s,i=y*w+x;x<w-s;x+=s,i+=s) {
        if(limit[i]) u[i]=limit[i]*(.25*(u[i-s]+u[i+s]+u[i-dy]+u[i+dy])+s*s)
      }
    }
  }
  return u
}

function bounds(lines) {
  let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity
  for(const {line} of lines) for(const [x,y,d] of line) {
    x0=min(x0,x-d/2); x1=max(x1,x+d/2); y0=min(y0,y-d/2); y1=max(y1,y+d/2)
  }
  return [x0,y0,x1,y1]
}

function membrane(lines,color,ink,unit,r,nib,angle) {
  let [x0,y0,x1,y1]=bounds(lines)
  const pad=round(unit*.08),w=round(x1-x0)+2*pad,h=round(y1-y0)+2*pad
  x0-=pad;y0-=pad
  for(const {line} of lines) for(const p of line) {p[0]-=x0;p[1]-=y0}
  const image=cut(lines,w,h,unit,r,nib,angle),data=image.data,u=inflate(data,w,h)
  const normal=new Uint16Array(w*h), indices=new Uint32Array(w*h)
  let count=0
  for(let i=0;i<u.length;i++) {
    const a=data[4*i+3]
    if(a<105) {data[4*i+3]=0;continue}
    const x=i%w,y=i/w|0
    let dx=(u[i-1]-u[i+1])*.25,dy=(u[i-w]-u[i+w])*.25
    const z=sqrt(u[i]),mag=sqrt(dx*dx+dy*dy)+.01
    const d=u[i]/(2*mag+z+.01),f=max(0,1-d/(unit*.055))
    const grain=sin(x*.51+y*.15+sin(y*.19))+sin(y*.69-x*.21+sin(x*.13))
    const seam=max(0,1-abs(a-222)/24)-max(0,1-abs(a-193)/31)
    const slope=.98+f*f*grain*.08+seam*.65
    const k=125/sqrt(slope*slope*mag*mag+z*z)
    dx=dx*slope*k+grain*(.38+f*f*4);dy=dy*slope*k+grain*(.25-f*f*4)
    normal[i]=min(255,max(0,round(128+dx)))+256*min(255,max(0,round(128+dy)))
    indices[count++]=i
    data[4*i+3]=(a-105)*6
  }
  const body=canvas(w,h),shadow=canvas(w,h)
  body.putImageData(image,0,0)
  shadow.fillStyle=ink
  shadow.filter=`blur(${unit*.019}px)`;shadow.drawImage(body.canvas,0,0)
  shadow.filter=`blur(${unit*.006}px)`;shadow.globalAlpha=.6;shadow.drawImage(body.canvas,-unit*.014,-unit*.025)
  shadow.globalAlpha=1
  shadow.globalCompositeOperation='source-in';shadow.filter='none';shadow.fillRect(0,0,w,h)
  body.fillStyle=color;body.fillRect(0,0,1,1)
  const rgb=body.getImageData(0,0,1,1).data
  const lut=new Uint32Array(65536), pixels=new Uint32Array(data.buffer)
  return (c,lightX,lightY)=>{
    for(let i=0;i<65536;i++) {
      const x=((i&255)-128)/125,y=((i>>8)-128)/125,z=sqrt(max(0,1-x*x-y*y))
      const sun=max(0,z*.67-x*.44-y*.61),sky=.5-.5*y
      const shine=max(0,1-((x-lightX)**2*2+(y-lightY)**2*3.8))
      const glint=max(0,1-((x+.08)**2*1.6+(y+.78)**2*80))
      const rim=(1-z)*(1-z)*(1-z)
      const light=.29+.83*sun+.16*sky+.18*rim
      const s2=shine*shine,s4=s2*s2,s8=s4*s4,s16=s8*s8
      const gloss=.34*s4+.79*s16*s16*s16+.46*glint*glint*glint*glint+.24*rim
      const red=rgb[0]*light+38*max(0,y),green=rgb[1]*light+14*sky,blue=rgb[2]*light+45*sky+14*max(0,y)
      const rr=min(255,red+(255-red)*gloss)|0,gg=min(255,green+(255-green)*gloss)|0,bb=min(255,blue+(255-blue)*gloss)|0
      lut[i]=rr|(gg<<8)|(bb<<16)
    }
    for(let j=0;j<count;j++) {
      const i=indices[j];pixels[i]=(pixels[i]&0xff000000)|lut[normal[i]]
    }
    body.putImageData(image,0,0)
    c.save();c.globalAlpha*=.31;c.drawImage(shadow.canvas,x0+unit*.035,y0+unit*.055);c.restore()
    c.drawImage(body.canvas,x0,y0)
  }
}

function prepare(book,page,w,h) {
  const r=stream(page.seed^0x9d345),lines=pattern(book,page,r)
  const unit=min(w,h)
  const [a,b,d,e]=bounds(lines)
  const scale=min(.86*w/(d-a),.82*h/(e-b))
  for(const stroke of lines) {
    stroke.stitch=stroke.line[11][2]>.115*max((d-a)/1.25,e-b)
    for(const p of stroke.line) {
      p[0]=(p[0]-(d+a)/2)*scale;p[1]=(p[1]-(e+b)/2)*scale;p[2]*=scale
    }
  }
  const colors=r()<.5 ? [book.dye,book.foil] : [book.foil,r()<.5?book.dye:book.haze]
  const nib=.52+.48*r(),angle=PI*r()
  return colors.map((color,i)=>membrane(lines.filter(s=>s.layer===i),color,book.ink,unit,r,nib,angle))
}

const cache=new WeakMap()
export function pressure(c,book,id,w,h,t,phase,mouse) {
  const page=book.pages[id]
  let entry=cache.get(c)
  if(!entry||entry.id!==id||entry.w!==w||entry.h!==h) {
    entry={id,w,h,layers:prepare(book,page,w,h)};cache.set(c,entry)
  }
  c.save()
  const frame=new Path2D();frame.rect(0,0,w,h);c.clip(frame)
  for(const [i,draw] of entry.layers.entries()) {
    const pulse=sin(phase*1.2+i*1.6),z=i?1:-.35
    c.save();c.translate(w*(.485+z*mouse[0]*.05),h*(.47+z*(mouse[1]*.06+pulse*.018)))
    c.rotate(z*((t-.5)*.24+mouse[0]*.12+pulse*.045))
    const s=1+z*.08*(t-.5)+.014*pulse
    c.scale(s,s)
    draw(c,-.24+.12*pulse+mouse[0]*.32,-.35+cos(phase)*.07+mouse[1]*.22)
    c.restore()
  }
  c.restore()
}

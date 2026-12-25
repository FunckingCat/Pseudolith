import {stream} from './score.js'

const {PI,cos,sin,min,max,ceil,floor}=Math

// Compare impressions, not outlines. Rasterise the punches in type space so
// the choice of letters doesn't depend on a particular browser's antialiasing.
function proof(parts) {
  const mask=new Uint16Array(16)
  for(const p of parts) {
    for(let i=0;i<16;i++) {
      const y=i+.5, cuts=[]
      let [u,v]=p.at(-1)
      for(const [x,t] of p) {
        if((v>y)!=(t>y)) cuts.push(ceil(u+(x-u)*(y-v)/(t-v)-.5))
        u=x;v=t
      }
      cuts.sort((a,b)=>a-b)
      for(let j=0;j<cuts.length;j+=2) mask[i]|=(1<<cuts[j+1])-(1<<cuts[j])
    }
  }
  return mask
}

function area(mask,other=mask) {
  let count=0
  for(let i=0;i<16;i++) {
    let x=mask[i]&other[i]
    while(x) {x&=x-1;count++}
  }
  return count
}

export function dies(book) {
  const r=stream(book.pages[0].seed^0xd1e5), int=n=>floor(r()*n), side=()=>r()<.5 ? -1 : 1
  const aspect=.58+.52*r(), weight=8+10*r(), foundry=int(4)
  const lean=(r()-.5)*.49, turn=r()<.38, flare=r(), divide=.29+.35*r()
  const rake=.1+.83*r(), transverse=r()<.5, contrast=.43+.53*r()
  const curl=r(), stepAngle=(1+int(4))*PI/12, sectors=5+int(4)
  const power=foundry===1 ? 2**((book.bend-.5)*2.8) : 1
  const edge=t=>Math.sign(t)*Math.abs(t)**power
  const cases=[]
  let parts
  function punch(...p) {
    let sum=0, prev=p.at(-1)
    for(const a of p) {sum+=a[0]*prev[1]-a[1]*prev[0];prev=a}
    parts.push(sum<0 ? p : p.reverse())
  }
  function bar(x,y,u,v,a,b=a) {
    const len=Math.hypot(u-x,v-y)*2, h=(v-y)/len,k=(x-u)/len
    punch([x-a*h,y-a*k],[x+a*h,y+a*k],[u+b*h,v+b*k],[u-b*h,v-b*k])
  }
  function bowl(x,y,w,h,from,to,thick) {
    const arc=[]
    for(const d of [0,thick]) {
      arc.reverse()
      for(let i=0;i<=32;i++) {
        const a=from+(to-from)*i/32
        arc.push([x+(w-d)*edge(cos(a)),y+(h-d*contrast)*edge(sin(a))])
      }
    }
    punch(...arc)
  }

  // A forked shank. Branches share the angle of the chisel; the heel can
  // broaden into a foot, split into a comb, or end in a second stem.
  function fork() {
    const a=weight, s=side(), n=2+int(3), start=int(2)*19
    bar(0,start,0,100,a,a*(.55+flare))
    if(r()<.6) bar(-16,98,19,98,7,10)
    for(let i=0;i<n;i++) {
      const x=(i && r()<divide ? -s : s)*(29+int(3)*10)
      const y=start+(82-start)*i/(n-1), z=y-side()*rake*30
      bar(0,y,x,z,a*contrast,a*(.52+flare))
      if(curl>.5 && r()<curl) {
        const u=x+Math.sign(x)*8, b=(int(3)-1)*PI/2
        bowl(u,z,21,19,b,b+PI*(1.18+.76*flare),a*.87)
      } else if(r()<.52) bar(x,z,x,z+side()*(14+20*flare),a*.9,a*contrast)
    }
  }

  // Two independently set pieces of type. Slits may enter from either
  // edge, penetrate a shoulder, or leave a completely enclosed counter.
  function blocks() {
    const seam=100*divide
    for(const back of [false,true]) {
      const x=back ? seam+5 : 0, w=back ? 95-seam : seam-5
      const s=side(), y=back ? 0 : int(3)*12, h=100-y-(back ? int(3)*15 : 0)
      const a=min(weight,w*.37), t=weight*contrast, cut=h*(.34+int(3)*.16)
      const cast=(...p)=>punch(...p.map(([u,v])=>[x+(s>0 ? u : w-u),y+v]))
      const mode=int(6)
      if(mode===0) cast([0,0],[w,0],[w,h],[0,h],[0,h-t],[w-a,h-t],[w-a,t],[0,t])
      if(mode===1) cast([0,0],[w,0],[a,cut],[w,h],[0,h])
      if(mode===2) cast([0,0],[a,0],[a,h-t],[w,h-t],[w,h],[0,h])
      if(mode===3) cast([0,0],[w,0],[w,cut],[a,cut],[a,h],[0,h])
      if(mode===4) cast([0,0],[w,0],[w,t],[a,t],[a,cut],[w,cut],[w,cut+t],[a,cut+t],[a,h],[0,h])
      if(mode===5) {
        cast([0,0],[w,0],[w,h],[0,h],[0,h-t],[w-a*.75,h-t],[w-a*.75,t],[0,t])
        cast([0,0],[a*.75,0],[a*.75,h],[0,h])
      }
    }
  }

  // Crescent punches turn around a common register but do not share
  // their optical centre. Terminals accept an extra stroke or a pellet.
  function moons() {
    const a=weight*1.14, axis=int(4)*PI/2, step=(.32+.41*flare)*PI
    const gap=r()<.22 ? 0 : step
    bowl(0,0,39,48,axis+gap,axis+2*PI-gap,a)
    const i=side(), j=side(), x=i*(24+int(3)*11), y=j*38
    if(r()<.58) bar(x,y,x,-y,a*contrast,a)
    else bar(x,y,-x,y,a,a*contrast)
    if(r()<.7) {
      const b=int(4)*PI/2
      bowl(0,0,27-a*.38,32-a*.48,b+step,b+2*PI-step,a*.67)
    } else bar(-18,0,18,0,a,a*contrast)
    if(r()<.48) bowl(-i*42,-j*46,11,11,0,2*PI,11)
  }

  // Incised triangular blades meet at vertices of the same cutting wheel.
  // In the other setting the wheel steps forward after each impression.
  function wedges() {
    const n=2+int(3), s=side(), a=weight*(.76+flare*.5+.28*curl)
    function strike(x,y,u,v) {
      if(r()<.5) [u,x,v,y]=[x,u,y,v]
      const d=Math.hypot(u-x,v-y), h=a*(v-y)/d, k=a*(x-u)/d, t=contrast*.4
      punch([x-h,y-k],[x+(u-x)*.24,y+(v-y)*.24],[x+h,y+k],[u+h*t,v+k*t],[u-h*t,v-k*t])
      if(r()<divide) bar(x-h*1.6,y-k*1.6,x+h*1.6,y+k*1.6,a*.52)
    }
    if(curl>.5) {
      let x=0,y=0
      for(let i=0;i<n;i++) {
        const u=(i && r()<.25) ? x : x+s*(x*s>0 ? -1 : 1)*(32+int(3)*17)
        const v=y+((x!==u && r()<.3) ? 0 : 25+int(3)*13)
        strike(x,y,u,v)
        if(i===1 && r()<.5) bar(u-24,v,u+24,v,a*.71,a*.42)
        x=u;y=v
      }
    } else {
      const rim=i=>[50*cos(i),50*sin(i)]
      let phase=stepAngle+int(sectors)*2*PI/sectors
      for(let i=0;i<n;i++) {
        const next=phase+s*(1+int(ceil(sectors/2)-1))*2*PI/sectors
        strike(...rim(phase),...rim(next))
        phase=next
      }
    }
  }

  const cast=[fork,moons,blocks,wedges][foundry]
  for(let tries=0;cases.length<64;tries++) {
    parts=[];cast()
    let l=Infinity,t=Infinity,h=-Infinity,w=-Infinity
    for(const p of parts) for(const v of p) {
      if(turn || (cast===blocks && transverse)) v.reverse()
      v[0]+=v[1]*lean
      l=min(l,v[0]);t=min(t,v[1]);w=max(w,v[0]);h=max(h,v[1])
    }
    const width=min(15,15*aspect*(.82+.24*r())), height=13+2*r()
    for(const p of parts) for(const v of p) {
      v[0]=8+((v[0]-l)/(w-l)-.5)*width
      v[1]=8+((v[1]-t)/(h-t)-.5)*height
    }
    const mask=proof(parts), mass=area(mask)
    if(mass<19) continue
    const threshold=min(.85,.62+tries*.00042)
    if(cases.some(m=>2*area(mask,m.mask)>threshold*(mass+m.mass))) continue
    const path=new Path2D()
    for(const p of parts) {
      path.moveTo(...p[0])
      for(let i=1;i<p.length;i++) path.lineTo(...p[i])
      path.closePath()
    }
    cases.push({path,mask,mass})
  }
  return (ctx,id,x,y,size,color)=>{
    ctx.save()
    ctx.translate(x-size/2,y-size/2)
    ctx.scale(size/16,size/16)
    ctx.fillStyle=color
    ctx.fill(cases[id&63].path)
    ctx.restore()
  }
}

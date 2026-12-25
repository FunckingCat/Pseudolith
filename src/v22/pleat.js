import {stream} from '../base.js'

const {sin,cos,PI}=Math
const palettes=new WeakMap()

// A continuous paper tone scale, plus two stocks with coloured cores.
function stocks(c,book) {
  if(palettes.has(book)) return palettes.get(book)
  const rgb=color=>{
    c.fillStyle=color
    const n=parseInt(c.fillStyle.slice(1),16)
    return [n>>16,n>>8&255,n&255]
  }
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
  let black=rgb(book.ink),white=rgb(book.paper)
  if(black[1]>white[1]) [black,white]=[white,black]
  black=mix(black,[0,0,0],.54)
  white=mix(white,[255,255,255],.72)
  const middle=mix(mix(black,white,.49),rgb(book.haze),.15)
  const tones=[middle,mix(middle,rgb(book.foil),.85),mix(middle,rgb(book.dye),.85)]
  const ramps=tones.map(p=>Array.from({length:101},(_,i)=>{
    const value=i<50 ? mix(black,p,i/50) : mix(p,white,(i-50)/50)
    return `rgb(${value.map(Math.round)})`
  }))
  palettes.set(book,ramps)
  return ramps
}

export function pleat(c,book,id,w,h,open,time,mouse) {
  c.save()
  const r=stream(book.pages[id].seed), ramps=stocks(c,book)
  const int=n=>Math.floor(r()*n), side=()=>r()<.5?-1:1
  const {pen,bend,spread,orbit}=book
  const turn=PI/(2+int(4)), angle=r()*PI
  const count=3+int(6), links=[], joints=[[0,0,angle]]
  const branch=r(), fat=.26+r()*.31, grain=7+int(16)
  const dx=mouse[0]*.37+.08*sin(.63*time),dy=mouse[1]*.32+.055*sin(.51*time)
  const light=sin(.7*time+orbit*6+mouse[0]*2)
  let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity
  function project(x,y,z) {
    x+=dx*z; y+=dy*z
    left=Math.min(x,left);right=Math.max(x,right)
    top=Math.min(y,top);bottom=Math.max(y,bottom)
    return [x,y,z]
  }

  // Grow folded beams from the existing joints, favouring unoccupied space.
  for(let i=0;i<count;i++) {
    const [x,y,a]=joints[r()<branch?int(joints.length):i]
    const length=i===0?1:.36+r()*.78
    let best=-1,end
    for(let k=0;k<5;k++) {
      const b=i?a+side()*(1+int(2))*turn:angle
      const u=x+length*cos(b),v=y+length*sin(b)
      const space=Math.min(...joints.map(([X,Y])=>Math.hypot(u-X,v-Y)))
      const score=space+r()*.28
      if(score>best) {best=score;end=[u,v,b]}
    }
    joints.push(end)
    links.push([x,y,end[2],length])
  }
  const layers=[]
  for(const [index,[x,y,a,length]] of links.entries()) {
    const u=cos(a),v=sin(a),z=(index/count-.5)*.8
    const width=fat*(.35+r())*(index===0?1.4:1)
    const n=Math.min(14,3+Math.floor(grain*length*(.2+1.6*r()**2)))
    const sweep=side()*(.13+r()*.8), arch=(r()-.5)*bend, ridge=.15+r()*.67
    const start=r(),finish=r(), lean=(r()-.5)*1.5, rise=.16+r()*.58
    const stained=r()<.14, tint=1+int(2), split=index===0||r()<.56||index===count-1
    const gape=split?open*(.86+spread*.56):0
    const pulse=.05*sin(time*1.1+index)*open
    const gap=t=>gape*(.29+.71*sin(PI*t)+pulse)
    const profile=t=>1-Math.abs(t-ridge)/(t<ridge?ridge:1-ridge)
    function point(t,s,f) {
      const hump=profile(t)
      const lift=width*(rise*hump+f+.3*Math.abs(s))
      const X=length*t+width*(lean*s+sweep*hump)+lift*.29
      const Y=arch*hump+width*s-lift*.49
      return project(x+u*X-v*Y,y+v*X+u*Y,z+lift)
    }

    if(gape) {
      // Two scissor lattices unfold from a single crease. Their ends follow
      // the opening rather than fading in over the outer panels.
      const truss=[],web=[],cells=2+Math.ceil(n*(.11+start*.27))
      for(let j=0;j<=2*cells;j++) {
        const t=j/(2*cells),d=(j%2?1:-1)*gap(t)
        const offset=d*(1-2*finish*sin(t*PI)**2)
        const step=open/cells*(.16+.31*start*sin(PI*t))
        truss.push([point(t,d,-.05*open),point(t+step*.52,d*.95,-.22*open),point(t+step,d,.04*open)])
        web.push([point(t,-offset,.02*open),point(t+step*.33,-offset*.91,.22*open),point(t+step*.46,-offset,.04*open)])
      }
      layers.push([truss,tint,0],[web,3-tint,0])
    }
    for(const dir of [-1,1]) {
      const wing=[],skew=(r()-.5)*1.25, wave=1+int(3), phase=r()*PI
      const cut=side()*r()*.62, bias=.25+r()*.87, knee=.17+r()*.59
      const fold=.1+r()*.62, pitch=.2+r()*.45, stagger=.5+r()*.7
      for(let j=0;j<=n*2;j++) {
        const odd=j%2, step=(Math.floor(j/2)+odd*pitch)/n
        const t=step+sin(2*PI*step)*.094*cos(phase)
        const belly=profile(t)
        const edge=bias*(start*(1-t)+finish*t+.78*belly+.2*sin(t*wave*PI+phase))+.17
        const f=odd?(.16+.25*pen)*Math.min(1,6/n)*(.4+belly):0
        const d=dir*gap(t)
        const s=edge*dir*(1-.31*gape)
        const crest=t+skew*.32*(belly-.2)+gape*dir*(.11-t*.19)
        const tail=crest+skew*.18+sin(t*PI)*cut*.18
        wing.push([point(t,d,f*.3),point(crest,d+s*knee,f+cut*belly+fold),
          point(tail,d+s,f*stagger+cut*belly-fold*.22),point(tail-.05,d+s*1.08,-fold-.18+f*stagger)])
      }
      layers.push([wing,stained?tint:0,dir])
    }
  }
  const scale=Math.min(w/(right-left),h/(bottom-top))*.92
  c.translate(w/2,h/2)
  c.scale(scale,scale)
  c.translate(-(left+right)/2,-(top+bottom)/2)
  c.lineWidth=.68/scale;c.lineJoin='round'
  for(const [rows,stock,dir] of layers) {
    const tone=v=>ramps[stock][Math.max(0,Math.min(100,Math.round(v)))]
    if(dir) {
      c.save()
      c.globalCompositeOperation='source-atop'
      const shadow=new Path2D()
      for(const row of rows) shadow.lineTo(...row[0])
      for(let i=rows.length-1;i>=0;i--) shadow.lineTo(...rows[i][2])
      c.fillStyle='rgba(6,4,12,.25)'
      for(let i=0;i<3;i++) {
        c.translate(.013,.021);c.fill(shadow)
      }
      c.restore()
    }
    for(let j=1;j<rows.length;j++) {
      for(let k=rows[0].length-2;k>=0;k--) {
        const A=rows[j-1][k],B=rows[j-1][k+1],C=rows[j][k+1],D=rows[j][k]
        const x=B[0]-A[0],y=B[1]-A[1],z=B[2]-A[2]
        const X=D[0]-A[0],Y=D[1]-A[1],Z=D[2]-A[2]
        const nx=y*Z-z*Y,ny=z*X-x*Z,nz=x*Y-y*X
        const normal=Math.hypot(nx,ny,nz)||1
        const intensity=((-.3+.28*light)*nx-.67*ny+.65*nz)*Math.tanh(nz*7/normal)/normal
        const bright=j%2===1
        const value=dir ? 45+38*intensity+(bright?11:-11)-(k===2?12:0) : (bright?60:40)-k*20
        const g=c.createLinearGradient(A[0],A[1],B[0],B[1])
        g.addColorStop(0,tone(value+(k===0?-36:13)))
        g.addColorStop(.45,tone(value))
        g.addColorStop(1,tone(value+(k===0?17:-26)))
        c.beginPath();c.moveTo(...A);c.lineTo(...B);c.lineTo(...C);c.lineTo(...D);c.closePath()
        c.fillStyle=g;c.fill()
        if(dir && bright) {c.strokeStyle=tone(value-16);c.stroke()}
        if(dir && k===1 && bright) {
          c.beginPath()
          for(const d of [.84,.87,.94]) {
            c.moveTo(A[0]+x*d,A[1]+y*d)
            c.lineTo(D[0]+(C[0]-D[0])*d,D[1]+(C[1]-D[1])*d)
          }
          c.strokeStyle=tone(value+12);c.stroke()
        }
        if(bright) {
          c.beginPath();c.moveTo(...C);c.lineTo(...D)
          c.strokeStyle=tone(value+34);c.stroke()
        }
      }
    }
  }
  c.restore()
}

import {stream} from './score.js'

const {PI,sin,cos,abs,pow}=Math
const tau=2*PI
const cache=new WeakMap()

function surface(w,h) {
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  return canvas.getContext('2d')
}

function glaze(g,...stops) {
  for(let i=0;i<stops.length;i+=2)g.addColorStop(stops[i],stops[i+1])
  return g
}

// Glazes of air and dry pigment. The same marks reappear in the silver.
function ground(b,r) {
  const g=surface(800,800),{paper,ink,dye,foil}=b
  g.fillStyle=paper;g.fillRect(0,0,800,800)
  for(let i=0;i<29;i++) {
    const x=800*r(),y=800*r(),size=40+r()*315
    g.globalAlpha=.12+r()*.45
    const color=i%7?i%2?dye:foil:ink
    g.fillStyle=glaze(g.createRadialGradient(x,y,0,x,y,size),0,color,1,'transparent')
    g.fillRect(x-size,y-size,size*2,size*2)
    g.fillStyle=color
    for(let j=0;j<240;j++) {
      const a=(r()-r())*size,d=(r()-r())*size*.43
      g.globalAlpha=r()*.085
      g.fillRect(x+a,y+d+sin(a*.024+y)*20,3+r()*r()*66,.45+6*r()**5)
    }
  }
  for(let i=0;i<7000;i++) {
    g.fillStyle=r()<.84?paper:ink
    g.globalAlpha=.24*r()
    g.fillRect(r()*800,r()*800,.8+r()*r()*9,.45+2*r()**5)
  }
  return g.canvas
}

// Broken shafts on a separate plate, projected between ranks of mirrors.
function lightPlate(b,r) {
  const g=surface(700,700)
  g.translate(350,350)
  g.fillStyle=glaze(g.createRadialGradient(0,0,0,0,0,345),0,b.ink,.16,b.dye,.5,b.foil,1,'transparent')
  g.globalAlpha=.72;g.fillRect(-350,-350,700,700)
  for(let i=0;i<56;i++) {
    const x=(r()-r())*220,y=(r()-r())*230
    g.fillStyle=i%2?b.dye:b.foil
    g.save();g.translate(x,y);g.rotate(sin(x*.02)*.38)
    for(let j=0;j<150;j++) {
      g.globalAlpha=.23*r()
      const u=(r()-r())*96,v=(r()-r())*36
      g.fillRect(u,v+sin(u*.03+x)*5,1+40*r()**3,1+3*r()**2)
    }
    g.restore()
  }
  g.fillStyle=b.ink
  for(let i=0;i<2000;i++) {
    g.globalAlpha=.42*r()**3;g.fillRect((r()-r())*220,(r()-r())*240,1+120*r()**12,.6+1.6*r()**4)
  }
  return g.canvas
}

function path(points) {
  const p=new Path2D()
  for(const [x,y] of points)p.lineTo(x,y)
  return p
}

function band(a,b) {
  const p=path(a)
  for(let i=b.length-1;i>=0;i--)p.lineTo(...b[i])
  p.closePath()
  return p
}

function stroke(c,p,color,width,alpha) {
  c.strokeStyle=color;c.lineWidth=width;c.globalAlpha=alpha;c.stroke(p)
}

// Ribs head for independent, off-axis vanishing points. Across gaps the
// bevel continues unbroken but the underlying flutes fall into shadow.
function carve(b,front,base,pigment,patina,r) {
  const {paper,ink}=b,wall=band(front,base)
  const points=front.concat(base)
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1])
  const left=Math.floor(Math.min(...xs))-4,min=Math.floor(Math.min(...ys))-4
  const w=Math.ceil(Math.max(...xs))-left+4,h=Math.ceil(Math.max(...ys))-min+4
  const k=Math.min(1,Math.sqrt(1050000/(w*h)))
  const g=surface(Math.ceil(w*k),Math.ceil(h*k))
  g.scale(k,k);g.translate(-left,-min);g.lineJoin='round'
  g.fillStyle=paper;g.fill(wall)
  const v=(j,t)=>[front[j][0]*(1-t)+base[j][0]*t,front[j][1]*(1-t)+base[j][1]*t]
  const edge=t=>path(front.map((_,j)=>v(j,t)))
  const cut=2+Math.floor((.12+b.pen)*r()*14),shine=tau*r(),fins=r(),slit=r()*.75
  const open=r()<b.bend,pierced=r()<b.stock*.9
  for(let i=0;i<front.length-1;i++) {
    const [x,y]=front[i],[nextX,nextY]=front[i+1]
    const slope=Math.atan2(nextY-y,nextX-x)
    const lum=sin(shine+slope*3+x/95)
    const face=band([front[i],front[i+1]],[base[i],base[i+1]])
    g.globalAlpha=.22+abs(lum)*.55+r()*.21
    g.fillStyle=lum<-.18?paper:lum>.92?ink:lum>.42?pigment:patina
    g.fill(face)
    const tooth=i%cut===0
    const a=tooth ? .055 : .18
    if(tooth || r()<fins*.27){
      const floor=tooth ? .94 : Math.max(a+.05,.5+.4*cos(x/109))
      g.fillStyle=paper;g.globalAlpha=.72
      g.fill(band([v(i,a),v(i+1,a)],[v(i,floor),v(i+1,floor)]))
      stroke(g,path([v(i,a),v(i,floor)]),tooth?ink:patina,tooth?1.1:2,.83)
      stroke(g,path([v(i,.3),v(i,.36)]),pigment,3,.75)
    }
    if(r()<slit)stroke(g,path([v(i,.1),v(i,.92)]),paper,1,.65)
    if(tooth&&i>=cut&&(pierced||open)) {
      const a=i-cut+1,crown=.15+r()*.13
      const arch=path([v(a,.79),v(a,crown+.11)])
      arch.quadraticCurveTo(...v(Math.round((a+i)/2),crown-.24),...v(i,crown+.11))
      arch.lineTo(...v(i,.79));arch.closePath()
      g.fillStyle=paper;g.globalAlpha=open?.94:.8
      if(open)g.globalCompositeOperation='destination-out'
      g.fill(arch);g.globalCompositeOperation='source-over'
      stroke(g,arch,paper,3,.8);stroke(g,arch,lum>.2?pigment:patina,1.1,.82)
      for(let j=a+1;j<i;j++) {
        if(r()<.6)stroke(g,path([v(j,.56),v(j,.78)]),lum>.53?ink:pigment,r()*2.2,.7)
      }
    }
  }
  for(const [i,t] of [.025,.066,.136,.17,.785,.82,.85,.882,.961].entries()) {
    stroke(g,edge(t),i%2?paper:i%4?pigment:ink,i%2?4:1.55,i%2?.84:.68)
  }
  stroke(g,path(base),ink,1.3,.7)
  return {sheet:g.canvas,min,left,k,wall}
}

function section(b,r,layer,count) {
  const z=layer/(count-1)
  const theta=PI*b.orbit+PI*(layer%2===0)+(r()-.5)*(.13+2*b.spread)+z*b.tone*.85+(1-z)**3*(1+b.bend*3)
  const width=52+r()**2*(120+b.tone*195),depth=25+r()*(110+b.bend*83),rake=(r()-.5)*2.5
  const front=[],rear=[],base=[]
  const n=2+Math.floor(b.stock**2*10+r()*3)
  const step=12+26*r(),rise=(r()-.5)*.24
  const focus=(r()-.5)*1.6,warp=r(),notch=r()*r()*b.stock
  const curl=(warp-.5)*(.08+2.6*b.bend**2)
  const bend=([x,y])=>{
    if(!curl)return [x,y]
    const a=x*curl*.002
    return [sin(a)*500/curl-y*sin(a),500/curl*(1-cos(a))+y*cos(a)]
  }
  let x=-1090,y=-r()*120
  while(x<1080) {
    const span=Math.min(2180/n*(.24+r()*1.23),1090-x),lift=r()*225-115
    const arc=(r()-.5)*Math.min(span,395)*(.12+1.05*b.bend)
    const reverse=r()<.25?-1:1, steps=4+Math.floor(span/6)
    const paired=r()<b.stock*.58,sub=paired?2+Math.floor(b.stock*4):1
    for(let i=0;i<steps;i++) {
      const u=i/steps,t=u*2-1
      const a=pow(1-abs(t)**(.65+b.bend*3),.25+b.pen)
      const dx=x+u*span,dy=y+(lift-y)*u+a*arc
      const v=dy*(.4+z*.58)+rise*dx+abs(sin(u*sub*PI))**.45*notch*55
      const yy=b.bend<.22?Math.round(v/step)*step:b.bend<.43?dy*.35+Math.round(v/step)*step*.65:v
      const d=depth*(.72+.38*sin(dx/175)+.25*a)
      const back=width*(.69+.36*sin(dx/262)+.45*reverse*a)
      front.push(bend([dx,yy]));base.push(bend([dx+d*(rake+focus*dx*.0023),yy+d]));rear.push(bend([dx,yy-back]))
    }
    x+=span;y=lift
  }
  const pigment=r()<.5?b.dye:b.foil, patina=pigment===b.dye?b.foil:b.dye
  return {z,theta,width,pigment,patina,
    face:band(rear,front),edge:path(front),lip:path(rear),base:path(base),
    relief:carve(b,front,base,pigment,patina,stream(r()*2**32)),
    bias:r()-.5,phase:tau*r(),pitch:r()-.5,twist:r()-.5,flip:r()<.5?-1:1}
}

function make(book,seed) {
  const r=stream(seed),count=7+Math.floor(book.tone*3)
  const planes=Array.from({length:count},(_,i)=>section(book,r,i,count))
  return {seed,sky:ground(book,stream(seed^3159)),light:lightPlate(book,stream(seed^7887)),planes,stage:surface(1,1)}
}

function plane(c,b,sky,p,w,h,t,m,lock) {
  const {paper,ink}=b,{theta,z,phase,pigment,patina,width,bias,twist,pitch,relief}=p
  const swell=sin(t*.19+phase),angle=theta+twist*lock*2+swell*.038+sin(lock*PI)*p.flip*.59
  const shift=sin(t*.31+phase)*11,scale=.39+1.06*z
  const x=(bias*400+lock*p.flip*390+shift)*(z+.35)
  const offset=(z-.28)*305+pitch*218+(1-z)**3*245
  const y=offset+(Math.hypot(w*sin(angle),h*cos(angle))*.40-offset)*lock**2+shift
  c.save()
  c.translate(m[0]*160*(z+.05),m[1]*160*(z+.05))
  c.rotate(angle);c.translate(x,y);c.scale(scale,scale)
  c.lineJoin='round'
  const light=phase+swell*.47+lock*3+m[0]*.7,u=185*cos(light)
  const sheen=glaze(c.createLinearGradient(u-480,0,u+540,0),0,paper,.32,pigment,.45,paper,.62,patina,.65,ink,.68,patina,.79,paper,1,pigment)
  c.save();c.clip(p.face)
  // Read before painting: successive mirrors see the image and all its reflections.
  c.save()
  c.translate(-x*.58,-.65*width)
  c.transform(.7,.21*sin(light),pitch*.6,-.47-.23*cos(light),0,0)
  c.rotate(angle+.7*twist+lock)
  c.drawImage(c.canvas,-w*.58,-h*.58,w*1.16,h*1.16)
  c.restore()
  c.globalAlpha=.26;c.drawImage(sky,-950+u,-520,1900,1070)
  c.fillStyle=sheen;c.globalAlpha=.17;c.fill(p.face)
  stroke(c,p.edge,paper,25,.5);stroke(c,p.lip,pigment,12,.27)
  c.restore()
  stroke(c,p.base,paper,28,.26);stroke(c,p.base,paper,12,.44)
  const {sheet,min,left,k,wall}=relief
  c.globalAlpha=1;c.drawImage(sheet,left,min,sheet.width/k,sheet.height/k)
  c.fillStyle=sheen;c.globalAlpha=.24;c.fill(wall)
  const gleam=glaze(c.createLinearGradient(2*u-140,-75,2*u+165,30),0,'transparent',.39,pigment,.52,ink,.55,patina,1,'transparent')
  c.fillStyle=gleam;c.globalAlpha=.26;c.fill(wall)
  stroke(c,p.lip,patina,1.7,.74);stroke(c,p.edge,paper,4,.76);stroke(c,p.edge,ink,1.2,.82)
  stroke(c,p.edge,gleam,4,.7)
  c.restore()
}

export function mirror(c,book,id,w,h,time,mouse,lock) {
  const seed=book.pages[id].seed
  let scene=cache.get(book)
  if(scene?.seed!==seed) {
    scene=make(book,seed)
    cache.set(book,scene)
  }
  const {stage:g,sky,planes,light}=scene
  const k=Math.min(1,1280/Math.max(w,h)),scale=Math.max(w,h)/1000
  const W=w/scale,H=h/scale
  if(g.canvas.width!==Math.round(w*k)||g.canvas.height!==Math.round(h*k)) {
    g.canvas.width=Math.round(w*k);g.canvas.height=Math.round(h*k)
  }
  g.setTransform(g.canvas.width/W,0,0,g.canvas.height/H,g.canvas.width/2,g.canvas.height/2)
  g.fillStyle=book.paper;g.fillRect(-501,-501,1002,1002)
  g.globalAlpha=.44;g.drawImage(sky,-600,-600,1200,1200);g.globalAlpha=1
  for(const [i,p] of planes.entries()) {
    plane(g,book,sky,p,W,H,time,mouse,lock)
    if(i===planes.length-3||i===2) {
      const x=W*(.26*sin(p.phase+lock*3+time*.13)+mouse[0]*.15),y=H*.25*cos(p.phase+lock*2)
      g.save();g.translate(x,y);g.rotate(p.theta+lock)
      g.globalAlpha=i===2?.79:.54;g.drawImage(light,-395,-280,790,560);g.restore()
    }
  }
  if(lock) {
    g.save();g.scale(W/1000,H/1000)
    g.fillStyle=glaze(g.createRadialGradient(0,0,52,0,0,455),0,book.paper,.38,book.paper,1,'transparent')
    g.globalAlpha=lock**3;g.fillRect(-500,-500,1000,1000);g.restore()
  }
  c.drawImage(g.canvas,0,0,w,h)
}

import {stream} from '../base.js'

const {PI,sin,cos,hypot,atan2,min,max,sqrt}=Math
const tau=2*PI
const along=([x,y],a,d)=>[x+cos(a)*d,y+sin(a)*d]
const angle=([x,y],[u,v])=>atan2(v-y,u-x)
const gap=([x,y],[u,v])=>hypot(u-x,v-y)
const mix=([x,y],[u,v],t)=>[x+(u-x)*t,y+(v-y)*t]

// A company divides the available space unevenly. Each division adds a
// hand-off between the closest members of the two new companies.
function company(w,h,r,tilt,spread){
  const people=[], pairs=[]
  function split(x,y,w,h,n){
    if(n===1){
      const p={x:x+w/2,y:y+h/2,w,h,key:r()*2**32,i:people.length}
      people.push(p)
      return [p]
    }
    const k=1+Math.floor(r()*(n-1)), f=.14+.72*k/n+(r()-.5)*.24
    const across=w>h*(.74+r()*.62)
    const a=split(x,y,across?w*f:w,across?h:h*f,k)
    const b=split(across?x+w*f:x,across?y:y+h*f,across?w*(1-f):w,across?h:h*(1-f),n-k)
    let best=Infinity, link
    for(const l of a) for(const m of b){
      const d=hypot(l.x-m.x,l.y-m.y)
      if(d<best){best=d;link=[l,m]}
    }
    pairs.push(link)
    return a.concat(b)
  }
  split(0,0,w,h,1+Math.floor(10*r()**2.25))
  // A tilted company can revolve around a soloist rather than pass a
  // gesture along a chain. Keep a gap in the circle for the next arrival.
  const n=people.length
  if(n>=6 && Math.abs(tilt)>.42){
    pairs.length=0
    const leader=people[0]
    const scale=min(.49,1.93/n**.88)
    Object.assign(leader,{x:w/2,y:h/2,w:w*.56,h:h*.56})
    for(let i=1;i<n;i++){
      const p=people[i],a=tilt+(i-1)*tau/(n-1+spread)
      Object.assign(p,{x:w*(.5+.43*cos(a)),y:h*(.5+.43*sin(a)),w:w*scale,h:h*scale})
      pairs.push([spread<.38 || i===1?leader:people[i-1],p])
    }
  }else if(n===2 || (n>2 && r()<.5))pairs.push([people.at(-1),people[0]])
  return {people,pairs}
}

export function cast(c,book,id,w,h,t,phase,mouse){
  const {paper,ink,dye,foil,haze}=book, {seed,direction,tilt}=book.pages[id]
  const r=stream(seed^0x9d7e), {people,pairs}=company(w,h,r,tilt,book.spread)
  const beat=phase*(1.55+book.bend)+t*tau+r()*tau
  const twist=direction*(.12+r()*.32), costume=r()<.5?[dye,foil]:[foil,dye]
  const air=r(), spring=r(), cut=stream(seed^0x5da)()
  c.save()
  c.beginPath();c.rect(0,0,w,h);c.clip()
  // Fit the action, not the assigned cells. Queue only the transforms and
  // the flat marks, using the convex hulls of their control points.
  const marks=[]
  let left=w,right=0,top=h,bottom=0,transform=null
  function include(x,y,r=0){
    if(transform){
      const [a,b,c,d,e,f]=transform
      const u=a*x+c*y+e
      y=b*x+d*y+f;x=u
      r*=max(hypot(a,b),hypot(c,d))
    }
    left=min(left,x-r);right=max(right,x+r);top=min(top,y-r);bottom=max(bottom,y+r)
  }
  function pathBounds(path){
    for(const p of path)for(let i=0;i<p.length;i+=2)include(p[i],p[i+1])
  }
  c.lineCap=c.lineJoin='round'
  function draw(color,...path){
    pathBounds(path)
    marks.push(()=>{
      c.beginPath()
      c.moveTo(...path[0])
      for(let i=1;i<path.length;i++){
        const p=path[i]
        if(p.length===2)c.lineTo(...p)
        else if(p.length===4)c.quadraticCurveTo(...p)
        else c.bezierCurveTo(...p)
      }
      c.fillStyle=color;c.fill()
    })
  }
  function oval(color,pos,a,b,rot=0){
    include(...pos,max(a,b))
    marks.push(()=>{
      c.beginPath();c.ellipse(...pos,a,b,rot,0,tau);c.fillStyle=color;c.fill()
    })
  }
  function line(color,size,start,...points){
    include(...start);pathBounds(points)
    marks.push(()=>{
      c.beginPath();c.moveTo(...start)
      for(const p of points)p.length===2?c.lineTo(...p):c.quadraticCurveTo(...p)
      c.lineWidth=size;c.strokeStyle=color;c.stroke()
    })
  }
  const lean=twist+.23*sin(beat*.63)+.21*mouse[0]
  for(const p of people){
    const g=stream(p.key), u=beat-p.i*(.6+spring*1.6)
    const push=sin(u+.4*sin(u)), side=g()<.5?-1:1
    const dx=(g()-.5)*.24+cos(u)*.065,dy=(g()-.5)*.25+push*.093
    p.center=[p.x+p.w*dx+lean*(p.y-h*.5)*.48,p.y+p.h*dy-lean*(p.x-w*.5)*.52]
    p.size=min(p.w,p.h)*(.22+.12*g())
    p.u=u;p.push=push;p.side=side
    p.color=costume[p.i%2];p.alt=costume[1-p.i%2]
    p.mate=pairs.find(pair=>pair.includes(p))?.find(m=>m!==p)
    p.tips=[]
  }
  // Opposite impulses travel along the same chord. The two fingertips
  // coincide at the catch, separate on release, then recoil at the elbow.
  for(const [i,[a,b]] of pairs.entries()){
    const u=beat-i*1.21, stride=min(gap(a.center,b.center)*.43,a.size+b.size)
    const axis=angle(a.center,b.center), out=people.length>2 && i%2?-1:1
    const catchAt=along(mix(a.center,b.center,.5+.13*sin(u)),axis+PI/2,stride*out*(.46+.33*cos(u)))
    const release=max(0,sin(u+.6))**2
    for(const p of [a,b]){
      const sign=a===p?1:-1
      p.tips.push([mix(catchAt,p.center,.48*release),out*sign,release])
    }
    if(release<.18){
      for(let j=-1;j<2;j++){
        const ray=axis+out*PI/2+j*.64
        line(ink,stride*.038*(1-release/.18),along(catchAt,ray,stride*.17),along(catchAt,ray,stride*(.39-release)))
      }
    }
  }

  // A cut of cloth broadens on one side of the bone and pinches at the
  // hinge. Pleats are sections of the same quadratic, not a texture.
  function fold(a,b,radius,bend,color,trim,n){
    const normal=angle(a,b)+PI/2, mid=mix(a,b,.48)
    const far=along(mid,normal,bend+radius*1.9), near=along(mid,normal,bend-radius*.65)
    const point=(v,t)=>mix(mix(a,v,t),mix(v,b,t),t)
    draw(color,a,[...far,...b],[...near,...a])
    for(let i=0;i<n;i++){
      const t=.14+.72*i/n
      draw(trim,point(far,t),point(far,t+.38/n),point(near,t+.58/n),point(near,t+.29/n))
    }
  }
  function reach(p,end,side,release,g,free){
    const {size:s,center:a,color,alt,u}=p, d=gap(a,end), axis=angle(a,end)
    const elbow=along(mix(a,end,.36+.27*g()),axis+PI/2,side*(.23+g()*.41+.14*sin(u-1))*min(d,s*1.6))
    const thick=.12+g()**2*.95, k=free?color:ink
    const b=angle(elbow,end), f=s*(free ? .26 : .29)
    const n=g()<.44?3+Math.floor(g()*6):0
    // A second gesture can grow from the crease, never from the tip.
    // Its delay makes the small row of joints answer the large one.
    if(free && book.pen>.5 && people.length<6){
      const sweep=side*PI*(.36+.14*sin(u-.91)), start=angle(a,elbow)
      const count=1+Math.floor((book.pen-.5)*12)
      for(let j=0;j<count;j++){
        const v=(j+.5)/count-.5, tilt=start+sweep+v*1.76+.18*sin(u-j*.4)
        const bend=along(elbow,tilt,s*(.36+.29*cos(v*3)))
        const tip=along(bend,tilt+side*(.91+.58*cos(u-j*.28)),s*(.47+.11*sin(u-j)))
        line(ink,s*.027,elbow,bend,tip)
        fold(elbow,bend,s*.19,side*s*.21,j%2?haze:alt,paper,0)
        oval(j%2?color:ink,tip,s*.13,s*.054,tilt)
      }
    }
    const cloth=(cut+.53*g()+.19*free)%1, flow=side*(.83+.18*cos(u-.68))*s
    if(cloth<.37){
      const v=angle(a,elbow), wing=along(elbow,v+PI/2,-flow*thick)
      draw(k,a,[...along(a,v-.67*side,s*1.63),...wing,...elbow],
        [...along(elbow,b-PI/2,-flow*.84),...along(end,b+PI,flow*.64),...end],[...elbow,...a])
      line(ink,s*.036,a,[...elbow,...end])
      for(let j=0;j<4;j++){
        const l=mix(a,elbow,j*.092+.44),q=along(l,v+PI/2,-flow*thick*.68)
        draw(free?ink:paper,l,q,along(l,v,s*.045))
      }
      fold(elbow,end,s*.36,side*s*.43,free?alt:color,haze,n)
    }else if(cloth<.67){
      const m=angle(a,elbow),bar=along(elbow,m+PI/2,flow*.96)
      draw(k,a,bar,along(elbow,b+PI*.5,-flow*.29))
      const n=4+Math.floor(g()*6)
      for(let j=0;j<n;j++){
        const axis=mix(elbow,end,j/n), tip=along(axis,b+PI/2,flow*(.76+.22*sin(u-j*.4))*(1-j/n))
        draw(j%2?(free?ink:alt):color,axis,along(tip,b-.5,s*.16),tip,along(axis,b,s*.2))
      }
      line(ink,s*.045,a,elbow,end)
    }else{
      line(ink,s*(.033+.047*g()),a,elbow,end)
      fold(a,elbow,s*thick,side*s*.12,k,paper,n)
      fold(elbow,end,s*(1.22-thick)*.47,-side*s*.22,free?alt:color,haze,n?0:4)
    }
    oval(ink,elbow,s*.111,s*.111)
    oval(haze,elbow,s*.05,s*.05)
    const count=free?1+Math.floor(g()**2*7):3
    for(let j=0;j<count;j++){
      const v=count===1?0:j/(count-1)-.5
      const rot=b+v*(2.2+release)+side*.36*sin(u-1.6)
      const l=f*(1.12+g()*1.57)*(1-.55*Math.abs(v))
      const tip=along(end,rot,l), wide=l*(.08+g()*.34)
      draw(j%2?k:ink,end,[...along(tip,rot+1.57,wide),...along(tip,rot-1.57,wide),...end])
      if(!free)oval(j===1?haze:alt,along(end,rot,l*.72),f*.16,f*.14,rot)
    }
  }
  for(const p of people){
    const g=stream(p.key^198), {w:pw,h:ph,u,side}=p
    const count=(p.mate?1:3)+Math.floor(min(8,19/people.length)*(air*.52+.48*g())**2)
    const start=g()*tau, fan=.48+g()*.51
    for(let i=0;i<count;i++){
      const a=start+tau*(p.mate?fan:1)*i/count+.26*sin(u-i*.55)
      const x=cos(a),y=sin(a), extent=(.77+g()*.18)/max(Math.abs(x),Math.abs(y))
      reach(p,[p.x+x*pw*.47*extent,p.y+y*ph*.47*extent],side*(i%2?1:-1),.6+.4*sin(u-i),g,true)
    }
    for(const tip of p.tips)reach(p,...tip,g,false)
  }

  // The mask is the torso. Its upper and lower halves move independently;
  // the exposed seam is a chorus of narrow valves.
  for(const p of people){
    const g=stream(p.key^788), {u,push,size:s,center,color,alt,side}=p
    const target=p.mate?.center||[w*(.5+side*.4),h*.3]
    const face=angle(center,target), up=p.mate?(p.mate.x<p.x?-1:1):side
    const yaw=side*.38+push*.25+mouse[1]*.32
    // Draw the weight of the rear fold towards the first active grip.
    const bow=p.tips.length?cos(angle(center,p.tips[0][0])-face)*(1-p.tips[0][2]):cos(u*.83)
    const sx=s*(.76+.55*g())*(1-.09*push),sy=up*s*(.72+g()*.63)*(1+.12*push)
    const a=face+yaw
    const matrix=[sx*cos(a),sx*sin(a),-sy*sin(a),sy*cos(a),...center]
    transform=matrix
    marks.push(()=>{c.save();c.transform(...matrix)})
    const sail=2+Math.floor(12*g()**2), flare=.26+1.44*g(), style=(g()*.62+book.spread)%1
    const plume=1.03+g()*.62+.24*bow, flop=cos(u-.8)*.21
    for(let j=0;j<sail;j++){
      const t=j/(sail-1), a=PI+(t-.5)*flare*2+flop+.19*sin(u-2*t)
      const tip=along([-.25,0],a,plume*(.76+g()*.63)), wide=(.44+g()*.73)/sqrt(sail)
      const high=along(tip,a+1.57,wide), low=along(tip,a-1.57,wide)
      const mark=j%2?alt:color
      if(style<.34){
        draw(mark,[.28,.05],high,low,[-.5,.1])
        draw(ink,[-.4,0],mix(high,low,.1),mix(high,low,.25))
      }else if(style<.65){
        line(ink,.031,[-.25,0],[...high,...tip]);oval(mark,tip,wide*.78,wide*.31,a)
      }else{
        draw(mark,[0,0],[...high,...tip],[...low,-.45,.1])
        line(ink,.031,[-.54,0],[...mix(high,low,.17),...tip])
      }
    }
    const width=.63+g()*.68, brow=.56+g()*.53, lower=.44+g()*.55
    const lip=.22+.16*cos(u+.9), point=[width,-lip]
    const open=.05+.95*min(1,(1+cos(u*.83))*6)
    const shape=(.36*book.orbit+g()+.13*p.i)%1
    function lens(x,y,d,a){
      oval(paper,[x,y],d,d*.73*open,a)
      const pos=along([x,y],a,d*(.29+.17*mouse[0]+.22*sin(u-.9)))
      oval(ink,pos,d*.38,d*.61*open,a)
      oval(paper,along(pos,a-.93,.22*d*open),.11*d*open,.11*d*open)
    }
    if(shape<.32){
      const l=[-.82,.4], top=[-.26,-brow*1.45]
      draw(ink,l,top,[width,.14],[.1,lower*1.52])
      draw(color,l,[-.6,-.33,...top],[width+.12,-lip],[.17,.43])
      draw(alt,top,[-.9,.05],[-1.2,-brow*.76])
      const n=2+Math.floor(g()*4)
      for(let i=0;i<n;i++){
        const t=i/n
        const pos=mix(top,[width,.14],.29+.53*t)
        lens(pos[0]-.21,pos[1]+.14,(1-t*.58)*.44,-.68)
      }
      const chin=[.1,lower*(1.25-lip)]
      draw(haze,[-.49,.21],[...chin,.61,.11],[...along(chin,PI/2,lip),-.49,.21])
      for(let i=0;i<5;i++)draw(paper,[-.89+i*.085,.15],[-.77+i*.085,.39],[-.93+i*.085,.17])
    }else if(shape<.56){
      const rim=.43+lip*.48, count=3+Math.floor(g()**2*8)
      oval(ink,[0,0],.92,brow,-.51)
      for(let i=0;i<count;i++){
        const t=i/count, a=t*tau+u*.36
        const tip=along([0,0],a,1.38+(.28+.26*g())*sin(u-3*a))
        draw(i%2?color:alt,[0,0],[...along(tip,a-PI/2,.83),...along(tip,a+PI/2,.44),0,0])
      }
      oval(color,[0,0],.82,.81,-.24)
      oval(ink,[.15,.07],.66,rim,-.41)
      const laugh=[.57,-lip+.17]
      draw(haze,[-.26,.14],[.13,.27,...laugh],[.48,.53,-.11,.58,-.26,.14])
      lens(.04,-.26,.49,-.25)
      for(let j=0;j<7;j++){
        const a=PI*.71+j*.215
        line(paper,.033,along([0,0],a,.55),along([0,0],a,.76))
      }
    }else if(shape<.77){
      const sweep=[width+.13,.52-lip*2]
      draw(color,[-.66,-.3],[-.12,-1.62,1.3,-1.03,...sweep],
        [.43,1.24,-1.12,1.13,-1.27,.05],[-1.03,.47,-.55,.37,-.66,-.3])
      draw(ink,[-.5,-.51],[.48,-.29,...sweep],[.39,.73,-.84,.77,-.5,-.51])
      draw(haze,[-.29,.19],[.24,.45,.69,-.02],[.3,.52,-.22,.55,-.29,.19])
      const n=2+Math.floor(g()**2*9)
      for(let j=0;j<n;j++){
        const rot=-2.51+j*1.8/n, end=along([0,0],rot,1.34+.3*cos(u-j*.38))
        const base=along([0,0],rot,.47)
        draw(j%2?alt:ink,base,[...along(end,rot+1,.37),...end],[...along(base,rot-1,.37),...base])
        const radius=.17+.12*cos(j/n)
        oval(ink,end,radius*1.1,radius*(.73*open+.12),rot+1)
        lens(end[0],end[1],radius,rot+1)
      }
      for(let j=0;j<4;j++){
        const x=-1.05+.14*j
        line(paper,.031,[x,.42],[x+.22,.54],[x+.16,.65])
      }
    }else{
      const peak=[-.46-.18*bow,-brow*1.3]
      draw(color,[-.8,-.4],peak,[.36,-brow,...point],[.59,lower*1.4,-1.23,lower*1.2,-.8,-.4])
      for(let i=0;i<5;i++){
        const pos=mix(peak,[-.83,-.25],.21+i*.155)
        line(ink,.031,pos,along(pos,-.43,.17))
      }
      const throat=[-.71,.08], span=.47+g()*.4
      draw(ink,throat,[-.5,-span,.61,-span,...point],[width*.63,.42+lip,-.26,.66,...throat])
      const nt=3+Math.floor(g()**2*17)
      for(let i=0;i<nt;i++){
        const t=i/nt, x=-.48+t*(width+.17), y=.164+.14*sin(PI*t)-t*.25
        const length=(.13+.16*sin(PI*t))*(.86+.43*sin(u*2-t*4))
        draw(i%4===0?haze:paper,[x,y],[x+(width+.17)*.72/nt,y-.027],[x+.07,y-length])
      }
      lens(-.16,-.32+flop*.32,.39,-.24)
      draw(alt,[-.79,-.09],[-.45,-brow*1.35,.4,-brow*.92,.66,-.56],[.19,-.75,-.53,-.42,-.79,-.09])
    }
    marks.push(()=>c.restore());transform=null
  }
  const sx=w/(right-left),sy=h/(bottom-top),limit=min(sx,sy)*1.24
  c.translate(w*(.5+.025*mouse[0]),h*(.5+.025*mouse[1]))
  c.scale(min(limit,sx)*.929,min(limit,sy)*.929)
  c.translate(-(left+right)*.5,-(top+bottom)*.5)
  for(const mark of marks)mark()
  c.restore()
}

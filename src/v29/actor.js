import {stream} from '../base.js'

// A colony seen in profile. The speaking end is the origin; successive
// whorls carry either swimming vanes, feelers or jointed grasping limbs.
export function actor(c,seed,w,h,time,speaking,face,colors) {
  const r=stream(seed), int=n=>Math.floor(n*r())
  const {sin,cos,round,min,max,PI}=Math
  const n=int(11), turn=(r()-.5)*6.5, spacing=.53+r()*1.38
  const fork=int(n+1), spread=.25+r()*1.97
  const thick=4+r()*9, skull=10+r()*9, brow=9+r()*8
  const beak=skull+1+r()*10, hook=r()*8-4, chin=2+int(4)
  const body=r()<.5?2:3, trim=5-body, dark=r()<.27?0:body
  const eyes=1+int(3)*int(2), temper=r()-.5, stride=r()*6
  const t=time*(1.9+r()), voice=speaking?1:0
  const beat=voice*(.5+.5*sin(t*2.7+stride)), breath=sin(t)
  const vowel=voice*(.5+.5*sin(t*7+1.6*sin(t*2)+stride))
  const blink=time && (time+stride)%3.1<.14

  // Fit the unposed skeleton only. Never recenter or zoom with a syllable.
  let left=-skull, right=beak+chin, top=-brow, bottom=max(brow*1.25,brow*.44+hook+2*chin+5)
  function include(x,y,a) {
    left=min(left,x-a); right=max(right,x+a)
    top=min(top,y-a); bottom=max(bottom,y+a)
  }
  const spine=[{x:0,y:0,a:skull,b:brow}], limbs=[]
  let angle=PI*.5+r()*2.38
  for(let i=1;i<=n;i++) {
    const parent=i>fork && fork>1 ? i-fork-1 : i-1
    const prev=spine[parent], u=i/n, a=thick*(1-.65*u*u)+1
    if(parent!==i-1) angle=spine[parent+1].angle-spread
    const b=a*(.55+r()*.85), distance=(a+prev.a)*spacing
    const x=min(0,prev.x+distance*cos(angle)), y=prev.y+distance*sin(angle)
    spine.push({x,y,a,b,angle,parent})
    include(x,y,max(a,b))
    angle+=turn/n
  }
  function sprout(i,theta,length,kind,width) {
    const root=spine[i], bend=(r()-.5)*(kind===1?2.7:1.55)
    const x=root.x+length*.58*cos(theta), y=root.y+length*.58*sin(theta)
    const end=theta+bend
    const tx=x+length*.58*cos(end), ty=y+length*.58*sin(end)
    const reach=kind===1?width*2.6:width
    include(x,y,width); include(tx,ty,reach)
    limbs.push({i,x,y,tx,ty,end,kind,width})
  }
  for(const side of [-1,1]) {
    const kind=int(3), size=6+r()*33, width=1.6+r()*3.8, skip=1+int(3)
    const rake=r()*.95
    for(let i=1;i<=n;i+=skip) {
      const p=spine[i]
      sprout(i,p.angle+side*(1.65-rake),size*(.6+.5*r())+p.b,kind,width)
    }
  }
  const crest=n===0?2+int(7):int(4), kind=int(3), length=8+r()*32, width=2+r()*4
  for(let i=0;i<crest;i++) {
    const f=(i+.5)/crest
    sprout(0,PI*(.57+f*(n===0?1.13:.97)),skull+length*(.6+r()*.62),kind,width)
  }

  const facet=r(), pattern=int(4), iris=r(), glaze=r()
  const stalk=max(0,r()*3-1.72), fan=r()-.5
  top=min(top,-brow*(1.1+stalk))
  const unit=min((w-14)/(right-left),(h-15)/(bottom-top))
  const ox=(w-1-unit*(left+right))/2, oy=(h-1-unit*(top+bottom))/2
  const px=(x,y)=>[round(ox+x*unit),round(oy+y*unit)]
  const pixels=new Uint8Array(w*h)
  // Rasterize directly into palette indices for hard edges, including curves.
  function oval([x,y],a,b,k) {
    a=round(a); b=round(b)
    for(let j=-b;j<=b;j++) {
      const d=Math.floor((a+.5)*Math.sqrt(1-(j/(b+.5))**2))
      const offset=(y+j)*w+x
      pixels.fill(k+1,offset-d,offset+d+1)
    }
  }
  function stroke([x,y],[u,v],a,b,k) {
    const count=max(1,Math.abs(u-x),Math.abs(v-y))
    for(let i=0;i<=count;i++) {
      const f=i/count, d=round(a+f*(b-a))
      oval([round(x+f*(u-x)),round(y+f*(v-y))],d,d,k)
    }
  }
  function tube(p,q,a,b,k) {
    stroke(p,q,a+1,b+1,0); stroke(p,q,a,b,k)
  }
  function shell([x,y],a,b,k) {
    a=round(a); b=round(b)
    const shade=k===body?trim:body
    for(let j=-b-1;j<=b+1;j++) {
      const v=j/(b+1.4), offset=(y+j)*w+x
      const d=round((a+1)*min(1,(1-Math.abs(v)**(1.3+facet*2))**.45))
      pixels.fill(1,offset-d,offset+d+1)
      if(Math.abs(j)>b) continue
      for(let i=1-d;i<d;i++) {
        const u=i/(a+1), depth=u*u+v*v+.65*v+.36*u
        let ink=depth>.83?shade:k
        if(a>=5 && b>=4) {
          if(pattern===0 && (i-round(j*j/b*.49)+2*a)%5===0 && v>-.39) ink=depth>.83?0:shade
          if(pattern===1 && (j+2*b)%4===0 && u<-.1) ink=depth>.83?0:shade
          if(pattern===2 && depth>.28 && depth<.47) ink=1
          if(pattern===3 && v>.02 && (i+j+2*a+2*b)%4===0 && j%2===0) ink=1
          if(depth>1.35 && (i+j)%2===0) ink=0
        }
        pixels[offset+i]=ink+1
      }
    }
    oval([x-round(a*.29),y-round(b*.59)],a*.22,b*.08,1)
  }
  const joints=spine.map(({x,y},i)=>{
    const [u,v]=px(x,y)
    return [u+round(i?sin(t-i*.5):1.8*beat),v-round(i?(1.4+voice)*sin(t-i*.68):breath+2*beat)]
  })
  for(const {i,x,y,tx,ty,end,kind,width} of limbs) {
    const origin=joints[i], elbow=px(x,y), tip=px(tx,ty)
    const wave=sin(t+end-i*.56), gesture=wave*(1.1+2*voice)
    elbow[1]+=round(gesture*.46)
    tip[0]+=round(gesture*sin(end)); tip[1]-=round(gesture*cos(end))
    const a=width*unit
    if(kind===0) {
      tube(elbow,tip,a,0,trim); tube(origin,elbow,0,a,trim)
      stroke(elbow,tip,a*.6,0,dark); stroke(origin,elbow,0,a*.6,dark)
      stroke(elbow,tip,a*.2,0,1)
      oval(elbow,a*.38,a*.38,1)
    } else {
      tube(origin,elbow,a*.44,0,body); tube(elbow,tip,0,a*.32,trim)
      if(kind===1) {
        for(const sign of [-1,1]) {
          const angle=end+sign*(.39+beat*.8)
          const point=[tip[0]+round(cos(angle)*a*2.5),tip[1]+round(sin(angle)*a*2.5)]
          tube(tip,point,a*.54,0,sign===1?1:trim)
        }
      } else shell(tip,a,a,trim)
    }
  }
  for(let i=n;i>0;i--) {
    const {a,b,parent}=spine[i], p=joints[i], q=joints[parent]
    tube(p,q,a*unit*.33,a*unit*.53,trim)
    shell(p,a*unit,b*unit,i%2?dark:body)
  }

  // The cut-out lower jaw pivots at the cheek. The eyes follow the partner.
  const [x,y]=joints[0], a=round(skull*unit), b=round(brow*unit)
  const mouth=x+round(beak*unit), lip=y+round((brow*.44+hook)*unit)
  const gape=voice*(2+round(vowel*max(3,5*unit))), jaw=max(1,round(chin*unit*.64))
  const hinge=[x,y+round(b*(.42+.5*temper))]
  tube([x,y+b-1],[mouth-1,lip+gape+jaw],b*.25,jaw,trim)
  tube([x,y],[mouth,lip-jaw],b*.68,jaw,body)
  shell([x,y],a,b,dark)
  stroke(hinge,[mouth,lip+round(gape*.5)],0,round(gape*.5),0)
  if(gape>1) {
    stroke([mouth-2,lip+gape-1],[mouth+jaw-1,lip+gape-1],1,0,trim)
    for(let i=0;i<max(1,round(a/4));i++) {
      const u=(i*3+2)/(mouth-x)
      oval([mouth-i*3-2,round(lip+(hinge[1]-lip)*u)],0,1,1)
    }
  }
  oval([mouth,lip-2*jaw+1],0,0,0)
  const size=max(2,round(min(a,b)*(.46+.15*glaze-.11*stalk-.09*(eyes-1))))
  const gap=max(round(a*.57),min(round(a*1.1/max(1,eyes-1)),size*2))
  for(let i=eyes-1;i>=0;i--) {
    const base=x+round(a*.47)-i*gap
    const ex=base+round(stalk*(fan+beat)*size), ey=y-round(b*(.22+stalk))-round(i*fan*size)
    if(stalk>0) tube([base,y],[ex,ey],size*.52,size*.27,trim)
    const height=blink?0:max(1,min(round(.8*b),round(size*(.8+temper*.63+beat*.38))))
    oval([ex,ey],size+1,height+1,0)
    if(blink) continue
    oval([ex,ey],size,height,1)
    const pupil=ex+round(size*(.55-.28*iris))
    oval([pupil,ey],size*(.2+.44*iris),height*.82,0)
    oval([pupil-1,ey-1],0,0,1)
    const lift=round(temper*size+beat*2)
    if(size>2) stroke([ex-size-1,ey-height-1],[ex+size,ey-height+lift],1,0,0)
  }
  c.save()
  if(face<0) { c.translate(w,0); c.scale(-1,1) }
  for(let y=0;y<h;y++) {
    for(let x=0;x<w;) {
      const k=pixels[y*w+x], start=x++
      while(x<w && pixels[y*w+x]===k) x++
      if(k) { c.fillStyle=colors[k-1]; c.fillRect(start,y,x-start,1) }
    }
  }
  c.restore()
}

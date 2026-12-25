import {stream} from '../base.js'

const {PI,sin,cos,min,max,abs,floor}=Math
const tau=2*PI

// A section records the centre of a duct, its tangent and the two lips
// of its membrane. Daughter ducts take their bearings from live sections.
function colony(r) {
  const ducts=[], int=n=>floor(n*r())
  const phase=r()*tau, folds=2+int(10), wave=r()*.75, pulse=r()*r()
  const tooth=3+int(17), grain=r()*.19, taper=.18+r()*.9
  const twist=(r()-.5)*3.4, tilt=(r()-.5)*1.6
  function grow([x,y],bearing,length,width,turn,cycles=1) {
    const duct=[], n=max(20,floor(length/2)), p=phase+r()*2
    for(let i=0;i<=n;i++) {
      const u=i/n, t=u*tau*cycles
      const a=bearing+turn*u+wave*(sin(t+p)-sin(p))
      const envelope=sin(PI*u)**taper
      const b=width*envelope*(1-pulse*.88*abs(sin(t*folds*.5)))
      const lip=side=>b*(1+side*.38*sin(t+p)+.2*sin(folds*t+p*side)+grain*sin(t*tooth)+r()*.05)
      duct.push([x,y,a,lip(-1),lip(1)])
      x+=cos(a)*length/n; y+=sin(a)*length/n
    }
    ducts.push(duct)
    return duct
  }
  const root=[0,0], mode=int(4)
  if(mode===0) {
    // Serial gills: successive ribs can switch sides or stay on one bank.
    const spine=grow(root,tilt,650,12+r()*68,twist)
    const count=7+int(32), one=r()<.36, pitch=r()*1.7+.6, curl=(r()-.5)*5
    for(let i=0;i<count;i++) {
      const u=(i+.5)/count, s=one || i%2 ? 1 : -1, joint=spine[floor(u*(spine.length-1))]
      grow(joint,joint[2]+s*pitch,(.5+.65*r())*(70+230*sin(PI*u)),(240+360*r())/count,s*curl)
    }
  } else if(mode===1) {
    // A hollow whirl, brooding smaller whorls on its rim.
    const count=1+int(8), arc=3.7+r()*5.9, reach=70+100*r()
    const rim=grow(root,tilt,arc*112,reach,arc,1+int(3))
    for(let i=0;i<count;i++) {
      const joint=rim[int(rim.length)], size=(.3+.7*r())/Math.sqrt(count)
      grow(joint,joint[2]+twist,850*size,112*size,3+r()*5)
    }
  } else if(mode===2) {
    // Splitting fronts. A long asymmetric fork can overtake its parent.
    const spread=.32+r(), shrink=.52+r()*.29, depth=2+int(3), width=27+r()*70
    function fork(start,a,size,d) {
      const limb=grow(start,a,260*size,width*size,twist*(r()-.5)*2)
      if(!d)return
      for(const s of [-1,1]) {
        const node=limb[floor((limb.length-1)*(.5+.5*r()))]
        fork(node,node[2]+s*spread,size*shrink*(.77+.42*r()),d-1)
      }
    }
    fork(root,tilt,1,depth)
  } else {
    // Many independent growth fronts depart from a common seam.
    const n=3+int(14), fan=.7+r()*5.6, seam=r()*390, drift=(r()-.5)*7
    for(let i=0;i<n;i++) {
      const f=i/(n-1)-.5
      grow([0,f*seam],tilt+f*fan,230+r()*380,(.5+r())*178/Math.sqrt(n),twist+f*drift,1+r())
    }
  }
  return ducts
}

function develop(book,seed,w,h) {
  const {ink,dye,foil,paper}=book, r=stream(seed), ducts=colony(r)
  let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity
  for(const duct of ducts) for(const [x,y,a,l,b] of duct) {
    for(const k of [-l,b]) {
      const u=x-sin(a)*k, v=y+cos(a)*k
      left=min(left,u);right=max(right,u);top=min(top,v);bottom=max(bottom,v)
    }
  }
  const swap=(w>h)!==(right-left>bottom-top)
  const sx=.9*(swap?h:w)/(right-left), sy=.9*(swap?w:h)/(bottom-top)
  const scale=min(sx,sy), unit=Math.sqrt(w*h)/690
  const [skin,bone,marrow]=Array.from({length:3},()=>{
    const canvas=document.createElement('canvas')
    canvas.width=w; canvas.height=h
    const c=canvas.getContext('2d')
    c.translate(w/2,h/2)
    if(swap)c.rotate(PI/2)
    c.scale(min(sx,scale*1.52),min(sy,scale*1.52))
    c.translate(-(left+right)/2,-(top+bottom)/2)
    c.lineJoin=c.lineCap='round'
    return c
  })
  function line(c,path,color,width,alpha) {
    c.strokeStyle=color; c.lineWidth=width; c.globalAlpha=alpha; c.stroke(path)
  }
  function dot(c,x,y,size,color,alpha) {
    c.fillStyle=color; c.globalAlpha=alpha; c.beginPath()
    c.arc(x,y,size,0,tau); c.fill()
  }
  const rib=.4+1.6*r(), flush=r(), skew=(r()-.5)*.8, pores=r(), haze=r()
  const spacing=2+floor(6*r()), cut=.09+r()*.46, fringe=r()**3
  for(const duct of ducts) {
    const n=duct.length-1, tint=r()<flush?dye:foil, slip=r()*tau
    function point(i,t) {
      const [x,y,a,l,b]=duct[i], k=t*(t<0?l:b)
      return [x-sin(a)*k,y+cos(a)*k]
    }
    function fibre(t,flutter=0) {
      const path=new Path2D()
      for(let i=0;i<=n;i++) path.lineTo(...point(i,t+flutter*sin(9*i/n+slip)))
      return path
    }
    const sheet=fibre(1)
    for(let i=n;i>=0;i--)sheet.lineTo(...point(i,-1))
    skin.fillStyle=ink; skin.globalAlpha=.15+haze*.3; skin.fill(sheet)
    line(skin,sheet,ink,1.3,.76)
    const core=fibre(0)
    line(bone,core,ink,5*rib,.21); line(bone,core,ink,1.5*rib,.84)
    line(marrow,core,foil,2*rib,.95)
    // Narrow channels separate neighbouring laminae. They buckle together
    // where the outside of a turn grows faster than the inside.
    for(const side of [-1,1]) {
      const lining=fibre(side*cut,.05)
      for(let i=n;i>=0;i--) lining.lineTo(...point(i,0))
      skin.fillStyle=r()<.82?ink:tint; skin.globalAlpha=.29; skin.fill(lining)
      line(marrow,lining,tint,2,.75)
      for(let j=0;j<20;j++) {
        const f=(j+r())/20
        const path=fibre(side*f,sin(PI*f)*.08)
        line(skin,path,j%5?ink:tint,.45+r()*1.9,.05+.34*r())
        if(j%6===1)line(marrow,path,tint,r()*2+.6,.56)
      }
      const ribs=new Path2D(), veins=new Path2D(), tissue=new Path2D()
      for(let i=1;i<n;i++) {
        const [x,y]=duct[i], [u,v]=point(i,side*(.84+.16*r()+fringe*r()**5*.42))
        const j=min(n,max(0,i+floor(skew*abs(duct[i][side<0?3:4]))))
        const [a,b]=point(j,side*.54)
        ribs.moveTo(x,y); ribs.quadraticCurveTo(a,b,u,v)
        if(i%spacing===0) {
          veins.moveTo(x,y); veins.quadraticCurveTo(a,b,u,v)
          for(const d of [-1,1]) {
            const [tx,ty]=point(min(n,max(0,i+d*spacing)),side*(.66+.36*r()))
            const q=.25+r()*.48, k=1-q
            veins.moveTo(k*k*x+2*k*q*a+q*q*u,k*k*y+2*k*q*b+q*q*v)
            veins.quadraticCurveTo(.45*a+.55*u,.45*b+.55*v,tx,ty)
          }
        }
        if(i%7===0) {
          tissue.moveTo(x,y); tissue.quadraticCurveTo(a,b,u,v)
          dot(marrow,a,b,rib*(1+r()*2.2),ink,.94)
        }
        if(r()<pores*.49) {
          const [px,py]=point(i,side*(.2+.65*r()))
          const size=min(6,duct[i][side<0?3:4]*.1)*(.18+r()**3)
          dot(skin,px,py,size*1.27,ink,.68); dot(skin,px,py,size,paper,.82)
          dot(marrow,px,py,size,foil,.91)
          if(size>1.3) {
            dot(marrow,px,py,.67*size,paper,.78)
            dot(marrow,px+size*.23,py,.31*size,ink,.96)
          }
        }
        for(let k=0;k<6;k++) {
          const [px,py]=point(i,side*r())
          dot(skin,px,py,(.3+r())*unit/scale,r()<.43?paper:ink,r()*.72)
        }
      }
      line(skin,ribs,ink,.64,.34); line(bone,veins,ink,.76,.72)
      line(marrow,tissue,ink,1.42,.84)
    }
  }
  // Pinholes in the emulsion, not noise in the surrounding paper.
  const grain=document.createElement('canvas')
  grain.width=grain.height=197
  const coat=grain.getContext('2d'), flecks=coat.createImageData(197,197)
  for(let i=3;i<flecks.data.length;i+=4) flecks.data[i]=r()**6*148
  coat.putImageData(flecks,0,0)
  skin.resetTransform(); skin.globalAlpha=1; skin.globalCompositeOperation='destination-out'
  skin.fillStyle=skin.createPattern(grain,'repeat'); skin.fillRect(0,0,w,h)
  return [skin.canvas,bone.canvas,marrow.canvas]
}

export function photogram(book,subject) {
  const seed=book.pages[subject].seed
  let layers
  return (ctx,w,h,time,mouse,drift,exposed)=>{
    if(!layers || layers[0].width!==w || layers[0].height!==h) layers=develop(book,seed,w,h)
    const [skin,bone,marrow]=layers, t=time*.52+(seed%71)
    const x=(mouse[0]*.026+.003*sin(t))*w, y=(mouse[1]*.03+drift*.019+.003*cos(t))*h
    ctx.save(); ctx.clearRect(0,0,w,h)
    ctx.globalAlpha=exposed ? .17 : 1; ctx.drawImage(skin,-x,-y)
    ctx.globalAlpha=exposed ? .54 : 1; ctx.drawImage(bone,0,0)
    ctx.globalAlpha=exposed ? 1 : .2+.09*cos(t); ctx.drawImage(marrow,x,y)
    const sweep=w*(.46+.47*sin(t)+mouse[0]*.66+drift*.27)
    const sheen=ctx.createLinearGradient(sweep-w*.55,0,sweep+w*.55,h*.29)
    sheen.addColorStop(0,book.dye); sheen.addColorStop(.43,book.foil)
    sheen.addColorStop(.55,book.ink); sheen.addColorStop(1,book.dye)
    ctx.globalCompositeOperation='source-atop'; ctx.globalAlpha=.33
    ctx.fillStyle=sheen; ctx.fillRect(0,0,w,h); ctx.restore()
  }
}

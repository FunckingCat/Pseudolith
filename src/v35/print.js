import {stream} from '../base.js'

const {sin,cos,PI,abs,pow,min,max,floor}=Math
const tau=2*PI
const blend=(a,b,t)=>'#'+[1,3,5].map(i=>{
  const x=parseInt(a.slice(i,i+2),16),y=parseInt(b.slice(i,i+2),16)
  return Math.round(x+(y-x)*t).toString(16).padStart(2,'0')
}).join('')

// A printing plate extends past the frame, so the reader can look around
// the edge of a headland. Only the registration of the plates changes live.
export function panorama(book,id,width,height) {
  const seed=book.pages[id].seed
  let r=stream(seed^0x35d7),c
  const rand=(a,b)=>a+(b-a)*r(), pick=a=>a[floor(a.length*r())]
  const [ink,shade,mist,zenith,fire,amber,light]=book.colors
  const H=min(1100,max(510,1550*height/width)), W=width/height*H
  const pad=160, left=-pad, right=W+pad
  const lens=stream(seed^0x353c), altitude=lens(), reach=lens()
  const harbor=altitude<.28, gorge=altitude>.77, high=altitude>.51 && !gorge
  const side=r()<.5 ? -1 : 1, cx=W*(.5+side*rand(gorge ? -.09 : .1,gorge ? .16 : .35))
  const water=H*(harbor ? rand(.47,.59) : high ? rand(.77,.87) : rand(.61,.77))
  const sy=water-H*(harbor ? rand(.16,.29) : high ? rand(.29,.57) : rand(.18,.42))
  const size=min(W,H), radius=size*rand(.045,gorge ? .23 : .152)
  const scene=id && r()<.44 ? floor(6*r()) : book.settlement
  const terrain=id && r()<.36 ? floor(5*r()) : book.terrain
  const bank=W*(.5-side*rand(gorge ? .26 : .03,gorge ? .43 : .34)), land=high || !harbor && terrain===0
  const plates=[],glints=[]
  function layer(depth) {
    const canvas=document.createElement('canvas'), scale=height/H
    canvas.width=width+Math.ceil(2*pad*scale);canvas.height=height+Math.ceil(pad*scale)
    c=canvas.getContext('2d');c.scale(scale,scale);c.translate(pad,pad/2)
    plates.push({canvas,depth})
  }
  function rect(color,x,y,w,h) {
    c.fillStyle=color;c.fillRect(x,y,w,h)
  }
  function path(points,fill,edge,weight=1) {
    c.beginPath()
    for(const [x,y] of points)c.lineTo(x,y)
    if(fill){c.closePath();c.fillStyle=fill;c.fill()}
    if(edge){c.strokeStyle=edge;c.lineWidth=weight;c.stroke()}
  }
  const line=(color,w,...points)=>path(points,null,color,w)
  function ellipse(color,x,y,w,h=w,angle=0,stroke=0) {
    c.beginPath();c.ellipse(x,y,w,h,angle,0,tau)
    if(stroke){c.lineWidth=stroke;c.strokeStyle=color;c.stroke()}
    else{c.fillStyle=color;c.fill()}
  }
  function gradient(y,h,...colors) {
    const g=c.createLinearGradient(0,y,0,y+h)
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
    return g
  }
  function glare(x,y,size,color) {
    const g=c.createRadialGradient(x,y,0,x,y,size)
    g.addColorStop(0,color+'c0');g.addColorStop(.38,color+'45');g.addColorStop(1,color+'00')
    rect(g,x-size,y-size,size*2,size*2)
  }
  function noise(n) {
    const table=Array.from({length:256},()=>r()-.5)
    return x=>{
      const a=x/n,k=floor(a),t=a-k
      return table[k&255]*(1-t)+table[k+1&255]*t
    }
  }
  const haze=blend(fire,amber,.56)
  layer(0)
  rect(gradient(-50,water+60,zenith,blend(zenith,fire,.55),fire,amber,light),left,-90,right+pad,H+180)
  glare(cx,sy,H*.57,amber)
  for(let i=0;i<190;i++)ellipse(light+'a0',rand(left,right),water*pow(r(),2)*.55,rand(.3,1.35))
  const halo=pick([0,1,2,5,12]), tilt=rand(-1,1)
  for(let i=0;i<halo;i++)ellipse(light+'72',cx,sy,radius*(1.17+i*.17),radius*(1.17+i*.17),0,i ? .8 : 2)
  for(let i=0;i<(halo<4 ? 2 : 0);i++)ellipse(light+'83',cx,sy,H*(1.47+i*.045),radius*1.52,tilt,.9)
  ellipse(light,cx,sy,radius)
  if(r()<.6)ellipse(light,cx-side*radius*1.8,sy-radius*1.46,radius*.14)
  // Torn strips of pigment. The feathered edge and the keyline are offset.
  const weather=12+floor(lens()*58)
  for(let i=0;i<weather;i++) {
    const x=rand(left-270,right),y=rand(-20,water*.95),w=rand(65,740),h=rand(4,46)*(1-y/water)
    const a=[],b=[]
    let t=0
    for(let j=0;j<=32;j++) {
      t=t*.72+rand(-.4,.4)
      const d=sin(j*PI/32)*h, u=x+w*j/32
      a.push([u,y-(1+t)*d]);b.push([u,y+d*r()*.2])
    }
    path([...a,...b.reverse()],(i%4 ? amber : mist)+pick(['31','55','78']))
    line(light+'8a',rand(.45,1.6),...b)
    for(let j=0;j<6;j++)rect(light+'70',x+r()*w,y+rand(-4,8),w*r()*.32,.75)
  }
  // Distinct erosion laws: flooded tablelands, broken teeth, dunes,
  // glacial ravines, and limestone karst.
  function ridge(y,amp,base,facet,period,rough=terrain) {
    const a=noise(period),b=noise(period*.32),d=noise(24),e=noise(7)
    const phase=r()*7
    function profile(x) {
      const t=x/period+phase,f=a(x)+b(x)*.32
      const g=rough===0 ? floor(f*4)*.26 : rough===1 ? f*1.5 :
        rough===2 ? .38*sin(t*3)+.19*cos(t*5) : rough===3 ? f-.37*abs(sin(t*4)) :
        f*.54-pow(abs(sin(t*2.7)),6)*(.58+b(x))
      const falloff=min(1,abs(x-cx)/(W*.47))
      return y+amp*((g-.35)*(.23+.77*falloff)+(d(x)*.14+e(x)*.07)*(rough===2 ? .16 : 1))
    }
    const rim=[]
    for(let x=left;x<right+5;x+=3)rim.push([x,profile(x)])
    path([...rim,[right+5,H+90],[left,H+90]],base)
    c.save();c.clip()
    for(let i=1;i<rim.length;i+=3) {
      const [x,v]=rim[i],drop=amp*rand(.23,1.22),dx=(x-cx)*drop/W*.44
      if((v-rim[i-1][1])*(x-cx)>0)continue
      path([[x-12,v-2],[x+rand(2,32),v],[x+dx+rand(5,44),v+drop],[x+dx*.5,v+drop*.54]],facet+'66')
      for(let j=0;j<4;j++)line(facet+'92',.9,[x+j*2,v],[x+dx+j*2,v+drop*r()])
    }
    c.restore();line(facet,1.7,...rim)
    return profile
  }
  for(let i=0;i<3;i++)ridge(water-H*(.18-.045*i),H*(harbor ? rand(.08,.14) : rand(.12,.37)),blend(haze,mist,.13+i*.22),haze,rand(160,450))
  layer(.13)
  const far=blend(mist,fire,.28)
  ridge(water-H*.04,H*(harbor ? .12 : .26),far,haze,rand(130,320))
  // Light picked out of a second block. Some windows register on a moving plate.
  function lamps(x,y,w,h,scale,color,lit) {
    for(let v=y+scale*2;v<y+h-2;v+=scale*4.4) {
      if(r()<.17)continue
      rect(color,x,v,w,scale*.65)
      for(let u=x+r()*3;u<x+w-scale;u+=scale*rand(2,5)) {
        if(r()<.51)continue
        rect(r()<.28 ? light : lit,u,v,scale*rand(.6,2.4),scale*rand(.64,1.5))
        if(r()<.035)glints.push([u,v,plates.at(-1).depth])
      }
    }
  }
  function village(x,y,span,h,base,sun,scale) {
    for(let u=-span/2;u<span/2;) {
      const breadth=rand(3,14)*scale, rise=h*(.12+cos(u/span*PI)*rand(.32,1))
      const v=y-rise, p=x+u
      rect(base,p,v,breadth+.6,rise+4)
      rect(sun,p+(cx<p ? 0 : breadth*.73),v,breadth*.27,rise*.85)
      if(r()<.39)rect(base,p+2,v-rand(2,12)*scale,scale,16*scale)
      if(r()<.67)lamps(p,v,breadth,rise,scale*.85,base,amber)
      u+=breadth
    }
  }
  for(let i=0;i<14;i++)village(rand(left,right),water,rand(60,310),rand(12,75),far,haze,.79)
  rect(gradient(water,H-water,amber,blend(mist,fire,.64),shade),left,water,right+pad,H-water+85)
  for(let i=0;i<1650;i++) {
    const t=r(),x=rand(left,right),v=water+t*(H-water)
    const face=abs(x-cx)<radius*(.31+t*1.7)*r()
    rect(face ? light : pick([light,fire,shade])+'64',x,v,rand(2,17+t*120),rand(.4,1.5+t*2))
  }
  if(land)ridge(water+H*.11,H*.155,blend(mist,fire,.36),amber,380,2)

  function cable(x,y,u,v,sag,color,thickness,drops) {
    const p=[]
    for(let i=0;i<=48;i++) {
      const t=i/48,px=x+(u-x)*t,py=y+(v-y)*t+4*sag*t*(1-t)
      p.push([px,py])
      if(drops && i%3===1) {
        const l=rand(5,32)
        line(color,1,[px,py],[px,py+l]);rect(amber,px-1,py+l,2,3)
      }
    }
    line(color,thickness,...p)
  }
  // Architecture is grown on load-bearing curves. A district can close
  // around a void, oversail a precipice or hang beneath a shared canopy.
  function district(x,y,w,h,dark,face,kind) {
    const dir=x<cx ? 1 : -1, brace=blend(dark,face,.38), strip=blend(face,amber,.56)
    const lean=rand(-.43,.43)
    function deck(px,v,length,d) {
      const a=px-length/2,b=a+length
      path([[a,v],[b,v],[b-d*.86,v+d],[a+d*.4,v+d*.73]],dark)
      rect(face,a,v,length,d*.17);rect(strip,a,v,length,.95)
      lamps(a+d*.42,v+d*.22,length-d*1.4,d*.6,max(.85,d*.058),brace,amber)
      for(let k=0;k<length/6;k++) {
        const u=rand(a,b)
        rect(r()<.18 ? face : dark,u,v-rand(1,6),rand(.8,2),rand(4,13))
      }
    }
    if(kind===0 || kind===1) {
      // Habitable break in the ring, or an arcade following a fault.
      const n=kind===0 ? 1 : 2+floor(r()*5)
      for(let i=0;i<n;i++) {
        const X=x+w*((i+.5)/n-.5),rx=w/n*rand(.43,.64),ry=h*(n===1 ? .57 : rand(.45,1))
        const Y=y-(n===1 ? ry*.8 : 0),start=kind===0 ? rand(-.36,1.8) : PI
        const stop=kind===0 ? start+rand(4.44,6.12) : tau
        const folds=2+floor(5*lens()),corrugation=n===1 ? lens()**2*.34 : .025
        const arc=(t,s)=>{
          const q=s*(1+corrugation*sin(t*folds))
          return [X+rx*q*cos(t)+lean*ry*q*sin(t),Y+ry*q*sin(t)]
        }
        const reach=rand(.47,.85)
        for(let j=0;j<84;j++) {
          const t=start+(stop-start)*j/84,t2=t+(stop-start)*1.03/84
          const R=1+(j%8===0 ? .08 : r()*.04),a=arc(t,R),b=arc(t2,R)
          path([a,b,arc(t2,reach),arc(t,reach)],j%7 ? dark : brace,dark,.8)
          line(face,1.25,arc(t,reach),arc(t2,reach));line(strip,1.3,a,b)
          if(j%4===0)line(face,1,a,arc(t,reach))
          for(let k=reach+.045;k<.99;k+=.052)line(r()<.38 ? amber : brace,1.6,arc(t,k),arc(t2,k))
          if(sin(t)<-.5 && r()<.46)rect(dark,a[0],a[1]-r()*26,2,27)
        }
        if(n===1) {
          // Terraced interiors hang off the leeward side of the shell.
          const knots=2+floor(r()*8)
          for(let k=0;k<knots;k++) {
            const t=start+(.04+.88*r())*(stop-start)
            const [u,v]=arc(t,rand(.71,1)), length=rx*rand(.11,.61)
            village(u,v,length*.76,ry*rand(.024,.135),dark,face,.86)
            deck(u,v,length,ry*.048)
            if(k%2)cable(u,v,X+rx*.15,y,24,brace,.87,true)
          }
          village(X,Y+ry*.83,w*.96,h*.24,dark,face,1.3)
          for(let j=0;j<4;j++)deck(X+lean*j*18,Y+ry*(.68+j*.116),w*rand(.64,1.29),ry*.12)
          for(let j=0;j<13;j++) {
            const [u,v]=arc(start+(stop-start)*j/13,reach);cable(u,v,X+rx*.2,y,ry*.12,brace,.8,false)
          }
        } else deck(X,Y-ry*.37,w/n*1.24,ry*.16)
      }
    } else if(kind===2) {
      // A single terraced ravine. Stagger the seam between opposing banks;
      // cantilevers occasionally span the cleft instead of building upwards.
      const n=9+floor(r()*9),step=h*.78/n, shift=rand(-.4,.4)
      for(let j=0;j<n;j++) {
        const t=j/n,v=y-h*.78+t*h*.78
        const u=x+w*(shift*t+dir*(.36-t*.73)+.14*sin(8*t))
        const length=w*rand(.32,.68)*(1+t*.54)
        village(u,v,length*.86,step*rand(.7,1.71),dark,face,1.21)
        deck(u,v,length,step*1.07)
        if(j%3===0) {
          const other=u-dir*w*.69
          cable(u,v,other,v+step*3,step*2,dark,1.8,true)
          cable(u,v,other,v+step*3,step*1.64,dark,1,false)
          village(other,v+step*3,length*.37,step*1.5,dark,face,1)
          deck(other,v+step*3,length*.47,step)
        }
      }
    } else if(kind===3) {
      const n=3+floor(6*r())
      for(let j=0;j<n;j++) {
        const X=x+w*((j+.5)/n-.5),Y=y-rand(.25,.97)*h
        const span=w/n*rand(.75,1.68),height=h*rand(.13,.29)
        const levels=4+floor(10*r()),unit=height/levels
        for(let k=-1;k<=1;k++)cable(X+k*span*.23,Y,X+span*lean,y,32,dark,1,k===0)
        village(X,Y,span*.86,height*.55,dark,face,1.1)
        for(let i=0;i<levels;i++) {
          const t=i/levels,v=Y+t*height,u=X+lean*height*t
          const width=span*(1-t*.88)*rand(.74,1.32)
          deck(u,v,width,unit*1.08)
          if(i%3===0)cable(u-width*.47,v,u+width*.47,v,unit*rand(1,3),dark,1.6,true)
        }
      }
    } else if(kind===5) {
      // Tension-built neighbourhoods hang between two uneven shoulders.
      const n=2+floor(r()*4)
      for(let j=0;j<n;j++) {
        const a=x-dir*w*rand(.25,.77),b=x+dir*w*rand(.15,.58)
        const U=y-h*rand(.26,1),V=y-h*rand(.16,.71),bend=rand(.24,.57)*h
        for(let k=0;k<8;k++)cable(a,U,b,V,bend+k*3,brace,1.7,k===0)
        for(let k=0;k<36;k++) {
          const t=k/36,u=a+t*(b-a),v=U+(V-U)*t+bend*4*t*(1-t)
          const drop=min(y-v+2,h*(.05+.31*pow(abs(t-.46)*2,2))*rand(.42,1))
          if(drop<=0)continue
          rect(dark,u,v,abs(b-a)/36+1,drop)
          lamps(u,v,abs(b-a)/36,drop,1,brace,amber)
          line(face,1,[u,v],[u,v+drop]);if(k%4===0)line(dark,1.5,[u,v+drop],[x,y])
        }
      }
    } else {
      // All of the ribs spring from a shared foot.
      const n=5+floor(9*r())
      for(let j=0;j<n;j++) {
        const t=j/n,u=x+w*(t-.5), v=y-h*(.23+sin(t*PI)*rand(.5,.91))
        const foot=x+(u-x)*.24
        const l=u+dir*w*rand(.036,.16),end=v+rand(.1,.55)*(y-v)
        const p=[[foot,y],[u,v],[l,end],[foot+w*.12,y]]
        path(p,dark,face,1.7)
        c.save();c.clip()
        for(let k=0;k<13;k++)line(k%3 ? brace : face,1.5,[foot+k*w*.009,y],[u+(l-u)*k/12,v+(end-v)*k/12])
        for(let k=v;k<y;k+=8)rect(brace,min(u,foot),k,w,1)
        c.restore();line(strip,1.2,[u,v],[l,end])
        if(j%2)deck(foot+(u-foot)*.35,y-h*.23,w*.32,h*.061)
      }
    }
    village(x,y,w*1.24,h*.19,dark,face,1.38)
    for(let i=0;i<5;i++)deck(x+rand(-w*.26,w*.26),y-i*4,w*rand(.43,.98),rand(6,17))
  }
  layer(.36)
  r=stream(seed^0x749)
  const farX=W*(.5+side*rand(.08,.47)), mid=blend(shade,mist,.54)
  const farY=water+H*.015
  district(farX,farY,min(W*rand(.3,.72),730),H*rand(.13,.34),mid,fire,(scene+1+floor(5*r()))%6)
  for(let i=0;i<4;i++) {
    const x=rand(left,right),y=water+H*rand(.022,.082)
    village(x,y,rand(130,490),rand(26,86),mid,fire,1.1)
    rect(mid,x-160,y,320,4)
  }
  if(harbor) {
    // Reflections are cut from the printed skyline, not an unrelated set
    // of waves. Only broken horizontal slivers pick up the mirrored city.
    const source=plates.at(-1).canvas, s=height/H
    c.save();c.globalAlpha=.54
    for(let d=9;d<H*.4;d+=rand(2,6)) {
      const dy=rand(.7,3.8)
      c.drawImage(source,0,(farY+80-d)*s,source.width,dy*s,left+rand(-14,14),farY+d,source.width/s,dy)
    }
    c.restore()
  }
  layer(.65)
  r=stream(seed^0x1df)
  const base=water+H*(harbor ? .16 : .085), tower=H*(gorge ? .64 : high ? .59 : .32+reach*.31)
  const span=min(W*(.41+reach*.56),H*(.51+reach*.87))
  const ground=side>0 ? left : right
  const spur=bank+side*span*.6
  path([[ground,base-tower*.33],[bank,base-22],[spur,base+12],[bank,base+34],[ground,H+78]],shade)
  for(let i=0;i<58;i++) {
    const x=ground+r()*(bank-ground), y=base-(bank-x)/(bank-ground)*tower*.31
    const w=rand(2,40)
    path([[x,y],[x+w,y-4],[x+w*.5,y+rand(10,92)]],blend(shade,mid,r()*.58))
  }
  for(let i=0;i<4;i++)cable(ground,base-rand(.26,.65)*tower,bank,base-tower*.25,tower*rand(.14,.37),shade,rand(1,3),i===0)
  district(bank,base,span,tower,shade,blend(mist,fire,.28),scene)
  if(harbor || high) {
    const opposite=side>0 ? right : left
    const deck=base+H*rand(.025,.076)
    cable(spur,base,opposite,deck,-H*.061,shade,2,false)
    for(let i=0;i<22;i++) {
      const x=spur+(opposite-spur)*i/22,y=base+(deck-base)*i/22
      rect(shade,x,y,3,H*.16);rect(amber,x,y,3,2)
      line(shade,4,[x,y],[x+(opposite-spur)/22,y+(deck-base)/22])
    }
  }
  for(let i=0;i<45;i++) {
    const x=rand(-30,W+30),v=rand(base,base+30)
    rect(abs(x-bank)<span*.65 ? shade : amber,x,v,r()*82,rand(.6,2.3))
  }
  // The key plate: a near bank with wind-bent seeds and fronds.
  layer(1)
  r=stream(seed^0x411)
  if(gorge) {
    // A view from under the inhabited rim. Leave a large negative aperture.
    const edge=side>0 ? right : left, lip=edge-side*(W*.19+pad)
    path([[W-edge,-90],[edge,-90],[edge,H*.47],[lip,H*.13],[cx,H*.036],[W-edge,H*.22]],ink)
    for(let i=0;i<35;i++) {
      const x=rand(left,right), y=H*(.035+.13*abs(x-cx)/W)+rand(-8,24)
      rect(ink,x,-80,rand(6,54),80+y)
      if(i%3) {
        const l=rand(6,159);rect(ink,x,y,1.65,l);ellipse(ink,x,y+l,5,12);rect(amber,x-2,y+l,4,5)
      }
    }
    for(let i=0;i<5;i++)cable(edge,rand(0,H*.3),W-edge,-30,H*rand(.06,.32),ink,rand(1,4),i===0)
  }
  const near=ridge(H*(harbor ? 1.08 : 1),H*rand(.13,.34),ink,shade,260,book.terrain===0 ? 0 : 1)
  const plant=pick([0,1,2]),wind=rand(-.5,.5)
  for(let i=0;i<(high ? 132 : 64);i++) {
    const x=rand(left,right),y=near(x)+7
    const h=rand(15,high ? 126 : 66)*(1+pow(min(1.05,abs(x/W-.5)*2),4)*2.8),d=wind+rand(-.42,.42)
    const at=t=>[x+t*t*h*d,y-t*h]
    path([[x-3,y],at(.4),at(.77),at(1),[x+h*d*.6+1,y-h*.77],[x+h*d*.16+2,y-h*.4],[x+4,y]],ink,ink,1)
    if(plant===0)ellipse(ink,...at(1),h*.026,h*.086,d)
    for(let j=0;j<(plant===1 ? 20 : 6);j++) {
      const t=.14+j*(plant===1 ? .041 : .11),[u,v]=at(t),l=h*rand(.09,.32)*(1-t*.8),f=j%2 ? 1 : -1
      path([[u,v],[u+l*f*.51,v-l*.49],[u+l*f,v-l*(plant===2 ? 1.8 : .42)],[u+l*f*.42,v-l*.17]],ink)
    }
  }
  const grain=document.createElement('canvas');grain.width=grain.height=240
  const g=grain.getContext('2d'),noiseInk=g.createImageData(240,240)
  for(let j=0;j<noiseInk.data.length;j+=4) {
    noiseInk.data.fill(r()<.5 ? 2 : 255,j,j+3);noiseInk.data[j+3]=r()*30
  }
  g.putImageData(noiseInk,0,0)
  const lights=glints.slice(-130)
  return (ctx,time,pan,tilt,focus)=>{
    const scale=height/H
    c=ctx
    for(const {canvas,depth} of plates) {
      ctx.save();ctx.scale(scale,scale)
      const zoom=1+(.09+depth*.46)*focus
      ctx.translate(W*.5+pan*depth*126+focus*depth*(W*.5-cx)*.26,H*.5+depth*(tilt*54+focus*38))
      ctx.scale(zoom,zoom);ctx.translate(-W*.5,-H*.5)
      ctx.drawImage(canvas,-pad,-pad/2,canvas.width/scale,canvas.height/scale)
      if(depth===.13 && focus>.01) {
        ctx.globalAlpha=focus*.36;glare(cx,sy,H*.57,light);ctx.globalAlpha=1
      }
      for(const [x,y,d] of lights)if(d===depth) {
        const shine=.5+.5*sin(time*1.8+x)
        ctx.globalAlpha=shine*(depth<.5 ? .68+.32*focus : 1-focus*.77);glare(x,y,4+shine*7,amber);rect(light,x-2,y-1,4,2)
      }
      ctx.restore()
    }
    ctx.fillStyle=ctx.createPattern(grain,'repeat');ctx.fillRect(0,0,width,height)
  }
}

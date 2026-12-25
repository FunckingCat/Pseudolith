import {stream} from './score.js'

const {sin,cos,PI}=Math, tau=2*PI
const mix=(a,b,t)=>a+(b-a)*t

// A company shares its gait, scenery and stage machinery. Each performance
// gets its own blocking; the playbill uses the actual cast of its destination.
export function theatre(book,type) {
  const {paper,ink,dye,foil,dark,light}=book
  const r=stream(book.pages[0].seed^0xab34)
  const set=Math.floor(r()*8), dance=Math.floor(r()*6), rate=1.5+r()*2
  const step=r(), swell=r(), trim=r(), gloves=r(), echo=r(), direction=book.rtl?-1:1
  const costume=Math.floor(r()*5), colors=[dye,foil,ink]
  function stage(id) {
    const page=book.pages[id], local=stream(page.seed^0x7d34)
    const letters=book.vocabulary[id], count=letters.length
    const company=letters.map((letter,i)=>{
      const rand=stream(book.pages[0].seed+letter*331)
      return {letter,style:Math.floor(6*rand()),eyes:rand(),mane:rand(),limbs:rand(),
        feet:rand(),voice:rand(),tilt:rand()-.5,color:colors[(i+id)%3]}
    })
    const offset=local(), swing=local(), axis=local(), phase=local()*tau
    const entrance=(dance+Math.floor(offset*3))%6
    let c
    function oval(color,x,y,w,h=w,angle=0) {
      c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,angle,0,tau);c.fill()
    }
    function poly(color,...p) {
      c.fillStyle=color;c.beginPath();c.moveTo(p[0],p[1])
      for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
      c.closePath();c.fill()
    }
    function line(color,width,...p) {
      c.lineCap=c.lineJoin='round';c.lineWidth=width;c.strokeStyle=color
      c.beginPath();c.moveTo(p[0],p[1]);c.quadraticCurveTo(...p.slice(2));c.stroke()
    }
    function arch(color,width,x,y,radius,start,end) {
      c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.arc(x,y,radius,start,end);c.stroke()
    }
    function backdrop(w,h,t,scroll) {
      c.fillStyle=paper;c.fillRect(0,0,w,h)
      const u=Math.max(w,h),beat=sin(t*.42+phase)*.04+scroll*.14
      c.save();c.translate(w*.5,h*.5);c.scale(direction,1)
      const shade=id%2 ? dye : foil, alt=id%2 ? foil : dye
      switch(set) {
        case 0:
          c.rotate(-.16+beat)
          for(let j=0;j<3;j++) {
            c.fillStyle=[shade,ink,alt][j];c.fillRect(-u,h*(.05+j*.18),2*u,h*(j===1?.025:.16))
          }
          break
        case 1:
          c.translate(w*(axis-.5),h*(.27+beat));c.rotate(.15*beat)
          for(let j=0;j<16;j++) {
            poly(j%4===0 ? alt : shade,0,0,2*u,0,2*u,u*(j%2?.19:.42));c.rotate(PI/8)
          }
          break
        case 2:
          oval(shade,(beat-.19)*w,-h*.34,w*.65,h*.73,beat-.24)
          oval(alt,w*.41,h*.31,w*.44,h*.26,.48)
          break
        case 3:
          c.rotate(.28+beat)
          for(let i=-6;i<=6;i++) {
            c.fillStyle=shade;c.fillRect(u*i/6,-u,u*(.055+.028*sin(i+t*.42)),2*u)
          }
          break
        case 4:
          for(let i=0;i<5;i++) arch(i===3 ? alt:shade,u*(i===0?.19:.036),w*.26,h*(.35+beat),u*(.21+i*.113),0,tau)
          break
        case 5:
          c.translate(-w*.1,h*beat);c.rotate(-.34)
          for(let i=-3;i<=3;i++) poly(i%2 ? alt : shade,u*i/4,-u,u*(i+.49)/4,-u,u*(i+1)/4,u*.19)
          break
        case 6:
          c.rotate(.15+beat)
          for(let i=-3;i<=3;i++) {
            c.save();c.translate(u*i/4,-h*.31);c.scale(u*.004,h*.008)
            type.sign(c,letters[(i+3)%count],shade);c.restore()
          }
          break
        case 7:
          poly(shade,-w,-h,w*(beat+.12),-h,-w*.22,h,-w,h)
          poly(alt,-w*.36,h,w,-h*(beat+.35),w,h)
      }
      c.restore()
    }
    function hand(x,y,angle,color,wave,mime) {
      c.save();c.translate(x,y);c.rotate(angle)
      const fingers=gloves>.72 ? 5 : 3
      for(let f=0;f<fingers;f++) {
        const a=(f/(fingers-1)-.5)*(1.42+wave*.63)+.25*mime
        const len=(f===1 ? 34 : 24)+4*wave
        if(gloves<.32) poly(color,-6,4,len*cos(a),len*sin(a),1,-7)
        else line(color,7,0,0,14*cos(a),11*sin(a),len*cos(a),len*sin(a))
      }
      oval(color,0,0,12,10);oval(dark,-10,0,4,12);c.restore()
    }
    function mask(actor,mime,beat,look,blink,accent) {
      const {x,y}=type.sorts[actor.letter]
      if(costume===1 || costume===4) {
        c.save();c.translate(x,y);c.rotate(actor.tilt*.5+beat*.1)
        if(costume===1) {
          const jaw=13+beat*8+mime*12, snout=28+actor.voice*42
          poly(dark,-21,-8,17,-8,snout,-17,13,9,-18,8)
          poly(dark,-21,5,snout-5,jaw,2,jaw+5)
          for(let j=0;j<5;j++) oval(light,j*5,10+jaw*j*.12,1.4)
          c.translate(-3,-8);c.scale(1,blink)
          poly(dark,-30,3,-8,-24,24,-15,28,-1,0,9)
          poly(light,-24,0,-8,-16,23,-12,6,1)
          oval(dark,look[0]*12,-7+look[1]*6,4,8)
        } else {
          c.fillStyle=dark;c.fillRect(-28,-20,56,22)
          for(const j of [-1,1]) {
            c.fillStyle=light;c.fillRect(13*j-8,-10-6*blink,16,12*blink)
            c.fillStyle=dark;c.fillRect(13*j+look[0]*13-3,-15,6,11)
          }
          const jaw=10+beat*5+mime*8
          c.fillStyle=dark;c.fillRect(-23,6,46,jaw)
          c.fillStyle=light
          for(let j=-2;j<3;j++)c.fillRect(j*8-3,8,6,jaw-4)
        }
        c.restore();return
      }
      const many=actor.eyes<.27 ? 1 : actor.eyes>.86 ? 3 : 2
      const size=many===1 ? 21 : many===3 ? 10 : 14
      c.save();c.translate(x,y);c.rotate(actor.tilt*.46+beat*.1)
      for(let i=0;i<many;i++) {
        const u=(i-(many-1)/2)*size*1.65,v=-size*(i%2?.62:.28)-mime*7
        c.save();c.translate(u,v);c.rotate((i-.5)*.24)
        c.scale(1,blink)
        oval(dark,0,0,size*1.1,size*1.32);oval(light,0,0,size*.91,size*1.13)
        oval(dark,size*look[0],size*look[1],size*(actor.style%2?.32:.56),size*.69)
        if(actor.voice>.64) oval(light,size*look[0]-2,size*look[1]-3,2.1)
        c.restore()
        if(actor.mane>.58) line(dark,4,u-size,v-size-6,u,v-size*1.74,u+size,v-size+beat*6)
      }
      const open=5+mime*11+(beat+1)*6, length=17+actor.voice*17
      c.translate(5,16);c.rotate(-.25+mime*.38)
      if(actor.style===2) {
        poly(dark,-14,-8,51,-3,-12,6);poly(dark,-14,0,45,open,-13,15)
      } else if(actor.style===3) {
        oval(dark,0,6,16,open+7);oval(accent,0,6,8,open*.75)
      } else {
        c.beginPath();c.moveTo(-length,-5);c.quadraticCurveTo(0,0,length,-8)
        c.bezierCurveTo(length+3,open*1.55,-length+7,open*1.6,-length,-5)
        c.fillStyle=dark;c.fill()
        const teeth=3+Math.floor(actor.voice*6)
        for(let i=0;i<teeth;i++) {
          const u=length*((2*i+1)/teeth-1)
          poly(light,u-length/teeth+1,-4,u+length/teeth,-4,u,2+(i%2)*4)
        }
        if(actor.voice>.42 || mime>.15) line(accent,9,0,open*.84,12,open+10+15*mime,26+beat*9,open*.62+20*mime)
      }
      c.restore()
    }
    function perform(actor,t,mime,look,pulse) {
      const {letter,style,mane,color,limbs,feet,tilt}=actor
      const beat=sin(t),up=cos(t), accent=color===dye ? foil : dye
      const edge=color===dark ? light : dark
      const {x,y}=type.sorts[letter]
      c.translate(-50,-50)
      const legs=costume===0 ? 0 : costume===4 ? 2 : feet<.15 ? 1 : feet>.78 ? 4 : 2
      for(let j=0;j<legs;j++) {
        const q=(j+.5)/legs, walk=sin(t+PI*j), v=73+(1-step)*45
        const u=50+(q-.5)*97+walk*(9+25*mime), toe=v+26+Math.min(0,walk)*16
        if(costume===4) {
          c.save();c.translate(16+q*68,69);c.rotate(walk*.24+(q-.5)*.51)
          c.fillStyle=dark;c.fillRect(-8,0,16,96)
          for(let k=0;k<8;k++) {
            c.fillStyle=k%2 ? light : accent;c.fillRect(-8,10*k,16,6)
          }
          poly(dark,-8,91,9,83,34,98,-8,98);c.restore();continue
        }
        line(dark,6+feet*6,16+q*68,67,u-31*walk,100,u,toe)
        if(style%2) line(accent,3,16+q*68,67,u-31*walk,100,u,toe)
        c.save();c.translate(u,toe);c.rotate(.3*walk);oval(dark,6,0,18,6);c.restore()
      }
      for(const side of [-1,1]) {
        const u=50+side*35, v=48+tilt*24, px=u+side*(31+up*11)
        const py=v+side*(16+beat*24)-mime*(28+20*limbs)
        if(costume===0) {
          c.save();c.translate(u,v);c.scale(side,1);c.rotate(up*.38-mime*.55)
          for(let j=0;j<4;j++) {
            c.rotate(.33+limbs*.08)
            oval(j%2 ? dark : accent,21,-24,13,37,-2.49)
            oval(light,31,-38,4,8,-2.49)
          }
          c.restore()
          line(dark,4,u,v,u+side*38,140,38+side*30+up*30,132+beat*15)
          continue
        }
        if(costume===1) {
          const joint=px+side*12,knee=py+side*35
          poly(dark,u,v-9,joint,knee,u,v+10);poly(dark,joint-6,knee,joint+7,knee,px,py-10)
          oval(dark,joint,knee,9);oval(light,joint,knee,5);oval(dark,joint,knee,2)
          hand(px,py,side*up+mime,dark,beat,mime);continue
        }
        line(dark,6+limbs*6,u,v,px+side*19,py+side*32,px,py)
        if(gloves>.4) line(accent,3,u,v,px+side*19,py+side*32,px,py)
        hand(px,py,side===1 ? beat-.4-mime : PI+beat+mime,trim<.5 ? dark : accent,up,mime)
      }
      c.translate(x,y);c.rotate(tilt*.23+beat*.09);c.scale(1-up*.042,1+up*.06+mime*.11);c.translate(-x,-y)
      c.save();c.translate(x,y-8)
      const fringe=costume===4 ? 0 : style===0 ? 2 : 3+Math.floor(mane*10)
      for(let j=0;j<fringe;j++) {
        c.save();c.rotate((j/(fringe-1)-.5)*(1.26+limbs*2.7)+sin(t+j*.6)*.14)
        const v=-(36+25*mane+9*sin(j*3.1+t)), col=j%2 ? dark : accent
        if(style===0 || style===4) {
          line(col,5,0,0,18,v*.8,4,v);oval(col,4,v,7,10)
        } else if(style===1) oval(col,0,v*.59,8,-v*.57)
        else poly(col,-14,0,5,v,13,-4)
        c.restore()
      }
      c.restore()
      if(echo>.52) for(let j=3;j>0;j--) {
        c.save();c.translate(-j*4,j*4);type.sign(c,letter,j===2 ? light : edge,2);c.restore()
      }
      if(costume===1) {
        type.sign(c,letter,dark,6);type.sign(c,letter,light,2);type.sign(c,letter,dark)
        for(let i=0;i<6;i++)oval(accent,x-19+i*7,y+6,2.4)
      } else {
        type.sign(c,letter,edge,2+trim*4);type.sign(c,letter,color)
      }
      const blink=Math.max(.08,Math.min(1,(1+cos(t*.63+letter))*24))
      mask(actor,mime,beat,look,blink,accent)
      if(pulse>.1) for(let j=-1;j<2;j++) {
        c.save();c.translate(x,y-16);c.rotate(j*.45);poly(light,-3,-55,0,-55-pulse*32,4,-56);c.restore()
      }
    }
    // Positions are measured relative to the free part of the stage, not
    // the browser. A narrow venue moves the procession onto a vertical axis.
    function pose(kind,i,w,h,t,clock) {
      const tall=h>w*1.16, a=tall?h:w, b=tall?w:h, q=(i+.5)/count
      const beat=sin(t),s=a/count
      let x,y,size,angle
      switch(kind) {
        case 0: // continuous high kick
          x=q*a;y=b*(.44+(.11+.06*swell)*beat);size=Math.min(s*.84,b*.67);angle=beat*.23
          break
        case 1: // solo, others echo from the wings
          x=a*(i ? i%2?.15:.85 : .49);y=b*(i ? i<3?.25:.74 : .48)
          size=Math.min(a*.47,b*.74)*(i ? .4 : 1);angle=i ? (i%2?.5:-.5) : -.15
          break
        case 2: { // a turning wheel
          const arc=tau*i/count+clock*.18
          x=a*(.5+.32*cos(arc));y=b*(.48+.31*sin(arc));size=Math.min(a*.31,b*.46);angle=(arc+PI/2)%tau
          break
        }
        case 3: // letters tumble down the diagonal
          x=a*(.16+.68*i/(count-1));y=b*(.2+.49*q+.12*beat)
          size=Math.min(s*.9,b*.54)*(.75+.53*q);angle=-.55+.45*beat
          break
        case 4: // two arguing mouths and their crowd
          x=i<2 ? a*(i?.69:.29) : (i-1)*a/(count-1)
          y=b*(i<2?.36:.81);size=Math.min(a*.34,b*.58)*(i<2?1:.42);angle=i<2 ? (i?-.33:.33) : 0
          break
        case 5: // telescoping procession
          x=a*(.06+.69*q*q);y=b*(.53+.21*cos(q*5));size=Math.min(a*.36,b*.73)*(.24+.87*q);angle=.25*beat
      }
      return [tall?y:x,tall?x:y,size,angle]
    }
    return (ctx,w,h,time,mouse,scroll,mime,active,inset)=>{
      c=ctx
      const t=time*rate+phase+scroll*1.7
      backdrop(w,h,t,scroll)
      const [left,top,right,bottom]=inset
      c.save();c.translate(left*w,top*h);w*=1-left-right;h*=1-top-bottom
      if(direction<0){c.translate(w,0);c.scale(-1,1)}
      const actors=company.map((actor,i)=>{
        const rhythm=t+i*(.43+1.85*step)
        const a=pose(entrance,i,w,h,rhythm,t),b=pose((entrance+2+Math.floor(swing*3))%6,count-i-1,w,h,rhythm,t)
        b[3]+=tau*Math.round((a[3]-b[3])/tau)
        const [x,y,size,angle]=a.map((v,j)=>mix(v,b[j],mime))
        const solo=actor.letter===48+page.cast[0]%16 ? 1-mime : actor.letter===48+page.cast[1]%16 ? mime : 0
        return {actor,rhythm,x,y:y+(h*.47-y)*solo*.38,size:size*(.82+.31*solo),angle,solo}
      }).sort((a,b)=>a.solo-b.solo || a.size-b.size)
      for(const {actor,rhythm,x,y,size,angle,solo} of actors) {
        const stride=sin(rhythm),jump=Math.max(0,cos(rhythm))**3
        const force=active ? 1 : .25+.75*solo
        c.save();c.translate(x+mouse[0]*size*.14,y-size*(jump*.18*force+(costume===4?.15:0)))
        c.rotate(angle+stride*.08+mouse[0]*.15)
        const z=size*(1+force*jump*.1)/(costume===4 ? 119 : 100)
        c.scale(z*(.88+.23*swell),z*(1+.1*stride))
        perform(actor,rhythm,mime,[mouse[0]*direction*.75+.21*cos(t),mouse[1]*.73+.16*sin(t)],active ? jump : 0)
        c.restore()
      }
      c.restore()
    }
  }
  return stage
}

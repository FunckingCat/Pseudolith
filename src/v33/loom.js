import {stream} from '../base.js'

const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))
const cloth=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h})

// A plain weave for the unembroidered ground. Vary yarn diameter and shade
// along whole courses, not just individual specks of noise.
export function linen(book) {
  const r=stream(book.pages[0].seed), base=rgb(book.paper)
  const size=384, c=cloth(size,size).getContext('2d'), pixels=c.createImageData(size,size)
  const yarn=Array.from({length:size/2},()=>r()**5*23)
  for(let y=0,k=0;y<size;y++) for(let x=0;x<size;x++,k+=4) {
    const i=x>>2,j=y>>2, over=(i+j)%2
    const v=(over?x:y)%4, t=(over?y:x)%4
    const change=[1,13,3,-15][v]+(t===3?-6:0)+yarn[over?i:j+size/4]+(r()-.5)*24-2
    for(let d=0;d<3;d++) pixels.data[k+d]=base[d]+change
    pixels.data[k+3]=255
  }
  c.putImageData(pixels,0,0)
  return `url(${c.canvas.toDataURL()})`
}

// A draft is a map of which coloured shuttle passes each warp end. Zero
// leaves the warp bare. Bodies, limbs, and cavities share this same grid.
function draft(book,id,w,h) {
  const page=book.pages[id], r=stream(page.seed), family=stream(book.pages[0].seed^0x2633)
  const cells=new Uint8Array(w*h), unit=Math.min(w,h)
  const step=1+Math.floor(family()*3), drift=r()-.5, open=family(), lean=family()-.5
  const ground=family()<.5?1:5, mate=ground===1?5:1
  const bands=2+Math.floor(r()*6), split=family(), bell=family()
  const edges=[]
  for(let n=0;n<bands;n++) {
    const width=.05+r()*.45
    edges.push({x:r(),width,y:r()*.37,bottom:.61+r()*.34,color:[1,2,3,4,5][Math.floor(r()*5)]})
  }
  for(let x=0;x<w;x++) {
    const u=Math.floor(x/step)*step/w, side=Math.abs(u-.5)*2
    let a=.08+drift*(u-.5)*.24,b=.83+lean*(u-.5)*.36
    if(split<.32) a+=side**2*.46
    else if(split<.64) b-=.32*Math.abs(Math.sin(u*bands*2))
    else a+=Math.floor(u*bands)%2*.16
    for(let y=0;y<h;y++) {
      const v=y/h, edge=Math.floor(Math.min(v-a,b-v)*h)
      let col=0
      if(edge>=0 && side<.93 && open<.68) {
        col=ground
        if(edge<unit*.052) col=edge<2?2:edge%4===0?mate:(x+edge)%10<5?3:ground
        if(open>.39 && (Math.floor(u*bands*4)%6===1 || side>.86)) col=0
      }
      for(const band of edges) {
        const dist=Math.abs(u-band.x)/band.width
        if(dist<.46 && v>band.y+dist*.32 && v<band.bottom-dist*.19 && side<.98) {
          col=dist>.42?mate:band.color
        }
      }
      cells[y*w+x]=col
    }
  }
  // The two witnesses have hereditary builds. On a new cloth they can
  // exchange scale, bear smaller witnesses, or be absorbed into the field.
  function witness(actor,cx,cy,sx,sy,flip,depth) {
    const g=stream(book.pages[0].seed^Math.imul(actor+1,3371))
    const breadth=.2+g()*.47, crown=.18+g()*.34, feet=1+Math.floor(g()**2*9)
    const horns=1+Math.floor(g()*4), chin=g(), stare=g(), head=g(), curl=g()
    const pigment=[1,2,5,4,2][Math.floor(g()*5)]
    const contrast=pigment===4?1:4, inset=pigment===2?3:2
    const thick=.026+g()*.055, stagger=g()*2-1
    function oval(x,y,rx,ry,col,power=1) {
      const yy=cy+sy*y,xx=cx+sx*x*flip
      rx*=sx;ry*=sy
      for(let j=Math.max(0,Math.round(yy-ry));j<=Math.min(h-1,yy+ry);j++) {
        const dy=Math.abs(j-yy)/ry
        if(dy>1)continue
        const width=rx*(1-dy**power)**(1/power)
        const left=Math.max(0,Math.round(xx-width)),right=Math.min(w,Math.round(xx+width)+1)
        if(left<right) cells.fill(col,j*w+left,j*w+right)
      }
    }
    function limb(path,size,col) {
      for(let i=2;i<path.length;i+=2) {
        const x=path[i-2],y=path[i-1],dx=path[i]-x,dy=path[i+1]-y
        const n=Math.max(1,Math.ceil(Math.max(Math.abs(sx*dx),Math.abs(sy*dy))))
        for(let j=0;j<=n;j++) oval(x+dx*j/n,y+dy*j/n,size,size*sx/sy,col,8)
      }
    }
    if(depth && lineage<.24) {
      // A bundle is partitioned again at each inheritance. Keep its forks
      // angular: the threads cannot turn between two adjacent warp ends.
      function divide(x,y,span,size,level) {
        const high=y-.22-.13*g(), bend=x+(g()-.5)*span*.5
        const shaft=[x,y,x,(y+high)/2,bend,high]
        limb(shaft,size,pigment)
        if(level>1) limb(shaft,size*.39,inset)
        if(!level) {
          oval(bend,high,.074,.11,contrast,chin<.5?1:4)
          oval(bend,high,.045,.082,g()<.5?3:inset)
          return
        }
        const children=2+Math.floor(g()*1.7)
        for(let i=0;i<children;i++) {
          const to=bend+span*((i+.5)/children-.5)
          limb([bend,high,to,high-.09],size*.54,pigment)
          divide(to,high-.09,span/children,size*.58,level-1)
        }
        oval(bend,high,size*1.6,size*1.4,inset)
      }
      divide(0,.84,1.8,.076+g()*.071,3+page.use%2)
      return
    }
    if(depth && lineage>.81) {
      // The procession walks in profile. A whole litter moves in the
      // negative space under the ribs of its carrier.
      const back=.12-stagger*.21
      for(let i=0;i<feet+2;i++) {
        const x=-.64+i*1.16/(feet+1),toe=x+.2*Math.sin(i+page.use)
        limb([x,back,x,.44,toe,.64,toe-.08,.79,toe+.08,.79],thick*.68,pigment)
      }
      limb([-.6,back,-.86,back-.32,-.86,-.72,-.67,-.51],.054,pigment)
      oval(-.12,back,.69,.19+crown*.44,pigment,chin<.5?2:6)
      for(let i=-4;i<=2;i++) limb([i*.14,back-.11,i*.14+.1,back+.12],.036,i%2?contrast:inset)
      limb([.46,back,.64,-.6,.89,-.64],.126,pigment)
      for(let k=0;k<horns;k++) limb([.58,-.54,.34-k*.12,-.67,.34-k*.12,-.88],.028,inset)
      oval(.7,-.64,.07,.07,contrast,2)
      if(sx>65 && sy>60) witness(actor+5,cx,cy+sy*.58,sx*.22,sy*.28,flip,0)
      return
    }
    const foot=.53+chin*.23, hip=.16+chin*.24
    for(let k=0;k<feet;k++) {
      const x=feet===1?0:breadth*(2*k/(feet-1)-1)*.86
      const reach=x+.16*stagger*(k%2?1:-1), end=.96-g()*.22
      limb([x,hip,reach,foot,reach,end,reach+.14,end],thick,pigment)
      limb([reach-.08,foot,reach+.08,foot],.027,inset)
    }
    for(const dir of [-1,1]) {
      for(let k=0;k<horns;k++) {
        const root=-.4+k*.55/horns,tip=root-.2+stagger*dir*.3
        const end=(.73+.19*g())*dir, bend=.74*end
        const branch=curl<.5?[0,root,bend,root,bend,tip,end,tip,end,tip-.17]:
          [0,root,end,tip,bend,tip-.22,bend-.17*dir,tip-.13]
        limb(branch,thick,pigment)
        if(k===0 || curl>.72) {
          const [x,y]=branch.slice(-2)
          oval(x,y,.115,.095,inset,chin<.4?5:1)
          oval(x,y,.055,.046,contrast)
        }
      }
    }
    const power=bell<.38?1:bell<.65?2:7
    oval(0,.1,breadth+.09,foot,pigment,power)
    oval(0,.1,breadth*.79,foot*.75,contrast,power)
    oval(0,.1,breadth*.66,foot*.66,inset,power)
    const ribs=2+Math.floor(stare*7)
    for(let j=0;j<ribs;j++) {
      const y=.08+(j/ribs-.3)*foot*.95
      const length=breadth*(.2+.22*(j%2))
      limb([-length,y,0,y+stagger*.12,length,y],.023,j%3===0?3:pigment)
    }
    const x=stagger*.25, y=-.45, wide=.25+head*.39
    const face=head<.35?1:head<.63?2:8
    oval(x,y,wide+.055,crown+.04,pigment,face)
    oval(x,y,wide*.87,crown*.83,contrast,face)
    const eyes=1+Math.floor(stare*2.35)
    for(let i=0;i<eyes;i++) {
      const px=x+(i-(eyes-1)/2)*wide*1.25/eyes
      oval(px,y,wide*.58/eyes,crown*.48,pigment,chin<.62?1:2)
      oval(px,y,wide*.19/eyes,crown*.18,3,6)
    }
    if(depth && sx>40 && sy>40 && g()<.56) {
      witness(actor+7,cx,cy+sy*.14,sx*breadth*.96,sy*.39,-flip,0)
    }
  }
  const crowd=family(), n=Math.max(1,Math.round((.77+crowd**2*3.1)*Math.sqrt(w/h)))
  const lineage=family()
  if(lineage>=.58 && lineage<=.81) {
    // Settlement accretes in uneven strata. Later rooms can start only
    // where earlier courses have left a footing.
    function settle(left,right,base,level) {
      const top=Math.max(2,Math.round(base-h*(.06+r()*.19)))
      const brick=[1,2,3,5][(page.cast[level%2]+level+Math.floor(r()*3))%4]
      const stair=1+Math.floor(r()*6)
      for(let x=left;x<right;x++) {
        const rim=Math.min(x-left,right-x-1)
        for(let y=top;y<base;y++) {
          const ledge=y-top,lintel=ledge<stair && rim<stair*2-ledge*2
          if(!lintel) cells[y*w+x]=ledge===stair?4:rim<2?mate:
            (x-left)%9<4 && ledge>stair+2 && y<base-2?ground:brick
        }
      }
      if(level && top>5 && right-left>9) {
        const seam=left+Math.floor((right-left)*(.27+r()*.43))
        settle(left+1,seam,top,level-1)
        if(r()>.22) settle(seam+1,right-1,top,level-1)
      }
    }
    settle(3,w-3,Math.floor(h*.8),3+page.use%4)
  }
  const weight=1+r()*2.9, span=w/(n-1+weight)
  let left=0
  const large=Math.floor(r()*n)
  for(let k=0;k<n;k++) {
    const width=span*(k===large?weight:1), tall=k===large?.43:.19+r()*.22
    const scale=lineage>=.58 && lineage<=.81?.25+.26*r():1
    witness(page.cast[k%2],left+width/2,h*(.45+drift*(k/n-.5)*.3),width*.53*scale,h*tall*scale,k%2?-1:1,1)
    left+=width
  }
  // Rows omitted from a chronicle remain open, with cords crossing the gap.
  const gaps=Math.floor(r()*6)
  for(let i=0;i<gaps;i++) {
    const x=Math.floor(w*r()),y=Math.floor(h*r()*.7),length=h*(.12+r()*.35)
    for(let j=y;j<Math.min(h,y+length);j++) cells.fill(0,j*w+x,j*w+Math.min(w,x+1+i%3))
  }
  return cells
}

export function weave(book,id,width,height,reverse) {
  const page=book.pages[id], r=stream(page.seed^0x438), hand=stream(book.pages[0].seed^0x375)
  const pitch=3.1+hand()*3.4, w=Math.max(42,Math.round(width/pitch)), h=Math.max(40,Math.round(height/pitch*1.32))
  const cells=draft(book,id,w,h), colors=[book.paper,book.ink,book.dye,book.foil,book.light,book.dark]
  const palette=colors.map(rgb), c=cloth(width,height).getContext('2d')
  if(reverse) for(let j=0;j<h;j++) cells.subarray(j*w,(j+1)*w).reverse()
  const dx=width/w, dy=height/h
  const pixels=c.createImageData(width,height), data=pixels.data
  const threads=Array.from({length:w},()=>r()-.5), rows=Array.from({length:h},()=>r()-.5)
  const float=2+Math.floor(hand()*4)
  // Swap warp and weft on the reverse. Simulate a cylindrical yarn lit at
  // a grazing angle and the shadow from the strand crossing above it.
  for(let y=0,k=0;y<height;y++) {
    const j=Math.floor(y/dy), v=(y+.5)/dy-j-.5
    for(let x=0;x<width;x++,k+=4) {
      const i=Math.floor(x/dx),u=(x+.5)/dx-i-.5, at=j*w+i
      let color=cells[at]
      if(!color)continue
      const vertical=((i+j)%float===0)!==reverse
      if(reverse && vertical) color=cells[Math.max(0,at-j%6*w)]||1
      const a=vertical?u:v, b=vertical?v:u, thread=vertical?threads[i]:rows[j]
      const shade=1.09-.97*(a+.17)**2-.31*b*b+thread*.2+(r()-.5)*.2
      const glint=(Math.abs(a+.15)<.13?18:0)+thread*12+(r()-.5)*16
      const yarn=palette[color]
      for(let d=0;d<3;d++) data[k+d]=yarn[d]*shade+glint
      data[k+3]=255
    }
  }
  c.putImageData(pixels,0,0)
  c.scale(dx,dy)
  c.lineCap='round'
  function cord(x,y,u,v,col,size,bow) {
    c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+bow,y+(v-y)*.34,u-bow,v-(v-y)*.3,u,v)
    c.lineWidth=size+.32;c.strokeStyle='#1f09085c';c.stroke()
    c.lineWidth=size;c.strokeStyle=colors[col];c.stroke()
    c.lineWidth=size*.23;c.strokeStyle='#fff4c18c';c.stroke()
  }
  // Tie together discontinuous courses and let the uncut warp hang below.
  for(let x=0;x<w;x++) {
    let last=-1, yarn
    for(let j=0;j<h;j++) {
      const col=cells[j*w+x]
      if(!col)continue
      if(last>=0 && j-last>1 && r()<.67) cord(x+.5,last,x+.5,j+.5,col,.28,.3)
      last=j;yarn=col
    }
    if(last<0)continue
    const drop=Math.min(h-1,last+2+r()**2*h*.27)
    const end=x+.5+(r()-.5)*4
    cord(x+.5,last,end,drop,yarn,.27+r()*.44,r()*1.5)
    if(r()<.32) cord(x+.5,last,end+.38,drop+1,4,.09,-.8)
  }
  for(let j=1;j<h;j+=1+Math.floor(r()*3)) {
    let last=0
    for(let i=0;i<w;i++) {
      const col=cells[j*w+i]
      if(!col || col===last)continue
      if(reverse && last && r()<.55) {
        const len=(r()-.5)*w*.36
        cord(i,j,i+len,j+r()*h*.12,last,.55,r()*8)
        cord(i-1,j+1,i+1,j-1,col,1,-1)
      } else if(r()<.095) cord(i,j,i-r()*9,j+r()*2,col,.3,-1)
      last=col
    }
  }
  return c.canvas
}

import {stream} from '../base.js'

// A casting has two complementary dies. Plates from the same die share
// openings, even when they occur in different assemblies.
function die(book,key) {
  const r=stream(book.pages[0].seed^Math.imul(key+1,99397))
  const bays=[], weight=.05+.28*r(), vault=r(), ratio=.28+1.5*r()
  function split(x,y,w,h,n) {
    if(n && Math.min(w,h)>.105 && (n>=3 || r()<.73 || w===1 && h===1)) {
      const a=.2+r()*.6
      if(w>h*ratio) {
        split(x,y,w*a,h,n-1);split(x+w*a,y,w*(1-a),h,n-1)
      } else {
        split(x,y,w,h*a,n-1);split(x,y+h*a,w,h*(1-a),n-1)
      }
      return
    }
    const m=Math.min(w,h)*weight, vent=r(), count=1+Math.floor(r()**3*5)
    // Clockwise profiles and counterclockwise voids in the die plane.
    const face=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]]
    if(vent<.26)face.splice(1,1,[x+w*(.25+r()*.6),y],[x+w,y+h*.68])
    const contours=[face]
    if(vent>.26 || vent<.1) {
      const u=x+m,v=y+m,W=w-2*m,H=h-2*m
      const cols=w>h ? count : 1, rows=w>h ? 1 : count
      for(let j=0;j<rows;j++)for(let i=0;i<cols;i++) {
        const a=u+W/cols*i,b=v+H/rows*j
        const l=W/cols*(cols>1 ? .75 : 1), d=H/rows*(rows>1 ? .75 : 1)
        const loop=[]
        if(vault<.3 || vent<.1) {
          const R=vent<.1 ? .21 : .5
          for(let k=0;k<32;k++) {
            const angle=-Math.PI*k/16
            loop.push([a+l*(.5+R*Math.cos(angle)),b+d*(.5+R*Math.sin(angle))])
          }
        } else if(vault<.56) {
          loop.push([a,b+d],[a+l,b+d])
          for(let k=0;k<=18;k++)loop.push([a+l*(.5+.5*Math.cos(k*Math.PI/18)),b+d*(.44-.44*Math.sin(k*Math.PI/18))])
        } else if(vault<.72) loop.push([a,b+d],[a+l,b+d],[a,b])
        else loop.push([a,b],[a,b+d],[a+l,b+d],[a+l,b])
        contours.push(loop)
      }
    }
    bays.push({contours,x,y,w,h,depth:r(),mass:r(),ribs:r()})
  }
  split(0,0,1,1,2+Math.floor(r()*4))
  return bays
}

export function assembly(book,subject) {
  const page=book.pages[subject], r=stream(page.seed^0x9871)
  const axis=(Math.floor(book.bend*3)+Number(r()<.22))%3
  const W=2**(book.pen*2+r()-.9), H=2**(book.orbit*2+r()-1.6)
  const D=2**(r()*2+book.spread-1.6), twist=r()-.5
  const dies=page.cast.map(key=>die(book,key))
  const count=3+Math.floor(r()**1.5*9), layers=[]
  const sparse=r(), fan=r(), red=Math.floor(r()*count)
  for(let i=0;i<count;i++) {
    const t=i/(count-1), span=1-Math.abs(t-fan)*r()*.77
    const x=(t-.5)*twist*1.6+(1-span)*r(),y=(1-span)*r()
    const d=D/count, side=i%2, bays=dies[side]
    const cells=bays.filter(cell=>cell.mass>sparse*(.3+.67*r()))
    if(!cells.length)cells.push(bays[0])
    layers.push({cells,x:x*W,y:y*H,w:W*span,h:H*(r()<.4 ? span : 1),z:i*d,d:d*(.14+.83*r()),red:i===red})
  }
  return {layers,W,H,D,axis,tilt:.2+.76*book.tone,angle:.27+.97*book.stock,sign:book.rtl ? -1 : 1}
}

const tau=Math.PI*2
export function draw(c,model,book,split,yaw,pitch,zoom,mark) {
  const {layers,W,H,D,axis,tilt,angle,sign}=model
  // Orthographic camera: all three axes use the same two rows of an
  // orthonormal rotation matrix. The nearest point has maximum u,v,z.
  const a=Math.max(.07,Math.min(1.5,angle+yaw)),b=Math.max(.08,tilt+pitch), sa=Math.sin(a),ca=Math.cos(a),sb=Math.sin(b)
  const axes=[[sign*ca,sa*sb],[-sign*sa,ca*sb],[0,-Math.cos(b)]]
  const [u,v,n]=[axes[axis],axes[(axis+1)%3],axes[(axis+2)%3]]
  const w=c.canvas.width,h=c.canvas.height, ink=book.ink,red=book.dye,paper=book.paper
  const points=[]
  function project(x,y,z) {return [u[0]*x+v[0]*y+n[0]*z,u[1]*x+v[1]*y+n[1]*z]}
  const gap=1+split*(.51+.97*book.bend)
  for(const layer of layers) for(const cell of layer.cells) {
    const {x,y,z,w,h,d}=layer
    for(const a of [cell.x,cell.x+cell.w])for(const b of [cell.y,cell.y+cell.h]) {
      points.push(project(x+a*w,y+b*h,z*gap),project(x+a*w,y+b*h,z*gap+d))
    }
  }
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1])
  const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys)
  const scale=zoom*Math.min(w/(right-left),h/(bottom-top))
  const X=(w-scale*(right+left))/2,Y=(h-scale*(top+bottom))/2
  const unit=Math.max(1.15,Math.min(w,h)/588)
  const map=(x,y,z)=>{const [a,b]=project(x,y,z);return [X+a*scale,Y+b*scale]}
  c.clearRect(0,0,w,h)
  c.lineJoin='round'
  function stroke(A,B,color,width=unit) {
    c.beginPath();c.moveTo(...A);c.lineTo(...B);c.strokeStyle=color;c.lineWidth=width;c.stroke()
  }
  // Print the true profiles at the ends of elongated sheets. The
  // transverse views are cuts through the same bays, not thumbnails.
  const plane=layers.length*(1-(.24+.36*book.spread)*split)
  const width=scale*(right-left),height=scale*(bottom-top)
  const horizontal=w-width>h-height
  const room=horizontal ? (w-width)/2 : (h-height)/2
  const breadth=horizontal ? h : w
  const count=Math.max(1,Math.min(Math.floor(Math.max(w/h,h/w)*.37),Math.floor(layers.length/2)))
  const size=Math.min(breadth*.71,room*.79/count)
  if(room>breadth*.29 && size>46*unit) {
    c.save()
    c.globalAlpha=Math.min(1,(room/breadth-.29)*5)
    for(let i=0;i<2*count;i++) {
      const j=i<count ? i : layers.length-2*count+i-(layers.length%2)
      const layer=layers[j]
      const pos=room*(i%count+.5)/count+(i<count ? 0 : (horizontal ? w : h)-room)
      const X=horizontal ? pos : w/2,Y=horizontal ? h/2 : pos
      const dx=size*Math.sqrt(layer.w/W),dy=size*Math.sqrt(layer.h/H)
      const markX=X-dx/2,markY=Y-dy/2
      for(const cell of layer.cells) {
        c.beginPath()
        for(const loop of cell.contours) {
          for(const [k,[a,b]] of loop.entries()) {
            const x=markX+a*dx,y=markY+b*dy
            if(k===0)c.moveTo(x,y)
            else c.lineTo(x,y)
          }
          c.closePath()
        }
        c.fillStyle=j>=plane ? paper : (layer.red || cell.depth<.32 ? red : ink)
        c.fill('evenodd');c.lineWidth=unit;c.strokeStyle=ink;c.stroke()
      }
      const gap=unit*8
      stroke([markX-gap,markY-gap],[markX+dx+gap,markY-gap],ink+'70')
      stroke([markX-gap,markY-gap*2],[markX-gap,markY+dy+gap],ink+'70')
      mark(c,[markX,markY+dy+gap*1.6],unit)
    }
    c.restore()
  }
  // Projected witness lines stay on the original datum as the dies open.
  c.setLineDash([6*unit,4*unit])
  for(const x of [0,W]) for(const y of [0,H])stroke(map(x,y,-D*.2),map(x,y,D*(gap+.26)),ink+'77')
  c.setLineDash([])
  function measure(A,B) {
    stroke(A,B,ink+'96')
    for(const [x,y] of [A,B])stroke([x-4*unit,y+5*unit],[x+4*unit,y-5*unit],ink,unit*1.5)
  }
  measure(map(-.14*W,0,0),map(-.14*W,H,0))
  measure(map(W,1.08*H,0),map(W,1.08*H,D*gap))
  const dark='#272a2e',mid='#a5adb0',light='#e1e5e6'
  const sides=[dark,mid,light]
  const det=u[0]*v[1]-u[1]*v[0]
  const du=(v[0]*n[1]-v[1]*n[0])/det,dv=(u[1]*n[0]-u[0]*n[1])/det
  for(const [i,layer] of layers.entries()) {
    const {x,y,z,w,h,d,cells}=layer
    const level=z*gap
    const ghost=i>=plane, section=i===Math.floor(plane)
    const hot=section || layer.red && split<.66
    const fill=hot ? red : (axis===1 && i%3===0 ? light : paper)
    for(const cell of cells) {
      const thickness=d*(.37+.63*cell.depth)*(section ? plane-i : 1)
      const far=(a,b)=>map(x+a*w,y+b*h,level)
      const near=(a,b)=>map(x+a*w,y+b*h,level+thickness)
      const front=new Path2D(),back=new Path2D(), edges=[]
      for(const loop of cell.contours) {
        const convex=loop.length>6
        for(const [j,A] of loop.entries()) {
          const B=loop[(j+1)%loop.length]
          const a=far(...A),b=near(...A)
          if(j===0) {front.moveTo(...b);back.moveTo(...a)}
          else {front.lineTo(...b);back.lineTo(...a)}
          const dx=(B[0]-A[0])*w,dy=(B[1]-A[1])*h
          if(dx*dv-dy*du>=0)continue
          const shade=Math.abs(dx)>Math.abs(dy) ? (axis+1)%3 : axis
          edges.push({a,b,f:far(...B),g:near(...B),shade,convex})
        }
        front.closePath();back.closePath()
      }
      if(ghost) {
        c.strokeStyle=ink+'49';c.lineWidth=unit*.75;c.stroke(front)
        continue
      }
      c.fillStyle=dark;c.fill(back,'evenodd')
      for(const {a,b,f,g,shade,convex} of edges) {
        c.beginPath();c.moveTo(...a);c.lineTo(...b);c.lineTo(...g);c.lineTo(...f);c.closePath()
        c.fillStyle=hot ? (shade===2 ? book.foil : '#871e16') : sides[shade]
        c.fill();c.strokeStyle=convex ? c.fillStyle : ink;c.lineWidth=convex ? 1 : unit;c.stroke()
      }
      c.fillStyle=fill;c.fill(front,'evenodd')
      c.lineWidth=unit*1.08;c.strokeStyle=ink;c.stroke(front)
      const {x:a,y:b,w:l,h:k}=cell
      if(cell.ribs>.79 || section) {
        c.save();c.clip(front,'evenodd');c.beginPath()
        const steps=Math.ceil(scale*Math.min(l*w,k*h)/(unit*(section ? 6 : 4)))
        for(let j=0;j<steps;j++) {
          const t=j/steps
          c.moveTo(...near(a+l*t,b));c.lineTo(...near(a+l*t,b+k))
        }
        c.lineWidth=.85*unit;c.strokeStyle=section ? '#ffffffbd' : ink+'a0';c.stroke();c.restore()
      }
      if(cell.contours[0].length===4 && Math.min(l*w,k*h)*scale>68*unit) {
        for(const dx of [.04,.96])for(const dy of [.04,.96]) {
          c.beginPath();c.arc(...near(a+l*dx,b+k*dy),1.6*unit,0,tau);c.fillStyle=ink;c.fill()
        }
      }
    }
    if(hot) {
      const p=map(x,y,z*gap+d), q=map(x+w,y,z*gap+d)
      const end=[p[0]-(q[0]-p[0])*.25,p[1]-(q[1]-p[1])*.25]
      stroke(p,end,red,2*unit)
      mark(c,end,unit)
    }
  }
}

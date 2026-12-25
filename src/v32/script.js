import {stream} from '../base.js'

// A pulse takes one of two paths through each of six gates. Some hands
// follow it continuously; others record the wake on concentric tracks.
export function writing(book) {
  const r=stream(book.pages[0].seed^0x21cd)
  const {sin,cos,PI}=Math
  const curl=r()**1.5, rake=r()*1.7-.85, bias=r(), split=r(), nib=r()*PI
  const width=.036+.085*book.pen, reach=.52+r()*.45, direction=r()<.27 ? PI/2 : 0
  const span=.58+r()*.49, space=.04+r()*.13, offset=Math.floor(r()*64)
  const flow=(book.rtl ? -1 : 1)*(.08+.27*r()), coil=r(), shift=r()*PI
  const signs=Array.from({length:64},(_,i)=>{
    const bits=(i*37+offset)%64, path=new Path2D(), accents=new Path2D()
    function dot(x,y,radius) {
      accents.moveTo(x+radius,y);accents.arc(x,y,radius,0,PI*2)
    }
    function gate(j,open) {
      const a=j/3-1, y=(j%2 ? 1 : -1)*(open ? .38 : -.08)
      const angle=a*curl*PI
      const x=a*.37*(1-curl)+(y*.72+.2)*sin(angle)*curl
      return [x+rake*y*.19, y*(1-curl)+(y*.72+.2)*cos(angle)*curl]
    }
    let last=gate(0,bits&2)
    for(let j=1;j<=6;j++) {
      const on=(bits>>(j-1))&1, next=gate(j,on)
      if(coil>.61) {
        const a=j*PI/3+shift, exit=a+PI*(.21+split*.18)
        const cx=rake*.22*sin(3*a), cy=(bias-.5)*.51*cos(2*a)
        const radius=(on ? .4 : .18)-Math.hypot(cx,cy)*.52
        const x=cx+radius*cos(a), y=cy+radius*sin(a)
        if(on || bits>>(j%6)&1) {
          path.moveTo(x,y);path.arc(cx,cy,radius,a,exit)
          const to=on ? .24-curl*.35 : .36
          path.lineTo(to*cos(exit+shift*.48),to*sin(exit+shift*.48))
        } else dot(x,y,.03+width*.21)
        continue
      }
      const [x,y]=last, [u,v]=next, dx=u-x, dy=v-y
      const bend=(j%2 ? -1 : 1)*(bias-.5)*1.45
      const midX=x+dx*reach+dy*bend, midY=y+dy*(1-reach)-dx*bend
      const lift=!on && j%3!==0 && split>.45
      if(!lift) {
        path.moveTo(x,y)
        const w=width*(on ? 1 : .53), nx=cos(nib)*w, ny=sin(nib)*w
        path.quadraticCurveTo(midX+nx,midY+ny,u,v)
        path.quadraticCurveTo(midX-nx,midY-ny,x,y)
      }
      if(lift || on && split<.25)dot(u,v,lift ? width*.57 : width*.43)
      last=next
    }
    return {path,accents}
  })
  return (canvas,id,size,ink,down=false)=>{
    const symbols=book.vocabulary[id], count=symbols.length
    const wide=(span+space)*count+.18, high=1+Math.abs(flow)*1.1
    const w=Math.ceil(size*wide), h=Math.ceil(size*high)
    canvas.width=down ? h : w;canvas.height=down ? w : h
    const c=canvas.getContext('2d')
    if(down) {c.translate(h,0);c.rotate(PI/2)}
    c.scale(size,size)
    c.fillStyle=c.strokeStyle=ink
    c.lineJoin='round';c.lineCap='round'
    for(const [j,id] of symbols.entries()) {
      const {path,accents}=signs[id]
      const index=book.rtl ? count-1-j : j
      const a=(index+.5)/count*PI
      c.save()
      c.translate(.09+(index+.5)*(span+space),high*.5+flow*(sin(a)-.62))
      c.scale(span*.96,.96);c.rotate(direction+flow*cos(a))
      c.lineWidth=Math.max(.033,2/size)+book.pen*.023
      if(coil<.82) c.fill(path)
      c.stroke(path);c.fill(accents);c.stroke(accents)
      c.restore()
    }
  }
}

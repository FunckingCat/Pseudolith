import {stream} from '../base.js'

// A letter is a set of passes across a small frame. The hand determines
// the route of the thread; the six bits determine its anchors and returns.
export function writing(book) {
  const r=stream(book.pages[0].seed^0x73bc)
  const route=Math.floor(8*r()), spacing=.055+r()*.29, breadth=.43+r()*.76
  const twine=.055+r()*.078, offset=Math.floor(r()*64), tilt=(r()-.5)*.24
  const coupled=r()<.27, join=r()<.35, base=.26+r()*.49
  const footing=r(), apex=.2+.6*r(), proportion=.6+r()*.4
  const marks=Array.from({length:64},(_,i)=>{
    const n=(offset+i*29)%64, path=new Path2D(), fill=new Path2D()
    const bit=k=>(n>>k)&1
    const line=(x,y,...rest)=>{
      path.moveTo(x,y)
      for(let j=0;j<rest.length;j+=2) path.lineTo(rest[j],rest[j+1])
    }
    function ring(x,y,w,h,solid=false) {
      const p=solid?fill:path
      p.moveTo(x+w,y);p.ellipse(x,y,w,h,0,0,2*Math.PI)
    }
    if(route===0) {
      // Supplementary warp: hanging doublets and knotted ends.
      line(.05,base,.95,base)
      for(let j=0;j<3;j++) {
        const x=.16+j*.34, end=bit(j)?.9:.09
        line(x,base,x,end)
        if(bit(j+3)) ring(x,end,.135,.091,true)
        else line(x-.09,end,x+.09,end)
      }
    } else if(route===1) {
      // Open diamond with a laced centre.
      const high=bit(5)?.04:.23, low=bit(4)?.96:.78
      line(apex,high,.96,base,1-apex,low,.04,base)
      if(footing>.42 || bit(3)) line(.04,base,apex,high)
      for(let j=0;j<4;j++) if(bit(j)) {
        const x=j%2?.76:.24,y=j>1?.74:.26
        line(x,y,.5,y,.5,.5)
      }
      if(bit(4)) line(.05,.1,.05,.35)
      if(bit(5)) line(.95,.65,.95,.9)
    } else if(route===2) {
      // Fold the thread back on alternate pins, making a single ligature.
      path.moveTo(.04,base)
      for(let j=0;j<3;j++) {
        const x=j*.31,y=bit(j)?.03:.97
        path.bezierCurveTo(x+.52,y,x-.21,bit(j+3)?y:1-y,x+.34,base)
      }
    } else if(route===3) {
      // Dense, square drawn-work: keep a wide counter between the two rails.
      fill.rect(.08,.06,.19,.88);fill.rect(.26,footing>.6?.06:.425,bit(5)?.64:.28,.15)
      for(let j=0;j<3;j++) {
        if(bit(j)) fill.rect(.26,.06+j*.36,.65,.16)
        if(bit(j+3)) fill.rect(.72,.06+j*.29,.19,.29)
      }
      if(!bit(1)) fill.rect(.4,.68,.18,.24)
    } else if(route===4) {
      // Wound seals with short external hooks.
      const y=bit(5)?.38:.62
      ring(.5,y,.38*proportion,.26)
      if(footing>.7) ring(.5,1.67-2.36*y,.21,.115)
      if(bit(0)) ring(.5,y,.12,.1,true)
      if(bit(1)) line(.5,.04,.5,.96)
      if(bit(2)) line(.04,y,.96,y)
      line(bit(3)?.125:.875,y,bit(3)?.125:.875,1.82-2.64*y)
      if(bit(4)) line(.3,1.82-2.64*y,.7,1.82-2.64*y)
    } else if(route===5) {
      // An oblique needle with spurs which can turn into closed triangles.
      const peak=bit(2)?apex:1-apex
      line(.12,bit(4)?.95:.62,peak,.06,.9,bit(1)?.95:.58)
      if(footing<.4) line(.08,.82,.92,.82)
      for(let j=0;j<3;j++) {
        const y=.32+.26*j,x=peak*(1-y)+(bit(j)?.9:.12)*y
        line(x,y,bit(j+3)?1-x:bit(j)?.94:.06,y-(bit(j+3)?.18:0))
      }
    } else if(route===6) {
      // Chain stitch. Open and closed lobes share one stem.
      const x=.18+.64*bit(0),edge=1-x
      line(x,.04,x,bit(4)?.96:.68)
      for(let j=0;j<2;j++) {
        const y=.05+.45*j
        const hook=bit(j+1)?x:edge
        path.moveTo(x,y);path.bezierCurveTo(edge,y,edge,footing<.5?y+.45:y-.03,hook,y+.45)
        if(bit(j+3)) ring(edge,y+.13,.103,.08,true)
      }
      if(bit(5)) line(.06,.5,.94,.5)
    } else {
      // Stepped returns follow a rectilinear path through the frame.
      const y=bit(0)?.08:.92, x=bit(1)?.32:.68
      line(.06,y,x,y,x,1-y,.94,1-y)
      if(bit(2))line(.06,.68,.06,.4,x,.4)
      if(bit(3))line(.94,.29,.94,.67,x,.67)
      if(bit(4))fill.rect(.02,.42,.22,.16)
      if(bit(5))fill.rect(.76,.42,.22,.16)
    }
    return {path,fill}
  })
  const tiles=new Map()
  return function word(id,size,color=book.ink,down=false) {
    const name=book.vocabulary[id], units=[]
    let span=.16
    for(let i=0;i<name.length;i++) {
      const pair=coupled && i+1<name.length && (i>0 || name.length>3)
      const width=breadth*(pair?.6:1)*(name[i]%2?proportion:1)
      units.push({index:name[i],x:span,y:.08,w:width,h:pair?.38:.84})
      if(pair) units.push({index:name[++i],x:span,y:.54,w:width,h:.38})
      span+=width+spacing
    }
    span+=.16-spacing
    const canvas=document.createElement('canvas'), key=[id,size,color,down].join('/')
    canvas.className=down?'word down':'word'
    canvas.width=down?size:Math.ceil(size*span)
    canvas.height=down?Math.ceil(size*span):size
    const c=canvas.getContext('2d')
    if(tiles.has(key)) {
      c.drawImage(tiles.get(key),0,0)
      return canvas
    }
    tiles.set(key,canvas)
    if(down) {c.translate(size,0);c.rotate(Math.PI/2)}
    c.scale(size,size)
    c.lineCap=c.lineJoin=route%2?'square':'round'
    c.lineWidth=twine*.65
    c.fillStyle=c.strokeStyle=color
    if(join) {
      c.beginPath();c.moveTo(.16,base);c.lineTo(span-.16,base);c.stroke()
    }
    for(const {index,x,y,w,h} of units) {
      c.save();c.translate(book.rtl?span-x-w:x,y);c.transform(w,0,tilt,h,-tilt*.5,0)
      c.lineWidth=twine
      c.stroke(marks[index].path);c.fill(marks[index].fill)
      c.restore()
    }
    if(size>=100) {
      c.globalCompositeOperation='source-atop'
      for(let y=0;y<1.6;y+=.021) {
        c.beginPath();c.moveTo(0,y);c.lineTo(span,y-.45)
        c.lineWidth=.009;c.strokeStyle='#17061362';c.stroke()
        c.translate(0,-.008);c.lineWidth=.006;c.strokeStyle='#fff5ca88';c.stroke();c.translate(0,.008)
      }
    }
    return canvas
  }
}

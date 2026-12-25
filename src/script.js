import {stream} from './score.js'

// One local unit is the height of a character. A mark may be cut out of
// the wood, written in one movement, or built on a common hanging stroke.
export function writing(book) {
  const r=stream(book.pages[0].seed^0x1515), hand=book.hand
  const pitch=.47+r()*.66, slant=(r()-.5)*.32, nib=.044+r()*.069
  const gap=hand===1 || hand===5 ? 0 : .055+r()*.14
  const shift=Math.floor(r()*64), foot=r()<.5, duo=r()<.32
  const chisel=r(),gravity=r(), ligature=r()>.48, strokeOrder=r()>.5
  function glyph(c,id) {
    const code=(id*29+shift)%64
    const bit=i=>(code>>i)&1
    const a=bit(0),b=bit(1),d=bit(2),e=bit(3),f=bit(4),g=bit(5)
    function stroke(weight,...points) {
      c.beginPath();c.lineWidth=weight
      for(const p of points) {
        if(p.length===2)c.lineTo(...p)
        else c.bezierCurveTo(...p)
      }
      c.stroke()
    }
    function dot(x,y,w,h=w,angle=0) {
      c.beginPath();c.ellipse(x,y,w,h,angle,0,Math.PI*2);c.fill()
    }
    function wedge(...points) {
      c.beginPath();for(const p of points)c.lineTo(...p);c.fill()
    }
    if(hand!==1 && hand!==5 && gravity<.28) {
      c.translate(.5,.5);c.rotate(Math.PI*.5*(strokeOrder ? 1 : a+2*b));c.translate(-.5,-.5)
    }
    if(hand===0) {
      // Broad cuts around a hollow counter.
      if(chisel<.38)dot(.5,.5,.432,.418)
      else wedge([.06,.11+a*.3],[.49+e*.21,.08],[.94,.21+g*.26],[.84,.77],[.13+b*.39,.94],[.06,.7])
      c.save();c.globalCompositeOperation='destination-out'
      if(ligature)wedge([.13,.42],[.72,.13+d*.32],[.64,.84],[.34,.66])
      else c.fillRect(.27,.29,.45,.21+.22*f)
      c.fillRect(e ? .5 : .12,f ? .51 : .35,.42,.072)
      if(g)c.fillRect(.47,.02,.11,.41)
      if(a)c.fillRect(.34,.48,.12,.48)
      c.restore()
    } else if(hand===1) {
      const y=foot ? .78 : .21
      stroke(nib,[0,y],[1.01,y]);if(foot){c.translate(0,1);c.scale(1,-1)}
      if(chisel>.6)stroke(nib,[.22,.19],[.02,.82+d*.14,.83,.88-e*.41,.84,.27+b*.22])
      else stroke(nib,[.22,.19],[.22,.4+d*.31],[.48,.9-e*.29],[.84,.55],[.84,.2+b*.19])
      if(a)wedge([.13,.14],[.42,.14],[.22,.45])
      if(f)stroke(nib*.69,[.5,.19],[.5,.57])
      if(g)dot(.79,.81,.083)
    } else if(hand===2) {
      // A forked nib, split into long and short inscribed wedges.
      for(let j=0;j<3;j++) {
        const x=.08+.284*j,y=.12+.21*bit(j),u=x+.235,v=.89-.24*bit(j+3)
        if(bit(j) && gravity>.46) {
          wedge([x,v],[u,v-.04],[u-.07,y-.15]);dot(x+.073,.18,.067)
        } else {
          wedge([x,y],[u,y+.1],[x+.09,v]);wedge([x+.09,v],[u,v-.07],[u,v-.21])
        }
      }
      if(ligature)stroke(.034,[.075,.51],[.92,.51])
    } else if(hand===3) {
      c.lineCap='round'
      const x=.24+a*.46,y=.28+b*.4
      stroke(nib,[x,.11],[x,.89])
      if(chisel<.45) {
        stroke(nib,[x,y],[1-x,.18+d*.44],[1-x,1-y]);wedge([1-x-.17,1-y],[1-x,1-y-.18],[1-x+.13,1-y+.09])
      } else {
        stroke(nib,[x,y],[1.08-x,y+(d ? .34 : -.25)*(b ? -1 : 1),1-x,.5,1-x,1-y])
        dot(1-x,1-y,.115,.115)
      }
      if(e)stroke(.046,[.12,.51],[.89,.51])
      if(f)dot(x,y,.155,.19)
      if(g)dot(1-x,y,.083)
    } else if(hand===4) {
      for(let j=0;j<3;j++) {
        if(chisel<.36) {
          const x=.1+j*.29,y=.14+.46*bit(j)
          c.fillRect(x,y,.19,.24)
          stroke(nib,[x+.1,y+.14],[x+.1,bit(j+3) ? .89 : .11]);continue
        }
        const y=.12+j*.29,x=bit(j)*.34+.055
        c.fillRect(x,y,.55,nib*1.67);c.fillRect(x+(bit(j+3) ? .45 : 0),y,.096,.212)
        if(bit(j))c.fillRect(.08,y,.16,.13)
      }
    } else if(hand===5) {
      c.lineCap='round'
      if(chisel<.46)stroke(nib,[0,.64],[.2,.23+a*.42],[.38,.11+b*.19],[.52,.83-d*.2],[.78,.44],[1,.64])
      else stroke(nib,[0,.64],[.39,.67,.09,.13+a*.26,.4,.14+b*.19],[.8,.14,.12,.87,.61,.79-d*.25],[.8,.78,.85,.64,1,.64])
      if(e)stroke(nib*.61,[.67,.66],[.94,.12])
      if(f)dot(.77,.24,.12,.053,-.49)
      if(g)dot(.27,.83,.09,.045,-.49)
    } else {
      const y=.44+a*.14
      if(chisel<.44) {
        stroke(nib,[.18,.87],[.26,.14,.68,.94,.78,.095])
        for(let j=0;j<5;j++) {
          const x=.28+j*.12,z=.69-j*.11
          if(bit(j+1))dot(x-.12,z-.094,.081,.19,-.84)
          else stroke(nib*.7,[x,z],[x+.23,z+.13])
        }
        return
      }
      for(let j=0;j<5;j++) {
        const theta=j*1.256+code%3*.45
        c.save();c.translate(.5,y);c.rotate(theta)
        if(bit(j+1))dot(0,.23,.086,.18,.29)
        else stroke(nib*.66,[0,0],[.09,.24],[0,.38])
        c.restore()
      }
      dot(.5,y,.13)
    }
  }
  return (id,size,color,down=false)=>{
    const letters=book.vocabulary[id],pair=duo && letters.length>=3, n=letters.length-(pair ? .5 : 0)
    const width=Math.ceil((.21+n*pitch+(letters.length-1)*gap)*size)
    const canvas=document.createElement('canvas');canvas.className=down ? 'word down' : 'word'
    canvas.width=down ? size : width;canvas.height=down ? width : size
    const c=canvas.getContext('2d')
    if(down){c.translate(size,0);c.rotate(Math.PI/2)}
    c.scale(size,size);c.translate(.105,0);c.fillStyle=c.strokeStyle=color
    for(const [i,sign] of letters.entries()) {
      const half=pair && i<2,scale=half ? .5 : 1
      const small=gravity>.72 && sign%3===0 && hand!==5 && hand!==1
      c.save();c.translate(0,(half ? i*.5 : 0)+(small ? scale*(strokeOrder ? .33 : .04) : 0));c.scale(pitch*scale,scale*(small ? .64 : 1))
      c.transform(1,0,slant,1,-slant*.5,0);glyph(c,sign);c.restore()
      if(!half || i)c.translate(pitch*scale+gap,0)
    }
    return canvas
  }
}

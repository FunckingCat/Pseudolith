import { stream } from './base.js'
import { relief } from './relief.js'

// A torn edge follows the spine of the name. The same cut reappears when
// an illustration in a citation becomes the subject of the next page.
function windowFor(stock,id,w,h) {
  const r=stream(stock.pages[id].seed^0x558)
  const vertical=w>h, length=vertical ? w : h, breadth=vertical ? h : w
  const side=length*(.33+.21*r()), reverse=r()<.5
  const x=reverse ? length-side : 0
  const cut=new Path2D(), spine=stock.alphabet[id][0]
  const point=(u,v)=>vertical ? [u,v] : [v,u]
  const outside=reverse ? length : 0, direction=reverse ? -1 : 1
  if(stock.orbit>.66) {
    // A row of overlapping apertures follows the joints of the first letter.
    const radius=Math.min(side,breadth)*.45
    for(const [a,b] of spine) {
      const [cx,cy]=point(x+side*(.5+a),breadth*(.5+b*.82))
      const hole=new Path2D()
      hole.ellipse(cx,cy,radius,radius*(.28+Math.abs(a)),a*Math.PI,0,Math.PI*2)
      cut.addPath(hole)
    }
  } else if(stock.pen<.37) {
    const pitch=breadth/spine.length
    for(const [i,[a,b]] of spine.entries()) {
      const reach=side*(.8+a*.72)
      cut.rect(...point(outside,i*pitch),...point(direction*reach,pitch*(.72+b*.48)))
    }
  } else {
    cut.moveTo(...point(outside,0))
    for(const [a,b] of spine) {
      const reach=side*(.8+a*.72)
      cut.lineTo(...point(outside+direction*reach,breadth*(b+.5)))
    }
    cut.lineTo(...point(outside,breadth));cut.closePath()
    for(const mark of stock.vocabulary[id]) {
      const offset=side*(.76+mark%13*.028), width=side*(.005+mark%5*.006)
      cut.rect(...point(outside+direction*offset,0),...point(direction*width,breadth))
    }
  }
  const size=Math.max(side,breadth)
  return {cut,size,origin:point(x+(side-size)/2,(breadth-size)/2)}
}

export function bind(book,typeset,matrix) {
  const stock=relief(book)
  return id=>{
    const page=typeset(book,id),paint=page.paint
    const plates=new WeakMap()
    page.paint=(time,mouse)=>{
      paint(time,mouse)
      for(const canvas of page.main.querySelectorAll('canvas:not(.word,.punch,.radical,.pulse,.sprite,.stencil)')) {
        const {width:w,height:h}=canvas
        const box=canvas.getBoundingClientRect()
        if(!w || !h || box.width<64 || box.height<60 || box.bottom<0 || box.top>innerHeight) continue
        const subject=Number(canvas.closest('a')?.dataset.target ?? id)
        let plate=plates.get(canvas)
        if(plate?.width!==w || plate.height!==h || plate.subject!==subject) {
          const tile=document.createElement('canvas')
          tile.width=tile.height=Math.max(384,Math.min(896,w,h))
          const c=tile.getContext('2d')
          c.fillStyle=book.paper;c.fillRect(0,0,tile.width,tile.height)
          matrix.print(c,stock,subject,tile.width,tile.height,stock.pages[subject].scale*.62)
          plate={...windowFor(stock,subject,w,h),width:w,height:h,subject,tile}
          plates.set(canvas,plate)
        }
        const {cut,origin,size,tile}=plate,c=canvas.getContext('2d')
        const travel=time ? (innerHeight-box.top-box.bottom)/(innerHeight+box.height) : 0
        const pan=time && mouse[0]>=-.5 ? mouse[0] : 0
        c.save();c.resetTransform();c.globalAlpha=1;c.globalCompositeOperation='source-over'
        c.clip(cut,'evenodd')
        c.drawImage(tile,origin[0]+size*(pan*.11-.08),origin[1]+size*(travel*.07-.08),size*1.16,size*1.16)
        c.restore()
      }
    }
    return page
  }
}

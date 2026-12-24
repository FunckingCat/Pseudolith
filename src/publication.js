import { typesetter } from './text.js'

const {min,max,PI} = Math

// Letterpress and light share one surface: the copy is reserved out of the
// exposure. Margins, line length and the reading axis follow the same cut.
export function publication(c,book,script,specimen) {
  const {word,sign}=script
  const {ink,paper,signal,hand,dye,foil,pages}=book
  const text=typesetter(c,book,word)
  const rtl=hand===2
  return (id,w,h,frame,t,phase,[dx,dy],active)=>{
    const page=pages[id], narrow=w<h*1.08, unit=min(w,h)
    const margin=max(18,unit*(.044+.024*book.spread))
    const width=w-margin*2
    const bottom=h-max(narrow && page.links.length>4 ? min(144,h*.205) : 88,unit*.127)
    const refs=new Map()
    const subject=frame ? page.links[(frame-1+Number(page.depth>0))%page.links.length] : id
    const name=book.vocabulary[subject]
    const cut=(page.use+book.binding+frame)%4
    const left=(page.direction<0)!==rtl
    const reverse=frame>0 && (cut===0 || cut===3)
    const bg=reverse ? ink : paper, fg=reverse ? paper : ink
    const em=min(23,max(15,unit*(.022+book.pen*.005)))
    const line=em*(1.56+.31*book.bend)
    const fill=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
    const heading=(x,y,size,limit)=>word(subject,x,y,size,fg,name.length,limit)
    const paragraph=(n,x,y,measure,height)=>{
      const lines=min(8,max(1,Math.floor(height/line)))
      text(id,frame*8+n,x,y,measure,min(em,measure/6),lines,fg,refs,active)
    }
    fill(0,0,w,h,bg)
    // The bleed continues under the plate. A linked chapter uses the same
    // matrix, at a new angle of light, as the page its initial points to.
    let x,y,size
    if (narrow) {
      size=min(w*1.32,bottom*.88)
      x=w*(.5+book.lean*.42);y=bottom*(cut%2 ? .33 : .65)
    } else {
      size=unit*(1.04+book.pen*.42)
      x=w*(left ? .68 : .32);y=bottom*(.46+.15*page.axis)
    }
    c.save()
    c.translate(x+dx,y+dy)
    c.rotate(page.tilt*.15+t*page.direction*.21)
    specimen(subject,-size*.5,-size*.5,size,size,t,phase)
    c.restore()
    const seal={x:x-size*.23,y:y-size*.23,w:size*.46,h:size*.46,subject,refs}
    if (narrow) {
      const block=min(bottom*.59,max(bottom*.41,line*3.6+unit*.25))
      const top=cut%2 ? bottom-block : 0
      fill(0,top,w,block,bg)
      // Keep the tap on the visible ink, never on the reserved text.
      seal.y=max(seal.y,cut%2 ? 0 : block)
      seal.h=min(y+size*.23,cut%2 ? top : bottom)-seal.y
      if (!cut) {
        const rail=unit*.18
        const tx=left ? rail+margin : margin
        const edge=left ? 0 : w-rail
        fill(edge,0,rail,bottom,fg)
        c.save();c.translate(edge+rail*.5,margin);c.rotate(PI/2)
        word(subject,0,0,rail*.77,bg,name.length,bottom-margin*2)
        c.restore()
        sign(page.district,tx+em,margin+em,em*2,fg)
        fill(tx+em*3,margin+em,width-rail-em*3,2,dye)
        const start=margin+em*2+line
        paragraph(1,tx,start,width-rail,block-start)
        return seal
      }
      const cap=min(unit*.151,block*.256)
      const a=top+cap*.79
      const length=heading(margin,a,cap,width*.75)
      sign(page.district,w-margin-cap*.32,a,cap*.61,fg)
      fill(margin,a+cap*.67,length,2,dye)
      const start=a+cap*.67+line*.82
      if (cut===3 && width>em*16) {
        const measure=(width-margin)/2
        for (let j=0;j<2;j++) paragraph(1+j,margin+j*(measure+margin),start,measure,top+block-start)
      } else paragraph(0,margin,start,width,top+block-start)
      return seal
    }
    const rail=unit*(.1+.08*book.bend)
    const measure=min(width*.38,unit*(.47+.24*book.spread))
    const block=measure+2*margin
    const bx=left ? 0 : w-block
    const tx=bx+margin
    if (cut===0) {
      // A vertical masthead sliced into the edge of a two-colour sheet.
      const edge=left ? w-rail : 0
      fill(edge,0,rail,h,fg)
      c.save();c.translate(edge+rail*.5,margin);c.rotate(PI/2)
      word(subject,0,0,rail*.74,bg,name.length,bottom-margin*1.2)
      c.restore()
      const baseline=bottom*(.19+.13*book.orbit)
      fill(bx,baseline-margin,block,bottom*.61,bg)
      sign(page.district,tx+em,baseline,em*1.8,fg)
      word(id+13,tx+em*3,baseline,em,fg,4)
      fill(tx,baseline+line,measure,2,fg)
      paragraph(1,tx,baseline+line*2,measure,bottom*.55-line*2-margin)
    } else if (cut===1) {
      // A floating black passage interrupts a broad wash, like a missing line.
      const cap=min(w*.139,unit*.225)
      const titleW=min(width*.65,cap*name.length)
      const hx=left ? margin : w-margin-titleW
      fill(hx-margin,0,titleW+2*margin,cap+margin*1.15,bg)
      const end=heading(hx,margin+cap*.46,cap,titleW)
      fill(hx,margin+cap,end,unit*.012,signal)
      const start=bottom*.52
      fill(bx,start-line,block,bottom-start+line,bg)
      paragraph(0,tx,start,measure,bottom-start-line)
      word(page.district+7,tx,bottom-line*.42,em,fg,3)
    } else if (cut===2) {
      // Large setting in a raked cut. The smaller measure stays horizontal.
      c.save();c.translate(tx,bottom*.27);c.rotate(-.16*page.direction)
      const cap=min(unit*.24,measure*.49)
      fill(-margin,-cap*.73,block,cap*1.46,bg)
      heading(0,0,cap,measure)
      for (let j=0;j<3;j++) fill(0,cap*.61+j*6,measure*(1-j*.21),j ? 1 : 3,j ? foil : dye)
      c.restore()
      const start=bottom*.61
      fill(bx,start-line,block,bottom-start+line,bg)
      paragraph(2,tx,start,measure,bottom-start)
    } else {
      // The district initial is a colour separation between two text measures.
      fill(bx,0,block,bottom,bg)
      const cap=min(unit*.129,measure*.36)
      heading(tx,margin+cap*.45,cap,measure)
      const start=margin+cap+line
      paragraph(1,tx,start,measure,(bottom-start)*.42)
      const y=start+(bottom-start)*.52
      fill(tx,y,measure,1,fg)
      sign(page.district,tx+em*1.2,y+line*1.66,em*2.35,dye)
      paragraph(4,tx+em*3.6,y+line,measure-em*3.6,bottom-y-line)
    }
    return seal
  }
}

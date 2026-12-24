import { typesetter } from './text.js'

const {min,max,PI} = Math

// The reading direction, number of measures and proportion of the image
// are derived from the vocabulary and the available writing surface.
export function publication(c,book,script,specimen) {
  const {word,sign,arc}=script
  const {paper,ink,dye,foil,hand,pages}=book
  const text=typesetter(c,book,word)

  function leaf(id,w,h,frame,t,phase,parallax,active) {
    const refs=new Map()
    const page=pages[id], narrow=w<h*1.03, unit=min(w,h)
    const pad=max(20,unit*(.047+.027*book.pen))
    const binding=(book.binding+hand+frame*page.direction+page.depth*(1+page.seed%3)+10)%5
    const count=book.vocabulary[id].length
    const column=w-2*pad
    const body=min(23,max(16,unit*(.022+.005*book.orbit)))
    const leading=body*(1.56+.31*book.bend)
    const [dx,dy]=parallax
    const subject=frame ? page.links[(frame-1+(page.parent===undefined ? 0 : 1))%page.links.length] : id
    const title=(x,y,width,size)=>word(subject,x,y,size,ink,book.vocabulary[subject].length,width)
    const rule=(x,y,width,weight=1,color=ink)=>{
      c.fillStyle=color; c.fillRect(x,y,width,weight)
    }
    const bodyBlock=(x,y,width,height,part)=>{
      const lines=min(7,Math.floor(height/leading))
      if (lines>0) text(id,frame*4+part,x,y,width,min(body,width/7),lines,ink,refs,active)
    }
    let illustration
    const figure=(x,y,width,height)=>{
      const side=min(width,height)*.77
      illustration={x:x+(width-side)/2,y:y+(height-side)/2,w:side,h:side,subject,refs}
      c.save()
      c.beginPath();c.rect(x,y,width,height);c.clip()
      if (book.printed || frame) sign(page.district,x+width*.52-dx,y+height*.48-dy,min(width,height)*.89,ink,.055)
      specimen(subject,x+dx,y+dy,width,height,t,phase,frame>0)
      c.restore()
    }
    const mark=(x,y)=>{
      sign(page.district,x,y,body*1.75,ink)
      word(book.imprint+50,x+body*1.65,y,body*.92,ink,3)
    }
    c.fillStyle=paper; c.fillRect(0,0,w,h)
    const lower=h-max(narrow && page.links.length>4 ? min(144,h*.208) : 82,unit*.155)
    // Long-form chapter: a small illuminated initial belongs to the margin;
    // text carries the narrative, with a related branch as its illustration.
    if (frame && (book.binding===0 || binding===4 || frame===2)) {
      const head=min(narrow ? unit*.114 : unit*.105,h*.115)
      const top=pad+head*.48
      title(pad,top,column*.73,head)
      word(book.imprint+50,w-pad-body*3.4,top,body,ink,3)
      const lineY=top+head*.86
      rule(pad,lineY,column,2,ink)
      rule(pad,lineY,unit*(.12+book.spread*.2),5,dye)
      const start=lineY+leading*1.25, height=lower-start
      if (narrow) {
        bodyBlock(pad,start,column,height*.42,0)
        figure(pad,start+height*.42,column,height*.58)
      } else {
        const measure=(column-2*pad)/3
        const flip=hand===2
        for (let j=0;j<3;j++) {
          const x=pad+(flip ? 2-j : j)*(measure+pad)
          if (j===1) {
            figure(x-pad*.3,start-body,measure+pad*.6,height*.68)
            bodyBlock(x,start+height*.76,measure,height*.24,3)
          } else {
            word(subject+j+5,x,start,body*1.6,ink,3,measure)
            bodyBlock(x,start+leading*1.8,measure,height*.64-leading*1.8,4+j)
            bodyBlock(x,start+height*.68,measure,height*.32,7+j)
          }
        }
      }
      return illustration
    }
    if (narrow) {
      const height=lower-pad
      const mast=min(unit*.139,height*.146)
      const top=pad+mast*.56
      const first=binding%2===0
      const size=min(unit*.93,height*.48)
      if (binding===1) {
        c.save(); c.translate(pad+mast*.52,pad); c.rotate(PI/2)
        title(0,0,height*.46,mast); c.restore()
        const x=pad+mast*1.52
        rule(x-10,pad,2,height*.43,dye)
        bodyBlock(x,pad+body,column-mast*1.52,height*.39,0)
        figure(pad,pad+height*.45,column,height*.55)
      } else if (binding===4) {
        c.fillStyle=ink;c.fillRect(0,0,w,h*.235)
        sign(subject,w*.19,h*.118,min(w*.2,h*.14),paper)
        text(id,frame,pad+w*.32,pad+body,w*.68-2*pad,body,min(5,max(2,Math.floor((h*.235-pad)/leading))),paper,refs,active)
        title(pad,h*.235+mast*.78,column,mast)
        figure(pad,h*.235+mast*1.52,column,lower-h*.235-mast*1.52)
      } else if (first) {
        title(pad,top,column-40,mast)
        sign(page.district,w-pad-13,top,27,dye)
        bodyBlock(pad,top+mast*.99,column,height-size-mast*1.53,0)
        figure(pad,lower-size,column,size)
      } else {
        figure(pad,pad,column,size)
        const base=pad+size+mast*.58
        title(pad,base,column-40,mast)
        rule(pad,base+mast*.72,column)
        bodyBlock(pad,base+mast*1.1,column,lower-base-mast,0)
      }
      return illustration
    }
    const head=min(unit*.145,column*.48/count)
    if (hand===0 && (binding===0 || binding===3)) {
      // The seam between two facing columns carries the institution's seal.
      const rail=column*(.187+.04*book.spread)
      arc(subject,w*.5,h*.45,unit*.44,h*.19,head*.68,ink,book.vocabulary[subject].length)
      figure(rail+pad*1.35,h*.23,w-2*rail-2.7*pad,lower-h*.215)
      for (const side of [-1,1]) {
        const x=side<0 ? pad : w-pad-rail
        const top=side<0 ? .19 : .31
        word(subject+side*7,x,h*top,body*1.75,ink,3,rail)
        rule(x,h*top+body*1.55,rail,2,dye)
        bodyBlock(x,h*top+body*3,rail,lower-h*top-body*3,side+2)
      }
    } else if (binding===0 || binding===3) {
      // A pinned plate opposite a ragged, generously led chronicle.
      const width=column*(.29+book.spread*.13)
      const right=(hand===2)!==(binding===3)
      const x=right ? w-width-pad : pad
      const fx=right ? pad : x+width+pad
      const top=pad+body
      mark(x+body,top)
      const y=h*.27
      title(x,y,width,head)
      rule(x,y+head*.74,width,book.printed ? 5 : 1,book.printed ? dye : ink)
      bodyBlock(x,y+head*1.14,width,lower-y-head*1.14,0)
      figure(fx,pad*.32,column-width-pad,lower-pad*.42)
    } else if (binding===1) {
      // Fold the spine of the book into a vertical headline and a second measure.
      const band=min(unit*.18,w*.15)
      c.save();c.translate(pad+band*.5,pad);c.rotate(PI/2)
      title(0,0,lower-pad,band*.94);c.restore()
      rule(pad+band*1.21,pad,2,lower-pad,dye)
      const width=column*.21
      const x=w-pad-width
      word(page.district,x,pad+body,body*1.6,ink,3,width)
      bodyBlock(x,pad+body*4,width,lower*.46,0)
      bodyBlock(x,lower*.71,width,lower*.27,1)
      figure(pad+band*1.35,pad,x-2*pad-band*1.35,lower-pad)
    } else if (binding===2) {
      // A broad illustrated frontispiece with a running head and a short lead.
      const top=pad+head*.42
      title(pad,top,column*.49,head*.86)
      const width=column*(.28+book.orbit*.13)
      bodyBlock(w-pad-width,top-head*.23,width,head*.84,0)
      rule(pad,top+head*.71,column,1)
      figure(pad,top+head*.76,column,lower-top-head*.76)
      sign(page.district,pad+head*.4,lower-head*.46,head*.72,dye)
    } else {
      // Counterweight: a large illuminated initial and narrow marginal notes.
      const width=column*.32
      const split=pad+width
      c.fillStyle=ink;c.fillRect(0,0,split,h)
      sign(subject,split*.5,h*.255,min(width*.67,h*.31),paper)
      rule(pad,h*.46,width-pad,3,foil)
      text(id,frame+1,pad,h*.52,width-pad,min(body,width/9),max(2,min(6,Math.floor((lower-h*.52)/leading))),paper,refs,active)
      title(split+pad,pad+head*.5,w-split-2*pad,head*.78)
      figure(split+pad,pad+head*1.04,w-split-2*pad,lower-pad-head)
    }
    return illustration
  }
  return leaf
}

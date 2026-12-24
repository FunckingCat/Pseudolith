// A name has a home in the text and a reading in the margin. Keep the
// reference and its enlarged marginal gloss on one keyboard stop.
export function concordance(c,book,word,page,w,h,refs,active,vertical) {
  const unit=Math.min(w,h)
  const narrow=w<h*1.04
  const columns=narrow && page.links.length>4 ? 3 : page.links.length
  const rows=Math.ceil(page.links.length/columns)
  const rtl=book.hand===2
  const pad=unit*.056
  const band=vertical ? Math.max(48,unit*.124) : Math.max(48*rows,Math.min(rows*88,h*.18))
  const inverted=book.binding===4 || book.printed && book.hand===3
  const ink=inverted ? book.paper : book.ink, paper=inverted ? book.ink : book.paper
  const start=vertical ? (book.binding===1 ? w-band : 0) : h-band
  c.save()
  c.fillStyle=paper
  if (vertical) c.fillRect(start,0,band,h)
  else c.fillRect(0,start,w,band)
  c.fillStyle=ink
  if (vertical) c.fillRect(start+(book.binding===1 ? 0 : band-1),pad,1,h-2*pad)
  else c.fillRect(pad,start,w-2*pad,1)
  const advance=vertical ? (h-pad*2)/page.links.length : (w-pad*2)/columns
  const locations=page.links.map((target,i)=>{
    const col = i%columns
    const x=vertical ? start+band/2 : pad+advance*((rtl ? columns-col-1 : col)+.5)
    const y=vertical ? pad+advance*(i+.5) : start+(Math.floor(i/columns)+.5)*band/rows
    const back=target===page.parent
    const size=Math.min(25,Math.max(14,unit*.035),advance/(back ? 8.2 : 6.6),vertical ? band*.32 : band/rows*.44)
    const count=book.vocabulary[target].length
    const length=word(target,0,0,size,null,count)
    const corner=book.pages[target].depth<=page.depth
    const ref=refs.get(target)
    if (i===active && ref) {
      const a=ref.x+ref.w/2, b=ref.y+ref.h/2
      c.save()
      c.beginPath(); c.moveTo(a,b)
      if (vertical) c.bezierCurveTo(x,b,a,y,x,y)
      else c.bezierCurveTo(a,y,x,b,x,y)
      c.lineWidth=1.5; c.strokeStyle=book.dye; c.setLineDash([3,5]); c.stroke()
      c.restore()
    }
    c.save()
    c.translate(x,y)
    if (vertical) c.rotate(book.binding===1 ? Math.PI/2 : -Math.PI/2)
    const width=length+size*1.6
    if (i===active) {
      c.fillStyle=ink;c.fillRect(-width*.55,-size*.86,width*1.1,size*1.72)
    }
    const color=i===active ? paper : ink
    word(target,-width/2,0,size,color,count)
    c.translate(width/2-size*.52,0)
    c.scale(size/24,size/24)
    c.strokeStyle=color; c.lineWidth=2.2
    c.stroke(new Path2D(back ? 'M9 -7V3H-9M-2 -4L-9 3L-2 10' : corner ? 'M-8 0H8M1 -7L8 0L1 7M-2 -6L-8 0L-2 6' : 'M-7 7L7 -7M-6 -7H7V6'))
    c.restore()
    return [x,y,vertical ? band : advance,vertical ? advance : band/rows]
  })
  c.restore()
  return locations
}

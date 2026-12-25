// A motion study records intervals of a gesture, not a row of destinations.
// Dry plates stay put; only the moving population crosses the exposures.
export function exposures(book,id,render) {
  const draw=render(id), count=2+Math.floor(book.bend*4)
  const step=.84+book.tone*1.72
  const films=Array.from({length:count},(_,i)=>{
    const plate=new OffscreenCanvas(420,420)
    draw(plate.getContext('2d'),book,id,420,420,(i+1)*step,[0,0],i/count)
    return plate
  })
  return (ctx,w,h,time,mouse,focus)=>{
    const position=book.rtl ? 1-focus : focus
    const now=position*(count-1), span=w/count
    for(const [j,plate] of films.entries()) {
      const x=span*(j+.5), size=Math.min(span*1.18,h*.94)
      const y=h*.5+(h-size)*.34*Math.sin(j*3+book.stock*8)
      ctx.globalAlpha=.87-.52/(1+(now-j)**2)
      ctx.drawImage(book.rtl ? films[count-1-j] : plate,x-size/2,y-size/2,size,size)
    }
    ctx.globalAlpha=1
    const size=Math.min(h,span*1.86)
    const x=(size/2+(w-size)*position), y=h/2+(h-size)*.38*Math.cos(time*.47)
    ctx.save();ctx.translate(x-size/2,y-size/2)
    draw(ctx,book,id,size,size,time+focus*count*step,mouse,focus)
    ctx.restore()
  }
}

// Only the forms actually present at this instant can enter the view.
export function gathering(book,id,render) {
  const page=book.pages[id]
  const visitors=page.articles.map(({subject},j)=>{
    const peer=book.pages[subject], plate=new OffscreenCanvas(400,400)
    render(subject)(plate.getContext('2d'),book,subject,400,400,0,[0,0],.6)
    return {plate,peer,angle:j*2.4+book.stock*6.28}
  })
  return (ctx,w,h,time,mouse,focus)=>{
    const instant=page.arrive+focus*(page.depart-page.arrive)
    for (const {plate,peer,angle} of visitors) {
      const span=Math.min(instant-peer.arrive,peer.depart-instant)
      if(span<=0) continue
      const a=angle+.13*time+.86*focus
      const size=Math.min(w,h)*(.22+.12*Math.min(1,span))
      const x=w*(.5+.32*Math.cos(a)+mouse[0]*.05)
      const y=h*(.5+.31*Math.sin(a)+mouse[1]*.03)
      ctx.globalAlpha=Math.min(.92,span*4)
      ctx.drawImage(plate,x-size/2,y-size/2,size,size)
    }
    ctx.globalAlpha=1
    ctx.save();ctx.translate(w*.18,h*.15)
    render(id)(ctx,book,id,w*.64,h*.7,time,mouse,focus)
    ctx.restore()
  }
}

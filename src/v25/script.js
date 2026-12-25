import {stream} from '../base.js'
import {counter} from '../v24/counter.js'
import {orbit} from '../v24/orbit.js'

// A word has two banks, separated by the stem. The height of its vowels
// determines whether they hang from the cap or rest on the baseline.
export function writing(c,book) {
  const r=stream(book.pages[0].seed^0x24b)
  const stamp=r()<.5 ? orbit(book) : counter(book)
  const breadth=.58+.42*r(), rise=r(), stress=.56+.44*r(), spacing=.03+.17*r()
  const cap=r()<.5, width=Array.from({length:64},()=>.65+.35*r())
  function sign(id,x,y,size,color,opacity=1,ctx=c) {
    ctx.save();ctx.globalAlpha*=opacity
    stamp(ctx,id,x,y,size,color)
    ctx.restore()
    return size
  }
  function word(id,x,y,size,color,count=4,limit=count*size,ctx=c) {
    if(count<=0 || size<=0 || limit<=0) return 0
    const name=book.vocabulary[id], units=[]
    let span=0
    for(let i=0;i<count;i++) {
      const token=name[i]??((id+13*i)&63), outer=i===0 || i===count-1
      const scale=outer ? 1 : Math.max(stress,size<80 ? .8 : 0)
      const w=scale*Math.max(size<80 ? .69 : .48,width[token]*breadth)
      const y=(cap ? -1 : 1)*(1-scale)*rise*.5
      units.push({token,x:span+w/2,y,w,scale})
      span+=w+(i+1<count ? spacing : 0)
    }
    const h=Math.min(size,limit/span)
    if (color) for (const unit of units) {
      ctx.save();ctx.translate(x+(book.rtl ? span-unit.x : unit.x)*h,y+unit.y*h)
      ctx.scale(unit.w/unit.scale,1)
      stamp(ctx,unit.token,0,0,h*unit.scale,color)
      ctx.restore()
    }
    return h*span
  }
  return {sign,word}
}

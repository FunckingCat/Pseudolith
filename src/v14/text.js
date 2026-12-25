import { stream } from '../base.js'

// A phrase names a place, describes an action and refers to a neighbouring
// place. Recurring particles and word order belong to the whole publication.
export function passage(book,id,paragraph) {
  const page=book.pages[id]
  const r=stream(page.seed+paragraph*277)
  const particle=48+book.imprint
  const tokens=[]
  for (let sentence=0;sentence<6;sentence++) {
    const obj=page.links[(paragraph+sentence)%page.links.length]
    const who=sentence ? page.district : id
    const verb=48+(book.pages[obj].use+page.use+sentence)%16
    const pair=book.binding%2 ? [verb,obj] : [obj,verb]
    const clause=[who,particle,...pair]
    while (clause.length<book.cadence) clause.splice(2,0,Math.floor(r()*48))
    if (book.hand===2) clause.reverse()
    for (const token of clause) {
      if (token!==tokens.at(-1)?.id) tokens.push({id:token})
    }
    tokens.at(-1).stop=true
  }
  return tokens
}

// Set whole words, not rows of glyphs. Preserve a short last line; never
// compress a long word until it looks like a different writing system.
export function typesetter(c,book,word) {
  const gap = .46+.35*book.spread
  const rtl = book.hand===2
  const cache = new Map()
  return (id,paragraph,x,y,width,size,lines,color=book.ink)=>{
    const key=`${id}:${paragraph}`
    if (!cache.has(key)) cache.set(key,passage(book,id,paragraph))
    const tokens=cache.get(key)
    let at=0
    const leading=size*(1.56+.31*book.bend)
    for (let i=0;i<lines && at<tokens.length;i++) {
      const limit=i===lines-1 && lines>2 ? width*(.55+.28*book.orbit) : width
      let pen=0
      while (at<tokens.length) {
        const token=tokens[at], count=book.vocabulary[token.id].length
        const extent=word(token.id,0,0,size,null,count)
        const advance=extent+(token.stop ? size*.46 : 0)
        if (pen && pen+advance>limit) break
        const start=rtl ? x+width-pen-extent : x+pen
        word(token.id,start,y+i*leading,size,color,count)
        if (token.stop) {
          c.fillStyle=color
          c.beginPath()
          c.arc(rtl ? start-size*.26 : start+extent+size*.26,y+i*leading+size*.21,size*.095,0,Math.PI*2)
          c.fill()
        }
        pen+=advance+size*gap
        at++
      }
    }
  }
}

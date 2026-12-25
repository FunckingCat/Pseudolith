import { stream } from '../base.js'

// A phrase names a place, describes an action and refers to a neighbouring
// place. Recurring particles and word order belong to the whole publication.
export function passage(book,id,paragraph,topic) {
  const page=book.pages[id]
  const r=stream(page.seed+paragraph*277)
  const particle=48+book.imprint
  const tokens=[]
  for (let sentence=0;sentence<6;sentence++) {
    const article=page.articles[(paragraph+sentence)%page.articles.length]
    const obj=topic!==undefined && sentence===0 ? topic : article.subject
    const who=sentence ? page.district : id
    const verb=48+(book.pages[obj].use+page.use+sentence)%16
    const pair=book.binding%2 ? [verb,obj] : [obj,verb]
    const clause=sentence ? [...pair] : [obj,particle,who,verb]
    if (sentence) {
      if (sentence===3) clause.unshift(who)
      if (r()<.65) clause.push(48+(book.imprint+paragraph+sentence)%16)
    }
    const length=3+Math.floor(r()*book.cadence)
    while (clause.length<length) clause.splice(1,0,Math.floor(r()*48))
    if (book.hand===2 && sentence) clause.reverse()
    for (const token of clause) {
      if (token!==tokens.at(-1)?.id) tokens.push({id:token})
    }
    tokens.at(-1).stop=true
  }
  return tokens
}

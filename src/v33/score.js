import { congress } from '../congress.js'
import { stream, seedKey } from '../base.js'

export function compose(phrase) {
  const key = seedKey(phrase)
  const r = stream(key)
  const int = n => Math.floor(r()*n)
  // Flax, outline, binding, facing, and two supplementary wefts.
  const [paper,ink,dye,foil,light,dark]=[
    ['#e1cfac','#32192a','#ae2034','#eca639','#f8eaca','#173969'],
    ['#d8ceb6','#15243c','#143fa2','#e5562b','#fcf1d0','#148784'],
    ['#c5b495','#251917','#772036','#fc7343','#ffe8b9','#47502c'],
    ['#e5d7b4','#16353a','#006653','#ff9333','#fcf4da','#b22842'],
    ['#342237','#ffe4b9','#ffa235','#e34156','#faf0cb','#196e78'],
    ['#e8cfa3','#291725','#68104a','#d53729','#faecbd','#44788c'],
    ['#172f3d','#fff0cf','#ecb757','#27b0a1','#f9dec3','#bb3537'],
    ['#ce643c','#231c2d','#ffe296','#91c3c0','#fbecc7','#7f1a37'],
    ['#dcdbcb','#19201e','#68292c','#bbca59','#fff9ec','#164641']
  ][Math.floor(stream(key^0x33da)()*9)]
  const count=24+int(25)
  const {pages,vocabulary}=congress(count,stream(key^0x29da),2)
  const rtl=r()<.45
  for (const page of pages) {
    const seed=int(2**32), grow=stream(seed)
    page.seed=seed
    for(const entry of page.articles) {
      entry.paragraphs=2+Math.floor(grow()*3)
      entry.plate=entry.shared.length===1 || grow()<.56 || entry.subject===page.links[0]
    }
  }
  return {version:33,rtl,vocabulary,paper,ink,dye,foil,light,dark,pages}
}

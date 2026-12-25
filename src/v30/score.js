import { congress } from '../congress.js'
import { stream, seedKey } from '../base.js'

export function compose(phrase) {
  const key = seedKey(phrase)
  const r = stream(key)
  const int = n => Math.floor(r()*n)
  const pen = r(), bend = r(), spread = r(), orbit = r()
  const hue = 165+int(113), warm = r() < .5 ? -1 : 1
  const pigments = stream(key^0x49772)
  const color = (offset, saturation, light) => `hsl(${hue+offset*warm} ${saturation}% ${light}%)`
  const paper=color(0,63+int(30),10+int(12)), ink=color(165,65,95)
  const dye=color(15+int(55),88,73+int(11))
  const foil=color(-60-int(137),84,49+int(17))
  const count=24+int(25)
  const {pages,vocabulary}=congress(count,stream(key^0x29da),1)
  const rtl=r()<.45
  const stock=pigments(), tone=pigments()
  for (const page of pages) {
    const seed=int(2**32), grow=stream(seed)
    page.seed=seed
    for(const entry of page.articles) {
      entry.paragraphs=2+Math.floor(grow()*3)
      entry.plate=entry.shared.length===1 || grow()<.56 || entry.subject===page.links[0]
    }
  }
  return {version:30,rtl,stock,tone,vocabulary,
    pen,bend,spread,orbit,paper,ink,dye,foil,pages}
}

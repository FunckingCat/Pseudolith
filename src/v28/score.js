import { views } from '../views.js'
import { stream, seedKey } from '../base.js'

export function compose(phrase) {
  const key = seedKey(phrase)
  const r = stream(key)
  const int = n => Math.floor(r()*n)
  const pen = r(), bend = r(), spread = r(), orbit = r()
  const hue = int(360), warm = r() < .5 ? -1 : 1
  const pigments = stream(key^0x49772)
  const color = (offset, saturation, light) => `hsl(${hue+offset*warm} ${saturation}% ${light}%)`
  const paper=color(0,54+int(39),90+int(8)), ink=color(174,49,9)
  const dye=color(15+int(80),99,43+int(18))
  const foil=color(-60-int(137),98,43+int(17))
  const count=24+int(25)
  const {pages,vocabulary}=views(count,stream(key^0x75709))
  const rtl=r()<.45
  const stock=pigments(), tone=pigments()
  for (const page of pages) {
    const seed=int(2**32), grow=stream(seed)
    page.seed=seed
    for(const entry of page.articles) {
      entry.paragraphs=2+Math.floor(grow()*3)
      entry.plate=Math.abs(entry.offset)<page.arc*.61 || entry.subject===page.links[0]
    }
  }
  return {version:28,rtl,stock,tone,vocabulary,
    pen,bend,spread,orbit,paper,ink,dye,foil,pages}
}

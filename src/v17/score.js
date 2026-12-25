import { corpus } from '../corpus.js'
import { stream, seedKey } from '../base.js'

export function compose(phrase) {
  const key = seedKey(phrase)
  const r = stream(key)
  const int = n => Math.floor(r()*n)
  const pen = r(), bend = r(), spread = r(), orbit = r()
  const lean=(r()-.5)*.54
  const hue = int(360), warm = r() < .5 ? -1 : 1
  const pigments = stream(key^0x49772)
  const color = (offset, saturation, light) => `hsl(${hue+offset*warm} ${saturation}% ${light}%)`
  const paper = color(0,17+int(30),90+int(8))
  const ink = color(145+int(80),26+int(32),7+int(9))
  const dye = color(22+int(55),62+int(26),46+int(11))
  const foil = color(-69-int(75),41+int(23),23+int(13))
  const signal = color(103+int(48),68,68)
  const haze = color(-22,38,72)
  const count=24+int(25)
  const {pages,vocabulary}=corpus(count,stream(key^0x75709))
  const hand = int(4)
  const imprint = int(12)
  const cadence = 3+Math.floor(pigments()*6)
  const binding = (Math.floor(pigments()*5)+imprint)%5
  for (const [id,page] of pages.entries()) {
    const seed=int(2**32), grow=stream(seed)
    page.seed=seed
    page.tilt=(r()-.5)*(.2+bend*3)
    page.axis=.26+.48*r()
    page.branches=1+int(1+spread*5)
    page.direction=grow()>.5 ? 1 : -1
    const family=pages[page.parent]
    page.district=page.parent ? family.district : id
    page.use=family ? (family.use+1+family.articles.findIndex(a=>a.subject===id))%7 : int(7)
    for (const [j,article] of page.articles.entries()) {
      article.paragraphs=2+Math.floor(grow()*3)
      article.inset=grow()<.34
      article.plate=j===1 || j>1 && grow()<.39
    }
  }
  return {version:17,signal,hand,imprint,haze,binding,cadence,vocabulary,
    pen,bend,spread,orbit,lean,paper,ink,dye,foil,pages}
}

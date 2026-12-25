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
  const dark=pigments()<.4
  const paper=color(0,8+int(14),dark ? 7+int(6) : 78+int(17))
  const ink=color(12+int(52),13+int(33),dark ? 93+int(5) : 3+int(9))
  const dye=color(48+int(104),93,dark ? 68 : 40)
  const foil=color(-55-int(112),85,dark ? 72 : 32)
  const angle=r()*Math.PI*2
  const haze=color(0,18,dark ? 53 : 46)
  const count=24+int(25)
  const {pages,vocabulary}=corpus(count,stream(key^0x75709))
  const rtl=r()<.45
  const stock=pigments(), tone=pigments()
  for (const [id,page] of pages.entries()) {
    const seed=int(2**32), grow=stream(seed)
    page.seed=seed
    page.tilt=(r()-.5)*(.2+bend*3)
    page.axis=.26+.48*r()
    page.water=r()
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
  return {version:20,angle,rtl,stock,tone,haze,vocabulary,
    pen,bend,spread,orbit,lean,paper,ink,dye,foil,pages}
}

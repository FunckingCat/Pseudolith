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
  const paper = color(0,38+int(40),2+int(5))
  const ink = color(19+int(70),45+int(41),91+int(8))
  const dye = color(28+int(91),78+int(22),60+int(17))
  const foil = color(168+int(72),78+int(21),66+int(15))
  const angle=r()*Math.PI*2
  const haze = color(5,58,11)
  const count=24+int(25)
  const {pages,vocabulary}=corpus(count,stream(key^0x75709))
  const rtl=r()<.45
  const scale=.7+r()*.8
  const punched=pigments()<.44, woven=pigments()<.24
  const field=Math.floor(pigments()*3)
  const tilt=pigments()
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
  return {version:18,angle,scale,rtl,field,tilt,punched:!woven && punched,woven,haze,vocabulary,
    pen,bend,spread,orbit,lean,paper,ink,dye,foil,pages}
}

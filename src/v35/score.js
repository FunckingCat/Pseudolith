import { congress } from '../congress.js'
import { stream, seedKey } from '../base.js'

export function compose(phrase) {
  const key = seedKey(phrase)
  const r = stream(key)
  const int = n => Math.floor(r()*n)
  // Dusk is printed from dark to light: cliff, half-tone, haze, zenith,
  // afterglow, reflection, solar paper. All five distances share these inks.
  const colors = [
    '16132e 31204e 924361 413885 ff5845 ffa135 fff1a6',
    '081d2b 11405a 41798a 12678f eb6341 ffb84a fffad5',
    '20112b 542149 a53a53 ad2446 ff6536 ffd75b fffad1',
    '16132a 312659 764389 23105a f54172 ff9b5b fff4c1',
    '10282c 174344 628a75 149ca0 f89a44 ffd875 fffff0',
    '1c1536 393772 a06a9e 1552a1 ff7773 ffce75 fffbd2',
    '301523 682434 9b523a c13a24 ff8a23 ffe573 fff7c4',
    '0b1634 152e62 486aab 282881 e45059 ff9234 fff3b0'
  ][int(8)].split(' ').map(hex=>'#'+hex)
  const [paper,,,,foil,dye,ink]=colors
  const terrain=int(5), settlement=int(6), hand=int(7)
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
  return {version:35,rtl,colors,terrain,settlement,hand,vocabulary,paper,ink,dye,foil,pages}
}

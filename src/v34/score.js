import { congress } from '../congress.js'
import { stream, seedKey } from '../base.js'

export function compose(phrase) {
  const key = seedKey(phrase)
  const r = stream(key)
  const int = n => Math.floor(r()*n)
  // House, headline, two clashing inks and the light/dark extremes for overprinting.
  const [paper,ink,dye,foil,dark,light]=[
    'dbff00 160831 ff2180 3920ff 160831 fff8df', 'ff3c0e 21006a fff538 00ffe5 200447 fff9e7',
    '2400d9 ffe9f3 ff592c caff06 140729 fffde3', 'ff7cd2 29002b ee2600 d8ff14 200523 fffdeb',
    '051d16 85ff02 ff40a8 ff5815 051d16 fffcd9', '00f5bb 291158 ff3300 ffec00 130328 fffaf2',
    'fff7d4 180515 ff1858 3d19ff 180515 fff7d4', '9900f4 fff71b 00ffb2 ff4b22 1e003e fffce3',
    'ffcb00 151332 fe0075 353dff 151332 fffced', '120e22 ff99ff d9ff00 ff3323 120e22 fffbe1',
    'a2bcff 1e0a40 ff2c00 f9ff00 1e0a40 fffff1', 'ff0951 160527 64ffea fbea00 160527 fff6ea'
  ][int(12)].split(' ').map(value=>'#'+value)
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
  return {version:34,rtl,vocabulary,paper,ink,dye,foil,dark,light,pages}
}

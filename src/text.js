import {stream} from './score.js'

// A speaker recalls an earlier meeting before turning to the other side.
// Their opening particle follows them even when the cast changes.
export function passage(book,id,paragraph,topic,speaker) {
  const {pages}=book, page=pages[id]
  const pattern=stream(pages[0].seed^0x287a)
  const invert=pattern(),echo=pattern(),length=pattern(),rest=pattern()
  const r=stream(page.seed+paragraph*277+(topic??-1)*7919)
  const voice=speaker??page.cast[paragraph%2]
  const peers=page.links.filter(i=>i!==topic), order=[]
  while (peers.length) order.push(...peers.splice(Math.floor(peers.length*r()),1))
  if (topic===undefined) {
    const first=order.findIndex(i=>pages[i].cast.includes(voice))
    order.unshift(...order.splice(first,1))
    order.push(id)
  }
  else {
    order.unshift(topic)
    order.splice(2,0,topic)
    order.push(id)
  }
  const lines=topic===undefined ? order.length : 3
  const budget=Math.min(9,Math.floor(43/lines))
  const goal=Math.round(16+length*11+r()*8)
  const words=[],used=new Set()
  for(let i=0;i<lines || words.length<goal;i++) {
    const name=order[i%order.length]
    const verb=48+pages[name].use
    const refrain=55+(i+voice)%9
    const desired=2+Math.round(length*(budget-2)+(r()-.5)*2)
    const reverse=r()<invert, repeatName=r()<echo
    let best,cost=Infinity
    for(const noun of ['N','NP','NPN']) for(const action of ['V','PV','VPV']) {
      for(const leading of [false,true]) for(const tail of ['','P','PN','PV']) {
        const line=(leading ? action+noun : noun+action)+tail
        if ((!i && !line.includes('P')) || line.length>budget || used.has(line) || line.includes('PP')) continue
        let loss=Math.abs(line.length-desired)*.75+r()*1.7
        if (leading!==reverse) loss+=2.6
        if (line.includes(repeatName ? 'VPV' : 'NPN')) loss+=3
        if ((tail==='')!==(rest>.56)) loss+=.6
        if (loss<cost) {cost=loss;best=line}
      }
    }
    used.add(best)
    for (const beat of best) {
      let token=beat==='N' ? name : beat==='V' ? verb : refrain
      if(token===words.at(-1)?.id) {
        if(beat==='N') token=order.find(n=>n!==name)
        else if(beat==='V') token=48+(verb-47)%7
        else token=55+(refrain-54)%9
      }
      words.push({id:token})
    }
    words.at(-1).stop=true
  }
  return words
}

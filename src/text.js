import {stream} from './score.js'

// A report names a place, describes the wind there, then qualifies the
// observation by comparing it to the local air or to the previous front.
export function passage(book,id,paragraph,topic,phase=0) {
  const {pages}=book, station=pages[id]
  const hand=stream(pages[0].seed^0x736b79)
  const inversion=.03+.94*hand(),echo=hand(),brevity=hand(),before=hand()<.5
  const r=stream(station.seed+paragraph*277+(topic??-1)*7919)
  const peers=station.links.filter(i=>i!==topic)
  const order=[]
  while (peers.length) order.push(...peers.splice(Math.floor(peers.length*r()),1))
  if (topic===undefined) order.push(id)
  else {
    order.unshift(topic)
    order.splice(2,0,topic)
  }
  const needed=topic===undefined ? order.length : 3
  const limit=Math.min(9,Math.floor(43/needed))
  const goal=Math.floor(16+brevity*12+8*r())
  const used=new Set(),words=[]
  for(let i=0;i<needed || words.length<goal;i++) {
    const place=order[i%order.length], remote=pages[place]
    const here=station.fronts[phase], air=remote.fronts[phase]
    const previous=remote.fronts[(phase+2)%3]
    const values={N:place,V:48+air.verb,T:55+phase,
      D:air.wind>here.wind ? 58 : 59, C:48+here.verb,
      R:air.wind>previous.wind ? 60 : 61, P:48+previous.verb,
      A:Math.abs(air.wind)>.54 ? 62 : 63}
    // Inflect the observation, not the station name. Each register chooses
    // whether comparisons lead or trail and which part carries emphasis.
    const forms=[]
    for (const verbFirst of [true,false]) {
      const weight=verbFirst ? inversion : 1-inversion
      for (const name of ['N','NT','NAN']) for (const state of ['V','AV','VRV']) {
        if(name==='NAN' && state==='VRV') continue
        const clause=verbFirst ? state+name : name+state
        const refrain=name==='NAN' ? echo : state==='VRV' ? 1-echo : .7
        for(const suffix of ['','RP','DC']) {
          const form=suffix ? before ? suffix[1]+suffix[0]+clause : clause+suffix : clause
          if(form.length>limit || values[form[0]]===words.at(-1)?.id) continue
          const shape=form.replace(/[CP]/g,'V').replace(/[TDRA]/g,'p')
          if(used.has(shape)) continue
          if([...form].some((letter,k)=>k && values[letter]===values[form[k-1]])) continue
          const cadence=Math.exp((4.7-form.length)*(brevity-.5)*3)
          const score=weight*refrain*cadence*(suffix ? .05+Math.abs(values[suffix[1]]-values.V)/6 : .37+brevity)
          forms.push({form,shape,rank:Math.log(r())/score})
        }
      }
    }
    const best=forms.reduce((a,b)=>a.rank>b.rank ? a : b)
    used.add(best.shape)
    for(const letter of best.form) words.push({id:values[letter]})
    words.at(-1).stop=true
  }
  return words
}

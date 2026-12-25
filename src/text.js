import {stream} from './score.js'

// An observation begins with the order of arrival. Further clauses
// distinguish brief encounters from prolonged or repeated company.
export function passage(book,id,paragraph,topic) {
  const {pages}=book, entry=pages[id]
  const hand=stream(pages[0].seed^0x736b79)
  const inversion=.03+.94*hand(),echo=hand(),brevity=hand(),before=hand()<.5
  const r=stream(entry.seed+paragraph*277+(topic??-1)*7919)
  const peers=entry.links.filter(i=>i!==topic)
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
    const relative=entry.articles.find(a=>a.subject===place)
    const relation=relative ? 1+Number(relative.overlap>1.17) : 0
    const other=order[(i+1)%order.length]
    const values={L:remote.arrive<entry.arrive ? 55 : 56,N:place,V:48+remote.use,T:55+relation,
      D:58+Number(before),C:48+entry.use,
      R:60+Number(place===topic),P:48+pages[other].use,
      A:62+Number(relation===2)}
    const forms=[]
    for (const verbFirst of [true,false]) {
      const weight=verbFirst ? inversion : 1-inversion
      for (const name of ['N','NT','NAN']) for (const state of ['V','AV','VRV']) {
        if(name==='NAN' && state==='VRV') continue
        const clause=verbFirst ? state+name : name+state
        const refrain=name==='NAN' ? echo : state==='VRV' ? 1-echo : .7
        for(const suffix of ['','RP','DC']) {
          const stem=suffix ? before ? suffix[1]+suffix[0]+clause : clause+suffix : clause
          const form=!i && topic!==undefined ? 'L'+stem : stem
          if(form.length>limit || values[form[0]]===words.at(-1)?.id) continue
          const shape=form.replace(/[CP]/g,'V').replace(/[TDRAL]/g,'p')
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

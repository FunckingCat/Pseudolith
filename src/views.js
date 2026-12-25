// Two texts describe the same reflection if their angular spans overlap.
// A partial mirror has a wide bevel at both ends; a closed one wraps.
export function views(count,r) {
  const turn=Math.PI*2, unit=turn/count
  for(let trial=0;trial<128;trial++) {
    const base=1.75+r()*.68
    const pages=Array.from({length:count},(_,i)=>({angle:(i+r()*.71)*unit,arc:(base+r()*.87)*unit,links:[]}))
    if(count<37 || r()<.46) {
      for(const [i,p] of pages.entries()) {
        p.angle=(p.angle+unit*4)*count/(count+8)
        p.arc*=count/(count+8)
        if(i===0 || i===count-1)p.arc=unit*4.85*count/(count+8)
      }
    }
    const offset=Math.floor(count*r())
    ;[pages[0],pages[offset]]=[pages[offset],pages[0]]
    for (const [i,p] of pages.entries()) {
      for (let j=i+1;j<count;j++) {
        const q=pages[j],d=Math.abs(q.angle-p.angle)
        if (Math.min(d,turn-d)>(p.arc+q.arc)/2)continue
        p.links.push(j);q.links.push(i)
      }
    }
    if(pages.some(p=>p.links.length<3 || p.links.length>6)) continue
    const seen=new Set([0]),dist=[0]
    for (const id of seen) for (const next of pages[id].links) {
      if (seen.has(next)) continue
      seen.add(next);dist[next]=dist[id]+1;pages[next].parent=id
    }
    const depth=Math.max(...dist)
    if(seen.size!==count || depth<9 || depth>16) continue
    for (const p of pages) {
      p.articles=p.links.map(subject=>{
        const d=pages[subject].angle-p.angle
        return {subject,offset:Math.atan2(Math.sin(d),Math.cos(d))}
      })
      p.use=Math.floor(p.angle*7/turn)
    }
    const vocabulary=Array.from({length:64},(_,i)=>{
      const word=[i], n=(i<count ? 3 : 1)+Math.floor(r()*3)
      if(i<count) word.push(48+pages[i].use)
      while (word.length<n) {
        const mark=Math.floor(r()*64)
        if (!word.includes(mark)) word.push(mark)
      }
      return word
    })
    return {pages,vocabulary}
  }
  throw Error('Could not link the sightlines')
}

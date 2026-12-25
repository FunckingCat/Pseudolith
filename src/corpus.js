// A response borrows its source's initial and a fragment of its title.
// A set of essays about the same work shares that initial. No page is
// assigned a level, a next stop or a position in a reading sequence.
export function corpus(count,r) {
  const int=n=>Math.floor(r()*n)
  const ids=Array.from({length:count},(_,i)=>i)
  for (let attempt=0;attempt<128;attempt++) {
    const vocabulary=[]
    const originals=3+int(4)
    const responses=ids.map(()=>[])
    for (let id=0;id<64;id++) {
      const title=[id]
      if (id && id<count) {
        const works=ids.slice(1,id).filter(i=>responses[i].length<5)
        const source=id<=originals ? 0 : works[works.length-1-Math.floor(r()**4*works.length)]
        responses[source].push(id)
        title.push(source)
        const name=vocabulary[source]
        title.push(name[1+int(name.length-1)])
      }
      const size=id<48 ? 3+int(3) : 1+int(5)
      while (title.length<size) {
        const mark=48+int(16)
        if (!title.includes(mark)) title.push(mark)
      }
      vocabulary.push(title)
    }
    const pages=ids.map(id=>{
      const parent=id ? vocabulary[id][1] : undefined
      const subjects=responses[id].slice()
      if (id) {
        // Sibling commentaries and earlier works quoted by the source.
        const citations=vocabulary[parent].filter(k=>k<count)
        const related=new Set(citations.flatMap(k=>[k,...responses[k]]))
        related.delete(id);related.delete(parent)
        const list=[...related]
        while (subjects.length<2 && list.length) subjects.push(...list.splice(int(list.length),1))
        if (list.length && subjects.length<5 && r()<.65) subjects.push(list[int(list.length)])
        subjects.push(parent)
      }
      const articles=subjects.map(subject=>({subject}))
      return {parent,articles,links:articles.map(a=>a.subject)}
    })
    // Reject an incomplete corpus before rendering. Depth is a property of
    // its actual citations, measured only after all the articles exist.
    if (pages.some(p=>p.links.length<3)) continue
    const seen=new Set([0]),dist=[0]
    for (const id of seen) for (const next of pages[id].links) {
      if (!seen.has(next)) {seen.add(next);dist[next]=dist[id]+1}
    }
    const depth=Math.max(...dist)
    if (seen.size===count && depth>=9 && depth<=16) return {pages,vocabulary}
  }
  throw Error('Incomplete collection of citations')
}

import { stream } from './score.js'

// A work lends its name and the action from its caption to a clause. Each
// edition decides which one echoes, how to mark kinship and where to attach
// the previous speaker and a quotation from the work's own sources.
function grammar(seed) {
  const r=stream(seed^0x74657874)
  const density=r(), inversion=.05+.9*r()
  const echo=r()<.5 ? 'NeN' : 'VeV'
  const mark=r()<.5 ? 'mN' : 'Nm'
  const before=r()<.5, quoteFirst=r()<.5
  let forms=[['NV',1-inversion],['VN',inversion]]
  for (const expand of [
    s=>s.replace('N',mark),
    s=>s.replace(echo[0],echo),
    s=>before ? 'pS'+s : s+'Sp',
    s=>quoteFirst ? 'QAq'+s : s+'qAQ'
  ]) {
    const chance=.05+.6*density+.3*r()
    forms=forms.flatMap(([s,w])=>[[s,w*(1-chance)],[expand(s),w*chance]])
  }
  const offset=Math.floor(r()*9)
  const particle=n=>55+(offset+n)%9
  const patterns=forms.map(([s,weight])=>({
    s,weight,shape:s.replace(/[SQ]/g,'N').replace('A','V').replace(/[a-z]/g,'P')
  }))
  return {patterns,particle}
}

export function passage(book,id,paragraph,topic) {
  const {pages}=book, page=pages[id]
  const {patterns,particle}=grammar(pages[0].seed)
  const r=stream(page.seed+paragraph*277+(topic??-1)*7919)
  const focus=topic??id, names=[focus]
  const others=page.links.filter(j=>j!==focus)
  while (others.length) names.push(...others.splice(Math.floor(r()*others.length),1))
  // Lead with a cited title so even a short first column offers a reading.
  if (topic===undefined) names.push(names.shift())
  // A section returns to its heading after one or two other works.
  const required=focus===id ? names.length : 3+Math.floor(r()*2)
  if (focus!==id) {
    names.splice(required-1,0,focus)
    names.push(id)
  }

  const tokens=[], used=new Set()
  const goal=16+Math.floor(r()*20)
  // Reserve room for every citation in the lead. Once the list is spent,
  // even a final nine-word clause starting at word 35 fits in 43 words.
  const limit=Math.min(9,Math.floor(43/required))
  let S=id
  for (let i=0;i<required || tokens.length<goal;i++) {
    const N=names[i%names.length], work=pages[N]
    const Q=work.parent!==S && work.parent!==undefined ? work.parent : work.links[Math.floor(r()*work.links.length)]
    const kin=N===id ? 0 : N===page.parent ? 1 : work.parent===id ? 2 : work.district===page.district ? 3 : 4
    const words={N,V:48+work.use,S,Q,A:48+pages[Q].use,
      m:particle(kin),e:particle(5),p:particle(6),q:particle(Q===work.parent ? 7 : 8)}
    // Weighted draw without replacement of syntactic shapes, not words.
    let total=0, choice
    for (const form of patterns) {
      if (form.s.length>limit || used.has(form.shape) || words[form.s[0]]===tokens.at(-1)?.id) continue
      total+=form.weight
      if (r()*total<form.weight) choice=form
    }
    used.add(choice.shape)
    for (const role of choice.s) tokens.push({id:words[role]})
    tokens.at(-1).stop=true
    S=N
  }
  return tokens
}

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { compose } from '../src/score.js'
import { passage } from '../src/text.js'

function syntax(book,words) {
  assert(words.length>=16 && words.length<=43)
  assert.equal(words.at(-1).stop,true)
  const phrases=[]
  let shape=''
  for (const [j,token] of words.entries()) {
    assert.notEqual(token.id,words[j-1]?.id)
    const letters=book.vocabulary[token.id]
    assert.equal(new Set(letters).size,letters.length)
    if (token.id<48) assert(book.pages[token.id])
    shape+=token.id<48 ? 'N' : token.id<55 ? 'V' : 'P'
    if (token.stop) {
      assert(shape.length<=9 && shape.includes('N') && shape.includes('V'))
      phrases.push(shape)
      shape=''
    }
  }
  assert.equal(new Set(phrases).size,phrases.length)
  return phrases
}

test('paragraphs use stable names of the page and its neighbours, not copies of one glyph',()=>{
  const book=compose('folio')
  for (const [id,page] of book.pages.entries()) {
    const words=passage(book,id,0)
    assert.notDeepEqual(passage(book,id,1),words)
    assert.deepEqual(passage({pages:book.pages},id,0),words)
    syntax(book,words)
    for (const name of [id,...page.links]) assert(words.some(token=>token.id===name))
    for (const topic of page.links) {
      const body=passage(book,id,1,topic)
      const [opening]=syntax(book,body)
      const first=body.slice(0,opening.length).map(token=>token.id)
      assert(first.includes(topic) && first.includes(48+book.pages[topic].use))
      assert(body.filter(token=>token.id===topic).length>=2)
      assert(body.some(token=>token.id!==topic && page.links.includes(token.id)))
    }
  }
})

test('editions favour different phrase lengths, word orders and refrains',()=>{
  const counts=new Set(), lengths=[], verbFirst=[], nounEcho=[]
  for (let i=0;i<224;i++) {
    const book=compose(`syntax-${i}`)
    let names=0, actions=0
    const forms=book.pages.flatMap((page,id)=>{
      const words=passage(book,id,0)
      for (let k=2;k<words.length;k++) {
        if (words[k-2].stop || words[k-1].stop || words[k-1].id<55 || words[k-2].id!==words[k].id) continue
        if (words[k].id<48) names++
        else if (words[k].id<55) actions++
      }
      const phrases=syntax(book,words)
      counts.add(phrases.length)
      return phrases
    })
    lengths.push(forms.join('').length/forms.length)
    verbFirst.push(forms.filter(s=>s.indexOf('V')<s.indexOf('N')).length/forms.length)
    if (names+actions) nounEcho.push(names/(names+actions))
  }
  assert(counts.size>=4)
  assert(Math.max(...lengths)-Math.min(...lengths)>1.5)
  assert(Math.min(...verbFirst)<.3 && Math.max(...verbFirst)>.7)
  assert(Math.min(...nounEcho)<.2 && Math.max(...nounEcho)>.8)
})

test('a change in the air changes the report without renaming its neighbours',()=>{
  for(let i=0;i<80;i++) {
    const book=compose(`air/${i}`)
    for (const [id,page] of book.pages.entries()) {
      const peer=page.links[0], reports=[]
      for(let phase=0;phase<3;phase++) {
        const forecast=passage(book,id,0,peer,phase)
        const [opening]=syntax(book,forecast)
        const line=forecast.slice(0,opening.length)
        assert(line.some(t=>t.id===peer))
        assert(line.some(t=>t.id===48+book.pages[peer].fronts[phase].verb))
        reports.push(forecast)
      }
      assert.notDeepEqual(reports[0],reports[1])
    }
  }
})

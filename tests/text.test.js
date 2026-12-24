import { test } from 'node:test'
import assert from 'node:assert/strict'
import { compose } from '../src/score.js'
import { passage } from '../src/text.js'

test('paragraphs use stable names of the page and its neighbours, not copies of one glyph',()=>{
  const book=compose('folio')
  for (const [id,page] of book.pages.entries()) {
    const words=passage(book,id,0)
    assert.deepEqual(passage(book,id,0),words)
    assert.notDeepEqual(passage(book,id,1),words)
    assert(words.some(token=>token.id===id))
    assert.equal(words.filter(token=>token.stop).length,6)
    for (const j of page.links) assert(words.some(token=>token.id===j))
    for (const [j,token] of words.entries()) {
      assert.notEqual(token.id,words[j-1]?.id)
      const letters=book.vocabulary[token.id]
      assert.equal(new Set(letters).size,letters.length)
    }
  }
})

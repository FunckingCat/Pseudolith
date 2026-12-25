import { test } from 'node:test'
import assert from 'node:assert/strict'
import { compose, pairing } from '../src/score.js'
import { relief } from '../src/relief.js'

test('all 16 × 19 pairings share one reachable publication and one vocabulary',()=>{
  const pairs=new Set()
  for(let i=0;i<5000 && pairs.size<304;i++) {
    const seed=`sample/${i}`
    const {version,plate}=pairing(seed)
    assert(version>=17 && version<=35 && plate>=1 && plate<=16)
    const key=`${version}/${plate}`
    if(pairs.has(key))continue
    pairs.add(key)
    const book=compose(seed),{pages}=book
    assert.equal(book.version,version)
    assert.equal(book.plate,plate)
    const print=relief(book)
    assert.deepEqual(print,relief(compose(seed)))
    assert.equal(print.vocabulary,book.vocabulary)
    assert(pages.length>=24 && pages.length<=48)
    const seen=new Set([0]),dist=[0]
    for(const id of seen) {
      const page=pages[id],marks=print.pages[id]
      assert.equal(marks.links,page.links)
      assert.equal(marks.depth,dist[id])
      assert(marks.spine.length && marks.joints.length)
      assert(page.links.length>=3 && page.links.length<=6)
      if(id)assert(page.links.includes(page.parent))
      for(const next of page.links) if(!seen.has(next)) {
        seen.add(next);dist[next]=dist[id]+1
      }
    }
    assert.equal(seen.size,pages.length)
    assert(Math.max(...dist)>=9 && Math.max(...dist)<=16)
  }
  assert.equal(pairs.size,304)
})

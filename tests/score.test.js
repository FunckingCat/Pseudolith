import { test } from 'node:test'
import assert from 'node:assert/strict'
import { filename } from '../src/base.js'
import { compose } from '../src/v35/score.js'

test('A → B → A retains strokes, routes and movement; only NFC is normalized', () => {
  const a = compose('край 🌐 ')
  assert.notDeepEqual(a, compose('Край 🌐 '))
  assert.notDeepEqual(a, compose('край 🌐'))
  assert.deepEqual(a, compose('край 🌐 '))
})

test('all destinations are distinct, reachable and have a route home', () => {
  for (let i=0; i<500; i++) {
    const {pages} = compose(`sample/${i}`)
    const reached = new Set([0])
    assert(pages.length >= 24 && pages.length <= 48)
    const distance = [0]
    for (const id of reached) {
      const {links} = pages[id]
      assert(links.length >= 3 && links.length <= 6)
      assert(!links.includes(id))
      assert.equal(new Set(links.map(filename)).size, links.length)
      // The shortest way back is computed only after casting the encounters.
      if (id) {
        assert(links.includes(pages[id].parent))
        assert.notEqual(pages[id].parent,id)
        assert(pages[pages[id].parent].links.includes(id))
      }
      for (const dest of links) {
        if (!reached.has(dest)) distance[dest] = distance[id]+1
        reached.add(dest)
      }
    }
    assert.equal(reached.size,pages.length)
    assert(Math.max(...distance)>=9 && Math.max(...distance)<=16, 'A shortcut collapsed the depth')
    for (const [i,page] of pages.entries()) {
      if (i) assert.equal(distance[page.parent],distance[i]-1)
      assert(page.links.filter(j=>j!==page.parent).length>=2,'No choice beyond the source link')
    }
  }
})

test('editions vary their breadth without forcing a numbered sequence', () => {
  const books = Array.from({length:100},(_,i)=>compose(`joint/${i}`))
  assert(books.some(b=>b.pages[0].links.length===3))
  assert(books.some(b=>b.pages[0].links.length===6))
  assert(books.some(b=>b.pages.some(p=>p.parent>0 && !p.links.includes(0))))
  assert(books.some(b=>b.pages.some((p,i)=>p.parent===0 && !b.pages.some(q=>q.parent===i))), 'Every introductory text forces a continuation')
})

test('each encounter cites exactly the scenes which share its speakers',()=>{
  const roles=new Set()
  for(let i=0;i<200;i++) {
    const {pages,vocabulary}=compose(`summit/${i}`)
    assert.equal(new Set(vocabulary.map(word=>word.join(','))).size,64)
    for (const [id,page] of pages.entries()) {
      assert.equal(new Set(page.cast).size,2)
      for(const actor of page.cast) assert(page.links.some(j=>pages[j].cast.includes(actor)))
      for(const [j,other] of pages.entries()) {
        if(id===j)continue
        const shared=page.cast.filter(a=>other.cast.includes(a))
        assert.equal(page.links.includes(j),!!shared.length)
        if(!shared.length)continue
        const part=page.articles.find(a=>a.subject===j)
        assert.deepEqual(part.shared,shared)
        roles.add(shared.length)
      }
    }
  }
  assert.deepEqual(roles,new Set([1,2]))
})

test('publications vary article lengths and use only local references', () => {
  const editions=new Set()
  for (let i=0;i<100;i++) {
    const book=compose(`leaf/${i}`)
    for (const [id,page] of book.pages.entries()) {
      assert(!('flow' in page))
      assert(!('depth' in page))
      assert.deepEqual(page.links,page.articles.map(a=>a.subject))
      assert(page.articles.length>=3)
      assert(page.articles.some(a=>a.plate))
      for(const article of page.articles) {
        assert(article.paragraphs>=2)
      }
      editions.add(page.articles.map(a=>a.paragraphs).join('/'))
    }
  }
  assert(editions.size>=12)
})

test('linked inscriptions carry the mark of each thread they have in common',()=>{
  for(let i=0;i<80;i++) {
    const {pages,vocabulary}=compose(`weft/${i}`)
    for(const [id,page] of pages.entries()) {
      for(const {shared,subject} of page.articles) for(const thread of shared) {
        const mark=48+thread%16
        assert(vocabulary[id].includes(mark) && vocabulary[subject].includes(mark))
      }
    }
  }
})

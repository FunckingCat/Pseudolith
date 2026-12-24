import { test } from 'node:test'
import assert from 'node:assert/strict'
import { compose, filename } from '../src/score.js'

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
      // Each title carries the initial of the work it answers.
      if (id) {
        assert(links.includes(pages[id].parent))
        assert(pages[id].parent < id)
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

test('districts keep one identity and neighbouring exhibits have distinct roles', () => {
  const directions = new Set()
  for (let i=0;i<200;i++) {
    const {pages,rtl} = compose(`city/${i}`)
    directions.add(rtl)
    for (const [id,page] of pages.entries()) {
      const roles = pages.filter(p=>p.parent===id).map(p=>p.use)
      assert(!roles.includes(page.use))
      assert.equal(roles.length,new Set(roles).size)
      if (page.parent) assert.equal(page.district,pages[page.parent].district)
    }
  }
  assert.equal(directions.size,2)
})

test('publications vary article lengths and use only local references', () => {
  const editions=new Set()
  for (let i=0;i<100;i++) {
    const book=compose(`leaf/${i}`)
    for (const [id,page] of book.pages.entries()) {
      assert(!('flow' in page))
      assert(!('depth' in page))
      if (id) assert.equal(book.vocabulary[id][1],page.parent)
      assert.deepEqual(page.links,page.articles.map(a=>a.subject))
      assert(page.articles.length>=3)
      assert(page.articles.some(a=>a.plate))
      for(const article of page.articles) {
        const source=book.vocabulary[article.subject]
        const shared=book.vocabulary[id].some(term=>source.includes(term))
        assert(shared || book.vocabulary[page.parent].some(term=>source.includes(term)))
        assert(article.paragraphs>=2)
      }
      editions.add(page.articles.map(a=>a.paragraphs).join('/'))
    }
  }
  assert(editions.size>=12)
})

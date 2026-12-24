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
      // A backward seal must always bring the visitor one step closer to the cover.
      if (id) {
        assert.equal(links[0],pages[id].parent)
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
      assert.equal(page.depth,distance[i])
      if (page.depth<9) assert(page.links.some(j=>distance[j]>page.depth),'Dead end near the cover')
    }
  }
})

test('stroke junctions can make both deep passages and broad entrances', () => {
  const books = Array.from({length:100},(_,i)=>compose(`joint/${i}`))
  assert(books.some(b=>b.pages[0].links.length===3))
  assert(books.some(b=>b.pages[0].links.length===6))
  assert(books.some(b=>b.pages.some(p=>p.parent>0 && !p.links.includes(0))))
})

test('districts keep one identity and neighbouring exhibits have distinct roles', () => {
  const hands = new Set()
  for (let i=0;i<200;i++) {
    const {pages,hand} = compose(`city/${i}`)
    hands.add(hand)
    for (const [id,page] of pages.entries()) {
      const roles = pages.filter(p=>p.parent===id).map(p=>p.use)
      assert(!roles.includes(page.use))
      assert.equal(roles.length,new Set(roles).size)
      if (page.depth>1) assert.equal(page.district,pages[page.parent].district)
    }
  }
  assert.equal(hands.size,4)
})

test('publications vary the reading order without losing any destinations', () => {
  const orders = new Set(), bindings = new Set()
  for (let i=0;i<100;i++) {
    const book = compose(`leaf/${i}`)
    bindings.add(book.binding)
    orders.add(book.pages[0].flow.join('/'))
    for (const page of book.pages) {
      assert.equal(page.flow[0],0)
      assert(page.flow.includes(1) && page.flow.includes('detail') && page.flow.includes('fork'))
      assert(page.flow.lastIndexOf('walk')>page.flow.indexOf('walk'))
    }
  }
  assert.equal(bindings.size,5)
  assert(orders.size>=12)
})

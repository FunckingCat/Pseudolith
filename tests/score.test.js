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
    assert(pages.length >= 3)
    for (const id of reached) {
      const {links} = pages[id]
      assert(links.length >= 1 && links.length <= 4)
      assert(!links.includes(id))
      assert.equal(new Set(links.map(filename)).size, links.length)
      if (id) assert(links.includes(0))
      for (const dest of links) reached.add(dest)
    }
    assert.equal(reached.size,pages.length)
  }
})

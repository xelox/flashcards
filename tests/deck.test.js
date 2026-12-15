const {test} = require('node:test')
const assert = require('node:assert/strict')
const {draw, rate} = require('../app/src/main/assets/deck')

test('score updates and limits', () => {
  assert.equal(rate(4, false), 6)
  assert.equal(rate(4, true), 3)
  assert.equal(rate(1, true), 1)
  assert.equal(rate(19, false), 20)
})
test('weighted draws and repeat discount', () => {
  const cards = [{id:1,score:8}, {id:2,score:2}]
  const hits = previous => Array.from({length:1000}, (_, i) =>
    draw(cards, previous, () => (i + 0.5)/1000)).filter(card => card.id === 1).length
  assert.equal(hits(), 800)
  assert.equal(hits(1), 375)
  assert.equal(draw([]), undefined)
  assert.equal(draw([cards[0]], 1), cards[0])
})

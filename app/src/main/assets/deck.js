function rate(score, knew) {
  return Math.max(1, Math.min(20, score + (knew ? -1 : 2)))
}

function draw(cards, previous, random = Math.random) {
  if (cards.length < 2) return cards[0]
  // Give the last card a short cooldown while retaining weighted choice in small decks.
  const weight = card => card.score * (card.id === previous ? 0.15 : 1)
  let ticket = random() * cards.reduce((sum, card) => sum + weight(card), 0)
  return cards.find(card => (ticket -= weight(card)) < 0) || cards[cards.length - 1]
}

if (typeof module !== 'undefined') module.exports = {rate, draw}

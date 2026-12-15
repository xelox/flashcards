const el = id => document.getElementById(id)
const key = 'recall.v1'
let cards = [], current, editing, flipped = false, library = false, reviews = 0

function save(next) {
  try {
    localStorage.setItem(key, JSON.stringify(next))
    cards = next
    el('error').hidden = true
    return true
  } catch {
    el('editor').close()
    el('error').hidden = false
    return false
  }
}

function showCard() {
  el('side').textContent = flipped ? 'Answer' : 'Question'
  const copy = el('copy')
  copy.textContent = flipped ? current.answer : current.question
  copy.classList.toggle('long', copy.textContent.length > 110)
  copy.scrollTop = 0
  el('hint').textContent = flipped ? 'Tap for question' : 'Tap to reveal answer'
  el('card').classList.toggle('back', flipped)
  el('actions').hidden = !flipped
  el('note').hidden = flipped
}

function render() {
  el('study').setAttribute('aria-pressed', !library)
  el('library').setAttribute('aria-pressed', library)
  el('count').textContent = cards.length
  el('empty').hidden = !!cards.length
  el('collection').hidden = !library || !cards.length
  el('practice').hidden = library || !cards.length
  el('reviews').textContent = reviews + ' reviewed this session'
  if (library) {
    el('list').replaceChildren(...cards.map(card => {
      const row = document.createElement('button')
      const score = document.createElement('small')
      row.textContent = card.question
      score.textContent = 'Score ' + card.score
      row.append(score)
      row.onclick = () => openEditor(card)
      return row
    }))
  } else if (current) showCard()
}

function openEditor(card) {
  editing = card
  el('heading').textContent = card ? 'Edit card' : 'Add card'
  el('question').value = card?.question ?? ''
  el('answer').value = card?.answer ?? ''
  el('remove').hidden = !card
  el('keep').click()
  el('editor').showModal()
  el('question').focus()
}

function commit(next, preferred) {
  if (!save(next)) return
  current = preferred || cards.find(card => card.id === current?.id) || draw(cards)
  flipped = false
  el('editor').close()
  render()
}

el('form').onsubmit = event => {
  event.preventDefault()
  const question = el('question').value.trim()
  const answer = el('answer').value.trim()
  if (!question || !answer) {
    const field = el(question ? 'answer' : 'question')
    field.setCustomValidity('Enter some text.')
    field.reportValidity()
    field.setCustomValidity('')
    return
  }
  const card = {...(editing || {id: (cards[0]?.id ?? 0) + 1, score: 4}), question, answer}
  if (editing) commit(cards.map(item => item === editing ? card : item))
  else commit([card, ...cards], card)
}

el('keep').onclick = () => {
  el('confirm').hidden = true
  el('form').hidden = false
}
el('remove').onclick = () => {
  el('form').hidden = true
  el('confirm').hidden = false
}
el('destroy').onclick = () => commit(cards.filter(card => card !== editing))
document.querySelector('#form .cancel').onclick = () => el('editor').close()
el('add').onclick = el('first').onclick = () => openEditor()
el('edit').onclick = () => openEditor(current)
el('study').onclick = () => { library = false; render() }
el('library').onclick = () => { library = true; render() }
el('card').onclick = () => {
  flipped = !flipped
  showCard()
  if (matchMedia('(prefers-reduced-motion: no-preference)').matches) {
    el('card').animate([{transform:'rotateY(85deg)'}, {transform:'rotateY(0)'}], 180)
  }
}

function review(knew) {
  if (!flipped) return
  const updated = {...current, score:rate(current.score, knew)}
  if (!save(cards.map(card => card === current ? updated : card))) return
  reviews++
  current = draw(cards, current.id)
  flipped = false
  render()
}
el('miss').onclick = () => review(false)
el('know').onclick = () => review(true)

window.handleBack = () => {
  if (el('editor').open) {
    if (el('confirm').hidden) el('editor').close()
    else el('keep').click()
  } else if (library) el('study').click()
  else if (flipped) el('card').click()
  else return false
  return true
}

try {
  cards = JSON.parse(localStorage.getItem(key) || '[]')
  current = draw(cards)
  render()
} catch {
  el('error').hidden = false
  el('add').disabled = true
}

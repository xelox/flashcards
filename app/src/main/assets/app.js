const el = id => document.getElementById(id)
const key = 'recall.v1'
let cards = [], current, editing, flipped = false, reviews = 0

let categories = ['Study', 'Personal'], active = 'Study', theme = 'system'
let preferences = {large:false, animate:true}
const deck = () => cards.filter(card => card.category === active)

function save(next, names = categories, selected = active, mode = theme, prefs = preferences) {
  try {
    localStorage.setItem(key, JSON.stringify({cards:next, categories:names, active:selected, theme:mode, preferences:prefs}))
    cards = next
    categories = names
    active = selected
    theme = mode
    preferences = prefs
    el('error').hidden = true
    return true
  } catch {
    el('editor').close()
    el('creator').close()
    el('settings').close()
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

function setCategoryButton(button, name) {
  button.value = button.textContent = name
  button.setAttribute('aria-label', 'Category: ' + name)
}

function openPicker(target) {
  const browsing = target === el('category')
  el('management').hidden = !browsing
  const names = target === el('moveTo') ? categories.filter(name => name !== active) : categories
  const counts = new Map()
  for (const card of cards) counts.set(card.category, (counts.get(card.category) || 0) + 1)
  el('options').replaceChildren(...names.map(name => {
    const option = document.createElement('button')
    option.textContent = name
    option.setAttribute('aria-pressed', name === target.value)
    const count = document.createElement('span')
    count.textContent = counts.get(name) || 0
    option.append(count)
    option.onclick = () => {
      el('picker').close()
      if (!browsing) setCategoryButton(target, name)
      else if (active !== name) selectCategory(name)
    }
    return option
  }))
  el('picker').showModal()
  el('options').scrollTop = 0
}
for (const id of ['category', 'destination', 'moveTo']) {
  el(id).onclick = () => openPicker(el(id))
}
el('closePicker').onclick = () => el('picker').close()

function selectCategory(name, names = categories, next = cards) {
  if (save(next, names, name)) {
    current = draw(deck())
    flipped = false
    el('creator').close()
    render()
  }
  setCategoryButton(el('category'), active)
}

let renaming = false
function openCategory(rename) {
  el('picker').close()
  renaming = rename
  el('categoryForm').hidden = false
  el('categoryConfirm').hidden = true
  el('categoryTitle').textContent = rename ? 'Edit category' : 'New category'
  el('saveCategory').textContent = rename ? 'Rename' : 'Create'
  el('removeCategory').hidden = !rename || categories.length === 1
  el('lastCategory').hidden = !rename || categories.length > 1
  el('categoryName').value = rename ? active : ''
  el('creator').showModal()
  el('categoryName').focus()
}
el('create').onclick = () => openCategory(false)
el('manage').onclick = () => openCategory(true)

function moveActiveCards(name) {
  return cards.map(card => card.category === active ? {...card, category:name} : card)
}

el('removeCategory').onclick = () => {
  const others = categories.filter(name => name !== active)
  const count = deck().length
  el('deleteTitle').textContent = 'Delete “' + active + '”?'
  el('moveLabel').hidden = !count
  el('moveText').textContent = 'Move ' + count + (count === 1 ? ' card to' : ' cards to')
  setCategoryButton(el('moveTo'), others[0])
  el('categoryForm').hidden = true
  el('categoryConfirm').hidden = false
  el('keepCategory').focus()
}
el('keepCategory').onclick = () => {
  el('categoryConfirm').hidden = true
  el('categoryForm').hidden = false
  el('removeCategory').focus()
}
el('deleteCategory').onclick = () => {
  const others = categories.filter(name => name !== active)
  const destination = el('moveTo').value
  if (others.includes(destination)) selectCategory(destination, others, moveActiveCards(destination))
}
el('cancelCategory').onclick = () => el('creator').close()
el('categoryForm').onsubmit = event => {
  event.preventDefault()
  const field = el('categoryName')
  const name = field.value.trim()
  if (!name || categories.some(item => (!renaming || item !== active) && item.toLowerCase() === name.toLowerCase())) {
    field.setCustomValidity(name ? 'This category already exists.' : 'Enter a category name.')
    field.reportValidity()
    field.setCustomValidity('')
    return
  }
  if (renaming) {
    const names = categories.map(item => item === active ? name : item)
    selectCategory(name, names, moveActiveCards(name))
  } else selectCategory(name, [...categories, name])
}

const darkMode = matchMedia('(prefers-color-scheme: dark)')
function applyTheme() {
  const dark = theme === 'system' ? (window.Android?.isNight() ?? darkMode.matches) : theme === 'dark'
  el('page').classList.toggle('dark', dark)
  window.Android?.setDark(dark)
  for (const mode of modes) el(mode).setAttribute('aria-pressed', mode === theme)
  el('page').classList.toggle('large', preferences.large)
  for (const id of ['large', 'animate']) el(id).checked = preferences[id]
}
const modes = ['system', 'light', 'dark']
darkMode.onchange = applyTheme
el('settingsButton').onclick = () => el('settings').showModal()
el('done').onclick = () => el('settings').close()
for (const mode of modes) {
  el(mode).onclick = () => {
    save(cards, categories, active, mode)
    applyTheme()
  }
}
for (const id of ['large', 'animate']) {
  el(id).onchange = () => {
    save(cards, categories, active, theme, {...preferences, [id]:el(id).checked})
    applyTheme()
  }
}

function render() {
  const visible = deck()
  el('count').textContent = visible.length
  el('empty').hidden = !!visible.length
  el('collection').hidden = !visible.length
  el('practice').hidden = !visible.length
  el('reviews').textContent = reviews + ' reviewed this session'
  if (current) showCard()
  if (el('collection').open) {
    el('list').replaceChildren(...visible.map(card => {
      const row = document.createElement('button')
      const score = document.createElement('small')
      row.textContent = card.question
      score.textContent = 'Score ' + card.score
      row.append(score)
      row.onclick = () => openEditor(card)
      return row
    }))
  }
}

function openEditor(card) {
  setCategoryButton(el('destination'), card?.category ?? active)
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
  const visible = deck()
  current = visible.includes(preferred) ? preferred : visible.find(card => card.id === current?.id) || draw(visible)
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
  const card = {...(editing || {id: (cards[0]?.id ?? 0) + 1, score: 4}), question, answer, category:el('destination').value}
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
el('collection').ontoggle = () => { if (el('collection').open) render() }
el('card').onclick = () => {
  flipped = !flipped
  showCard()
  if (preferences.animate && matchMedia('(prefers-reduced-motion: no-preference)').matches) {
    el('card').animate([{transform:'rotateY(85deg)'}, {transform:'rotateY(0)'}], 180)
  }
}

function review(knew) {
  if (!flipped) return
  const updated = {...current, score:rate(current.score, knew)}
  if (!save(cards.map(card => card === current ? updated : card))) return
  reviews++
  current = draw(deck(), current.id)
  flipped = false
  render()
}
el('miss').onclick = () => review(false)
el('know').onclick = () => review(true)

window.handleBack = () => {
  if (el('picker').open) el('picker').close()
  else if (el('settings').open) el('settings').close()
  else if (el('creator').open) {
    if (el('categoryConfirm').hidden) el('creator').close()
    else el('keepCategory').click()
  }
  else if (el('editor').open) {
    if (el('confirm').hidden) el('editor').close()
    else el('keep').click()
  } else if (el('collection').open) el('collection').open = false
  else if (flipped) el('card').click()
  else return false
  return true
}

try {
  const stored = JSON.parse(localStorage.getItem(key) || '[]')
  if (Array.isArray(stored)) {
    cards = stored.map(card => ({category:active, ...card}))
    categories = [...new Set([...categories, ...cards.map(card => card.category)])]
  } else {
    ({cards, categories, active, theme} = stored)
    preferences = {...preferences, ...stored.preferences}
  }
  applyTheme()
  setCategoryButton(el('category'), active)
  current = draw(deck())
  render()
} catch {
  el('error').hidden = false
  for (const id of ['add', 'create', 'manage', 'category', 'settingsButton']) el(id).disabled = true
}

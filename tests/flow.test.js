const {test} = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const read = file => fs.readFileSync('app/src/main/assets/' + file, 'utf8')

function element() {
  return {
    classList:{toggle(name, enabled) { this[name] = enabled }}, setAttribute(key, value) { this[key] = value }, focus() {},
    click() { this.onclick() },
    close() { this.open = false },
    showModal() { this.open = true },
    append(child) { this.child = child },
    replaceChildren(...rows) { this.rows = rows }
  }
}

function launch(localStorage) {
  const ui = Object.fromEntries([...read('index.html').matchAll(/id="(\w+)"/g)]
    .map(match => [match[1], element()]))
  const document = {getElementById:id => ui[id], createElement:element, querySelector:element}
  vm.runInNewContext(read('app.js'), {
    document, window:{}, localStorage, matchMedia:() => ({matches:false}),
    ...require('../app/src/main/assets/deck')
  })
  ui.browse = () => {
    ui.collection.open = true
    ui.collection.ontoggle()
  }
  ui.choose = (button, name) => {
    button.click()
    ui.options.rows.find(row => row.textContent === name).click()
  }
  return ui
}

test('study, edit, reload and delete using simulated page controls', () => {
  const storage = {getItem(){return this.value}, setItem(key, value){this.value = value}}
  let ui = launch(storage)
  assert.equal(ui.empty.hidden, false)
  ui.first.click()
  ui.question.value = 'Capital of Italy?'
  ui.answer.value = 'Rome'
  const submit = () => ui.form.onsubmit({preventDefault(){}})
  submit()
  assert.equal(ui.copy.textContent, 'Capital of Italy?')
  assert.equal(ui.actions.hidden, true)
  ui.card.click()
  assert.equal(ui.copy.textContent, 'Rome')
  assert.equal(ui.actions.hidden, false)
  ui.miss.click()
  assert.equal(ui.actions.hidden, true)
  ui.card.click()
  ui.know.click()
  ui.edit.click()
  ui.question.value = 'Italy’s capital?'
  submit()
  ui = launch(storage)
  assert.equal(ui.copy.textContent, 'Italy’s capital?')
  ui.browse()
  assert.equal(ui.list.rows[0].child.textContent, 'Score 5')
  ui.list.rows[0].click()
  ui.remove.click()
  ui.keep.click()
  assert.equal(ui.form.hidden, false)
  ui.remove.click()
  ui.destroy.click()
  assert.equal(launch(storage).empty.hidden, false)
})

test('legacy cards retain scores across category moves and reloads', () => {
  const storage = {
    value:JSON.stringify([{id:1, question:'Q', answer:'A', score:9}]),
    getItem(){return this.value}, setItem(key, value){this.value = value}
  }
  let ui = launch(storage)
  assert.equal(ui.category.value, 'Study')
  ui.create.click()
  ui.categoryName.value = '  Languages  '
  ui.categoryForm.onsubmit({preventDefault(){}})
  assert.equal(ui.empty.hidden, false)
  ui.choose(ui.category, 'Study')
  ui.edit.click()
  ui.choose(ui.destination, 'Languages')
  ui.form.onsubmit({preventDefault(){}})
  assert.equal(ui.empty.hidden, false)
  ui.choose(ui.category, 'Languages')
  ui.card.click()
  ui.miss.click()
  ui = launch(storage)
  assert.equal(ui.category.value, 'Languages')
  assert.equal(ui.copy.textContent, 'Q')
  ui.browse()
  assert.equal(ui.list.rows[0].child.textContent, 'Score 11')
  ui.choose(ui.category, 'Personal')
  assert.equal(ui.list.rows.length, 0)
})

test('theme defaults to system and persists overrides', () => {
  const storage = {getItem(){return this.value}, setItem(key, value){this.value = value}}
  let ui = launch(storage)
  assert.equal(ui.system['aria-pressed'], true)
  for (const mode of ['dark', 'light', 'system']) {
    ui.settingsButton.click()
    ui[mode].click()
    ui.done.click()
    ui = launch(storage)
    assert.equal(ui[mode]['aria-pressed'], true)
    assert.equal(ui.page.classList.dark, mode === 'dark')
  }
})

test('rename and delete preserve cards and require a remaining category', () => {
  const storage = {
    value:JSON.stringify([{id:1, question:'Q', answer:'A', score:7}]),
    getItem(){return this.value}, setItem(key, value){this.value = value}
  }
  let ui = launch(storage)
  ui.manage.click()
  assert.equal(ui.categoryName.value, 'Study')
  ui.categoryName.value = 'Math'
  ui.categoryForm.onsubmit({preventDefault(){}})
  ui = launch(storage)
  assert.equal(ui.category.value, 'Math')
  assert.equal(ui.count.textContent, 1)
  ui.manage.click()
  ui.removeCategory.click()
  ui.keepCategory.click()
  assert.equal(ui.categoryForm.hidden, false)
  assert.equal(ui.category.value, 'Math')
  ui.removeCategory.click()
  assert.equal(ui.moveTo.value, 'Personal')
  ui.deleteCategory.click()
  ui = launch(storage)
  ui.category.click()
  assert.equal(ui.options.rows.length, 1)
  assert.equal(ui.category.value, 'Personal')
  ui.browse()
  assert.equal(ui.list.rows[0].child.textContent, 'Score 7')
  ui.manage.click()
  assert.equal(ui.removeCategory.hidden, true)
  assert.equal(ui.lastCategory.hidden, false)
})

test('practice preferences persist after closing settings', () => {
  const storage = {getItem(){return this.value}, setItem(key, value){this.value = value}}
  let ui = launch(storage)
  ui.settingsButton.click()
  ui.large.checked = true
  ui.large.onchange()
  ui.animate.checked = false
  ui.animate.onchange()
  ui.done.click()
  ui = launch(storage)
  assert.equal(ui.page.classList.large, true)
  assert.equal(ui.animate.checked, false)
})

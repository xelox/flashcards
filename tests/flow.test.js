const {test} = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const read = file => fs.readFileSync('app/src/main/assets/' + file, 'utf8')

function element() {
  return {
    classList:{toggle() {}}, setAttribute() {}, focus() {},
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
  ui.library.click()
  assert.equal(ui.list.rows[0].child.textContent, 'Score 5')
  ui.list.rows[0].click()
  ui.remove.click()
  ui.keep.click()
  assert.equal(ui.form.hidden, false)
  ui.remove.click()
  ui.destroy.click()
  assert.equal(launch(storage).empty.hidden, false)
})

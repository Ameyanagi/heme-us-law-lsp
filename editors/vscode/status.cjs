const { Disposable, env, LanguageStatusSeverity, window } = require('vscode')
const { State } = require('vscode-languageclient/node')

function reserved(doc) {
  return doc?.uri.path.toLowerCase().endsWith('.jplaw')
}

// The language selector can match a manually assigned mode on a
// reserved filename. Keep one item and reflect the current editor.
function trackStatus(client, item, locale = env.language) {
  const labels = locale.startsWith('ja') ? require('./package.nls.ja.json') : require('./package.nls.json')
  item.name = 'Heme US Law'
  let state = State.Starting
  function update() {
    const excluded = reserved(window.activeTextEditor?.document)
    const starting = state === State.Starting
    const active = state === State.Running
    const available = starting || active
    item.busy = !excluded && starting
    item.severity = excluded || available ? LanguageStatusSeverity.Information : LanguageStatusSeverity.Warning
    if (excluded) {
      item.text = labels['status.inactive']
      item.detail = labels['status.reserved']
      return
    }
    item.text = labels[starting ? 'status.starting' : active ? 'status.active' : 'status.stopped']
    item.detail = labels[available ? 'status.local' : 'status.unavailable']
  }
  update()
  return Disposable.from(window.onDidChangeActiveTextEditor(update), client.onDidChangeState(({ newState }) => {
    state = newState
    update()
  }))
}

module.exports = { reserved, trackStatus }

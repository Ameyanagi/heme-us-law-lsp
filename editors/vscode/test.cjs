const assert = require('node:assert/strict')
const fs = require('node:fs/promises')
const path = require('node:path')
const vscode = require('vscode')

async function open(file, language) {
  const doc = await vscode.workspace.openTextDocument(path.join(process.env.USLAWLS_TEST_FILES, file))
  assert.equal(doc.languageId, language)
  await vscode.window.showTextDocument(doc, { preview: false })
  return doc
}

function at(doc, fragment) {
  const offset = doc.getText().indexOf(fragment)
  assert.notEqual(offset, -1, `Missing ${fragment} in ${doc.fileName}`)
  return doc.positionAt(offset)
}

function ask(kind, doc, fragment) {
  const positions = fragment ? [at(doc, fragment)] : []
  return vscode.commands.executeCommand('vscode.execute' + kind + 'Provider', doc.uri, ...positions)
}

async function definition(doc, fragment, target, expected, offset = 0) {
  const point = doc.positionAt(doc.offsetAt(at(doc, fragment)) + offset)
  const matches = await vscode.commands.executeCommand('vscode.executeDefinitionProvider', doc.uri, point)
  assert.equal(matches.length, 1, fragment)
  const hit = matches[0]
  assert.equal((hit.targetUri || hit.uri).toString(), target.uri.toString())
  assert.equal(target.getText(hit.targetSelectionRange || hit.range), expected)
}

async function hover(doc, fragment, expected) {
  const hovers = await ask('Hover', doc, fragment)
  const hit = hovers.find(h => h.contents.some(item => item.value.replaceAll('&nbsp;', ' ').includes(expected)))
  assert.ok(hit, `No hover containing ${expected}. Got ${JSON.stringify(hovers.map(h => h.contents.map(item => item.value)))}`)
  assert.equal(doc.getText(hit.range), fragment)
}

async function references(doc, fragment, source, expected) {
  const matches = await ask('Reference', doc, fragment)
  assert.ok(matches.some(m => m.uri.toString() === source.uri.toString() &&
    source.getText(m.range) === expected), `Missing reference ${expected}`)
}

async function outline(doc, labels) {
  const symbols = (await ask('DocumentSymbol', doc)) ?? []
  assert.deepEqual(symbols.map(s => s.name), labels)
  assert.deepEqual(symbols.map(s => doc.getText(s.selectionRange)), labels)
}

async function diagnostics(doc, code, expected, ready = () => true) {
  for (let i = 0; i < 100; i++) {
    const items = vscode.languages.getDiagnostics(doc.uri).filter(d => d.source === 'heme-us-law')
    if (items.length === 0 && !code) return
    if (items.length === 1 && items[0].code === code &&
        (!expected || doc.getText(items[0].range) === expected) && ready(items[0])) return items[0]
    await new Promise(resolve => setTimeout(resolve, 75))
  }
  assert.fail(`Expected ${code || 'no diagnostics'} for ${doc.fileName}`)
}

async function replace(doc, text, replacement) {
  const start = at(doc, text)
  const end = doc.positionAt(doc.offsetAt(start) + text.length)
  const edit = new vscode.WorkspaceEdit()
  edit.replace(doc.uri, new vscode.Range(start, end), replacement)
  assert.ok(await vscode.workspace.applyEdit(edit))
}

async function append(doc, suffix) {
  const edit = new vscode.WorkspaceEdit()
  edit.insert(doc.uri, doc.positionAt(doc.getText().length), suffix)
  assert.ok(await vscode.workspace.applyEdit(edit))
}

// Apply the provider's exact edit inside VS Code and check the entire
// document, including the suffix after a cursor in the middle of a token.
async function complete(doc, before, after, expected, keep = '', insert = expected) {
  await append(doc, '\n🪐 ' + before + after)
  const original = doc.getText()
  const cursor = doc.positionAt(original.length - after.length)
  const result = await vscode.commands.executeCommand('vscode.executeCompletionItemProvider', doc.uri, cursor)
  const item = result.items.find(i => i.label === expected)
  assert.ok(item, `No completion for ${expected}`)
  const replaced = item.range?.replacing || item.range
  assert.equal(doc.getText(replaced), before + after.slice(0, after.length - keep.length))
  assert.equal(item.insertText, insert)
  const edit = new vscode.WorkspaceEdit()
  edit.replace(doc.uri, replaced, item.insertText)
  assert.ok(await vscode.workspace.applyEdit(edit))
  assert.equal(doc.getText(), original.slice(0, -before.length - after.length) + insert + keep)
}

const command = 'heme-us-law.openExample'
const files = ['observatory.uslaw', 'station.uslaw']
const labels = ['§ 101', '§ 102a–2']

function settings(doc) {
  const editor = vscode.workspace.getConfiguration('editor', doc)
  return {
    wrap: editor.get('wordWrap'),
    unicode: editor.get('unicodeHighlight')
  }
}

async function closeUntitled(doc) {
  assert.ok(doc.isUntitled)
  await vscode.window.showTextDocument(doc, { preview: false })
  await vscode.commands.executeCommand('workbench.action.revertAndCloseActiveEditor')
  for (let i = 0; i < 100 && !doc.isClosed; i++) await new Promise(resolve => setTimeout(resolve, 30))
  assert.ok(doc.isClosed, 'the temporary example must close')
}

async function checkCommands(extension) {
  const translations = async file => JSON.parse(await fs.readFile(path.join(extension.extensionPath, file), 'utf8'))
  const standard = await translations('package.nls.json')
  const japanese = await translations('package.nls.ja.json')
  assert.deepEqual(Object.keys(standard).sort(), Object.keys(japanese).sort())
  const { commands, languages } = extension.packageJSON.contributes
  assert.deepEqual(languages.map(l => l.id), ['uslaw'])
  assert.deepEqual(languages[0].extensions, ['.uslaw'])
  assert.deepEqual(commands.map(c => c.command), [command])
  assert.equal(commands[0].category, 'Heme US Law')
  const title = commands[0].title
  const label = typeof title === 'string' ? title : title.value
  assert.ok([standard['command.openExample'], japanese['command.openExample']].includes(label))
  assert.match(japanese['command.openExample'], /米国法典の例を開く/)
  assert.deepEqual((await fs.readdir(path.join(extension.extensionPath, 'examples'))).sort(), files)
  if (extension.extensionPath !== __dirname) {
    const names = (await fs.readdir(extension.extensionPath)).filter(name => name !== '.vsixmanifest')
    assert.deepEqual(names.sort(), [
      'LICENSE.txt', 'bin', 'examples', 'extension.cjs', 'node_modules', 'package.json', 'package.nls.ja.json',
      'package.nls.json', 'readme.md', 'status.cjs', 'uslaw-language-configuration.json'
    ].sort(), 'only extension runtime files and notices belong in a VSIX')
    assert.deepEqual(await fs.readdir(path.join(extension.extensionPath, 'bin')), ['heme-us-law-lsp'])
  }
}

async function jumpToBracket(doc, pair) {
  const editor = vscode.window.activeTextEditor
  const start = at(doc, pair)
  editor.selection = new vscode.Selection(start, start)
  await vscode.commands.executeCommand('editor.action.jumpToBracket')
  const end = doc.offsetAt(start) + pair.length
  for (let i = 0; i < 50; i++) {
    const cursor = doc.offsetAt(editor.selection.active)
    if (cursor === end || cursor === end - 1) return
    await new Promise(resolve => setTimeout(resolve, 20))
  }
  assert.fail(`Go to Bracket did not recognize ${pair}`)
}

async function tryExample(other) {
  const citation = '98 U.S.C. § 101'
  const heading = '§ 101'
  const word = '§ 102a-2(a)(1)'
  const texts = await Promise.all(files.map(name => fs.readFile(path.join(process.env.USLAWLS_TEST_FILES, name), 'utf8')))
  const before = new Set(vscode.workspace.textDocuments)
  await vscode.commands.executeCommand(command, other.uri)
  const created = vscode.workspace.textDocuments.filter(doc => doc.isUntitled && !before.has(doc))
  assert.equal(created.length, 2)
  for (const draft of created) {
    assert.equal(draft.languageId, 'uslaw')
    assert.ok(draft.isDirty)
  }
  const [source, target] = texts.map(text => created.find(doc => doc.getText() === text))
  assert.ok(source && target, 'open exact copies of both packaged samples')
  assert.equal(vscode.window.activeTextEditor?.document, source)
  await outline(source, labels)
  await definition(source, citation, target, heading)
  await hover(source, citation, 'Another open draft')
  await references(target, heading, source, citation)
  const point = at(source, word).translate(0, 3)
  assert.equal(source.getText(source.getWordRangeAtPosition(point)), word)
  await jumpToBracket(source, '(a)')
  const { wrap, unicode } = settings(source)
  assert.equal(wrap, 'on')
  assert.equal(unicode.invisibleCharacters, true)
  assert.equal(unicode.ambiguousCharacters, true)
  assert.notEqual(unicode.allowedCharacters['\u200b'], true)
  assert.equal(unicode.nonBasicASCII, settings(other).unicode.nonBasicASCII)
  for (const mark of '§–—‑“”‘’') assert.equal(unicode.allowedCharacters[mark], true, mark)
  await closeUntitled(target)
  assert.equal((await ask('Definition', source, citation)).length, 0)
  await hover(source, citation, 'Title 98')
  await diagnostics(source)
  await closeUntitled(source)
}

async function create(content) {
  const doc = await vscode.workspace.openTextDocument({ language: 'uslaw', content })
  await vscode.window.showTextDocument(doc, { preview: false })
  return doc
}

async function linkedDrafts() {
  const source = await create('Title 99\n§ 1. Star\n§ 2. Sky\nSee § 1.')
  const peer = await create('Title 99\n§1. Moon\n§2. Night')
  const notice = await diagnostics(source, 'ambiguous-heading', '§ 1')
  assert.equal(notice.severity, vscode.DiagnosticSeverity.Information)
  assert.match(notice.message, /2 section numbers/)
  assert.equal(notice.relatedInformation?.length, 1)
  const link = notice.relatedInformation[0]
  assert.match(link.message, /another open draft/)
  assert.equal(link.location.uri.toString(), peer.uri.toString())
  assert.equal(peer.getText(link.location.range), '§1')
  await hover(source, '§ 1', '2 matching headings')

  await replace(peer, '§1', 'A note.\n§  1')
  const moved = await diagnostics(source, 'ambiguous-heading', '§ 1',
    item => item.relatedInformation?.[0]?.location.range.start.line === 2)
  assert.equal(peer.getText(moved.relatedInformation[0].location.range), '§  1')
  await closeUntitled(peer)
  await diagnostics(source)
  await hover(source, '§ 1', 'This draft')
  await closeUntitled(source)
}

async function checkAuthority() {
  const target = await create('Title 98\n§ 101. Origin\n§ 102. Remote')
  const heading = '§102'
  const header = 'Title 99\n§102. Local\n'
  const citation = '§ 102'
  const detail = 'Remote'
  const leads = ['98 U.S.C. § 101 et seq. and ', '98 U.S.C. § 101 (Supp. V) and ', '98 U.S.C. § 101,\n']
  const rejected = 'Pub. L. 110-5,\n'
  let prefix = leads[0]
  const source = await create(header + prefix + citation + '. Stat text')
  const suggestions = async () => {
    const caret = at(source, citation).translate(0, citation.length - 1)
    const result = await vscode.commands.executeCommand('vscode.executeCompletionItemProvider', source.uri, caret)
    return result.items.filter(item => item.kind === vscode.CompletionItemKind.Reference)
  }
  for (const next of leads) {
    if (next !== prefix) await replace(source, prefix, next)
    prefix = next
    await definition(source, citation, target, citation)
    await references(target, citation, source, citation)
    await hover(source, citation, detail)
    const items = await suggestions()
    assert.ok(items.some(item => item.label === citation && item.detail === detail))
    assert.ok(items.every(item => item.label !== heading))
  }
  await replace(source, prefix, rejected)
  assert.equal((await ask('Definition', source, citation)).length, 0)
  assert.equal((await ask('Reference', source, citation)).length, 0)
  assert.equal((await suggestions()).length, 0)
  await outline(source, [heading])
  await diagnostics(source)

  await append(source, '\n42 C.F.R. § 101 and section 102 of this title.\n97 USC section 102 of title 98.\nSee § 102‐3.')
  for (const fragment of ['section 102 of this title', 'section 102 of title 98', '§ 102‐3']) {
    assert.equal((await ask('Definition', source, fragment)).length, 0)
    assert.equal((await ask('Reference', source, fragment)).length, 0)
  }
  await replace(source, '97 USC section 102', 'See section 102')
  await definition(source, 'section 102 of title 98', target, citation)
  await append(source, '\nSee § 102(a)(3) and § 101 of title 98.')
  await definition(source, '§ 102(a)(3)', target, citation)
  await references(target, citation, source, '§ 102(a)(3)')
  await hover(source, '§ 102(a)(3)', detail)
  await append(source, '\nSee § 102(b)\nfor details.')
  await definition(source, '§ 102(b)', source, heading)
  await replace(source, 'for details.', 'of title 98.')
  assert.equal((await ask('Definition', source, '§ 102(b)')).length, 0)
  await replace(source, '\nof title 98.', '\nfor details.')
  await definition(source, '§ 102(b)', source, heading)
  await append(source, '\nThe agency violated\n§ 102. The court agreed.')
  assert.equal((await ask('Definition', source, '§ 102. The court')).length, 0)
  await outline(source, [heading])
  await diagnostics(source)
  await closeUntitled(source)
  await closeUntitled(target)
}

async function tryLanguagePicker(plain) {
  await outline(plain, [])
  const text = plain.getText()
  const draft = await vscode.languages.setTextDocumentLanguage(plain, 'uslaw')
  await outline(draft, labels)
  const restored = await vscode.languages.setTextDocumentLanguage(draft, 'plaintext')
  await outline(restored, [])
  assert.equal(restored.getText(), text)
  assert.equal(await fs.readFile(restored.uri.fsPath, 'utf8'), text)

  const scratch = await vscode.workspace.openTextDocument({ language: 'plaintext', content: text })
  const typed = await vscode.languages.setTextDocumentLanguage(scratch, 'uslaw')
  await vscode.window.showTextDocument(typed, { preview: false })
  await outline(typed, labels)
  await append(typed, '\n§ 101. Repeated')
  await diagnostics(typed, 'duplicate-heading')
  await closeUntitled(typed)
}

async function switchModes(doc) {
  const original = doc.getText()
  doc = await vscode.languages.setTextDocumentLanguage(doc, 'uslaw')
  await vscode.window.showTextDocument(doc, { preview: false })
  await diagnostics(doc, 'duplicate-heading', '§ 31')
  await outline(doc, ['§ 31', '§ 31'])
  doc = await vscode.languages.setTextDocumentLanguage(doc, 'plaintext')
  await diagnostics(doc)
  await outline(doc, [])
  assert.equal(doc.getText(), original)
  if (doc.isUntitled) await closeUntitled(doc)
}

async function exampleSuite(plain) {
  const initial = settings(plain)
  await tryExample(plain)
  await checkAuthority()
  await linkedDrafts()
  assert.deepEqual(settings(plain), initial, 'the example command must leave plaintext settings unchanged')
  await tryLanguagePicker(plain)
  const repeated = await open('repeated.txt', 'plaintext')
  await switchModes(repeated)
  await switchModes(await vscode.workspace.openTextDocument({ language: 'plaintext', content: repeated.getText() }))
  const provider = vscode.workspace.registerTextDocumentContentProvider('law-test', {
    provideTextDocumentContent: () => 'Title 99\n§ 101. A virtual document'
  })
  try {
    const virtual = await vscode.workspace.openTextDocument(vscode.Uri.parse('law-test:/local.uslaw'))
    assert.equal(virtual.languageId, 'uslaw')
    await outline(virtual, [])
  } finally {
    provider.dispose()
  }
  assert.equal(vscode.workspace.isTrusted, false)
  console.log('Heme US Law passed the example command, authority changes, linked notices, language switching and scoped settings')
}

async function coldLaunch(extension, limits) {
  const file = name => path.resolve(process.env.USLAWLS_TEST_FILES, name)
  const active = () => vscode.window.activeTextEditor
  const tabs = () => vscode.window.tabGroups.activeTabGroup.tabs
    .filter(tab => tab.input instanceof vscode.TabInputText).map(tab => tab.input.uri.fsPath)
  const loaded = name => vscode.workspace.textDocuments.find(doc => doc.fileName === file(name))
  const source = file('observatory.uslaw')
  const target = file('station.uslaw')
  for (let i = 0; i < 150; i++) {
    if (extension.isActive && active()?.document.fileName === source &&
        active().selection.active.line === 3 && tabs().includes(target)) break
    await new Promise(resolve => setTimeout(resolve, 60))
  }
  assert.ok(extension.isActive)
  const doc = active().document
  assert.equal(doc.fileName, source)
  const point = at(doc, '98 U.S.C. § 101')
  assert.ok(active().selection.active.isEqual(point))
  assert.ok(tabs().includes(target))
  // Do not open or focus the target and do not retry the provider.
  const hits = await vscode.commands.executeCommand('vscode.executeDefinitionProvider', doc.uri, point)
  assert.equal(hits.length, 1, 'first definition request should find the already-open station tab')
  const hit = hits[0]
  assert.equal((hit.targetUri || hit.uri).fsPath, target)
  assert.equal(loaded('station.uslaw').getText(hit.targetSelectionRange || hit.range), '§ 101')
  assert.equal(active().document, doc)
  assert.ok(active().selection.active.isEqual(point))
  assert.equal(loaded('unopened.uslaw'), undefined)
  if (limits) {
    assert.ok(loaded('extra1.uslaw'), 'a missing companion must not prevent another tab loading')
    for (const name of ['notes.txt', 'other.jplaw', 'large.uslaw', '../outside.uslaw', 'missing.uslaw', 'extra8.uslaw']) {
      assert.ok(tabs().includes(file(name)), name)
      assert.equal(loaded(name), undefined, name + ' must remain unloaded')
    }
  } else {
    assert.deepEqual(tabs().sort(), [source, target].sort())
  }
  console.log('Heme US Law passed cold launch and first definition' + (limits ? ' with mixed tabs' : ''))
}

// The public VS Code API cannot enumerate language status items. Bind
// the shipped handler to a sink and switch actual documents and states.
async function checkStatus(extension, draft, reserved) {
  const installed = extension.extensionPath
  const { State } = require(require.resolve('vscode-languageclient/node', { paths: [installed] }))
  const { trackStatus } = require(path.join(installed, 'status.cjs'))
  for (const [locale, filename] of [['en-US', 'package.nls.json'], ['ja-JP', 'package.nls.ja.json']]) {
    const labels = require(path.join(installed, filename))
    const events = new vscode.EventEmitter()
    const item = {}
    await vscode.window.showTextDocument(draft, { preview: false })
    const binding = trackStatus({ state: State.Starting, onDidChangeState: events.event }, item, locale)
    try {
      assert.equal(item.busy, true)
      assert.equal(item.text, labels['status.starting'])
      events.fire({ newState: State.Running })
      assert.equal(item.busy, false)
      assert.equal(item.text, labels['status.active'])
      assert.equal(item.detail, labels['status.local'])
      await vscode.window.showTextDocument(reserved, { preview: false })
      assert.equal(item.text, labels['status.inactive'])
      assert.match(item.detail, /\.jplaw/)
      events.fire({ newState: State.StartFailed })
      assert.equal(item.text, labels['status.inactive'])
      await vscode.window.showTextDocument(draft, { preview: false })
      assert.equal(item.text, labels['status.stopped'])
      assert.equal(item.severity, vscode.LanguageStatusSeverity.Warning)
      events.fire({ newState: State.Running })
      assert.equal(item.text, labels['status.active'])
      assert.equal(item.severity, vscode.LanguageStatusSeverity.Information)
    } finally {
      binding.dispose()
      events.dispose()
    }
  }
}

exports.run = async function () {
  assert.equal(vscode.workspace.workspaceFolders?.[0].uri.fsPath, process.env.USLAWLS_TEST_FILES)
  assert.equal(vscode.workspace.isTrusted, false, 'exercise the extension in Restricted Mode')
  const ext = vscode.extensions.getExtension('ameyanagi.heme-us-law')
  assert.ok(ext, 'the isolated profile must discover Heme US Law')
  assert.equal(ext.extensionPath, process.env.USLAWLS_TEST_EXTENSION)
  assert.equal(ext.packageJSON.capabilities?.untrustedWorkspaces?.supported, true)
  if (['launch', 'limits'].includes(process.env.USLAWLS_SUITE)) {
    await coldLaunch(ext, process.env.USLAWLS_SUITE === 'limits')
    return
  }
  const plain = await open('notes.txt', 'plaintext')
  const foreign = await open('other.jplaw', 'plaintext')
  await outline(plain, [])
  await outline(foreign, [])
  await diagnostics(foreign)
  assert.equal(ext.isActive, false)
  if (process.env.USLAWLS_SUITE === 'examples') {
    await checkCommands(ext)
    await exampleSuite(plain)
    assert.ok(ext.isActive)
    return
  }
  const us = await open('observatory.uslaw', 'uslaw')
  for (let i = 0; i < 100 && !ext.isActive; i++) {
    await new Promise(resolve => setTimeout(resolve, 75))
  }
  assert.ok(ext.isActive, 'Opening a .uslaw file should activate Heme US Law')
  const station = await open('station.uslaw', 'uslaw')
  await outline(foreign, [])
  await diagnostics(foreign)
  assert.equal((await ask('Definition', foreign, '§ 31')).length, 0)
  // A manual US mode override cannot claim a reserved filename.
  const conflicting = await vscode.languages.setTextDocumentLanguage(foreign, 'uslaw')
  await append(conflicting, '\nTitle 99\n§ 101. Local\nSee 98 USC § 101.')
  await outline(conflicting, [])
  await diagnostics(conflicting)
  assert.equal((await ask('Definition', conflicting, '98 USC § 101')).length, 0)
  await checkStatus(ext, us, conflicting)
  await vscode.languages.setTextDocumentLanguage(conflicting, 'plaintext')

  await definition(us, '§ 102a-2(a)(1)', us, '§ 102a–2')
  await definition(us, '98 U.S.C. § 101', station, '§ 101')
  await hover(us, '§ 102a-2(a)(1)', 'Moon maps')
  await references(us, '§ 102a–2', station, '99 U.S.C. 102a-2')
  await outline(us, ['§ 101', '§ 102a–2'])
  await definition(station, '99 U. S. C. § 101', us, '§ 101')
  assert.equal((await ask('Definition', station, '§ 101 stays')).length, 0)

  await replace(station, 'Title 98', 'Title 99')
  await diagnostics(station, 'ambiguous-heading')
  const conflict = await diagnostics(us, 'ambiguous-heading')
  assert.match(conflict.message, /1 section number /)
  assert.equal(conflict.relatedInformation[0].location.uri.toString(), station.uri.toString())
  await replace(station, 'Title 99', 'Title 98')
  await diagnostics(us)
  await diagnostics(station)
  await definition(us, '98 U.S.C. § 101', station, '§ 101')

  await append(us, '\n§ 102a-2. Repeated\n')
  const warning = await diagnostics(us, 'duplicate-heading')
  assert.equal(warning.severity, vscode.DiagnosticSeverity.Warning)
  assert.match(warning.message, /Duplicate/)
  assert.equal(us.getText(warning.range), '§ 102a-2')
  assert.equal(warning.relatedInformation?.length, 1)
  const earlier = warning.relatedInformation[0].location
  assert.equal(earlier.uri.toString(), us.uri.toString())
  assert.equal(us.getText(earlier.range), '§ 102a–2')
  await replace(us, '§ 102a-2. Repeated', '')
  await diagnostics(us)
  await outline(us, labels)
  await complete(us, '§ 10', '', '§ 102a–2')
  await complete(us, '§ 1', '01(a)(2).', '§ 102a–2', '(a)(2).')
  await complete(us, '§ 102a-', '. See the map.', '§ 102a–2', '. See the map.')
  await complete(us, '§ ', ' of title 98.', '§ 101', ' of title 98.')
  await complete(us, '§ ', 'of title 98.', '§ 101', 'of title 98.', '§ 101 ')
  await complete(us, '§ ', 'and § 101.', '§ 102a–2', 'and § 101.', '§ 102a–2 ')
  await complete(us, '§ ', 'for details.', '§ 101', 'for details.', '§ 101 ')

  await append(us, '\nSee 98 U.S.C. § 101 and § 101(b).\nSee 98 U.S.C.\n§ 101(c).')
  await definition(us, '§ 101(b)', station, '§ 101', '§ 101(b)'.length)
  await definition(us, '§ 101(c)', station, '§ 101')
  await replace(us, 'See 98 U.S.C.\n', 'See 42 C.F.R.\n')
  assert.equal((await ask('Definition', us, '§ 101(c)')).length, 0)
  await replace(us, 'See 42 C.F.R.\n', 'The rule is stated in\n')
  await definition(us, '§ 101(c)', us, '§ 101')
  await outline(us, ['§ 101', '§ 102a–2'])

  assert.equal(vscode.workspace.isTrusted, false)
  console.log('Heme US Law passed cross-title navigation, outline, completion and live diagnostics in Restricted Mode')
}

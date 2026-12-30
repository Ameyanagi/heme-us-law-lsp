const { readFile } = require('node:fs/promises')
const path = require('node:path')
const vscode = require('vscode')
const { LanguageClient, RevealOutputChannelOn, State, TransportKind } = require('vscode-languageclient/node')

const messages = vscode.env.language.startsWith('ja') ? require('./package.nls.ja.json') : require('./package.nls.json')
const documentSelector = [
  { language: 'uslaw', scheme: 'file' },
  { language: 'uslaw', scheme: 'untitled' }
]

function reserved(doc) {
  return doc.uri.path.toLowerCase().endsWith('.jplaw')
}

// VS Code can restore a tab without creating its TextDocument until focus.
// Prime a bounded number of already-open file tabs, never a directory.
async function primeTabs() {
  const { window, workspace } = vscode
  const source = window.activeTextEditor?.document
  const local = uri => uri.scheme === 'file' && !uri.authority && !uri.query && !uri.fragment
  if (source?.languageId !== 'uslaw' || reserved(source) || !local(source.uri)) return
  const folder = uri => workspace.getWorkspaceFolder(uri)?.uri.toString()
  const root = folder(source.uri)
  if (!root) return
  const group = window.tabGroups.activeTabGroup
  const seen = new Set(workspace.textDocuments.map(doc => doc.uri.toString()))
  const pending = []
  let priming = true
  async function load(tab, uri) {
    const { type, size } = await workspace.fs.stat(uri)
    if (type !== vscode.FileType.File || size > 1024 * 1024 || !priming || source.isClosed) return
    if (!group.tabs.includes(tab) || tab.input?.uri?.toString() !== uri.toString()) return
    // Let VS Code choose the mode. Only uslaw documents are synchronized.
    await workspace.openTextDocument(uri)
  }
  for (const tab of group.tabs) {
    if (!(tab.input instanceof vscode.TabInputText)) continue
    const { uri } = tab.input
    if (!local(uri) || !uri.path.endsWith('.uslaw')) continue
    if (seen.has(uri.toString()) || folder(uri) !== root) continue
    if (workspace.asRelativePath(uri, false).split(path.sep).some(part => part.startsWith('.'))) continue
    seen.add(uri.toString())
    pending.push(load(tab, uri))
    if (pending.length === 8) break
  }
  // Missing files and slow mounts must not prevent startup.
  if (!pending.length) return
  let timer
  const limit = new Promise(resolve => { timer = setTimeout(resolve, 300) })
  await Promise.race([Promise.allSettled(pending), limit])
  clearTimeout(timer)
  priming = false
}

// An explicit language choice is useful on neutral filenames. Avoid
// synchronizing a draft whose suffix belongs to another product.
async function syncDraft(event, next) {
  const doc = event.document || event
  if (!reserved(doc)) await next(event)
}

// Read only the fixed bundled files. Open the target first and keep its
// tab open when bringing the referring draft into focus.
async function openPair() {
  const files = ['station.uslaw', 'observatory.uslaw']
  const texts = await Promise.all(files.map(name => readFile(path.join(__dirname, 'examples', name), 'utf8')))
  for (const content of texts) {
    const doc = await vscode.workspace.openTextDocument({ language: 'uslaw', content })
    await vscode.window.showTextDocument(doc, { preview: false })
  }
}

function showState(status, state) {
  const starting = state === State.Starting
  const active = state === State.Running
  const { Information, Warning } = vscode.LanguageStatusSeverity
  status.busy = starting
  status.severity = starting || active ? Information : Warning
  status.text = messages[starting ? 'status.starting' : active ? 'status.active' : 'status.stopped']
  status.detail = messages[starting || active ? 'status.local' : 'status.unavailable']
}

// Keep startup errors in Output and the scoped language status, including
// errors for which the client normally forces a separate notification.
class DraftClient extends LanguageClient {
  error(message, data) {
    super.error(message, data, false)
  }
}

let client

exports.activate = async function (context) {
  context.subscriptions.push(vscode.commands.registerCommand('heme-us-law.openExample', openPair))
  const status = vscode.languages.createLanguageStatusItem('heme-us-law', documentSelector)
  context.subscriptions.push(status)
  status.name = 'Heme US Law'
  showState(status, State.Starting)

  const command = path.join(__dirname, 'bin', 'heme-us-law-lsp')
  client = new DraftClient(
    'heme-us-law', 'Heme US Law',
    { command, transport: TransportKind.stdio, options: { cwd: path.dirname(command) } },
    {
      documentSelector,
      middleware: { didOpen: syncDraft, didChange: syncDraft, didClose: syncDraft },
      revealOutputChannelOn: RevealOutputChannelOn.Never,
      initializationFailedHandler: () => false
    }
  )
  context.subscriptions.push(client.onDidChangeState(({ newState }) => showState(status, newState)))
  // The language client synchronizes existing documents when it starts.
  await primeTabs()
  try {
    await client.start()
  } catch {
    showState(status, State.StartFailed)
  }
}

exports.deactivate = () => client?.needsStop() ? client.stop() : undefined

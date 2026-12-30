const { readFile } = require('node:fs/promises')
const path = require('node:path')
const vscode = require('vscode')
const { LanguageClient, RevealOutputChannelOn, State, TransportKind } = require('vscode-languageclient/node')

const messages = vscode.env.language.startsWith('ja') ? require('./package.nls.ja.json') : require('./package.nls.json')
const documentSelector = [
  { language: 'uslaw', scheme: 'file' },
  { language: 'uslaw', scheme: 'untitled' }
]

// An explicit language choice is useful on neutral filenames. Avoid
// synchronizing a draft whose suffix belongs to another product.
async function syncDraft(event, next) {
  const doc = event.document || event
  if (!doc.uri.path.toLowerCase().endsWith('.jplaw')) await next(event)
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
  try {
    await client.start()
  } catch {
    showState(status, State.StartFailed)
  }
}

exports.deactivate = () => client?.needsStop() ? client.stop() : undefined

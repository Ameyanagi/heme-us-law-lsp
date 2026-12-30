const { readFile } = require('node:fs/promises')
const path = require('node:path')
const vscode = require('vscode')
const { LanguageClient, RevealOutputChannelOn, TransportKind } = require('vscode-languageclient/node')
const { reserved, trackStatus } = require('./status.cjs')
const { restoreTabs } = require('./tabs.cjs')

const documentSelector = [
  { language: 'uslaw', scheme: 'file' },
  { language: 'uslaw', scheme: 'untitled' }
]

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
  const tabs = restoreTabs(context)
  const status = vscode.languages.createLanguageStatusItem('heme-us-law', documentSelector)

  const command = path.join(__dirname, 'bin', 'heme-us-law-lsp')
  client = new DraftClient(
    'heme-us-law', 'Heme US Law',
    { command, transport: TransportKind.stdio, options: { cwd: path.dirname(command) } },
    {
      documentSelector,
      middleware: { ...tabs.middleware, didOpen: syncDraft, didChange: syncDraft, didClose: syncDraft },
      revealOutputChannelOn: RevealOutputChannelOn.Never,
      initializationFailedHandler: () => false
    }
  )
  context.subscriptions.push(status, trackStatus(client, status))
  // The language client synchronizes existing documents when it starts.
  await tabs.prepare()
  try {
    await client.start()
  } catch {
    // The status item and Output keep the startup failure visible.
  }
}

exports.deactivate = () => client?.needsStop() ? client.stop() : undefined

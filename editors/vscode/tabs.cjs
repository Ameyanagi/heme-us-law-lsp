const { lstat } = require('node:fs/promises')
const path = require('node:path')
const vscode = require('vscode')
const { reserved } = require('./status.cjs')

const local = uri => uri.scheme === 'file' && !uri.authority && !uri.query && !uri.fragment
const matchesTab = (tab, uri) => tab?.input instanceof vscode.TabInputText &&
  tab.input.uri.toString() === uri.toString()

// VS Code's stat on the leaf cannot tell if a directory on the way is a
// link. Check from the filesystem root, including the workspace's ancestors.
async function smallRegularFile(target, current) {
  let file = path.parse(target).root
  for (const part of target.slice(file.length).split(path.sep)) {
    if (!current() || !(await lstat(file)).isDirectory()) return false
    file = path.join(file, part)
  }
  if (!current()) return false
  const info = await lstat(file)
  return info.isFile() && info.size <= 1024 * 1024
}

// Restored tabs may lack a TextDocument until focus. Each editor group has
// a separate, finite budget per workspace folder, shared across refocuses.
function restoreTabs(context, { window, workspace } = vscode) {
  const folder = uri => workspace.getWorkspaceFolder(uri)?.uri
  const groups = new WeakMap()
  let active

  function sourceFor(group) {
    const source = window.activeTextEditor?.document
    if (source?.languageId !== 'uslaw' || source.isClosed || reserved(source) || !local(source.uri)) return
    if (window.tabGroups.activeTabGroup === group && matchesTab(group.activeTab, source.uri)) return source
  }

  function prepare() {
    const group = window.tabGroups.activeTabGroup
    const source = sourceFor(group)
    if (!source) return
    const root = folder(source.uri)
    if (!root || !local(root)) return
    const key = root.toString()
    const inFolder = uri => folder(uri)?.toString() === key
    if (active?.source === source && active.group === group && active.key === key) return active.ready

    const projects = groups.get(group) ?? new Map()
    groups.set(group, projects)
    const project = projects.get(key) ?? { tried: new Set(), ready: undefined }
    projects.set(key, project)
    const loaded = new Set(workspace.textDocuments.map(doc => doc.uri.toString()))
    const pending = []
    let priming = true
    async function load(tab, uri) {
      // A rapid switch within the project can share this work. Check the
      // current source, group and tab again before every filesystem step.
      const current = () => {
        const focused = sourceFor(group)
        return priming && focused && inFolder(focused.uri) && inFolder(uri) &&
          group.tabs.includes(tab) && matchesTab(tab, uri)
      }
      const safe = await smallRegularFile(uri.fsPath, current)
      if (!current()) {
        // Focus changed before a read. Let the next visit try the tab.
        if (priming) project.tried.delete(uri.toString())
        return
      }
      if (!safe || workspace.textDocuments.some(doc => doc.uri.toString() === uri.toString())) return
      // Never assign a mode or change focus. The client selector decides
      // whether the resulting document belongs to this language.
      await workspace.openTextDocument(uri)
    }
    for (const tab of group.tabs) {
      if (project.tried.size >= 8) break
      if (!(tab.input instanceof vscode.TabInputText)) continue
      const { uri } = tab.input
      if (!local(uri) || !uri.path.endsWith('.uslaw') || !inFolder(uri)) continue
      if (loaded.has(uri.toString()) || project.tried.has(uri.toString())) continue
      // Do not interpret mixed separators or normalize away a hidden part.
      if (uri.path.includes('\\') || path.normalize(uri.fsPath) !== uri.fsPath) continue
      const relative = path.relative(root.fsPath, uri.fsPath)
      if (!relative || path.isAbsolute(relative) || relative.split(path.sep).some(part => part.startsWith('.'))) continue
      project.tried.add(uri.toString())
      pending.push(load(tab, uri))
    }
    if (pending.length) {
      let timer
      const limit = new Promise(resolve => { timer = setTimeout(resolve, 300) })
      const finished = Promise.allSettled([...pending, project.ready])
      project.ready = Promise.race([finished, limit]).finally(() => {
        clearTimeout(timer)
        priming = false
      })
    }
    active = { source, group, key, ready: project.ready }
    return project.ready
  }

  context.subscriptions.push(window.onDidChangeActiveTextEditor(() => {
    active = undefined
    prepare()
  }))
  context.subscriptions.push(workspace.onDidChangeWorkspaceFolders(() => { active = undefined }))
  // Tab restoration can also finish after focus settles. Invalidate only
  // this project's snapshot and defer any work to its next request.
  context.subscriptions.push(window.tabGroups.onDidChangeTabs(({ opened }) => {
    if (active && opened.some(tab => tab.group === active.group && tab.input instanceof vscode.TabInputText &&
      local(tab.input.uri) && tab.input.uri.path.endsWith('.uslaw') &&
      folder(tab.input.uri)?.toString() === active.key)) active = undefined
  }))

  // Focus and a provider request can arrive in the same turn. Join the
  // current batch before sending that request through the language client.
  async function afterTabs(document, ...args) {
    const next = args.pop()
    if (window.activeTextEditor?.document === document) await prepare()
    if (args.at(-1).isCancellationRequested || document.isClosed || reserved(document)) return undefined
    return next(document, ...args)
  }
  async function afterWorkspaceTabs(query, token, next) {
    await prepare()
    if (token.isCancellationRequested) return undefined
    return next(query, token)
  }
  return {
    prepare,
    middleware: {
      provideDefinition: afterTabs,
      provideReferences: afterTabs,
      provideHover: afterTabs,
      provideCompletionItem: afterTabs,
      prepareCallHierarchy: afterTabs,
      provideWorkspaceSymbols: afterWorkspaceTabs
    }
  }
}

module.exports = { restoreTabs }

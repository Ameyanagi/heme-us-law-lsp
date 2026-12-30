#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p .blood
profile=$(mktemp -d "$PWD/.blood/editor.XXXXXXXX")
cleanup_profile() {
  # Electron can finish a cache write just after the host exits.
  local status=$?
  if ! rm -rf -- "$profile" 2>/dev/null; then
    rm -rf -- "$profile" || echo "Could not completely remove the test profile." >&2
  fi
  exit "$status"
}
trap cleanup_profile EXIT
export XDG_STATE_HOME="$profile/state" XDG_CACHE_HOME="$profile/cache"
export MESA_SHADER_CACHE_DISABLE=true
export USLAWLS_TEST_FILES="$profile/examples"
cp -R examples "$USLAWLS_TEST_FILES"
cp examples/observatory.uslaw "$USLAWLS_TEST_FILES/notes.txt"
printf '§ 31. Moon\n§ 31. Repeat\n' >"$USLAWLS_TEST_FILES/repeated.txt"
cp "$USLAWLS_TEST_FILES/repeated.txt" "$USLAWLS_TEST_FILES/other.jplaw"
# Saved drafts must remain distinguishable from the unsaved example
# pair. Use different titles in each workspace folder.
mkdir -p "$USLAWLS_TEST_FILES/saved" "$profile/other" "$profile/external" "$USLAWLS_TEST_FILES/nested/.notes"
for draft in observatory station; do
  sed -e 's/99/97/g' -e 's/98/96/g' "examples/$draft.uslaw" >"$USLAWLS_TEST_FILES/saved/$draft.uslaw"
  sed -e 's/99/95/g' -e 's/98/94/g' "examples/$draft.uslaw" >"$profile/other/$draft.uslaw"
done
printf '%s\n' '{"folders":[{"path":"examples"},{"path":"other"}]}' >"$profile/both.code-workspace"
cp examples/station.uslaw "$USLAWLS_TEST_FILES/unopened.uslaw"
cp examples/station.uslaw "$USLAWLS_TEST_FILES/.station.uslaw"
cp examples/station.uslaw "$USLAWLS_TEST_FILES/nested/.notes/station.uslaw"
cp examples/station.uslaw "$USLAWLS_TEST_FILES/nested\\.notes\\station.uslaw"
cp examples/station.uslaw "$USLAWLS_TEST_FILES/nested\\station.uslaw"
cp examples/station.uslaw "$profile/external/station.uslaw"
ln -s station.uslaw "$USLAWLS_TEST_FILES/local-link.uslaw"
ln -s "$profile/external/station.uslaw" "$USLAWLS_TEST_FILES/external-link.uslaw"
ln -s "$profile/external" "$USLAWLS_TEST_FILES/linked"
ln -s "$profile/external" "$USLAWLS_TEST_FILES/nested/linked"
truncate -s 1048577 "$USLAWLS_TEST_FILES/large.uslaw"
cp examples/station.uslaw "$profile/outside.uslaw"
touch "$USLAWLS_TEST_FILES"/extra{1..8}.uslaw
cp -R "$USLAWLS_TEST_FILES" "$profile/original"
cp -R "$profile/other" "$profile/other-original"
# A terminal launched by VS Code inherits CLI hooks. Keep this test in its
# own profile, and run the Electron executable so Xvfb lives until exit.
unset ELECTRON_RUN_AS_NODE VSCODE_IPC_HOOK_CLI VSCODE_PORTABLE
if ! editor=$(command -v -- "${VSCODE_BIN:-code}"); then
  echo "VS Code not found. Set VSCODE_BIN to the Linux executable or its bin/code launcher." >&2
  exit 1
fi
editor=$(readlink -f -- "$editor")
if [[ "$editor" == */bin/code && -x "${editor%/bin/code}/code" ]]; then
  editor="${editor%/bin/code}/code"
fi
mkdir -p "$profile/user/User"
cat >"$profile/user-settings.json" <<'JSON'
{
  "chat.disableAIFeatures": true,
  "extensions.autoCheckUpdates": false,
  "extensions.autoUpdate": "off",
  "update.mode": "none",
  "telemetry.telemetryLevel": "off"
}
JSON
cp "$profile/user-settings.json" "$profile/user/User/settings.json"
extension="$PWD/editors/vscode"
driver="$extension"
if [[ "${1:-}" == --packaged ]]; then
  set -- dist/heme-us-law-linux-x64.vsix
fi
if [[ -n "${1:-}" ]]; then
  # Only the test driver is a development extension. Install the actual
  # VSIX separately so Restricted Mode remains enabled for the server.
  driver="$profile/driver"
  mkdir -p "$driver" "$profile/extensions"
  cat > "$driver/package.json" <<'EOF'
{
  "name": "heme-us-law-test-host",
  "publisher": "ameyanagi",
  "version": "0.0.0",
  "engines": { "vscode": "^1.91.0" }
}
EOF
  cli=$editor
  if [[ -x "$(dirname "$editor")/bin/code" ]]; then cli="$(dirname "$editor")/bin/code"; fi
  timeout 60s "${VSCODE_CLI:-$cli}" --user-data-dir="$profile/user" --extensions-dir="$profile/extensions" \
    --disable-telemetry --install-extension "$(readlink -f -- "$1")" </dev/null
  installed=("$profile"/extensions/ameyanagi.heme-us-law-*)
  test "${#installed[@]}" -eq 1
  extension="${installed[0]}"
  grep -Fq 'MIT OR Apache-2.0' "$extension/LICENSE.txt"
  test -x "$extension/bin/heme-us-law-lsp"
  cmp heme-us-law-lsp "$extension/bin/heme-us-law-lsp"
fi
export USLAWLS_TEST_EXTENSION="$extension"
display=()
if [[ -z "${DISPLAY:-}" && "$OSTYPE" == linux* ]]; then
  display=(xvfb-run -a)
fi
# Separate user data prevents a restored tab from activating the language
# client before we test each cold start.
for suite in launch limits guard resumeDraft resumeExample resumeApi resumeGroups resumeRemoved resumeRendered projects examples drafts; do
  export USLAWLS_SUITE="$suite"
  user="$profile/user-$suite"
  mkdir -p "$user/User"
  cp "$profile/user-settings.json" "$user/User/settings.json"
  targets=("$USLAWLS_TEST_FILES")
  if [[ "$suite" == launch || "$suite" == limits || "$suite" == guard ]]; then
    targets+=(--goto "$USLAWLS_TEST_FILES/observatory.uslaw:4:29" "$USLAWLS_TEST_FILES/station.uslaw")
  fi
  if [[ "$suite" == limits ]]; then
    targets+=("$USLAWLS_TEST_FILES/notes.txt" "$USLAWLS_TEST_FILES/other.jplaw"
              "$USLAWLS_TEST_FILES/large.uslaw" "$profile/outside.uslaw"
              "$USLAWLS_TEST_FILES/missing.uslaw" "$USLAWLS_TEST_FILES"/extra*.uslaw)
  fi
  if [[ "$suite" == guard ]]; then
    targets+=("$USLAWLS_TEST_FILES/.station.uslaw" "$USLAWLS_TEST_FILES/nested/.notes/station.uslaw"
              "$USLAWLS_TEST_FILES/nested\\.notes\\station.uslaw" "$USLAWLS_TEST_FILES/nested\\station.uslaw"
              "$USLAWLS_TEST_FILES/local-link.uslaw"
              "$USLAWLS_TEST_FILES/external-link.uslaw" "$USLAWLS_TEST_FILES/linked/station.uslaw"
              "$USLAWLS_TEST_FILES/nested/linked/station.uslaw")
  fi
  if [[ "$suite" == resume* ]]; then
    targets+=("$USLAWLS_TEST_FILES/notes.txt" "$USLAWLS_TEST_FILES/saved/observatory.uslaw"
              "$USLAWLS_TEST_FILES/saved/station.uslaw")
  fi
  if [[ "$suite" == projects ]]; then
    targets=("$profile/both.code-workspace" --goto "$USLAWLS_TEST_FILES/observatory.uslaw:4:29"
             "$USLAWLS_TEST_FILES/station.uslaw" "$profile/other/observatory.uslaw" "$profile/other/station.uslaw")
  fi
  if ! timeout 90s "${display[@]}" "$editor" \
    --user-data-dir="$user" --extensions-dir="$profile/extensions" \
    --disable-telemetry --disable-updates --disable-gpu --skip-welcome --skip-release-notes \
    --extensionDevelopmentPath="$driver" \
    --extensionTestsPath="$PWD/editors/vscode/test.cjs" \
    "${targets[@]}" </dev/null >"$profile/test.log" 2>&1; then
    tail -80 "$profile/test.log" >&2
    exit 1
  fi
  grep 'Heme US Law passed' "$profile/test.log" || {
    echo "VS Code exited without the $suite result. Check VSCODE_BIN ($editor)." >&2
    exit 1
  }
  cmp "$profile/user-settings.json" "$user/User/settings.json"
  diff --no-dereference -r "$profile/original" "$USLAWLS_TEST_FILES"
  diff --no-dereference -r "$profile/other-original" "$profile/other"
done

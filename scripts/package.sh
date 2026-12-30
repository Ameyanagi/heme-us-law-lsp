#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ "$(uname -s)-$(uname -m)" != Linux-x86_64 ]]; then
  echo "Build the Linux x64 extension on an x86-64 Linux host." >&2
  exit 1
fi
scripts/fetch.sh
blood build --frozen --release uslawls.main -o heme-us-law-lsp
install -Dm755 heme-us-law-lsp editors/vscode/bin/heme-us-law-lsp
install -Dm644 -t editors/vscode/examples examples/observatory.uslaw examples/station.uslaw
npm ci --prefix editors/vscode --include=dev --no-audit --no-fund --ignore-scripts
mkdir -p dist
# VS Code exposes this text in the extension details. Keep the two
# original-code licenses distinct from upstream notices.
license_file="$PWD/editors/vscode/LICENSE.txt"
if [[ -e "$license_file" ]]; then
  echo "A generated license file is already present" >&2
  exit 1
fi
trap 'rm -f "$license_file"' EXIT
{
  printf '%s\n\n' "SPDX-License-Identifier: MIT OR Apache-2.0" \
    "Original code is available under either of the following licenses, at your option."
  cat LICENSE-MIT LICENSE-APACHE
  printf '\n\n'
  cat THIRD-PARTY-NOTICES.md
} > "$license_file"
cd editors/vscode
node_modules/.bin/vsce package --target linux-x64 \
  --out ../../dist/heme-us-law-linux-x64.vsix

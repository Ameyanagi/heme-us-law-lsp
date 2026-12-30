#!/usr/bin/env bash
# Download the Linux x64 test editor only on the disposable GitHub runner.
set -euo pipefail
cd "${RUNNER_TEMP:?Missing runner temp directory}"
mkdir -p vscode
curl --proto '=https' --proto-redir '=https' --fail --silent --show-error \
  --location --retry 3 --max-time 240 --output vscode.tar.gz \
  https://update.code.visualstudio.com/1.151.1/linux-x64/stable
echo 'c1deb877948ed2fc6245ed022871e965c75111387ca7a379006008d5386e8255  vscode.tar.gz' | sha256sum --check
tar -xzf vscode.tar.gz --strip-components=1 -C vscode
printf 'VSCODE_BIN=%s/vscode/code\n' "$PWD" >> "$GITHUB_ENV"

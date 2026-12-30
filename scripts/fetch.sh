#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
# Blood needs a local receipt before it can fetch in frozen mode.
mkdir -p .blood
saved=$(mktemp .blood/lock.XXXXXXXX)
trap 'rm -f "$saved"' EXIT
cp package.lock "$saved"
blood pkg fetch
diff -u "$saved" package.lock
blood pkg fetch --frozen

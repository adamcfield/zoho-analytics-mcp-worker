#!/usr/bin/env bash
# The one definition of "this change is good". CI (ci.yml, deploy.yml) and the Claude Code Stop
# hook (scripts/stop-hook.sh) both run exactly this. Exit 0 = pass, exit 2 = fail.
# Do not weaken it to get a change through: it is a protected path (CODEOWNERS, .claude/settings.json).
set -u
cd "$(dirname "$0")/.."
fail=0
bad() { echo "✖ $*" >&2; fail=1; }
has_script() { node -e 'process.exit(require("./package.json").scripts?.[process.argv[1]]?0:1)' "$1"; }

[ -d node_modules ] || npm ci --no-audit --no-fund || { echo "✖ npm ci failed" >&2; exit 2; }

echo "▶ typecheck"; npm run -s typecheck || bad "typecheck failed"
if has_script lint; then echo "▶ lint"; npm run -s lint || bad "lint failed"; fi
echo "▶ tests"; npm test --silent || bad "tests failed"

# Test folders: this repo uses test/ or tests/ (or both).
tdirs=""; for d in test tests; do [ -d "$d" ] && tdirs="$tdirs $d"; done
# Base branch for the "tests not deleted" check: CHECK_BASE, else origin/HEAD, else origin/main.
base_ref="${CHECK_BASE:-$(git symbolic-ref -q --short refs/remotes/origin/HEAD 2>/dev/null || echo origin/main)}"

echo "▶ anti-tamper: no skipped, focused or todo tests"
hits=""
[ -z "$tdirs" ] || hits=$(grep -rnE '\b(describe|it|test)\.(only|skip|todo|fails)\b|\b(xit|xdescribe|xtest|fit|fdescribe)\(' $tdirs --include='*.ts' --include='*.mjs' 2>/dev/null || true)
[ -z "$hits" ] || { echo "$hits" >&2; bad "skipped/focused tests found (remove them, fix the code instead)"; }
grep -qE 'passWithNoTests|retry\s*:|bail\s*:\s*0' vitest.config.ts 2>/dev/null && bad "vitest.config.ts: passWithNoTests/retry are not allowed"

echo "▶ anti-tamper: tests not deleted or emptied (vs $base_ref)"
if [ -n "$tdirs" ] && git rev-parse -q --verify "$base_ref" >/dev/null 2>&1; then
  base=$(git merge-base "$base_ref" HEAD 2>/dev/null || echo "$base_ref")
  gone=$(git diff --diff-filter=D --name-only "$base" -- $tdirs 2>/dev/null | grep -E '\.test\.(ts|mjs)$' || true)
  if [ -n "$gone" ] && ! { [ "${CHECK_ALLOW_TEST_DELETE:-}" = 1 ] && [ -z "${CI:-}" ]; }; then
    echo "$gone" >&2; bad "test files deleted; the owner must approve (CHECK_ALLOW_TEST_DELETE=1 works locally only, never in CI)"
  fi
  drop=$(git diff --numstat "$base" -- $tdirs | grep -E '\.test\.(ts|mjs)$' | awk '$2>$1+25{print $3" (-"$2-$1" lines)"}')
  [ -z "$drop" ] || { echo "$drop" >&2; echo "! large test shrink: a reviewer must look at these" >&2; }
else
  echo "(no test folder or no base branch in this clone: delete check skipped)"
fi

if [ -f scripts/check.extra.sh ]; then echo "▶ repo-specific checks (scripts/check.extra.sh)"; bash scripts/check.extra.sh || bad "check.extra.sh failed"; fi

if [ "$fail" -ne 0 ]; then echo "CHECK FAILED" >&2; exit 2; fi
echo "CHECK OK"

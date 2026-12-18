#!/usr/bin/env bash
# Claude Code Stop hook: run scripts/check.sh before the agent may finish. If it fails, exit 2 so the
# failure goes back to the agent. Capped at 3 attempts per session so a stuck run still ends.
set -u
cd "${CLAUDE_PROJECT_DIR:-$(git rev-parse --show-toplevel)}" || exit 0
input=$(cat)
sid=$(printf '%s' "$input" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{console.log(JSON.parse(s).session_id||"x")}catch{console.log("x")}})')
key=$(printf '%s' "$PWD-$sid" | cksum | cut -d' ' -f1)
f="${TMPDIR:-/tmp}/check-retries-$key"

# nothing changed (no edits, no commits ahead of the base branch) -> nothing to check
base_ref="${CHECK_BASE:-$(git symbolic-ref -q --short refs/remotes/origin/HEAD 2>/dev/null || echo origin/main)}"
if [ -z "$(git status --porcelain)" ] && { ! git rev-parse -q --verify "$base_ref" >/dev/null || git diff --quiet "$base_ref"...HEAD; }; then exit 0; fi

if out=$(bash scripts/check.sh 2>&1); then rm -f "$f"; exit 0; fi
n=$(( $(cat "$f" 2>/dev/null || echo 0) + 1 )); echo "$n" > "$f"
if [ "$n" -ge 3 ]; then
  echo "scripts/check.sh still fails after 3 attempts. Stop and tell the user exactly what fails; do not weaken the checks." >&2
  printf '%s\n' "$out" | tail -40 >&2
  rm -f "$f"; exit 0
fi
printf 'scripts/check.sh FAILED (attempt %s of 3). Fix the code, not the tests or the check:\n' "$n" >&2
printf '%s\n' "$out" | tail -60 >&2
exit 2

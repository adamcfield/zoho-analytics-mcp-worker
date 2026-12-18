# What enforces the checks

| Layer | What it stops | Where |
|---|---|---|
| `scripts/check.sh` | typecheck, lint, tests, skipped/focused tests, deleted tests | CI job `check` (ci.yml) and deploy.yml |
| Stop hook | a Claude Code session finishing with a failing check (3 tries, then it must report) | `.claude/settings.json`, `scripts/stop-hook.sh` |
| Deny rules | a Claude Code session editing the check, the hook, the workflows, CODEOWNERS, vitest config | `.claude/settings.json` |
| CODEOWNERS | owner review on `test/`, the checks and CI | `.github/CODEOWNERS` |
| Branch protection | merging without green `check` and code-owner review | GitHub settings (needs GitHub Pro for private repos) |

Honest limits: deny rules stop the editor tools, not a determined shell command. CODEOWNERS and
required status checks are only enforced by GitHub once branch protection (or a ruleset) is on.
Settings: https://github.com/adamcfield/zoho-analytics-mcp-worker/settings/branches  (require status check `check`, require code-owner review, no bypass).

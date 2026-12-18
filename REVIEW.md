# REVIEW.md — what a reviewer (human or Claude) checks here

Evidence or it did not happen: every finding names `file:line` and the command or test that shows it.

**Failure (block the PR):**
- `bash scripts/check.sh` does not exit 0 (typecheck, lint where present, tests, anti-tamper).
- A test was deleted, skipped (`.skip`, `.only`, `.todo`), emptied or loosened to make a change pass.
- A change to `scripts/check.sh`, `scripts/stop-hook.sh`, `.github/`, `.claude/settings.json` or `vitest.config.ts` that was not asked for by Adam.
- A secret, key, token, ID number or customer value in code, logs, tests or fixtures; the rules in CLAUDE.md "never" lines are broken.
- Behaviour change without a test that fails before and passes after.
- Version, `package.json` and CHANGELOG out of step.

**Not failure:** style, naming, taste. List at most 5 nits, after the failures, each one line.

Say "no failures" plainly when there are none. Do not pad.

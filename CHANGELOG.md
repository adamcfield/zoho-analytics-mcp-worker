# Changelog

## 1.11.18 — 2026-12-17 — Zoho API 2.10: org header hint and org-level lists
- Errors 8083 (ZANALYTICS-ORGID missing) and 8084 (no such organization) now say how to set the org (zoho_get_orgs, then the org setting). Zoho made the header mandatory in API 2.10.
- The cross-org lists (`/workspaces`, `/dashboards`, `/recentviews`) stop after March 2027. They still work today; if one answers 404/410 the client uses the org-level replacement (`/orgs/workspaces`, `/orgs/dashboards`, `/orgs/recentitems`). `zoho_list_workspaces` passes an org-level answer through as is. Owned/shared lists have no replacement named by Zoho yet.

## 1.11.17 — 2026-12-17

- errorCode 7407 (invalid column) gets a hint: double-quote names exactly as zoho_describe_workspace lists them and qualify by table.

## 1.11.16 — 2026-12-17 — Explain Zoho error 8119 (view cannot be exported as json)

- **Docs.** `zoho_read_view_data` on a dashboard, chart or pivot gets errorCode 8119 ("Only 'PDF and HTML' are allowed"). The error now says the view is not a table and points to `zoho_describe_workspace`, a table or query table, or `zoho_query_data`. The tool description says tables and query tables only.

## 1.11.15 — 2026-12-15 — Default org lookup is cached and more patient

- **Fix.** With a shared credential and no org id, one slow or failed `/orgs` lookup (10 s limit) left a read call without the org header, and Zoho answered 8083 "Organization id is not present". The lookup now waits 20 s, may run 3 times per client, and its result is kept per credential for the life of the isolate.

## 1.11.14 — 2026-12-04 — Clear error for a very long SQL (520)

- **Fix.** `zoho_query_data` sends the SQL in a GET URL. A query with about 450 values in an IN list got a bare HTTP 520 from Zoho's edge. The tool now refuses a SQL over about 6,000 URL-encoded characters with a clear message (use a sub-query or JOIN, or split). A 520 from Zoho now carries the same hint.

## 1.11.13 — 2026-11-30 — Explain Zoho error 8132 (async export limit)

- **Docs.** Models started new export jobs while earlier ones still ran and got errorCode 8132 ("Async export limit reached") about 80 times in a day. The error text now adds a hint (finish polling the earlier jobs first), and the `zoho_query_data_async` text names 8132.
- `tests/surface.test.ts` checks the hint and the text.

## 1.11.12 — 2026-12-01 — Retry reads on rate limit 6045

- **Fix.** Zoho answers its request-rate limit (errorCode 6045) with HTTP 400, so the client never retried it: 343 failed calls seen on 01/12. A GET that gets 6045 now backs off and retries (up to `maxRetries`, 1 to 8 s apart). Writes are never retried. The model hint to wait 60 s stays for the case where the retries also fail.
## 1.11.10 — 2026-11-29 — Say it in zoho_get_query_job: rate limit 6045

- **Docs.** Models polled `zoho_get_query_job` in a tight loop and hit Zoho rate limit errorCode 6045 many times. The tool text now says: wait about 60 seconds after 6045, and poll every 10 to 15 seconds at most.
- `tests/surface.test.ts` checks the new text.

## 1.11.9 — 2026-11-29 — Explain Zoho rate-limit error 6045

- **Docs.** Zoho answers a request-rate limit with HTTP 400 and errorCode 6045. The client retries only 429 and 5xx, so models saw a plain failure and tried again at once. The error text now adds a hint: wait about 60 seconds and make fewer calls. The `zoho_query_data_async` text says the same.
- `tests/surface.test.ts` checks the new text and the hint.

## 1.11.8 — 2026-11-29 — Say that zoho_get_metadata needs exact names

- **Docs.** `zoho_get_metadata` returned 404 (errorCode 7103, "Workspace not found") for a wrong workspace name. The tool text and the argument text now say that the names must match exactly, and that `zoho_list_workspaces` and `zoho_list_views` give the real names.
- `tests/surface.test.ts` checks the new text.

## 1.11.7 — 2026-11-29 — Name the required view_id argument of zoho_get_view_details

- **Docs.** A model called `zoho_get_view_details` without `view_id` (Zod error "expected string, received undefined"). The tool text and the argument text now say that `view_id` is required, that it is an id and not a name, and that `zoho_list_views` or `zoho_describe_workspace` give the id. `zoho_get_metadata` is named for the case when only names are known.
- `tests/surface.test.ts` checks the new text.

## 1.11.6 — 2026-11-29 — Name the id argument of zoho_get_query_table

- **Docs.** Models called `zoho_get_query_table` without `query_table_id` (Zod error "expected string, received undefined"). Most other tools use `view_id`. The tool text and the argument text now say the name is `query_table_id` and that `zoho_list_views` with view_types `['Query Table']` gives the id.
- `tests/surface.test.ts` checks the new text.

## 1.11.5 — 2026-11-29 — Retry the default-organization lookup after a failure

- **Fix.** Since 1.11.1, a read call with no `ZOHO_ORG_ID` looks up the default organization once. The client marked the lookup as done before it ran. One failed lookup (network error, 5xx, empty list) left the client with no organization for its whole life, and every read then failed with error 8083 ("Organization id is not present in the request header"), for example `zoho_list_views`. The client now tries again on the next read, at most 3 times.
- `tests/default-org.test.ts` covers the retry and the limit.

## 1.11.4 — 2026-11-29 — Say why zoho_read_view_data can fail with error 8542

- **Docs.** `zoho_read_view_data` now says to use the named arguments and to leave `options` empty. Zoho returns 400 (errorCode 8542, "Unknown JSON attribute(s) found in the parameter CONFIG") when a model puts an unknown key in `options`. The tool text also points to `zoho_query_data` for SQL, joins and aggregates.
- `tests/surface.test.ts` checks the new text.

## 1.11.3 — 2026-11-29 — Say what a 404 on zoho_get_query_job means

- **Docs.** `zoho_get_query_job` now says the job_id must come from `zoho_query_data_async` or `zoho_query_data`, and that the workspace_id must be the same one used to create the job. Zoho returns 404 (errorCode 8525, "no web page matching your request") for an unknown or expired job id, or a job id paired with the wrong workspace. The tool text now says: do not retry, start a new job. Models were polling with guessed or stale ids.
- `tests/surface.test.ts` checks the new text.

## 1.11.2 — 2026-11-29 — SQL quoting rules in zoho_query_data_async

- **Docs.** `zoho_query_data_async` now says to double-quote all table and column names, and to read the real names first. Models sent an unquoted `Projects.Status` and Zoho returned error 7407 (Invalid column). The tool text now matches `zoho_query_data`.

## 1.11.1 — 2026-11-29 — Read tools work without ZOHO_ORG_ID

- **Fix.** With no organization id configured, read calls failed with Zoho error 8083 ("Organization id is not present in the request header"), for example `zoho_describe_workspace`. A read call now looks up the account's default organization once and sends it. Write calls never guess an organization. Set `ZOHO_ORG_ID` to pin one.
- `tests/client.test.ts` covers both cases.

## 1.11.0 — 2026-11-25 — Your own Zoho client in request headers

- **Bring your own key on the bearer worker.** A request with `X-Zoho-Client-Id` + `X-Zoho-Client-Secret` + `X-Zoho-Refresh-Token` (optional `X-Zoho-DC`, `X-Zoho-Org-Id`) authenticates with Zoho itself: no `MCP_AUTH_TOKEN`, and none of the worker's `ZOHO_*` client, org, DC, URL overrides or token cache is used (`src/byo-headers.ts`). Until now the only header path was the operator's shared bearer token, so the team access gateway could only reach the operator's own Zoho account.
- The credential follows each request (`__unsafe_ensureInitialized` replaces the session's props when it changes), and the Zoho access token and schema cache are keyed by a SHA-256 of client id + refresh token, so one caller's token or workspace list is never served to another.
- A partial or malformed header set is a `400` naming the header, never its value. `MCP_BYO_KEYS="false"` refuses header credentials.
- `zoho_whoami` reports `credential_source: own_client_header` with the masked client id.
- `/health` on the bearer worker no longer reports missing owner secrets as a fault while BYO is on, so the Volta bearer copy (no owner secrets on purpose) turns green.
- `tests/byo-headers.test.ts` covers parsing, refusals, cache isolation and the agents hook.

## 1.10.2 — 2026-11-23 — Connector icon in claude.ai

- **Connector icon in claude.ai.** claude.ai showed the generic placeholder for this connector: it only uses a `serverInfo.icons` entry that is an inline PNG/JPEG `data:` URI, 64–128 px and under 10 KB (it never fetches an icon URL, drops SVGs, and its favicon fallback looks up `workers.dev`). `initialize` now lists the service logo that way, first (`src/server-icon.ts`, fleet copy). `test/server-icon.test.ts` pins the format and size. A connected connector may need Disconnect → Connect to show it.

## 1.10.1 — 2026-11-17 — Advertise OAuth scopes for managed authorization

- The OAuth worker's `/.well-known/oauth-authorization-server` now lists `scopes_supported: ["mcp"]`. claude.ai's managed-authorization test warns that a server advertising no scopes "blocks managed authorization for some users".
- The list comes from one constant (`SCOPES`, `src/managed.ts`) that the managed (jwt-bearer) grant also issues, so what is advertised is exactly what is granted; a token request asking for another scope is narrowed to `mcp`.
- Advertise only: no handler checks the scope, so existing personal and managed grants keep working.

## 1.10.0 — 2026-11-12 — Organisation connection with no secret to set

- `/managed` (claude.ai managed authorization) is on out of the box on the OAuth worker: it generates its own seal key once and keeps it in a new Durable Object (`EMA_KEYS` → `EmaKeyStore`, migration `v2` in `wrangler.oauth.jsonc`). The org owner only pastes the Issuer URL and the organisation's Zoho client; nobody runs a terminal command.
- `ZOHO_EMA_SECRET` is optional and still wins when set, so an existing setup keeps working.
- Personal connections (own Zoho client, Zoho login, passphrase, bearer worker) are unchanged and work alongside.
- Shared `src/managed-auth.ts` updated to the fleet copy with the generated key.

## 1.9.0 — claude.ai managed authorization (organisation-wide connection)

### Added
- **Managed authorization** on the OAuth worker (shared MCP worker standard §3C): a Claude Team/Enterprise owner opens `/managed`, pastes Claude's Issuer URL and binds the organisation's own Zoho API client (Self Client grant code, or a Zoho sign-in with a server-based client). The worker checks it with the same call `zoho_whoami` makes (list organizations; a given organization ID must be one of them, otherwise the default one is used), seals client + refresh token in `OAUTH_KV`, and shows a Tenant ID with a copy button. Members then connect with no sign-in (ID-JAG → `/token`); their grants carry `m: true` and run exactly like an own-client grant. Every member shares one token slot, so Zoho's mint limit and the schema cache are shared. Off until `ZOHO_EMA_SECRET` is set; changing or removing a setup needs the same client ID + secret. Failed attempts count toward the per-IP lockout.
- `zoho_whoami` returns `credential_source` (`managed`, `own_client`, `zoho_login`, `owner`; `server` on the bearer worker) and a masked `client_id` for own/managed clients.
- Shared `src/managed-auth.ts` and `src/ui.ts` (fleet copies; `BRAND` is the Zoho Analytics logo). `/health` lists `managed` in `credentialModes` and notes when it is off (informational; `ok` is unaffected).

### Changed
- `@cloudflare/workers-oauth-provider` 0.7.2 → **1.2.4** (pinned). The provider is built per hostname with resource `<origin>/mcp`, the value existing claude.ai grants already carry, so connected users stay signed in. Client ID Metadata Documents are on (Claude registers that way for managed authorization); wrangler compat flag `global_fetch_strictly_public` added to `wrangler.oauth.jsonc`.
- The OAuth worker no longer serves `/sse` (one resource per provider). claude.ai uses `/mcp`; the bearer worker keeps `/sse`.
- The passphrase/code lockout moved to `src/throttle.ts`.

## 1.8.0 — Bring your own Zoho API client on the claude.ai connector

### Added
- **Use your own Zoho API client** on the OAuth worker's consent screen (shared MCP worker standard §3A). It is on by default; `MCP_BYO_KEYS="false"` hides it. A user pastes their own Zoho API Console client (ID + secret), picks their data center, optionally types an organization ID, and then either:
  - pastes a **Self Client** grant code (scope `ZohoAnalytics.fullaccess.all`), which is exchanged once, or
  - leaves the code empty and signs in on Zoho with a **server-based** client whose redirect URI is `<origin>/zoho/callback`.
- The client ID/secret, refresh token, DC and org ride in the grant's props, which the OAuth provider encrypts. These grants never use the operator's `ZOHO_CLIENT_*`, `ZOHO_ORG_ID`, `ZOHO_DC` or base-URL overrides. With no org ID given, the account's default organization is used.
- A server-based sign-in parks the client in `OAUTH_KV` sealed with a random key that only travels in the single-use `state` (`src/byo.ts`).
- Rejected clients or codes count toward the passphrase lockout.
- `/health` on the OAuth worker: `credentialModes`; with own clients on, the worker-wide Zoho credentials and `ZOHO_ORG_ID` are an optional fallback and no longer warn; warns when `MCP_BYO_KEYS` isn't exactly `true`/`false`.

## 1.7.0 — Dependency security update + shared MCP worker standard

### Security
- `@modelcontextprotocol/sdk` 1.29.0 → **1.32.1** (fixes GHSA-6qxp-vccf-f47h and GHSA-22jm-h49p-29qw),
  `agents` 0.14.5 → **0.30.1** (+ its required `@modelcontextprotocol/server`/`client` 2.3.1 peers),
  all pinned exactly; zod 4.6, wrangler 4.156, vitest 4.1.12, workers-types 5. Lockfile regenerated
  with npm 11 (npm 10.9 arborist bug); `npm audit` = 0 (was 30, 1 critical).
- `compatibility_date` 2025-05-01 → 2026-10-01 on both workers.

### Tool naming (standard §4.3)
- Four read-only tools had write-style verbs, so read-only consumers blocked them. Renamed, with the
  old names kept as **hidden, callable aliases** until 2.0 (same schema, annotations, gates; the
  per-call log records `via`): `zoho_export_data` → `zoho_read_view_data`, `zoho_create_export_job` →
  `zoho_query_data_async`, `zoho_export_workspace_template` → `zoho_get_workspace_template`,
  `zoho_automl_whatif` → `zoho_get_automl_prediction`, and `zoho_get_export_job` → `zoho_get_query_job`
  (read verb already, but "export" anywhere in a name trips read-only filters, which left
  `zoho_query_data_async` jobs unreadable).
- Every tool now sets all four annotations (read tools gained `destructiveHint: false`).
- `tools/list` is served by our own handler (public SDK API only) so aliases stay unlisted; a test
  pins it byte-identical to the SDK's native listing.

### Added
- `GET /health` on both workers: `{ ok, service, worker, version, readOnly, core, dataCenter, warnings[] }`.
- MCP server `instructions` (tool prefix, id formats, SQL dialect hints, data-not-instructions).
- One structured log line per tool call: `{"evt":"tool","tool",…,"ms","ok"}` (no arguments).
- `src/version.ts` single-sources the version (serverInfo + /health); a test mirrors it against
  package.json, package-lock.json and this file.
- `.dev.vars.example`, `CLAUDE.md`.

### CI
- Runs on every branch push and on pull requests (was main-only), with a concurrency group and
  docs `paths-ignore`; now also bundles both workers with `wrangler deploy --dry-run` (catches an
  unresolvable import, which typecheck and unit tests cannot).

### Tests
- 63 → 80: `tests/surface.test.ts` (counts per mode, naming grammar, the §4.3 read-verb ⇔
  readOnlyHint rule, aliases callable + hidden + gated, listing bytes) and `tests/version.test.ts`
  (version mirror, instructions length, /health warnings never echo secrets). Also verified locally
  under workerd (`wrangler dev`): initialize, tools/list (144), alias call, 401 gate, /health,
  OAuth metadata.

## 1.6.2 — Final production sweep (4 code findings + 1 live-caught functional bug)

The whole-system production sweep (client, tools, workers, architecture, tests, week-one ops)
confirmed only 4 issues — and live native-MCP validation caught one real functional bug no
static pass could see:

### Fixed
- **`describe_workspace` columns actually fetch now.** The column-fetch gate checked Zoho's
  documented numeric view-type codes, but the live API returns name strings ("Table") — so the
  schema map's headline feature silently never fired. Extracted as `isTabularViewType` (accepts
  both forms), unit-tested, and the cache key bumped to v2 so stale column-less entries expire.
- **Smoke gate mode detection is structural** (presence of `zoho_get_view_url`, a read tool
  absent from CORE) — the count threshold misclassified MCP_READONLY (51 tools) as MCP_CORE,
  silently weakening the post-deploy verification floor from 40 to 12.
- **Failed tool calls now log server-side** (`[zoho-analytics-mcp error] METHOD /path -> status
  (errorCode)`) — previously a failure left zero trace in `wrangler tail` for incident debugging.
- `constantTimeEqual` is now genuinely shared by both workers' auth gates (was triplicated with
  a comment claiming otherwise); CI syntax-checks `live-test.mjs` alongside `smoke.mjs`.

### Live validation (native MCP client path)
whoami ✓ · describe_workspace ✓ (and `cached: true` on repeat — KV cache live) ·
`zoho://workspaces` resource read ✓ (previously-untested callback) · query job create/poll ✓.

63 tests.

## 1.6.1 — Security & robustness fixes for the v1.6.0 additions (18 findings)

Adversarial sweep of the v1.6.0 diff confirmed 18 issues; all fixed.

### Security (multi-user OAuth mode, off by default)
- **Confused-deputy closed:** multi-user consent now shows an MCP consent screen (displaying the
  requesting client) BEFORE redirecting to Zoho — an attacker-registered MCP client can no longer
  silently capture a victim's Zoho grant.
- **Passphrase bypass closed:** the passphrase POST can no longer complete authorization when
  `ZOHO_MULTI_USER=true` (the consent POST routes to Zoho login instead).
- **Cross-user cache leak closed:** the describe-workspace schema cache is namespaced per grant in
  multi-user mode (was shared — metadata disclosure across users / Zoho authz bypass).
- `/download`: malformed %-encoding returns 400 (was an unhandled 500); responses carry
  `cache-control: no-store` + `X-Content-Type-Options: nosniff`.

### Robustness
- Degraded (columns_error) schema maps are no longer cached; credential-less grants register an
  explanatory `zoho_reauthorize_required` tool instead of 500-ing; `handleZohoCallback` returns 400
  on an expired/tampered auth request; smoke.mjs detects MCP_CORE/MCP_READONLY independently;
  live-test.mjs treats JSON-RPC errors as failures and guarantees table cleanup via try/finally.
- Docs reconciled with multi-user mode (oauth.ts header, README limitations, telemetry caveat).

## 1.6.0 — Everyday-consumer release (all 12 improvement items)

Built for the project's end goal: a tool surface a Sonnet-class assistant uses every day.

### Live-demo evidence fixes
- `readableViewType` accepts the name strings Zoho actually returns live (no more "type AnalysisView").
- `zoho_query_data` description now teaches Zoho's SQL dialect (quote identifiers; alias aggregates —
  they're forbidden inside ORDER BY/GROUP BY/WHERE; non-aggregated SELECT columns must be grouped).
- Export tools document that PII-flagged columns are silently excluded from exports.
- Query default wait raised to 50s (cap 120s) — Zoho jobs routinely take 30-90s.

### New capability
- **MCP_CORE mode:** `MCP_CORE=true` registers only the curated ~26 everyday tools (discovery,
  schema, SQL, row CRUD, import) — materially better tool selection for daily LLM use.
- **MCP resources + prompts:** `zoho://workspaces` resource; `profile-workspace` and
  `analytics-question` prompts that encode the proven workflows (incl. the SQL dialect rules).
- **Export spill to R2 (optional):** truncated export results persist the FULL body to R2 and
  return a 24h HMAC-signed `/download/...` capability URL — nothing lost to inline caps.
  (Binding ships commented out: requires one-time R2 enablement on the Cloudflare account.)
- **Multi-user mode (optional, OAuth worker):** `ZOHO_MULTI_USER=true` replaces the shared
  passphrase with a real per-user Zoho login (authorization-code flow); each user's refresh token
  lives in the encrypted OAuth grant props and access tokens are cached per grant. Requires a
  server-based Zoho client with redirect `<origin>/zoho/callback`.

### Operations
- **Per-IP rate limiting** via the Workers rate-limit binding (300 req/min; flood-cost cap).
- **Per-tool usage telemetry** via Workers Analytics Engine (`zoho_mcp_usage` dataset). Binding
  ships commented out — requires one-time Analytics Engine enablement on the account (like R2);
  the code degrades gracefully while off.
- **Schema caching:** `zoho_describe_workspace` serves from a 5-min KV cache (API-unit saver).
- **Deploy pipeline armed:** `MCP_URL` + `MCP_AUTH_TOKEN` repo secrets set; deploy.yml runs a live
  smoke post-deploy (CLOUDFLARE_API_TOKEN remains the one manual repo secret).
- **scripts/live-test.mjs:** guarded live WRITE-path integration test — creates a disposable
  table, inserts/queries real rows, dry-runs destructive tools, validates the divergent-path
  reads (email schedules, datasources), then trashes + permanently deletes its table.

62 unit tests (token-store namespacing, signed-URL verify/tamper/expiry, view-type names).

## 1.5.2 — Final sweep (dry: 3 nits, zero behavioral findings)

The final full-coverage sweep confirmed zero critical/major/minor findings — only 3 cosmetic
nits, all fixed: empty-array spreads in the sharing tools now use the `.length` convention
uniformly (and the shared email schema requires at least one address); the share-paths
regression test also asserts HTTP verbs; the README enumerations include all 144 tools
(zoho_get_query_table, zoho_rename_group, zoho_get_slideshow, zoho_get_variable were missing
from their category lists). The sweep independently re-verified: 144 tools (51 read / 93
write), 59/59 tests, 161/161 spec endpoints covered, version consistency.

## 1.5.1 — Sweep round 3 (2 confirmed findings fixed)

Round 3 of the repetitive sweep came back nearly dry: 2 confirmed findings, both fixed.

### Fixed
- **Deploy workflow could never deploy:** deploy.yml pinned Node 20, but wrangler 4.x's CLI
  hard-exits below Node 22 — every dispatched deploy failed at the deploy step while CI stayed
  green (nothing in CI invokes wrangler). Both workflows now pin Node 22.
- **`zoho_remove_share`:** an explicitly-empty `view_ids: []` bypassed the round-2 exclusivity
  guard and was forwarded alongside `removeAllViews: true` as the exact ambiguous dual-key payload
  the guard exists to prevent. Empty arrays are now rejected up front, and the spread only includes
  non-empty lists.

## 1.5.0 — Sweep round 2 (18 confirmed findings fixed)

Second sweep round: 18 confirmed (vs 29 in round 1 — converging), all fixed.

### Live-docs path corrections (OAS disagreed again)
- **Sharing:** share/remove-share are `POST|DELETE /workspaces/{id}/share` (not `/views/share`);
  the update is per-view `PUT /workspaces/{id}/views/{view-id}/share` — `zoho_update_shared_views`
  now takes a required `view_id`.
- **Datasources:** `GET /workspaces/{id}/datasources` is workspace-scoped — `zoho_list_datasources`
  no longer takes a view_id.

### Token-flow concurrency (introduced by the round-1 self-heal)
- The refresh now returns a `{token, expiry}` snapshot so a concurrent 401 can't poison the KV
  entry with `expiry: 0`; a late 401 only clears the cache if it still holds the rejected token;
  and an acquire that re-adopted the just-rejected token runs one more mint.

### Reliability / safety
- Export-job creation (a state-creating GET) is never auto-retried (could create duplicate jobs);
  `exportAsTemplate` got the Content-Length precheck; `adv()` flipped to options-FIRST everywhere
  (passthroughs can no longer override audited/validated keys on share/email-schedule/table-from-
  data); `zoho_remove_share` rejects view_ids + remove_all_views together; cascade flags now echo
  in dry_run/audit on delete_column/delete_folder/delete_trash_view; `zoho_sort_data` reset no
  longer demands fake columns; `zoho_get_shared_details` rejects an explicit empty view_ids;
  consent-page base64 encode is chunked (oversized unicode `state` no longer 500s);
  `zoho_list_workspaces` scope=owned/shared now parses the correct response shape (was returning
  empty lists).
- Export tools gained the `options` passthrough (delimiter, showHiddenCols, ...). The
  Content-Length test now proves the body is never read; **59 tests**.

## 1.4.0 — Sweep round 1 (29 confirmed findings fixed)

First round of the repetitive full-coverage sweep (7 inspectors over every file, each finding
adversarially verified): 29 confirmed, 2 rejected. All fixed.

### Fixed (functional / reliability)
- **Poisoned-token self-heal:** on a 401, the retry no longer re-adopts the same dead token from
  the shared KV store — it bypasses the store, mints fresh, and overwrites the poisoned entry
  (was: up to ~59 min of unrecoverable failures; a regression introduced by the v1.3.0 KV cache).
- **Timeout now covers the body read** (was disarmed at headers-received, so a stalled body hung
  unbounded) in both core() and the token refresh; a throwing TokenStore.set no longer fails a
  request whose token was already minted.
- **Live-docs path corrections:** makeDefaultFolder is PUT (not POST); sortData uses the standard
  CONFIG form transport (not a raw JSON body) and takes column IDS (tool description fixed).
- **Oversized responses refused via Content-Length before the body is read** (10MB) on sync
  export + bulk download, complementing the post-read guard; guard message no longer recommends
  nonexistent download paging.
- Key regeneration GET is never auto-retried (a retry could rotate twice); negative Retry-After
  clamped; requestRaw stringifies structured errorMessage; zero-row JSON downloads no longer
  misreported as CSV.

### Safety / security
- `zoho_import_data` options can no longer override the validated importType (merge order);
  `zoho_delete_rows` rejects criteria + delete_all_rows together; dry_run + audit added to the
  three cascade-delete tools (formula/aggregate/lookup with deleteDependentViews) and audit to
  the privilege-granting tools (add admins/users, role changes).
- OAuth worker: consent round-trip is UTF-8-safe (btoa threw a 500 on a unicode OAuth state);
  IPv6 lockout buckets by /64 (per-address buckets were trivially bypassable); bearer scheme
  match is case-insensitive per RFC 7235.

### Completeness (140 → 144 tools: 51 read / 93 write)
- New: `zoho_get_query_table` (read SQL before editing), `zoho_rename_group`,
  `zoho_get_slideshow`, `zoho_get_variable`.
- Extended: `zoho_list_workspaces` scope (owned/shared), `zoho_get_shared_details` workspace-wide
  when view_ids omitted, `zoho_list_views` pagination (start_index/no_of_result),
  `zoho_update_report` axis_columns now required (per spec).
- CI validates the smoke script (`node --check`); README/docs corrected (headline scoped to the
  client, deploy.yml documented); **56 tests**.

## 1.3.0 — Production hardening (second adversarial review + live verification)

A 4-dimension adversarial review (v1.2.0 diff, production ops, security, MCP-consumer quality)
confirmed 24 issues; all fixed. The worker was also booted and verified live for the first time
(MCP handshake, 140 tools listed, graceful credential errors, MCP_READONLY = exactly 48 reads).

### Fixed (functional)
- **Batch imports work now:** the mandatory `batchKey`/`isLastBatch` CONFIG keys are sent
  (single-batch defaults, caller-overridable for multi-batch chains).
- **Email-schedule writes use the live-docs paths** (workspace-scoped, no `/views/{id}` segment,
  trigger = POST on the schedule with no `/trigger` suffix) — Zoho's OAS disagrees with their own
  docs + SDK here; the docs win. `view_id` removed from those 5 tools (it was also undiscoverable).
- **Datasource sync/update use plural `datasources`** per live docs + SDK (OAS says singular).
- **AutoML table ids are passed as strings** — `Number()` silently corrupted Zoho's 18-19 digit
  ids (beyond `MAX_SAFE_INTEGER`).
- **Binary template export detects failure envelopes** (a body starting `{` is decoded as JSON,
  not returned as a fake ZIP).

### Security
- **Credentials out of URLs:** the OAuth token refresh sends refresh_token/client_secret in the
  POST body, never the query string (query strings are logged by intermediaries).
- **Path-injection closed:** all ~137 caller-supplied ids are `encodeURIComponent`-ed before path
  interpolation.
- **Passphrase brute-force lockout** on the OAuth worker: 10 failed attempts per IP → 429 for
  15 minutes (KV-backed).

### Production operations
- **Cross-session access-token cache:** new `TokenStore` (KV-backed) shares one Zoho access token
  across all MCP sessions — without it, each session-DO minted its own token against Zoho's
  ~10-per-10-min cap. The OAuth worker uses `OAUTH_KV` automatically; the bearer worker takes an
  optional `TOKEN_KV` binding (documented in wrangler.jsonc/README).
- **Memory/context bounds:** sync exports/downloads refused over ~10MB, imports over ~25MB,
  template ZIPs over ~256KB — each with actionable guidance. Large tool results are emitted as
  compact JSON (pretty-printing doubled the token cost of row exports).
- **Retry-After capped at 8s** so a 429 inside a polling loop can't sleep past the caller's
  deadline. Audit lines added to the remaining privilege-sensitive writes (role changes, share
  updates, domain access, datasource connection, email schedules, private URLs).
- **Gated deploy workflow** (.github/workflows/deploy.yml): manual dispatch → typecheck + tests →
  wrangler deploy → live smoke test.

### MCP-consumer quality
- zoho_get_view_metadata vs zoho_get_view_details disambiguated (metadata = column ids for the
  column tools); read-tool descriptions that reference write tools now note those are absent on
  read-only deploys; stale smoke-test comment fixed.
- **50 tests** (path encoding, batch CONFIG, schedule paths, token store hit/write-back,
  no-secrets-in-URL).

## 1.2.0 — 100% endpoint coverage (161/161)

A spec-diff audit (every `(method, path)` pair in Zoho's seven official OpenAPI files vs. the
client) found 52 unimplemented endpoints; all are now covered — coverage is **161/161**.

### Added
- **AutoML** (12 endpoints / 10 tools): list/get analyses, create analysis (train
  REGRESSION/CLASSIFICATION/CLUSTERING models), model deployments (create/list/run/delete),
  what-if predictions, deletes with `dry_run`.
- **Email schedules** (6/6): list, create, update, delete, trigger-now (`dry_run`),
  activate/deactivate.
- **Sync & batch imports** (4): `mode: async | sync | batch` on `zoho_import_data` and
  `zoho_create_table_from_data` (synchronous inline import and chunked batch jobs).
- **Dependents & formula reads** (8): view/column dependents, custom & aggregate formula lists,
  aggregate formula value + dependents, last-import details.
- **Formula/view modeling** (6): edit formula column, edit aggregate formula, copy formulas
  cross-workspace/org, create similar views, auto-analyse view/column.
- **Folder placement** (3): make default, change hierarchy, reorder.
- **Favorites & workspace flags** (8): favorite workspace/view, default workspace, white-label
  domain access (each a single set-style tool).
- **Data sources** (3): sync datasource, update connection config, refetch view data.
- **Template export** (1): `zoho_export_workspace_template` — binary ZIP returned base64
  (new binary read path in the client).
- **Dashboards** scope param (owned/shared/all → 2 endpoints).
- 4 new tests (sync-import path, base64 template export, POST/DELETE favorite toggle, AutoML
  paths) — **44 total**.

Tool surface: **140 tools** (48 read / 92 write).

## 1.1.1 — Hardening pass (adversarial review)

A multi-agent review against Zoho's docs/OpenAPI specs surfaced 18 confirmed issues; all fixed.

### Fixed
- **Bulk job failures detected.** `JOB_CODE` now models `1003` (ERROR OCCURRED): the polling loops
  in `zoho_query_data` / `zoho_import_data` stop and raise with the server's error details instead
  of reporting a failed job as "still running" until timeout; `zoho_get_export_job` returns a
  `failed` flag. (Previously a failed job burned the full poll window, then advised more polling.)
- **`MCP_READONLY` no longer leaks a write path.** Secret-key rotation moved out of the read tool:
  `zoho_get_workspace_secret_key` is now strictly read-only and a new gated
  `zoho_regenerate_workspace_secret_key` (destructive, `dry_run`) does the rotation.
- **OAuth refresh hardened.** Concurrent callers now share a single in-flight refresh
  (single-flight) instead of stampeding the token endpoint on a cold isolate, and a throttled
  (HTTP 429) refresh is retried instead of failing immediately.
- **`zoho_update_rows`** rejects `criteria` + `update_all_rows` together (previously forwarded
  both, risking an all-rows update when Zoho gives the flag precedence).
- **CN data center** added (`analyticsapi.zoho.com.cn` / `accounts.zoho.com.cn`).
- **`zoho_add_column`** accepts `DURATION` (its description promised it; the enum rejected it).
- **`zoho_delete_view`** description corrected: it moves the view to trash (restorable), not a
  permanent delete.
- **Smoke test** auto-detects read-only deployments and skips write-tool checks (previously could
  never pass against `MCP_READONLY=true`).
- **Docs corrected:** secret-key tool placement, audit-trail description (action-level lines log
  resource names/counts, not just method+path), `dry_run` scope (destructive tools, not all
  writes), `ai`/`react` peer-dependency status.

### Removed
- The inert `ai`-stub alias (`src/ai-stub.ts`): the bundle is byte-identical without it, its
  rationale was wrong for `agents@0.14` (no lazy `import("ai")`), and `ai` is installed anyway as
  a required peer.

### Changed
- Test files are now typechecked (`tsconfig.json` includes `tests/`); fetch mocks properly typed.
- **40 tests** (new: single-flight refresh, 401-retry asserts the fresh token, DELETE-with-CONFIG
  form body, raw-export HTTP error, `{data:{rows}}` parse variant).

## 1.1.0 — Full API coverage

### Added
- Expanded from 20 to **~101 tools**, covering the full Zoho Analytics v2 surface:
  - **Modeling:** query tables (`create`/`edit`), reports (`create`/`update`), columns
    (`add`/`rename`/`delete`/`hide`/`show`/`reorder`/`lookup`), inline & aggregate formulas,
    folders (`create`/`rename`/`delete`), view lifecycle (`rename`/`save_as`/`move`/`sort`,
    trash `list`/`restore`/`delete`), `create_table_from_data`.
  - **Workspace admin:** `rename`/`delete`/`copy` workspace, `copy_views`, `get_workspace_secret_key`
    (incl. cross-org via `ZANALYTICS-DEST-ORGID`).
  - **Sharing:** share/update/remove view shares, shared-details, my-permissions, groups CRUD +
    members, workspace & org admins.
  - **User management:** org users (add/remove/status/role, subscription, resources) and
    workspace users (add/remove/status/role).
  - **Publishing & embed:** view/embed/private URLs, make-public, publish config, slideshows CRUD.
  - **Variables:** list/create/update/delete.
  - **Reads:** folders, dashboards, recent views, view metadata, datasources, trash.

### Changed
- **Transport fix:** write calls (POST/PUT/DELETE) now send `CONFIG` as an
  `application/x-www-form-urlencoded` body (matching Zoho's documented `--data-urlencode`),
  while GET and multipart import keep `CONFIG` in the query string. Empty `204 No Content`
  responses are surfaced as `{status:"success"}`. Added support for cross-org `ZANALYTICS-DEST-ORGID`
  headers and a raw-JSON-body path (sort).
- Tool count check in `npm run smoke` raised; new transport unit tests (CONFIG-in-body, 204,
  cross-org header, multipart) added — **36 tests** total, typecheck clean, both workers bundle clean.

### Notes
- AutoML and email-schedule APIs remain intentionally unexposed.
- Advanced/long-tail CONFIG keys on modeling/sharing/publish/variable tools are passed through an
  `options` object rather than enumerated as parameters.

## 1.0.0 — Initial release

The Zoho Analytics API v2 exposed as a remote MCP server on Cloudflare Workers,
in the same shape as the SignRequest MCP worker.

### Added
- **20 tools** across the Zoho Analytics surface:
  - *Discovery / metadata:* `zoho_whoami`, `zoho_get_orgs`, `zoho_list_workspaces`,
    `zoho_get_workspace_details`, `zoho_list_views`, `zoho_get_view_details`,
    `zoho_get_metadata`, `zoho_describe_workspace` (bounded-concurrency schema map).
  - *Read / query:* `zoho_export_data` (synchronous view export → parsed rows),
    `zoho_query_data` (**ad-hoc SQL** → async export job, polled to completion → rows),
    `zoho_create_export_job` / `zoho_get_export_job` (async export for large results),
    `zoho_get_import_job`.
  - *Writes (gated by `MCP_READONLY`):* `zoho_add_row`, `zoho_update_rows`, `zoho_delete_rows`,
    `zoho_import_data` (bulk CSV/JSON, waits for the job), `zoho_create_workspace`,
    `zoho_create_table`, `zoho_delete_view`.
- **OAuth 2.0 with auto-refresh.** The client holds a refresh token + client id/secret and mints
  short-lived access tokens itself (`Authorization: Zoho-oauthtoken …`), caching them and doing one
  transparent refresh-and-retry on a 401. A static `ZOHO_ACCESS_TOKEN` is also accepted for testing.
- **Multi-data-center.** `ZOHO_DC` selects `com | eu | in | au | jp | sa | ca | uk`; both the API
  and accounts (OAuth) domains are resolved per DC, with explicit base-URL overrides available.
- **Two deployments from one codebase:** a bearer-gated worker (`zoho-analytics-mcp`) and an
  OAuth-gated worker (`zoho-analytics-mcp-oauth`) for Claude.ai web custom connectors.
- **Resilience & safety:** the `CONFIG`-as-JSON request convention and `{status, summary, data}`
  envelope handled centrally; idempotent GET retry with `Retry-After`-aware backoff; writes never
  auto-retried; `dry_run` previews; explicit all-rows flags; non-PII audit logging; `mapLimit`
  bounded concurrency.
- **Quality:** vitest unit suite (OAuth refresh + 401 retry, DC routing, CONFIG/header encoding,
  envelope error handling, raw export, helpers) and GitHub Actions CI (typecheck + tests).
  `npm audit` clean; both workers bundle clean via `wrangler deploy --dry-run`.

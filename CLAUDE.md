# KAFRIADA NET — working notes for Claude

**The product name is KAFRIADA NET** (tagline "Sport Network Platform"), decided
2026-10-06. Use it on the site, the card and all new copy. "KAFRIADA" / "KAFRIADA
CORE" in older code and docs are the old names. Language: English at launch,
everything in an i18n strings file so more languages (Hausa first) drop in later.
Frontend redesign: `docs/design/KAFRIADA-NET-Frontend-Design-Plan.pdf` ("Grassroots
Matchday"); logo: `docs/design/logo-kafriada-net.png` (raster, needs an SVG).

Permanent sports ID for athletes (Jigawa State pilot, Birnin Kudu first). Register
free → permanent KUID + signed QR card → anyone can scan and verify. Paid Stage-2
verification (₦2,500) adds a photo. Full context: `docs/README.md` and the PDFs in `docs/`.
**What is left to build, in order: `docs/TODO.md`.** **Every piece of engineering
work, from the start of the project: `docs/BUILD-LOG.md`.** Add an entry there —
newest at the top, its own template inside the file — at the end of every build
session, alongside its commit(s). This file's Status section is a summary
distilled from it; the log is the record.

A developer is testing what's built, coached by their own agent. That agent's
brief is `docs/TEAM-AGENT-BRIEF.md`; test runs land in `docs/TEST-LOG.md`,
anything that took more than one attempt lands in `docs/ISSUE-LOG.md`, and how
the developer is coming along lands in `docs/DEVELOPER-PROGRESS.md`. Check
those before assuming something untested actually works.

## Working style (user preference)
Be terse. Prefer text checks over reading screenshots. One milestone per session:
build → verify → commit → stop. Don't expand scope without asking.

**All copy — UI text, hints, error messages, docs, commit messages — must read as
professional, plainly-worded product writing, never as AI-generated filler.** No
throat-clearing, no "Note: X is a pilot stand-in for Y, remove once Z" asides in
user-facing strings, no hedging or over-explaining in a hint. State the fact the
reader needs, once, and stop. (2026-09-22: flagged on the register form's Email
hint — removed.)

## Layout
- `api/` — FastAPI domain tier, sync SQLAlchemy (see `docs/decisions/0001`). The ONLY
  holder of DB credentials. Code in `api/src/kafriada/contexts/<context>/`.
  Migrations in `api/src/kafriada/migrations/versions/`. Tests in `api/tests/`.
- `web/` — Next.js 15 presentation tier. Server-rendered, **every screen must work
  with JavaScript off** (Opera Mini). Talks only to the API, server-side (`web/src/lib/api.ts`).
- `infra/` role bootstrap SQL · `scripts/` dev/demo/CI helpers · `docs/` specs as PDF.

## Run and check
```
bash scripts/dev.sh                         # API 127.0.0.1:8010 + web localhost:3000
cd api && .venv/Scripts/python.exe -m pytest
cd web && npm run typecheck && npm run build
cd web && npm run check:render              # needs both tiers up; see below
python scripts/demo_security.py             # live demo of what the DB refuses to do
cd api && .venv/Scripts/python.exe -m kafriada.outbox.dispatch --once   # send queued SMS
cd api && .venv/Scripts/python.exe -m kafriada.contexts.media.worker --once   # re-encode uploads, purge old documents
cd api && .venv/Scripts/python.exe -m kafriada.jobs --once    # every background job now (reconcile, expire, integrity...); exits 1 if any was not clean
python scripts/check_migration_safety.py    # refuses data loss in an upgrade()
bash scripts/release.sh plan staging        # pending migrations + the SQL
bash scripts/release.sh migrate staging     # apply, after typing the name
bash scripts/release.sh smoke http://127.0.0.1:8010
```
Probes: `/healthz` (alive) and `/readyz` (can reach the database on each role;
503 otherwise, and which role failed goes to the log, not the response).
`check:render` drives the installed Edge (playwright-core, no download): WCAG
contrast of every text element, overflow, split IDs at 320/360/414/768/1024/1280/1440px, light and dark,
plus JS-off registration and sign-in round trips that write nothing. Run it after
any UI change. With `SIGNIN_PHONE`/`SIGNIN_PASSWORD` set it also signs in, audits
`/me` and signs out — register a throwaway athlete for it; never commit its password.

DB tests skip unless `DATABASE_URL_APP` is in the environment:
`export DATABASE_URL_APP="$(grep '^DATABASE_URL_APP=' .env | cut -d= -f2-)"`.
Migrations: same with `DATABASE_URL_MIGRATE`, then `python -m alembic upgrade head`.

## Gotchas (all hit for real)
- **Render installs the newest packages on every build**, so a dependency's major release can
  stop the API from starting with no code change (2026-12-10: sentry-sdk 3.0 removed options
  our `init()` passes). Keep upper bounds on dependencies in `api/pyproject.toml`; read a failed
  deploy's log in the Render dashboard (the API answers 404 to anything without the web key).
- **Resend's free plan is 100 emails a day for the whole team.** On 2026-10-07 one dispatcher run
  against the dev database sent 107 queued test emails and locked out real password resets.
  Reserved test domains are now suppressed in `ResendSender`, but still: never run
  `kafriada.outbox.dispatch` or `kafriada.jobs` against the dev database just to clear a backlog,
  and read test codes with `scripts/outbox_code.py` instead of sending them.
- **Port 8000 belongs to another project** (a Django app). KAFRIADA API uses 8010.
- **Stop `next start` before `npm run build`**, or the server serves dead CSS chunks.
- Supabase (Frankfurt, IPv6) connects in ~8s cold. `api/.env` has
  `DB_CONNECT_TIMEOUT_SECONDS=30`. `.env` is gitignored; never commit it.
- Edge headless ignores `--window-size` for layout — narrow screenshots are cropped
  wide renders. Use `check:render` (real mobile viewport) instead.
- `Referrer-Policy` must stay `same-origin`: `no-referrer` makes no-JS form POSTs
  send `Origin: null` and server actions 500.
- CSS: anything inside `.doc`/`.notice`/`.mrz` uses `--plate-*` tokens (the document
  never inverts in dark mode). Inline `var(--muted)` etc. inside a document is a bug.
- `C:\Users\HP` itself is a git repo (another project). Always work inside `KAFRIADA/`.
- **`scripts/dev.sh` is broken**: sourcing `api/.env` strips the quotes from
  `TRUSTED_HOSTS=["*"]` and the API will not boot. Start the tiers directly:
  `api/.venv/Scripts/python.exe -m uvicorn kafriada.main:app --host 127.0.0.1 --port 8010`
  (from `api/`) and `node node_modules/next/dist/bin/next start -p 3000` (from `web/`).
- **SOLVED 2026-09-23 — use the IPv4 pooler, not the direct endpoint.**
  `db.<ref>.supabase.co` is **IPv6-only** (Supabase ran out of IPv4 addresses), so on
  a network without working IPv6 the name resolves and the TCP connect then hangs
  until it times out. The dashboard says "Healthy" the whole time and is *right* —
  their side is fine; this machine simply cannot route to that address. Do not read a
  timeout here as a paused project.
  **The fix, no paid add-on needed:** Supavisor's pooler is IPv4-reachable.
      host: aws-1-eu-west-1.pooler.supabase.com   (aws-0 is a different tenant
                                                   cluster — it answers, then says
                                                   "ENOTFOUND tenant/user")
      port: 5432   <- SESSION mode. Use this one.
      user: <role>.<project-ref>   e.g. kaf_app.slwlefnfdsjfeimyjhag
  Everything else (password, `postgres` db, `sslmode=require`) is unchanged, and all
  four roles keep their own identity, so the privilege boundary is untouched.
  `api/.env` now uses this; the old direct URLs are kept commented above each one.
  **Port 6543 (transaction mode) would break this app**: `kafriada.jobs` takes
  *session-level* advisory locks and psycopg auto-prepares statements — neither
  survives transaction pooling. Session mode behaves like a direct connection, so no
  application code changes were needed.
  *(Earlier note, 2026-09-20, now explained: the host "not resolving" was this same
  IPv6 path failing, not a paused project.)*
- **No reachable database? Build a private one.** Needs only the installed
  PostgreSQL binaries, no Docker, no password for any existing database:
  `initdb -D <tmp>/pgdata -U kafriada_admin -A scram-sha-256 --pwfile=<file> -E UTF8`,
  `pg_ctl -D <tmp>/pgdata -o "-p 54329 -c listen_addresses=127.0.0.1" -l pg.log start`,
  `createdb -p 54329 kafriada`, `psql -f infra/bootstrap-roles.sql` (with the four
  `-v *_password=` variables), then `alembic upgrade head`, and export **all four**
  `DATABASE_URL_*` (APP, MONEY, READER, MIGRATE) at `127.0.0.1:54329` — leaving
  READER unset lets `api/.env` supply the dead host and `/readyz` returns 503, which
  fails the permission-matrix test. Do not run `scripts/bootstrap-local-db.sh`
  as-is: it hard-codes port 5432. `pg_ctl -w start` can hang a wrapping shell; the
  server is up regardless (check `netstat` for the port).
- The link to Supabase drops intermittently (DNS `getaddrinfo failed`, connection
  timeouts). Retry before debugging — but if it is timing out *consistently*, check
  which endpoint is configured first: the direct one is IPv6-only, see above. The
  200-registration burst test times out at default load on this link; use
  `BURST_WORKERS=6 BURST_SIZE=100`.
- **Two different failures look identical and are not.** A pooled-connection
  exhaustion (too many of: the API, the outbox dispatcher, a live curl session, and a
  heavy DB test file, all holding connections at once) and an unreachable link both
  surface as `psycopg.errors.ConnectionTimeout`. Tell them apart by stopping
  everything and trying **one** bare connection: if that still times out, it is the
  link, not contention. Both were hit in one session on 2026-09-22.
- Audit metadata keys containing `session`, `token`, `password` etc. are stored as
  `[redacted]` — name keys accordingly (e.g. `logins_ended`).
- A wrong one-time code must be counted in its **own** committed transaction: the
  refusal rolls back the caller's transaction, and with it the attempt counter,
  which silently turns five guesses into unlimited (caught by a test, `_spend_code`).
- FastAPI ≥0.141 nests included routers; walk routes with `api.security.api_routes(app)`,
  not `app.routes`.
- `web/next.config.ts` sets `output: "standalone"` for the container image. `next
  start` still serves the same build, so local flow is unchanged.
- **Tests that assert on logs:** `structlog.testing.capture_logs` silently sees nothing once
  `create_app()` has run in the process (loggers are cached on first use). Use
  `tests/_payment_helpers.record_logs`, which swaps the module's `log`. And build the
  app once before spawning threads: `create_app()` racing itself breaks sentry's
  lazy imports.
- **`tests/test_codes_and_outbox.py::test_a_message_is_sent_once…` can fail once** when
  the local `ops.outbox` holds dozens of rows in long retry backoff (an earlier run of the
  retry test pushes every due row 30 s–30 min out). It passed twice in a row on the next
  runs. The verification tests queue a few SMS per run and add to that pile.
- **Never `git stash` in this repo mid-session** — untracked new files are not stashed and
  the round trip is pointless; commit instead.
- The API must be restarted to pick up new routes — it runs without `--reload`.
- Disk C: runs near full; `npm cache clean --force` frees several GB.
- **A live `outbox.dispatch` running for manual testing races DB tests that read
  outbox bodies.** `sms_to()`/similar helpers read `payload->>'body'`, but a
  delivered row is scrubbed to `{to, purpose, provider, provider_message_id,
  scrubbed:true}` — no `body`. If a dispatcher you started earlier is still
  running against the same database, it can drain and scrub a test's row before
  the test reads it, failing on `body == 'None'`/`assert False` with no code
  bug behind it. Stop the dispatcher before running `test_verification.py` or
  anything else that inspects outbox content; restart it after.
- **`OTP_CHANNEL=email` (or any interim setting) left in `api/.env` leaks into
  every DB test**, since `create_app()`/`Settings()` load `.env` normally —
  unlike `test_settings_refuses_insecure_config.py`'s `build()`, which passes
  `_env_file=None` for exactly this reason. With it set, every test that
  registers an athlete without an email fails at `identity.register()`. Export
  the real value as an env var when running the suite (env vars win over
  `.env`): `OTP_CHANNEL=sms` — or unset the pilot lines in `.env` first.
- **`money_transaction()` (the `kaf_money` role) cannot read `ops.users` or
  `identity.athletes`** — it only has grants inside the `money` schema (plus
  `ops.audit_log`). A lookup that joins payer/athlete names onto a payment
  needs the ordinary `transaction()` (`kaf_app`), which already has SELECT on
  `money.payments` and `money.ledger_entries` (0006's append-only grants).
  `money_transaction()` is for the *write* in `record_reversal`, not a read.
- **A free-tier Supabase project's connection limit is easy to exhaust** when
  the API, the outbox dispatcher, a live curl session and a heavy DB test file
  (`test_permission_matrix.py`, `test_verification.py`) all hold pooled
  connections at once — surfaces as `psycopg.errors.ConnectionTimeout` on an
  otherwise-correct request. Not a bug; stop what you can before diagnosing.

## Invariants — do not weaken
- Audit log is append-only (grants + trigger). The app role cannot write the ledger;
  only the money role can. KUIDs are immutable (DB trigger). No withdrawal/payout
  path may exist (`scripts/check-no-payout-path.sh` fails CI).
- Public profile never shows phone, date of birth or documents.
- LGA codes in `contexts/geography/jigawa.py` are printed into every KUID —
  **need CEO/state-coordinator sign-off before the first card is issued.**

## Status (as of 2026-09-12)
- Stage 0 foundations — done. 0.6 pipeline: everything except the staging host
  itself. Sentry wired and scrubbed (`observability.py`, inert without a DSN),
  `/readyz`, gated migrations (`scripts/release.sh` + `check_migration_safety.py`),
  `deploy-staging.yml` waiting on the `staging` GitHub Environment, CI now builds
  the web tier and runs the access/OTP DB tests, Dockerfiles for both tiers.
  **Not done:** no staging Supabase project, no host chosen (see
  `docs/deploy-runbook.md`), no Sentry project, no GitHub Environment configured.
  The images have never been built — this machine has no Docker.
- 1.1 identity anchor — done. Live Supabase DB, security guarantees proved.
- 1.3 KUID minting — done, burst-tested under real contention.
- 1.4 partial — API: register, public profile, signed QR. Web: landing, register,
  card, profile, find, privacy. All verified by `check:render`.
- Phone→identity leak — fixed. A duplicate phone gets a field error on `phone`
  (no name, KUID or card); detected by the `users_phone_unique` index name, so
  still no second KUID. `?returning` path removed. Test:
  `api/tests/test_duplicate_phone_reveals_nothing.py`.
- 1.4 OTP — done (ADR 0003: SMS behind a provider port, Twilio first). Codes are
  queued in `ops.outbox` inside the same transaction as the record; a worker
  (`python -m kafriada.outbox.dispatch`) drains it. **The KUID is minted before
  the code is confirmed** (wireframe AUT-02), so a provider outage delays a
  confirmation, never a registration. Web: `/register/confirm` (AUT-02),
  `/forgot` (AUT-05). `SMS_PROVIDER=none` keeps messages queued; `console`
  prints them (local only); `twilio` sends. Migration 0004.
- 1.2 access — done (ADR 0002: our own revocable session cookie). API:
  `POST/DELETE /v1/sessions`, `GET /v1/me`, super_admin role grant/revoke and
  end-all-sessions under `/v1/admin` (password re-entered for grant/revoke),
  `GET /v1/lgas/{lga_id}/athletes` (LGA-scoped). `access.can()` behind
  `Requires(perm, scope=)`; `SignedIn()` for own-account routes. Migration 0003
  (applied to dev DB). Web: `/sign-in`, `/me`, sign-out. Tests: route manifest,
  `test_access_sessions.py`, `test_permission_matrix.py` (12 principals × 12 routes,
  two tenants).
- Per-address rate limits — code done 2026-09-12 (commit f8db7ff). Counted in
  Postgres, not Redis (`contexts/access/ratelimit.py` — six endpoints at pilot
  volume do not justify running a second service; `settings.redis_url` is now
  marked unused). `Throttle("bucket")` on sign-in, send-code, confirm-code,
  register. Migration 0005 (`ops.rate_counters`). Sweep of closed windows is
  piggybacked on the outbox worker's loop (hourly).
  **VERIFIED 2026-09-28 against live Supabase (via IPv4 pooler)** by M. Hassan
  Nayaya and Claude: `alembic upgrade head` verified at `0013_card_prints (head)`,
  all 9 rate-limit tests (`pytest tests/test_rate_limits.py`) passed twice
  consecutively (110s and 224s), burst minting passed 100/100, permission matrix
  passed 2/2 across both tenants, and manual live testing confirmed: 60 wrong-password
  sign-ins returned 401, the 61st returned 429 with `Retry-After: 2504` and
  proper plain error body message. Rate limiting is 100% verified against live production DB.
- 2.1 payments — rules, tables and settlement done 2026-09-20 (16d02cf). No route,
  no Paystack initialise call, no screen yet. `contexts/payments/rules.py`: strict
  `charge.success` parsing, `decide()` (NGN + success + amount *exactly* equal,
  else FREEZE — never approve), reference `KAF-{uuid4}`, status machine.
  `contexts/ledger/entries.py`: a settled payment is exactly two lines, gross
  credit + provider-fee debit. **Migration 0006** (`money` schema): `payments`
  (guard trigger: agreed fields immutable, `success` final), insert-only
  `ledger_entries` (unique `(payment_id, source)`) and insert-only `webhook_events`
  — both `REVOKE ALL` then SELECT/INSERT for `kaf_money`, plus the `ops.deny_mutation`
  trigger so not even the owner can edit a row. **No wallets** (decided: ledger
  lines belong to the payment). `contexts/payments/settlement.py: settle_charge()`:
  lookup → atomic `INSERT … ON CONFLICT DO NOTHING RETURNING` on `webhook_events`
  → `FOR UPDATE` → `decide()` → two lines + status + audit, one commit; a mismatch
  is `frozen` + audit + an error log emitted *after* the commit. Unknown `KAF-`
  reference writes nothing (a redelivery can still settle); a non-`KAF-` one is
  ignored. `tests/test_settlement.py`: 29 DB tests, incl. five concurrent copies × 6
  rounds → two rows. Mutations proved red: read-then-insert dedupe, no dedupe,
  always-settle, `GRANT INSERT` to `kaf_app`, `GRANT UPDATE/DELETE` to `kaf_money`,
  the owner trigger disabled. Full suite 389 passed / 0 skipped on the local DB.
  Choices to confirm: missing `fees` from Paystack → FREEZE (check a real test-mode
  payload); new `frozen` status; followed the Build Plan ("provider fee") over
  Pilot Build Spec §6. Idempotency key is `charge.success:<reference>`, not
  Paystack's transaction id (`ChargeEvent` does not carry it). An illegal
  transition (e.g. a frozen payment receiving a new settle) raises and rolls back
  rather than returning — the route must decide what Paystack is told.
- 2.1 payments — webhook route, checkout start and VER-03 done 2026-09-20 (f7269e9).
  `api/v1/payments.py`: `POST /v1/payments/webhook/paystack` (raw body → HMAC →
  parse → `settle_charge`; bad/missing signature or no key → 400 and NOTHING
  changes; 413 over 64 KB; 200 for unhandled events, unreadable bodies, non-`KAF-`
  and unknown references, illegal transitions — each logged at error where a human
  is needed; a database failure is left as 5xx so Paystack redelivers and the
  rolled-back payment can settle). `POST /v1/payments` (`payment.initiate_self`,
  throttled `start_payment`; body only `{purpose:"stage2_athlete"}` — the price is
  ours), `GET /v1/payments/quote`, `GET /v1/payments/{reference}` (own only; else
  404; states `checking|confirmed|failed|review` — a frozen payment reads as
  `review`). `contexts/payments/service.py`: pending row committed BEFORE the
  provider call; provider failure → `failed` + audit + 503 with a calm message
  (the error handler now passes a 503's message through — every other 5xx is still
  generic); paid or frozen athlete → 409; `none` provider → 503 and no row.
  `contexts/payments/provider.py`: port + `PaystackProvider` (httpx, 8s deadline,
  https-only address) + `FakeProvider` + `NoProvider`; **`PAYMENT_PROVIDER=none|fake|paystack`**
  (fake refused outside local; production must be `paystack`). Web: `/pay`
  (start + return in one address, JS off, "Check again" is a link), `lib/money.ts`,
  a "Get verified" link on `/me`. Suite: 456 passed / 0 skipped; `check:render`
  passes for `/pay` (start view). Local demo: run the API with
  `PAYMENT_PROVIDER=fake PAYSTACK_SECRET_KEY=sk_test_…` and post a signed
  `charge.success` yourself (HMAC-SHA512 of the raw body, header `x-paystack-signature`).
  **Not verified:** the Paystack adapter against the real sandbox (payload shapes,
  `fees` present?, whether Paystack accepts the `.invalid` placeholder email for an
  athlete with no email); the return-state screens (confirmed/failed/review) were
  read as text but not contrast-audited; no SMS on confirmation (2.4).
- 2.2 media and verification — done 2026-09-21 (b94dbed). **Migration 0007**:
  `identity.media_files`, `verification_requests` (one live request per athlete as a
  partial unique index; attempt 1..3; no review without both files and a payment, by
  CHECK), append-only `verification_decisions`. `contexts/media/`: `store.py` (port:
  `LocalStore`, `R2Store` with a hand-built SigV4 presigner proved against Amazon's
  vector, `NoStore`), `service.py` (slot → relay/direct PUT → confirm-only-if-the-object-
  exists → re-encode to a fresh JPEG with no EXIF, orientation applied; bomb/format
  guards; 30-day document purge), `worker.py`. `contexts/verification/service.py`: the
  state machine and the reviewer rules; `payments.settlement` calls `mark_paid` inside
  the ledger transaction. API `api/v1/verification.py`: athlete (`/v1/verification`,
  `/uploads`, `.../content` relay, `.../confirm`, `/resubmit`), reviewer
  (`/v1/lgas/{lga}/verification/queue|{id}|{id}/media/{kind}|approve|reject`, scope =
  LGA), `POST /v1/admin/verification/{id}/revoke` (reason + password), public
  `GET /v1/public/athletes/{kuid}/photo` (approved only). Payment start now REQUIRES a
  draft with both files ready. Settings: `MEDIA_STORE=none|local|r2` (local refused
  outside local, production must be r2) + `R2_*`. Web: `/verify`, `/review`,
  `/photo/[kuid]`, `/review-media/...` proxies (images never have a bucket URL);
  server-action body limit raised to 12mb. Suite: 565 passed / 0 skipped, twice.
  Mutations proved red: EXIF kept, own record allowed, LGA scope dropped, photo public
  before approval, no escalation, no password on withdraw, granted UPDATE + trigger off
  on decisions. `check:render` audits every state's screen via
  `EXTRA_SESSIONS='[{"token":"…","paths":["/verify"]}]'` and found two real contrast bugs
  (ghost/filled buttons on documents in dark/light), fixed in `globals.css`.
  **Not verified:** real R2 (never run); the direct-to-bucket upload (no JS uses it);
  Pillow's behaviour on HEIC (refused as "not JPEG/PNG/WebP" — iPhones may be common);
  SMS delivery of decisions (needs Twilio); the wireframe's coordinator contact on
  escalation and the cash route are absent (see docs/TODO.md).
- 2.3 the safety net — backend done 2026-09-21 (858feb0). **Migration 0008**:
  `ops.job_runs` (insert-only proof of every run), `GRANT DELETE ON ops.outbox`, ledger
  `reversal` source + `note`/`recorded_by` (CHECK: a reversal is a positive debit with an
  author and a reason). **`kafriada.jobs`**: `python -m kafriada.jobs [--once] [--only a,b]`
  runs outbox drain (5s), media (10s), reconcile (10min), expire, sessions, rate counters,
  documents (hourly), outbox retention (03:00), integrity (02:00 Nigeria time); last-run
  is read from `ops.job_runs`, each recorded job holds a Postgres advisory lock (session
  level, committed straight away — the engine kills idle-in-transaction after 30s), a
  failure is recorded and logged and never stops the others. `contexts/payments/reconcile.py`:
  `reconcile()` asks `provider.verify()` (new on the port; `PaystackProvider` calls
  `GET /transaction/verify/{ref}`, parsed by the webhook's own strict reader) and calls
  `settle_charge(event, source="reconciliation")` ONLY for `status == "success"`;
  `expire_stale()` asks first, expires only `pending` older than 72h that Paystack does
  not say was paid, leaves unreachable ones alone. `integrity.py`: findings, not verdicts;
  tests corrupt data inside rolled-back sessions via `integrity.reading_from(session)`
  (the ledger is append-only, so committed corruption could never be cleaned up).
  `contexts/ledger/reversal.py`: RECORD a refund made in the Paystack dashboard.
  Sweeps: `access.sweep_sessions()`, `outbox.prune_delivered()`. Suite: 681 passed / 0
  skipped. Mutations proved red: verify status ignored, expiry without asking, other-
  reference answer accepted, integrity checks removed, no lock, no password, no cap,
  sweeps too greedy. Found and fixed on the way: `amount_kobo` accepted `"100000"` and
  `true` (pydantic lax) — now `StrictInt`; the `kuid_counters.next_serial` column holds
  the LAST serial issued, not the next (a wrong first integrity check flagged it).
  **Not verified:** real Paystack verify; the runner has never run under a supervisor on
  a host; nothing pages anyone (needs a Sentry alert rule); ADM-04 screen not built.
  Next: 2.4 (assisted cash payment, clubs = migration 0009, the admin console, the first
  super_admin) — or 2.3's remaining screen.
- **Not built:** expired-session sweep, outbox retention/scheduling (0.6 — the
  worker is started by hand today), admin UI (ADM-02 is API only), a way to
  appoint the first super_admin (today: SQL insert into `ops.user_roles`).
  `docs/KAFRIADA-CORE-Build-Tracker.pdf` predates most of this — update it.
- **Email delivery (Resend) and an OTP pilot channel — done 2026-09-22**
  (356c78b). Twilio still has no Nigerian sender ID (see "Outside the code"),
  so `OTP_CHANNEL=sms|email` is a stand-in: with `email` set and an email on
  file, phone-verification and password-reset codes go by email instead —
  refused in production. `outbox/email_providers.py` (Resend adapter, same
  transient/permanent split as Twilio's), `contexts/access/email_templates.py`
  (branded HTML). Registration takes an optional email, required only under
  the pilot channel. **Not built:** email as a trigger for anything besides
  OTP (verification decisions, payment receipts still only queue SMS).
- **A branded Flash component and a live resend countdown — done 2026-09-22**
  (ee812a2). `web/src/components/Flash.tsx` replaces the copy-pasted
  `.notice` divs on register, sign-in, forgot and confirm; `ResendCountdown.tsx`
  ticks the "ask again" wait down live and re-enables the button at zero, both
  inert without JavaScript. Caught and fixed a real bug on the way (the
  warn/bad/good icon was invisible — `currentColor` resolving to itself).
- **A downloadable wallet card, PNG and PDF — done 2026-09-22** (30900a9).
  `contexts/identity/card.py` renders it server-side with Pillow (already a
  dependency) — the same information as the on-screen card, a faint repeating
  ring instead of illustrated icons, three font families vendored into
  `assets/fonts/` (OFL). `GET /v1/public/athletes/{kuid}/card.png|pdf`,
  proxied from the web tier the same way the QR code is.
- **ADM-03, withdraw a verification — done and verified 2026-09-22** (00565a6).
  `find_by_kuid()` + `GET /v1/admin/verification/by-kuid/{kuid}` is the
  missing piece the API-only `revoke` route needed; `/admin/revoke` is the
  screen. Permission-matrix test passed against Supabase; the lookup itself
  live-checked with a real super_admin token against a real approved request
  and a draft one, correct in both. `revoke()` is covered by
  `test_verification.py::TestApprovalAndWithdrawal` (passed). A live curl of
  the revoke POST specifically was inconclusive — the Supabase link dropped
  mid-attempt (see Gotchas) — not a failure.
- **ADM-04, record a refund — built and verified 2026-09-22** (`f287008`).
  `GET /v1/admin/payments/{reference}` is a lookup the API never had (the
  reversal route only ever took a reference from Paystack's own dashboard,
  with nothing to preview it against first); `/admin/reversal` is the screen.
  Full live loop against Supabase with a real super_admin token: looked up a
  settled payment, recorded a refund, confirmed `already_reversed` on
  re-lookup, a second attempt correctly refused (409). One real bug found and
  fixed on the way: the lookup used `money_transaction()` (`kaf_money`),
  which has no grant on `ops.users`/`identity.athletes` — switched to the
  ordinary `transaction()` (`kaf_app`), which already has SELECT on
  `money.payments` and `money.ledger_entries`. `test_settlement.py` re-run
  clean the next day, against a private local PostgreSQL (Supabase's link
  dropped for the rest of that session — TCP-level, not a query timeout).
- **ATH-04, my payments — done and verified 2026-09-22** (`a2db088`).
  `list_payments()`, `GET /v1/payments`, `/payments` — every payment the
  athlete has ever started, newest first, same confirmed/checking/needs-a-
  check/not-completed language `/pay` already uses.
- **Paystack sandbox — RUN FOR REAL 2026-09-23, and it found a launch-blocking
  bug.** Test keys are in `api/.env` with `PAYMENT_PROVIDER=paystack`.
  1. **`.invalid` placeholder emails are refused.** `payments.kafriada.invalid`
     (RFC 2606's reserved TLD, chosen precisely because it never resolves) gets
     `400 "email" must be a valid email` from Paystack, which fails the whole
     checkout. **Every athlete without an email would have been unable to pay.**
     A test existed and asserted `email.endswith(".invalid")` — it passed
     because it ran against `FakeProvider`, which accepts anything. Default is
     now `payments.kafriada.ng`; the test now asserts a real TLD instead.
     `[USER]` confirm the domain and give it a **null MX** record (RFC 7505).
  2. **`fees` IS present** on a real `charge.success`/verify — so `decide()`
     does *not* freeze real payments. This was the other open unknown.
     ₦2,500 costs **13750 kobo** in fees, settling at **236250 kobo**
     (₦2,362.50) — the exact number for `.env`'s OPEN QUESTION A1.
  3. **The whole money path works end to end against real Paystack**: our
     `start_payment` → a real card charge → our `reconcile()` → exactly two
     ledger lines (250000 credit, 13750 fee debit) and one idempotency row.
     That is Stage 2 exit criterion 1 in substance, still in test mode.
  4. Paystack **rate-limits** `initialize` (429 after a handful in quick
     succession). Worth knowing before the burst test.
  Accepted domains checked: `kafriada.ng`, `payments.kafriada.ng`,
  `badellafarmandranch.site`. Still not done: no webhook has been received from
  Paystack (needs a public URL), so only the reconciliation path is proven —
  both share the same strict reader and idempotency key.
- **CRD-04, coordinator pays on behalf — done and verified 2026-09-23.**
  `POST /v1/lgas/{lga_id}/athletes/{kuid}/payments`
  (`payment.initiate_behalf`, scope `lga`), `/assist-pay`. `on_behalf_of` and
  `coordinator_id` are tagged on the row; two daily caps per coordinator (count
  and naira — **`[USER]` placeholders**, 20/day and ₦50,000/day, revisit from
  Wave 1's real figures). The payment receipt already reaches the athlete
  (built on the 2.3 notification work above). One real bug found and fixed:
  `mark_paid` excluded `on_behalf_of IS NOT NULL`, so an assisted payment would
  have settled money and moved nobody's verification to review. The load-
  bearing fix is the LGA check itself: `Requires(scope="lga")` only confirms
  the coordinator's *path* matches a grant, not that the *athlete named in the
  body* is in that LGA — without `_athlete_in_lga`, a coordinator could pay for
  any athlete in the country by keeping the path correct and naming someone
  else's athlete. `tests/test_payments_on_behalf.py` (10, incl. the cross-LGA
  case) plus the full suite pass clean against a real database, twice; a live
  HTTP round trip against the running server (Supabase) confirmed both the
  route-level 403 and the service-level 404.
- **2.3 outbox generalisation — done 2026-09-23.** A third event type,
  `notification.requested`, addressed to a **person** rather than a number or an
  inbox: the caller gives both wordings, and the worker resolves how to reach
  them at send time. `outbox.service.prefers_email()` is now the single place
  the pilot's channel rule lives, shared with the OTP path so they cannot
  drift. Two things this buys that a resolved address could not: a number
  changed after queueing is still the one used, and **a role with no grant on
  `ops.users` can still notify someone** — settlement runs as `kaf_money`,
  which by design cannot read that table, so a payment could not otherwise send
  its own receipt. Wired up: all four verification decisions, and a **payment
  receipt on settlement**, which did not exist at all before (half of a Stage 2
  exit criterion; the coordinator-pays-on-behalf half is 2.4, and the receipt
  already goes to `on_behalf_of`'s athlete rather than whoever pressed pay).
  Unreachable fails once and is kept as evidence rather than retrying; a
  delivered row keeps `user_id` and the address it actually reached.
  `tests/test_notifications.py` — 6, including the money-role privilege case.
- **ATH-02, edit my details — done and verified 2026-09-23** (migration
  0009). Gender, dominant side, secondary sport, years of experience — none
  of them captured at registration, all optional, all CHECK-constrained
  rather than a lookup table. `GET`/`PUT /v1/athletes/me`, behind
  `athlete.read_self`/`athlete.update_self` — both already seeded for the
  `athlete` role since migration 0001, so this closes a gap the schema had
  been sitting on since Stage 0. `/details`. **Verified against a private
  local PostgreSQL 15** (Supabase down all session — confirmed at the TCP
  level with nothing else running, not contention): migration applies and
  reverses cleanly, `check_migration_safety.py` clean, a live GET → PUT
  (valid) → PUT (invalid, correctly refused with the right field) → GET
  loop, `test_permission_matrix.py` and `test_route_manifest.py`, and a full
  `check:render` including a signed-in contrast/overflow audit of `/details`
  and `/payments` themselves. Repeat migration 0009 against Supabase once
  it's reachable. **Also fixed while verifying:** `docs/TODO.md`'s screen
  count and "empty contexts" line had both gone stale since 2.2 — corrected
  (22 of 46 screens built, not 12; `media` and `verification` have not been
  empty contexts for a while).
- **Migration 0010, clubs — done 2026-09-23.** `identity.organizations`,
  `teams`, `roster_members`. The at-most-one-open-membership rule is a
  partial unique index on `athlete_id` alone — global, not per-team, because
  CLB-03's "accepting an invitation moves you" is a system-wide rule, not a
  per-squad one. `career_events.club_id`, left bare since migration 0002 for
  exactly this table, now has its foreign key. `club.create` moved to the
  `athlete` role — the one role every account already holds, which is what
  CLB-01's "any signed-in user may register a club" actually means here;
  coordinators keep it too, for CLB-01's own manual-entry fallback.
  **Verified:** applies, reverses and re-applies cleanly against both a live
  Supabase (through the pooler) and a from-scratch local PostgreSQL 15; the
  full suite passed clean on the local instance. Two false alarms chased and
  ruled out along the way, neither caused by this migration — full detail in
  `docs/BUILD-LOG.md`. **Schema only:** no service, routes or screens yet —
  CLB-01 through CLB-04 and ATH-05 are next.

- **CLB-01 register a club and CLB-02 club dashboard — done and verified
  2026-09-24.** `POST /v1/clubs`, `GET /v1/clubs/{club_id}` (scope `club`),
  `/clubs/new`, `/clubs/[id]`. A club is an organization + one default team + a
  `club_admin` grant scoped to its id; new clubs are `pending_review` and nothing
  approves them yet. 15 tests in `tests/test_clubs.py`, isolation proved red by
  mutation. **Not built:** CLB-03/04, ATH-05, remove player, edit details, approval.
  `check-no-payout-path.sh` now ignores line numbers when matching its allowlist —
  add a new false positive by pasting its printed line into the script.
- **CLB-03 invite, ATH-05 my clubs, remove player, club approval — done and
  verified 2026-09-25** (migration 0011: `club.approve`, held by `super_admin`).
  `/clubs/[id]/invite`, `/clubs`, `POST /v1/admin/clubs/{id}/approve|suspend` (no
  screen). One active club per athlete; accepting moves them in one transaction.
  14 tests in `tests/test_club_roster.py`; the permission matrix covers the new
  routes. **Not built:** CLB-04, edit club details, an approval screen.
- **CLB-04, verify the club — done and verified 2026-09-25** (migration 0012).
  `money.payments.org_id`, `club_verification_requests`/`_decisions`, `club_document`
  media, `payments.service.start_club_payment`, settlement branch, `/clubs/[id]/verify`.
  Reviewer is a `super_admin` under `club.approve` via API only. 12 tests; real Paystack
  accepted a ₦15,000 checkout. **Not built:** revoke, club-document purge, reviewer screen.
- **CRD-01 coordinator dashboard, CRD-03 find an athlete, edit club details — done and
  verified 2026-09-27.** `/coordinator`, `/coordinator/find`,
  `GET /v1/lgas/{id}/dashboard|athlete-search` (an athlete outside the LGA is "no
  results", not a refusal), `PUT /v1/clubs/{id}`. 8 + 3 tests. **Not built:** CRD-06.
- **The local test database moved** to `C:\Users\HP\.kaf-localdb` (port 54329, password
  `localtest123` for every role, from the recipe above) after Windows cleaned the old one in
  Temp. Start it with `pg_ctl -D C:/Users/HP/.kaf-localdb/pgdata -o "-p 54329 -c
  listen_addresses=127.0.0.1" -l C:/Users/HP/.kaf-localdb/pg.log start`.
- **Admin console and the first super administrator — done and verified 2026-09-27.**
  `/admin` (ADM-01), `/admin/users` (ADM-02), `/admin/clubs`, `/admin/club-verification`,
  `/admin/audit` (ADM-06), `GET /v1/admin/overview|users|roles|clubs|audit`. **The first
  super administrator:** `cd api && .venv/Scripts/python.exe -m kafriada.appoint --phone
  0803XXXXXXX --reason "founding administrator"` — the person must have registered and
  confirmed their number. Club-scoped roles can be granted (the club must exist).
  18 tests. **Not built:** ADM-01 state subset, phone reset, audit export.
- **CRD-06 bulk QR card printing — done and verified 2026-09-27** (migration 0013,
  `identity.card_prints`). `/coordinator/cards`, `GET /v1/lgas/{id}/cards|cards.pdf`,
  `POST .../cards/printed`. Print stylesheet: eight cards to an A4 sheet at credit-card size;
  PDF for browsers that cannot print. 8 tests. **Restart the API and web from a shell
  without `DATABASE_URL_*`/`OTP_CHANNEL` exported**, or the API reads the local test
  database and answers 401 to every real session.
- **Club leftovers — done and verified 2026-09-27:** revoking a verified club
  (`POST /v1/admin/club-verification/{id}/revoke`, `/admin/clubs/[id]/revoke`, ADM-03's
  reason-and-password shape) and the 30-day purge of a club's document, joined into the
  hourly `documents` job. 17 tests total in `tests/test_club_verification.py`.
- **Interface overhaul — done and verified 2026-10-03.** Same identity, new structure:
  site header (no-JS `<details>` menu on phones; reads no cookie, so cached pages stay
  cached), footer, `PageHead`, tabs (`SubNav`, `CoordinatorNav`), an admin sidebar
  (`AdminShell`), stat tiles, tables that restack under 720px, `/me` as a hub.
  *Superseded 2026-10-06: the redesign removed this stylesheet (see below).*
- **Full registration and email confirmation — done 2026-10-03** (migration 0014). Every
  athlete field required (see `contexts/identity/profile.py`, mirrored in
  `web/src/lib/profile.ts`); sign-in refuses (409, no session) until the email is confirmed
  with a code (`/v1/email/code|confirm`). `REQUIRE_PHONE_CONFIRMATION` is off until Twilio.
  Privacy notice v1.1. Tests build a valid athlete with `tests/_registration.py`;
  `make_user` creates a confirmed email. **The ID is issued at registration and
  unverified athletes may join clubs** (decided 2026-10-03; the badge marks the difference).
- **Club sign-up — done 2026-10-03** (migration 0015). Clubs sign up publicly
  (`/clubs/register`, `POST /v1/clubs/register`): representative account + club, the club
  `unconfirmed` (hidden, unapprovable) until the representative's email is confirmed.
  Full club record validated in `contexts/clubs/profile.py`, rendered by
  `web/src/components/ClubFields.tsx`. Athletes lost `club.create`; staff register at
  `/clubs/new` (admins `POST /v1/clubs`, coordinators `POST /v1/lgas/{lga}/clubs`). Tests:
  `tests/_club_helpers.py` (`sign_up_club`, `registers_clubs`).

- **Frontend redesign, Phase 0 — done 2026-10-06** (`e4d2025`, branch `redesign`). Every
  style, class name and font removed; pages render bare HTML through the same server
  actions; football only (`PILOT_SPORT`); web copy says KAFRIADA NET. `web/KEPT.md` lists
  what carried over.
- **Frontend redesign, Phase 1 — done 2026-10-06** (`48244da`). Tokens in
  `web/src/styles/tokens.css` (the only place a colour, size or duration is written;
  Tailwind v4 reads them, default palette off). Fonts: Fira Sans Condensed 800 italic,
  Andika, Geist Mono — the plan's Barlow/Atkinson lack the Hausa letters ɓ ɗ ƙ ƴ.
  Logo SVGs in `web/public/brand/` (regenerate: `scripts/design/`). Icons only through
  `components/icons`. Strings in `web/messages/en.json` (next-intl). `/styleguide` runs
  with `STYLEGUIDE=1`. **Waiting on the user's style-guide approval before Phase 2.**
  Cross-document view transitions are off: they stalled no-JS form round trips in Edge.
- **Frontend redesign, Phase 2 — done 2026-10-06.** Components in `web/src/components/ui/`
  (every state at `/styleguide/components`), illustrations in `components/illustrations`.
  New gate: `npm run check:a11y` (axe, needs the web tier up; `STYLEGUIDE=1` adds the style
  guide). Links are underlined by default. A `@container` element needs an explicit width.
- **Frontend redesign, Phase 3 — done 2026-10-06.** PUB-01–05 and AUT-01–05 rebuilt; new
  AUT-03 at `/register/done`. **PUB-01 lives on the Pages Router** (`web/src/pages/a/[kuid].tsx`,
  `unstable_runtimeJS: false`) for zero JavaScript; `_app` writes the font variables to
  `:root`. Share image at `/og/[kuid]`. Fonts are local subsets (`scripts/design/subset_fonts.py`).
  Full no-JS registration: `CODE_CMD="api/.venv/Scripts/python.exe scripts/outbox_code.py"
  node web/scripts/e2e-register.mjs` (writes a throwaway athlete; dispatcher stopped).
  **Budget decided 2026-10-07 (option A):** see the Pages Router line below.
- **Frontend redesign, Phase 4 — done and verified 2026-10-06** (Paystack gate passed). ATH-01–05 and
  VER-01–05 on `AthleteShell` (tab bar). Backend card PNG/PDF redrawn in the new design
  (`contexts/identity/card.py`, fonts and logo in `api/src/kafriada/assets/`). Paystack's
  checkout has a Cloudflare bot check: `web/scripts/e2e-verify.mjs` stops at the hand-off;
  a person pays with test card 4084 0840 8408 4081, then stage 2 (`REFERENCE=…`).
- **Frontend redesign, Phase 5 — done 2026-10-06.** CLB-01–04 rebuilt; `web/scripts/e2e-club.mjs`.
  Approve/invite/accept needs a super administrator (none exists: appoint wants a confirmed
  phone). Test staff: `cd api && .venv/Scripts/python.exe ../scripts/dev_staff.py` (dev only).
- **Frontend redesign, Phase 6 — done 2026-10-06.** CRD-01–04 and 06 on `CoordinatorShell`.
  `/unavailable` is the no-JS PUB-05 when the API cannot be reached (`lib/api.ts` redirects
  page GETs; `middleware.ts` passes the path). Logo `Spinner` in every SubmitButton.
  **Restart the API after long test sessions**: its pool went stale (10–40 s per call).
  Open: CRD-05 (no API), cash is 3 taps.
- **Sign in with a phone number or an email — done 2026-10-07.** One field; the API's
  `_identifier_clause()` decides (an `@` means email). Sign-in, confirm, resend and reset
  all accept either; failures still get one answer.
- **Frontend redesign, Phase 7 — done 2026-10-07.** Admin console on `AdminShell`
  (`data-console` scopes base styles for native controls and tables in `globals.css`).
  Old shared components are adapters onto `components/ui`. ADM-05 and ADM-07 have no API.
  Staff sessions end after 30 idle minutes: get a fresh token before admin audits.
  Next: Phase 8, polish and ship.
- **CRD-05 cash settlement — done and verified 2026-10-07.** `GET /v1/lgas/{lga}/settlement`
  (+ `.csv`, `payment.read_scoped`), `/coordinator/settlement` ("Cash" tab): collected vs
  confirmed vs outstanding, own collections by default. 6 tests.

- **ADM-05 LGA rollout and ADM-07 data requests — done and verified 2026-10-07** (migration 0016,
  applied to dev Supabase). `/admin/rollout`, `/admin/data-requests`; `GET/POST /v1/admin/lgas…`,
  `/v1/admin/data-requests/…`. Erasure is anonymisation; an erased person's public profile is a 404.
  The local test database is large enough that `TestMediaFindings` and `test_notifications.py` fail
  on sampling and outbox backlog; recreate it before trusting those two.

- **Public pages on the Pages Router, zero framework JS — done 2026-10-07.** `/`, `/find`,
  `/sign-in`, `/register` (and PUB-01) are `web/src/pages/*` with `unstable_runtimeJS: false`,
  framed by `components/PublicDocument.tsx`. Their forms post to `app/forms/[form]/route.ts`,
  which runs the same server actions and turns their redirect into a 303; it applies Next's
  cross-site check (`lib/same-origin.ts`). Register loads only `public/enhance.js` (phone
  grouping + busy button; **keep it in step with `lib/phone.ts`**). A Pages page reads the
  session cookie name from `lib/session-cookie.ts`, never `next/headers`. Budgets in
  `check:render`: PUB-01 60 KB/no script; the rest 150 KB/50 KB script.

- **Phase 8 gate — met 2026-10-07.** Every error state is in the style guide; `check:render`
  covers 320–1440px; Lighthouse 100 on landing, find, sign-in, PUB-01 (register 93 perf).
  Left: a Hausa reviewer for `messages/ha.json`, the motion pass, hairline figures.

- **Phase 8 motion pass — done 2026-10-07.** The net (`IconGoal` on done notices), the run
  (`RunRail`, CSS `:has(:valid)`, zero JS), `CountUp` on dashboards, `Tilt` on the card.
  No swipe on the review queue (it would skip the checked tick); view transitions stay off.

- **Hairline figures, offline vs site-down — done 2026-10-07.** Figures:
  `scripts/design/build_figures.py` → `web/public/figures/`, swapped in by `public/delight.js`
  on capable devices only (`data-figure` on illustrations). The
  service worker shows `/offline` or `/offline/server`; bump `CACHE` in `public/sw.js` when either
  changes. Phase 8 done except the Hausa review (on hold).

- **Page-load bar and test-address suppression — done 2026-10-07.** `NavProgress` is a top
  progress bar plus a busy state on the pressed `Button` link. Resend is never called for a
  reserved test domain (`email_providers.reserved`). **Testing OTP without email:** register or
  ask for a reset, then `api/.venv/Scripts/python.exe scripts/outbox_code.py <email>`.

- **Isometric figures — done and verified 2026-10-08.** `web/src/components/iso/` (server-drawn
  SVG; green = lit), on the landing page, AUT-03, /me ("Your ground"), /verify, CLB-02, CRD-06,
  ADM-05 and the error/offline pages. Every state at `/styleguide/figures`; PNG preview:
  `node scripts/iso-preview.mjs <dir>`; after changing a figure run `node scripts/iso-export.mjs`
  (error.tsx loads its file; print copies in `docs/design/print/`). A floodlight in a scene must be
  framed with `towerBounds()`, or its head is clipped.

- **Administrator console redesign — done 2026-10-08.** `AdminShell` is an app frame with a
  permanent sidebar; components in `web/src/components/console/`; `Button size="sm"` and
  `quietDanger` are the console's controls. The console's CSS lives in `app/admin/console.css`
  (admin-only) — put console styling there, not in `globals.css`, to keep public pages in budget.

- **Deployment: web tier key, visitor addresses, Paystack webhook, Render Blueprint — done
  2026-10-08.** API `INTERNAL_API_KEY` = web `KAFRIADA_INTERNAL_KEY` (required in production);
  web `CLIENT_IP_HEADER` (`x-forwarded-for` on Render, `cf-connecting-ip` behind Cloudflare);
  Paystack webhook URL `https://<site>/webhooks/paystack`. `render.yaml` defines all three services.
  Code lives on `decobwebs/kafriadanet_backend` (remote `decobwebs`) as well as `origin`.

- **Club stage three, codes sent on the deployed site — done 2026-11-03** (migration 0018).
  The API runs `kafriada.jobs` on a thread when deployed (`RUN_JOBS_IN_PROCESS`, unset = on
  outside local). Stage two ₦5,000 in the pilot; stage three ₦100,000
  (`/clubs/[id]/stage-three`, `/admin/club-stage-three`); player limits 50/50/70. Media can
  belong to a club (`media_files.org_id`). **Migrate locally as `kaf_migrate`**: tables made
  by the admin role miss the default grants. Live site: `kafriadanet-frontend.vercel.app`
  (Vercel builds `decobwebs/kafriadanet_frontend`, a copy of `web/`; push a sync commit
  authored by decobwebs, or the Hobby plan blocks the deploy). Live API:
  `kafriadanet-backend.onrender.com` (from `decobwebs/kafriadanet_backend`).

- **CEO direction and CORE, Phase 1 step 1 — done 2026-12-10.** The CEO's minutes fix
  the CORE app's five menus (Home, Club, Profile, Community, Marketplace) and three
  phases: Phase 1 identity, clubs, community and league information; Phase 2 transfers;
  Phase 3 marketplace. The developer's CORE screens (`web/src/components/core`,
  `/core/*`, `/profiles`) are in `web/` behind sign-in; `coreAccount.ts` fills them from
  the account and offers only roles it holds. Everything not yet in the API says
  "Preview". **Dev Supabase is at migration 0018; 0019 is not applied there** (the
  public profile endpoint 500s on it). Put CORE styling in `styles/core.css`, never
  `globals.css`; the homepage's styles are `styles/home.module.css`.

- **Shirt numbers and club officials — done 2026-12-10** (migration 0020, CEO 7.2/7.3).
  `PUT /v1/clubs/{id}/roster/{roster_id}/jersey`, `POST|DELETE /v1/clubs/{id}/officials…`;
  an Officials tab and a number form on `/clubs/[id]`. Applied to the live Supabase 2026-12-10 (with 0019).

## Next tasks, in order
1. ~~Fix phone→identity leak (privacy bug).~~ Done 2026-09-11.
2. ~~Registration copy promised an SMS code that is never sent.~~ Done 2026-09-11,
   and restored 2026-09-12 now that the code flow exists — true as soon as a
   provider is configured; with `SMS_PROVIDER=none` the code is only queued.
3. ~~1.2 Access~~ Done 2026-09-11 (see Status for what is deliberately not built).
4. ~~OTP via outbox~~ Done 2026-09-12. Waiting on Twilio credentials: set
   `SMS_PROVIDER=twilio` with the account SID, auth token and Messaging Service
   SID in `api/.env`, then run the dispatcher. Nothing else changes.
5. ~~Per-address rate limits~~ Verified 2026-09-20 on a local database, three
   faults found and fixed (see Status). Repeat on Supabase when it is reachable.
6. **0.6 deploy pipeline** — code done 2026-09-12; blocked on accounts: a staging
   Supabase project, a host (Fly/Render/Hetzner — decide), a Sentry project, and
   the `staging` GitHub Environment with `STAGING_DATABASE_URL_MIGRATE` and a
   required reviewer. Then build the images once for real.
7. Stage 2 (ledger & Paystack, media & verification, outbox jobs, assisted cash
   payment & clubs) — do not compress. Then Stage 3 launch readiness.
   **The full, ordered list — every remaining item, screen and decision — is
   `docs/TODO.md`. Start there.**
8. ~~ADM-03~~ / ~~ADM-04~~ / ~~ATH-04~~ / ~~ATH-02~~ — all built and verified
   2026-09-22/23 (see Status; ATH-02 and ADM-04's suite re-run against a
   private local database, Supabase down the whole stretch — repeat migration
   0009 there once it's back).
9. ~~2.3 outbox generalisation~~ and ~~CRD-04~~ — done and verified
   2026-09-23 (see Status).
10. ~~Migration 0010, clubs~~, ~~CLB-01~~, ~~CLB-02~~, ~~CLB-03~~, ~~ATH-05~~,
    club approval (API), ~~CLB-04~~ — done and verified 2026-09-24/25 (see Status).
    CRD-01, CRD-03, edit club details, the admin console (ADM-01, ADM-02, ADM-06,
    club approval and review) and the first super administrator are done 2026-09-27.
    CRD-06 and the club leftovers (revoke, document purge) are done too.
    **Next in line:** Stage 3 launch readiness — see
    `docs/TODO.md`.

## Outside the code (block launch, not build)
Paystack business verification needs current CAC registration (1–3 weeks; nobody
has checked it is current). **Twilio account + Nigerian sender ID registration**
(replaces the Termii sender ID; the regulatory paperwork is the same shape and
nobody has started it). LGA code sign-off.

## Commits
End messages with `Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>`.
Push to `origin main` (github.com/kafriadadev/kafriadadev_backend).

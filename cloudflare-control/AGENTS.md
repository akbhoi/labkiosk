# LabKiosk Cloudflare Control Plane — AI Agent Codex

> **Scope:** This document is the authoritative architectural specification and coding standard for the **Cloudflare Workers Control Plane**, Cloudflare D1 database, Web Crypto authentication, edge routing, multi-tenant scoping, and HTML/UI generation.
> For the client Debian 13 operating system and installer, refer to [`distro-builder/AGENTS.md`](../distro-builder/AGENTS.md). For the global invariants, see the root [`AGENTS.md`](../AGENTS.md); the client ↔ Worker contracts (telemetry, enrolment, commands, broadcast state, remote control) are in [`.agents/skills/labkiosk-core/SKILL.md`](../.agents/skills/labkiosk-core/SKILL.md).

---

## 1. System Architecture Map

```text
cloudflare-control/
├── relay/razorpay/                    # Cloud Run function the Worker creates Razorpay payment links through (Razorpay refuses Workers: HTTP 525); docs/DEPLOYMENT.md
├── migrations/                         # Cloudflare D1 SQL migrations (0001..0029)
├── .dev.vars.example                   # Local secrets template for `wrangler dev`
├── wrangler.jsonc                      # Routes, D1, the platform resources (Rule 2d), AI, hourly cron
├── tsconfig.runtime.json               # Test runtime: maps `cloudflare:workers` to test/shims/
├── src/
│   ├── index.ts                        # Edge router, REST APIs, scheduled(), queue()
│   ├── org_hub.ts                      # OrgHub Durable Object: one per organization (Rule 2d)
│   ├── hub.ts                          # The only way to reach a hub; required-bindings check
│   ├── local_do.ts                     # In-process OrgHub runtime for tests and Node development
│   ├── database.ts                     # getDatabase(), isLocalEnvironment()
│   ├── portal_url.ts                   # A workstation's portal URL from its connection details
│   ├── custom_hostnames.ts             # Cloudflare for SaaS custom hostname jobs
│   ├── custom_hostname_workflow.ts     # The Workflow that runs those jobs with durable retries
│   ├── boot_report.ts                  # Workstation boot reports, Errors & Warnings (Rule 2e)
│   ├── bug_reports.ts                  # Opt-in automatic GitHub bug reports (Rule 2e)
│   ├── releases.ts                     # Over-the-air releases: RELEASES bucket sync, channels, the offer (Rule 2d)
│   ├── release_notes.ts                # GitHub releases and their AI-written summaries, for /download
│   ├── markdown.ts                     # Markdown to escaped HTML, for /docs
│   ├── docs_content.generated.ts       # wiki/ as a module (tools/build-docs.mjs; `pnpm run docs`)
│   ├── guides_content.generated.ts     # guides/ (articles at /guides) as a module (tools/build-guides.mjs; `pnpm run guides`)
│   ├── seo.ts                          # robots.txt, sitemap, ads.txt, the AdSense code and its pages, noindex outside public pages, Zaraz CSP
│   ├── signup.ts                       # Registration and the contact form, each with an email code; Remote Control requests
│   ├── geo.ts                          # Countries for registration: calling codes, states, postal and tax ID formats; one table for the server's checks and the form (/assets/geo-<hash>.json)
│   ├── two_factor.ts                   # Two-factor sign-in (emailed code by default, optional passkeys and TOTP app, recovery codes), sign-in alerts
│   ├── webauthn.ts                     # Passkeys: CBOR, authenticator data, ES256/RS256 verification with crypto.subtle
│   ├── sso.ts                          # Staff single sign-on (Google Workspace, Microsoft Entra ID): OIDC code flow + PKCE, ID tokens verified with crypto.subtle, then continueSignIn
│   ├── turnstile.ts                    # Optional Cloudflare Turnstile on the registration code, the contact code and sign-in
│   ├── phone_verify.ts                 # Optional Firebase SMS code at registration: the Worker verifies Firebase's ID token (RS256, crypto.subtle)
│   ├── phone_link.ts                   # Emailed one-time link that verifies an existing organization's phone by SMS (/verify-phone)
│   ├── status.ts                       # Status checks (5-minute cron), daily counts, incidents; /status, /api/health
│   ├── addresses.ts                    # Generated console addresses; a chosen one (and the homepage) on request, kept beside it; the feature tip
│   ├── monthly_summary.ts              # Last month in numbers on Workstations, from recorded usage; never emailed
│   ├── exams.ts                        # Exam mode: schedule, hold a group on the exam site, events, report, purge
│   ├── partners.ts                     # Certified hardware and the reseller directory on /hardware
│   ├── plans.ts                        # Plans and prices, the workstation limit, licensed and unlicensed workstations
│   ├── plan_sync.ts                    # Apply a plan to the workstations (rebalance, reset, notify the hub)
│   ├── plan_routes.ts                  # /api/plan, /api/billing (Razorpay), /api/super/education
│   ├── education.ts                    # Education applications: emailed code, certificate in R2, review
│   ├── billing.ts                      # Razorpay Payment Links, signatures, recording a payment
│   ├── billing_documents.ts            # Proformas (before a plan ends), the invoice/proforma page and its private link, GSTR-1 CSV
│   ├── qr.ts                           # Dependency-free QR encoder (byte mode) for a proforma's payment link
│   ├── inbox.ts                        # Super Admin Tasks/Mail API, filing inbound mail (MailIntake, email())
│   ├── conversations.ts                # Conversations, messages, organization profiles, email codes (D1)
│   ├── mail.ts                         # Outbound email: hands each message to labkiosk-email-routing (MAILER), EMAIL as fallback
│   ├── mail_store.ts                   # Incoming originals in R2 under mail/, markers under mail-pending/
│   ├── mime.ts                         # Dependency-free parser for incoming email
│   ├── guard.ts                        # Tenant resolution, authorization, CSRF origin guard (MANDATORY)
│   ├── escape.ts                       # HTML / attribute / JSON escaping & safe URLs (MANDATORY)
│   ├── db.ts                           # D1 Database queries, SCHEMA_SQL, tenant seeding, audit
│   ├── demo.ts                         # The three platform demo organizations (web/local/docker)
│   ├── auth.ts                         # Native Web Crypto PBKDF2 authentication, CSP nonces
│   ├── d1_adapter.ts                   # Node 22+ native `node:sqlite` mock for local unit tests
│   ├── ui.ts                           # Organization admin console: picks the page, fills the shell
│   ├── ui_admin_shared.ts              # Tenant API scope + header counters
│   ├── ui_admin_workstations.ts        # One module per admin page (Rule 5f): its markup, its
│   ├── ui_admin_apps_web.ts            #   client script together.
│   ├── ui_admin_staff.ts               #   apps_web unifies broadcasts, portal apps and
│   ├── ui_admin_settings.ts            #   the domain allowlist in three tabs
│   ├── ui_admin_updates.ts             # Settings -> Updates: the organization's update channel
│   ├── ui_tokens.ts                    # The one declaration of the design language: colours,
│   │                                   #   radii and easing, plus the legacy aliases the public
│   │                                   #   pages were written against
│   ├── ui_layout.ts                    # Shared shell: icon rail, view tabs, primitives
│   ├── ui_landing.ts                   # Public marketing & docs (/, /features, /specs, /pricing, /download, /docs)
│   ├── ui_org_home.ts                  # The organization homepage at the subdomain root (/)
│   ├── ui_portal.ts                    # User Portal at /home (cards grid)
│   ├── ui_super.ts                     # Super Admin Master Console (/super)
│   ├── ui_two_factor.ts                # The Two-factor sign-in tab (Settings, and System in the super console)
│   ├── ui_admin_sso.ts                 # Settings → Security: the Single sign-on card
│   ├── ui_super_inbox.ts               # Its Tasks and Mail panes (/super/tasks, /super/mail)
│   ├── ui_super_releases.ts            # Its Releases pane (/super/releases): classify, withdraw, revoke
│   ├── ui_legal.ts                     # Legal compliance pages (/privacy, /terms, /content-policy, /dpa, /terms/bug-reports)
│   ├── ui_status.ts                    # Not-found / suspended / pending organization pages
│   ├── ui_status_public.ts             # /status body: component strips and incidents
│   ├── ui_super_status.ts              # Super Admin -> System -> Status & incidents
│   ├── ui_admin_exams.ts               # Admin -> Exams: schedule, live board, CSV report
│   ├── ui_admin_overview.ts            # Admin -> Overview (/admin): what needs attention, numbers, shortcuts
│   ├── ui_admin_reports.ts             # Admin -> Reports: Usage, Errors & Warnings, Activity log
│   ├── ui_admin_account.ts             # Admin -> My account: the signed-in account's password and two-factor sign-in
│   ├── ui_admin_plan.ts                # Admin -> Plan & billing: plan, tiers, seats, staff cap, invoices, trial, Education, licences
│   ├── ui_super_education.ts           # Super Admin -> Tasks -> Education: review applications
│   ├── ui_verify_phone.ts              # /verify-phone: texts the number on record and sends Firebase's token
│   └── types.ts                        # Strict TypeScript interfaces
└── test/
    ├── worker.test.ts                  # Multi-tenant automated integration & security test suite
    ├── dump_admin_html.ts              # Renders the four console pages from fixed inputs (Rule 5f)
    ├── dev_server.ts                   # Runs the worker under Node on the in-memory database
    └── shims/                          # Node stand-ins for `cloudflare:workers`
```

---

## 2. Invariant Rules for Control Plane & Edge Workers

### Rule 1: Zero NPM Dependencies in Cloudflare Worker

- The Cloudflare Worker control plane uses **0 runtime npm dependencies**.
- Hashing and session cryptography **must always use `crypto.subtle`** (Web Crypto API):
  - Algorithm: `PBKDF2-HMAC-SHA256`
  - Salt: 32 cryptographically random bytes (`crypto.getRandomValues`)
  - Iterations: 100,000
  - Key derivation: `deriveBits` producing 256 bits, encoded in hexadecimal.
- Never add external routing libraries, auth frameworks, or heavy database ORMs. Keep cold start under 10ms.

### Rule 2: Multi-Tenant Scoping, Privacy Isolation & Delegation

- Every database query in `db.ts` dealing with devices, commands, sessions, or portal apps **must filter by `tenant_id`**.
- Live workstation state belongs to the organization's **OrgHub** (Rule 2d), which is named by tenant id, so one organization's hub never sees another's workstations. `client_devices` in D1 is the registry it writes back to.
- **Nothing that two requests must agree on lives in module memory** — worker isolates are per-colo and short-lived. The active broadcast (`tenants.broadcast_url` / `broadcast_epoch` organization-wide, `client_devices.broadcast_url` / `broadcast_epoch` per workstation) and a workstation's VNC password (`client_devices.vnc_password`) are rows in D1; who is connected and the command queue are the hub's. The isolate's verified-device-token cache (`guard.ts`, 60 s) is a cache only: a removal also tells the hub, which refuses the workstation at once.
- **Subdomain Routing & Apex Redirection**: Organization admin dashboards are located at `/admin` on their own subdomain (`https://<subdomain>.<baseDomain>/admin`). Accessing `/admin` on the base apex domain redirects (302) to the authenticated organization admin's subdomain `/admin` (or `/super` for super admins). When a super admin accesses a specific organization admin sub-route (`/admin/workstations`, `/admin/broadcast`, etc.) on apex or dev without a query param, it routes to a demo organization's console rather than bouncing to `/super`: `local-demo` on a dev host, `web-demo` otherwise. Furthermore, whenever a console is rendered outside its dedicated subdomain (e.g. On apex or dev hosts), all internal navigation links preserve `?tenant=<subdomain>` to maintain session context.
- **Super Admin Privacy Isolation**: Super admins are strictly restricted from accessing any organization's admin console (`/admin`), workstation telemetry, or remote desktop/VNC channel *except* for the platform's three demo organizations, one per way of testing: `web-demo` (the hosted site), `local-demo` (a local VM) and `docker-demo` (the Docker simulator). Super admin privileges permit approving custom domains, managing interface catalogs, and system maintenance, but protect each organization's privacy. Super admins have full access (`*`) inside a demo.
- **A demo is a demo slug the platform owns** (`isDemoTenant()` in `src/demo.ts`): the slug alone never opens an organization, or one that registered the name before it was reserved would be exposed. `ensureDemoTenants()` creates any missing demo at startup, moves one owned by an earlier super admin account to the current one, and never adopts a demo name another organization holds. The demo names and the retired `demo` are reserved (`isReservedSlug()`), and a demo cannot be renamed, suspended or rejected. The single `demo` organization was deleted with all its data by migration `0013`. `local-demo` and `docker-demo` have no custom domain.
- **Granular Staff Delegation & Sub-admins**: Organization admins can delegate management functions by creating staff accounts (`tenant_users` table) with roles (`org_admin`, `sub_admin`, `operator`, `assistant`, `content_manager`) and granular permissions (`workstations`, `broadcast`, `portal`, `whitelist`, `staff`, `settings`, `updates`). Both are validated against those lists on the way in; `*` is never stored.
- **Delegation Never Escalates**: a staff member holding `staff` who is not a co-administrator may only grant permissions they hold, may not appoint an `org_admin`, and may not change or remove their own account or a co-administrator's (`staffDelegationProblem()` in `index.ts`). Adding staff refuses an email that already has an account (`409`) rather than linking another organization's user, and removing staff ends that account's sessions.
- **Customizable Subdomain & Settings**: Organization admins can customize their subdomain (`POST /api/tenant/subdomain`) and default home route (`home_route`: e.g. `/` vs `/home`). Remote Control needs no per-organization setting: it goes through the console's `RemoteRelay` Durable Object, and a `tunnelDomain` sent to `POST /api/tenant/settings` is ignored.
- **Never resolve a tenant by hand.** Call `resolveTenant()` in `guard.ts`. The `Host` header is authoritative; `?tenant=` / `X-Tenant` are honoured only on a local dev host, for a super admin (who may then open only the platform-owned demos), for a session that already owns that tenant, or on an explicitly public route.
- **Never write a route without a guard.** Every endpoint that reads or changes an organization's data calls `requireTenantAdmin()` or `requireTenantPermission()`; platform endpoints call `requireSuperAdmin()`; `/api/telemetry`, `/api/devices/ws`, `/api/devices/remote`, `/api/devices/boot-report`, `/api/devices/restart-report`, `/api/devices/disk-health` and `/api/devices/video-decoding` call `requireDevice()`. A route with no guard is a security vulnerability.
- A workstation's identity comes from its device token, never from the request body. `/api/telemetry` must ignore any `clientId` or tenant the payload claims, and a WebSocket carries only the identity the Worker verified (`hubUpgrade()` builds a fresh request).
- Only the `Host` header says where a request arrived. Never read `X-Forwarded-Host` (or any other caller-supplied header) to build a URL that is handed back to a workstation.

### Rule 2b: Interface Catalogs Are Platform Assets, Not Tenant Data

- `ui_catalogs` holds the translated interface text for the wizard and the kiosk top bar. It has no
  `tenant_id` and must not grow one: the product says the same thing to every organization, and a
  workstation asks for its language **before** it is enrolled, so there is no tenant to scope by
  and no credential to present.
- Writes are super-admin only (`POST /api/super/i18n`, `DELETE /api/super/i18n/<tag>`), pass the
  CSRF origin check, and are sanitised into a flat map of string to string with size and count caps
  before they are stored. Reads (`GET /api/i18n`, `GET /i18n/<tag>.json`) are listed in
  `isPublicTenantRoute()` for exactly that reason.
- The Super Admin console (`ui_super.ts`, rendered at `/super`) provides a dedicated management
  section for viewing, uploading, and deleting these catalogs. In strict accordance with Rule 5, all
  modal interactions, uploads, and deletions attach event listeners via `data-action` and
  `addEventListener`, completely avoiding inline event handlers.
- Nothing tenant-specific may be put in a catalog, precisely because it is served to everyone.

### Rule 2c: Workstation Groups & Batch Command Architecture

- **Workstation Groups Table (`workstation_groups`)**: Tenants can organize client devices into named groups (e.g. "Row 1", "Lab A", "Physics"). Devices link via `client_devices.group_name`.
- **Management Endpoints**:
  - `GET /api/groups`: List workstation groups for the tenant.
  - `POST /api/groups`: Create a new group (`{ name }`, 1–50 characters). Names are unique per
    organization, compared case-insensitively (`409` otherwise): membership is stored **by name**, so two
    groups sharing one would share members and deleting either would ungroup both. A unique index
    (`0012`) enforces it too, so two requests at once cannot both create the same name.
  - `DELETE /api/groups/:id`: Delete group and set member devices' `group_name` to `NULL` in one
    `db.batch()`; `404` for a group this organization does not have.
  - `POST /api/clients/group`: Assign devices to a group (`{ clientIds: string[], groupName: string | null }`).
    `groupName` must be an existing group (`404`), or empty/`null` to ungroup.
- **Batch Command Dispatch (`POST /api/command`)**:
  - Accepts `targets: string[]` (or legacy single `target: string`). Duplicates are dropped and
    `"all"` replaces any named targets, so a broadcast is queued once.
  - Hands the command to the organization's hub (`/enqueue`), which pushes it to connected
    workstations at once and keeps it 60 s for the rest, returning `{ status: "ok", count, commandIds }`.
- **A broadcast is recorded where it was addressed** (migration `0010`). `"all"` writes the tenant
  row; a list of workstations writes each one's `client_devices.broadcast_url` / `broadcast_epoch`.
  A reset is recorded as `NULL` with its own epoch, never erased. The hub hands each workstation
  the newer of the two, from the configuration it caches and reloads on `notifyConfigChanged()`.
  Recording only the `"all"` case is what sent a broadcast to selected screens back to the portal
  on the very next heartbeat, and let a subset reset clear everyone's broadcast.
- **Bounded batches**: at most `MAX_BATCH_TARGETS` (500) ids per request on both routes. D1 binds at
  most **100 parameters per statement**, so any `IN (...)` list is written in slices of
  `D1_IN_LIST_CHUNK` (90). An unbounded list is both a denial-of-service lever and a query that
  fails outright past ~97 ids.

### Rule 2d: One OrgHub Per Organization; D1 Is the Registry

- **Why.** Every workstation used to post a heartbeat every 3 s, and each one cost about eight D1
  queries, two of them writes carrying a screenshot. D1 is one database for every organization, so
  the fleet as a whole ran into its write ceiling at a few hundred online workstations. Now each
  organization has one **OrgHub** Durable Object (`src/org_hub.ts`, `idFromName(tenant.id)`), and
  a steady-state workstation costs D1 nothing.
- **What the hub owns:** who is connected and what each one shows (in memory and in socket
  attachments), the command queue (`commands`, `deliveries`, `revoked`, `meta` in its own SQLite;
  commands expire after 60 s; a command for `"all"` records one delivery per workstation), and the
  WebSockets of workstations (`/api/devices/ws`) and consoles (`/api/console/ws`).
- **What D1 still owns:** everything two requests must agree on (Rule 2) and the `client_devices`
  registry, written on connect, on disconnect, on a status change (batched by a 20 s alarm) and
  every 5 minutes for an unchanged workstation — never per ping or per frame.
  `tenants.online_workstations` is the hub's count, and `http_workstations` how many of those are
  on the HTTP heartbeat, so the super admin list needs no query per organization.
- **The HTTP heartbeat is paced by the hub.** Every heartbeat is a billed Worker request that wakes
  the hub, so its reply carries `heartbeatSeconds` (3 while a console is open or was used in the
  last minute, 15 otherwise) and `frames` (whether a console is showing that screen). An HTTP
  workstation is offline after missing two idle heartbeats (36 s).
- **Hibernation rules.** Sockets are accepted with `ctx.acceptWebSocket()` and tags (`device`,
  `device:<id>`, `console`); per-socket state lives in `serializeAttachment()` (≤ 16 KB); timers are
  alarms; the ping is `setWebSocketAutoResponse('{"type":"ping"}' → '{"type":"pong"}')`, which the
  edge answers without waking the hub — so the agent's ping must be those exact bytes. A plain
  field on the class is a cache that can vanish between two messages; anything a later message
  needs is in an attachment or SQLite.
- **Frames are watch-driven.** A console sends the ids it is showing; the hub tells exactly those
  workstations `{"type":"frames","on":true}` and relays their frames, never storing them. Nobody
  watching means no screenshots are taken at all. A console without its socket polls
  `POST /api/clients` with a `watch` list, which leases frames for 10 s.
- **Tenancy.** The Worker reaches a hub only through `src/hub.ts`; every call carries
  `x-labkiosk-tenant`, the hub binds itself to the first organization that calls it and answers
  `409` to any other. An upgrade is a fresh request carrying only the identity the Worker verified.
- **An admin change must reach connected workstations.** A route that saves anything a workstation
  sees — allowlist, portal apps, presets, mode, customization, subdomain, suspension, approval,
  custom domain — calls `notifyConfigChanged(env, tenantId)` after the write. The hub's 5-minute
  configuration cache is only the safety net. Removing a workstation calls `/remove-device`, which
  closes its socket with `4001`; a suspended organization's sockets close with `4003`.
- **Platform resources are required** (Rule 7): `ORG_HUB`, `AUDIT_QUEUE` (audit entries are
  queued and batch-inserted with `INSERT OR IGNORE` on their id), `AUDIT_ARCHIVE` (R2; the hourly
  cron moves audit rows older than 180 days there as NDJSON), `FLEET_METRICS` (Analytics Engine:
  connects and disconnects), `AUTH_RATE_LIMITER` (a coarse per-address limit in front of sign-in,
  registration and enrolment; the D1 lockouts stay authoritative, and a limiter fault is logged,
  not fatal), `CUSTOM_HOSTNAMES` (a Workflow that creates, polls and deletes Cloudflare for SaaS
  hostnames) with the secrets `CF_API_TOKEN` and `CF_ZONE_ID`.
- **Optional:** `AI` (Workers AI), the secret `GITHUB_ISSUES_TOKEN` and the variable
  `GITHUB_ISSUES_REPO` (`owner/repo`) switch on automatic bug reports (Rule 2e); without all
  three `bugReportRepository()` is `null` and no organization can turn them on. Never required.
  The R2 bucket `RELEASES` (`labkiosk-releases`) and the variable `RELEASES_BASE_URL` (the
  bucket's public https address, set in the Cloudflare dashboard) switch on over-the-air updates
  (`src/releases.ts`): without the bucket `GET /api/super/releases` answers `503`; without the
  address `GET /api/devices/update` answers `503` while a release is offered. The hub sends
  `release-available` to a workstation behind the release meant for it, a security release for
  its own line before the newest one (`updateTargetFor`; on connect, status change and config
  change; at most every 10 minutes, 60 after an error), and `install-update` only from
  `POST /api/clients/install-update`; `/api/command` accepts neither. `tenants.security_updates`
  (`next_boot` default, or `approval`; migration `0029`) decides whether a workstation stages a
  security release for its next boot by itself (phase 4). `tenants.lan_sharing` (off by default;
  `0030`) lets a site's workstations copy a release from each other (phase 5, `src/lan_sharing.ts`):
  the hub holds `release-available` back from all but two seeds per site for up to 60 minutes and
  answers `/lan-peers` for the offer's `lan`; site membership is live socket state, never D1.
- **Tests** run a hub in-process: `LocalHubNamespace` (`src/local_do.ts`) implements the parts of
  the Durable Object runtime the hub uses on `node:sqlite`, and `tsconfig.runtime.json` maps
  `cloudflare:workers` to `test/shims/`. Real sockets need workerd: `pnpm dev` (`wrangler dev`) runs
  every binding locally, while the Node `test/dev_server.ts` has no `WebSocketPair`, so agents fall
  back to the HTTP heartbeat there.

### Rule 2e: Errors & Warnings Are Not the Audit Log

- **The audit log records what people did; `workstation_issues` (`0016`) records what went wrong
  on a workstation.** A boot report (`POST /api/devices/boot-report`, `src/boot_report.ts`) keeps
  the newest outcome on `client_devices.image_version` / `update_*` (`0015`) and writes a failure,
  rollback, fallback or error to `workstation_issues` only — never `writeAuditLog()`. Settings →
  Errors & Warnings reads them (`GET /api/workstation-issues`, `settings` permission). One report
  per workstation per 60 s; the hourly cron deletes issues after 90 days.
- **A restart report** (`POST /api/devices/restart-report`) is one `workstation_issues` row per
  boot that ended without a shutdown (`unexpected_restart`, `watchdog_reset`), at most 24 a day per
  workstation. Its journal tail is `log_text` (`0031`), nulled by the cron after 30 days and read
  only through `GET /api/workstation-issues/log` (`settings` permission, filtered by `tenant_id`).
  It is never marked `pending` for automatic bug reports: a log is the organization's, not GitHub's.
- **A disk health report** (`POST /api/devices/disk-health`) lists the disks `labkiosk-health` found
  wearing out or failing: one `disk_health` row per disk and state (warning, or error when failing),
  at most 8 a day per workstation, never `pending` for bug reports. Healthy disks are never sent.
- **A video decoding report** (`POST /api/devices/video-decoding`) is not an issue: the latest one
  replaces the last on `client_devices.video_decoding` (`0043`, validated JSON) and `/api/clients`
  returns it as `videoDecoding`; the Workstations card shows it, in the warning tone when videos
  play on the CPU.
- **Automatic bug reports are opt-in per organization** (`POST /api/settings/bug-reports`,
  `settings` permission, `{ enabled, acceptTerms }`). Turning them on requires `acceptTerms` equal
  to `BUG_REPORT_TERMS_VERSION`; bumping that constant pauses every organization's reports until
  an administrator accepts again, and any change to the text of `/terms/bug-reports` is a new version.
  The opt-in change is audited (`settings.bug_reports`).
- **The hourly cron** (`processBugReports()`) takes `pending` issues, redacts them
  (`redactProblemText()`: URLs, hosts, addresses, e-mails, ids), links a repeat by `bug_signature`,
  asks Workers AI (`BUG_REPORT_AI_MODEL`) whether an open report matches, and files or comments on
  GitHub — at most 5 GitHub writes and 10 status read-backs per run. Nothing unredacted, and no
  organization or workstation name, leaves the platform.
- `bug_reports` has **no `tenant_id` on purpose**: one GitHub issue covers the same problem in
  every organization, so it holds only redacted text and the issue's number, title and status.
  Never add a tenant's name, workstation id or unredacted detail to it.
- **Every outside service is disclosed.** `/privacy` names each Cloudflare product the Worker
  binds plus GitHub and Google Fonts, and a test holds that list. Adding a binding or an outside
  service means adding it to the Privacy Policy (`ui_legal.ts`) and to that test, and, when it
  handles organization data, to the subprocessor list of the Data Processing Agreement (`/dpa`),
  which promises organizations 30 days' notice. The DPA is part of the Terms: changing its text is
  a new `terms` version in `LEGAL_DOCUMENTS`.
- **Ads stay on the platform's reading pages.** Google AdSense's code goes only on the pages
  `allowsAds` (`seo.ts`) lists: the landing page, the product pages, `/docs` and `/about`, on the
  platform host. Never on a form (sign-in, registration, contact), the legal pages, an organization's
  host, the consoles, the User Portal or a workstation. Those pages alone get AdSense's strict CSP
  (`'strict-dynamic'`, frames and connections to `https:`), because AdSense supports no host
  allowlist; every other page keeps the nonce-only policy. The loader is AdSense's own snippet with
  the response's nonce added and nothing else changed; a test holds all of this.
  Ads appear only in the positions `adUnitHtml` (`seo.ts`) draws, not by Auto ads: in-article (before a long
  documentation page's third section) and end-of-page (after the docs article, Features, Specs, Hardware and
  About), never on pages that end in buttons (home, Pricing, Download). Each unit's size per column width is fixed
  in `SITE_CSS` so nothing moves when it loads, and a position with no `ADSENSE_SLOT_*` variable draws nothing.

### Rule 3: The Schema Has Two Homes

- `migrations/` is what a deployed D1 database has; `SCHEMA_SQL` in `db.ts` builds the in-memory database that tests and local development use. Both must be changed together.
- Add a **new** numbered migration file (e.g. `0006_feature.sql`); **never** edit an applied migration.
- `test/worker.test.ts` compares the two schemas and fails on drift — column names, and, on the real
  SQLite engine, types, NOT NULL, defaults, primary and foreign keys, indexes (UNIQUE included) and
  CHECK constraints. The column-only check missed that `SCHEMA_SQL` had `idx_tenants_custom_domain`
  non-unique while production had it UNIQUE.

### Rule 3b: Rebuilding a Parent Table Must Never Cascade

- D1 cannot switch foreign keys off, and `DROP TABLE` deletes the table's rows first — which fires
  `ON DELETE CASCADE` even under `PRAGMA defer_foreign_keys = true`. Rebuilding `users` (or `tenants`)
  in place deletes every organization and session. This was demonstrated, not assumed.
- A CHECK or column-definition change on a parent table therefore follows `0011_organization_vocabulary.sql`:
  hold every affected row in `_hold_<t>` tables (`CREATE TABLE … AS SELECT`, no foreign keys), drop
  **leaves first**, recreate **parents first**, copy back with **explicit column lists** (production
  column order differs from `SCHEMA_SQL`), then drop the holding tables. Wrangler applies the file as
  one unit.
- Every such migration ships with a test that builds the database from the earlier migrations, seeds
  every affected table, applies it, and asserts identical row counts and an empty
  `PRAGMA foreign_key_check`. Export the production database first:
  `wrangler d1 export labkiosk-db --remote --output backup.sql`.

### Rule 3c: The Product Is for Any Organization

- Lab Kiosk serves companies, public bodies, libraries and schools alike. The tenant is an
  **organization**; its roles are `org_admin`, `sub_admin`, `operator`, `assistant` and
  `content_manager`; the staff permission is `staff`; the console's modules are Workstations,
  Apps & Web, Staff and Settings; the launcher is the **User Portal**. Migration `0011` renamed the
  stored values (`school_admin`, `teacher`, `lab_assistant`, `teachers`).
- A test renders every console page, the User Portal and the organization homepage and fails on
  "school", "teacher", "student", "lesson", "classroom" or "instructor". The landing page (which has
  an Education audience) and the legal pages are exempt.
- **Kept on purpose:** applied migrations `0001`–`0010` (never edited, and wrangler tracks them by file
  name); the interface-catalog keys `ui.classroom-workstation-setup`,
  `ui.i-understand-continue-to-the-lesson`, `ui.school-http-https-proxy-optional`,
  `ui.institution-subdomain` and the two `…-institution-edu` placeholders (translations already use
  them; only their English values changed); and `schoolName`, still sent beside `organizationName` in
  the enrolment and `/api/status` replies for agents installed before the rename.
- **Statements about the license describe the license.** `LICENSE` grants free use only to accredited
  educational institutions and non-commercial evaluation, up to 45 computers; everyone else needs a
  commercial or subscriber license. Never generalize those sentences to "organizations".

### Rule 4: Escape Everything Rendered & Safe URLs

- Tenant data is attacker-controlled: organization names, admin emails, portal card titles, and URLs arrive through registration or the admin console.
- Server-side, every interpolation into a `ui*.ts` template goes through `escapeHtml()` / `escapeJson()` from `escape.ts`. `escapeJson()` is required for anything inlined into a `<script>` block.
- Client-side, build DOM nodes and assign `textContent`. Never concatenate a value into `innerHTML`, and never place one inside an inline `onclick=` attribute — attach listeners and pass ids through `dataset`.
- **`escapeHtml()` / `escapeAttr()` do not exist in the browser.** Inside a template's client script
  (`\${...}` escaped in the TypeScript string) a call to them is a `ReferenceError` at runtime — the
  workstation group list crashed on every refresh that way. Use `el()` / `textContent` / `dataset` /
  `new Option()` and `replaceChildren()`. A test fails if any console script contains either name.
- URLs that will be navigated to, redirected to, or rendered as `href` must pass `safeHttpUrl()` first.

### Rule 5: Nonce CSP, No Inline Event Handlers, Hardened Headers

- Every HTML response is built with `buildHtmlHeaders(nonce, ...)` in `index.ts`:
  - Nonce-based `Content-Security-Policy`
  - HSTS (`Strict-Transport-Security`, HTTPS only)
  - `X-Frame-Options: DENY` & `frame-ancestors 'none'`
  - `Permissions-Policy`
  - `Cross-Origin-Opener-Policy: same-origin`
- Every `render*Html()` takes the response `nonce` and stamps `nonce="${escapeAttr(nonce)}"` on each `<script>`.
- **No inline event handler attributes anywhere** (`onclick=`, `onsubmit=`, `onmouseover=`, ...): they are blocked by the CSP. Use `data-action` attributes and delegated event listeners (or `addEventListener`).
- `test/worker.test.ts` renders every page and fails if any script lacks the nonce or any `on*=` attribute is detected.

### Rule 5b: Icon Rail, No Context Panel & Strict View-Switching Tabs

- The dashboard control planes (both Organization Admin `/admin/*` and Super Admin `/super/*`) share one shell: an **icon-only navigation rail** and a canvas that holds everything else.
  - **Icon rail (`.nav-sidebar`, `--sidebar-width: 68px`)**: navigation only. Each module (Overview, Workstations, Exams, Apps & Web, Staff, Reports, Plan & billing, Settings) is a 24 px icon named by a `.rail-tooltip` on hover and keyboard focus and by `aria-label` (no native `title`: the name would show twice); the current one carries `aria-current="page"`. The bottom-left avatar opens the profile menu beside the rail (user details, role badge, password/settings shortcut, theme, POST sign-out). At ≤ 1024 px the rail is a `--drawer-width` (240px) drawer with the names written out, since a phone has nothing to hover with.
  - **No context panel.** The sidebar used to carry a second panel under the navigation that repeated each page's view tabs and filters; tabs and sub-tabs read as one merged list. A page's view tabs (`.segmented-nav`), filters (`.filter-chips`, or a labelled `.chip-row`) and shortcuts (a button in `.page-head`) live in its canvas. Never render page controls in the rail, and never render one control in two places.
  - **Strict View-Switching Tabs (`.segmented-nav`)**: Top tabs in all consoles (`ui_admin_workstations.ts`, `ui_admin_apps_web.ts`, `ui_admin_staff.ts`, `ui_admin_settings.ts`, `ui_super.ts`) strictly switch view panes client-side without anchor jumping, synchronizing `?tab=...` via `history.replaceState`.
    - **Workstations Page Layout (`/admin/workstations`)**:
    - **In-Canvas Controls**: a `.controls-bar` above the toolbar with telemetry quick-filter chips (`.filter-chips`, `.filter-chip`, `.chip-badge` for `All`, `Online`, `Offline`, `Locked`) and a grid density switcher (`.density-toggle`, `.density-btn` for `Thumbs` and `Compact`); under it the **Groups** `.chip-row` (`#group-filter-chips`): one chip per workstation group with its member count and a delete button (`.chip-group`), `Ungrouped`, and `+ New group`. Status and group chips are one filter (`activeFilter`).
    - **Top Toolbar** (`.toolbar`): "Select All" and the selection count (`# selected`); `Lock` and `Unlock`; `Broadcast URL` (the one primary button), `Reset to Portal` and `Move to Group...`; a **Session & Power** menu (a `popover`, `.menu-popover`) holding `Clear Session`, `Reboot` and `Shutdown`; and, for accounts holding `updates`, an **Updates** menu holding `Check for updates` and `Install update`. The destructive commands sit one click further away because each interrupts whoever is at the screen; their button ids are unchanged. Each card shows an update line (image version and update phase).
    - **Main Viewport**: Workstations are partitioned into collapsible `.group-section` containers with header chevrons and group selection checkboxes, saving collapse states in `localStorage`.
  - **Super Admin Console Layout (`/super/*`)**:
    - **Rail**: `Overview` (`/super`: what needs the platform's attention, numbers, shortcuts; `ui_super_overview.ts`), `Organizations` (views Directory and Audit log), `Tasks`, `Mail`, `Billing`, `Releases`, `Platform` (`/super/platform`: Status & incidents, Usage, Hardware, Notifications, Legal, Catalogs). The account's own two-factor sign-in is `/super/account`, from the profile menu. `/super/system` and `/super/catalogs` answer `301` to where their views are now. Releases (`ui_super_releases.ts`) lists what the `RELEASES` bucket holds and classifies each release `Beta` or `Stable`, withdraws or revokes it.
    - **Views are declared once**: `viewsByTab` in `ui_super.ts` renders the in-canvas `.segmented-nav`. Tasks has `Requests`, `Subdomain changes` and `Custom domains` (an address request is a task and lives only there); Catalogs and System have two views each; Organizations is one directory with a status filter (`data-org-filter` chips, each with its count).
    - **Mail's view tabs are its folders** (`data-inbox-filter`: `Inbox`, `Unread`, `Read`, `Closed`, `Deleted`, deep-linked as `?view=`), with `New message` (`data-inbox-compose`) beside them. Delete moves a conversation to Deleted (`conversations.deleted_at`, migration `0022`); from there it is restored, or deleted for good (`POST …/trash | restore | delete`, the last `409` outside Deleted). An inbound answer restores it.
    - **Tasks and Mail filter by type** (`data-inbox-category`, `?type=`; a `.chip-row` above the list, as are Tasks' `Open / Decided / Everything` and Mail's mailboxes, `data-inbox-mailbox`): what a conversation is about (`CATEGORIES` in `conversations.ts`, `conversations.category`, migration `0024`), which is also the prefix of its tracking ID (`REG`, `RMT`, `SUP`, `SAL`, `BIL`, `LGL`, `GEN`, `LTR`; `LK` before 0024 still threads). Mail is typed by the address it was sent to, the contact form by its topic. New mail is written as a message or a formal letter (`LTR`).
    - **Every email is a template** (`cloudflare-email-routing/src/templates/`: `code`, `receipt`, `reply`, `decision`, `letter`, `alert`, `billing`, `invoice`, `notice`). A send site passes `template` to `sendMail()` / `sendOnConversation()`; the plain text it writes is the template's body. Never build email HTML in the controller: every email change (design, wording of a template, a code's subject, automatic headers) goes in `cloudflare-email-routing/` only. `sendMail()` hands the message to the email Worker (`MAILER`) and falls back to its own `EMAIL`. A new inbound conversation is answered with a `receipt` (`sendReceipt()` in `inbox.ts`): once a day per sender, never to an automatic message, a bounce or a no-reply address.
    - **The header's counters are centred** (`.canvas-header` is a three-column grid) and `html` reserves its scrollbar gutter, so they sit at the same place on every page of both consoles.
  - **User Portal App Launcher (`/home`)**:
    - **Instant Application Filter & Category Pills**: Features an accessible instant search box (`#portal-search`) and category pills bar (`.portal-category-pills`, `.category-pill`) with client-side filtering and empty-match feedback (`.portal-no-match`), allowing workstation operators and users to locate apps on touchscreens and compact viewports.
  - **Consolidated "Apps & Web" Module (`/admin/apps-web`)**:
    - Unifies Broadcast, User Portal Apps, and Domain Allowlist into a single, cohesive view with 3 tab panes (`Broadcast`, `User Portal Apps`, and `Domain Allowlist`), with deep linking via `?tab=...` and instant client-side tab switching (`history.replaceState`). Legacy paths (`/admin/broadcast`, `/admin/portal`, `/admin/whitelist`) 302-redirect to `/admin/apps-web?tab=<tab>`.
    - **Navigation**: in-canvas segmented tab pills (`.segmented-nav`, `.segmented-tab`) directly below `.page-head`; `Preview User Portal` (opens `/home` in a new tab) is a button in `.page-head`.
    - **Cleaned Main Tabs**: Removed redundant presets from Broadcast to prevent duplicate lists.
  - **Staff Page Layout (`/admin/staff`)**:
    - **Role Filter Chips**: quick filter chips (`.filter-chips`, `.filter-chip`, `#staff-role-chips`) in the table header card, one per role in use with its count (`All Roles`, `Operator`, `Assistant`, `Content Manager`, `Co-Administrator`, plus any other stored role), updating visible row counts instantly without page reload.
    - **Standard Accessible Checkboxes**: Uses styled `.form-checkbox` and `.form-checkbox-label` components with clean SVG checkmark tick mark, dark theme palette, hover highlights, and focus rings. Role dropdown preselects corresponding permission checkboxes automatically.
  - **Settings Page Layout (`/admin/settings`)**:
    - **Semantic Tab Panes & Segmented Nav**: Converted 9 fragile vertical scroll jumps into distinct semantic tab panes (`General & Kiosk`, `Domains & Network`, `Organization Homepage`, `Security & Audit`, `Two-factor sign-in`, `Errors & Warnings`, and `Updates` for accounts holding `updates`) with instant client-side switching, companion in-canvas `.segmented-nav` tabs, and deep linking (`?tab=...`).
    - **Two-factor sign-in is a tab, not a dialog** (`ui_two_factor.ts`): `?tab=two-factor` here and `/super/system?tab=system-two-factor` in the super console, linked from the profile menu. It is the signed-in account's own, so `/admin/settings` opens for every staff account: without the `settings` permission it renders that tab alone (`accountOnly`), and nothing of the organization's.
    - **The second factor is an emailed code by default** (`two_factor.ts`): every administrator is always asked (`isAdministratorAccount()`: the super admin, an organization's owner, `org_admin` staff); other staff turn it on in that tab (`users.two_factor_email`, migration `0023`, `POST /api/auth/two-factor/email { password, enabled }`). Passkeys (`webauthn.ts`, migration `0042`) and an authenticator app are optional on top; a passkey is offered first. The relying party is `DEFAULT_DOMAIN` on every host under it and the host itself on a custom domain; the origin must be the request's own. Every WebAuthn challenge is spent by the first answer, right or wrong, and the signature counter must move forward unless both sides are 0. Where email is not configured, an account with no app and no passkey signs in with its password alone and the server logs why.
    - **Single sign-on ends in the same second step** (`sso.ts`, migration `0046`): Google Workspace or Microsoft Entra ID for organization staff only, configured under Settings → Security (`GET`/`POST /api/settings/sso`: `settings` to read, an administrator to change). The callback is on the platform host and never sets a session: it leaves a one-time code (two minutes, bound to the sign-in page's host and to a `SameSite=Strict` browser cookie) that the sign-in page redeems on its own host through `continueSignIn`, so the second-factor rule, trusted browsers and the handoff are the password's. Match by verified email to an existing account of that organization only; Google needs `email_verified` and an allowed `hd`, Microsoft an allowed `tid` whose issuer matches. A provider without both Worker secrets is never offered. "Require single sign-on" never applies to the owner and lifts while no chosen provider is offered.
    - **Horizontal Card Grouping (`grid-2col`)**: Organizes related configuration cards side-by-side (Organization Profile & Kiosk Mode | Kiosk Routing & Home URL; Subdomain | Custom Domain; Homepage Identity | Content Blocks; Enrollment Key & Admin Password | Recent Activity).
    - **Scrollable Activity Table (`.table-scrollable`)**: Recent Activity table is constrained with `.table-scrollable` (`max-height: 480px; overflow-y: auto;`) with sticky pinned table headers (`th` with `position: sticky; top: 0; z-index: 2;`) and thin scrollbars, keeping the card compact and neatly aligned with the left column.
  - **Content Area & Clean Top Header**: Fluid layout adapting smoothly to panel states without content jumping. The top canvas header is kept clean and minimal, displaying solely breadcrumbs and telemetry counters; profile and sign-out controls strictly reside in the bottom-left avatar menu.
  - **Container Queries & Responsive Shell**: `.app-canvas` acts as an inline-size container (`container-name: canvas`), intelligently stacking `.grid-2col` into a single column via `@container canvas (max-width: 680px)`, restructuring `.controls-bar` via `@container canvas (max-width: 760px)`, and adapting `.kc-actions` on compact cards. Mobile drawers auto-dismiss on `.rail-item`, `.segmented-tab`, and `.filter-chip` clicks, header stat pills scroll horizontally on compact screens without clipping, and touch targets maintain comfortable accessibility (`min-height: 44px`).
  - **Look, Motion & Accessibility**: a calm, neutral design in light and dark (Rule 5c): flat surfaces with hairline borders and small shadows, one accent blue for the primary action, status shown as dots and soft badges, red only on destructive actions. Inter for the interface, JetBrains Mono for ids, hosts and URLs. Compositor-only transitions, a cross-fade between console pages (`@view-transition`), all of it off under `prefers-reduced-motion`; `:focus-visible` outlines, `forced-colors` borders, and zero inline event handlers (`data-action` pattern).

### Rule 5c: One Design Language, Declared Once

- **`src/ui_tokens.ts` is the only place a colour, radius, easing curve or panel
  width is defined.** Every surface renders its `:root` from `rootTokensCss()` and
  its typography from `FONT_LINKS`. Never open a second `:root` block in a `ui*.ts`
  file.
- This rule exists because the four surfaces each used to carry their own: the
  consoles on `#080c14`, the landing page and the portal on `#090d16` with a
  different border grey, and the legal pages on a third set declared twice in one
  file. Near-miss values are what make one product look like four.
- `LEGACY_*_ALIASES` map the older variable names (`--bg`, `--panel`, `--muted`,
  `--green`) onto the canonical ones so the existing rules in `ui_landing.ts`,
  `ui_portal.ts` and `ui_legal.ts` keep working. New CSS uses the canonical names.
- **A class a page renders must be a class the shell declares.** `input-field` was
  used fourteen times and declared nowhere, so those inputs rendered as white
  browser defaults inside a dark console for as long as they existed. A test
  renders every console page and fails on any class the stylesheet does not carry
  (including `.table-scrollable`, `.form-checkbox`, `.form-checkbox-label`, `.grid-2col`, `.tab-pane`).
- **Two themes from one table.** `PALETTE` holds every colour as a `[light, dark]` pair
  and `rootTokensCss()` writes both: light on `:root`, dark under
  `prefers-color-scheme: dark` unless the visitor pinned light, and either one pinned
  through `<html data-theme>`. The page follows the system; the consoles (profile menu)
  and the landing page (header) offer a two-state switch, system or its opposite,
  remembered per origin in `localStorage` (`labkiosk-theme`) and applied before first
  paint by `themeHeadHtml(nonce)`. The User Portal, organization homepage, legal and
  status pages follow the system setting. Adding a token means adding both values.
- **No page paints a colour of its own.** A literal colour in a page is right in one
  theme and wrong in the other: use a token, or a declared class (`.callout`,
  `.badge-*`, `.text-muted`, `.stat-tile`…). SVG icons use `currentColor`. A test
  fails on any `#hex`/`rgba()` in a `style` attribute, an SVG `fill`/`stroke`, or a
  stylesheet outside the token blocks.
- **Contrast is measured, not claimed.** A test computes WCAG ratios from `PALETTE` in
  both themes: every text token ≥ 4.5:1 on every surface, each `--*-text` on its
  `--*-soft` tint, white on the accent and danger fills, and `--border-input` ≥ 3:1
  (a field's border is its only outline). The accent fill is `#2563eb` in both themes
  because white on the brighter `#3b82f6` measures 3.7:1.

### Rule 5d: Every Control Is Wired, and Shows When It Is Working

- Every control a page renders does something. The old context panel shipped as
  markup only: `data-filter`, `data-action`, `data-preset` and `data-quick-domain`
  were read by nothing, three shortcuts pointed at element ids that did not exist,
  and four counts never moved off zero -- roughly thirty dead controls. The panel
  is gone (Rule 5b); the lesson is not. A control is a `data-` attribute a script
  on that page reads, or it does not go on the page.
- One control, one place, one code path per action. Do not render the same
  filter or tab twice and keep the copies in sync.
- **A click that starts a request shows it.** Sign-in used to send its request
  and leave the button exactly as it was, so a slow answer read as a frozen page.
  `BUSY_SCRIPT` (`ui_tokens.ts`), emitted by the console shell and the public
  pages, marks the control whose click or form submit started a non-GET `fetch`
  with `.is-loading` (`BUSY_CSS`: a spinner, plus `aria-busy`) until the answer
  arrives, and holds it through the reload that usually follows. A confirmation
  dialog (`lkConfirm` / `lkPrompt`) hands the mark back to the button that opened
  it; a second click on a working control is dropped. Handlers write nothing for
  this. `window.lkBusy(control, on)` is the same switch for work that is not a
  request. A new surface with its own forms emits `BUSY_SCRIPT` and includes
  `BUSY_CSS`.
- The header counters (`stat-online-count`, `stat-total-count`, `stat-locked-count`) are real on
  every page: the workstations grid updates them from its own poll, and
  `renderHeaderCountersScript()` polls `/api/clients` every 15 s everywhere else, hiding them
  for a caller refused `workstations`.

### Rule 5e: The Tenant Rides Along on a Dev Host

- Client-side calls go through `window.labkioskApi(path)`, never bare `fetch("/api/...")`.
- In production the organization is its own subdomain and the `Host` header resolves the
  tenant. On `localhost` / `127.0.0.1` there is no subdomain, the tenant travels as
  `?tenant=<slug>`, and a call without it answers `400 No organization selected` -- which
  is what made the entire dashboard untestable with `pnpm dev`.
- Whether this is a dev host is a property of the **request** (`isDevHost()` in
  `guard.ts`, passed to the renderer as `isDevHost`), never of the configured
  `DEFAULT_DOMAIN`: that is `labkiosk.org` in local development too.
- Loopback and RFC 1918 addresses count as dev hosts, because `pnpm dev` listens on
  `0.0.0.0` and the simulator reaches it by LAN address. A deployed worker never sees
  such a `Host` (Cloudflare routes only configured hostnames), which is what keeps that
  safe; do not widen it to anything a public request could carry.

### Rule 5f: One Module Per Admin Page

- A page of the organization console owns its markup and
  its client script in one `ui_admin_<page>.ts`, exported as a single
  `build<Page>Page(options): AdminPageParts`. `ui.ts` picks the builder and
  fills the shell; it renders nothing itself.
- This is not tidiness. All six panels used to live in one switch in a
  2,450-line module, hundreds of lines from the handlers meant to read them,
  and that distance is precisely why thirty dead controls sat there unnoticed.
- `ui_admin_shared.ts` holds only what every page needs: `renderApiScopeScript`
  (Rule 5e) and `renderHeaderCountersScript` (Rule 5d).
- `test/dump_admin_html.ts` renders all four pages from fixed inputs. Diff its
  output across a refactor of these modules; the split that created them was
  verified byte-for-byte that way.

### Rule 5g: Three Paths on a Organization Host, Each With One Job

- `/` is the **organization homepage**: a headline, an introduction and the content
  blocks the organization publishes, rendered by `ui_org_home.ts`. It is the page
  an organization puts its own name on, and the only one a visitor sees first.
- `/home` is the **user app grid** (`ui_portal.ts`), the launcher a user
  picks a site from.
- `/admin` is the **organization console**, and `/admin/<page>` its sub-pages.
- **The platform's own pages** (`/features`, `/specs`, `/pricing`, `/download`, `/docs`; `/wiki` redirects to `/docs`) are served on the platform's host only. On an organization's host they answer `301` to the platform, so an organization's address never shows Lab Kiosk's pricing under its own name. A trailing slash on any of them, or on `/home`, `/privacy`, `/terms`, `/admin` and `/super`, is `301` to the address without it. A path that does not exist answers a page with a way back to a browser, JSON to anything else.
- **Every public page leads home.** The name in the header is a link to `/` and Home is the first tab, in the bar and in the phone menu; a test holds every page to it.
- **`/contact` is a page, and its sender is proved.** Name, organization (optional), a reason from `CONTACT_REASONS` (`conversations.ts`; the reason is the type the message is filed under), email and message. `POST /api/contact/email-code` sends a six-digit code (`email_codes`, purpose `contact`, migration `0026`) and `POST /api/contact` files nothing without it; the sender then gets a receipt with the reference. Add a reason by adding a category.
- **Turnstile stands in front of every form a stranger can use** when it is configured: the registration code, the contact code and sign-in (`turnstileRefusal`, one action each: `signup`, `contact`, `login`). The check is on the step that sends mail or looks at a password; the emailed code guards the step after it. Every public page carries the sign-in and registration forms, so every page render takes `formChecks`. Sign-in on an organization's own domain carries no check: a widget runs only on the host names its site key lists.
- **`/download` states only what GitHub published.** The hourly run reads the releases into `release_notes` (`src/release_notes.ts`, migration `0025`; the ISO's SHA-256 from GitHub's asset digest, `0028`) and Workers AI rewrites each change list for customers; the page marks those sentences as written by AI. The ISO build reads a new release in at once through `POST /api/release-notes/sync` (Bearer `RELEASE_NOTES_TOKEN`; summaries stay with the hourly run). It lists the newest release of each major only (`majorDownloads()`), and names the majors at end of life (`release_support`) instead of listing them. Never write a version, a size, a checksum or a changelog into the page: a test fails on any.
- **A claim on a public page is checked against the product, or it is not made.** No latency, price, lifetime, hardware model or response time that nobody measured or committed to: a test fails on those patterns. Change the product, change the page.
- **`/docs` is the wiki.** `wiki/*.md` is the one copy of the documentation; `tools/build-docs.mjs` (`pnpm run docs`) writes it into `src/docs_content.generated.ts`, and `src/markdown.ts` renders each page at `/docs/<file name in lower case>` (`Home.md` is `/docs`; the sidebar is `_Sidebar.md`). The renderer escapes every character and writes a link only where `resolveDocsLink` returns one, so a wiki page cannot put markup on the site. After editing the wiki run `pnpm run docs` and commit both: a test fails while they differ. `/wiki/<Page>` answers `301` to its `/docs` address.
- **One stylesheet, one address each.** The public pages link `/assets/site-<hash>.css` (`SITE_CSS` in `ui_landing.ts`, cached for a year under the hash of its text) instead of carrying their styles. `public/social-card.png` is the picture a shared link shows. The platform's other host name (`www.` beside the apex, or the reverse) answers each public page with `301` to `canonicalHost(env)`.
- `/portal` no longer exists. All three paths used to render the same grid,
  which is why `home_route` could be set to any of them. An organization that had
  pointed its workstations at `/portal` would have had them reset to a 404, so
  migration 0008 moves those to `/home` and the option is gone from Lab
  Settings. **Never add a fourth alias**: every one of them is somewhere a
  workstation can be pinned, and removing it later breaks rooms.
- Single-site lockdown outranks both public paths: an organization in `single_url`
  mode redirects to its locked site from `/` and `/home` alike.
- Homepage text is organization-supplied and rendered to users. It is normalised
  and size-capped on the way in (`sanitizeHomepageBlocks`), escaped on the way
  out, and a block link goes through `safeHttpUrl()` on both sides -- neither
  side may assume the other did it.

### Rule 6: State-Changing Requests Prove Their Origin

- Sessions are host-only (`src/session_handoff.ts`): `__Host-labkiosk_session` on HTTPS, never a
  `Domain` attribute, 12 hours for a super admin and 7 days otherwise. A sign-in whose console is on
  another host sets no cookie where it happened; it redirects through that host's
  `/api/auth/handoff`, whose code is sealed with a key derived from `PASSWORD_PEPPER`, bound to the
  host, valid 60 s, and spent by replacing the session. Never reintroduce a parent-domain cookie.
- `SUPER_ADMIN_HOST` (optional, `superAdminHost()` in `guard.ts`) confines `/super` and
  `/api/super/*` to one host under `DEFAULT_DOMAIN`; it is checked before any other routing, and a
  bad value stops the worker.
- Cookie-authenticated `POST`/`DELETE` calls under `/api/` pass `rejectCrossSiteMutation()` in `guard.ts`: a browser-supplied `Origin` must be this host or the platform domain. A dev-host origin (`localhost`, ...) is accepted **only when the request itself is on a dev host**; in production it would admit any page served from the operator's own machine. Bearer-authenticated device routes are exempt.
- Passwords change only through `POST /api/auth/change-password`, which verifies the current password and revokes the account's other sessions.

### Rule 7: Fail Closed

- Missing configuration is an error, not a reason to fall back to something weaker.
- `getDatabase()` throws without a D1 binding unless `ALLOW_LOCAL_DB=1`.
- With a D1 binding present, `bootstrap()` in `index.ts` refuses to serve unless **both** `SUPER_ADMIN_EMAIL` and `SUPER_ADMIN_PASSWORD` are set, and `PASSWORD_PEPPER` (32+ characters, `passwordPepper()` in `auth.ts`) keys the HMAC over every stored password hash, and refuses a database whose migrations have not been applied (`assertSchemaCurrent()`, one `db.batch()`, so one round trip); it never creates tables in production.
- Static files, `robots.txt` and the sitemap are answered before startup, and a public page for a visitor with no session skips its database calls (`isDatabaseFreePublicRequest()` in `index.ts`), because each call delays the first visitor to a new isolate by the distance to the database. Such a page still refuses to serve without the secrets and bindings above (`assertPlatformConfigured()`), and anything that names an organization or carries a session runs startup in full.
- In production it also refuses to serve without every platform resource (`requiredBindingsProblem()` in `hub.ts`, Rule 2d), naming each one that is missing. `ALLOW_LOCAL_DB=1` lets a missing one fall back to an in-process stand-in.
- Public endpoints are throttled per source address (`rateLimitWait` / `recordRateLimitHit` in `db.ts`): registration and failed enrolments. Reserved slugs (`RESERVED_SLUGS` in `guard.ts`) can neither be registered nor assigned.

---

## 3. Verification & Testing Playbook

### 1. TypeScript Strict Typecheck

Checks both `src/` (against Cloudflare Workers runtime) and `test/` (against Node types):

```bash
pnpm --prefix cloudflare-control run typecheck
```

*Expected result:* Exit code 0, zero errors.

### 2. Automated Multi-Tenant & Security Tests

```bash
pnpm --prefix cloudflare-control test
```

*Expected result:* All unit and integration tests passing. Uses Node 22 native `node:sqlite` in `d1_adapter.ts`, and runs OrgHub in-process (Rule 2d); the script passes `--tsconfig tsconfig.runtime.json` so `cloudflare:workers` resolves.

**Testing Rule**: Whenever you add an API route, you MUST add its matching negative tests:

- Anonymous access rejection (`401`)
- Cross-tenant tampering rejection (`403` / `404`)
- Cross-site CSRF rejection
- Input validation & escaping checks

### 3. Local Dev Server

```bash
cd cloudflare-control
cp .dev.vars.example .dev.vars   # Edit secrets for local test
pnpm dev                        # predev applies migrations/ to local D1
```

---

## 4. Known Pitfalls & Solutions

| Issue | Root Cause | Solution |
| :--- | :--- | :--- |
| **`D1_EXEC_ERROR: incomplete input`** | Miniflare/workerd parses multiline SQL in `db.exec()` poorly on Windows CRLF. | Split SQL by `;`, normalize newlines (`replace(/\r\n/g, "\n")`), and execute each statement via `db.prepare(stmt).run()`. |
| **A button does nothing and console logs "Refused to execute inline event handler"** | The CSP allows only nonce-carrying scripts; an `onclick=` attribute was added to a template. | Use a `data-action` attribute and delegated event listeners (or `addEventListener`). |
| **A script block silently does not run** | Script tag was added without `nonce="${escapeAttr(nonce)}"`. | Pass the response `nonce` to all HTML renderers and stamp `nonce` on every `<script>`. |
| **"Columns of 'x' differ between SCHEMA_SQL and migrations/"** | The two copies of the database schema drifted. | Apply schema changes to both `migrations/` (new file) and `SCHEMA_SQL` in `src/db.ts`. |
| **"No D1 database bound" on startup** | Worker failed closed because `env.DB` was missing. | Bind `DB` in `wrangler.jsonc`, or set `ALLOW_LOCAL_DB=1` for local development/tests only. |
| **Workstations disagree about the active broadcast** | Broadcast state was stored in isolate memory, which differs across edge colos. | Store `broadcast_url` and `broadcast_epoch` in the `tenants` table in D1. |
| **A form inside the console renders as a white box with black text** | The markup used a class the shell never declared (`input-field`). An undeclared class styles nothing, so the control falls back to the browser default. | Use `.form-input` / `.form-select` / `.form-textarea` from `ui_layout.ts`. A test renders every console page and fails on any class the stylesheet does not carry. |
| **A control does nothing** | Its `data-` attribute is not one a script on that page reads, or its target element id does not exist on that page. | Wire it in the page's own script, or take the control out. See Rule 5d. |
| **Every dashboard API call answers `400 No organization selected` under `pnpm dev`** | The call was written as a bare `fetch("/api/...")`. There is no organization subdomain on a dev host, so nothing resolves the tenant. | Call `labkioskApi(path)`. See Rule 5e. |
| **A page looks subtly off-brand next to the consoles** | It declared its own `:root`. Four surfaces each had one, on four different backgrounds. | Render `:root` from `rootTokensCss()` in `ui_tokens.ts`. See Rule 5c. |
| **Text or an icon is fine in one theme and invisible in the other** | A literal colour (`#fff`, `#93c5fd`, `rgba(255,255,255,…)`) in markup, a stylesheet or an SVG `stroke`. | Use a `PALETTE` token, a declared class, or `currentColor`. A test rejects literals. See Rule 5c. |
| **A console page renders zoomed out on a phone although nothing looks wide** | An absolutely positioned descendant (the visually hidden "Actions" header) inside an `overflow: auto` scroller that is not positioned: its containing block is the page, so it widens the page instead of being clipped. | `.table-container` is `position: relative`. Keep scrollers positioned; check `innerWidth === 375` under mobile emulation. |
| **A `/super` tab shows another tab's content** | All four panes were emitted together and hidden with an inline `display`, and `.tab-pane` had no CSS at all -- so the pane without an inline rule rendered everywhere. | Render one pane. `panesByTab[activeTab]` in `ui_super.ts` is the only thing that reaches the page. |
| **Resetting Broadcast lands on SaaS landing page instead of organization portal** | `resetBroadcastToPortal()` sent `origin + "/"` without tenant scoping. | Authoritatively resolve `portalUrlFor(tenant)` in `POST /api/command`. |
| **Single-Site Lockdown URL rejected without scheme** | URL lacked `https://` prefix (e.g. `canvas.example.com`). | `safeHttpUrl()` in `escape.ts` automatically prepends `https://` for scheme-less domains. |
| **Cloudflare Dashboard env vars overwritten on deploy** | Defining `vars` in `wrangler.jsonc` overrides Cloudflare dashboard variables. | Omit `vars` block from `wrangler.jsonc`. Manage production secrets via Cloudflare Dashboard / `wrangler secret`. |
| **Creating a workstation group does nothing; console logs `escapeAttr is not defined`** | The client script rebuilt the group list by calling the server-only `escapeHtml`/`escapeAttr` inside an escaped `\${...}`. | Build nodes with `el()`/`textContent`/`dataset`/`new Option()`. A test rejects either name in any console script. |
| **A button looks frozen after a click** | Its request is under way and nothing shows it, or the page does not emit `BUSY_SCRIPT`. | Emit `BUSY_SCRIPT` and include `BUSY_CSS` on that surface; for work that is not a `fetch`, call `window.lkBusy(control, true/false)`. See Rule 5d. |
| **An operator with the staff permission becomes a co-administrator** | Staff routes stored any role and any permission string, `*` included, and let a delegate edit their own row. | `STAFF_ROLES` / `STAFF_PERMISSIONS` validation plus `staffDelegationProblem()` on create, update and delete. |
| **Moving ~100+ workstations to a group fails** | D1 binds at most 100 parameters per statement and the `IN (...)` list was built in one go. | Cap at `MAX_BATCH_TARGETS` and write in `D1_IN_LIST_CHUNK` slices. |
| **A broadcast to selected workstations reverts to the portal after 2–3 seconds** | Only a broadcast to `"all"` was stored (on the tenant); a list of ids only queued a command, and the next heartbeat's `targetUrl` sent the screens back. | Record per workstation on `client_devices` (migration `0010`); the heartbeat serves the newer of organization-wide and per-workstation. |
| **Online / Total read 0 everywhere except the grid** | Only the Workstations page polled telemetry. | `renderHeaderCountersScript()` polls `/api/clients` on the other pages. |
| **After an organization renames its subdomain, its workstations land on "This page is blocked"** | Each agent allows the server it enrolled with (the old subdomain), and the allowlist the hub sent never named the organization's own address. | `configFor()` in `org_hub.ts` always adds the portal's host; the agent applies a new target before it writes the policy. |
| **An admin change reaches workstations only minutes later** | The route saved it to D1 but never told the hub, so connected workstations kept the hub's cached configuration. | Call `notifyConfigChanged(env, tenantId)` after the write (Rule 2d). |
| **Every idle workstation is a billed hub request every 15 s** | The ping was not byte-identical to the auto-response request (`json.dumps` writes `{"type": "ping"}` with a space), so the edge woke the hub for each one. | Send the literal `{"type":"ping"}`; a client test compares the agent's constant with `HUB_PING`. |
| **`InvalidAccessError: Invalid WebSocket close code: 1006`** | `webSocketClose()` echoed the code it was given, and 1005/1006/1015 describe a close but may never be sent. | Answer those with `1000` (`RESERVED_CLOSE_CODES`). |
| **Sign-in answers 500 under `pnpm dev`** | wrangler's local rate-limit simulator throws on every `limit()` call. | The Worker logs a limiter fault and relies on the D1 lockouts; never let the front layer take sign-in down. |
| **The Worker refuses to start: "missing required bindings"** | A platform resource was not created or declared. | Create it (`docs/DEPLOYMENT.md`, "Platform resources"); the message names each one. |

import { hostedLinkProblem } from "../src/link_rules";
import { acceptancesCsv, LEGAL_DOCUMENTS } from "../src/legal";
import { activeOrganizationOwners } from "../src/notifications";
import { test, describe, mock } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import worker from "../src/index";
import * as workerModule from "../src/index";
import {
  SCHEMA_SQL,
  initSchema,
  assertSchemaCurrent,
  ensureDemoTenants,
  createUser,
  pepperLegacyPasswordHashes,
  createTenant,
  findTenantBySubdomain,
  countEnrolledWorkstations,
  updateTenant,
  useAuditQueue,
  writeAuditLog,
  insertAuditEntries,
  archiveOldAuditLogs,
  AUDIT_RETENTION_DAYS,
  getSession,
  hashLegacySessions,
  sessionKey
} from "../src/db";
import { DEMO_SLUGS } from "../src/demo";
import { listHardwareModels, listPublicHardwareModels, rebuildHardwareModels } from "../src/hardware";
import { platformUsage, purgeOldUsage, recordUsage, rollUpPlatformUsage, USAGE_RETENTION_DAYS } from "../src/usage";
import { effectivePower, parsePowerScheduleInput, powerScheduleConflict } from "../src/power";
import { MAX_PRINTERS, printerNameProblem, printerUriProblem, printingFor } from "../src/printing";
import { createLocalD1Database } from "../src/d1_adapter";
import { DatabaseSync } from "node:sqlite";
import { safeHttpUrl, cleanCustomDomain } from "../src/escape";
import {
  COUNTRIES,
  GEO_DATA_PATH,
  KEEPS_LEADING_ZERO,
  NO_POSTAL_CODE,
  POSTAL_FORMATS,
  STATES,
  TAX_IDS,
  cleanPostalCode,
  cleanTaxId,
  needsPostalCode,
  postalCodeProblem,
  taxIdProblem
} from "../src/geo";
import { normalizePhone, readOrganization, subdomainProblem } from "../src/signup";
import { ADDRESS_REFUSAL, screenName } from "../src/name_screen";
import { FIREBASE_JWKS_URL, firebaseConfigProblem, resetFirebaseKeys, verifyPhoneToken } from "../src/phone_verify";
import { checkComponents, componentStatuses, recordStatusChecks } from "../src/status";
import { monthlySummaryFor } from "../src/monthly_summary";
import { EXAM_LIMITS, examEpoch, parseExamInput } from "../src/exams";
import { PRICING, entitlement, quote, rebalanceLicences } from "../src/plans";
import { periodEnd, razorpayRoute } from "../src/billing";
import { gstPercentFor } from "../src/invoices";
import { createDocumentLink } from "../src/billing_documents";
import { handleRelay, relaySignature } from "../relay/razorpay/handler.js";
import { emailMatchesWebsite } from "../src/education";
import nodeCrypto from "node:crypto";
import { hostSubdomain, isHostUnder, superAdminHost } from "../src/guard";
import { Env, AuditEntryMessage } from "../src/types";
import { localHubNamespace } from "../src/hub";
import { portalContextFrom } from "../src/portal_url";
import { getDatabase } from "../src/database";
import {
  MAX_DISK_REPORTS_PER_DAY,
  MAX_RESTART_REPORTS_PER_DAY,
  purgeOldWorkstationIssues,
  RESTART_LOG_RETENTION_DAYS
} from "../src/boot_report";
import {
  BUG_REPORT_AI_MODEL,
  BUG_REPORT_TERMS_VERSION,
  issueBody,
  modelText,
  processBugReports,
  readIssueStatus,
  redactProblemText
} from "../src/bug_reports";
import {
  HUB_PING,
  HUB_PONG,
  HTTP_HEARTBEAT_ATTENDED_SECONDS,
  HTTP_HEARTBEAT_IDLE_SECONDS,
  installRefusal,
  installTargetFor,
  releaseNudgeTarget
} from "../src/org_hub";
import { LAN_HOLD_MAX_MS, LAN_SHARE_SECONDS, lanDecision, lanPeers, normalizeLanReport, siteKey } from "../src/lan_sharing";
import {
  compareVersions,
  offeredReleases,
  releaseArchitectures,
  releaseFolderUrl,
  syncReleases,
  installsByItself,
  isReleaseVersion,
  normalizeUpdateReport,
  securityReleasesPending,
  sendEndOfLifeReminders,
  setEndOfLifeReminderStage,
  setMajorSupport,
  updateTargetFor,
  workstationOffer,
  type ReleaseOffer
} from "../src/releases";
import {
  RemoteRelay,
  RELAY_JOIN_SECONDS,
  RELAY_MAX_SECONDS,
  RELAY_READY,
  CLOSE_RELAY_PEER_GONE,
  CLOSE_RELAY_REPLACED,
  hashRelayToken,
  relayName
} from "../src/remote_relay";
import { CONSOLE_STYLESHEET_PATH, UNSAVED_CHANGES_SCRIPT } from "../src/ui_layout";
import { CUSTOM_HOSTNAMES_MAX, customHostnameBudget, runCustomHostnameJob } from "../src/custom_hostnames";
import { BUSY_SCRIPT, PALETTE } from "../src/ui_tokens";
import { envelopeFor, localOutbox, mailConfigProblem, parseAddress, sendMail } from "../src/mail";
import { listPendingMail, loadRawMail, markPendingMail, rawMailKey, storeRawMail } from "../src/mail_store";
import { fileStoredInboundMail, fileStrandedInboundMail, handleInboundEmail, InboundMessage } from "../src/inbox";
import {
  ENROLLMENT_KEY_ALPHABET,
  breachedPasswordProblem,
  enrollmentKeyCheckCharacter,
  generateEnrollmentKey,
  hashPassword,
  isEnrollmentKey,
  passwordPepper,
  oneTimeCodeHash,
  pepperLegacyHash,
  sha256Hex,
  verifyPassword
} from "../src/auth";
import { rotateUncheckedEnrollmentKeys } from "../src/db";
import { changeList, listReleaseNotes, plainHighlights, summarizeRelease, syncReleaseNotes } from "../src/release_notes";
import { DOCS_NAV, DOCS_PAGES } from "../src/docs_content.generated";
import { GUIDE_PAGES } from "../src/guides_content.generated";
import { headingId, renderMarkdown } from "../src/markdown";
import { renderPortalHtml } from "../src/ui_portal";
import type { PortalSite, Tenant } from "../src/types";
import { SITE_STYLESHEET_PATH } from "../src/ui_landing";
import { sessionCookieName } from "../src/session_handoff";
import { createConversation, referenceInSubject, subjectWithReference } from "../src/conversations";
import { extractAttachment, htmlToText, parseEmail, stripQuotedHistory } from "../src/mime";
import { base32Decode, base32Encode, currentTotpStep, totpCode } from "../src/two_factor";
import { coseToJwk, decodeCbor, derToRawEcdsa, passkeyRelyingParty, PasskeyError } from "../src/webauthn";

/**
 * The suite runs against the in-memory D1 adapter, which a production
 * deployment refuses to use unless ALLOW_LOCAL_DB is set explicitly.
 */
const mockEnv: Env = {
  DEFAULT_DOMAIN: "labkiosk.org",
  SUPER_ADMIN_EMAIL: "admin@labkiosk.org",
  SUPER_ADMIN_PASSWORD: "SuperAdminPassword2026!",
  ALLOW_LOCAL_DB: "1",
  // Tests never call Have I Been Pwned; the check has its own tests with a stand-in fetch.
  BREACHED_PASSWORD_CHECK: "off",
  // Registration needs a texted phone code; the suite's tokens are signed by SUITE_FIREBASE below.
  FIREBASE_PROJECT_ID: "labkiosk-test",
  FIREBASE_API_KEY: "AIzaSyTestKey000000000000000",
  FIREBASE_AUTH_DOMAIN: "labkiosk-test.firebaseapp.com"
};

const BASE = "https://labkiosk.org";

function request(path: string, init: RequestInit & { cookie?: string; bearer?: string } = {}) {
  const headers = new Headers(init.headers);
  if (init.cookie) headers.set("Cookie", init.cookie);
  if (init.bearer) headers.set("Authorization", `Bearer ${init.bearer}`);
  if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  return new Request(`${BASE}${path}`, { ...init, headers });
}

/** A page's text outside its script blocks, found by position rather than by pattern. */
function outsideScripts(html: string): string {
  const lower = html.toLowerCase();
  let out = "";
  let at = 0;
  for (;;) {
    const open = lower.indexOf("<script", at);
    if (open < 0) return out + html.slice(at);
    out += html.slice(at, open);
    const close = lower.indexOf("</script", open);
    if (close < 0) return out;
    const end = lower.indexOf(">", close);
    if (end < 0) return out;
    at = end + 1;
  }
}

function json(body: unknown): RequestInit {
  return { method: "POST", body: JSON.stringify(body) };
}

/**
 * Exact membership of a domain in an allowlist the API returned. `list.includes()`
 * would silently turn into a substring test if the list ever came back as a string.
 */
function allowlistHas(list: unknown, domain: string): boolean {
  assert.ok(Array.isArray(list), "the allowlist is an array of domains");
  return new Set(list).has(domain);
}

async function call(path: string, init: RequestInit & { cookie?: string; bearer?: string } = {}) {
  const res = await worker.fetch(request(path, init), mockEnv);
  return res;
}

/** A page's CSS: its inline <style> blocks and any stylesheet it links on this worker. */
async function pageCss(html: string): Promise<string> {
  const inline = [...html.matchAll(/<style>([\s\S]*?)<\/style>/g)].map((m) => m[1]);
  const linked = [...html.matchAll(/<link rel="stylesheet" href="(\/assets\/[^"]+\.css)">/g)].map((m) => m[1]);
  const fetched = await Promise.all(linked.map(async (href) => (await call(href)).text()));
  return [...inline, ...fetched].join("\n");
}

async function callJson<T = any>(path: string, init: RequestInit & { cookie?: string; bearer?: string } = {}) {
  const res = await call(path, init);
  // Read from a copy, so a sign-in response can still be followed by sessionOf().
  const data = (await res.clone().json()) as T;
  return { res, data };
}

/** Every field a registration needs, valid unless overridden. */
/** An RSA key standing in for Google's: signs Firebase-shaped ID tokens and serves its JWKS. */
async function firebaseSigner(kid = "test-kid") {
  const pair = (await crypto.subtle.generateKey(
    { name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" },
    true,
    ["sign", "verify"]
  )) as CryptoKeyPair;
  const jwk = (await crypto.subtle.exportKey("jwk", pair.publicKey)) as JsonWebKey;
  const b64 = (bytes: Uint8Array) => Buffer.from(bytes).toString("base64url");
  return {
    jwksResponse: () =>
      new Response(JSON.stringify({ keys: [{ kty: "RSA", n: jwk.n, e: jwk.e, kid, alg: "RS256", use: "sig" }] }), {
        headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=3600" }
      }),
    async sign(claims: Record<string, unknown>, header: Record<string, unknown> = {}) {
      const head = b64(new TextEncoder().encode(JSON.stringify({ alg: "RS256", kid, typ: "JWT", ...header })));
      const body = b64(new TextEncoder().encode(JSON.stringify(claims)));
      const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", pair.privateKey, new TextEncoder().encode(`${head}.${body}`));
      return `${head}.${body}.${b64(new Uint8Array(sig))}`;
    }
  };
}

/**
 * Google's key set as the suite sees it: SUITE_FIREBASE's key, served to every
 * Firebase check unless a test stands in its own fetch. Its key id differs from
 * the tests' own signers, so a key cached by one of those is refetched, not misused.
 */
const SUITE_FIREBASE = firebaseSigner("suite-kid");
{
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (input: RequestInfo | URL, init?: RequestInit) =>
    String(input) === FIREBASE_JWKS_URL ? (await SUITE_FIREBASE).jwksResponse() : realFetch(input, init);
}

/** Firebase's proof that `phone` (any format normalizePhone reads) received the texted code. */
async function phoneTokenFor(phone: string): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  return (await SUITE_FIREBASE).sign({
    iss: "https://securetoken.google.com/labkiosk-test", aud: "labkiosk-test", sub: `uid-${phone}`,
    iat: now, exp: now + 3600, auth_time: now, phone_number: normalizePhone(phone), firebase: { sign_in_provider: "phone" }
  });
}

/**
 * A phone number of this email's own: one organization per number, so each
 * signup in the suite needs its own unless the test names one.
 */
function phoneFor(email: string): string {
  let hash = 0;
  for (const c of email) hash = (hash * 31 + c.charCodeAt(0)) >>> 0;
  return `+91 9${String(hash % 1_000_000_000).padStart(9, "0")}`;
}

function signupBody(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  const email = String(overrides.email ?? "jane@example.com");
  return {
    phone: phoneFor(email),
    ...signupDefaults(),
    ...overrides
  };
}

function signupDefaults(): Record<string, unknown> {
  return {
    name: "Example Organization",
    legalName: "Example Organization Pvt Ltd",
    organizationType: "business",
    contactName: "Jane Smith",
    email: "jane@example.com",
    emailCode: "000000",
    password: "OrganizationPassword123!",
    subdomain: "example",
    addressLine1: "12 Market Road",
    city: "Bhubaneswar",
    region: "Odisha",
    postalCode: "751001",
    country: "India",
    taxId: "21ABCDE1234F1Z5",
    workstationEstimate: 40,
    acceptTerms: true
  };
}

/** The newest message the local outbox holds for an address. */
function lastMailTo(email: string) {
  const mail = [...localOutbox()].reverse().find((m) => m.to === email.toLowerCase());
  assert.ok(mail, `a message was sent to ${email}`);
  return mail!;
}

/** Ask for the contact form's code, read it from the outbox, and send the message. */
async function submitContact(body: Record<string, unknown>, ip: string, env: Env = mockEnv) {
  const from = { "CF-Connecting-IP": ip };
  const email = String(body.email);
  const codeRes = await worker.fetch(request("/api/contact/email-code", { ...json({ email }), headers: from }), env);
  assert.equal(codeRes.status, 200, `a code is sent to ${email}`);
  const code = lastMailTo(email).subject.match(/^(\d{6}) is your Lab Kiosk verification code$/)?.[1];
  assert.ok(code, "the code is in the subject");
  const res = await worker.fetch(request("/api/contact", { ...json({ ...body, emailCode: code }), headers: from }), env);
  const data = (await res.json()) as any;
  return { res, data, code: code! };
}

let signupAddress = 0;

/** Ask for a code, read it from the outbox, and submit the registration. */
async function submitSignup(overrides: Record<string, unknown> = {}, env: Env = mockEnv) {
  const body = signupBody(overrides);
  // The texted code for the number given, unless the test sends its own token (or none, as null).
  if (!("phoneToken" in overrides)) body.phoneToken = await phoneTokenFor(String(body.phone));
  else if (overrides.phoneToken === null) delete body.phoneToken;
  // Each signup from its own address, so the per-address limits stay out of the way.
  const from = { "CF-Connecting-IP": `198.51.100.${++signupAddress}` };
  const codeRes = await worker.fetch(request("/api/auth/register/email-code", { ...json({ email: body.email }), headers: from }), env);
  assert.equal(codeRes.status, 200, `a code is sent to ${body.email}`);
  const code = lastMailTo(String(body.email)).subject.match(/^(\d{6}) is your Lab Kiosk verification code$/)?.[1];
  assert.ok(code, "the code is in the subject");
  const res = await worker.fetch(request("/api/auth/register", { ...json({ ...body, emailCode: code }), headers: from }), env);
  const data = (await res.json()) as any;
  return { res, data };
}

/** Signup's second step, as the signed-in owner: the organization's name, address and tax ID. */
async function completeOrganization(cookie: string, subdomain: string, overrides: Record<string, unknown> = {}) {
  const body = signupBody(overrides);
  const organization = Object.fromEntries(
    ["name", "legalName", "organizationType", "addressLine1", "addressLine2", "city", "region", "postalCode", "country", "taxId", "billingEmail", "workstationEstimate", "notes"]
      .filter((key) => key in body)
      .map((key) => [key, body[key]])
  );
  return callJson(`/api/tenant/organization?tenant=${encodeURIComponent(subdomain)}`, { ...json(organization), cookie });
}

/**
 * A sign-in to its session response: the password, then the emailed code a
 * super admin (or an account with emailed codes on) is asked for.
 */
async function signIn(
  creds: { email: string; password: string; tenant?: string },
  env: Env = mockEnv,
  headers: Record<string, string> = {}
): Promise<Response> {
  const post = (path: string, body: unknown) => worker.fetch(request(path, { ...json(body), headers }), env);
  const res = await post("/api/auth/login", creds);
  if (res.status !== 200) return res;
  const data = (await res.clone().json()) as any;
  if (data.status !== "two_factor") return res;
  assert.equal(data.method, "email", "an account without an app is emailed its code");
  const code = lastMailTo(creds.email).subject.match(/^(\d{6}) is your Lab Kiosk sign-in code$/)?.[1];
  assert.ok(code, "the sign-in code was emailed");
  return post("/api/auth/login/verify", { challenge: data.challenge, code });
}

/**
 * The session cookie a sign-in leaves for its console, as `name=value`. Sessions are host-only,
 * so a sign-in on the platform apex for an organization's console sets nothing there: the
 * browser follows a one-time handoff to that host, which sets the cookie. This follows it too.
 */
async function sessionOf(res: Response, env: Env = mockEnv): Promise<string> {
  const direct = res.headers.getSetCookie().find((c) => /^(__Host-)?labkiosk_session=[0-9a-f]/.test(c));
  if (direct) return direct.split(";")[0];
  const data = (await res.clone().json()) as { redirect?: string };
  assert.ok(data.redirect?.includes("/api/auth/handoff?"), `no session cookie and no handoff: ${JSON.stringify(data)}`);
  const handed = await worker.fetch(new Request(data.redirect!), env);
  assert.equal(handed.status, 302, "the handoff is accepted");
  const cookie = handed.headers.getSetCookie().find((c) => c.startsWith("__Host-labkiosk_session="));
  assert.ok(cookie, "the handoff sets the host's session cookie");
  return cookie!.split(";")[0];
}

/** The same session as plain HTTP carries it: a dev host cannot hold a `__Host-` cookie. */
function plainCookie(cookie: string): string {
  return cookie.replace(/^__Host-/, "");
}

/** Where a sign-in's redirect finally lands, following a handoff to its `next` page. */
function destination(redirect: string): string {
  if (!redirect.includes("/api/auth/handoff?")) return redirect;
  const url = new URL(redirect);
  return url.origin + url.searchParams.get("next");
}

async function superCookie(): Promise<string> {
  const res = await signIn({ email: mockEnv.SUPER_ADMIN_EMAIL!, password: mockEnv.SUPER_ADMIN_PASSWORD! });
  assert.equal(res.status, 200, "the super admin signs in");
  return await sessionOf(res);
}

/** The task a registration or request opened, by its reference. */
async function taskByReference(cookie: string, reference: string, box: "tasks" | "support" = "tasks") {
  const { data } = await callJson(`/api/super/inbox?box=${box}&filter=all`, { cookie });
  const item = (data.items as any[]).find((i) => i.reference === reference);
  assert.ok(item, `${reference} is listed`);
  return item;
}

/** Register, sign in and enter the organization's details: its session cookie. */
async function registerApprovedOrganization(overrides: Record<string, unknown>): Promise<string> {
  const cookie = await registerApprovedAccount(overrides);
  const { res, data } = await completeOrganization(cookie, String(signupBody(overrides).subdomain), overrides);
  assert.equal(res.status, 200, JSON.stringify(data));
  return cookie;
}

/**
 * Register (active at once, on Free) and sign in: the session of an account
 * whose organization's details are not entered yet. Tests that need more than
 * Free's workstations give the organization a larger limit themselves.
 */
async function registerApprovedAccount(overrides: Record<string, unknown>): Promise<string> {
  const { res, data } = await submitSignup(overrides);
  assert.equal(res.status, 200, JSON.stringify(data));
  assert.equal(data.active, true);
  const body = signupBody(overrides);
  const login = await signIn({ email: body.email as string, password: body.password as string });
  assert.equal(login.status, 200, "a new organization can sign in");
  return (await sessionOf(login));
}

/**
 * A registration as one made before phones were checked by text message: its
 * phone unverified, and the registration task it opened then.
 */
async function legacyRegistration(overrides: Record<string, unknown>): Promise<{ reference: string }> {
  const { res, data } = await submitSignup(overrides);
  assert.equal(res.status, 200, JSON.stringify(data));
  const db = getDatabase(mockEnv);
  const tenant = await findTenantBySubdomain(db, String(overrides.subdomain));
  await db.prepare("UPDATE organization_profiles SET phone_verified_at = NULL WHERE tenant_id = ?").bind(tenant!.id).run();
  const body = signupBody(overrides);
  const conversation = await createConversation(db, {
    kind: "signup",
    tenantId: tenant!.id,
    subject: `Registration of ${tenant!.subdomain}.labkiosk.org`,
    contactEmail: String(body.email),
    contactName: String(body.contactName)
  });
  return { reference: conversation.reference };
}

// ------------------------------------------------- a software passkey for tests

/** CBOR for what a test authenticator sends: unsigned and negative integers, bytes, text, maps. */
function cbor(value: unknown): Uint8Array {
  const head = (major: number, n: number): number[] =>
    n < 24 ? [(major << 5) | n] : n < 256 ? [(major << 5) | 24, n] : [(major << 5) | 25, n >> 8, n & 0xff];
  if (typeof value === "number") return Uint8Array.from(value >= 0 ? head(0, value) : head(1, -1 - value));
  if (typeof value === "string") {
    const text = new TextEncoder().encode(value);
    return Uint8Array.from([...head(3, text.length), ...text]);
  }
  if (value instanceof Uint8Array) return Uint8Array.from([...head(2, value.length), ...value]);
  if (value instanceof Map) {
    const parts: number[] = head(5, value.size);
    for (const [k, v] of value) parts.push(...cbor(k), ...cbor(v));
    return Uint8Array.from(parts);
  }
  throw new Error(`cbor(): ${typeof value} is not supported`);
}

const b64url = (bytes: Uint8Array) => Buffer.from(bytes).toString("base64url");
const sha256Bytes = async (bytes: Uint8Array) => new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));

/** A raw r||s ECDSA signature as the DER sequence authenticators send. */
function rawToDer(raw: Uint8Array): Uint8Array {
  const int = (bytes: Uint8Array) => {
    let i = 0;
    while (i < bytes.length - 1 && bytes[i] === 0) i++;
    const trimmed = bytes.subarray(i);
    const body = trimmed[0] & 0x80 ? [0, ...trimmed] : [...trimmed];
    return [0x02, body.length, ...body];
  };
  const seq = [...int(raw.subarray(0, 32)), ...int(raw.subarray(32))];
  return Uint8Array.from([0x30, seq.length, ...seq]);
}

/** An ES256 authenticator: makes one credential, then signs assertions with a rising counter. */
class TestPasskey {
  readonly id = crypto.getRandomValues(new Uint8Array(32));
  counter = 0;
  private constructor(private readonly keys: CryptoKeyPair) {}
  static async create(): Promise<TestPasskey> {
    return new TestPasskey((await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"])) as CryptoKeyPair);
  }
  get credentialId(): string {
    return b64url(this.id);
  }
  async attestation(options: { challenge: string; rp: { id: string } }, origin = BASE) {
    const jwk = (await crypto.subtle.exportKey("jwk", this.keys.publicKey)) as JsonWebKey;
    const coseKey = new Map<number, unknown>([
      [1, 2],
      [3, -7],
      [-1, 1],
      [-2, new Uint8Array(Buffer.from(jwk.x!, "base64url"))],
      [-3, new Uint8Array(Buffer.from(jwk.y!, "base64url"))]
    ]);
    const authData = Uint8Array.from([
      ...(await sha256Bytes(new TextEncoder().encode(options.rp.id))),
      0x41, // user present, attested credential data
      0, 0, 0, 0,
      ...new Uint8Array(16),
      0, this.id.length,
      ...this.id,
      ...cbor(coseKey)
    ]);
    const clientData = new TextEncoder().encode(JSON.stringify({ type: "webauthn.create", challenge: options.challenge, origin }));
    const attestationObject = cbor(new Map<string, unknown>([["fmt", "none"], ["attStmt", new Map()], ["authData", authData]]));
    return { id: this.credentialId, clientDataJSON: b64url(clientData), attestationObject: b64url(attestationObject) };
  }
  async assertion(options: { challenge: string; rpId: string }, tweak: { origin?: string; counter?: number; flags?: number } = {}) {
    const counter = tweak.counter ?? ++this.counter;
    const authData = Uint8Array.from([
      ...(await sha256Bytes(new TextEncoder().encode(options.rpId))),
      tweak.flags ?? 0x01,
      (counter >>> 24) & 0xff, (counter >>> 16) & 0xff, (counter >>> 8) & 0xff, counter & 0xff
    ]);
    const clientData = new TextEncoder().encode(JSON.stringify({ type: "webauthn.get", challenge: options.challenge, origin: tweak.origin ?? BASE }));
    const signed = Uint8Array.from([...authData, ...(await sha256Bytes(clientData))]);
    const raw = new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, this.keys.privateKey, signed));
    return { id: this.credentialId, clientDataJSON: b64url(clientData), authenticatorData: b64url(authData), signature: b64url(rawToDer(raw)) };
  }
}

/** Add a staff member to an organization and sign them in: their session cookie. */
async function addStaffMember(
  ownerCookie: string,
  subdomain: string,
  staff: { name: string; email: string; password: string; role?: string; permissions?: string[] }
): Promise<{ id: string; cookie: string }> {
  const { data } = await callJson(`/api/tenant/staff?tenant=${subdomain}`, {
    ...json({ role: "operator", permissions: ["workstations"], ...staff }),
    cookie: ownerCookie
  });
  assert.equal(data.status, "ok", JSON.stringify(data));
  const login = await signIn({ email: staff.email, password: staff.password });
  assert.equal(login.status, 200, "the new staff member signs in");
  return { id: data.operator.id as string, cookie: await sessionOf(login) };
}

/** The parts of the Durable Object runtime RemoteRelay uses, in this process. */
class FakeRelaySocket {
  readonly sent: Array<string | ArrayBuffer> = [];
  closedWith: { code: number; reason: string } | null = null;
  private attachment: unknown = null;
  constructor(private readonly state: FakeRelayState) {}
  send(message: string | ArrayBuffer): void {
    if (this.closedWith) throw new Error("WebSocket is closed");
    this.sent.push(message);
  }
  close(code = 1000, reason = ""): void {
    if (this.closedWith) return;
    this.closedWith = { code, reason };
    this.state.sockets.delete(this);
  }
  serializeAttachment(value: unknown): void {
    this.attachment = structuredClone(value);
  }
  deserializeAttachment(): unknown {
    return this.attachment === null ? null : structuredClone(this.attachment);
  }
}

class FakeRelayState {
  readonly sockets = new Map<FakeRelaySocket, string[]>();
  alarmAt: number | null = null;
  private readonly db = new DatabaseSync(":memory:");
  readonly storage = {
    sql: {
      exec: (query: string, ...bindings: unknown[]) => {
        const rows = this.db.prepare(query).all(...(bindings as never[]));
        return { toArray: () => rows };
      }
    },
    setAlarm: async (when: number) => {
      this.alarmAt = when;
    }
  };
  acceptWebSocket(ws: FakeRelaySocket, tags: string[]): void {
    this.sockets.set(ws, tags);
  }
  getWebSockets(tag?: string): FakeRelaySocket[] {
    return [...this.sockets.entries()].filter(([, tags]) => !tag || tags.includes(tag)).map(([ws]) => ws);
  }
  setWebSocketAutoResponse(): void {}
}

/** A REMOTE_RELAY namespace of in-process relays, by name. */
function fakeRelayNamespace() {
  const relays = new Map<string, { relay: RemoteRelay; state: FakeRelayState }>();
  const entry = (name: string) => {
    let found = relays.get(name);
    if (!found) {
      const state = new FakeRelayState();
      found = { relay: new RemoteRelay(state as unknown as DurableObjectState, mockEnv), state };
      relays.set(name, found);
    }
    return found;
  };
  const namespace = {
    idFromName: (name: string) => ({ toString: () => name }),
    get: (id: { toString(): string }) => ({ fetch: (req: Request) => entry(id.toString()).relay.fetch(req) })
  } as unknown as DurableObjectNamespace;
  return { namespace, entry };
}

describe("Multi-Tenant Lab Kiosk SaaS Platform", () => {
  let orgSessionCookie = "";
  let rivalSessionCookie = "";
  let superSessionCookie = "";
  let createdSiteId = "";
  let enrollmentKey = "";
  let deviceToken = "";

  // ----------------------------------------------------------- public pages

  test("Serves Public SaaS Landing Page on root /", async () => {
    const res = await call("/");
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("Content-Type"), "text/html; charset=utf-8");
    const html = await res.text();
    assert.match(html, /Turn Any Computer Into a/);
    assert.match(html, /Download Kiosk ISO/);
    assert.match(html, /Register Your Organization/);
    assert.match(html, /id="mobile-toggle"/);
    assert.match(html, /id="mobile-drawer"/);
    // The home page keeps hardware short and links to the full requirements.
    assert.match(html, /Runs on the Computers You Have[\s\S]*href="\/specs">Full requirements/);
    assert.match(html, /id="pricing-teaser"[\s\S]*href="\/pricing"/);
    for (const feature of ["Exam Mode", "Power Schedules", "Usage Reports", "Managed Printing", "Single Sign-On for Staff"]) {
      assert.ok(html.includes(feature), `the home page names ${feature}`);
    }
  });

  test("Opens the sign-in dialog when redirected with ?login=1", async () => {
    const html = await (await call("/?login=1")).text();
    assert.match(html, /const requestedModal = "login"/);
  });

  test("Serves dedicated public pages: /features, /specs, /pricing, /download, /docs and 301 redirects /wiki", async () => {
    const features = await (await call("/features")).text();
    assert.match(features, /Enterprise Kiosk/);
    assert.match(features, /Tamper-Proof OS Lockdown/);

    const specs = await (await call("/specs")).text();
    assert.match(specs, /Technical Specifications/);
    assert.match(specs, /class="specs-table-container"/);

    const pricing = await (await call("/pricing")).text();
    assert.match(pricing, /Plans &amp; Pricing/);
    assert.match(pricing, /<h2 class="pricing-tier">Free<\/h2>[\s\S]*Up to 5 workstations/);
    // Every tier, priced from the catalogue the console sells from (src/plans.ts).
    for (const [tier, monthly, yearly] of [["Starter", "999", "9,990"], ["Standard", "1,999", "19,990"], ["Pro", "4,999", "49,990"]]) {
      assert.match(pricing, new RegExp(`<h2 class="pricing-tier">${tier}</h2>[\\s\\S]*?<span data-price-month>&#8377;${monthly}</span>[\\s\\S]*?Billed &#8377;${yearly} once a year`), tier);
    }
    assert.match(pricing, /15 days free/);
    assert.match(pricing, /<h2 class="pricing-tier">Education<\/h2>[\s\S]*free for a year at a time/);
    assert.match(pricing, /Remote Control add-on/);
    assert.match(pricing, /Compare plans[\s\S]*Staff accounts besides you/);
    assert.match(pricing, /id="pricing-calc"/);
    assert.match(pricing, /renew by themselves/, "the page says plans renew");
    assert.doesNotMatch(pricing, /never renewed without you/, "the old promise is gone");
    assert.match(pricing, /href="\/contact\?reason=sales">Contact sales/);
    assert.doesNotMatch(pricing, /Education Grant|50%/, "the old grant and the discount are gone");
    assert.match(pricing, /href="\/refunds">Refund &amp; Cancellation Policy/);
    const refunds = await call("/refunds");
    assert.equal(refunds.status, 200);
    const refundsHtml = await refunds.text();
    assert.match(refundsHtml, /<h1>Refund &amp; Cancellation Policy<\/h1>/);
    assert.match(refundsHtml, /Every payment is final/);
    assert.match(refundsHtml, /charged twice/, "duplicate charges are still refunded");
    assert.match(refundsHtml, /renews by itself each month or year until you cancel/, "the policy describes automatic renewal");
    assert.match(refundsHtml, /Cancelling stops every later charge at once/);
    assert.doesNotMatch(refundsHtml, /Nothing renews by itself/, "the old promise is gone");
    assert.equal((await call("/refunds?tenant=greenwood")).status, 200, "served on any address, like the other legal pages");

    const download = await (await call("/download")).text();
    assert.match(download, /Download/);
    assert.match(download, /SHA256 Checksum/);
    // The page points at what is published; it never states a version or a checksum of its own.
    assert.ok(download.includes('href="https://github.com/akbhoi/labkiosk/releases/latest/download/labkiosk-debian13-amd64.iso.sha256"'));
    assert.ok(!/\bv\d+\.\d+\.\d+\b/.test(download), "no version number is written into the page");
    assert.ok(!/\b[0-9a-f]{64}\b/.test(download), "no checksum is written into the page");
    // The footer is on every page: its section links go to the home page, where the sections are.
    assert.ok(download.includes('href="/#audiences"') && download.includes('href="/#security"') && !/href="#(audiences|security)"/.test(download));

    const docs = await (await call("/docs")).text();
    assert.match(docs, /Documentation/);
    assert.match(docs, /Architecture Overview/);

    const wikiRedirect = await call("/wiki");
    assert.equal(wikiRedirect.status, 301);
    assert.equal(new URL(wikiRedirect.headers.get("Location")!).pathname, "/docs");

    const wikiSubRedirect = await call("/wiki/getting-started");
    assert.equal(wikiSubRedirect.status, 301);
    assert.equal(new URL(wikiSubRedirect.headers.get("Location")!).pathname, "/docs");
  });

  // -------------------------------------------------------- registration

  test("Rejects registration with a weak password", async () => {
    const { res, data } = await callJson(
      "/api/auth/register",
      json(signupBody({ email: "weak@example.com", password: "short", subdomain: "weakorganization" }))
    );
    assert.equal(res.status, 400);
    assert.match(data.error, /at least 12 characters/);
  });

  test("Registration needs a phone number, a console address and the email code", async () => {
    const noPhone = await callJson("/api/auth/register", json(signupBody({ phone: "" })));
    assert.equal(noPhone.res.status, 400);
    assert.match(noPhone.data.error, /country code/);
    const localPhone = await callJson("/api/auth/register", json(signupBody({ phone: "98765 43210" })));
    assert.equal(localPhone.res.status, 400, "a number without its country code is refused");
    for (const subdomain of ["", "ab", "-greenwood", "greenwood-", "admin", "sexy-shop", "p0rn-hub", "sbi-netbanking"]) {
      const { res, data } = await callJson("/api/auth/register", json(signupBody({ subdomain })));
      assert.equal(res.status, 400, `the console address ${JSON.stringify(subdomain)} is refused`);
      assert.match(data.error, /console address|not available/);
    }
    const noTerms = await callJson("/api/auth/register", json(signupBody({ acceptTerms: false })));
    assert.equal(noTerms.res.status, 400);
    const disposable = await callJson("/api/auth/register/email-code", json({ email: "someone@mailinator.com" }));
    assert.equal(disposable.res.status, 400, "a throwaway inbox cannot hold a signup");
    // A code that was never sent is not accepted.
    const unsent = await callJson("/api/auth/register", json(signupBody({ email: "nocode@example.com", subdomain: "nocode", phoneToken: await phoneTokenFor(phoneFor("nocode@example.com")) })));
    assert.equal(unsent.res.status, 400);
    assert.match(unsent.data.error, /expired/);
  });

  test("A registration's country decides its state, postal code and tax ID", async () => {
    // Signup's second step reads these (src/signup.ts readOrganization); the route is tested below.
    const refused = (overrides: Record<string, unknown>, pattern: RegExp, why: string) => {
      const read = readOrganization(signupBody(overrides));
      assert.ok(read.problem !== null, why);
      assert.match(read.problem!, pattern, why);
    };
    refused({ country: "Atlantis" }, /country/, "a country that is not on the list");
    refused({ country: "" }, /country/, "no country");
    refused({ city: "" }, /address/, "no city");
    refused({ postalCode: "7510" }, /postal code/, "a PIN code has six digits");
    refused({ postalCode: "" }, /postal code/, "India's addresses carry one");
    refused({ region: "Atlantis" }, /state or union territory/, "a state India does not have");
    refused({ region: "" }, /state or union territory/, "India's states are listed, so one is chosen");
    refused({ taxId: "12345" }, /GSTIN/, "a GSTIN has fifteen characters");
    refused({ country: "US", region: "California", postalCode: "751001", taxId: "" }, /postal code/, "the code is checked against the country sent");
    // The ISO code and the name are the same country.
    for (const country of ["IN", "in", "India"]) {
      assert.equal(readOrganization(signupBody({ country })).problem, null, `${country} is accepted`);
    }
    const emirates = readOrganization(signupBody({ country: "AE", region: "Dubai", postalCode: "", taxId: "100123456700003" }));
    assert.equal(emirates.problem, null, "a country without postal codes needs none");

    // The table is consistent with itself: every example passes its own pattern.
    const codes = new Set(COUNTRIES.map((row) => row[0]));
    assert.equal(codes.size, COUNTRIES.length, "no country is listed twice");
    for (const [code, , dial] of COUNTRIES) {
      assert.match(code, /^[A-Z]{2}$/);
      assert.match(dial, /^[1-9]\d{0,3}$/, `${code} has a calling code`);
    }
    for (const [code, [, example]] of Object.entries(POSTAL_FORMATS)) {
      assert.ok(codes.has(code), `${code} is a listed country`);
      assert.equal(postalCodeProblem(code, cleanPostalCode(example)), null, `${code}'s example postal code passes`);
      assert.ok(needsPostalCode(code), `${code} cannot both have a format and no postal code`);
    }
    for (const [code, format] of Object.entries(TAX_IDS)) {
      assert.ok(codes.has(code), `${code} is a listed country`);
      if (format.pattern) assert.equal(taxIdProblem(code, cleanTaxId(format.example)), null, `${code}'s example tax ID passes`);
    }
    for (const code of [...Object.keys(STATES), ...NO_POSTAL_CODE, ...KEEPS_LEADING_ZERO]) assert.ok(codes.has(code), `${code} is a listed country`);
    // Italy's numbers keep their 0 after +39: the form must not strip it, and the server takes it.
    assert.ok(KEEPS_LEADING_ZERO.includes("IT"));
    assert.equal(normalizePhone("+39 06 6982 1234"), "+390669821234");

    // The form reads the same table, as an immutable file.
    const table = await call(GEO_DATA_PATH);
    assert.equal(table.status, 200);
    assert.equal(table.headers.get("Cache-Control"), "public, max-age=31536000, immutable");
    assert.equal(((await table.json()) as { countries: unknown[] }).countries.length, COUNTRIES.length);
    assert.equal((await call("/assets/geo-00000000.json")).headers.get("Cache-Control"), "no-store");
    const landing = await (await call("/register")).text();
    assert.ok(landing.includes(GEO_DATA_PATH), "the registration form asks for the current table, for its calling codes");
    assert.doesNotMatch(landing, /id="reg-country"/, "the address is asked for after sign-in");
  });

  test("A wrong code is refused and stops working after five guesses", async () => {
    const email = "guesser@example.com";
    assert.equal((await call("/api/auth/register/email-code", json({ email }))).status, 200);
    const code = lastMailTo(email).subject.slice(0, 6);
    const wrong = code === "000000" ? "111111" : "000000";
    const phoneToken = await phoneTokenFor(phoneFor(email));
    for (let i = 0; i < 5; i++) {
      const { res } = await callJson("/api/auth/register", json(signupBody({ email, subdomain: "guesser", emailCode: wrong, phoneToken })));
      assert.equal(res.status, 400);
    }
    const { res, data } = await callJson("/api/auth/register", json(signupBody({ email, subdomain: "guesser", emailCode: code, phoneToken })));
    assert.equal(res.status, 400, "the right code no longer works after five wrong ones");
    assert.match(data.error, /expired/);
    // The used-up code is gone, so a fresh one may be asked for (five per hour per address).
    const resend = await callJson("/api/auth/register/email-code", json({ email }));
    assert.equal(resend.res.status, 200);
    const again = await callJson("/api/auth/register/email-code", json({ email }));
    assert.equal(again.res.status, 429, "the next one waits a minute");
  });

  test("An emailed code is stored keyed by PASSWORD_PEPPER, so a copy of the database cannot be searched for it", async () => {
    const email = "keyed-code@example.com";
    assert.equal((await call("/api/auth/register/email-code", json({ email }))).status, 200);
    const code = lastMailTo(email).subject.slice(0, 6);
    const row = await getDatabase(mockEnv).prepare("SELECT code_hash FROM email_codes WHERE id = ?").bind(`signup:${email}`).first<{ code_hash: string }>();
    assert.ok(row);
    assert.notEqual(row!.code_hash, await sha256Hex(`signup:${email}:${code}`), "not the unkeyed hash a copy of D1 could brute-force");
    assert.equal(row!.code_hash, await oneTimeCodeHash(passwordPepper(mockEnv), `signup:${email}:${code}`));
    assert.notEqual(row!.code_hash, await oneTimeCodeHash("another-pepper-of-sufficient-length-0123456789", `signup:${email}:${code}`));
  });

  test("A registration with both codes is active at once on Free, is welcomed by email, and signs nobody in", async () => {
    // Without the texted code nothing is created.
    const untexted = await submitSignup({ email: "untexted@greenwood.example", phone: "+91 98765 43210", subdomain: "greenwood", phoneToken: null });
    assert.equal(untexted.res.status, 400);
    assert.match(untexted.data.error, /Verify your phone number/);
    assert.equal(await findTenantBySubdomain(getDatabase(mockEnv), "greenwood"), null);

    const { res, data } = await submitSignup({
      name: "Greenwood Holdings",
      contactName: "Gwen Wood",
      email: "operator@greenwood.example",
      phone: "+91 98765 43210",
      subdomain: "greenwood"
    });
    assert.equal(res.status, 200, JSON.stringify(data));
    assert.equal(data.status, "ok");
    assert.equal(data.active, true, "nobody approves a registration");
    assert.equal(data.reference, undefined, "no task is opened for it");
    assert.equal(res.headers.get("Set-Cookie"), null, "the customer signs in with the password, like every sign-in");

    const welcome = lastMailTo("operator@greenwood.example");
    assert.match(welcome.subject, /Your Lab Kiosk account is ready/);
    assert.match(welcome.text, /greenwood\.labkiosk\.org/);

    const tenant = await findTenantBySubdomain(getDatabase(mockEnv), "greenwood");
    assert.equal(tenant!.status, "active");
    assert.equal(tenant!.workstation_limit, PRICING.freeWorkstations);
    const profile = await getDatabase(mockEnv)
      .prepare("SELECT contact_phone, email_verified_at, phone_verified_at, city FROM organization_profiles WHERE tenant_id = ?")
      .bind(tenant!.id)
      .first<{ contact_phone: string; email_verified_at: number | null; phone_verified_at: number | null; city: string }>();
    assert.equal(profile!.contact_phone, "+919876543210", "the phone number is stored in international form");
    assert.ok(profile!.email_verified_at && profile!.phone_verified_at, "both proved by their codes");
    assert.equal(profile!.city, "", "the address comes with the second step, after sign-in");
    const tasks = await getDatabase(mockEnv).prepare("SELECT COUNT(*) AS n FROM conversations WHERE tenant_id = ?").bind(tenant!.id).first<{ n: number }>();
    assert.equal(tasks!.n, 0, "nothing waits in the super admin's Tasks");

    const wrongPassword = await callJson("/api/auth/login", json({ email: "operator@greenwood.example", password: "WrongPassword123!" }));
    assert.equal(wrongPassword.res.status, 401, "a stranger learns nothing about the account");
  });

  test("Registration is closed while phone verification is not set up", async () => {
    const unset: Env = { ...mockEnv, FIREBASE_PROJECT_ID: undefined, FIREBASE_API_KEY: undefined, FIREBASE_AUTH_DOMAIN: undefined };
    const { res, data } = await submitSignup({ email: "no-sms@example.com", subdomain: "no-sms" }, unset);
    assert.equal(res.status, 503);
    assert.match(data.error, /temporarily unavailable/);
    assert.equal(await findTenantBySubdomain(getDatabase(mockEnv), "no-sms"), null);
    const page = await (await worker.fetch(request("/register"), unset)).text();
    assert.match(page, /Registration Is Closed for Now/);
    assert.doesNotMatch(page, /id="register-form"/);
  });

  test("Tasks and Support are the super admin's alone", async () => {
    for (const path of ["/api/super/inbox?box=tasks", "/api/super/inbox?box=support"]) {
      assert.equal((await call(path)).status, 401, `${path} refuses an anonymous caller`);
    }
    for (const page of ["/super/tasks", "/super/mail"]) {
      // Signed out: sent to the sign-in page, never shown the console.
      const signedOut = await call(page);
      assert.equal(signedOut.status, 302);
      assert.match(signedOut.headers.get("Location") || "", /\/\?login=1$/);
    }
  });

  test("A new organization signs in, and its console opens once the organization's details are entered", async () => {
    // The rest of the suite manages staff and Remote Control on greenwood and enrols more than
    // Free's workstations: a Custom plan has room for all of it.
    await getDatabase(mockEnv).prepare("UPDATE tenants SET license_plan = 'commercial', remote_seats_paid = 10, workstation_limit = 45 WHERE subdomain = 'greenwood'").run();

    // The organization's owner administers it, so sign-in asks for an emailed code as well.
    const login = await signIn({ email: "operator@greenwood.example", password: "OrganizationPassword123!" });
    assert.equal(login.status, 200);
    // Sessions are host-only: signing in on the apex sets no session there for an organization's
    // console, clears the parent-domain cookie earlier releases set, and hands off to the subdomain.
    const loginCookies = login.headers.getSetCookie();
    assert.ok(!loginCookies.some((c) => /^(__Host-)?labkiosk_session=[0-9a-f]/.test(c)), "no session on the apex");
    assert.ok(loginCookies.some((c) => /^labkiosk_session=;.*Max-Age=0.*Domain=\.labkiosk\.org/.test(c)), "the old domain-wide cookie is cleared");
    const { redirect } = (await login.clone().json()) as { redirect: string };
    const handoff = new URL(redirect);
    assert.equal(handoff.host, "greenwood.labkiosk.org");
    assert.equal(handoff.pathname, "/api/auth/handoff");
    assert.equal(handoff.searchParams.get("next"), "/admin");

    // The code opens only on the host it names, and only once.
    const elsewhere = await worker.fetch(new Request(redirect.replace("greenwood.labkiosk.org", "riverside.labkiosk.org")), mockEnv);
    assert.equal(elsewhere.headers.get("Location"), "/?signin=expired");
    assert.equal(elsewhere.headers.getSetCookie().length, 0);
    const handed = await worker.fetch(new Request(redirect), mockEnv);
    assert.equal(handed.status, 302);
    assert.equal(handed.headers.get("Location"), "/admin");
    const cookie = handed.headers.getSetCookie().find((c) => c.startsWith("__Host-labkiosk_session="))!;
    assert.match(cookie, /HttpOnly/);
    assert.match(cookie, /Secure/);
    assert.match(cookie, /Path=\//);
    assert.doesNotMatch(cookie, /Domain=/, "host-only");
    const replay = await worker.fetch(new Request(redirect), mockEnv);
    assert.equal(replay.headers.get("Location"), "/?signin=expired", "a spent code is refused");
    assert.equal(replay.headers.getSetCookie().length, 0);
    orgSessionCookie = cookie.split(";")[0];

    // Signup's second step: until the organization's details are entered, the console is that one page.
    for (const page of ["/admin", "/admin/workstations", "/admin/plan"]) {
      const gated = await call(`${page}?tenant=greenwood`, { cookie: orgSessionCookie });
      assert.equal(gated.status, 302, `${page} waits for the organization's details`);
      assert.equal(new URL(gated.headers.get("Location")!).pathname, "/admin/setup");
    }
    const setup = await call("/admin/setup?tenant=greenwood", { cookie: orgSessionCookie });
    assert.equal(setup.status, 200);
    const setupHtml = await setup.text();
    assert.match(setupHtml, /<form id="organization-form">/);
    assert.match(setupHtml, /<select class="form-input" id="reg-country"/);
    assert.equal((await call("/home?tenant=greenwood")).status, 404, "nothing public before the organization has a name");
    const keyRow = await getDatabase(mockEnv).prepare("SELECT enrollment_key FROM tenants WHERE subdomain = 'greenwood'").first<{ enrollment_key: string }>();
    const early = await callJson("/api/devices/enroll", json({ subdomain: "greenwood", clientId: "PC-EARLY", enrollmentKey: keyRow!.enrollment_key }));
    assert.equal(early.res.status, 403, "no workstation enrols before the organization is set up");
    assert.match(early.data.error, /Finish setting up/);
    assert.equal((await call("/api/plan/trial?tenant=greenwood", { ...json({}), cookie: orgSessionCookie })).status, 409, "nothing is bought before it either");

    assert.equal((await call("/api/tenant/organization?tenant=greenwood", json({ name: "Anon" }))).status === 200, false, "anonymous callers are refused");
    const badName = await completeOrganization(orgSessionCookie, "greenwood", { name: "XXX Videos" });
    assert.equal(badName.res.status, 400);
    assert.match(badName.data.error, /cannot be used/);
    const noCity = await completeOrganization(orgSessionCookie, "greenwood", { name: "Greenwood Holdings", city: "" });
    assert.equal(noCity.res.status, 400);
    const done = await completeOrganization(orgSessionCookie, "greenwood", { name: "Greenwood Holdings" });
    assert.equal(done.res.status, 200, JSON.stringify(done.data));
    const twice = await completeOrganization(orgSessionCookie, "greenwood", { name: "Greenwood Again" });
    assert.equal(twice.res.status, 409, "the details are entered once; support changes them after");
    const after = await call("/admin/setup?tenant=greenwood", { cookie: orgSessionCookie });
    assert.equal(after.status, 302);
    assert.equal(new URL(after.headers.get("Location")!).pathname, "/admin");
    const tenantRow = await getDatabase(mockEnv)
      .prepare("SELECT t.name, t.profile_completed_at, p.city, p.tax_id FROM tenants t JOIN organization_profiles p ON p.tenant_id = t.id WHERE t.subdomain = 'greenwood'")
      .first<{ name: string; profile_completed_at: number | null; city: string; tax_id: string }>();
    assert.equal(tenantRow!.name, "Greenwood Holdings");
    assert.ok(tenantRow!.profile_completed_at);
    assert.equal(tenantRow!.city, "Bhubaneswar");
    assert.equal(tenantRow!.tax_id, "21ABCDE1234F1Z5");
  });

  test("Registers a second, unrelated organization for isolation checks", async () => {
    rivalSessionCookie = await registerApprovedOrganization({
      name: "Riverside Academy",
      contactName: "Rita Rivers",
      email: "operator@riverside.example",
      password: "RiversidePass456!",
      subdomain: "riverside"
    });
  });

  test("A phone token is accepted only when Google signed it for this project, recently, for this number", async () => {
    const config = { projectId: "labkiosk-test", apiKey: "AIzaSyTestKey000000000000000", authDomain: "labkiosk-test.firebaseapp.com" };
    const signer = await firebaseSigner();
    const stranger = await firebaseSigner("other-kid");
    const now = 1_800_000_000;
    const fetcher = (async () => signer.jwksResponse()) as unknown as typeof fetch;
    const check = (token: unknown, phone = "+919876543210", fetch: typeof globalThis.fetch = fetcher) =>
      verifyPhoneToken(config, token, phone, { fetcher: fetch, now });
    const claims = (over: Record<string, unknown> = {}) => ({
      iss: "https://securetoken.google.com/labkiosk-test",
      aud: "labkiosk-test",
      sub: "firebase-uid",
      iat: now - 30,
      exp: now + 3570,
      auth_time: now - 30,
      phone_number: "+919876543210",
      firebase: { sign_in_provider: "phone", identities: { phone: ["+919876543210"] } },
      ...over
    });
    resetFirebaseKeys();
    assert.deepEqual(await check(await signer.sign(claims())), { ok: true, phone: "+919876543210" });
    const reason = async (token: unknown, phone?: string) => ((await check(token, phone)) as { reason: string }).reason;
    assert.equal(await reason(await stranger.sign(claims())), "signature", "a key Google never published");
    assert.equal(await reason((await signer.sign(claims())).replace(/\.[^.]+$/, ".AAAA")), "signature", "a forged signature");
    assert.equal(await reason(await signer.sign(claims({ aud: "someone-else" }))), "claims", "another project's token");
    assert.equal(await reason(await signer.sign(claims({ iss: "https://securetoken.google.com/someone-else" }))), "claims");
    assert.equal(await reason(await signer.sign(claims({ exp: now - 120 }))), "claims", "expired");
    assert.equal(await reason(await signer.sign(claims({ firebase: { sign_in_provider: "password" } }))), "claims", "not a phone sign-in");
    assert.equal(await reason(await signer.sign(claims({ auth_time: now - 16 * 60 }))), "stale", "a code entered long ago");
    assert.equal(await reason(await signer.sign(claims()), "+919876500000"), "mismatch", "another number than the form's");
    assert.equal(await reason(await signer.sign(claims(), { alg: "HS256" })), "malformed", "only RS256");
    for (const junk of [undefined, "", "a.b", "x".repeat(5000), 42]) assert.equal(await reason(junk), "malformed");
    // Google's keys out of reach: the token is not judged, and the caller says to try again.
    resetFirebaseKeys();
    const down = await check(await signer.sign(claims()), "+919876543210", (async () => new Response("", { status: 500 })) as unknown as typeof fetch);
    assert.equal(down.ok, false);
    assert.equal((down as { reason: string }).reason, "unavailable");
    resetFirebaseKeys();
  });

  test("Firebase settings are all or nothing, and only Firebase's shapes are accepted", () => {
    const base = { ...mockEnv, FIREBASE_PROJECT_ID: undefined, FIREBASE_API_KEY: undefined, FIREBASE_AUTH_DOMAIN: undefined } as Env;
    assert.equal(firebaseConfigProblem(base), null, "off");
    assert.match(firebaseConfigProblem({ ...base, FIREBASE_PROJECT_ID: "labkiosk-test" })!, /half configured/);
    const full = { ...base, FIREBASE_PROJECT_ID: "labkiosk-test", FIREBASE_API_KEY: "AIzaSyTestKey000000000000000", FIREBASE_AUTH_DOMAIN: "labkiosk-test.firebaseapp.com" };
    assert.equal(firebaseConfigProblem(full), null);
    assert.match(firebaseConfigProblem({ ...full, FIREBASE_AUTH_DOMAIN: "evil.example/'; script-src *" })!, /FIREBASE_AUTH_DOMAIN/);
    assert.match(firebaseConfigProblem({ ...full, FIREBASE_PROJECT_ID: "Bad Project" })!, /FIREBASE_PROJECT_ID/);
  });

  test("With Firebase configured, registration needs the texted code, and records the phone as verified", async () => {
    const signer = await firebaseSigner();
    const firebaseEnv: Env = { ...mockEnv, FIREBASE_PROJECT_ID: "labkiosk-test", FIREBASE_API_KEY: "AIzaSyTestKey000000000000000", FIREBASE_AUTH_DOMAIN: "labkiosk-test.firebaseapp.com" };
    const realFetch = globalThis.fetch;
    const fetchMock = mock.method(globalThis, "fetch", async (input: RequestInfo | URL, init?: RequestInit) =>
      String(input) === FIREBASE_JWKS_URL ? signer.jwksResponse() : realFetch(input, init)
    );
    resetFirebaseKeys();
    try {
      const now = Math.floor(Date.now() / 1000);
      const token = (phone: string) =>
        signer.sign({
          iss: "https://securetoken.google.com/labkiosk-test", aud: "labkiosk-test", sub: "uid-1",
          iat: now, exp: now + 3600, auth_time: now, phone_number: phone, firebase: { sign_in_provider: "phone" }
        });

      // No token: refused, nothing is created.
      const bare = await submitSignup({ email: "sms-none@example.com", subdomain: "sms-none" }, firebaseEnv);
      assert.equal(bare.res.status, 400);
      assert.match(bare.data.error, /Verify your phone number/);
      assert.equal(await findTenantBySubdomain(getDatabase(mockEnv), "sms-none"), null);

      // A token for another number: refused.
      const other = await submitSignup({ email: "sms-other@example.com", subdomain: "sms-other", phoneToken: await token("+919999999999") }, firebaseEnv);
      assert.equal(other.res.status, 400);
      assert.match(other.data.error, /number was changed/);

      // The right one: registered, and the phone is verified by SMS (no one marked it).
      const good = await submitSignup({ email: "sms-good@example.com", subdomain: "sms-good", phone: "+91 99999 00015", phoneToken: await token("+919999900015") }, firebaseEnv);
      assert.equal(good.res.status, 200, JSON.stringify(good.data));
      const tenant = await findTenantBySubdomain(getDatabase(mockEnv), "sms-good");
      const profile = await getDatabase(mockEnv)
        .prepare("SELECT phone_verified_at, phone_verified_by FROM organization_profiles WHERE tenant_id = ?")
        .bind(tenant!.id)
        .first<{ phone_verified_at: number | null; phone_verified_by: string | null }>();
      assert.ok(profile!.phone_verified_at && Math.abs(profile!.phone_verified_at - now) < 60);
      assert.equal(profile!.phone_verified_by, null);
      assert.doesNotMatch(lastMailTo("sms-good@example.com").text, /We will confirm your phone number/);

      // A texted code is the proof approval used to wait for: the account is active on Free at once.
      assert.equal(good.data.active, true);
      assert.equal(good.data.reference, undefined, "no task is opened");
      assert.equal(tenant!.status, "active");
      const limits = await getDatabase(mockEnv).prepare("SELECT workstation_limit, license_plan FROM tenants WHERE id = ?").bind(tenant!.id).first<any>();
      assert.deepEqual({ ...limits }, { workstation_limit: PRICING.freeWorkstations, license_plan: null });
      const welcome = lastMailTo("sms-good@example.com");
      assert.match(welcome.subject, /Your Lab Kiosk account is ready/);
      assert.match(welcome.text, /sms-good\.labkiosk\.org/);
      const tasks = await getDatabase(mockEnv).prepare("SELECT COUNT(*) AS n FROM conversations WHERE tenant_id = ?").bind(tenant!.id).first<{ n: number }>();
      assert.equal(tasks!.n, 0);
      const login = await signIn({ email: "sms-good@example.com", password: "OrganizationPassword123!" });
      assert.equal(login.status, 200, "the account signs in without anyone approving it");
      const cookie = await sessionOf(login);
      const gate = await call("/admin?tenant=sms-good", { cookie });
      assert.equal(new URL(gate.headers.get("Location")!).pathname, "/admin/setup", "and lands on its second step");
      const done = await completeOrganization(cookie, "sms-good", { name: "Sms Good Ltd" });
      assert.equal(done.res.status, 200, JSON.stringify(done.data));
      assert.equal((await call("/admin?tenant=sms-good", { cookie })).status, 200, "then the console opens");

      // Half a configuration refuses rather than skip the check.
      const half = await submitSignup({ email: "sms-half@example.com", subdomain: "sms-half" }, { ...mockEnv, FIREBASE_API_KEY: undefined, FIREBASE_AUTH_DOMAIN: undefined } as Env);
      assert.equal(half.res.status, 503);

      // The registration page carries the settings and its CSP lets Firebase and reCAPTCHA in; other pages do not.
      const page = await worker.fetch(request("/register"), firebaseEnv);
      const csp = page.headers.get("Content-Security-Policy") || "";
      assert.match(csp, /script-src [^;]*https:\/\/www\.gstatic\.com\/firebasejs\//);
      assert.match(csp, /frame-src [^;]*https:\/\/labkiosk-test\.firebaseapp\.com/);
      assert.match(csp, /connect-src [^;]*https:\/\/identitytoolkit\.googleapis\.com/);
      const html = await page.text();
      assert.ok(html.includes('id="reg-sms-send"'));
      assert.ok(html.includes('"projectId":"labkiosk-test"'));
      const home = await worker.fetch(request("/"), firebaseEnv);
      assert.doesNotMatch(home.headers.get("Content-Security-Policy") || "", /firebasejs|recaptcha/);
      assert.ok(!(await home.text()).includes("labkiosk-test"));
    } finally {
      fetchMock.mock.restore();
      resetFirebaseKeys();
    }
  });

  test("A super admin emails a one-time link that verifies an organization's phone by text message", async () => {
    const signer = await firebaseSigner();
    const firebaseEnv: Env = { ...mockEnv, FIREBASE_PROJECT_ID: "labkiosk-test", FIREBASE_API_KEY: "AIzaSyTestKey000000000000000", FIREBASE_AUTH_DOMAIN: "labkiosk-test.firebaseapp.com" };
    const fb = async (path: string, init: RequestInit & { cookie?: string } = {}) => {
      const res = await worker.fetch(request(path, init), firebaseEnv);
      return { res, data: res.headers.get("Content-Type")?.includes("json") ? ((await res.clone().json()) as any) : null };
    };
    // Registered before phones were checked by text message: not verified, with its registration task.
    const signup = await legacyRegistration({ name: "Linked Org", email: "linked@example.org", subdomain: "linked-org", phone: "+91 88888 43210" });
    const declined = await legacyRegistration({ name: "No Link Org", email: "nolink@example.org", subdomain: "nolink-org" });
    const realFetch = globalThis.fetch;
    const fetchMock = mock.method(globalThis, "fetch", async (input: RequestInfo | URL, init?: RequestInit) =>
      String(input) === FIREBASE_JWKS_URL ? signer.jwksResponse() : realFetch(input, init)
    );
    resetFirebaseKeys();
    try {
      const admin = await superCookie();
      const task = await taskByReference(admin, signup.reference);
      const db = getDatabase(mockEnv);
      const tenant = await findTenantBySubdomain(db, "linked-org");

      // Without Firebase the inbox offers no link, and the action refuses.
      const unset: Env = { ...mockEnv, FIREBASE_PROJECT_ID: undefined, FIREBASE_API_KEY: undefined, FIREBASE_AUTH_DOMAIN: undefined };
      const plain = async (path: string, init: RequestInit & { cookie?: string } = {}) => worker.fetch(request(path, init), unset);
      assert.equal(((await (await plain(`/api/super/inbox/${task.id}`, { cookie: admin })).json()) as any).smsVerification, false);
      assert.equal((await plain(`/api/super/inbox/${task.id}/phone-link`, { ...json({}), cookie: admin })).status, 503);
      assert.equal((await fb(`/api/super/inbox/${task.id}/phone-link`, { ...json({}), cookie: orgSessionCookie })).res.status, 403);

      const detail = await fb(`/api/super/inbox/${task.id}`, { cookie: admin });
      assert.equal(detail.data.smsVerification, true);
      assert.equal(detail.data.profile.phone_link_hash, undefined, "the link's hash stays on the server");

      const first = await fb(`/api/super/inbox/${task.id}/phone-link`, { ...json({}), cookie: admin });
      assert.equal(first.res.status, 200, JSON.stringify(first.data));
      const firstToken = lastMailTo("linked@example.org").text.match(/\/verify-phone\?t=([0-9a-f]{64})/)![1];
      const sent = await fb(`/api/super/inbox/${task.id}/phone-link`, { ...json({}), cookie: admin });
      assert.equal(sent.res.status, 200);
      const mail = lastMailTo("linked@example.org");
      assert.match(mail.subject, /Please verify your phone number/);
      assert.match(mail.text, /\u2022+ 3210/, "the email names the number with most digits hidden");
      const token = mail.text.match(/\/verify-phone\?t=([0-9a-f]{64})/)![1];
      assert.notEqual(token, firstToken);
      const stored = await db.prepare("SELECT phone_link_hash, phone_link_expires_at FROM organization_profiles WHERE tenant_id = ?").bind(tenant!.id).first<any>();
      assert.ok(stored.phone_link_hash && !stored.phone_link_hash.includes(token), "only a hash of the token is stored");
      const recorded = await db.prepare("SELECT body FROM conversation_messages WHERE conversation_id = ? AND direction = 'outbound'").bind(task.id).all<{ body: string }>();
      assert.ok(recorded.results.every((m) => !m.body.includes(token)), "the conversation keeps the email without the link");

      // The page: the replaced link and a made-up one are dead; the current one shows the masked number.
      assert.equal((await fb(`/verify-phone?t=${firstToken}`)).res.status, 410);
      assert.equal((await fb("/verify-phone?t=nonsense")).res.status, 410);
      assert.equal((await plain(`/verify-phone?t=${token}`)).status, 410, "without Firebase the page does not work");
      const page = await fb(`/verify-phone?t=${token}`);
      assert.equal(page.res.status, 200);
      assert.match(page.res.headers.get("Content-Security-Policy") || "", /script-src [^;]*https:\/\/www\.gstatic\.com\/firebasejs\//);
      const html = await page.res.text();
      assert.ok(html.includes("linked-org") && html.includes("3210"), "the account is named by its address until its details are entered");

      const now = Math.floor(Date.now() / 1000);
      const idToken = (phone: string) =>
        signer.sign({
          iss: "https://securetoken.google.com/labkiosk-test", aud: "labkiosk-test", sub: "uid-2",
          iat: now, exp: now + 3600, auth_time: now, phone_number: phone, firebase: { sign_in_provider: "phone" }
        });
      const verify = (body: unknown) => fb("/api/verify-phone", { ...json(body), headers: { "CF-Connecting-IP": "203.0.113.90" } });
      assert.equal((await verify({ token: firstToken, phoneToken: await idToken("+918888843210") })).res.status, 410);
      const wrong = await verify({ token, phoneToken: await idToken("+919999999999") });
      assert.equal(wrong.res.status, 400, "a token for another number does not verify this one");
      assert.equal((await verify({ token, phoneToken: "not.a.token" })).res.status, 400);
      const done = await verify({ token, phoneToken: await idToken("+918888843210") });
      assert.equal(done.res.status, 200, JSON.stringify(done.data));
      const profile = await db.prepare("SELECT phone_verified_at, phone_verified_by, phone_link_hash FROM organization_profiles WHERE tenant_id = ?").bind(tenant!.id).first<any>();
      assert.ok(profile.phone_verified_at);
      assert.equal(profile.phone_verified_by, null, "verified by text message, not by a person");
      assert.equal(profile.phone_link_hash, null, "the link is spent");
      assert.equal((await verify({ token, phoneToken: await idToken("+918888843210") })).res.status, 410, "the link works once");
      const events = await db.prepare("SELECT body FROM conversation_messages WHERE conversation_id = ? AND direction = 'event'").bind(task.id).all<{ body: string }>();
      assert.ok(events.results.some((m) => /verified by text message/.test(m.body)));
      assert.equal((await fb(`/api/super/inbox/${task.id}/phone-link`, { ...json({}), cookie: admin })).res.status, 409, "a verified number needs no link");

      // A rejected registration is sent none.
      await db.prepare("UPDATE tenants SET status = 'rejected' WHERE subdomain = 'nolink-org'").run();
      const declinedTask = await taskByReference(admin, declined.reference);
      assert.equal((await fb(`/api/super/inbox/${declinedTask.id}/phone-link`, { ...json({}), cookie: admin })).res.status, 409);
    } finally {
      fetchMock.mock.restore();
      resetFirebaseKeys();
    }
  });

  test("Turnstile guards the registration code, the contact code and sign-in once it is configured", async () => {
    const turnstileEnv: Env = { ...mockEnv, TURNSTILE_SITE_KEY: "0x4AAAAAAAsite", TURNSTILE_SECRET_KEY: "0x4AAAAAAAsecret" };
    const post = (path: string, body: unknown, env = turnstileEnv) =>
      worker.fetch(request(path, { ...json(body), headers: { "CF-Connecting-IP": "203.0.113.77" } }), env);
    const verdicts: Array<{ success: boolean; action?: string }> = [];
    const seen: FormData[] = [];
    const realFetch = globalThis.fetch;
    const fetchMock = mock.method(globalThis, "fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
      if (String(input) !== "https://challenges.cloudflare.com/turnstile/v0/siteverify") return realFetch(input, init);
      seen.push(init!.body as FormData);
      return new Response(JSON.stringify(verdicts.shift() ?? { success: false }), { headers: { "Content-Type": "application/json" } });
    });
    try {
      // The contact form: the check stands in front of the code its message needs.
      const contact = { email: "tess@town.example" };
      assert.equal((await post("/api/contact/email-code", contact)).status, 400, "no token, no code");
      assert.equal(seen.length, 0, "nothing to verify without a token");

      verdicts.push({ success: false });
      assert.equal((await post("/api/contact/email-code", { ...contact, turnstileToken: "bad" })).status, 400);
      verdicts.push({ success: true, action: "signup" });
      assert.equal((await post("/api/contact/email-code", { ...contact, turnstileToken: "other-form" })).status, 400, "a token from the other form does not count");
      verdicts.push({ success: true, action: "contact" });
      const accepted = await post("/api/contact/email-code", { ...contact, turnstileToken: "good" });
      assert.equal(accepted.status, 200);
      const last = seen.at(-1)!;
      assert.equal(last.get("secret"), "0x4AAAAAAAsecret");
      assert.equal(last.get("response"), "good");
      assert.equal(last.get("remoteip"), "203.0.113.77");

      assert.equal((await post("/api/auth/register/email-code", { email: "new@town.example" })).status, 400, "the signup code needs the check too");
      verdicts.push({ success: true, action: "signup" });
      assert.equal((await post("/api/auth/register/email-code", { email: "new@town.example", turnstileToken: "good" })).status, 200);

      // Sign-in: no password is looked at before the check passes.
      const credentials = { email: "operator@greenwood.example", password: "OrganizationPassword123!" };
      const checked = seen.length;
      assert.equal((await post("/api/auth/login", credentials)).status, 400, "sign-in needs the check");
      assert.equal(seen.length, checked);
      verdicts.push({ success: true, action: "contact" });
      assert.equal((await post("/api/auth/login", { ...credentials, turnstileToken: "other-form" })).status, 400);
      verdicts.push({ success: true, action: "login" });
      const signedIn = await post("/api/auth/login", { ...credentials, turnstileToken: "good" });
      assert.equal(signedIn.status, 200);
      assert.equal(((await signedIn.json()) as any).status, "two_factor", "the password was checked: the owner's second step follows");
      // An organization's own domain is not a host name the widget runs on, so
      // sign-in there carries no check and relies on the lockouts.
      const elsewhere = await worker.fetch(
        new Request("https://kiosk.customer.example/api/auth/login", { ...json(credentials), headers: { "Content-Type": "application/json", "CF-Connecting-IP": "203.0.113.77" } }),
        turnstileEnv
      );
      assert.equal(elsewhere.status, 200);
      const elsewherePage = await (await worker.fetch(new Request("https://kiosk.customer.example/?login=1", { headers: { Accept: "text/html" } }), turnstileEnv)).text();
      assert.ok(!elsewherePage.includes('id="login-turnstile"'), "and its sign-in form draws none");

      // Half a configuration refuses rather than running unprotected.
      const half: Env = { ...mockEnv, TURNSTILE_SITE_KEY: "0x4AAAAAAAsite" };
      assert.equal((await post("/api/contact/email-code", contact, half)).status, 503);
      assert.equal((await post("/api/auth/login", credentials, half)).status, 503);
    } finally {
      fetchMock.mock.restore();
    }

    // Only the pages with a form load the widget: sign-in, registration and contact.
    const turnstileScript = /<script nonce="[^"]+" src="https:\/\/challenges\.cloudflare\.com\/turnstile\/v0\/api\.js\?render=explicit&amp;onload=lkTurnstileReady" async defer><\/script>/;
    const formPages: Array<[string, string]> = [["/login", "login-turnstile"], ["/?login=1", "login-turnstile"], ["/register", "reg-turnstile"], ["/contact", "contact-turnstile"]];
    for (const [page, slot] of formPages) {
      const html = await (await worker.fetch(request(page), turnstileEnv)).text();
      assert.match(html, turnstileScript, `${page} loads the widget`);
      assert.ok(html.includes(`id="${slot}"`), `${page} draws its check`);
    }
    // The home page and the other public pages carry no form, so they load no widget.
    for (const page of ["/", "/pricing", "/docs", "/iso"]) {
      const html = await (await worker.fetch(request(page), turnstileEnv)).text();
      assert.doesNotMatch(html, /turnstile\/v0\/api\.js|id="(?:reg|contact|login)-turnstile"|id="(?:login|register)-form"/, `${page} loads no widget and no form`);
      assert.ok(html.includes('href="/login"') && html.includes('href="/register"'), `${page} links to the sign-in and registration pages`);
    }
    // The CSP still allows the widget on every page; it costs nothing where no script asks for it.
    const on = await worker.fetch(request("/"), turnstileEnv);
    assert.match(on.headers.get("Content-Security-Policy") || "", /script-src [^;]*https:\/\/challenges\.cloudflare\.com/);
    assert.match(on.headers.get("Content-Security-Policy") || "", /frame-src 'self' https:\/\/challenges\.cloudflare\.com/);
    const off = await call("/");
    assert.doesNotMatch(await off.text(), /turnstile\/v0\/api\.js|id="(?:reg|contact|login)-turnstile"/, "no widget while it is off");
    assert.doesNotMatch(off.headers.get("Content-Security-Policy") || "", /https:\/\/challenges\.cloudflare\.com/);
  });

  test("TOTP codes match RFC 6238 and secrets survive base32", async () => {
    const rfcSecret = new TextEncoder().encode("12345678901234567890");
    assert.equal(await totpCode(rfcSecret, Math.floor(59 / 30)), "287082");
    assert.equal(await totpCode(rfcSecret, Math.floor(1111111109 / 30)), "081804");
    assert.equal(await totpCode(rfcSecret, Math.floor(2000000000 / 30)), "279037");
    assert.equal(base32Encode(rfcSecret), "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
    assert.deepEqual(base32Decode("gezd gnbv-gy3tqojqgezdgnbvgy3tqojq"), rfcSecret);
    assert.throws(() => base32Decode("not base32!"));
  });

  test("Two-factor sign-in: set up with an app, then a code, an emailed code or a recovery code", async () => {
    const owner = await registerApprovedOrganization({
      name: "Hillside Library",
      contactName: "Hana Hill",
      email: "operator@hillside.example",
      password: "HillsidePass789!",
      subdomain: "hillside"
    });
    // A staff member who does not administer the organization chooses their own second factor.
    const email = "desk@hillside.example";
    const password = "HillsideDesk789!";
    const { cookie } = await addStaffMember(owner, "hillside", { name: "Dev Desk", email, password });
    const login = (device?: string) => call("/api/auth/login", { ...json({ email, password }), cookie: device });
    const cookiesOf = (res: Response) => res.headers.getSetCookie().map((c) => c.split(";")[0]);
    const session = (res: Response) => sessionOf(res);
    const device = (res: Response) => cookiesOf(res).find((c) => c.startsWith("labkiosk_device="))!;
    const mailTo = () => localOutbox().filter((m) => m.to === email);

    // Off by default; only the signed-in account sees or changes its own.
    assert.equal((await call("/api/auth/two-factor")).status, 401);
    assert.equal((await call("/api/auth/two-factor/setup", json({ password }))).status, 401);
    const { data: off } = await callJson("/api/auth/two-factor", { cookie });
    assert.equal(off.enabled, false);
    assert.equal(off.emailCodes, false, "an organization account chooses the emailed code");
    assert.equal(off.required, false);
    const { data: ownerState } = await callJson("/api/auth/two-factor", { cookie: owner });
    assert.equal(ownerState.emailCodes, true, "the organization's owner is always emailed a code");
    assert.equal(ownerState.required, true);
    const { data: superState } = await callJson("/api/auth/two-factor", { cookie: await superCookie() });
    assert.equal(superState.enabled, false, "super admins have it too");
    assert.equal(superState.emailCodes, true, "a super admin is always emailed a code");
    assert.equal(superState.required, true);

    const otherBrowser = (await session(await login()));
    assert.equal((await call("/api/auth/two-factor/setup", { ...json({ password: "wrong" }), cookie })).status, 400, "setup needs the password");
    const { res: setupRes, data: setup } = await callJson("/api/auth/two-factor/setup", { ...json({ password }), cookie });
    assert.equal(setupRes.status, 200);
    assert.match(setup.otpauthUri, /^otpauth:\/\/totp\/Lab%20Kiosk%3Adesk%40hillside\.example\?secret=[A-Z2-7]{32}&issuer=Lab%20Kiosk/);
    const secret = base32Decode(setup.secret);
    assert.equal(((await (await login()).json()) as { status: string }).status, "ok", "not on until a code proves the app");

    assert.equal((await call("/api/auth/two-factor/enable", { ...json({ code: "000000" }), cookie })).status, 400);
    const firstStep = currentTotpStep();
    const { res: enableRes, data: enabled } = await callJson("/api/auth/two-factor/enable", {
      ...json({ code: await totpCode(secret, firstStep) }),
      cookie
    });
    assert.equal(enableRes.status, 200);
    assert.equal(enabled.recoveryCodes.length, 10);
    assert.ok(enabled.recoveryCodes.every((c: string) => /^[a-z2-9]{5}-[a-z2-9]{5}$/.test(c)));
    assert.equal((await callJson("/api/auth/me", { cookie: otherBrowser })).data.user, null, "browsers signed in with the password alone are signed out");
    assert.ok((await callJson("/api/auth/me", { cookie })).data.user, "this browser stays signed in");

    // The password alone now gives a challenge, not a session.
    const step1 = await login();
    const { status, challenge } = (await step1.json()) as any;
    assert.equal(status, "two_factor");
    assert.equal(step1.headers.get("Set-Cookie"), null, "no session before the second factor");
    const verify = (body: Record<string, unknown>, deviceCookie?: string) =>
      call("/api/auth/login/verify", { ...json(body), cookie: deviceCookie });
    assert.equal((await verify({ challenge, code: "123456" })).status, 400);
    assert.equal((await verify({ challenge, code: await totpCode(secret, firstStep) })).status, 400, "a code works once");
    assert.equal((await verify({ challenge: "f".repeat(64), code: await totpCode(secret, firstStep + 1) })).status, 401);
    const alertsBefore = mailTo().filter((m) => m.subject === "New sign-in to your Lab Kiosk account").length;
    const signedIn = await verify({ challenge, code: await totpCode(secret, firstStep + 1) });
    assert.equal(signedIn.status, 200);
    assert.ok(await session(signedIn), "the right code signs in");
    assert.match(signedIn.headers.getSetCookie().find((c) => c.startsWith("labkiosk_device="))!, /Path=\/api\/auth; .*HttpOnly; SameSite=Strict/);
    assert.equal((await verify({ challenge, code: "654321" })).status, 401, "a challenge signs in once");
    const browser = device(signedIn);
    assert.equal(
      mailTo().filter((m) => m.subject === "New sign-in to your Lab Kiosk account").length,
      alertsBefore + 1,
      "a browser the account has not used before is reported by email"
    );

    // A code by email, and "trust this browser".
    const step2 = (await (await login(browser)).json()) as any;
    assert.equal(step2.status, "two_factor", "a known browser is not a trusted one");
    const sent = await callJson("/api/auth/login/email-code", json({ challenge: step2.challenge }));
    assert.equal(sent.res.status, 200);
    assert.equal(sent.data.sentTo, "d•••@hillside.example");
    assert.equal((await call("/api/auth/login/email-code", json({ challenge: step2.challenge }))).status, 429, "one code a minute");
    const emailed = mailTo().at(-1)!;
    const emailedCode = /is your Lab Kiosk sign-in code/.test(emailed.subject) ? emailed.subject.slice(0, 6) : "";
    assert.match(emailedCode, /^\d{6}$/);
    const trusted = await verify({ challenge: step2.challenge, code: emailedCode, trustBrowser: true }, browser);
    assert.equal(trusted.status, 200);
    assert.equal(
      mailTo().filter((m) => m.subject === "New sign-in to your Lab Kiosk account").length,
      alertsBefore + 1,
      "a browser it has used before is not reported"
    );
    const direct = await login(browser);
    assert.ok(await session(direct));
    assert.equal(((await direct.json()) as any).status, "ok", "a trusted browser skips the code for 30 days");

    // A recovery code works once.
    const recovery = enabled.recoveryCodes[0].toUpperCase();
    const step3 = (await (await login()).json()) as any;
    assert.equal((await verify({ challenge: step3.challenge, code: recovery })).status, 200);
    const step4 = (await (await login()).json()) as any;
    assert.equal((await verify({ challenge: step4.challenge, code: recovery })).status, 400, "a recovery code is used up");
    assert.equal((await callJson("/api/auth/two-factor", { cookie })).data.recoveryCodesLeft, 9);

    // Turning it off needs the password and a code.
    assert.equal((await call("/api/auth/two-factor/disable", { ...json({ password, code: "000000" }), cookie })).status, 400);
    assert.equal((await call("/api/auth/two-factor/disable", { ...json({ password: "wrong", code: enabled.recoveryCodes[1] }), cookie })).status, 400);
    assert.equal((await call("/api/auth/two-factor/disable", { ...json({ password, code: enabled.recoveryCodes[1] }), cookie })).status, 200);
    assert.equal(((await (await login()).json()) as any).status, "ok", "the password alone signs in again");
    assert.equal((await call("/api/auth/two-factor/enable", { ...json({ code: "123456" }), cookie })).status, 409, "a new setup starts over");
  });

  test("Two-factor sign-in: an emailed code needs no setup, and administrators cannot turn it off", async () => {
    const owner = await registerApprovedOrganization({
      name: "Lakeside Library",
      contactName: "Lena Lake",
      email: "operator@lakeside.example",
      password: "LakesidePass789!",
      subdomain: "lakeside"
    });
    const email = "desk@lakeside.example";
    const password = "LakesideDesk789!";
    const { cookie } = await addStaffMember(owner, "lakeside", { name: "Dee Desk", email, password });
    const set = (body: unknown, as?: string) => call("/api/auth/two-factor/email", { ...json(body), cookie: as });

    // Only the signed-in account, with its password, and only a clear on or off.
    assert.equal((await set({ password, enabled: true })).status, 401);
    assert.equal((await call("/api/auth/two-factor/email", { cookie })).status, 405);
    assert.equal((await set({ password: "wrong", enabled: true }, cookie)).status, 400);
    assert.equal((await set({ password, enabled: "yes" }, cookie)).status, 400);
    assert.equal(((await (await call("/api/auth/login", json({ email, password }))).json()) as any).status, "ok", "off: the password is enough");

    const otherBrowser = await sessionOf(await call("/api/auth/login", json({ email, password })));
    assert.equal((await set({ password, enabled: true }, cookie)).status, 200);
    assert.equal((await callJson("/api/auth/two-factor", { cookie })).data.emailCodes, true);
    assert.equal((await callJson("/api/auth/me", { cookie: otherBrowser })).data.user, null, "browsers signed in with the password alone are signed out");

    // The password now gives a challenge and an emailed code, with no app anywhere.
    const { res: step, data: challenge } = await callJson("/api/auth/login", json({ email, password }));
    assert.equal(challenge.status, "two_factor");
    assert.equal(challenge.method, "email");
    assert.equal(challenge.sentTo, "d•••@lakeside.example");
    assert.equal(step.headers.get("Set-Cookie"), null, "no session before the code");
    const code = lastMailTo(email).subject.match(/^(\d{6}) is your Lab Kiosk sign-in code$/)![1];
    const wrong = code === "000000" ? "111111" : "000000";
    assert.equal((await call("/api/auth/login/verify", json({ challenge: challenge.challenge, code: wrong }))).status, 400);
    assert.equal((await call("/api/auth/login/verify", json({ challenge: challenge.challenge, code: "abcde-fghjk" }))).status, 400, "no recovery codes without an app");
    const signedIn = await call("/api/auth/login/verify", json({ challenge: challenge.challenge, code }));
    assert.equal(signedIn.status, 200);
    assert.equal((await call("/api/auth/login/verify", json({ challenge: challenge.challenge, code }))).status, 401, "a code signs in once");

    // Off again: the password is enough.
    assert.equal((await set({ password, enabled: false }, cookie)).status, 200);
    assert.equal(((await (await call("/api/auth/login", json({ email, password }))).json()) as any).status, "ok");

    // A super admin, an organization's owner and a staff member with the org_admin role cannot turn it off.
    const admin = await superCookie();
    assert.equal((await set({ password: mockEnv.SUPER_ADMIN_PASSWORD, enabled: false }, admin)).status, 409);
    assert.equal((await set({ password: "LakesidePass789!", enabled: false }, owner)).status, 409);
    const deputy = await addStaffMember(owner, "lakeside", { name: "Dana Deputy", email: "deputy@lakeside.example", password: "LakesideDeputy789!", role: "org_admin", permissions: [] });
    const { data: deputyState } = await callJson("/api/auth/two-factor", { cookie: deputy.cookie });
    assert.equal(deputyState.required, true, "staff with the org_admin role administer the organization too");
    assert.equal((await set({ password: "LakesideDeputy789!", enabled: false }, deputy.cookie)).status, 409);

    // Where email is not configured a code cannot be sent: the password alone signs in, and the choice is refused.
    const noMail = { ...mockEnv, EMAIL: {}, MAIL_FROM: "Lab Kiosk <support@email.labkiosk.org>" } as unknown as Env;
    const direct = await worker.fetch(
      request("/api/auth/login", json({ email: mockEnv.SUPER_ADMIN_EMAIL, password: mockEnv.SUPER_ADMIN_PASSWORD })),
      noMail
    );
    assert.equal(((await direct.json()) as any).status, "ok");
    const refused = await worker.fetch(request("/api/auth/two-factor/email", { ...json({ password, enabled: true }), cookie }), noMail);
    assert.equal(refused.status, 503);
  });

  test("Two-factor sign-in: a challenge takes five wrong codes, then the password is needed again", async () => {
    const email = "desk@hillside.example";
    const password = "HillsideDesk789!";
    const cookie = await sessionOf(await call("/api/auth/login", json({ email, password })));
    const { data: setup } = await callJson("/api/auth/two-factor/setup", { ...json({ password }), cookie });
    const step = currentTotpStep();
    await call("/api/auth/two-factor/enable", { ...json({ code: await totpCode(base32Decode(setup.secret), step) }), cookie });
    const { challenge } = (await (await call("/api/auth/login", json({ email, password }))).json()) as any;
    for (let i = 0; i < 4; i++) {
      assert.equal((await call("/api/auth/login/verify", json({ challenge, code: "000000" }))).status, 400);
    }
    assert.equal((await call("/api/auth/login/verify", json({ challenge, code: "000000" }))).status, 401);
    const late = await call("/api/auth/login/verify", json({ challenge, code: await totpCode(base32Decode(setup.secret), step + 1) }));
    assert.equal(late.status, 401, "the challenge is gone, even for the right code");
  });

  test("Passkeys: registered with the password, then a sign-in's second step, once per challenge", async () => {
    const email = "keys@greenwood.example";
    const password = "GreenwoodKeys789!";
    const { cookie } = await addStaffMember(orgSessionCookie, "greenwood", { name: "Kit Keys", email, password });
    const options = (body: unknown, as = cookie) => callJson("/api/auth/two-factor/passkey-options", { ...json(body), cookie: as });
    const register = (body: unknown, as = cookie) => callJson("/api/auth/two-factor/passkey-register", { ...json(body), cookie: as });
    const key = await TestPasskey.create();

    // Only the signed-in account, and only with its password.
    assert.equal((await call("/api/auth/two-factor/passkey-options", json({ password }))).status, 401);
    assert.equal((await options({ password: "wrong" })).res.status, 400);
    assert.deepEqual((await callJson("/api/auth/two-factor", { cookie })).data.passkeys, []);

    // A credential made for another site, or answering another challenge, is refused, and the setup is spent.
    const first = (await options({ password })).data;
    assert.equal(first.rp.id, "labkiosk.org", "one passkey for the apex and every organization subdomain");
    assert.equal(first.attestation, "none");
    assert.deepEqual(first.pubKeyCredParams.map((p: any) => p.alg), [-7, -257]);
    const phished = await register({ name: "Laptop", credential: await key.attestation(first, "https://labkiosk-login.example") });
    assert.equal(phished.res.status, 400);
    assert.match(phished.data.error, /different site/);
    assert.equal((await register({ name: "Laptop", credential: await key.attestation(first) })).res.status, 409, "a setup is used once");
    const second = (await options({ password })).data;
    const wrongRp = await register({ name: "Laptop", credential: await key.attestation({ ...second, rp: { id: "evil.example" } }) });
    assert.equal(wrongRp.res.status, 400);

    // Registered: listed, and other browsers signed in without it are signed out.
    const otherBrowser = await sessionOf(await signIn({ email, password }));
    const third = (await options({ password })).data;
    const added = await register({ name: "  Laptop\u0007  ", credential: await key.attestation(third) });
    assert.equal(added.res.status, 200, JSON.stringify(added.data));
    assert.equal(added.data.name, "Laptop");
    assert.equal((await callJson("/api/auth/me", { cookie: otherBrowser })).data.user, null);
    const listed = (await callJson("/api/auth/two-factor", { cookie })).data.passkeys;
    assert.deepEqual(listed.map((p: any) => [p.id, p.name, p.site, p.here]), [[key.credentialId, "Laptop", "labkiosk.org", true]]);
    assert.deepEqual((await options({ password })).data.excludeCredentials, [{ type: "public-key", id: key.credentialId }]);

    // The password now leads to the passkey; nothing is emailed until asked for.
    const mailsBefore = localOutbox().filter((m) => m.to === email).length;
    const login = async () => (await callJson("/api/auth/login", json({ email, password }))).data;
    const step = await login();
    assert.equal(step.status, "two_factor");
    assert.equal(step.method, "passkey");
    assert.equal(step.passkey, true);
    assert.equal(step.sentTo, null);
    assert.equal(localOutbox().filter((m) => m.to === email).length, mailsBefore, "no code is emailed while a passkey is offered");
    const ask = (challenge: string) => callJson("/api/auth/login/passkey", json({ challenge }));
    const verify = (challenge: string, passkey: unknown) => call("/api/auth/login/verify", json({ challenge, passkey }));
    assert.equal((await ask("f".repeat(64))).res.status, 401);
    const request1 = (await ask(step.challenge)).data;
    assert.equal(request1.rpId, "labkiosk.org");
    assert.deepEqual(request1.allowCredentials, [{ type: "public-key", id: key.credentialId }]);

    // Signed for another site, unsigned by the person, or stale: refused, and each answer spends the request.
    assert.equal((await verify(step.challenge, await key.assertion(request1, { origin: "https://labkiosk-login.example" }))).status, 400);
    const stale = await verify(step.challenge, await key.assertion(request1));
    assert.equal(stale.status, 400, "the request was spent by the refused answer");
    const request2 = (await ask(step.challenge)).data;
    assert.equal((await verify(step.challenge, await key.assertion(request2, { flags: 0x00 }))).status, 400, "no user presence");
    const request3 = (await ask(step.challenge)).data;
    const forged = await key.assertion(request3);
    forged.signature = (await (await TestPasskey.create()).assertion(request3)).signature;
    assert.equal((await verify(step.challenge, forged)).status, 400, "another key's signature");

    // The right answer signs in once.
    const request4 = (await ask(step.challenge)).data;
    const answer = await key.assertion(request4);
    const signedIn = await verify(step.challenge, answer);
    assert.equal(signedIn.status, 200);
    assert.ok(await sessionOf(signedIn));
    assert.equal((await verify(step.challenge, answer)).status, 401, "a challenge signs in once");
    assert.ok((await callJson("/api/auth/two-factor", { cookie })).data.passkeys[0].lastUsedAt);

    // A counter that does not move forward means a copied authenticator.
    const again = await login();
    const request5 = (await ask(again.challenge)).data;
    const cloned = await verify(again.challenge, await key.assertion(request5, { counter: key.counter }));
    assert.equal(cloned.status, 400);
    assert.match(((await cloned.json()) as any).error, /counter went backwards/);
    // An emailed code is still there when the passkey is not.
    assert.equal((await call("/api/auth/login/email-code", json({ challenge: again.challenge }))).status, 200);

    // On an organization's own domain it is not offered: that is another site.
    const custom = new Request("https://kiosk.customer.example/");
    assert.deepEqual(passkeyRelyingParty(mockEnv, custom), { rpId: "kiosk.customer.example", origin: "https://kiosk.customer.example" });
    assert.deepEqual(passkeyRelyingParty(mockEnv, new Request("https://greenwood.labkiosk.org/")), { rpId: "labkiosk.org", origin: "https://greenwood.labkiosk.org" });

    // Removing it needs the password, and only the owner can.
    const remove = (body: unknown, as = cookie) => call("/api/auth/two-factor/passkey-delete", { ...json(body), cookie: as });
    assert.equal((await remove({ password, id: key.credentialId }, rivalSessionCookie)).status, 404, "another account cannot remove it");
    assert.equal((await remove({ password: "wrong", id: key.credentialId })).status, 400);
    assert.equal((await remove({ password, id: key.credentialId })).status, 200);
    assert.equal((await login()).status, "ok", "with no second factor left, the password is enough for this account");
  });

  test("Passkey data is read strictly", async () => {
    assert.deepEqual(decodeCbor(Uint8Array.from([0xa2, 0x01, 0x02, 0x20, 0x43, 1, 2, 3])).value, new Map<any, any>([[1, 2], [-1, Uint8Array.from([1, 2, 3])]]));
    assert.throws(() => decodeCbor(Uint8Array.from([0x9f, 0x01, 0xff])), PasskeyError, "indefinite lengths are refused");
    assert.throws(() => decodeCbor(Uint8Array.from([0x5a, 0xff, 0xff, 0xff, 0xff])), PasskeyError, "a length past the end is refused");
    assert.throws(() => decodeCbor(Uint8Array.from([0xa2, 0x01, 0x01, 0x01, 0x02])), PasskeyError, "a repeated key is refused");
    assert.throws(() => decodeCbor(Uint8Array.from([0xfb, 0, 0, 0, 0, 0, 0, 0, 0])), PasskeyError, "floats are refused");
    const raw = crypto.getRandomValues(new Uint8Array(64));
    raw[0] = 0;
    raw[32] = 0x80;
    assert.deepEqual(derToRawEcdsa(rawToDer(raw)), raw);
    assert.throws(() => derToRawEcdsa(Uint8Array.from([0x30, 0x02, 0x02, 0x00])), PasskeyError);
    assert.throws(() => coseToJwk(new Map<any, any>([[1, 1], [3, -8]])), /ES256 or RS256/);
    assert.throws(() => coseToJwk(new Map<any, any>([[1, 2], [3, -7], [-1, 2], [-2, new Uint8Array(32)], [-3, new Uint8Array(32)]])), /P-256/);
  });

  test("Remote Control is off until the plan has seats, then the organization turns it on itself", async () => {
    const db = getDatabase(mockEnv);
    await db.prepare("UPDATE tenants SET remote_seats_paid = 0, remote_control_status = 'none' WHERE subdomain = 'greenwood'").run();
    const before = await callJson("/api/clients/remote-session?tenant=greenwood", { ...json({ clientId: "PC-01" }), cookie: orgSessionCookie });
    assert.equal(before.res.status, 403);
    assert.match(before.data.error, /not on for this organization/);
    assert.equal((await call("/console/remote?tenant=greenwood&clientId=PC-01", { cookie: orgSessionCookie })).status, 403);
    const settings = await (await call("/admin/settings?tenant=greenwood", { cookie: orgSessionCookie })).text();
    assert.match(settings, /Buy seats on Plan &amp; billing/);
    assert.doesNotMatch(settings, /id="btn-remote-control-enable"/);
    assert.doesNotMatch(settings, /Ask for Remote Control/, "nothing is asked of Lab Kiosk");
    assert.equal((await call("/api/tenant/remote-control/request?tenant=greenwood", { ...json({}), cookie: orgSessionCookie })).status, 404, "the request to the platform is gone");

    // Only this organization's own staff can turn it on.
    const enable = (init: RequestInit & { cookie?: string } = {}) => callJson("/api/tenant/remote-control/enable?tenant=greenwood", { ...json({}), ...init });
    const anonymous = (await enable()).res.status;
    assert.ok(anonymous === 401 || anonymous === 403, "an anonymous caller is refused");
    assert.equal((await enable({ cookie: rivalSessionCookie })).res.status, 403);
    assert.equal((await enable({ cookie: orgSessionCookie, headers: { Origin: "https://evil.example" } })).res.status, 403);
    const noSeats = await enable({ cookie: orgSessionCookie });
    assert.equal(noSeats.res.status, 409, "seats are bought first");
    assert.match(noSeats.data.error, /Buy Remote Control seats/);

    // With a seat on the plan, it is the organization's own switch.
    await db.prepare("UPDATE tenants SET remote_seats_paid = 1 WHERE subdomain = 'greenwood'").run();
    const off = await (await call("/admin/settings?tenant=greenwood", { cookie: orgSessionCookie })).text();
    assert.match(off, /id="btn-remote-control-enable"/);
    const on = await enable({ cookie: orgSessionCookie });
    assert.equal(on.res.status, 200, JSON.stringify(on.data));
    assert.equal((await findTenantBySubdomain(db, "greenwood"))!.remote_control_status, "approved");
    assert.equal((await enable({ cookie: orgSessionCookie })).res.status, 409, "already on");
    const after = await (await call("/admin/settings?tenant=greenwood", { cookie: orgSessionCookie })).text();
    assert.match(after, /badge-green">Enabled/);
    assert.match(after, /Your plan has 1 Remote Control seat\./);

    // Turned off by Lab Kiosk, it stays off until Lab Kiosk turns it on again.
    await db.prepare("UPDATE tenants SET remote_control_status = 'rejected', remote_control_revoked_at = 1 WHERE subdomain = 'greenwood'").run();
    const revoked = await enable({ cookie: orgSessionCookie });
    assert.equal(revoked.res.status, 409);
    assert.match(revoked.data.error, /Write to support/);
    // The rest of the suite opens Remote Control on several workstations.
    await db.prepare("UPDATE tenants SET remote_seats_paid = 10, remote_control_status = 'approved', remote_control_revoked_at = NULL WHERE subdomain = 'greenwood'").run();
  });

  test("A registration rejected before approvals ended cannot sign in", async () => {
    await submitSignup({ name: "Declined Org", email: "declined@example.org", subdomain: "declined-org" });
    await getDatabase(mockEnv).prepare("UPDATE tenants SET status = 'rejected' WHERE subdomain = 'declined-org'").run();
    const login = await callJson("/api/auth/login", json({ email: "declined@example.org", password: "OrganizationPassword123!" }));
    assert.equal(login.res.status, 403);
    assert.match(login.data.error, /not approved/);
  });

  test("A super admin can remove a rejected registration, and only a rejected one", async () => {
    await legacyRegistration({ name: "Removed Org", email: "removed@example.org", subdomain: "removed-org" });
    const admin = await superCookie();
    const db = getDatabase(mockEnv);
    const tenant = await db.prepare("SELECT id FROM tenants WHERE subdomain = 'removed-org'").first<{ id: string }>();
    assert.ok(tenant);
    const remove = (cookie?: string, tenantId: unknown = tenant!.id) =>
      call("/api/super/tenants/remove-rejected", { ...json({ tenantId }), ...(cookie ? { cookie } : {}) });

    assert.equal((await remove()).status, 401, "anonymous");
    assert.equal((await remove(orgSessionCookie)).status, 403, "an organization admin");
    assert.equal((await remove(admin, "nope")).status, 404);
    assert.equal((await remove(admin)).status, 409, "an active organization is not removed");
    const greenwood = await db.prepare("SELECT id FROM tenants WHERE subdomain = 'greenwood'").first<{ id: string }>();
    assert.equal((await remove(admin, greenwood!.id)).status, 409);

    // Rejected when registrations were still approved.
    await db.prepare("UPDATE tenants SET status = 'rejected' WHERE id = ?").bind(tenant!.id).run();
    const removed = await remove(admin);
    assert.equal(removed.status, 200);
    assert.equal(await db.prepare("SELECT id FROM tenants WHERE id = ?").bind(tenant!.id).first(), null);
    assert.equal(await db.prepare("SELECT id FROM users WHERE email = 'removed@example.org'").first(), null);
    assert.equal(await db.prepare("SELECT id FROM conversations WHERE tenant_id = ?").bind(tenant!.id).first(), null, "its registration task goes too");
    const audit = await db.prepare("SELECT tenant_id, details FROM audit_logs WHERE action = 'tenant.remove_rejected'").first<any>();
    assert.equal(audit.tenant_id, null);
    assert.match(audit.details, /removed-org/);

    // The email address and the console address can be registered again.
    const again = await submitSignup({ name: "Removed Org", email: "removed@example.org", subdomain: "removed-org" });
    assert.equal(again.res.status, 200);
  });

  // ------------------------------------------------------------ support inbox

  test("The contact form files a message only for an address proved with an emailed code", async () => {
    const from = { "CF-Connecting-IP": "203.0.113.70" };
    const message = { name: "Sam Lee", organization: "City Library", email: "Sam@Example.net", reason: "sales", message: "How much for 60 computers?" };
    const post = (body: unknown) => callJson("/api/contact", { ...json(body), headers: from });
    assert.equal((await post({ name: "Sam", email: "sam@example.net", reason: "sales", emailCode: "123456" })).res.status, 400, "a message is required");
    assert.equal((await post({ ...message, reason: "gossip", emailCode: "123456" })).res.status, 400, "the reason is one of the list");
    const noCode = await post(message);
    assert.equal(noCode.res.status, 400);
    assert.match(noCode.data.error, /code/);
    assert.equal((await post({ ...message, emailCode: "123456" })).res.status, 400, "a code nobody was sent is refused");
    assert.equal((await call("/api/contact/email-code", { ...json({ email: "not an address" }), headers: from })).status, 400);

    const sent = await submitContact(message, "203.0.113.70");
    assert.equal(sent.res.status, 200);
    assert.match(sent.data.reference, /^SAL-[0-9A-Z]{6}$/, "the reason decides the type the message is filed under");
    const codeMail = [...localOutbox()].reverse().find((m) => m.to === "sam@example.net" && /verification code$/.test(m.subject))!;
    assert.ok(codeMail.html.includes("contact form") && codeMail.html.includes(sent.code), "the code email says what it is for");
    // The code worked once.
    assert.equal((await post({ ...message, emailCode: sent.code })).res.status, 400);
    // The sender, whose address is now proved, gets a receipt with the reference.
    const receipt = lastMailTo("sam@example.net");
    assert.ok(receipt.subject.includes(sent.data.reference) && /We received your message/.test(receipt.subject));
    // A second code is not sent straight after the first.
    assert.equal((await call("/api/contact/email-code", { ...json({ email: "second@example.net" }), headers: from })).status, 200);
    assert.equal((await call("/api/contact/email-code", { ...json({ email: "second@example.net" }), headers: from })).status, 429);

    const admin = await superCookie();
    const item = await taskByReference(admin, sent.data.reference, "support");
    assert.equal(item.kind, "support");
    assert.equal(item.category, "sales");
    assert.equal(item.contact_email, "sam@example.net");
    const { data: tasks } = await callJson("/api/super/inbox?box=tasks&filter=all", { cookie: admin });
    assert.ok(!(tasks.items as any[]).some((i) => i.reference === sent.data.reference), "support stays out of Tasks");

    // An organization's own admin cannot read or answer the platform's inbox.
    assert.equal((await call(`/api/super/inbox/${item.id}`, { cookie: orgSessionCookie })).status, 403);
    assert.equal((await call(`/api/super/inbox/${item.id}/reply`, { ...json({ message: "x" }), cookie: orgSessionCookie })).status, 403);
    assert.equal((await call("/api/super/inbox?box=support", { cookie: orgSessionCookie })).status, 403);

    assert.equal((await call(`/api/super/inbox/${item.id}/reply`, { ...json({ message: "" }), cookie: admin })).status, 400);
    assert.equal((await call(`/api/super/inbox/${item.id}/approve`, { ...json({}), cookie: admin })).status, 404, "nothing in the inbox is approved");
    const replied = await call(`/api/super/inbox/${item.id}/reply`, {
      ...json({ message: "60 computers need a subscriber license; details attached.", close: true }),
      cookie: admin
    });
    assert.equal(replied.status, 200);
    const mail = lastMailTo("sam@example.net");
    assert.ok(mail.subject.includes(sent.data.reference), "the reply carries the reference");
    assert.match(mail.text, /subscriber license/);

    const { data: detail } = await callJson(`/api/super/inbox/${item.id}`, { cookie: admin });
    assert.equal(detail.conversation.status, "closed");
    assert.deepEqual(
      detail.messages.map((m: any) => m.direction),
      ["inbound", "outbound", "outbound"],
      "the message, its receipt, the reply"
    );
  });

  /** A message as Email Routing hands it to the Worker. */
  function inboundMessage(raw: string, envelopeFrom: string, to = "support@labkiosk.org") {
    const bytes = new TextEncoder().encode(raw.replace(/\n/g, "\r\n"));
    const forwarded: string[] = [];
    const message: InboundMessage = {
      from: envelopeFrom,
      to,
      raw: new ReadableStream({
        start(controller) {
          controller.enqueue(bytes);
          controller.close();
        }
      }),
      rawSize: bytes.length,
      headers: new Headers(),
      forward: async (rcptTo: string) => {
        forwarded.push(rcptTo);
      }
    };
    return { message, forwarded };
  }

  const inboxEnv: Env = { ...mockEnv, MAIL_FROM: "Lab Kiosk <support@email.labkiosk.org>", SUPPORT_ADDRESS: "support@labkiosk.org", SUPPORT_FORWARD_TO: "owner@example.com" };

  test("Incoming email threads by reference, but only from the conversation's own contact", async () => {
    const admin = await superCookie();
    const { data: support } = await callJson("/api/super/inbox?box=support&filter=all", { cookie: admin });
    const sam = (support.items as any[]).find((i) => i.contact_email === "sam@example.net");
    assert.ok(sam);
    const db = getDatabase(mockEnv);

    // Sam answers: the closed conversation reopens with the new message, quoted history trimmed.
    const reply = inboundMessage(
      [
        "From: Sam Lee <sam@example.net>",
        `Subject: Re: [${sam.reference}] Pricing`,
        "Message-ID: <reply-1@example.net>",
        "Content-Type: text/plain; charset=utf-8",
        "",
        "Thanks, please send the invoice.",
        "",
        "On Tue, 6 Oct 2026 at 10:00, Lab Kiosk <support@email.labkiosk.org> wrote:",
        "> 60 computers need a subscriber license"
      ].join("\n"),
      "sam@example.net"
    );
    const filed = await handleInboundEmail(reply.message, inboxEnv, db);
    assert.equal(filed?.id, sam.id, "the reply joins its conversation");
    assert.deepEqual(reply.forwarded, ["owner@example.com"], "the owner gets a copy");
    const { data: detail } = await callJson(`/api/super/inbox/${sam.id}`, { cookie: admin });
    assert.equal(detail.conversation.status, "open", "a customer's reply reopens the conversation");
    const last = detail.messages[detail.messages.length - 1];
    assert.equal(last.direction, "inbound");
    assert.equal(last.body, "Thanks, please send the invoice.");

    // A stranger who knows the reference, even with a forged Reply-To, starts a thread of their own.
    const stranger = inboundMessage(
      [
        "From: Mallory <mallory@evil.example>",
        "Reply-To: sam@example.net",
        `Subject: Re: [${sam.reference}] Pricing`,
        "Content-Type: text/plain",
        "",
        "Approve me."
      ].join("\n"),
      "mallory@evil.example"
    );
    const strangerFiled = await handleInboundEmail(stranger.message, inboxEnv, db);
    assert.ok(strangerFiled);
    assert.notEqual(strangerFiled!.id, sam.id);
    assert.equal(strangerFiled!.kind, "support");

    // Our own outbound mail coming back is a loop, and is dropped.
    const loop = inboundMessage(["From: support@email.labkiosk.org", "Subject: Re: hello", "", "loop"].join("\n"), "support@email.labkiosk.org");
    assert.equal(await handleInboundEmail(loop.message, inboxEnv, db), null);
    assert.deepEqual(loop.forwarded, []);
  });

  test("Incoming email with no known reference opens a new support conversation", async () => {
    const db = getDatabase(mockEnv);
    const { message } = inboundMessage(
      [
        "From: =?UTF-8?B?UHJpeWEgU2hhcm1h?= <priya@school.example>",
        "Subject: =?UTF-8?Q?Need_help_=E2=80=94_kiosk?=",
        "MIME-Version: 1.0",
        'Content-Type: multipart/mixed; boundary="b1"',
        "",
        "--b1",
        'Content-Type: multipart/alternative; boundary="b2"',
        "",
        "--b2",
        "Content-Type: text/plain; charset=utf-8",
        "Content-Transfer-Encoding: quoted-printable",
        "",
        "The screen stays bl=",
        "ack =E2=80=94 help?",
        "--b2",
        "Content-Type: text/html",
        "",
        "<p>ignored</p>",
        "--b2--",
        "--b1",
        'Content-Type: image/png; name="screen.png"',
        "Content-Disposition: attachment; filename=\"screen.png\"",
        "Content-Transfer-Encoding: base64",
        "",
        "iVBORw0KGgo=",
        "--b1--"
      ].join("\n"),
      "priya@school.example"
    );
    const filed = await handleInboundEmail(message, inboxEnv, db);
    assert.ok(filed);
    assert.equal(filed!.subject, "Need help — kiosk");
    assert.equal(filed!.contact_email, "priya@school.example");
    assert.equal(filed!.contact_name, "Priya Sharma");
    const admin = await superCookie();
    const { data: detail } = await callJson(`/api/super/inbox/${filed!.id}`, { cookie: admin });
    assert.match(detail.messages[0].body, /^The screen stays black — help\?/);
    assert.equal(detail.conversation.mailbox, "support@labkiosk.org", "filed under the address it was sent to");
    const received = detail.messages[0];
    assert.deepEqual(JSON.parse(received.attachments), [{ index: 0, filename: "screen.png", contentType: "image/png", size: 8 }]);
    assert.ok(received.raw_key, "the original is kept");

    // The attachment comes back byte for byte, as a download that never renders.
    const base = `/api/super/inbox/${filed!.id}/attachment/${received.id}/`;
    const file = await call(base + "0", { cookie: admin });
    assert.equal(file.status, 200);
    assert.equal(file.headers.get("content-type"), "application/octet-stream");
    assert.match(file.headers.get("content-disposition") || "", /^attachment; filename="screen\.png"/);
    assert.equal(file.headers.get("x-content-type-options"), "nosniff");
    assert.match(file.headers.get("content-security-policy") || "", /sandbox/);
    assert.deepEqual(Buffer.from(await file.arrayBuffer()), Buffer.from("iVBORw0KGgo=", "base64"));
    const original = await call(base + "original", { cookie: admin });
    assert.equal(original.status, 200);
    assert.match(original.headers.get("content-disposition") || "", /\.eml"/);
    assert.match(await original.text(), /filename="screen\.png"/);
    assert.equal((await call(base + "1", { cookie: admin })).status, 404, "no second attachment");
    assert.equal((await call(`/api/super/inbox/${filed!.id}/attachment/${crypto.randomUUID()}/0`, { cookie: admin })).status, 404);
    assert.equal((await call(base + "0")).status, 401, "anonymous callers get nothing");
    assert.equal((await call(base + "0", { cookie: orgSessionCookie })).status, 403, "organization staff get nothing");
  });

  test("Mail is kept per address, can be written, answered as that address, and deleted", async () => {
    const db = getDatabase(mockEnv);
    const admin = await superCookie();
    const { message } = inboundMessage(
      ["From: Buyer <buyer@company.example>", "Subject: Quote for 120 seats", "", "Please send a quote."].join("\n"),
      "buyer@company.example",
      "Sales@LabKiosk.org"
    );
    const filed = await handleInboundEmail(message, inboxEnv, db);
    assert.equal(filed!.mailbox, "sales@labkiosk.org", "a new address becomes a mailbox on first mail");

    const { data: sales } = await callJson("/api/super/inbox?box=support&filter=all&mailbox=sales%40labkiosk.org", { cookie: admin });
    assert.deepEqual((sales.items as any[]).map((i) => i.id), [filed!.id], "only that mailbox's mail");
    assert.equal(sales.mailDomain, "labkiosk.org");
    const box = (sales.mailboxes as any[]).find((m) => m.mailbox === "sales@labkiosk.org");
    assert.deepEqual(box, { mailbox: "sales@labkiosk.org", open: 1, unread: 1, total: 1 });

    // A reply goes out as the mailbox: its name on the sending domain, answers to the mailbox.
    assert.deepEqual(envelopeFor(inboxEnv, "sales@labkiosk.org"), {
      from: { email: "sales@email.labkiosk.org", name: "Lab Kiosk" },
      replyTo: "sales@labkiosk.org"
    });
    assert.deepEqual(envelopeFor(inboxEnv, null).replyTo, "support@labkiosk.org");
    const replied = await callJson(`/api/super/inbox/${filed!.id}/reply`, { ...json({ message: "Here is the quote." }), cookie: admin });
    assert.equal(replied.res.status, 200);
    const reply = [...localOutbox()].reverse().find((m) => m.to === "buyer@company.example")!;
    assert.equal(reply.replyTo, "sales@labkiosk.org");
    assert.equal(reply.mailbox, "sales@labkiosk.org");

    // A new message, written as any name on the mail domain.
    const composed = await callJson("/api/super/inbox/compose", {
      ...json({ from: "partners", to: "Ana <ana@reseller.example>", subject: "Reseller terms", message: "Attached are our terms." }),
      cookie: admin
    });
    assert.equal(composed.res.status, 200, JSON.stringify(composed.data));
    const sent = [...localOutbox()].reverse().find((m) => m.to === "ana@reseller.example")!;
    assert.equal(sent.replyTo, "partners@labkiosk.org");
    assert.match(sent.subject, /Reseller terms/);
    const { data: thread } = await callJson(`/api/super/inbox/${composed.data.id}`, { cookie: admin });
    assert.equal(thread.conversation.mailbox, "partners@labkiosk.org");
    assert.equal(thread.conversation.contact_name, "Ana");
    assert.deepEqual(thread.messages.map((m: any) => [m.direction, m.from_address]), [["outbound", "partners@labkiosk.org"]]);
    const { data: all } = await callJson("/api/super/inbox?box=support&filter=all", { cookie: admin });
    assert.equal((all.mailboxes as any[]).find((m) => m.mailbox === "partners@labkiosk.org")?.unread, 0, "what we wrote is not unread");

    // What compose refuses.
    const refused = async (body: unknown) => (await call("/api/super/inbox/compose", { ...json(body), cookie: admin })).status;
    const good = { from: "sales", to: "a@b.example", subject: "s", message: "m" };
    assert.equal(await refused({ ...good, from: "sales@elsewhere.example" }), 400, "only the platform's own domain");
    assert.equal(await refused({ ...good, from: "-bad" }), 400);
    assert.equal(await refused({ ...good, to: "someone@labkiosk.org" }), 400, "not to its own mailboxes");
    assert.equal(await refused({ ...good, to: "not an address" }), 400);
    assert.equal(await refused({ ...good, subject: " " }), 400);
    assert.equal(await refused({ ...good, message: "" }), 400);
    assert.equal((await call("/api/super/inbox/compose", { cookie: admin })).status, 405);
    assert.equal((await call("/api/super/inbox/compose", json(good))).status, 401);
    assert.equal((await call("/api/super/inbox/compose", { ...json(good), cookie: orgSessionCookie })).status, 403);

    const { data: detail } = await callJson(`/api/super/inbox/${filed!.id}`, { cookie: admin });
    const rawKey = (detail.messages as any[]).find((m) => m.direction === "inbound").raw_key;
    assert.ok(await loadRawMail(inboxEnv, rawKey));
    const { data: tasks } = await callJson("/api/super/inbox?box=tasks&filter=all", { cookie: admin });
    const task = (tasks.items as any[])[0];
    const idsIn = async (filter: string) =>
      ((await callJson(`/api/super/inbox?box=support&filter=${filter}`, { cookie: admin })).data.items as any[]).map((i) => i.id);
    const base = `/api/super/inbox/${filed!.id}`;

    // Read and unread: opening it above marked it read; it can be put back.
    for (const action of ["unread", "trash", "restore", "delete"]) {
      assert.equal((await call(`${base}/${action}`, json({}))).status, 401, `${action} needs a session`);
      assert.equal((await call(`${base}/${action}`, { ...json({}), cookie: orgSessionCookie })).status, 403, `${action} is the platform's`);
      assert.equal((await call(`${base}/${action}`, { cookie: admin })).status, 405, `${action} is a POST`);
    }
    assert.ok((await idsIn("read")).includes(filed!.id));
    assert.ok(!(await idsIn("unread")).includes(filed!.id));
    assert.equal((await call(`${base}/unread`, { ...json({}), cookie: admin })).status, 200);
    assert.ok((await idsIn("unread")).includes(filed!.id));
    assert.ok(!(await idsIn("read")).includes(filed!.id));

    // Deleting moves it to Deleted: out of every other view and count, nothing removed.
    assert.equal((await call(`/api/super/inbox/${task.id}/trash`, { ...json({}), cookie: admin })).status, 400, "tasks stay on record");
    assert.equal((await call(`/api/super/inbox/${task.id}/delete`, { ...json({}), cookie: admin })).status, 400, "tasks stay on record");
    assert.equal((await call(`${base}/delete`, { ...json({}), cookie: admin })).status, 409, "only from Deleted");
    const before = (await callJson("/api/super/inbox?box=support", { cookie: admin })).data.counts;
    assert.equal((await call(`${base}/trash`, { ...json({}), cookie: admin })).status, 200);
    const { data: trashed } = await callJson("/api/super/inbox?box=support&filter=deleted", { cookie: admin });
    assert.deepEqual((trashed.items as any[]).map((i) => i.id), [filed!.id]);
    assert.equal(trashed.counts.deletedSupport, 1);
    assert.equal(trashed.counts.unreadSupport, before.unreadSupport - 1, "deleted mail is not counted as unread");
    assert.equal(trashed.counts.openSupport, before.openSupport - 1);
    for (const filter of ["open", "all", "unread", "read", "closed"]) {
      assert.ok(!(await idsIn(filter)).includes(filed!.id), `not in ${filter}`);
    }
    assert.ok(!(trashed.mailboxes as any[]).some((m) => m.mailbox === "sales@labkiosk.org" && m.total > 1));
    assert.ok(await loadRawMail(inboxEnv, rawKey), "the stored original is kept");

    // Restore brings it back, and so does an answer from its contact.
    assert.equal((await call(`${base}/restore`, { ...json({}), cookie: admin })).status, 200);
    assert.ok((await idsIn("open")).includes(filed!.id));
    assert.equal((await call(`${base}/trash`, { ...json({}), cookie: admin })).status, 200);
    const answer = inboundMessage(
      ["From: Buyer <buyer@company.example>", `Subject: Re: [${filed!.reference}] Quote for 120 seats`, "", "Any news?"].join("\n"),
      "buyer@company.example",
      "sales@labkiosk.org"
    );
    assert.equal((await handleInboundEmail(answer.message, inboxEnv, db))!.id, filed!.id);
    assert.deepEqual(await idsIn("deleted"), []);
    assert.ok((await idsIn("unread")).includes(filed!.id));

    // Delete permanently removes the conversation, its messages and the stored original.
    assert.equal((await call(`${base}/trash`, { ...json({}), cookie: admin })).status, 200);
    assert.equal((await call(`/api/super/inbox/${filed!.id}/delete`, { ...json({}), cookie: admin })).status, 200);
    assert.equal((await call(`/api/super/inbox/${filed!.id}`, { cookie: admin })).status, 404);
    assert.equal(await loadRawMail(inboxEnv, rawKey), null, "the stored original is gone too");
  });

  test("Mail is filed by what it is about, and a new sender gets a receipt with the tracking ID", async () => {
    const db = getDatabase(mockEnv);
    const admin = await superCookie();
    const from = "ines@customer.example";
    const mail = (subject: string, to: string, extra: string[] = []) =>
      inboundMessage([`From: Ines Ortiz <${from}>`, `Subject: ${subject}`, "Message-ID: <first@customer.example>", ...extra, "", "Hello."].join("\n"), from, to).message;
    const receipts = () => localOutbox().filter((m) => m.to === from && /We received your message/.test(m.subject));

    // The address it was sent to names the type and the prefix of the tracking ID.
    const billing = (await handleInboundEmail(mail("Invoice 2231 <b>", "billing@labkiosk.org"), inboxEnv, db))!;
    assert.match(billing.reference, /^BIL-[A-Z0-9]{6}$/);
    assert.equal(billing.category, "billing");

    // The sender is told it arrived: the tracking ID, in the shared layout, marked as an automatic reply.
    assert.equal(receipts().length, 1);
    const receipt = receipts()[0];
    assert.equal(receipt.subject, `[${billing.reference}] We received your message`);
    assert.equal(receipt.from, "Lab Kiosk <billing@email.labkiosk.org>");
    assert.equal(receipt.replyTo, "billing@labkiosk.org");
    assert.equal(receipt.headers["Auto-Submitted"], "auto-replied");
    assert.equal(receipt.headers["In-Reply-To"], "<first@customer.example>");
    assert.ok(receipt.text.includes(billing.reference));
    assert.ok(receipt.html.includes("Tracking ID") && receipt.html.includes(billing.reference) && receipt.html.includes("lk-card"));
    assert.ok(receipt.html.includes("Invoice 2231 &lt;b&gt;") && !receipt.html.includes("Invoice 2231 <b>"), "what the sender typed is escaped");
    const { data: thread } = await callJson(`/api/super/inbox/${billing.id}`, { cookie: admin });
    assert.deepEqual((thread.messages as any[]).map((m) => m.direction), ["inbound", "outbound"], "the receipt is on record");

    // One receipt a day per sender, and none for an automatic message or a no-reply address.
    const second = (await handleInboundEmail(mail("Another question", "hello@labkiosk.org"), inboxEnv, db))!;
    assert.match(second.reference, /^GEN-/, "an address that names nothing is general");
    assert.equal(receipts().length, 1);
    const robot = "robot@machine.example";
    await handleInboundEmail(
      inboundMessage([`From: ${robot}`, "Subject: Out of office", "Auto-Submitted: auto-replied", "", "Away."].join("\n"), robot, "support@labkiosk.org").message,
      inboxEnv,
      db
    );
    const noreply = "no-reply@shop.example";
    const fromNoReply = (await handleInboundEmail(
      inboundMessage([`From: ${noreply}`, "Subject: Your order", "", "Thanks."].join("\n"), noreply, "support@labkiosk.org").message,
      inboxEnv,
      db
    ))!;
    assert.match(fromNoReply.reference, /^SUP-/);
    assert.ok(!localOutbox().some((m) => m.to === robot || m.to === noreply), "programs are not answered");

    // The Type filter, and the counts it shows.
    const list = async (query: string) => (await callJson(`/api/super/inbox?box=support&filter=all${query}`, { cookie: admin })).data;
    const onlyBilling = await list("&category=billing");
    assert.ok((onlyBilling.items as any[]).length > 0 && (onlyBilling.items as any[]).every((i) => i.category === "billing"));
    assert.ok((onlyBilling.items as any[]).some((i) => i.id === billing.id));
    assert.deepEqual(
      (onlyBilling.categories as any[]).map((c) => `${c.id}:${c.prefix}`),
      ["support:SUP", "sales:SAL", "billing:BIL", "legal:LGL", "general:GEN", "letter:LTR"]
    );
    assert.ok((onlyBilling.categories as any[]).find((c) => c.id === "billing").open >= 1);
    assert.equal(((await list("&category=nonsense")).items as any[]).length, ((await list("")).items as any[]).length, "an unknown type filters nothing");
    const tasks = (await callJson("/api/super/inbox?box=tasks&filter=all&category=registration", { cookie: admin })).data;
    assert.deepEqual((tasks.categories as any[]).map((c) => c.id), ["registration", "remote_control"]);
    assert.ok((tasks.items as any[]).every((i) => i.kind === "signup" && /^(REG|LK)-/.test(i.reference)));

    // A conversation from before the prefixes keeps its LK- reference, and a reply still finds it.
    await db.prepare("UPDATE conversations SET reference = 'LK-ABC234' WHERE id = ?").bind(billing.id).run();
    assert.equal(referenceInSubject("Re: [lk-abc234] Invoice"), "LK-ABC234");
    assert.equal(subjectWithReference("SUP-7Q2M9X", "Re: [LK-ABC234] [BIL-222222] Invoice"), "[SUP-7Q2M9X] Re: Invoice");
    const reply = (await handleInboundEmail(mail("Re: [LK-ABC234] Invoice 2231", "billing@labkiosk.org"), inboxEnv, db))!;
    assert.equal(reply.id, billing.id);

    // A formal letter written in the console: its own type, prefix and template.
    const composed = await callJson("/api/super/inbox/compose", {
      ...json({
        from: "accounts",
        to: "Ngozi Okafor <ngozi@northfield.example>",
        subject: "Renewal of your license",
        message: "Dear Ms Okafor,\n\nYour license ends soon.\n\nYours sincerely,",
        format: "letter",
        organization: "Northfield <script>alert(1)</script> Trust",
        signatory: "Asha  Verma",
        signatoryTitle: "Customer Accounts"
      }),
      cookie: admin
    });
    assert.equal(composed.res.status, 200);
    const letter = lastMailTo("ngozi@northfield.example");
    assert.match(letter.subject, /^\[LTR-[A-Z0-9]{6}\] Renewal of your license$/);
    assert.match(letter.html, /Ref\. LTR-[A-Z0-9]{6}/);
    assert.match(letter.html, /\d{1,2} [A-Z][a-z]+ \d{4}/, "a letter is dated");
    assert.ok(letter.html.includes("Ngozi Okafor") && letter.html.includes("Customer Accounts"));
    assert.ok(letter.html.includes("Asha Verma"), "a letter is signed with the name its writer gave");
    assert.ok(letter.html.includes("&lt;script&gt;") && !letter.html.includes("<script>"), "the organization is escaped");
    const { data: letterThread } = await callJson(`/api/super/inbox/${composed.data.id}`, { cookie: admin });
    assert.equal(letterThread.conversation.category, "letter");
  });

  test("Every email goes out in the shared layout, through the email Worker when it is bound", async () => {
    // Codes and notices each use their own template.
    const code = [...localOutbox()].reverse().find((m) => /sign-in code$/.test(m.subject))!;
    assert.ok(code.html.includes("Your sign-in code") && code.html.includes(code.subject.slice(0, 6)));
    const welcome = [...localOutbox()].reverse().find((m) => m.subject === "Your Lab Kiosk account is ready")!;
    assert.ok(welcome, "a new organization is welcomed");
    assert.ok(welcome.html.includes("Your account is ready"));
    for (const mail of localOutbox()) {
      assert.ok(mail.html.startsWith("<!DOCTYPE html>") && mail.html.includes("lk-card"), `${mail.subject} is in the layout`);
      assert.ok(!/<script/i.test(mail.html), `${mail.subject} carries no script`);
    }

    // With the Service Binding, the controller hands the message over and sends nothing itself.
    const handed: any[] = [];
    const direct: any[] = [];
    const mailer = (status: number, body: unknown) =>
      ({
        fetch: async (url: string, init: RequestInit) => {
          handed.push({ url, body: JSON.parse(String(init.body)) });
          return new Response(JSON.stringify(body), { status });
        }
      }) as unknown as Fetcher;
    const email = { send: async (message: unknown) => (direct.push(message), { messageId: "<direct@labkiosk.org>" }) } as unknown as SendEmail;
    const outgoing = {
      to: "pat@library.example",
      toName: "Pat Morgan",
      subject: "[SUP-7Q2M9X] Re: Enrolment",
      text: "Hello Pat,\n\nTry the new key.",
      mailbox: "support@labkiosk.org",
      template: { name: "reply" as const, reference: "SUP-7Q2M9X", category: "Support", author: "Asha" }
    };

    const viaWorker = await sendMail({ ...inboxEnv, MAILER: mailer(200, { messageId: "<worker@labkiosk.org>" }), EMAIL: email }, outgoing);
    assert.equal(viaWorker.messageId, "<worker@labkiosk.org>");
    assert.equal(direct.length, 0);
    assert.equal(handed.length, 1);
    assert.match(handed[0].url, /\/send$/);
    assert.deepEqual(handed[0].body.from, { email: "support@email.labkiosk.org", name: "Lab Kiosk" });
    assert.deepEqual(handed[0].body.to, { email: "pat@library.example", name: "Pat Morgan" });
    assert.equal(handed[0].body.replyTo, "support@labkiosk.org");
    assert.deepEqual(handed[0].body.template, outgoing.template);
    assert.deepEqual(handed[0].body.brand, { name: "Lab Kiosk", siteUrl: "https://labkiosk.org", replyAddress: "support@labkiosk.org" });
    assert.equal(handed[0].body.html, undefined, "the email Worker renders");

    // When that Worker does not send, the message goes out directly, rendered with the same template.
    const fallback = await sendMail({ ...inboxEnv, MAILER: mailer(502, { error: "down" }), EMAIL: email }, outgoing);
    assert.equal(fallback.messageId, "<direct@labkiosk.org>");
    assert.equal(direct.length, 1);
    assert.ok(direct[0].html.includes("SUP-7Q2M9X") && direct[0].html.includes("lk-card") && direct[0].text === outgoing.text);

    // With no way left to send, the failure is the caller's to report.
    await assert.rejects(() => sendMail({ ...inboxEnv, MAILER: mailer(502, { error: "down" }) }, outgoing), /down/);
    assert.equal(mailConfigProblem({ ...inboxEnv, MAILER: mailer(200, {}) }), null, "the Service Binding alone is enough to send");
  });

  test("The enrollment key carries a check character the workstation can verify by itself", async () => {
    // The same pairs the agent is held to (ENROLLMENT_KEY_VECTORS in distro-builder/tests/test_client.py).
    const vectors: Array<[string, string]> = [
      ["AAAAAAAAAAAAAAAAAAA", "A"],
      ["ABCDEFGHJKMNPQRSTVW", "H"],
      ["YZ23456789ABCDEFGHJ", "4"],
      ["9999999999999999999", "X"],
      ["2222222222222222222", "P"]
    ];
    const grouped = (chars: string) => [0, 5, 10, 15].map((i) => chars.slice(i, i + 5)).join("-");

    // The wizard's own copy of the algorithm, run as the browser would run it.
    const wizard = fs.readFileSync(
      path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "distro-builder/config/includes.chroot/opt/labkiosk/setup/wizard.html"),
      "utf8"
    );
    const start = wizard.indexOf("function enrollmentKeyCheckCharacter(payload) {");
    const end = wizard.indexOf("\n    }\n", start);
    assert.ok(start > 0 && end > start, "the wizard has its check character function");
    assert.ok(wizard.includes(`const ENROLLMENT_KEY_ALPHABET = '${ENROLLMENT_KEY_ALPHABET}';`));
    const wizardCheck = new Function(
      "ENROLLMENT_KEY_ALPHABET",
      `${wizard.slice(start, end + 7)}; return enrollmentKeyCheckCharacter;`
    )(ENROLLMENT_KEY_ALPHABET) as (payload: string) => string;

    for (const [payload, check] of vectors) {
      assert.equal(enrollmentKeyCheckCharacter(payload), check, payload);
      assert.equal(wizardCheck(payload), check, `the wizard agrees on ${payload}`);
      assert.ok(isEnrollmentKey(grouped(payload + check)));
    }

    // Every key issued passes, and the wizard agrees with each one.
    for (let i = 0; i < 200; i++) {
      const key = generateEnrollmentKey();
      assert.match(key, /^[A-HJKMNP-TV-Z2-9]{5}(-[A-HJKMNP-TV-Z2-9]{5}){3}$/);
      assert.ok(isEnrollmentKey(key), key);
      const flat = key.replace(/-/g, "");
      assert.equal(wizardCheck(flat.slice(0, -1)), flat[19]);
    }

    // One wrong character anywhere is always caught; so is the wrong shape.
    const good = "ABCDEFGHJKMNPQRSTVWH";
    for (let position = 0; position < 20; position++) {
      for (const other of ENROLLMENT_KEY_ALPHABET) {
        if (other === good[position]) continue;
        assert.ok(!isEnrollmentKey(grouped(good.slice(0, position) + other + good.slice(position + 1))));
      }
    }
    for (const bad of ["", good, grouped(good).toLowerCase(), grouped(good) + "-AAAAA", grouped(good).slice(0, -1), grouped(good).slice(0, -1) + "0", `${grouped(good)}\n`]) {
      assert.ok(!isEnrollmentKey(bad), JSON.stringify(bad));
    }

    // Keys from before the check character are replaced: when the organization looks at its key...
    const db = getDatabase(mockEnv);
    const old = "ABCDE-FGHJK-MNPQR-STVWX";
    assert.ok(!isEnrollmentKey(old));
    const tenantId = (await db.prepare("SELECT id FROM tenants WHERE subdomain = 'greenwood'").first<{ id: string }>())!.id;
    await db.prepare("UPDATE tenants SET enrollment_key = ? WHERE id = ?").bind(old, tenantId).run();
    const { data: shown } = await callJson("/api/settings/enrollment-key?tenant=greenwood", { cookie: orgSessionCookie });
    assert.notEqual(shown.enrollmentKey, old);
    assert.ok(isEnrollmentKey(shown.enrollmentKey));
    assert.equal((await callJson("/api/settings/enrollment-key?tenant=greenwood", { cookie: orgSessionCookie })).data.enrollmentKey, shown.enrollmentKey, "a checked key is left alone");

    // ...and for every organization in the hourly run, leaving checked keys as they are.
    await db.prepare("UPDATE tenants SET enrollment_key = ? WHERE id = ?").bind(old, tenantId).run();
    const before = await db.prepare("SELECT id, enrollment_key FROM tenants WHERE id <> ?").bind(tenantId).all<{ id: string; enrollment_key: string }>();
    const rotated = await rotateUncheckedEnrollmentKeys(db);
    assert.ok(rotated.includes(tenantId));
    const after = await db.prepare("SELECT id, enrollment_key FROM tenants").all<{ id: string; enrollment_key: string }>();
    for (const row of after.results) assert.ok(row.enrollment_key === "" || isEnrollmentKey(row.enrollment_key), row.id);
    for (const row of before.results) {
      if (isEnrollmentKey(row.enrollment_key)) assert.equal(after.results.find((r) => r.id === row.id)!.enrollment_key, row.enrollment_key);
    }
    assert.deepEqual(await rotateUncheckedEnrollmentKeys(db), [], "nothing left to rotate");
  });

  test("A release body's download guide is not part of its change list", () => {
    const guide = "## Which file do I need?\n\n- A Raspberry Pi 4: the card image\n\n<!-- labkiosk:changes -->\n\n";
    assert.equal(changeList(`${guide}**Full Changelog**: https://github.com/akbhoi/labkiosk/compare/v5.0.0...v5.0.1`),
      "**Full Changelog**: https://github.com/akbhoi/labkiosk/compare/v5.0.0...v5.0.1", "the marker ends the guide even when GitHub lists no pull request");
    assert.equal(changeList(`${guide}## What's Changed\n* Fix by @a`), "## What's Changed\n* Fix by @a");
    assert.equal(changeList("## Which file\n\n- x\n\n## What's Changed\n* Fix by @a"), "## What's Changed\n* Fix by @a", "a release from before the marker");
    assert.equal(changeList("- Fix the clock"), "- Fix the clock", "a body with neither is kept whole");
  });

  test("The download page shows what GitHub published for each release, summarized for customers", async () => {
    const db = getDatabase(mockEnv);
    const body = [
      "## What's Changed",
      "* feat(ota): signed release downloads with labkiosk-update (phase 2) by @akbhoi in https://github.com/akbhoi/labkiosk/pull/22",
      "* Non-blocking cookie bar for website analytics consent by @akbhoi in https://github.com/akbhoi/labkiosk/pull/25",
      "* Fix v2.7.0 release: patch image CVEs and bump version by @akbhoi in https://github.com/akbhoi/labkiosk/pull/26",
      "",
      "**Full Changelog**: https://github.com/akbhoi/labkiosk/compare/v2.6.0...v2.7.0"
    ].join("\r\n");
    assert.deepEqual(plainHighlights(body), [
      "Signed release downloads with labkiosk-update (phase 2)",
      "Non-blocking cookie bar for website analytics consent",
      "Fix v2.7.0 release: patch image CVEs and bump version"
    ]);

    const release = (tag: string, published: string, extra: Record<string, unknown> = {}) => ({
      tag_name: tag,
      name: `Lab Kiosk ${tag}`,
      html_url: `https://github.com/akbhoi/labkiosk/releases/tag/${tag}`,
      body,
      draft: false,
      prerelease: false,
      published_at: published,
      assets: [
        { name: "labkiosk-debian12-amd64.iso", size: 753926144, digest: `sha256:${"ab".repeat(32)}`, browser_download_url: `https://github.com/akbhoi/labkiosk/releases/download/${tag}/labkiosk-debian12-amd64.iso` },
        { name: "labkiosk-debian12-amd64.iso.sha256", size: 94, browser_download_url: `https://github.com/akbhoi/labkiosk/releases/download/${tag}/labkiosk-debian12-amd64.iso.sha256` }
      ],
      ...extra
    });
    const asked: string[] = [];
    const github = (list: unknown, status = 200) =>
      (async (url: string, init: RequestInit) => {
        asked.push(`${url} ${(init.headers as Record<string, string>)["User-Agent"]}`);
        return new Response(JSON.stringify(list), { status });
      }) as unknown as typeof fetch;
    const list = [
      release("v2.7.0", "2026-10-07T03:09:04Z"),
      release("v2.6.0", "2026-10-05T03:50:09Z"),
      release("v9.9.9", "2026-10-08T00:00:00Z", { draft: true }),
      release("v8.8.8", "2026-10-08T00:00:00Z", { prerelease: true }),
      release("nightly", "2026-10-08T00:00:00Z"),
      // An address that is not this repository's own release is never stored as a download.
      release("v2.5.1", "2026-10-01T07:28:37Z", { assets: [{ name: "labkiosk-debian12-amd64.iso", size: 1, digest: `sha256:${"cd".repeat(32)}`, browser_download_url: "https://evil.example/labkiosk-debian12-amd64.iso" }] }),
      // A digest that is not a SHA-256 is never shown as one.
      release("v2.4.0", "2026-09-20T07:28:37Z", { body: "", assets: [{ name: "labkiosk-debian12-amd64.iso", size: 1, digest: "sha256:<b>not-a-hash</b>", browser_download_url: "https://github.com/akbhoi/labkiosk/releases/download/v2.4.0/labkiosk-debian12-amd64.iso" }] }),
      release("v2.5.0", "2026-09-26T14:51:11Z", { html_url: "https://evil.example/releases/tag/v2.5.0" })
    ];

    // Without the model, the releases are stored and shown from their own change list.
    const first = await syncReleaseNotes(db, { ...mockEnv, AI: undefined }, github(list));
    assert.deepEqual(first, { stored: 4, summarized: 0 });
    assert.match(asked[0], /^https:\/\/api\.github\.com\/repos\/akbhoi\/labkiosk\/releases\?per_page=\d+ labkiosk-controller$/);
    const stored = await listReleaseNotes(db);
    assert.deepEqual(stored.map((r) => r.tag), ["v2.7.0", "v2.6.0", "v2.5.1", "v2.4.0"]);
    assert.equal(stored[2].iso_url, null);
    assert.equal(stored[2].iso_sha256, null, "no download, no checksum");
    assert.equal(stored[3].iso_sha256, null);
    assert.equal(stored[0].iso_sha256, "ab".repeat(32));
    let page = await (await call("/download")).text();
    assert.ok(page.includes("Latest Release v2.7.0") && page.includes("Download v2.7.0 (.ISO)"));
    assert.ok(page.includes('href="https://github.com/akbhoi/labkiosk/releases/download/v2.7.0/labkiosk-debian12-amd64.iso"'));
    assert.ok(page.includes('href="https://github.com/akbhoi/labkiosk/releases/download/v2.7.0/labkiosk-debian12-amd64.iso.sha256"'));
    // The checksum is on the page as text, not only behind a link to the .sha256 file.
    assert.ok(page.includes(`<code class="checksum-value">${"ab".repeat(32)}</code>`));
    assert.ok(page.includes(`<p class="changelog-checksum">SHA256 <code>${"ab".repeat(32)}</code></p>`));
    assert.ok(!page.includes("not-a-hash"));
    assert.ok(page.includes(">SHA256 file</a>"), "the .sha256 file stays one click away, for sha256sum -c");
    assert.ok(page.includes("7 October 2026") && page.includes("~720 MB"));
    assert.ok(page.includes("<li>Non-blocking cookie bar for website analytics consent</li>"));
    assert.ok(!page.includes("Summary written by AI") && !page.includes("@akbhoi") && !page.includes("evil.example"));

    // With the model: its sentences, escaped, marked as written by AI; what it should not have written is dropped.
    const prompts: any[] = [];
    const ai = (answer: unknown) => ({
      run: async (_model: string, input: any) => {
        prompts.push(input);
        return { output_text: typeof answer === "string" ? answer : JSON.stringify(answer) };
      }
    });
    const good = {
      highlights: [
        "Workstations can now download signed updates.",
        "The website asks before it counts visits <script>alert(1)</script>",
        "See https://evil.example for more",
        "Security fixes for the workstation image & its packages."
      ]
    };
    const second = await syncReleaseNotes(db, { ...mockEnv, AI: ai(good) }, github(list));
    assert.equal(second.summarized, 3);
    assert.ok(JSON.stringify(prompts[0]).includes("signed release downloads") && JSON.stringify(prompts[0]).includes("Never add a feature"));
    page = await (await call("/download")).text();
    assert.ok(page.includes("<li>Workstations can now download signed updates.</li>"));
    assert.ok(page.includes("<li>Security fixes for the workstation image &amp; its packages.</li>"), "the model's words are escaped");
    assert.ok(page.includes("Summary written by AI"));
    assert.ok(!page.includes("<script>alert(1)") && !page.includes("evil.example"), "markup and addresses from the model are dropped");

    // An unchanged change list keeps its summary and is not sent to the model again; an edited one is redone.
    prompts.length = 0;
    assert.equal((await syncReleaseNotes(db, { ...mockEnv, AI: ai(good) }, github(list))).summarized, 0);
    assert.equal(prompts.length, 0);
    const edited = [{ ...list[0], body: `${body}\r\n* Another change by @akbhoi in https://github.com/akbhoi/labkiosk/pull/40` }, ...list.slice(1)];
    assert.equal((await syncReleaseNotes(db, { ...mockEnv, AI: ai({ highlights: ["An edited list is summarized again."] }) }, github(edited))).summarized, 1);

    // An answer that cannot be used is thrown away, and GitHub failing changes nothing.
    await assert.rejects(() => summarizeRelease(ai("I cannot help with that") as any, "v1.0.0", body), /highlights/);
    await assert.rejects(() => summarizeRelease(ai({ highlights: ["<b>bold</b>"] }) as any, "v1.0.0", body), /no usable/);
    await assert.rejects(() => syncReleaseNotes(db, mockEnv, github({ message: "rate limited" }, 403)), /403/);
    assert.equal((await listReleaseNotes(db)).length, 4);

    // The ISO build asks for a release at once (POST /api/release-notes/sync), with the shared token only.
    const token = "f".repeat(64);
    const syncCall = (env: Env, auth?: string) =>
      worker.fetch(new Request("https://labkiosk.org/api/release-notes/sync", { method: "POST", headers: auth ? { Authorization: auth } : {} }), env);
    assert.equal((await syncCall(mockEnv, `Bearer ${token}`)).status, 503, "not configured: refused");
    assert.equal((await syncCall({ ...mockEnv, RELEASE_NOTES_TOKEN: "short" }, "Bearer short")).status, 503, "a short token is no token");
    const configured = { ...mockEnv, RELEASE_NOTES_TOKEN: token } as Env;
    const realFetch = globalThis.fetch;
    const githubCalls: string[] = [];
    let githubAnswer: Response | null = null;
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      githubCalls.push(String(input));
      return githubAnswer || new Response(JSON.stringify([release("v2.9.0", "2026-10-10T10:18:00Z"), ...list]), { status: 200 });
    }) as typeof fetch;
    try {
      for (const auth of [undefined, `Bearer ${"e".repeat(64)}`, token, `Basic ${token}`, `Bearer ${token}x`]) {
        assert.equal((await syncCall(configured, auth)).status, 401, String(auth));
      }
      assert.equal(githubCalls.length, 0, "a refused call never reaches GitHub");
      const synced = await syncCall(configured, `Bearer ${token}`);
      assert.equal(synced.status, 200);
      assert.deepEqual(await synced.json(), { stored: 5, latest: "v2.9.0" });
      page = await (await call("/download")).text();
      assert.ok(page.includes("Latest Release v2.9.0") && page.includes("releases/download/v2.9.0/labkiosk-debian12-amd64.iso"));
      // A security rebuild of an older line, published later, does not displace the newest release.
      githubAnswer = new Response(JSON.stringify([release("v2.7.1", "2026-10-11T06:00:00Z"), release("v2.9.0", "2026-10-10T10:18:00Z"), ...list]), { status: 200 });
      assert.deepEqual(await (await syncCall(configured, `Bearer ${token}`)).json(), { stored: 6, latest: "v2.9.0" });
      assert.deepEqual((await listReleaseNotes(db)).map((r) => r.tag).slice(0, 3), ["v2.9.0", "v2.7.1", "v2.7.0"]);
      page = await (await call("/download")).text();
      assert.ok(page.includes("Latest Release v2.9.0"));
      // A security release has no ISO: it is named in its major's card, and the download stays the newest release that has one.
      const security = release("v2.9.1", "2026-10-12T06:00:00Z", {
        name: "Lab Kiosk v2.9.1 (security)",
        body: "## Security rebuild of v2.9.0",
        assets: [{ name: "dpkg-status", size: 1024, browser_download_url: "https://github.com/akbhoi/labkiosk/releases/download/v2.9.1/dpkg-status" }]
      });
      githubAnswer = new Response(JSON.stringify([security, release("v2.9.0", "2026-10-10T10:18:00Z"), ...list]), { status: 200 });
      assert.deepEqual(await (await syncCall(configured, `Bearer ${token}`)).json(), { stored: 6, latest: "v2.9.1" });
      assert.equal((await listReleaseNotes(db))[0].tag, "v2.9.1");
      page = await (await call("/download")).text();
      assert.ok(page.includes("Latest Release v2.9.0") && page.includes("Download v2.9.0 (.ISO)"));
      assert.ok(page.includes('href="https://github.com/akbhoi/labkiosk/releases/download/v2.9.0/labkiosk-debian12-amd64.iso"'));
      assert.ok(!page.includes("Download v2.9.1") && !page.includes("releases/download/v2.9.1/labkiosk"), "no ISO is offered for it");
      const card = page.slice(page.indexOf('<span class="changelog-version">v2.9.0</span>'));
      assert.ok(card.includes(">Latest<") && card.includes('Security update <a href="https://github.com/akbhoi/labkiosk/releases/tag/v2.9.1"'), card);
      // Each major is listed by its newest release only: 2.9.1, 2.7.1, 2.7.0 and older stand behind 2.9.0.
      for (const tag of ["v2.9.1", "v2.7.1", "v2.7.0", "v2.6.0"]) {
        assert.ok(!page.includes(`<span class="changelog-version">${tag}</span>`), `${tag} is not listed`);
      }
      // A new major is listed above it; a major at end of life is named instead of listed.
      githubAnswer = new Response(JSON.stringify([release("v3.0.0", "2026-10-13T06:00:00Z"), security, release("v2.9.0", "2026-10-10T10:18:00Z"), ...list]), { status: 200 });
      assert.deepEqual(await (await syncCall(configured, `Bearer ${token}`)).json(), { stored: 7, latest: "v3.0.0" });
      page = await (await call("/download")).text();
      assert.ok(page.includes("Latest Release v3.0.0") && page.includes('<span class="changelog-version">v2.9.0</span>'));
      assert.ok(!page.includes("End of life:</strong>"), "nothing is at end of life yet");
      const endOfLifeAt = Date.parse("2027-03-31T00:00:00Z") / 1000;
      await setMajorSupport(db, 2, "security_only", endOfLifeAt, null, "test");
      page = await (await call("/download")).text();
      const twoCard = page.slice(page.indexOf('<span class="changelog-version">v2.9.0</span>'));
      assert.ok(twoCard.includes("Security fixes only") && twoCard.includes("Lab Kiosk 2.x reaches end of life on 31 March 2027"), twoCard);
      await setMajorSupport(db, 2, "end_of_life", endOfLifeAt, null, "test");
      page = await (await call("/download")).text();
      assert.ok(!page.includes('<span class="changelog-version">v2.9.0</span>') && !page.includes("Download v2.9.0"), "an ended major is not offered");
      assert.match(page, /End of life:<\/strong> Lab Kiosk 2\.x \(since 31 March 2027\)\. It receives no further updates/);
      assert.ok(page.includes("Latest Release v3.0.0"));
      await db.prepare("DELETE FROM release_support WHERE major = 2").run();
      // A release built for both architectures, on Debian 13: each ISO is stored and offered, under its own name.
      const download = (tag: string, name: string) => `https://github.com/akbhoi/labkiosk/releases/download/${tag}/${name}`;
      const both = release("v3.1.0", "2026-10-14T06:00:00Z", {
        body: `## Which file do I need?\n\n- Intel or AMD PC: the amd64 ISO\n\n<!-- labkiosk:changes -->\n\n${body}`,
        assets: (["amd64", "arm64"] as const).flatMap((arch) => [
          { name: `labkiosk-debian13-${arch}.iso`, size: arch === "amd64" ? 801112064 : 790626304, digest: `sha256:${(arch === "amd64" ? "34" : "12").repeat(32)}`, browser_download_url: download("v3.1.0", `labkiosk-debian13-${arch}.iso`) },
          { name: `labkiosk-debian13-${arch}.iso.sha256`, size: 94, browser_download_url: download("v3.1.0", `labkiosk-debian13-${arch}.iso.sha256`) }
        ])
      });
      githubAnswer = new Response(JSON.stringify([both, release("v3.0.0", "2026-10-13T06:00:00Z"), security, release("v2.9.0", "2026-10-10T10:18:00Z"), ...list]), { status: 200 });
      assert.deepEqual(await (await syncCall(configured, `Bearer ${token}`)).json(), { stored: 8, latest: "v3.1.0" });
      const newest = (await listReleaseNotes(db))[0];
      // The download guide above GitHub's change list is not a change.
      assert.ok(!newest.source_body.includes("Which file do I need") && newest.source_body.startsWith("## What's Changed"), newest.source_body);
      assert.equal(newest.iso_url, download("v3.1.0", "labkiosk-debian13-amd64.iso"));
      assert.equal(newest.iso_sha256, "34".repeat(32));
      assert.equal(newest.arm64_iso_url, download("v3.1.0", "labkiosk-debian13-arm64.iso"));
      assert.equal(newest.arm64_checksum_url, download("v3.1.0", "labkiosk-debian13-arm64.iso.sha256"));
      assert.equal(newest.arm64_iso_sha256, "12".repeat(32));
      assert.equal((await listReleaseNotes(db)).find((r) => r.tag === "v3.0.0")?.arm64_iso_url, null, "a release before arm64 has none");
      page = await (await call("/download")).text();
      assert.ok(page.includes("Lab Kiosk OS v3.1.0 for Intel and AMD (x86-64)") && page.includes("Lab Kiosk OS v3.1.0 for ARM64"));
      assert.ok(page.includes(`href="${download("v3.1.0", "labkiosk-debian13-arm64.iso")}"`));
      assert.ok(page.includes(`<code class="checksum-value">${"12".repeat(32)}</code>`));
      assert.ok(page.includes("sha256sum labkiosk-debian13-amd64.iso") && page.includes("sha256sum labkiosk-debian13-arm64.iso"));
      assert.ok(page.includes('<span class="download-meta-val">Debian 13</span>'), "the base is the release's own");
      assert.ok(page.includes("Download v3.1.0 ISO for x86-64") && page.includes("Download v3.1.0 ISO for ARM64"));
      assert.ok(page.includes("labkiosk-debian13-raspi-arm64.img.xz</code>, published with <a href=\"https://github.com/akbhoi/labkiosk/releases/tag/v3.1.0\""), "a Pi owner is pointed at the card image");
      githubAnswer = new Response(JSON.stringify({ message: "rate limited" }), { status: 403 });
      assert.equal((await syncCall(configured, `Bearer ${token}`)).status, 502);
      assert.ok((await listReleaseNotes(db)).some((r) => r.tag === "v2.9.0"), "a failed read keeps what is stored");
    } finally {
      globalThis.fetch = realFetch;
    }

    // Nothing is known yet: the page links GitHub's "latest" address and says nothing of an operator's settings.
    await db.prepare("DELETE FROM release_notes").run();
    page = await (await call("/download")).text();
    assert.ok(page.includes('href="https://github.com/akbhoi/labkiosk/releases/latest/download/labkiosk-debian13-amd64.iso"'));
    assert.ok(!page.includes("for ARM64</h2>"), "no arm64 build is offered before one is known");
    // The home page sends a visitor to /download, which offers each architecture's ISO.
    const home = await (await call("/")).text();
    assert.ok(home.includes('href="/download" class="btn btn-primary btn-block"'));
    for (const html of [page, home]) assert.ok(!/ISO_DOWNLOAD_URL|worker secret|No pre-built release ISO/.test(html));
  });

  test("Public pages have one address each, on the platform's host", async () => {
    const at = (url: string, headers: Record<string, string> = {}) => worker.fetch(new Request(url, { headers, redirect: "manual" }), mockEnv);

    // A trailing slash is the same page.
    for (const path of ["/features", "/pricing", "/download", "/docs", "/privacy", "/terms"]) {
      const res = await at(`https://labkiosk.org${path}/?x=1`);
      assert.equal(res.status, 301, path);
      assert.equal(res.headers.get("Location"), `https://labkiosk.org${path}?x=1`);
    }
    assert.equal((await at("https://labkiosk.org/api/status/")).status, 404, "an API path is not rewritten");

    // An organization's host does not serve the platform's pages under its own name.
    for (const host of ["greenwood.labkiosk.org", "web-demo.labkiosk.org"]) {
      for (const path of ["/features", "/specs", "/hardware", "/pricing", "/download", "/docs"]) {
        const res = await at(`https://${host}${path}`);
        assert.equal(res.status, 301, `${host}${path}`);
        assert.equal(res.headers.get("Location"), `https://labkiosk.org${path}`);
      }
      assert.equal((await at(`https://${host}/wiki`)).headers.get("Location"), "https://labkiosk.org/wiki");
    }
    for (const path of ["/features", "/specs", "/pricing", "/download", "/docs"]) {
      assert.equal((await at(`https://labkiosk.org${path}`)).status, 200);
      const www = await at(`https://www.labkiosk.org${path}?x=1`);
      assert.equal(www.status, 301, "www answers with the one address");
      assert.equal(www.headers.get("Location"), `https://labkiosk.org${path}?x=1`);
      assert.equal((await at(`http://127.0.0.1:8787${path}`)).status, 200, "a development host is the platform");
    }

    // A page that does not exist: a page with a way back for a person, JSON for a program.
    const lost = await at("https://labkiosk.org/no-such-page", { Accept: "text/html,application/xhtml+xml" });
    assert.equal(lost.status, 404);
    assert.match(lost.headers.get("Content-Type") || "", /text\/html/);
    const lostHtml = await lost.text();
    assert.ok(lostHtml.includes("This page does not exist") && lostHtml.includes('href="https://labkiosk.org/"'));
    const lostApi = await at("https://labkiosk.org/api/no-such-route", { Accept: "text/html" });
    assert.equal(lostApi.status, 404);
    assert.match(lostApi.headers.get("Content-Type") || "", /json/);
    assert.match((await at("https://labkiosk.org/no-such-page")).headers.get("Content-Type") || "", /json/);
  });

  test("The public pages describe the product as it is built, and claim nothing that was not measured", async () => {
    const specs = await (await call("/specs")).text();
    const home = await (await call("/")).text();
    const features = await (await call("/features")).text();
    const pricing = await (await call("/pricing")).text();
    // 2 GB runs it; 4 GB is the reference (wiki/Installation-Guide.md).
    assert.ok(specs.includes("2 GB RAM") && home.includes("2 GB RAM"));
    for (const page of [specs, home, features, pricing]) {
      assert.ok(!/LightDM|GNU gettext|Immutable Audit|URLBlocklist: \[/.test(page));
      assert.ok(!/non-profits, and personal non-commercial/.test(page), "the license is quoted as LICENSE grants it");
      // Figures and promises nobody measured or committed to stay off the site.
      for (const claim of [
        /\b10 ms\b/,
        /100\s?ms|100 milliseconds/i,
        /\$\s?\d/,
        /Tested on|Verified Hardware|OptiPlex|ThinkCentre/,
        /\d+\+? years|\d+ to \d+ years|\d+-year-old/,
        /within 24 hours|one working day/i,
        /Production Ready|Edge Active/,
        /end-to-end/i
      ]) {
        assert.ok(!claim.test(outsideScripts(page)), `the public pages do not say ${claim}`);
      }
    }
  });

  test("The public pages share one cached stylesheet and a picture for shared links", async () => {
    const home = await (await call("/")).text();
    assert.ok(home.includes(`<link rel="stylesheet" href="${SITE_STYLESHEET_PATH}">`));
    assert.match(SITE_STYLESHEET_PATH, /^\/assets\/site-[0-9a-f]{8}\.css$/);
    assert.ok(!/<style>[\s\S]{2000,}<\/style>/.test(home), "the stylesheet is not written into the page");
    const css = await call(SITE_STYLESHEET_PATH);
    assert.equal(css.status, 200);
    assert.equal(css.headers.get("Content-Type"), "text/css; charset=utf-8");
    assert.equal(css.headers.get("Cache-Control"), "public, max-age=31536000, immutable");
    assert.ok((await css.text()).includes(".docs-table"));
    // A page from before a deploy still gets styles, and a browser does not keep them.
    const old = await call("/assets/site-00000000.css");
    assert.equal(old.status, 200);
    assert.equal(old.headers.get("Cache-Control"), "no-store");
    // The picture is a real file of the right size for a large card.
    const card = new Uint8Array(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "public", "social-card.png")));
    const cardView = new DataView(card.buffer, card.byteOffset, card.byteLength);
    assert.equal(String.fromCharCode(card[1], card[2], card[3]), "PNG");
    assert.deepEqual([cardView.getUint32(16), cardView.getUint32(20)], [1200, 630]);
    assert.ok(card.length < 300 * 1024);
  });

  test("The User Portal shows a site that carries no category under the default", () => {
    const site = { id: "s1", tenant_id: "t1", title: "Atlas", url: "https://atlas.example/", domain: "atlas.example", order_index: 0, is_active: 1, created_at: 0 };
    const tenant = { id: "t1", name: "Greenwood", subdomain: "greenwood" } as Tenant;
    for (const category of [null, undefined, "", "  "]) {
      const other = { ...site, id: "s2", title: "Ledger", category: "Finance" } as PortalSite;
      const html = renderPortalHtml(tenant, [{ ...site, category } as unknown as PortalSite, other], "nonce", "https://labkiosk.org/contact");
      assert.ok(html.includes('data-category="general"') && html.includes('<span class="card-category">General</span>'));
      assert.ok(html.includes('class="category-pill" data-category="general">General</button>'), "and it can be filtered to");
    }
    const named = renderPortalHtml(tenant, [{ ...site, category: "Maps & Travel" } as PortalSite], "nonce", "https://labkiosk.org/contact");
    assert.ok(named.includes('data-category="maps &amp; travel"') && named.includes("Maps &amp; Travel</span>"));
  });

  test("Every public page leads home, and Contact is a page of its own", async () => {
    for (const page of ["/", "/features", "/specs", "/pricing", "/download", "/docs", "/docs/quickstart", "/about", "/contact"]) {
      const html = await (await call(page)).text();
      assert.ok(html.includes('<a class="brand" href="/" aria-label="Lab Kiosk home">'), `${page}: the name leads home`);
      assert.match(html, /<nav class="nav-links"[^>]*>\s*<a href="\/"[^>]*>Home<\/a>/, `${page}: Home is the first tab`);
      assert.ok(html.includes('<a href="/" data-action="close-drawer">'), `${page}: Home is in the phone menu`);
      assert.match(html, /<a href="\/contact"[^>]*>Contact<\/a>/, `${page}: Contact is a link to its page`);
      assert.match(html, /<nav class="nav-links"[\s\S]*?<a href="\/about"[^>]*>About<\/a>[\s\S]*?<\/nav>/, `${page}: About is in the main navigation`);
      assert.ok(html.includes('<a href="/about" data-action="close-drawer">'), `${page}: About is in the phone menu`);
      assert.ok(html.includes('<li><a href="/about">About Us</a></li>') && html.includes(">Contact Us &rarr;</a>"), `${page}: the footer links About Us and Contact Us`);
      assert.ok(!html.includes('href="/#contact"') && !html.includes("contact-modal"), `${page}: no contact dialog`);
    }
    // Every public page credits the operator with a followed link to its website.
    for (const page of ["/", "/features", "/pricing", "/docs", "/about", "/privacy", "/terms"]) {
      const html = await (await call(page)).text();
      assert.ok(html.includes('Lab Kiosk OS by <a href="https://www.akbhoi.com/">Akbhoi Innovations</a>'), `${page}: the footer links the operator's website`);
    }
    const aboutHtml = await (await call("/about")).text();
    assert.ok(aboutHtml.includes('built and operated by <a href="https://www.akbhoi.com/"><strong>Akbhoi Innovations</strong></a>'), "About names the operator with a link");
    const homeHtml = await (await call("/")).text();
    assert.ok(homeHtml.includes('"parentOrganization":{"@type":"Organization","name":"Akbhoi Innovations","url":"https://www.akbhoi.com/"}'), "the structured data names the operator");
    // Home is the marked tab on the home page only.
    assert.match(await (await call("/")).text(), /<a href="\/" class="active">Home<\/a>/);
    assert.match(await (await call("/pricing")).text(), /<a href="\/">Home<\/a>/);

    const res = await call("/contact");
    assert.equal(res.status, 200);
    const html = await res.text();
    assert.match(html, /<a href="\/contact" class="active">Contact<\/a>/);
    for (const id of ["contact-name", "contact-org", "contact-reason", "contact-email", "contact-send-code", "contact-code", "contact-message", "contact-submit"]) {
      assert.ok(html.includes(`id="${id}"`), `the form has ${id}`);
    }
    for (const reason of ["sales", "support", "billing", "legal", "general"]) assert.ok(html.includes(`<option value="${reason}">`));
    assert.ok(html.includes(`<link rel="canonical" href="https://labkiosk.org/contact">`));
    // The platform's page, at one address.
    const at = (url: string) => worker.fetch(new Request(url, { headers: { Accept: "text/html" }, redirect: "manual" }), mockEnv);
    assert.equal((await at("https://greenwood.labkiosk.org/contact")).headers.get("Location"), "https://labkiosk.org/contact");
    assert.equal((await at("https://labkiosk.org/contact/")).headers.get("Location"), "https://labkiosk.org/contact");
  });

  test("Every button that opens a dialog names a dialog the page has", async () => {
    for (const at of ["/", "/features", "/specs", "/hardware", "/pricing", "/download", "/contact", "/docs"]) {
      const html = await (await call(at)).text();
      const named = new Set([...html.matchAll(/data-modal="([^"]+)"/g)].map((m) => m[1]));
      assert.ok(named.size > 0, at);
      for (const modal of named) assert.ok(html.includes(`id="${modal}-modal"`), `${at} has no ${modal} dialog`);
    }
  });

  test("A request that never finishes starting up does not hold up the next one", async () => {
    // A request's D1 calls stop when its client disconnects. Later requests in that
    // isolate must not wait on what it left unfinished, or they hang with it.
    const real = getDatabase(mockEnv);
    const never = new Promise<never>(() => {});
    const stalledStatement: unknown = new Proxy({}, { get: (_, key) => (key === "bind" ? () => stalledStatement : () => never) });
    let stalled = true;
    const db = new Proxy(real, {
      get(target, key) {
        if (stalled) return key === "prepare" ? () => stalledStatement : () => never;
        const value = Reflect.get(target, key);
        return typeof value === "function" ? value.bind(target) : value;
      }
    });
    const env: Env = { ...mockEnv, DB: db };

    void worker.fetch(request("/api/status"), env);
    await new Promise((resolve) => setTimeout(resolve, 20));
    stalled = false;

    let timer: ReturnType<typeof setTimeout> | undefined;
    const timedOut = new Promise<"hung">((resolve) => { timer = setTimeout(() => resolve("hung"), 10_000); });
    const answer = await Promise.race([worker.fetch(request("/api/status"), env), timedOut]);
    clearTimeout(timer);
    assert.notEqual(answer, "hung", "the second request waited on the first one's startup");
    assert.equal((answer as Response).status, 200);
  });

  test("A burst of requests on a new isolate runs startup once", async () => {
    const real = getDatabase(mockEnv);
    let superAdminLookups = 0;
    const db = new Proxy(real, {
      get(target, key) {
        const value = Reflect.get(target, key);
        if (key !== "prepare") return typeof value === "function" ? value.bind(target) : value;
        return (sql: string) => {
          if (sql.includes("WHERE role = 'super_admin'")) superAdminLookups++;
          return target.prepare(sql);
        };
      }
    });
    const env: Env = { ...mockEnv, DB: db };
    const answers = await Promise.all(Array.from({ length: 10 }, () => worker.fetch(request("/api/status"), env)));
    assert.deepEqual(answers.map((res) => res.status), Array(10).fill(200));
    assert.equal(superAdminLookups, 1, "startup ran once for ten requests");
  });

  test("The documentation is the wiki, rendered page by page", async () => {
    // The generated module is the wiki folder, file for file.
    const wikiDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "wiki");
    const files = fs.readdirSync(wikiDir).filter((name) => name.endsWith(".md") && !name.startsWith("_")).sort();
    assert.deepEqual(DOCS_PAGES.map((page) => page.file).sort(), files, "run `pnpm run docs` after adding or removing a wiki page");
    for (const page of DOCS_PAGES) {
      const source = fs.readFileSync(path.join(wikiDir, page.file), "utf8").replace(/\r\n/g, "\n");
      assert.equal(page.markdown, source, `${page.file} changed: run \`pnpm run docs\` in cloudflare-control`);
    }
    const slugs = new Set(DOCS_PAGES.map((page) => page.slug));
    for (const group of DOCS_NAV) for (const slug of group.pages) assert.ok(slugs.has(slug), `${slug} is a page`);
    assert.ok(DOCS_NAV.length >= 4 && slugs.has("") && slugs.has("quickstart"));

    // Every page is served at its own address, in the shell, with its sidebar; every link inside leads somewhere.
    const hrefs = new Set<string>();
    const htmlAt = new Map<string, string>();
    for (const page of DOCS_PAGES) {
      const at = page.slug ? `/docs/${page.slug}` : "/docs";
      const res = await call(at);
      assert.equal(res.status, 200, at);
      const html = await res.text();
      htmlAt.set(at, html);
      assert.ok(html.includes('class="docs-article docs-page"') && html.includes('aria-current="page"'), at);
      assert.ok(html.includes(`wiki/${page.file}</a> in the repository`), `${at} names its source`);
      assert.ok(html.includes(`<link rel="canonical" href="https://labkiosk.org${at}">`), `${at} is canonical`);
      const article = html.slice(html.indexOf('<article class="docs-article docs-page">'), html.indexOf("</article>"));
      assert.ok(!/<script|<img|<iframe|\son[a-z]+=|href="javascript:/i.test(article), `${at} renders no markup of its own`);
      for (const m of article.matchAll(/href="([^"]+)"/g)) hrefs.add(m[1].replace(/&amp;/g, "&"));
    }
    for (const href of hrefs) {
      if (href.startsWith("#") || href.startsWith("https://") || href.startsWith("http://")) continue;
      assert.ok(href.startsWith("/docs"), `${href} is a documentation address`);
      const [address, fragment] = href.split("#");
      assert.equal((await call(address)).status, 200, `${href} is served`);
      if (fragment) assert.ok(htmlAt.get(address)?.includes(`id="${fragment}"`), `${href} lands on a heading`);
    }
    assert.ok([...hrefs].some((h) => h === "/docs/quickstart") && [...hrefs].some((h) => h.startsWith("https://github.com/akbhoi/labkiosk/blob/main/docs/")));

    // Addresses: the wiki's own names redirect, an unknown page is not found, a slash is dropped.
    const at = (url: string) => worker.fetch(new Request(url, { headers: { Accept: "text/html" }, redirect: "manual" }), mockEnv);
    assert.equal((await at("https://labkiosk.org/wiki/Quickstart")).headers.get("Location"), "https://labkiosk.org/docs/quickstart");
    assert.equal((await at("https://labkiosk.org/wiki")).headers.get("Location"), "https://labkiosk.org/docs");
    assert.equal((await at("https://labkiosk.org/docs/quickstart/")).headers.get("Location"), "https://labkiosk.org/docs/quickstart");
    assert.equal((await at("https://labkiosk.org/docs/no-such-page")).status, 404);
    assert.equal((await at("https://greenwood.labkiosk.org/docs/quickstart")).headers.get("Location"), "https://labkiosk.org/docs/quickstart");
  });

  test("The guides are the guides folder, each with its author, dates and structured data", async () => {
    // The generated module is the guides folder, file for file, and the build check agrees.
    const guidesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "guides");
    const files = fs.readdirSync(guidesDir).filter((name) => name.endsWith(".md") && name !== "README.md").sort();
    assert.deepEqual(GUIDE_PAGES.map((page) => page.file).sort(), files, "run `pnpm run guides` after adding or removing a guide");
    assert.ok(GUIDE_PAGES.length >= 6);
    const check = spawnSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "tools", "build-guides.mjs"), "--check"], { encoding: "utf8" });
    assert.equal(check.status, 0, `src/guides_content.generated.ts matches guides/: ${check.stderr}`);
    for (let i = 1; i < GUIDE_PAGES.length; i++) assert.ok(GUIDE_PAGES[i - 1].published >= GUIDE_PAGES[i].published, "newest first");

    // The index lists every guide, newest first.
    const index = await call("/guides");
    assert.equal(index.status, 200);
    const indexHtml = await index.text();
    assert.ok(indexHtml.includes('<link rel="canonical" href="https://labkiosk.org/guides">'));
    let last = -1;
    for (const page of GUIDE_PAGES) {
      const at = indexHtml.indexOf(`href="/guides/${page.slug}"`);
      assert.ok(at > last, `${page.slug} is listed in order`);
      last = at;
    }

    // Every guide is served with its byline, dates and Article data; every link inside leads somewhere.
    const hrefs = new Set<string>();
    const htmlAt = new Map<string, string>();
    for (const page of GUIDE_PAGES) {
      const at = `/guides/${page.slug}`;
      const res = await call(at);
      assert.equal(res.status, 200, at);
      const html = await res.text();
      htmlAt.set(at, html);
      assert.ok(html.includes(`<link rel="canonical" href="https://labkiosk.org${at}">`), `${at} is canonical`);
      assert.ok(html.includes('By <a href="https://www.akbhoi.com/" rel="author">Ashish Kumar Bhoi</a>'), `${at} names its author`);
      assert.ok(html.includes('href="https://github.com/akbhoi"'), `${at} links the author's GitHub`);
      assert.ok(html.includes(`<time datetime="${page.published}">`), `${at} says when it was published`);
      assert.ok(html.includes(`guides/${page.file}</a> in the repository`), `${at} names its source`);
      const data = html.match(/<script type="application\/ld\+json" nonce="[^"]+">(\{"@context":"https:\/\/schema.org","@type":"Article"[^<]*)<\/script>/);
      assert.ok(data, `${at} carries Article structured data`);
      const article = JSON.parse(data[1]);
      assert.equal(article.headline, page.title);
      assert.equal(article.datePublished, page.published);
      assert.equal(article.author.name, "Ashish Kumar Bhoi");
      assert.deepEqual(article.author.sameAs, ["https://github.com/akbhoi"]);
      assert.equal(article.mainEntityOfPage, `https://labkiosk.org${at}`);
      const body = html.slice(html.indexOf('<article class="docs-article docs-page guide-article">'), html.indexOf("</article>"));
      assert.ok(!/<script|<img|<iframe|\son[a-z]+=|href="javascript:/i.test(body), `${at} renders no markup of its own`);
      // Figures and promises nobody measured stay off the guides, as off every public page.
      for (const claim of [/\$\s?\d/, /\d+\+? years|\d+ to \d+ years|\d+-year-old/, /within 24 hours|one working day/i, /Tested on|Verified Hardware|OptiPlex|ThinkCentre/, /end-to-end/i]) {
        assert.ok(!claim.test(body), `${at} does not say ${claim}`);
      }
      for (const m of body.matchAll(/href="([^"]+)"/g)) hrefs.add(m[1].replace(/&amp;/g, "&"));
    }
    for (const href of hrefs) {
      if (href.startsWith("https://") || href.startsWith("http://")) continue;
      const [address, fragment] = href.split("#");
      const res = await call(address);
      assert.equal(res.status, 200, `${href} is served`);
      if (fragment) assert.ok((htmlAt.get(address) ?? (await res.text())).includes(`id="${fragment}"`), `${href} lands on a heading`);
    }
    assert.ok([...hrefs].some((h) => h.startsWith("/docs/")) && [...hrefs].some((h) => h.startsWith("/guides/")), "guides link the docs and each other");

    // Addresses: an unknown guide is not found, a slash is dropped, an organization's host sends them to the platform.
    const at = (url: string) => worker.fetch(new Request(url, { headers: { Accept: "text/html" }, redirect: "manual" }), mockEnv);
    const first = GUIDE_PAGES[0].slug;
    assert.equal((await at("https://labkiosk.org/guides/no-such-guide")).status, 404);
    assert.equal((await at(`https://labkiosk.org/guides/${first}/`)).headers.get("Location"), `https://labkiosk.org/guides/${first}`);
    assert.equal((await at("https://labkiosk.org/guides/")).headers.get("Location"), "https://labkiosk.org/guides");
    assert.equal((await at(`https://greenwood.labkiosk.org/guides/${first}`)).headers.get("Location"), `https://labkiosk.org/guides/${first}`);
    assert.equal((await at("https://greenwood.labkiosk.org/guides")).headers.get("Location"), "https://labkiosk.org/guides");

    // Every public page leads to them.
    const home = await (await call("/")).text();
    assert.ok(home.includes('<a href="/guides">Guides</a>') && home.includes('<a href="/guides" data-action="close-drawer">'));
  });

  test("Markdown is rendered with every character escaped", () => {
    const link = (target: string) =>
      target.startsWith("https://") ? { href: target, external: true } : target === "Other-Page" ? { href: "/docs/other-page", external: false } : null;
    const { html, headings } = renderMarkdown(
      [
        "# Title & more",
        "",
        "A paragraph with **bold**, *emphasis*, `code <b>` and a [link](Other-Page), an [outside one](https://example.org/a?b=1&c=2)",
        "and a [dead one](javascript:alert(1)) on a second line. <script>alert(1)</script>",
        "",
        "## Steps",
        "",
        "1. First",
        "2. Second",
        "   - nested `x`",
        "",
        "- one",
        "- two",
        "",
        "| Name | What |",
        "| :--- | :--- |",
        "| `a\\|b` | <i>x</i> |",
        "",
        "> A note.",
        "",
        "```html",
        "<script>alert(2)</script>",
        "```",
        "",
        "---",
        "",
        "## Steps"
      ].join("\n"),
      link
    );
    assert.deepEqual(headings.map((h) => `${h.level}:${h.id}`), ["1:title--more", "2:steps", "2:steps-1"]);
    assert.ok(html.includes('<h1 id="title--more">Title &amp; more</h1>'));
    assert.ok(html.includes("<strong>bold</strong>") && html.includes("<em>emphasis</em>") && html.includes("<code>code &lt;b&gt;</code>"));
    assert.ok(html.includes('<a href="/docs/other-page">link</a>'));
    assert.ok(html.includes('<a href="https://example.org/a?b=1&amp;c=2" target="_blank" rel="noopener noreferrer">outside one</a>'));
    assert.ok(html.includes("dead one") && !html.includes("javascript:alert(1)\""), "a link that leads nowhere is text");
    assert.ok(html.includes("<ol><li>First</li><li>Second<ul><li>nested <code>x</code></li></ul></li></ol>"));
    assert.ok(html.includes("<ul><li>one</li><li>two</li></ul>"));
    assert.ok(html.includes("<th>Name</th><th>What</th>") && html.includes("<td><code>a|b</code></td><td>&lt;i&gt;x&lt;/i&gt;</td>"));
    assert.ok(html.includes("<blockquote><p>A note.</p></blockquote>") && html.includes("<hr>"));
    assert.ok(html.includes("<pre><code>&lt;script&gt;alert(2)&lt;/script&gt;</code></pre>"));
    assert.ok(!html.toLowerCase().includes("<script") && !html.toLowerCase().includes("<i>"), "nothing in the source becomes markup");
    assert.equal(headingId("What's new in 2.7.0?"), "whats-new-in-270");
  });

  test("Mail sent from the platform's own sending domain is a loop", async () => {
    const db = getDatabase(mockEnv);
    const { message } = inboundMessage(["From: sales@email.labkiosk.org", "Subject: Re: quote", "", "x"].join("\n"), "bounce@cf.example");
    assert.equal(await handleInboundEmail(message, inboxEnv, db), null);
  });

  /** What the labkiosk-email-routing Worker leaves in R2 before it calls the controller. */
  async function storedByEmailWorker(raw: string, from: string, to = "hello@labkiosk.org", storedAt = Date.now()) {
    const id = crypto.randomUUID();
    await storeRawMail(inboxEnv, rawMailKey(id), new TextEncoder().encode(raw.replace(/\n/g, "\r\n")));
    await markPendingMail(inboxEnv, { id, from, to, storedAt });
    return id;
  }

  async function isPending(id: string) {
    return (await listPendingMail(inboxEnv, 1000)).some((m) => m.id === id);
  }

  test("Files mail the email Worker stored, once, and clears its marker", async () => {
    const db = getDatabase(mockEnv);
    const id = await storedByEmailWorker(
      ["From: Ria <ria@example.org>", "Subject: Pricing", "Message-ID: <ria-1@example.org>", "", "How much for 60 computers?"].join("\n"),
      "ria@example.org"
    );
    assert.ok(await isPending(id));
    const result = await fileStoredInboundMail(inboxEnv, db, id, "ria@example.org", "hello@labkiosk.org");
    assert.equal(result.status, "filed");
    assert.equal(await isPending(id), false, "the marker is cleared");

    const row = await db
      .prepare("SELECT m.body, m.raw_key, c.mailbox, c.reference FROM conversation_messages m JOIN conversations c ON c.id = m.conversation_id WHERE m.id = ?")
      .bind(id)
      .first<any>();
    assert.equal(row.body, "How much for 60 computers?");
    assert.equal(row.raw_key, rawMailKey(id), "the original stays where the email Worker put it");
    assert.equal(row.mailbox, "hello@labkiosk.org");
    assert.equal(result.status === "filed" && result.reference, row.reference);

    // A repeat (the sweep racing a slow call) answers with the same conversation and adds nothing.
    assert.deepEqual(await fileStoredInboundMail(inboxEnv, db, id, "ria@example.org", "hello@labkiosk.org"), result);
    const count = await db.prepare("SELECT COUNT(*) AS n FROM conversation_messages WHERE id = ?").bind(id).first<any>();
    assert.equal(count.n, 1);
  });

  test("Stored mail from the sending domain is dropped with its original; a lost original is not retried", async () => {
    const db = getDatabase(mockEnv);
    const loop = await storedByEmailWorker(["From: support@email.labkiosk.org", "Subject: Re: x", "", "loop"].join("\n"), "support@email.labkiosk.org");
    assert.deepEqual(await fileStoredInboundMail(inboxEnv, db, loop, "support@email.labkiosk.org", "support@labkiosk.org"), { status: "dropped" });
    assert.equal(await loadRawMail(inboxEnv, rawMailKey(loop)), null);
    assert.equal(await isPending(loop), false);

    const lost = crypto.randomUUID();
    await markPendingMail(inboxEnv, { id: lost, from: "a@example.org", to: "support@labkiosk.org", storedAt: 0 });
    assert.deepEqual(await fileStoredInboundMail(inboxEnv, db, lost, "a@example.org", "support@labkiosk.org"), { status: "missing" });
    assert.equal(await isPending(lost), false);

    await assert.rejects(fileStoredInboundMail(inboxEnv, db, "../etc", "a@example.org", "support@labkiosk.org"), /Not a mail id/);
    await assert.rejects(fileStoredInboundMail(inboxEnv, db, crypto.randomUUID(), "a@example.org", "nobody"), /not an email address/);
  });

  test("The hourly sweep files stranded mail, but leaves the newest to the email Worker's own call", async () => {
    const db = getDatabase(mockEnv);
    const now = Date.now();
    const old = await storedByEmailWorker(["From: kim@example.org", "Subject: Stranded", "", "still here"].join("\n"), "kim@example.org", "support@labkiosk.org", now - 60 * 60 * 1000);
    const fresh = await storedByEmailWorker(["From: lee@example.org", "Subject: Just now", "", "hi"].join("\n"), "lee@example.org", "support@labkiosk.org", now);
    assert.ok((await fileStrandedInboundMail(inboxEnv, db, now)) >= 1);
    assert.equal(await isPending(old), false);
    assert.ok(await isPending(fresh), "younger than ten minutes: not yet");
    const filed = await db.prepare("SELECT COUNT(*) AS n FROM conversation_messages WHERE id = ?").bind(old).first<any>();
    assert.equal(filed.n, 1);
    await fileStoredInboundMail(inboxEnv, db, fresh, "lee@example.org", "support@labkiosk.org");
  });

  test("A stored message too large to parse is filed from its headers", async () => {
    const db = getDatabase(mockEnv);
    const big = "x".repeat(11 * 1024 * 1024);
    const id = await storedByEmailWorker(["From: big@example.org", "Subject: Scans", "", big].join("\n"), "big@example.org");
    const result = await fileStoredInboundMail(inboxEnv, db, id, "big@example.org", "support@labkiosk.org");
    assert.equal(result.status, "filed");
    const row = await db.prepare("SELECT body, subject FROM conversation_messages WHERE id = ?").bind(id).first<any>();
    assert.equal(row.subject, "Scans");
    assert.match(row.body, /too large to show here/);
  });

  test("Takes one attachment back out of a stored message", () => {
    const raw = new TextEncoder().encode(
      [
        'Content-Type: multipart/mixed; boundary="x"',
        "",
        "--x",
        "Content-Type: text/plain",
        "",
        "hi",
        "--x",
        'Content-Type: application/pdf; name="a.pdf"',
        "Content-Transfer-Encoding: base64",
        "",
        Buffer.from("%PDF-1").toString("base64"),
        "--x",
        "Content-Type: text/html; name=\"../../evil\u0007.html\"",
        "Content-Disposition: attachment; filename=\"../../evil\u0007.html\"",
        "",
        "<script>alert(1)</script>",
        "--x--"
      ].join("\r\n")
    );
    const parsed = parseEmail(raw);
    assert.deepEqual(parsed.attachments.map((a) => [a.index, a.filename, a.contentType]), [
      [0, "a.pdf", "application/pdf"],
      [1, "evil_.html", "text/html"]
    ], "names lose their path and control characters");
    assert.equal(parsed.text, "hi");
    assert.equal(Buffer.from(extractAttachment(raw, 0)!.bytes).toString(), "%PDF-1");
    assert.equal(Buffer.from(extractAttachment(raw, 1)!.bytes).toString(), "<script>alert(1)</script>");
    assert.equal(extractAttachment(raw, 2), null);
  });

  test("Parses the email shapes customers send", () => {
    const encode = (text: string) => new TextEncoder().encode(text.replace(/\n/g, "\r\n"));
    const base64 = parseEmail(
      encode(
        [
          "From: \"Doe, John\" <John@Example.com>",
          "Reply-To: billing@example.com",
          "Subject: Invoice",
          "In-Reply-To: <abc@labkiosk.org>",
          "References: <first@labkiosk.org> <abc@labkiosk.org>",
          "Auto-Submitted: auto-replied",
          "Content-Type: text/plain; charset=utf-8",
          "Content-Transfer-Encoding: base64",
          "",
          Buffer.from("Paid — ₹5000").toString("base64")
        ].join("\n")
      )
    );
    assert.deepEqual(base64.from, { address: "john@example.com", name: "Doe, John" });
    assert.equal(base64.replyTo?.address, "billing@example.com");
    assert.equal(base64.text, "Paid — ₹5000");
    assert.equal(base64.inReplyTo, "<abc@labkiosk.org>");
    assert.deepEqual(base64.references, ["<first@labkiosk.org>", "<abc@labkiosk.org>"]);
    assert.equal(base64.automated, true);

    const htmlOnly = parseEmail(encode(["From: a@b.example", "Subject: x", "Content-Type: text/html", "", "<p>Hello<br>there</p><script>alert(1)</script>"].join("\n")));
    assert.match(htmlOnly.text, /Hello\s*\n\s*there/);
    assert.doesNotMatch(htmlOnly.text, /alert|<p>/);
    assert.equal(htmlOnly.automated, false);

    assert.doesNotMatch(htmlToText("<scr<script>x</script>ipt>alert(1)</script><p>Hi</p>"), /<script/i, "nested tags do not survive");
    assert.equal(htmlToText("a &lt;b&gt; &amp; c"), "a <b> & c", "entities become characters");
    assert.doesNotMatch(htmlToText("before <!-- never closed <script"), /[<>]/, "an unclosed fragment leaves no bracket");

    const inner = ["From: Customer <c@x.example>", "Subject: Original", "Content-Type: text/plain", "", "The forwarded words."].join("\r\n");
    const forwarded = parseEmail(
      encode(
        [
          "From: Agent <a@x.example>",
          "Subject: Fwd: Original",
          'Content-Type: multipart/mixed; boundary="f"',
          "",
          "--f",
          "Content-Type: message/rfc822",
          "Content-Transfer-Encoding: base64",
          "",
          Buffer.from(inner).toString("base64"),
          "--f--"
        ].join("\n")
      )
    );
    assert.match(forwarded.text, /The forwarded words\./, "a base64-encoded forwarded message is read");

    assert.deepEqual(parseAddress("Lab Kiosk <Support@Email.LabKiosk.org>"), { email: "support@email.labkiosk.org", name: "Lab Kiosk" });
    assert.deepEqual(parseAddress('"Doe, J" <j@x.example>'), { email: "j@x.example", name: "Doe, J" });
    assert.deepEqual(parseAddress("jane@example.com"), { email: "jane@example.com", name: "" });
    for (const bad of ["", "jane", "jane@localhost", "a@b@c.example", "Name <not an address>", "x <a@b.example", "a b@c.example"]) {
      assert.equal(parseAddress(bad), null, `${JSON.stringify(bad)} is not an address`);
    }
    const started = Date.now();
    parseAddress("!@!." + "!.".repeat(50_000));
    parseAddress("<!@" + "!@".repeat(50_000) + " ".repeat(50_000));
    assert.ok(Date.now() - started < 200, "hostile input is refused quickly");

    assert.equal(stripQuotedHistory("Yes.\n\nOn Mon, 5 Oct 2026, Lab Kiosk wrote:\n> old"), "Yes.");
    assert.equal(stripQuotedHistory("On Mon, 5 Oct 2026, Lab Kiosk wrote:\n> only history"), "On Mon, 5 Oct 2026, Lab Kiosk wrote:\n> only history");
  });

  // ------------------------------------------------------------ super admin

  test("Logs in as Super Admin and accesses Super Admin Console on /super", async () => {
    // The password alone is not a session for a super admin: a code is emailed.
    const first = await callJson("/api/auth/login", json({ email: "admin@labkiosk.org", password: "SuperAdminPassword2026!" }));
    assert.equal(first.res.status, 200);
    assert.equal(first.data.status, "two_factor");
    assert.equal(first.data.method, "email");
    assert.equal(first.data.sentTo, "a•••@labkiosk.org");
    assert.equal(first.res.headers.get("Set-Cookie"), null, "no session before the code");
    assert.equal(
      (await call("/api/auth/login/verify", json({ challenge: first.data.challenge, code: "000000" }))).status,
      400,
      "a wrong code is refused"
    );

    const loginRes = await signIn({ email: "admin@labkiosk.org", password: "SuperAdminPassword2026!" });
    const loginData = (await loginRes.clone().json()) as any;
    assert.equal(loginRes.status, 200);
    assert.equal(loginData.status, "ok");
    assert.equal(loginData.role, "super_admin");
    superSessionCookie = (await sessionOf(loginRes));

    const superRes = await call("/super", { cookie: superSessionCookie });
    assert.equal(superRes.status, 200);
    const html = await superRes.text();
    assert.match(html, /Super Admin Master Console/);
    assert.match(html, /id="pane-overview"/, "the console opens on its Overview");
    assert.match(await (await call("/super/organizations", { cookie: superSessionCookie })).text(), /Greenwood Holdings/);
  });

  test("Refuses the Super Admin Console without a super admin session", async () => {
    // Signed out: the sign-in page, as /admin does.
    const anonymous = await call("/super");
    assert.equal(anonymous.status, 302);
    assert.match(anonymous.headers.get("Location") || "", /\/\?login=1$/);

    const asOperator = await call("/super", { cookie: orgSessionCookie });
    assert.equal(asOperator.status, 401);

    // A mistyped console address is not the Organizations page.
    assert.equal((await call("/super/nope", { cookie: superSessionCookie })).status, 404);
    assert.equal((await call("/super/organizations", { cookie: superSessionCookie })).status, 200);
  });

  test("Both consoles ask before a form with unsaved changes is left", async () => {
    const pages: Array<[string, string]> = [
      ["/admin/settings?tenant=greenwood", orgSessionCookie],
      ["/admin/staff?tenant=greenwood", orgSessionCookie],
      ["/admin/apps-web?tenant=greenwood", orgSessionCookie],
      ["/super/platform", superSessionCookie]
    ];
    for (const [page, cookie] of pages) {
      const html = await (await call(page, { cookie })).text();
      assert.ok(html.includes(UNSAVED_CHANGES_SCRIPT), `${page} carries the unsaved-changes guard`);
      // It runs before the busy marker wraps fetch, so it sees a save's own request.
      assert.ok(html.indexOf(UNSAVED_CHANGES_SCRIPT) < html.indexOf(BUSY_SCRIPT), `${page}: the guard is installed first`);
    }
    // The three choices, and the form's own label on the one that saves.
    assert.match(UNSAVED_CHANGES_SCRIPT, /"Discard changes"/);
    assert.match(UNSAVED_CHANGES_SCRIPT, /"Cancel"/);
    assert.match(UNSAVED_CHANGES_SCRIPT, /choice\(saveLabelOf\(form\), "btn-primary", "save"\)/);
    // A public page has no console forms to guard.
    assert.ok(!(await (await call("/")).text()).includes("lk-unsaved-title"));
  });

  test("A public page may be kept for back and forward, a console never; every page names its icon", async () => {
    assert.equal((await call("/")).headers.get("Cache-Control"), "no-cache");
    assert.equal((await call("/", { cookie: orgSessionCookie })).headers.get("Cache-Control"), "no-store");
    assert.equal((await call("/admin?tenant=greenwood", { cookie: orgSessionCookie })).headers.get("Cache-Control"), "no-store");
    assert.equal((await call("/home?tenant=greenwood")).headers.get("Cache-Control"), "no-store");

    // Without the link a browser asks for /favicon.ico, which answers 404 and logs an error.
    for (const page of ["/?tenant=greenwood", "/home?tenant=greenwood", "/no-such-page"]) {
      const html = await (await call(page, { headers: { Accept: "text/html" } })).text();
      assert.match(html, /<link rel="icon" href="\/favicon\.svg"/, `${page} names the site icon`);
    }

    // The viewer opened signed out in a browser tab leads to sign-in.
    const viewer = await call("/console/remote?clientId=PC-01", { headers: { Accept: "text/html" } });
    assert.equal(viewer.status, 302);
    assert.match(viewer.headers.get("Location") || "", /\/\?login=1$/);
  });

  test("Updates super admin password when SUPER_ADMIN_PASSWORD changes in environment", async () => {
    // Attempt sign-in with rotated password before rotation - must fail
    const { res: preRes } = await callJson(
      "/api/auth/login",
      json({ email: "admin@labkiosk.org", password: "NewRotatedPassword2026!" })
    );
    assert.equal(preRes.status, 401);

    // Call worker with updated SUPER_ADMIN_PASSWORD environment secret
    const rotatedEnv: Env = {
      ...mockEnv,
      SUPER_ADMIN_PASSWORD: "NewRotatedPassword2026!"
    };
    const pingRes = await worker.fetch(request("/api/status"), rotatedEnv);
    assert.equal(pingRes.status, 200);

    // Sign in with new rotated password - must succeed
    const newLoginRes = await signIn({ email: "admin@labkiosk.org", password: "NewRotatedPassword2026!" }, rotatedEnv);
    assert.equal(newLoginRes.status, 200);
    const newLoginData = (await newLoginRes.json()) as any;
    assert.equal(newLoginData.status, "ok");
    assert.equal(newLoginData.role, "super_admin");

    // Old password must now fail
    const oldLoginRes = await worker.fetch(
      request("/api/auth/login", json({ email: "admin@labkiosk.org", password: "SuperAdminPassword2026!" })),
      rotatedEnv
    );
    assert.equal(oldLoginRes.status, 401);

    // Revert password back for subsequent tests
    await worker.fetch(request("/api/status"), mockEnv);
  });

  test("Throttles repeated failed sign-in attempts", async () => {
    for (let i = 0; i < 6; i++) {
      await callJson("/api/auth/login", json({ email: "throttle@example.com", password: "WrongPassword1" }));
    }
    const { res, data } = await callJson(
      "/api/auth/login",
      json({ email: "throttle@example.com", password: "WrongPassword1" })
    );
    assert.equal(res.status, 429);
    assert.match(data.error, /Too many failed sign-in attempts/);
  });

  // ------------------------------------------------------------------- XSS

  test("Escapes a hostile organization name in the Super Admin Console", async () => {
    const hostileName = '<img src=x onerror=alert(1)>';
    await registerApprovedOrganization({
      name: hostileName,
      email: "attacker@evil.test",
      password: "AttackerPass789!",
      subdomain: "evilorganization"
    });

    const html = await (await call("/super/organizations", { cookie: superSessionCookie })).text();
    assert.ok(!html.includes(hostileName), "raw script-bearing tag must never reach the super admin console");
    assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;/);
  });

  // ---------------------------------------------------------- user portal

  test("Serves the User Portal at /home on an organization subdomain", async () => {
    const res = await call("/home?tenant=greenwood");
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("Content-Type"), "text/html; charset=utf-8");
    const html = await res.text();
    assert.match(html, /Greenwood Holdings/);
    assert.match(html, /Select an Approved Resource/);
    assert.match(html, /Khan Academy/);
    assert.match(html, /Scratch Studio/);
  });

  test("The subdomain root is the organization homepage, and /portal is gone", async () => {
    // The root used to render the app grid, the same page as /home and /portal.
    // It is the organization's own page now.
    const home = await call("/?tenant=greenwood");
    assert.equal(home.status, 200);
    const html = await home.text();
    assert.match(html, /Greenwood Holdings/);
    assert.match(html, /Open User Portal/);
    // It is not the app grid.
    assert.doesNotMatch(html, /Select an Approved Resource/);
    // And it links to where the grid actually is.
    assert.match(html, /href="\/home\?tenant=greenwood"/);

    // /portal was dropped. It must not quietly render something else.
    const gone = await call("/portal?tenant=greenwood");
    assert.notEqual(gone.status, 200, "/portal must no longer serve a page");
  });

  test("An organization edits its homepage, and the editor is guarded", async () => {
    const payload = {
      headline: "Welcome to Greenwood Computing",
      intro: "Pages run here every weekday.",
      blocks: [
        { title: "Library", body: "Open at break.", url: "library.greenwood.example" },
        { title: "", body: "", url: "https://dropped.example" },
        { title: "No link", body: "Just a notice." }
      ]
    };

    // Anonymous callers are refused. An anonymous request that names another
    // organization is refused at tenant resolution (403) rather than at the guard.
    const anon = await call("/api/tenant/homepage?tenant=greenwood", json(payload));
    assert.ok(anon.status === 401 || anon.status === 403, `anonymous got ${anon.status}`);

    // And so is a signed-in account that does not own this organization. Rule 2 keeps
    // the super admin out of every organization but demo.
    const asSuper = await call("/api/tenant/homepage?tenant=greenwood", {
      ...json(payload),
      cookie: superSessionCookie
    });
    assert.ok(asSuper.status === 401 || asSuper.status === 403, `super admin got ${asSuper.status}`);

    const saved = await callJson("/api/tenant/homepage?tenant=greenwood", {
      ...json(payload),
      cookie: orgSessionCookie
    });
    assert.equal(saved.res.status, 200);
    // The empty block is dropped and the scheme-less URL is repaired.
    assert.equal(saved.data.blocks.length, 2);
    assert.equal(saved.data.blocks[0].url, "https://library.greenwood.example/");
    assert.equal(saved.data.blocks[1].url, null);

    const html = await (await call("/?tenant=greenwood")).text();
    assert.match(html, /Welcome to Greenwood Computing/);
    assert.match(html, /Pages run here every weekday/);
    assert.match(html, /Open at break/);
    assert.match(html, /Just a notice/);
  });

  test("A hostile homepage block cannot break out of the page", async () => {
    const hostileTitle = '</h3><script>alert("xss")</script>';
    await callJson("/api/tenant/homepage?tenant=greenwood", {
      ...json({
        headline: '</h1><img src=x onerror="alert(1)">',
        intro: "",
        blocks: [{ title: hostileTitle, body: "ok", url: "javascript:alert(1)" }]
      }),
      cookie: orgSessionCookie
    });

    const html = await (await call("/?tenant=greenwood")).text();
    assert.ok(!html.includes(hostileTitle), "a hostile block title must not render as markup");
    assert.ok(!html.includes('onerror="alert(1)"'), "a hostile headline must not render as an attribute");
    assert.ok(!html.includes("javascript:alert(1)"), "a non-http(s) link must be dropped, not rendered");
    assert.match(html, /&lt;\/h3&gt;/);

    // Put it back so later tests see a normal page.
    await callJson("/api/tenant/homepage?tenant=greenwood", {
      ...json({ headline: "", intro: "", blocks: [] }),
      cookie: orgSessionCookie
    });
  });

  test("Returns 404 for an unknown subdomain without reflecting it as markup", async () => {
    const res = await call("/?tenant=%3Cimg%20src=x%20onerror=alert(1)%3E");
    assert.equal(res.status, 404);
    const html = await res.text();
    assert.ok(!html.includes("<img src=x"), "the requested subdomain must not be reflected as raw HTML");
  });

  // ------------------------------------------------------------ portal apps

  test("Adds and deletes a custom app card in User Portal", async () => {
    const { res: addRes, data: addData } = await callJson("/api/portal-sites?tenant=greenwood", {
      ...json({
        title: "NASA Space Sims",
        url: "https://eyes.nasa.gov/apps/solar-system",
        category: "Astronomy",
        icon: "\u{1F680}"
      }),
      cookie: orgSessionCookie
    });

    assert.equal(addRes.status, 200);
    assert.equal(addData.status, "ok");
    assert.equal(addData.site.title, "NASA Space Sims");
    assert.equal(addData.site.domain, "eyes.nasa.gov");
    createdSiteId = addData.site.id;

    const portalHtml = await (await call("/home?tenant=greenwood")).text();
    assert.match(portalHtml, /NASA Space Sims/);

    const { res: delRes, data: delData } = await callJson(
      `/api/portal-sites/${createdSiteId}?tenant=greenwood`,
      { method: "DELETE", cookie: orgSessionCookie }
    );
    assert.equal(delRes.status, 200);
    assert.equal(delData.status, "ok");
  });

  test("Rejects a portal app whose URL is not http(s)", async () => {
    const { res, data } = await callJson("/api/portal-sites?tenant=greenwood", {
      ...json({ title: "Bad", url: "javascript:alert(1)" }),
      cookie: orgSessionCookie
    });
    assert.equal(res.status, 400);
    assert.match(data.error, /valid http\(s\) address/);
  });

  test("Escapes a hostile app title on the user portal", async () => {
    const hostileTitle = "</script><script>alert(1)</script>";
    await callJson("/api/portal-sites?tenant=greenwood", {
      ...json({ title: hostileTitle, url: "https://example.org/page" }),
      cookie: orgSessionCookie
    });

    const html = await (await call("/home?tenant=greenwood")).text();
    assert.ok(!html.includes(hostileTitle), "a hostile title must not break out of the portal markup");
    assert.match(html, /&lt;\/script&gt;/);
  });

  // -------------------------------------------------------------- dashboard

  test("Serves Organization Admin console on /admin for logged-in organization admin", async () => {
    const res = await call("/admin?tenant=greenwood", { cookie: orgSessionCookie });
    assert.equal(res.status, 200);
    const html = await res.text();
    assert.match(html, /Greenwood Holdings/);
    assert.match(html, /greenwood\.labkiosk\.org/);
    assert.match(html, /Apps &amp; Web/);
    assert.match(html, /Settings/);
  });

  test("Dashboard markup is well formed so every modal is reachable", async () => {
    const html = await (await call("/admin/workstations?tenant=greenwood", { cookie: orgSessionCookie })).text();
    const body = html.split("<body>")[1].split("<script>")[0];
    const opened = (body.match(/<div\b/g) || []).length;
    const closed = (body.match(/<\/div>/g) || []).length;
    assert.equal(opened, closed, "unbalanced <div> tags nest the modals inside one another");

    // Each dialog must be a top-level sibling, not a child of a hidden overlay.
    for (const id of ["vnc-modal", "url-modal", "lock-modal"]) {
      const start = body.indexOf(`<div class="modal-overlay" id="${id}">`);
      assert.notEqual(start, -1, `${id} overlay not found in the rendered dashboard`);
      const before = body.slice(0, start);
      const depth = (before.match(/<div\b/g) || []).length - (before.match(/<\/div>/g) || []).length;
      assert.equal(depth, 0, `${id} must not be nested inside another modal`);
    }

    // The allowlist, portal and settings editors live on their own pages. A
    // second copy used to sit in a dialog here, built on an `input-field`
    // class that was never defined -- so those inputs rendered as white
    // browser defaults -- and the settings copy saved nothing at all.
    for (const id of ["whitelist-modal", "portal-modal", "settings-modal"]) {
      assert.equal(body.includes(`id="${id}"`), false, `${id} duplicates a dedicated page and must not come back`);
    }
    for (const page of ["/admin/apps-web", "/admin/settings"]) {
      assert.ok(body.includes(`href="${page}"`), `the toolbar must link to ${page}`);
    }
  });

  test("Every CSS class the consoles render is declared by the shared shell", async () => {
    // `input-field` was used fourteen times and declared nowhere, which is how a
    // white-on-white form ended up inside a dark console. Nothing catches that
    // but a render, so render every page and compare the two sets.
    const pages = [
      ["/admin/workstations?tenant=greenwood", orgSessionCookie],
      ["/admin/apps-web?tenant=greenwood", orgSessionCookie],
      ["/admin/staff?tenant=greenwood", orgSessionCookie],
      ["/admin/settings?tenant=greenwood", orgSessionCookie],
      ["/admin/plan?tenant=greenwood", orgSessionCookie],
      ["/admin?tenant=greenwood", orgSessionCookie],
      ["/admin/reports?tenant=greenwood", orgSessionCookie],
      ["/admin/account?tenant=greenwood", orgSessionCookie],
      ["/super/organizations", superSessionCookie],
      ["/super/tasks", superSessionCookie],
      ["/super/mail", superSessionCookie],
      ["/super/platform", superSessionCookie],
      ["/super/organizations", superSessionCookie],
      ["/super/account", superSessionCookie]
    ];

    for (const [page, cookie] of pages) {
      const html = await (await call(page, { cookie })).text();
      const style = await pageCss(html);
      const declared = new Set((style.match(/\.[a-z][a-z0-9_-]*/g) || []).map((c) => c.slice(1)));
      const used = new Set<string>();
      for (const attr of html.match(/class="[^"<>]*"/g) || []) {
        for (const name of attr.slice(7, -1).split(/\s+/)) {
          if (/^[a-z][a-z0-9_-]*$/.test(name)) used.add(name);
        }
      }
      // A "btn-" name is a JavaScript hook; its appearance is carried by .btn.
      const missing = [...used].filter((c) => !declared.has(c) && !c.startsWith("btn-"));
      assert.deepEqual(missing, [], `${page} renders CSS classes the shell never declares: ${missing.join(", ")}`);
    }
  });

  // ------------------------------------------------------------ light and dark

  test("Every text colour clears WCAG AA on every surface, in both themes", () => {
    // The palette is a table of [light, dark] pairs. A colour that reads well in
    // one theme and vanishes in the other is exactly what a second theme risks,
    // so the table is measured rather than trusted.
    const luminance = (hex: string) => {
      const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
      const [r, g, b] = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const ratio = (a: string, b: string) => {
      const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
      return (hi + 0.05) / (lo + 0.05);
    };
    const surfaces = ["--bg-base", "--bg-rail", "--bg-panel", "--bg-surface", "--bg-card", "--bg-card-hover", "--bg-subtle"];

    for (const [theme, index] of [["light", 0], ["dark", 1]] as const) {
      const colour = (token: string) => {
        const value = PALETTE[token]?.[index];
        assert.match(value ?? "", /^#[0-9a-f]{6}$/, `${token} must be a solid colour to be measurable`);
        return value!;
      };
      const expect = (fg: string, bg: string, min: number) => {
        const measured = ratio(colour(fg), colour(bg));
        assert.ok(measured >= min, `${theme}: ${fg} on ${bg} is ${measured.toFixed(2)}:1, needs ${min}:1`);
      };
      for (const text of ["--text-main", "--text-muted", "--text-subtle", "--accent-text"]) {
        for (const surface of surfaces) expect(text, surface, 4.5);
      }
      expect("--accent-fg", "--accent", 4.5);
      expect("--accent-fg", "--accent-hover", 4.5);
      expect("--on-solid", "--danger", 4.5);
      for (const tone of ["accent", "success", "warning", "danger"]) {
        expect(`--${tone}-text`, `--${tone}-soft`, 4.5);
        expect(`--${tone}-text`, "--bg-card", 4.5);
      }
      // A form field's border is its only outline on a same-colour card.
      expect("--border-input", "--bg-card", 3);
      expect("--border-input", "--bg-surface", 3);
    }
  });

  test("Every page ships both themes, and the consoles and landing page can switch", async () => {
    const pages: [string, string | undefined, boolean][] = [
      ["/admin/workstations?tenant=greenwood", orgSessionCookie, true],
      ["/admin/apps-web?tenant=greenwood", orgSessionCookie, true],
      ["/admin/staff?tenant=greenwood", orgSessionCookie, true],
      ["/admin/settings?tenant=greenwood", orgSessionCookie, true],
      ["/super/organizations", superSessionCookie, true],
      ["/super/platform", superSessionCookie, true],
      ["/", undefined, true],
      ["/home?tenant=greenwood", undefined, false],
      ["/?tenant=greenwood", undefined, false],
      ["/?tenant=no-such-organization", undefined, false],
      ["/privacy", undefined, false],
      ["/terms", undefined, false],
      ["/content-policy", undefined, false],
      ["/dpa", undefined, false],
      ["/terms/bug-reports", undefined, false]
    ];
    for (const [page, cookie, hasToggle] of pages) {
      const html = await (await call(page, cookie ? { cookie } : {})).text();
      const css = await pageCss(html);
      assert.match(html, /<meta name="color-scheme" content="light dark">/, `${page} declares both schemes`);
      assert.match(css, /color-scheme: light dark;/, `${page} carries the light tokens`);
      assert.match(css, /@media \(prefers-color-scheme: dark\)/, `${page} follows a dark system setting`);
      assert.match(css, /:root\[data-theme="dark"\]/, `${page} honours a pinned dark theme`);
      if (hasToggle) assert.match(html, /data-action="toggle-theme"/, `${page} offers the theme switch`);
    }
  });

  test("No page paints a colour of its own: every colour comes from the palette", async () => {
    // A literal colour in markup is right in one theme and wrong in the other.
    const pages: [string, string | undefined][] = [
      ["/admin/workstations?tenant=greenwood", orgSessionCookie],
      ["/admin/apps-web?tenant=greenwood", orgSessionCookie],
      ["/admin/staff?tenant=greenwood", orgSessionCookie],
      ["/admin/settings?tenant=greenwood", orgSessionCookie],
      ["/super/organizations", superSessionCookie],
      ["/super/tasks", superSessionCookie],
      ["/super/mail", superSessionCookie],
      ["/super/platform", superSessionCookie],
      ["/super/organizations", superSessionCookie],
      ["/super/account", superSessionCookie],
      ["/", undefined],
      ["/home?tenant=greenwood", undefined],
      ["/?tenant=greenwood", undefined],
      ["/?tenant=no-such-organization", undefined],
      ["/privacy", undefined]
    ];
    const literal = /#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/;
    for (const [page, cookie] of pages) {
      const html = await (await call(page, cookie ? { cookie } : {})).text();
      for (const attr of html.match(/style="[^"]*"/g) || []) {
        assert.doesNotMatch(attr, literal, `${page} has a literal colour in markup: ${attr}`);
      }
      for (const attr of html.match(/(?:fill|stroke)="#[^"]*"/g) || []) {
        assert.fail(`${page} has a literal colour in an SVG: ${attr}`);
      }
      // Outside the token blocks, a stylesheet names colours only through tokens.
      const css = (await pageCss(html))
        .replace(/:root[^{]*\{[^}]*\}/g, "")
        .replace(/@media \(prefers-color-scheme: dark\) \{\s*:root[^{]*\{[^}]*\}\s*\}/g, "");
      const stray = css.match(/#[0-9a-fA-F]{3,8}\b(?![^(]*\))/g) || [];
      assert.deepEqual(stray, [], `${page} has literal colours in its stylesheet: ${stray.join(", ")}`);
    }
  });

  test("The consoles never speak through a native browser dialog", async () => {
    // window.alert/confirm/prompt cannot be styled, block the 3-second telemetry
    // poll for as long as they are up, and made the platform console look like a
    // different product from the organization one. The shell provides lkToast,
    // lkConfirm and lkPrompt instead.
    const pages = [
      ["/admin/workstations?tenant=greenwood", orgSessionCookie],
      ["/admin/apps-web?tenant=greenwood", orgSessionCookie],
      ["/admin/staff?tenant=greenwood", orgSessionCookie],
      ["/admin/settings?tenant=greenwood", orgSessionCookie],
      ["/super/organizations", superSessionCookie],
      ["/super/tasks", superSessionCookie],
      ["/super/mail", superSessionCookie],
      ["/super/platform", superSessionCookie],
      ["/super/organizations", superSessionCookie],
      ["/super/account", superSessionCookie]
    ];

    for (const [page, cookie] of pages) {
      const html = await (await call(page, { cookie })).text();
      for (const script of html.split("<script").slice(1)) {
        // Up to its own closing tag: the theme script sits in <head>, so the text
        // after it is the whole page, organization names included.
        const body = script.slice(script.indexOf(">") + 1).split("</script>")[0];
        const offender = body.split("\n").find((line) => /(^|[^\w.])(alert|confirm|prompt)\s*\(/.test(line));
        assert.equal(
          offender,
          undefined,
          `${page} still calls a native dialog: ${(offender || "").trim()}`
        );
      }
      // And the replacements have to actually be on the page.
      assert.ok(html.includes("window.lkToast"), `${page} is missing the toast kit`);
      assert.ok(html.includes("window.lkConfirm"), `${page} is missing the confirm dialog`);
    }
  });

  test("Every API path a page script calls is a route the worker serves", () => {
    // The allowlist tab called /api/settings/whitelist, which never existed: add,
    // remove and every preset pack answered 404, and the markup tests were happy.
    const srcDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "src");
    const router = ["index.ts", "plan_routes.ts", "billing_routes.ts"].map((f) => fs.readFileSync(path.join(srcDir, f), "utf8")).join("\n");
    // `path === "…"` for one route, `path.startsWith("…/")` for a family of them.
    const routes = [...router.matchAll(/path(?: ===|\.startsWith\() ?"(\/api\/[^"]*)"/g)].map((m) => m[1]);
    const called = new Set<string>();
    for (const f of fs.readdirSync(srcDir).filter((f) => /^ui.*\.ts$/.test(f))) {
      const source = fs.readFileSync(path.join(srcDir, f), "utf8");
      for (const m of source.matchAll(/(?:labkioskApi|fetch)\(\s*"(\/api\/[^"?]*)/g)) called.add(m[1]);
    }
    assert.ok(called.size > 10, "the scan found the console's API calls");
    const missing = [...called].filter(
      (p) => !routes.some((r) => r === p || r === p.replace(/\/$/, "") || (r.endsWith("/") && p.startsWith(r)))
    );
    assert.deepEqual(missing, [], "page scripts call paths no route serves");
  });

  test("Every inline script on every page actually parses", async () => {
    // A stray brace in the user portal clock made its whole <script> block a
    // syntax error, so the clock never started. Nothing caught it: the block
    // lives inside a template literal, so tsc never sees it as code, and
    // rendering a page does not run it. new Function parses without executing.
    const pages: Array<[string, string | undefined]> = [
      ["/", undefined],
      ["/home?tenant=greenwood", undefined],
      ["/privacy", undefined],
      ["/terms", undefined],
      ["/content-policy", undefined],
      ["/dpa", undefined],
      ["/terms/bug-reports", undefined],
      ["/admin/workstations?tenant=greenwood", orgSessionCookie],
      ["/admin/apps-web?tenant=greenwood", orgSessionCookie],
      ["/admin/staff?tenant=greenwood", orgSessionCookie],
      ["/admin/settings?tenant=greenwood", orgSessionCookie],
      ["/super/organizations", superSessionCookie],
      ["/super/tasks", superSessionCookie],
      ["/super/mail", superSessionCookie],
      ["/super/platform", superSessionCookie],
      ["/super/organizations", superSessionCookie],
      ["/super/account", superSessionCookie]
    ];

    let parsed = 0;
    for (const [page, cookie] of pages) {
      const res = await call(page, cookie ? { cookie } : {});
      assert.equal(res.status, 200, `${page} did not render`);
      const html = await res.text();

      for (const chunk of html.split("<script").slice(1)) {
        const opens = chunk.indexOf(">");
        const closes = chunk.indexOf("</script>");
        if (opens < 0 || closes < 0) continue;
        const body = chunk.slice(opens + 1, closes);
        if (!body.trim()) continue;
        // Structured data is a JSON data block, not code: it must be valid JSON.
        if (/type="application\/ld\+json"/.test(chunk.slice(0, opens))) {
          assert.doesNotThrow(() => JSON.parse(body), `${page} has structured data that is not valid JSON`);
          parsed++;
          continue;
        }
        try {
          new Function(body);
        } catch (err) {
          assert.fail(`${page} has a <script> that does not parse: ${(err as Error).message}`);
        }
        parsed++;
      }
    }

    // Guard the guard: if the extraction ever stops finding scripts, this test
    // would pass by checking nothing.
    assert.ok(parsed >= pages.length, `only ${parsed} scripts were parsed across ${pages.length} pages`);
  });

  test("The rail is icons named on hover, and no console page carries a context panel", async () => {
    // The sidebar used to hold a second panel under the navigation, repeating
    // the view tabs and filters that were already above the content. A page's
    // controls now live in the page; the rail only navigates.
    const pages: Array<[string, string]> = [
      ["/admin/workstations?tenant=greenwood", orgSessionCookie],
      ["/admin/apps-web?tenant=greenwood", orgSessionCookie],
      ["/admin/staff?tenant=greenwood", orgSessionCookie],
      ["/admin/settings?tenant=greenwood", orgSessionCookie],
      ["/super/organizations", superSessionCookie],
      ["/super/tasks", superSessionCookie],
      ["/super/mail", superSessionCookie],
      ["/super/platform", superSessionCookie],
      ["/super/organizations", superSessionCookie],
      ["/super/account", superSessionCookie]
    ];

    for (const [page, cookie] of pages) {
      const html = await (await call(page, { cookie })).text();
      assert.doesNotMatch(html, /sub-panel|sub-action-item|sub-section-title|toggle-subpanel/, `${page} still renders a context panel`);

      const items = html.match(/<a [^>]*class="sidebar-item rail-item[^>]*>[\s\S]*?<\/a>/g) || [];
      assert.ok(items.length >= 4, `${page} renders ${items.length} rail items`);
      for (const item of items) {
        // The name is what a screen reader says and what hovering shows; a
        // native title on top of it would show the name twice.
        assert.match(item, /aria-label="[^"]+"/, `${page}: a rail item has no name`);
        assert.match(item, /<span class="rail-tooltip"[^>]*>[^<]+<\/span>/, `${page}: a rail item has no tooltip`);
        assert.doesNotMatch(item.slice(0, item.indexOf(">")), /\stitle=/, `${page}: a rail item carries a native title as well`);
      }
      // My account opens from the profile menu, not the rail: no rail item is current there.
      const current = page.includes("/account") ? 0 : 1;
      assert.equal((html.match(/aria-current="page"/g) || []).length, current, `${page} marks ${current} rail item as the current page`);
    }
  });

  test("A button shows that its request is under way, on the consoles and the sign-in pages", async () => {
    // Sign-in sent its request and left the button exactly as it was, so a slow
    // answer read as a frozen page. The shell and the public pages emit one
    // script that marks the control whose click started a request.
    const pages: Array<[string, string]> = [
      ["/", ""],
      ["/contact", ""],
      ["/admin/workstations?tenant=greenwood", orgSessionCookie],
      ["/super/organizations", superSessionCookie]
    ];
    for (const [page, cookie] of pages) {
      const html = await (await call(page, cookie ? { cookie } : {})).text();
      assert.match(html, /window\.lkBusy = function/, `${page} does not emit the busy script`);
    }
    // The home page demo once asked for its address in the browser's own
    // prompt() box and answered in alert(): nothing else on the site does.
    const home = await (await call("/")).text();
    assert.doesNotMatch(home, /[^a-zA-Z.](alert|prompt|confirm)\(/, "a public page opens a browser dialog");
    assert.match(home, /id="sim-modal"/);
    assert.match(home, /id="sim-broadcast-form" hidden/);

    for (const sheet of [CONSOLE_STYLESHEET_PATH, SITE_STYLESHEET_PATH]) {
      const css = await (await call(sheet)).text();
      assert.match(css, /\.is-loading::before\s*\{/, `${sheet} does not style a working control`);
      assert.match(css, /@keyframes lk-spin/, `${sheet} has no spinner animation`);
    }
  });

  test("Every link the console renders goes somewhere, and the portal preview goes to the grid", async () => {
    // Moving the app grid from / to /home left the console's "Preview
    // User Portal" link pointing at /, which had quietly become the organization
    // homepage. It did not 404 and it did not fail a typecheck -- it simply
    // opened the wrong page, which is the whole failure mode Rule 5g warns
    // about: these paths are somewhere a link, or a workstation, is pinned.
    // On the organization's own host, which is where the console lives in production
    // and what its host-relative links are written against.
    const host = "greenwood.labkiosk.org";
    const open = (path: string) => call(path, { cookie: orgSessionCookie, headers: { host } });
    const pages = [
      "/admin/workstations",
      "/admin/apps-web",
      "/admin/staff",
      "/admin/settings"
    ];

    const targets = new Map<string, string>();
    let portalHtml = "";
    for (const page of pages) {
      const html = await (await open(page)).text();
      if (page === "/admin/apps-web") portalHtml = html;
      for (const match of html.matchAll(/href="(\/[^"#]*)"/g)) targets.set(match[1], page);
    }
    assert.ok(targets.size > 0, "no internal links were found at all");

    for (const [target, page] of targets) {
      const res = await open(target);
      assert.notEqual(res.status, 404, `${page} links to ${target}, which does not exist`);
    }

    // The portal manager has one preview link (one control, one place), and it
    // is the app grid rather than the organization's own homepage.
    const previews = [...portalHtml.matchAll(/href="([^"]+)"[^>]*>[\s\S]{0,400}?Preview User Portal/g)].map((m) => m[1]);
    assert.equal(previews.length, 1, `expected one preview link, found ${previews.length}`);
    for (const href of previews) {
      assert.ok(href.startsWith("/home"), `a "Preview User Portal" link points at ${href}, not the app grid`);
    }

    const grid = await (await open(previews[0])).text();
    assert.match(grid, /Select an Approved Resource/, "the preview link must reach the app grid");
  });

  test("Platform action history is readable, and only by a super admin", async () => {
    // Every privileged action was already written to audit_logs and none of it
    // could be read back: listAuditLogs filters `tenant_id = ?`, so the entries
    // with no tenant -- catalog uploads and deletions -- were invisible to
    // everything, and no console called the tenant-scoped route either.
    await callJson("/api/super/i18n", {
      ...json({ tag: "de-DE", name: "Deutsch", catalog: { "bar.home": "Startseite" } }),
      cookie: superSessionCookie
    });

    const res = await call("/api/super/audit-logs", { cookie: superSessionCookie });
    assert.equal(res.status, 200);
    const { logs } = (await res.json()) as { logs: Array<{ action: string; details?: string | null }> };
    assert.ok(logs.some((entry) => entry.action === "i18n.upload"), "the catalog upload must be listed");

    // Anonymous and organization-admin callers are refused.
    assert.equal((await call("/api/super/audit-logs")).status, 401);
    const asOrganization = await call("/api/super/audit-logs", { cookie: orgSessionCookie });
    assert.ok(asOrganization.status === 401 || asOrganization.status === 403, `organization admin got ${asOrganization.status}`);

    await callJson("/api/super/i18n/de-DE", { method: "DELETE", cookie: superSessionCookie });
  });

  test("Platform history never exposes an organization's own activity", async () => {
    // Rule 2 keeps super admins out of organization data. The query matches on who
    // acted, never on which organization was acted upon, so an operator adding a portal
    // card must not appear here even though that row carries a tenant_id.
    await callJson("/api/portal-sites?tenant=greenwood", {
      ...json({ title: "Private Lab Tool", url: "https://internal.greenwood.example" }),
      cookie: orgSessionCookie
    });

    const { logs } = (await (await call("/api/super/audit-logs?limit=200", { cookie: superSessionCookie })).json()) as {
      logs: Array<{ action: string; details?: string | null }>;
    };
    // Prove the row exists before asserting it is absent, so this cannot pass
    // just because nothing was written.
    const own = (await (await call("/api/audit-logs?tenant=greenwood&limit=200", { cookie: orgSessionCookie })).json()) as {
      logs: Array<{ action: string; details?: string | null }>;
    };
    assert.ok(
      own.logs.some((entry) => (entry.details || "").includes("Private Lab Tool")),
      "the organization must be able to see its own action"
    );

    const leaked = logs.find((entry) => (entry.details || "").includes("Private Lab Tool"));
    assert.equal(leaked, undefined, "an organization's own action leaked into the platform history");
  });

  test("An organization can read what the platform did to its lab", async () => {
    // The answer to \"who changed our subdomain\". The super admin acts with the
    // organization's tenant_id on the row, so it belongs in that organization's own log.
    const meRes = await callJson("/api/auth/me", { cookie: orgSessionCookie });
    const greenwoodTenantId = meRes.data.tenant.id;

    const before = await (await call("/api/audit-logs?tenant=greenwood&limit=200", { cookie: orgSessionCookie })).json();
    assert.ok(Array.isArray((before as { logs: unknown[] }).logs));

    await callJson("/api/super/tenants/suspend", { ...json({ tenantId: greenwoodTenantId }), cookie: superSessionCookie });
    await callJson("/api/super/tenants/reactivate", { ...json({ tenantId: greenwoodTenantId }), cookie: superSessionCookie });

    const { logs } = (await (await call("/api/audit-logs?tenant=greenwood&limit=200", { cookie: orgSessionCookie })).json()) as {
      logs: Array<{ action: string }>;
    };
    assert.ok(logs.some((entry) => entry.action === "tenant.suspend"), "the suspension must be visible to the organization");
    assert.ok(logs.some((entry) => entry.action === "tenant.reactivate"), "so must the reactivation");
  });

  test("Redirects an unauthenticated visitor away from /admin", async () => {
    const res = await call("/admin?tenant=greenwood");
    assert.equal(res.status, 302);
    assert.match(res.headers.get("Location")!, /login=1/);
  });

  // ------------------------------------------------------- authorization

  test("Rejects unauthenticated access to every workstation-control API", async () => {
    const cases: Array<[string, RequestInit]> = [
      ["/api/clients?tenant=greenwood", {}],
      ["/api/command?tenant=greenwood", json({ target: "all", action: "lock" })],
      ["/api/clients/remove?tenant=greenwood", json({ clientId: "PC-01" })],
      ["/api/portal-sites?tenant=greenwood", json({ title: "X", url: "https://x.org" })],
      ["/api/settings/mode?tenant=greenwood", json({ mode: "single_url" })],
      ["/api/settings/customization?tenant=greenwood", {}],
      ["/api/broadcast-presets?tenant=greenwood", {}],
      ["/api/settings/subdomain?tenant=greenwood", json({ requestedSubdomain: "hijacked" })],
      ["/api/settings/enrollment-key?tenant=greenwood", {}],
      ["/api/whitelist?tenant=greenwood", {}],
      ["/api/audit-logs?tenant=greenwood", {}],
      ["/api/auth/change-password", json({ currentPassword: "x", newPassword: "y" })],
      ["/api/super/tenants/suspend", json({ tenantId: "any" })],
      ["/api/super/tenants/reactivate", json({ tenantId: "any" })]
    ];

    for (const [path, init] of cases) {
      const res = await call(path, init);
      assert.ok(
        res.status === 401 || res.status === 403,
        `${path} answered ${res.status}; an anonymous caller must never reach it`
      );
    }
  });

  test("Refuses cross-tenant access from an operator at another organization", async () => {
    const apiRes = await call("/api/clients?tenant=greenwood", { cookie: rivalSessionCookie });
    assert.equal(apiRes.status, 403);

    const cmdRes = await call("/api/command?tenant=greenwood", {
      ...json({ target: "all", action: "lock" }),
      cookie: rivalSessionCookie
    });
    assert.equal(cmdRes.status, 403);

    const adminRes = await call("/admin?tenant=greenwood", { cookie: rivalSessionCookie });
    assert.equal(adminRes.status, 403);
  });

  test("Rejects a navigate command that is not an http(s) URL", async () => {
    const { res, data } = await callJson("/api/command?tenant=greenwood", {
      ...json({ target: "all", action: "navigate", url: "javascript:alert(1)" }),
      cookie: orgSessionCookie
    });
    assert.equal(res.status, 400);
    assert.match(data.error, /valid http\(s\) URL/);
  });

  test("Rejects an unsupported command action", async () => {
    const { res } = await callJson("/api/command?tenant=greenwood", {
      ...json({ target: "all", action: "rm -rf" }),
      cookie: orgSessionCookie
    });
    assert.equal(res.status, 400);
  });

  // --------------------------------------------------------- device enrolment

  test("Reveals the enrollment key to the organization admin only", async () => {
    const { res, data } = await callJson("/api/settings/enrollment-key?tenant=greenwood", {
      cookie: orgSessionCookie
    });
    assert.equal(res.status, 200);
    assert.match(data.enrollmentKey, /^[A-Z0-9]{5}-[A-Z0-9]{5}-[A-Z0-9]{5}-[A-Z0-9]{5}$/);
    assert.ok(isEnrollmentKey(data.enrollmentKey), "its last character checks the rest");
    enrollmentKey = data.enrollmentKey;
  });

  test("Refuses enrolment with a wrong enrollment key", async () => {
    const { res } = await callJson(
      "/api/devices/enroll",
      json({ subdomain: "greenwood", enrollmentKey: "AAAAA-BBBBB-CCCCC-DDDDD", clientId: "PC-99" })
    );
    assert.equal(res.status, 401);
  });

  test("Enrols a workstation and issues a device token", async () => {
    const { res, data } = await callJson(
      "/api/devices/enroll",
      json({ subdomain: "greenwood", enrollmentKey, clientId: "PC-01" })
    );
    assert.equal(res.status, 200);
    assert.equal(data.status, "ok");
    assert.equal(data.clientId, "PC-01");
    assert.equal(data.organizationName, "Greenwood Holdings");
    assert.match(data.deviceToken, /^[0-9a-f]{64}$/);
    deviceToken = data.deviceToken;
  });

  test("Only a super admin sets an organization's workstation limit, within 1 to 100000", async () => {
    const db = getDatabase(mockEnv);
    const tenantId = (await findTenantBySubdomain(db, "greenwood"))!.id;
    const anonymous = await call("/api/super/tenants/workstation-limit", json({ tenantId, limit: 500 }));
    assert.ok(anonymous.status === 401 || anonymous.status === 403, "an anonymous caller is refused");
    const asOrgAdmin = await call("/api/super/tenants/workstation-limit", { ...json({ tenantId, limit: 500 }), cookie: orgSessionCookie });
    assert.equal(asOrgAdmin.status, 403, "an organization cannot raise its own limit");
    const admin = await superCookie();
    for (const limit of [0, -1, 1.5, "10", 100001, null]) {
      const bad = await call("/api/super/tenants/workstation-limit", { ...json({ tenantId, limit }), cookie: admin });
      assert.equal(bad.status, 400, `a limit of ${limit} is refused`);
    }
    const missing = await call("/api/super/tenants/workstation-limit", { ...json({ tenantId: "nope", limit: 5 }), cookie: admin });
    assert.equal(missing.status, 404);
    assert.equal((await findTenantBySubdomain(db, "greenwood"))!.workstation_limit, 45, "nothing changed");
  });

  test("Enrolment stops at the workstation limit, but an enrolled workstation always gets back in", async () => {
    const db = getDatabase(mockEnv);
    const tenantId = (await findTenantBySubdomain(db, "greenwood"))!.id;
    const admin = await superCookie();
    const enrolled = await countEnrolledWorkstations(db, tenantId);
    assert.ok(enrolled >= 1, "PC-01 is enrolled");

    const lowered = await callJson("/api/super/tenants/workstation-limit", { ...json({ tenantId, limit: enrolled }), cookie: admin });
    assert.equal(lowered.res.status, 200);
    assert.equal(lowered.data.enrolled, enrolled);

    const refused = await callJson("/api/devices/enroll", json({ subdomain: "greenwood", enrollmentKey, clientId: "PC-OVER" }));
    assert.equal(refused.res.status, 403, "one more workstation is refused");
    assert.match(refused.data.error, new RegExp(`all ${enrolled} workstations? its`));
    assert.equal(await countEnrolledWorkstations(db, tenantId), enrolled, "no token was issued");

    const again = await callJson("/api/devices/enroll", json({ subdomain: "greenwood", enrollmentKey, clientId: "PC-01" }));
    assert.equal(again.res.status, 200, "a workstation that is already enrolled can enrol again");
    assert.equal(await countEnrolledWorkstations(db, tenantId), enrolled, "and it still counts once");
    const stale = await call("/api/telemetry?tenant=greenwood", { ...json({ clientId: "PC-01" }), bearer: deviceToken });
    assert.equal(stale.status, 401, "its previous token is revoked");
    deviceToken = again.data.deviceToken;

    const { data: logs } = await callJson("/api/audit-logs?tenant=greenwood", { cookie: orgSessionCookie });
    const entries = (logs.logs ?? logs) as any[];
    assert.ok(entries.some((l) => l.action === "device.enroll_limit" && /client=PC-OVER/.test(l.details)));

    const page = await (await call("/admin/workstations?tenant=greenwood", { cookie: orgSessionCookie })).text();
    assert.match(page, new RegExp(`${enrolled} of ${enrolled}`), "the console shows the organization is full");

    const restored = await call("/api/super/tenants/workstation-limit", { ...json({ tenantId, limit: 45 }), cookie: admin });
    assert.equal(restored.status, 200);
    const superPage = await (await call("/super/organizations", { cookie: admin })).text();
    assert.match(superPage, new RegExp(`${enrolled} of 45 enrolled`));
  });

  test("Two workstations enrolling at once cannot both take the last place", async () => {
    const db = getDatabase(mockEnv);
    const tenantId = (await findTenantBySubdomain(db, "greenwood"))!.id;
    const admin = await superCookie();
    const enrolled = await countEnrolledWorkstations(db, tenantId);
    await call("/api/super/tenants/workstation-limit", { ...json({ tenantId, limit: enrolled + 1 }), cookie: admin });
    const results = await Promise.all(
      ["PC-RACE-A", "PC-RACE-B", "PC-RACE-C"].map((clientId) => call("/api/devices/enroll", json({ subdomain: "greenwood", enrollmentKey, clientId })))
    );
    assert.deepEqual(results.map((r) => r.status).sort(), [200, 403, 403]);
    assert.equal(await countEnrolledWorkstations(db, tenantId), enrolled + 1);
    for (const clientId of ["PC-RACE-A", "PC-RACE-B", "PC-RACE-C"]) {
      await call("/api/clients/remove?tenant=greenwood", { ...json({ clientId }), cookie: orgSessionCookie });
    }
    await call("/api/super/tenants/workstation-limit", { ...json({ tenantId, limit: 45 }), cookie: admin });
  });

  // ------------------------------------------------------------- telemetry

  test("Rejects telemetry without a valid device token", async () => {
    const anonymous = await call("/api/telemetry?tenant=greenwood", json({ clientId: "PC-01" }));
    assert.equal(anonymous.status, 401);

    const forged = await call("/api/telemetry?tenant=greenwood", {
      ...json({ clientId: "PC-01" }),
      bearer: "f".repeat(64)
    });
    assert.equal(forged.status, 401);
  });

  test("Ingests client telemetry scoped to the token's own tenant", async () => {
    const { res, data } = await callJson("/api/telemetry", {
      ...json({
        // A hostile client claiming another organization and another PC is ignored:
        // the token decides both.
        clientId: "PC-EVIL",
        activeUrl: "https://www.khanacademy.org",
        isLocked: false
      }),
      bearer: deviceToken
    });

    assert.equal(res.status, 200);
    assert.equal(data.status, "ok");
    assert.ok(Array.isArray(data.whitelist));
    assert.ok(allowlistHas(data.whitelist, "khanacademy.org"));

    const { data: clients } = await callJson("/api/clients?tenant=greenwood", { cookie: orgSessionCookie });
    assert.ok(clients.clients["PC-01"], "telemetry must be recorded against the enrolled client id");
    assert.ok(!clients.clients["PC-EVIL"], "a client id supplied in the body must be ignored");
  });

  test("Delivers a broadcast command to each workstation exactly once", async () => {
    const { res: cmdRes } = await callJson("/api/command?tenant=greenwood", {
      ...json({ target: "all", action: "lock", message: "Attention to front" }),
      cookie: orgSessionCookie
    });
    assert.equal(cmdRes.status, 200);

    const first = await callJson("/api/telemetry", { ...json({}), bearer: deviceToken });
    const lockCommands = first.data.commands.filter((c: any) => c.action === "lock");
    assert.equal(lockCommands.length, 1);

    // The same broadcast must not be replayed on the next 3-second heartbeat.
    const second = await callJson("/api/telemetry", { ...json({}), bearer: deviceToken });
    assert.equal(second.data.commands.filter((c: any) => c.action === "lock").length, 0);
  });

  test("Broadcast URL sets authoritative targetUrl and epoch in telemetry and reset restores portal", async () => {
    const { res: cmdRes } = await callJson("/api/command?tenant=greenwood", {
      ...json({ target: "all", action: "navigate", url: "https://scratch.mit.edu" }),
      cookie: orgSessionCookie
    });
    assert.equal(cmdRes.status, 200);

    const telem = await callJson("/api/telemetry", { ...json({}), bearer: deviceToken });
    assert.equal(telem.res.status, 200);
    assert.equal(telem.data.targetUrl, "https://scratch.mit.edu/");
    assert.equal(telem.data.broadcastUrl, "https://scratch.mit.edu/");
    assert.ok(telem.data.broadcastEpoch > 0);

    const navCmd = telem.data.commands.find((c: any) => c.action === "navigate");
    assert.ok(navCmd);
    assert.equal(navCmd.url, "https://scratch.mit.edu/");
    assert.ok(navCmd.epoch > 0);

    // Reset broadcast to portal
    const { res: resetRes } = await callJson("/api/command?tenant=greenwood", {
      ...json({ target: "all", action: "navigate", url: "https://greenwood.labkiosk.org/", resetPortal: true }),
      cookie: orgSessionCookie
    });
    assert.equal(resetRes.status, 200);

    const telemAfter = await callJson("/api/telemetry", { ...json({}), bearer: deviceToken });
    assert.equal(telemAfter.res.status, 200);
    assert.equal(telemAfter.data.targetUrl, "https://greenwood.labkiosk.org/");
    assert.equal(telemAfter.data.broadcastUrl, "");
    // The reset command sends the workstation to its own portal, not to wherever
    // the operator reached the console: a console on http://localhost once sent
    // every workstation to http://localhost, which on a workstation is itself.
    const fromLocalConsole = await worker.fetch(
      new Request("http://localhost:8787/api/command?tenant=greenwood", {
        method: "POST",
        headers: { Cookie: plainCookie(orgSessionCookie), "Content-Type": "application/json", Origin: "http://localhost:8787" },
        body: JSON.stringify({ target: "all", action: "navigate", resetPortal: true })
      }),
      mockEnv
    );
    assert.equal(fromLocalConsole.status, 200);
    const delivered = await callJson("/api/telemetry", { ...json({}), bearer: deviceToken });
    const reset = delivered.data.commands.find((c: any) => c.action === "navigate");
    assert.ok(reset, "the reset is delivered as a navigate command");
    assert.equal(reset.url, "https://greenwood.labkiosk.org/");
    assert.equal(reset.url, delivered.data.targetUrl);
    assert.equal(reset.portal, undefined, "the internal marker is not sent to the agent");
  });

  test("Drops an oversized screen thumbnail instead of storing it", async () => {
    const huge = "data:image/jpeg;base64," + "A".repeat(300 * 1024);
    const { res } = await callJson("/api/telemetry", { ...json({ thumbnail: huge }), bearer: deviceToken });
    assert.equal(res.status, 200);

    const { data } = await callJson("/api/clients?tenant=greenwood", { cookie: orgSessionCookie });
    const thumb = data.clients["PC-01"].thumbnail;
    assert.ok(!thumb || thumb.length < 300 * 1024, "an oversized thumbnail must not be persisted");
  });

  // ------------------------------------------------------------ boot reports

  const issuesOf = async (cookie: string, tenant: string) => {
    const { res, data } = await callJson(`/api/workstation-issues?tenant=${tenant}`, { cookie });
    assert.equal(res.status, 200);
    return data.issues as Array<{ client_id: string; severity: string; kind: string; image_version: string; details: string }>;
  };
  const nowSeconds = () => Math.floor(Date.now() / 1000);

  test("Refuses a boot report without a valid device token", async () => {
    const report = { state: "rolled-back", version: "2.5.1", failed: "2.6.0", at: nowSeconds() };
    assert.equal((await call("/api/devices/boot-report?tenant=greenwood", json(report))).status, 401);
    const forged = await call("/api/devices/boot-report", { ...json(report), bearer: "f".repeat(64) });
    assert.equal(forged.status, 401);
    assert.equal((await issuesOf(orgSessionCookie, "greenwood")).length, 0);
  });

  test("Refuses a malformed boot report", async () => {
    const at = nowSeconds();
    const bad: unknown[] = [
      [],
      { state: "running", version: "2.5.1", at },
      { state: "rolled-back", version: "2.5.1; rm -rf /", at },
      { state: "rolled-back", version: "2.5.1", failed: "../../x", at },
      { state: "error", version: "2.5.1", error: { nested: true }, at },
      { state: "installed", version: "2.5.1", at: at + 3600 },
      { state: "installed", version: "2.5.1", at: at - 8 * 86400 },
      { state: "installed", version: "2.5.1", at: "soon" }
    ];
    for (const body of bad) {
      const res = await call("/api/devices/boot-report", { ...json(body), bearer: deviceToken });
      assert.equal(res.status, 400, JSON.stringify(body));
    }
    const unreadable = await call("/api/devices/boot-report", { method: "POST", body: "{", bearer: deviceToken });
    assert.equal(unreadable.status, 400);
    assert.equal((await issuesOf(orgSessionCookie, "greenwood")).length, 0);
  });

  test("Records a rollback once, in the token's own organization", async () => {
    const at = nowSeconds() - 600;
    const report = {
      state: "rolled-back",
      version: "2.5.1",
      failed: "2.6.0",
      at,
      // Ignored: the token decides the organization and the workstation.
      tenant: "riverside",
      clientId: "PC-EVIL"
    };
    const first = await callJson("/api/devices/boot-report", { ...json(report), bearer: deviceToken });
    assert.equal(first.res.status, 200);
    assert.equal(first.data.recorded, true);

    // The agent re-sends after a lost reply or a restart in the same boot.
    const again = await callJson("/api/devices/boot-report", { ...json(report), bearer: deviceToken });
    assert.equal(again.res.status, 200);
    assert.equal(again.data.recorded, false);
    const soon = await callJson("/api/devices/boot-report", {
      ...json({ ...report, at: at + 10 }),
      bearer: deviceToken
    });
    assert.equal(soon.data.recorded, false, "reports closer together than a boot are dropped");

    const issues = await issuesOf(orgSessionCookie, "greenwood");
    assert.equal(issues.length, 1);
    assert.deepEqual(
      { ...issues[0], id: undefined, occurred_at: undefined, created_at: undefined },
      {
        id: undefined,
        client_id: "PC-01",
        severity: "error",
        kind: "update_rolled_back",
        image_version: "2.5.1",
        details: "2.6.0 failed its first boot; back on 2.5.1.",
        occurred_at: undefined,
        created_at: undefined,
        has_log: 0,
        report_state: "none",
        report_match: null,
        issue_url: null,
        issue_number: null,
        report_status: null,
        pr_url: null
      }
    );
    assert.equal((await issuesOf(rivalSessionCookie, "riverside")).length, 0);
    const { data: audit } = await callJson("/api/audit-logs?tenant=greenwood&limit=200", { cookie: orgSessionCookie });
    assert.ok(
      !audit.logs.some((entry: { action: string }) => entry.action.startsWith("workstation.")),
      "workstation problems stay out of the audit log"
    );

    const row = await getDatabase(mockEnv)
      .prepare("SELECT image_version, update_state, update_state_at FROM client_devices WHERE client_id = 'PC-01'")
      .first<any>();
    assert.deepEqual({ ...row }, { image_version: "2.5.1", update_state: "rolled-back", update_state_at: at });
  });

  test("Records a boot error with its reason, cleaned of control characters", async () => {
    const res = await callJson("/api/devices/boot-report", {
      ...json({
        state: "error",
        version: "2.5.1",
        error: "could not record the update:\n[Errno 5] Input/output error\u0000" + "x".repeat(400),
        at: nowSeconds()
      }),
      bearer: deviceToken
    });
    assert.equal(res.data.recorded, true);
    const [latest] = await issuesOf(orgSessionCookie, "greenwood");
    assert.equal(latest.kind, "boot_error");
    assert.equal(latest.severity, "error");
    assert.match(latest.details, /^could not record the update: \[Errno 5\] Input\/output error x+$/);
    assert.ok(!/[\u0000-\u001f]/.test(latest.details));
    assert.ok(latest.details.length <= 300, "the reason is capped");
  });

  test("Lists an installed update on the workstation but not as a problem", async () => {
    const before = (await issuesOf(orgSessionCookie, "greenwood")).length;
    const res = await callJson("/api/devices/boot-report", {
      ...json({ state: "installed", version: "2.6.0", previous: "2.5.1", at: nowSeconds() + 120 }),
      bearer: deviceToken
    });
    assert.equal(res.data.recorded, true);
    assert.equal((await issuesOf(orgSessionCookie, "greenwood")).length, before);
    const row = await getDatabase(mockEnv)
      .prepare("SELECT image_version, update_state FROM client_devices WHERE client_id = 'PC-01'")
      .first<any>();
    assert.deepEqual({ ...row }, { image_version: "2.6.0", update_state: "installed" });
  });

  test("Shows errors and warnings only to the organization's settings staff", async () => {
    assert.ok([401, 403].includes((await call("/api/workstation-issues?tenant=greenwood")).status));
    const rival = await call("/api/workstation-issues?tenant=greenwood", { cookie: rivalSessionCookie });
    assert.ok([401, 403].includes(rival.status), "another organization is refused");
    const { data: created } = await callJson("/api/tenant/staff?tenant=greenwood", {
      ...json({
        name: "Wes Workstations",
        email: "wes@greenwood.example",
        password: "WesPassword123!",
        role: "operator",
        permissions: ["workstations"]
      }),
      cookie: orgSessionCookie
    });
    assert.equal(created.status, "ok");
    const login = await call("/api/auth/login", json({ email: "wes@greenwood.example", password: "WesPassword123!" }));
    const operatorCookie = (await sessionOf(login));
    assert.equal((await call("/api/workstation-issues?tenant=greenwood", { cookie: operatorCookie })).status, 403);
    await callJson(`/api/tenant/staff/${created.operator.id}?tenant=greenwood`, { method: "DELETE", cookie: orgSessionCookie });
  });

  test("Deletes errors and warnings past their retention", async () => {
    const db = getDatabase(mockEnv);
    const { id: tenantId } = (await callJson("/api/auth/me", { cookie: orgSessionCookie })).data.tenant;
    const old = nowSeconds() - 91 * 86400;
    await db
      .prepare(
        "INSERT INTO workstation_issues (id, tenant_id, client_id, severity, kind, occurred_at, created_at) VALUES ('old-issue', ?, 'PC-01', 'warning', 'boot_fallback', ?, ?)"
      )
      .bind(tenantId, old, old)
      .run();
    assert.equal(await purgeOldWorkstationIssues(db), 1);
    assert.ok((await issuesOf(orgSessionCookie, "greenwood")).length >= 2, "recent issues are kept");
  });

  test("Asks a workstation that has not checked in yet to report again later", async () => {
    const { data } = await callJson("/api/devices/enroll", json({ subdomain: "greenwood", enrollmentKey, clientId: "PC-FRESH" }));
    const res = await call("/api/devices/boot-report", {
      ...json({ state: "installed", version: "2.6.0", previous: "2.5.1", at: nowSeconds() }),
      bearer: data.deviceToken
    });
    assert.equal(res.status, 409);
  });

  // ---------------------------------------------------------- restart reports

  const restartReport = (overrides: Record<string, unknown> = {}) => {
    const endedAt = nowSeconds() - 3600;
    return {
      bootId: "0123456789abcdef0123456789abcdef",
      kind: "unexpected_restart",
      version: "2.5.1",
      startedAt: endedAt - 7200,
      endedAt,
      log: "Oct 11 09:00:01 kiosk kernel: something\nOct 11 09:00:02 kiosk systemd[1]: last words",
      ...overrides
    };
  };

  test("Refuses a restart report without a valid device token", async () => {
    const before = (await issuesOf(orgSessionCookie, "greenwood")).length;
    assert.equal((await call("/api/devices/restart-report?tenant=greenwood", json(restartReport()))).status, 401);
    const forged = await call("/api/devices/restart-report", { ...json(restartReport()), bearer: "f".repeat(64) });
    assert.equal(forged.status, 401);
    assert.equal((await issuesOf(orgSessionCookie, "greenwood")).length, before);
  });

  test("Refuses a malformed restart report", async () => {
    const before = (await issuesOf(orgSessionCookie, "greenwood")).length;
    const now = nowSeconds();
    const bad: unknown[] = [
      [],
      restartReport({ bootId: "../../etc/passwd" }),
      restartReport({ bootId: "0123456789ABCDEF0123456789ABCDEF" }),
      restartReport({ kind: "update_failed" }),
      restartReport({ version: "2.5.1; rm -rf /" }),
      restartReport({ startedAt: "yesterday" }),
      restartReport({ startedAt: now - 600, endedAt: now - 1200 }),
      restartReport({ startedAt: now - 9 * 86400, endedAt: now - 8 * 86400 }),
      restartReport({ endedAt: now + 3600 }),
      restartReport({ log: { lines: [] } })
    ];
    for (const body of bad) {
      const res = await call("/api/devices/restart-report", { ...json(body), bearer: deviceToken });
      assert.equal(res.status, 400, JSON.stringify(body));
    }
    const unreadable = await call("/api/devices/restart-report", { method: "POST", body: "{", bearer: deviceToken });
    assert.equal(unreadable.status, 400);
    assert.equal((await issuesOf(orgSessionCookie, "greenwood")).length, before);
  });

  test("Records a restart once, with its log, in the token's own organization", async () => {
    const report = {
      ...restartReport({ log: "first line\r\nsecond\u0007line\n" + "x".repeat(20000) + "\nlast line" }),
      // Ignored: the token decides the organization and the workstation.
      tenant: "riverside",
      clientId: "PC-EVIL"
    };
    const first = await callJson("/api/devices/restart-report", { ...json(report), bearer: deviceToken });
    assert.equal(first.res.status, 200);
    assert.equal(first.data.recorded, true);
    // The agent re-sends after a lost reply.
    const again = await callJson("/api/devices/restart-report", { ...json(report), bearer: deviceToken });
    assert.equal(again.res.status, 200);
    assert.equal(again.data.recorded, false);

    const restarts = (await issuesOf(orgSessionCookie, "greenwood")).filter((i: any) => i.kind === "unexpected_restart");
    assert.equal(restarts.length, 1);
    const issue: any = restarts[0];
    assert.equal(issue.client_id, "PC-01");
    assert.equal(issue.severity, "warning");
    assert.equal(issue.image_version, "2.5.1");
    assert.equal(issue.occurred_at, report.endedAt);
    assert.equal(issue.has_log, 1);
    assert.equal(issue.report_state, "none", "a restart is never an automatic bug report");
    assert.equal(
      issue.details,
      "Running 2.5.1, it ran for 2 hours and restarted without shutting down: a power cut, a forced power-off, a hang or a crash."
    );
    assert.ok(!("log_text" in issue), "the list does not carry the logs");
    assert.equal((await issuesOf(rivalSessionCookie, "riverside")).filter((i: any) => i.kind === "unexpected_restart").length, 0);

    const { res, data } = await callJson(`/api/workstation-issues/log?tenant=greenwood&id=${issue.id}`, { cookie: orgSessionCookie });
    assert.equal(res.status, 200);
    assert.equal(data.log.length, 16 * 1024, "only the end of the journal is kept");
    assert.ok(data.log.endsWith("\nlast line"));
    assert.ok(!data.log.includes("\r") && !data.log.includes("\u0007"));

    const watchdog = await callJson("/api/devices/restart-report", {
      ...json(restartReport({ bootId: "f".repeat(32), kind: "watchdog_reset", version: null })),
      bearer: deviceToken
    });
    assert.equal(watchdog.data.recorded, true);
    const reset: any = (await issuesOf(orgSessionCookie, "greenwood")).find((i: any) => i.kind === "watchdog_reset");
    assert.equal(reset.severity, "error");
    assert.equal(reset.image_version, null);
    assert.equal(reset.details, "It ran for 2 hours and stopped responding; the hardware watchdog restarted it.");
  });

  test("Shows a restart's log only to the organization's settings staff", async () => {
    const issue: any = (await issuesOf(orgSessionCookie, "greenwood")).find((i: any) => i.kind === "unexpected_restart");
    const path = `/api/workstation-issues/log?tenant=greenwood&id=${issue.id}`;
    assert.ok([401, 403].includes((await call(path)).status));
    const rival = await call(path, { cookie: rivalSessionCookie });
    assert.ok([401, 403].includes(rival.status), "another organization is refused");
    const rivalOwn = await call(`/api/workstation-issues/log?tenant=riverside&id=${issue.id}`, { cookie: rivalSessionCookie });
    assert.equal(rivalOwn.status, 404, "an issue id from another organization is not found in one's own");
    const { data: created } = await callJson("/api/tenant/staff?tenant=greenwood", {
      ...json({
        name: "Lou Logs",
        email: "lou@greenwood.example",
        password: "LouPassword123!",
        role: "operator",
        permissions: ["workstations"]
      }),
      cookie: orgSessionCookie
    });
    assert.equal(created.status, "ok");
    const login = await call("/api/auth/login", json({ email: "lou@greenwood.example", password: "LouPassword123!" }));
    const operatorCookie = (await sessionOf(login));
    assert.equal((await call(path, { cookie: operatorCookie })).status, 403);
    await callJson(`/api/tenant/staff/${created.operator.id}?tenant=greenwood`, { method: "DELETE", cookie: orgSessionCookie });
    assert.equal((await call("/api/workstation-issues/log?tenant=greenwood&id=a%20b", { cookie: orgSessionCookie })).status, 400);
    assert.equal((await call("/api/workstation-issues/log?tenant=greenwood&id=missing", { cookie: orgSessionCookie })).status, 404);
  });

  test("Limits restart reports per workstation per day", async () => {
    const { data } = await callJson("/api/devices/enroll", json({ subdomain: "greenwood", enrollmentKey, clientId: "PC-LOOP" }));
    const token = data.deviceToken;
    assert.equal((await call("/api/telemetry", { ...json({}), bearer: token })).status, 200);
    const fresh = await call("/api/devices/restart-report", { ...json(restartReport({ bootId: "a".repeat(32) })), bearer: data.deviceToken });
    assert.equal(fresh.status, 200);
    for (let n = 1; n < MAX_RESTART_REPORTS_PER_DAY; n++) {
      const bootId = n.toString(16).padStart(32, "b");
      const res = await call("/api/devices/restart-report", { ...json(restartReport({ bootId })), bearer: token });
      assert.equal(res.status, 200, `report ${n}`);
    }
    const over = await call("/api/devices/restart-report", { ...json(restartReport({ bootId: "c".repeat(32) })), bearer: token });
    assert.equal(over.status, 429);
    const unknown = await callJson("/api/devices/enroll", json({ subdomain: "greenwood", enrollmentKey, clientId: "PC-NEW" }));
    const early = await call("/api/devices/restart-report", { ...json(restartReport()), bearer: unknown.data.deviceToken });
    assert.equal(early.status, 409, "a workstation the hub has not written yet is asked to report again later");
  });

  // ---------------------------------------------------------- disk health

  const diskReport = (overrides: Record<string, unknown> = {}) => ({
    disks: [
      {
        device: "nvme0n1",
        model: "Example SSD 256GB",
        serial: "S123",
        state: "warning",
        summary: "Wearing out: 93% of its rated life used.",
        ...overrides
      }
    ]
  });

  test("Refuses a disk health report without a valid device token", async () => {
    const before = (await issuesOf(orgSessionCookie, "greenwood")).length;
    assert.equal((await call("/api/devices/disk-health?tenant=greenwood", json(diskReport()))).status, 401);
    const forged = await call("/api/devices/disk-health", { ...json(diskReport()), bearer: "f".repeat(64) });
    assert.equal(forged.status, 401);
    assert.equal((await issuesOf(orgSessionCookie, "greenwood")).length, before);
  });

  test("Refuses a malformed disk health report", async () => {
    const before = (await issuesOf(orgSessionCookie, "greenwood")).length;
    const bad: unknown[] = [
      [],
      { disks: [] },
      { disks: "nvme0n1" },
      { disks: Array.from({ length: 9 }, () => diskReport().disks[0]) },
      diskReport({ device: "../../etc/passwd" }),
      diskReport({ device: "nvme0n1p1" }),
      diskReport({ state: "ok" }),
      diskReport({ state: "unknown" }),
      diskReport({ summary: "" }),
      diskReport({ summary: { text: "worn" } }),
      diskReport({ model: 42 })
    ];
    for (const body of bad) {
      const res = await call("/api/devices/disk-health", { ...json(body), bearer: deviceToken });
      assert.equal(res.status, 400, JSON.stringify(body));
    }
    const unreadable = await call("/api/devices/disk-health", { method: "POST", body: "{", bearer: deviceToken });
    assert.equal(unreadable.status, 400);
    assert.equal((await issuesOf(orgSessionCookie, "greenwood")).length, before);
  });

  test("Records a problem disk once per state, in the token's own organization", async () => {
    const report = {
      ...diskReport({ model: "Example\u0007 SSD 256GB" }),
      // Ignored: the token decides the organization and the workstation.
      tenant: "riverside",
      clientId: "PC-EVIL"
    };
    const first = await callJson("/api/devices/disk-health", { ...json(report), bearer: deviceToken });
    assert.equal(first.res.status, 200);
    assert.equal(first.data.recorded, 1);
    // The agent sends the same finding after every check.
    const again = await callJson("/api/devices/disk-health", { ...json(report), bearer: deviceToken });
    assert.equal(again.data.recorded, 0);

    let disks = (await issuesOf(orgSessionCookie, "greenwood")).filter((i: any) => i.kind === "disk_health");
    assert.equal(disks.length, 1);
    const issue: any = disks[0];
    assert.equal(issue.client_id, "PC-01");
    assert.equal(issue.severity, "warning");
    assert.equal(issue.report_state, "none", "a worn disk is never an automatic bug report");
    assert.equal(issue.details, "Disk Example SSD 256GB (nvme0n1): Wearing out: 93% of its rated life used. Plan to replace it.");
    assert.equal((await issuesOf(rivalSessionCookie, "riverside")).filter((i: any) => i.kind === "disk_health").length, 0);

    const failing = await callJson("/api/devices/disk-health", {
      ...json(diskReport({ state: "failing", summary: "Failing: its own self-assessment says it is failing." })),
      bearer: deviceToken
    });
    assert.equal(failing.data.recorded, 1, "a disk that gets worse is listed again");
    disks = (await issuesOf(orgSessionCookie, "greenwood")).filter((i: any) => i.kind === "disk_health");
    const error: any = disks.find((i: any) => i.severity === "error");
    assert.equal(
      error.details,
      "Disk Example SSD 256GB (nvme0n1): Failing: its own self-assessment says it is failing. Replace it before it stops working."
    );
  });

  test("Limits disk health issues per workstation per day", async () => {
    const { data } = await callJson("/api/devices/enroll", json({ subdomain: "greenwood", enrollmentKey, clientId: "PC-DISKS" }));
    const token = data.deviceToken;
    const unknown = await call("/api/devices/disk-health", { ...json(diskReport()), bearer: token });
    assert.equal(unknown.status, 409, "a workstation the hub has not written yet is asked to report again later");
    assert.equal((await call("/api/telemetry", { ...json({}), bearer: token })).status, 200);
    for (let n = 0; n < MAX_DISK_REPORTS_PER_DAY; n++) {
      const res = await callJson("/api/devices/disk-health", { ...json(diskReport({ serial: `S${n}` })), bearer: token });
      assert.equal(res.data.recorded, 1, `disk ${n}`);
    }
    const over = await call("/api/devices/disk-health", { ...json(diskReport({ serial: "S-OVER" })), bearer: token });
    assert.equal(over.status, 429);
    const known = await call("/api/devices/disk-health", { ...json(diskReport({ serial: "S0" })), bearer: token });
    assert.equal(known.status, 200, "a finding already listed is still answered");
  });

  const videoReport = (overrides: Record<string, unknown> = {}) => ({
    gpus: [
      {
        vendor: "intel",
        kernelDriver: "i915",
        vaDriver: "Intel iHD driver for Intel(R) Gen Graphics - 23.1.1 ()",
        decode: ["vp9", "h264", "hevc", "av1"],
        encode: ["h264"],
        ...overrides
      }
    ]
  });

  test("Refuses a video decoding report without a valid device token", async () => {
    assert.equal((await call("/api/devices/video-decoding?tenant=greenwood", json(videoReport()))).status, 401);
    const forged = await call("/api/devices/video-decoding", { ...json(videoReport()), bearer: "f".repeat(64) });
    assert.equal(forged.status, 401);
  });

  test("Refuses a malformed video decoding report", async () => {
    const bad: unknown[] = [
      [],
      { gpus: "intel" },
      { gpus: [] },
      { gpus: Array.from({ length: 5 }, () => videoReport().gpus[0]) },
      videoReport({ vendor: "matrox" }),
      videoReport({ kernelDriver: "../i915" }),
      videoReport({ kernelDriver: "x".repeat(41) }),
      videoReport({ decode: ["h264", "realvideo"] }),
      videoReport({ decode: "h264" }),
      videoReport({ encode: [42] }),
      videoReport({ vaDriver: { name: "iHD" } }),
      videoReport({ problem: ["no"] })
    ];
    for (const body of bad) {
      const res = await call("/api/devices/video-decoding", { ...json(body), bearer: deviceToken });
      assert.equal(res.status, 400, JSON.stringify(body));
    }
    const unreadable = await call("/api/devices/video-decoding", { method: "POST", body: "{", bearer: deviceToken });
    assert.equal(unreadable.status, 400);
  });

  test("Keeps the latest video decoding report on the token's own workstation", async () => {
    const { data } = await callJson("/api/devices/enroll", json({ subdomain: "greenwood", enrollmentKey, clientId: "PC-VIDEO" }));
    const token = data.deviceToken;
    const early = await call("/api/devices/video-decoding", { ...json(videoReport()), bearer: token });
    assert.equal(early.status, 409, "a workstation the hub has not written yet is asked to report again later");
    assert.equal((await call("/api/telemetry", { ...json({}), bearer: token })).status, 200);

    const report = {
      ...videoReport({ vaDriver: "Intel\u0007 iHD driver", decode: ["vp9", "h264", "h264"] }),
      // Ignored: the token decides the organization and the workstation.
      tenant: "riverside",
      clientId: "PC-EVIL"
    };
    const kept = await callJson("/api/devices/video-decoding", { ...json(report), bearer: token });
    assert.equal(kept.res.status, 200);
    let clients = (await callJson("/api/clients?tenant=greenwood", { cookie: orgSessionCookie })).data.clients;
    const video = clients["PC-VIDEO"].videoDecoding;
    assert.equal(video.gpus.length, 1);
    assert.deepEqual(video.gpus[0].decode, ["h264", "vp9"], "codecs are listed once, in a fixed order");
    assert.equal(video.gpus[0].vaDriver, "Intel iHD driver");
    assert.equal(video.gpus[0].kernelDriver, "i915");
    assert.ok(video.reportedAt > 0);
    assert.equal(clients["PC-EVIL"], undefined);
    const rival = (await callJson("/api/clients?tenant=riverside", { cookie: rivalSessionCookie })).data.clients;
    assert.ok(Object.values(rival).every((client: any) => !client.videoDecoding), "another organization sees none of it");

    // An NVIDIA card: no driver, so the next start says so and replaces the report.
    const nvidia = { gpus: [{ vendor: "nvidia", kernelDriver: "nouveau", vaDriver: "", decode: [], encode: [], problem: "vainfo found no VA-API driver" }] };
    assert.equal((await call("/api/devices/video-decoding", { ...json(nvidia), bearer: token })).status, 200);
    clients = (await callJson("/api/clients?tenant=greenwood", { cookie: orgSessionCookie })).data.clients;
    assert.deepEqual(clients["PC-VIDEO"].videoDecoding.gpus, nvidia.gpus);

    const none = { gpus: [], problem: "No GPU render device (/dev/dri/renderD*)." };
    assert.equal((await call("/api/devices/video-decoding", { ...json(none), bearer: token })).status, 200);
    clients = (await callJson("/api/clients?tenant=greenwood", { cookie: orgSessionCookie })).data.clients;
    assert.equal(clients["PC-VIDEO"].videoDecoding.problem, none.problem);
    assert.equal(clients["PC-01"].videoDecoding, undefined, "a workstation that never reported shows nothing");
  });

  const hardwareReport = (overrides: Record<string, unknown> = {}) => ({
    vendor: "LENOVO",
    model: "ThinkCentre M720q",
    cpu: "Intel(R) Core(TM) i5-8500T CPU @ 2.10GHz",
    cores: 6,
    memoryMb: 7851,
    bootMode: "uefi",
    keyboard: true,
    touch: false,
    macs: ["8c:16:45:aa:bb:cc"],
    ...overrides
  });

  test("Refuses a hardware or usage report without a valid device token", async () => {
    for (const path of ["/api/devices/hardware", "/api/devices/usage"]) {
      assert.equal((await call(`${path}?tenant=greenwood`, json(hardwareReport()))).status, 401, path);
      assert.equal((await call(path, { ...json(hardwareReport()), bearer: "f".repeat(64) })).status, 401, path);
    }
  });

  test("Refuses a malformed hardware report", async () => {
    const bad: unknown[] = [
      [],
      "LENOVO",
      hardwareReport({ bootMode: "efi" }),
      hardwareReport({ cores: 0 }),
      hardwareReport({ cores: 2.5 }),
      hardwareReport({ memoryMb: "8 GB" }),
      hardwareReport({ memoryMb: 10 }),
      hardwareReport({ vendor: { name: "Dell" } }),
      hardwareReport({ keyboard: "yes" }),
      hardwareReport({ macs: "8c:16:45:aa:bb:cc" }),
      hardwareReport({ macs: ["8c-16-45-aa-bb-cc"] }),
      hardwareReport({ macs: Array.from({ length: 9 }, (_, i) => `02:00:00:00:00:0${i}`) })
    ];
    for (const body of bad) {
      const res = await call("/api/devices/hardware", { ...json(body), bearer: deviceToken });
      assert.equal(res.status, 400, JSON.stringify(body));
    }
    assert.equal((await call("/api/devices/hardware", { method: "POST", body: "{", bearer: deviceToken })).status, 400);
  });

  test("Keeps the latest hardware report on the token's own workstation", async () => {
    const { data } = await callJson("/api/devices/enroll", json({ subdomain: "greenwood", enrollmentKey, clientId: "PC-HARDWARE" }));
    const token = data.deviceToken;
    assert.equal((await call("/api/devices/hardware", { ...json(hardwareReport()), bearer: token })).status, 409);
    assert.equal((await call("/api/telemetry", { ...json({}), bearer: token })).status, 200);
    const report = {
      ...hardwareReport({
        vendor: "To Be Filled By O.E.M.",
        model: "Opti\u0007Plex  7050",
        macs: ["8C:16:45:AA:BB:CC", "8c:16:45:aa:bb:cc", "01:00:5e:00:00:01", "00:00:00:00:00:00"]
      }),
      tenant: "riverside",
      clientId: "PC-EVIL"
    };
    assert.equal((await call("/api/devices/hardware", { ...json(report), bearer: token })).status, 200);
    const clients = (await callJson("/api/clients?tenant=greenwood", { cookie: orgSessionCookie })).data.clients;
    const hardware = clients["PC-HARDWARE"].hardware;
    assert.equal(hardware.vendor, "", "a firmware placeholder names no maker");
    assert.equal(hardware.model, "Opti Plex 7050");
    assert.deepEqual(hardware.macs, ["8c:16:45:aa:bb:cc"], "one wakeable address, once");
    assert.ok(hardware.reportedAt > 0);
    assert.equal(clients["PC-EVIL"], undefined);
    const rival = (await callJson("/api/clients?tenant=riverside", { cookie: rivalSessionCookie })).data.clients;
    assert.ok(Object.values(rival).every((client: any) => !client.hardware), "another organization sees none of it");
  });

  const today = () => new Date().toISOString().slice(0, 10);
  const usageReport = (overrides: Record<string, unknown> = {}) => ({
    days: [
      {
        day: today(),
        onSeconds: 900,
        activeSeconds: 600,
        sessions: 1,
        sites: [
          { domain: "docs.example.org", seconds: 400, visits: 2 },
          { domain: "127.0.0.1", seconds: 100, visits: 1 }
        ],
        ...overrides
      }
    ]
  });

  test("Refuses a malformed usage report", async () => {
    const old = new Date(Date.now() - 20 * 86_400_000).toISOString().slice(0, 10);
    const future = new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10);
    const bad: unknown[] = [
      [],
      { days: [] },
      { days: "today" },
      usageReport({ day: "2026-02-30" }),
      usageReport({ day: old }),
      usageReport({ day: future }),
      usageReport({ onSeconds: -1 }),
      usageReport({ onSeconds: 200_000 }),
      usageReport({ sessions: 1.5 }),
      usageReport({ sites: [{ domain: 7, seconds: 1, visits: 1 }] }),
      usageReport({ sites: Array.from({ length: 101 }, (_, i) => ({ domain: `s${i}.example.org`, seconds: 1, visits: 1 })) }),
      { days: [usageReport().days[0], usageReport().days[0]] }
    ];
    for (const body of bad) {
      const res = await call("/api/devices/usage", { ...json(body), bearer: deviceToken });
      assert.equal(res.status, 400, JSON.stringify(body));
    }
  });

  test("Adds usage reports up for the organization's Usage reports and nobody else's", async () => {
    const { data } = await callJson("/api/devices/enroll", json({ subdomain: "greenwood", enrollmentKey, clientId: "PC-USAGE" }));
    const token = data.deviceToken;
    for (let n = 0; n < 2; n++) {
      assert.equal((await call("/api/devices/usage", { ...json({ ...usageReport(), clientId: "PC-EVIL" }), bearer: token })).status, 200);
    }
    const report = (await callJson("/api/usage?tenant=greenwood&days=7", { cookie: orgSessionCookie })).data;
    const mine = report.workstations.find((w: any) => w.clientId === "PC-USAGE");
    assert.deepEqual(
      { on: mine.onSeconds, active: mine.activeSeconds, sessions: mine.sessions },
      { on: 1800, active: 1200, sessions: 2 },
      "the counts are added"
    );
    assert.ok(!report.workstations.some((w: any) => w.clientId === "PC-EVIL"));
    assert.deepEqual(report.sites.find((s: any) => s.domain === "docs.example.org"), { domain: "docs.example.org", activeSeconds: 800, visits: 4 });
    assert.ok(!report.sites.some((s: any) => s.domain === "127.0.0.1"), "an IP address is no site");
    assert.equal(report.recordSites, true, "sites are recorded by default");
    const rival = (await callJson("/api/usage?tenant=riverside&days=7", { cookie: rivalSessionCookie })).data;
    assert.ok(!rival.workstations.some((w: any) => w.clientId === "PC-USAGE"), "another organization sees none of it");

    // Turned off: the hub tells workstations, and sites sent anyway are not kept.
    const off = await callJson("/api/usage/settings?tenant=greenwood", { ...json({ recordSites: false }), cookie: orgSessionCookie });
    assert.equal(off.data.recordSites, false);
    assert.equal((await call("/api/devices/usage", { ...json(usageReport()), bearer: token })).status, 200);
    let after = (await callJson("/api/usage?tenant=greenwood&days=7", { cookie: orgSessionCookie })).data;
    assert.equal(after.recordSites, false);
    assert.equal(after.sites.find((s: any) => s.domain === "docs.example.org").visits, 4);
    const deleted = await callJson("/api/usage/sites/delete?tenant=greenwood", { ...json({}), cookie: orgSessionCookie });
    assert.ok(deleted.data.deleted >= 1);
    after = (await callJson("/api/usage?tenant=greenwood&days=7", { cookie: orgSessionCookie })).data;
    assert.deepEqual(after.sites, []);
    assert.ok(after.workstations.some((w: any) => w.clientId === "PC-USAGE"), "time on and in use stays");
    await callJson("/api/usage/settings?tenant=greenwood", { ...json({ recordSites: true }), cookie: orgSessionCookie });
  });

  test("Usage reports are for the organization's settings staff only", async () => {
    for (const [path, init] of [
      ["/api/usage?tenant=greenwood", {}],
      ["/api/usage/settings?tenant=greenwood", json({ recordSites: false })],
      ["/api/usage/sites/delete?tenant=greenwood", json({})]
    ] as const) {
      assert.ok([401, 403].includes((await call(path, init)).status), `${path}: anonymous`);
      assert.ok([401, 403].includes((await call(path, { ...init, cookie: rivalSessionCookie })).status), `${path}: another organization`);
    }
    for (const path of ["/api/usage/settings?tenant=greenwood", "/api/usage/sites/delete?tenant=greenwood"]) {
      const crossSite = await call(path, { ...json({ recordSites: false }), cookie: orgSessionCookie, headers: { Origin: "https://evil.example" } });
      assert.equal(crossSite.status, 403, `${path}: cross-site`);
    }
    for (const days of ["0", "400", "x", "2.5"]) {
      assert.equal((await call(`/api/usage?tenant=greenwood&days=${days}`, { cookie: orgSessionCookie })).status, 400, days);
    }
    assert.equal((await call("/api/usage/settings?tenant=greenwood", { ...json({ recordSites: "no" }), cookie: orgSessionCookie })).status, 400);
    const { data: created } = await callJson("/api/tenant/staff?tenant=greenwood", {
      ...json({ name: "Uma Usage", email: "uma@greenwood.example", password: "UmaPassword123!", role: "operator", permissions: ["workstations"] }),
      cookie: orgSessionCookie
    });
    const operatorCookie = await sessionOf(await call("/api/auth/login", json({ email: "uma@greenwood.example", password: "UmaPassword123!" })));
    assert.equal((await call("/api/usage?tenant=greenwood", { cookie: operatorCookie })).status, 403);
    await callJson(`/api/tenant/staff/${created.operator.id}?tenant=greenwood`, { method: "DELETE", cookie: orgSessionCookie });
    // The platform's totals are the platform's administrators' alone.
    assert.ok([401, 403].includes((await call("/api/super/usage")).status));
    assert.ok([401, 403].includes((await call("/api/super/usage", { cookie: orgSessionCookie })).status));
    assert.equal((await call("/api/super/usage?days=0", { cookie: superSessionCookie })).status, 400);
    const platform = await callJson("/api/super/usage?days=30", { cookie: superSessionCookie });
    assert.equal(platform.res.status, 200);
    assert.ok(Array.isArray(platform.data.days) && Array.isArray(platform.data.hardware.models));
    assert.ok(!JSON.stringify(platform.data).includes("greenwood"), "nothing in it names an organization");
  });

  test("The platform's totals and the hardware list name no organization and need three of them", async () => {
    const db = createLocalD1Database();
    await initSchema(db);
    const owner = await createUser(db, { email: "owner@example.com", password: "OwnerPassword123!", name: "Owner" }, passwordPepper(mockEnv));
    const tenants = [];
    for (const name of ["alpha", "bravo", "charlie", "web-demo"]) {
      tenants.push(await createTenant(db, { userId: owner.id, name, subdomain: name, status: "active" }));
    }
    const day = today();
    const now = Math.floor(Date.now() / 1000);
    for (const [index, tenant] of tenants.entries()) {
      await db
        .prepare("INSERT INTO client_devices (id, tenant_id, client_id, last_seen, created_at, updated_at, hardware, hardware_at) VALUES (?, ?, 'PC-1', ?, ?, ?, ?, ?)")
        .bind(`d${index}`, tenant.id, now, now, now, JSON.stringify(hardwareReport({ vendor: index ? "Lenovo" : "LENOVO", touch: index === 1, memoryMb: 4096 * (index + 1) })), now)
        .run();
      await recordUsage(db, tenant.id, "PC-1", [{ day, onSeconds: 3600, activeSeconds: 1800, sessions: 2, sites: [{ domain: "shared.example.org", seconds: 60, visits: 1 }, { domain: `${tenant.subdomain}.example.org`, seconds: 60, visits: 1 }] }], true);
    }
    // Only two organizations run this one.
    await db
      .prepare("INSERT INTO client_devices (id, tenant_id, client_id, last_seen, created_at, updated_at, hardware, hardware_at) VALUES ('rare', ?, 'PC-2', ?, ?, ?, ?, ?)")
      .bind(tenants[0].id, now, now, now, JSON.stringify(hardwareReport({ vendor: "Acme", model: "Rare 1" })), now)
      .run();

    await rollUpPlatformUsage(db);
    const usage = await platformUsage(db, { from: day, to: day });
    assert.deepEqual(usage.days.map((d) => ({ o: d.organizations, w: d.workstations, s: d.sessions })), [{ o: 3, w: 3, s: 6 }], "the demo is left out");
    assert.deepEqual(usage.sites.map((s) => s.domain), ["shared.example.org"], "a site three organizations visited, and no other");

    assert.equal(await rebuildHardwareModels(db, now), 2);
    const models = await listHardwareModels(db);
    const thinkcentre = models.find((m) => m.model === "ThinkCentre M720q")!;
    assert.deepEqual(
      { vendor: thinkcentre.vendor, o: thinkcentre.organizations, w: thinkcentre.workstations, touch: thinkcentre.touch, uefi: thinkcentre.uefi, mem: thinkcentre.minMemoryMb },
      { vendor: "Lenovo", o: 3, w: 3, touch: 1, uefi: 3, mem: 4096 },
      "one maker whatever the case, the spelling most report, the demo left out"
    );
    assert.deepEqual((await listPublicHardwareModels(db)).map((m) => m.model), ["ThinkCentre M720q"]);
  });

  test("The public hardware list shows only what enough organizations run", async () => {
    const page = await (await call("/hardware")).text();
    assert.ok(page.includes("Hardware <span>organizations run it on</span>"));
    assert.ok(!/Tested on|Verified Hardware/.test(page));
    assert.ok((await (await call("/specs")).text()).includes('href="/hardware"'));
  });

  test("Deletes usage past its retention", async () => {
    const db = createLocalD1Database();
    await initSchema(db);
    const owner = await createUser(db, { email: "keep@example.com", password: "OwnerPassword123!", name: "Owner" }, passwordPepper(mockEnv));
    const tenant = await createTenant(db, { userId: owner.id, name: "Keep", subdomain: "keep", status: "active" });
    const old = new Date(Date.now() - (USAGE_RETENTION_DAYS + 2) * 86_400_000).toISOString().slice(0, 10);
    await db.prepare("INSERT INTO usage_daily (tenant_id, client_id, day, on_seconds) VALUES (?, 'PC', ?, 60)").bind(tenant.id, old).run();
    await db.prepare("INSERT INTO usage_daily (tenant_id, client_id, day, on_seconds) VALUES (?, 'PC', ?, 60)").bind(tenant.id, today()).run();
    assert.equal(await purgeOldUsage(db), 1);
  });

  test("Clears restart logs past their retention and keeps the issue", async () => {
    const db = getDatabase(mockEnv);
    const { id: tenantId } = (await callJson("/api/auth/me", { cookie: orgSessionCookie })).data.tenant;
    const old = nowSeconds() - (RESTART_LOG_RETENTION_DAYS + 1) * 86400;
    await db
      .prepare(
        "INSERT INTO workstation_issues (id, tenant_id, client_id, severity, kind, occurred_at, created_at, log_text) VALUES ('old-restart', ?, 'PC-01', 'warning', 'unexpected_restart', ?, ?, 'old log')"
      )
      .bind(tenantId, old, old)
      .run();
    await purgeOldWorkstationIssues(db);
    const { data } = await callJson("/api/workstation-issues/log?tenant=greenwood&id=old-restart", { cookie: orgSessionCookie });
    assert.equal(data.log, null);
    const recent: any = (await issuesOf(orgSessionCookie, "greenwood")).find((i: any) => i.kind === "unexpected_restart" && i.id !== "old-restart");
    assert.equal(recent.has_log, 1, "a recent restart keeps its log");
    await db.prepare("DELETE FROM workstation_issues WHERE id = 'old-restart'").run();
  });

  // ---------------------------------------------------------- bug reports

  /** A stand-in for Workers AI: answers in the Responses API shape gpt-oss uses. */
  const fakeAi = (decide: (input: any) => unknown) => {
    const ai = {
      calls: [] as any[],
      async run(model: string, input: Record<string, unknown>) {
        assert.equal(model, BUG_REPORT_AI_MODEL);
        assert.deepEqual(input.reasoning, { effort: "high" });
        ai.calls.push(input);
        const userTurn = (input.input as any[]).find((m) => m.role === "user");
        const answer = decide(JSON.parse(userTurn.content));
        return {
          output: [
            { type: "reasoning", content: [{ type: "reasoning_text", text: "thinking" }] },
            { type: "message", content: [{ type: "output_text", text: typeof answer === "string" ? answer : JSON.stringify(answer) }] }
          ]
        };
      }
    };
    return ai;
  };
  /** A stand-in for the GitHub REST API: issues, comments, issue state and timelines. */
  let githubIssueCount = 100;
  const githubStates = new Map<number, { issue: any; timeline: any[] }>();
  const fakeGithub = (opts: { failWrites?: number } = {}) => {
    const writes: { url: string; body: any }[] = [];
    const states = githubStates;
    const impl = (async (url: string, init: RequestInit) => {
      const path = new URL(url).pathname;
      const auth = new Headers(init.headers).get("Authorization");
      assert.equal(auth, "Bearer github_pat_test");
      if (init.method === "POST") {
        if (opts.failWrites) return new Response("Bad credentials", { status: opts.failWrites });
        const body = JSON.parse(String(init.body));
        writes.push({ url: path, body });
        if (path === "/repos/akbhoi/labkiosk/issues") {
          const number = ++githubIssueCount;
          return new Response(JSON.stringify({ number, html_url: `https://github.com/akbhoi/labkiosk/issues/${number}` }), { status: 201 });
        }
        if (/^\/repos\/akbhoi\/labkiosk\/issues\/\d+\/comments$/.test(path)) return new Response("{}", { status: 201 });
        return new Response("not found", { status: 404 });
      }
      const m = path.match(/^\/repos\/akbhoi\/labkiosk\/issues\/(\d+)(\/timeline)?$/);
      if (!m) return new Response("not found", { status: 404 });
      const state = states.get(Number(m[1])) || { issue: { state: "open", assignees: [], labels: [] }, timeline: [] };
      return new Response(JSON.stringify(m[2] ? state.timeline : state.issue), { status: 200 });
    }) as unknown as typeof fetch;
    return { impl, writes, states };
  };
  const bugEnv = (ai: Env["AI"]): Env => ({
    ...mockEnv,
    AI: ai,
    GITHUB_ISSUES_TOKEN: "github_pat_test",
    GITHUB_ISSUES_REPO: "akbhoi/labkiosk"
  });
  const issueRows = async (clientId: string) =>
    (
      await getDatabase(mockEnv)
        .prepare("SELECT report_state, report_match, bug_signature FROM workstation_issues WHERE client_id = ? ORDER BY occurred_at")
        .bind(clientId)
        .all<{ report_state: string; report_match: string | null; bug_signature: string | null }>()
    ).results;
  const runBugs = (ai: Env["AI"], github: ReturnType<typeof fakeGithub>) =>
    processBugReports(getDatabase(mockEnv), bugEnv(ai), nowSeconds(), github.impl);
  let bugToken = "";
  let bugClock = 0;
  /** Boot reports from PC-BUG, each a boot apart. */
  const bugReport = (body: Record<string, unknown>) => {
    bugClock += 600;
    return call("/api/devices/boot-report", { ...json({ version: "2.5.1", ...body, at: bugClock }), bearer: bugToken });
  };

  test("Masks addresses, host names and identifiers before a problem leaves the platform", () => {
    const masked = redactProblemText(
      "could not reach https://files.greenwood.example/img?k=1 from 10.0.4.17 or fe80::1c2b:3aff:fe4d:12 " +
        "for ops@greenwood.example on pc01.lab.greenwood.example, disk 3f2a9c1e-55aa-4c3e-9e1d-0123456789ab, " +
        "key 0123456789abcdef0123; writing /boot/grub/grubenv for 2.6.0-rc.1"
    );
    for (const leak of ["greenwood", "10.0.4.17", "fe80", "3f2a9c1e", "0123456789abcdef", "ops@"]) {
      assert.ok(!masked.includes(leak), `${leak} is masked in: ${masked}`);
    }
    assert.match(masked, /<url> from <ip> or <ip> for <email> on <host>, disk <uuid>, key <hex>;/);
    assert.ok(masked.includes("/boot/grub/grubenv") && masked.includes("2.6.0-rc.1"), "paths and versions stay");
  });

  test("Writes the AI's summary into an issue as inert text, and the facts in a fence nothing closes", () => {
    const facts = { kind: "boot_error", imageVersion: "2.5.1", problem: "broke ~~~ here\n# not a heading", signature: "a".repeat(64) };
    const body = issueBody(
      facts,
      { title: "t", summary: "Ping @akbhoi, see [this](https://evil.example) ![x](https://evil.example/p.png) <img src=x> #1" },
      "ai"
    );
    const summary = body.split("\n### Report")[0];
    assert.ok(!/(^|[^\\])\[/.test(summary) && !/(^|[^\\])</.test(summary), "no live links or HTML");
    assert.ok(summary.includes("@​akbhoi"), "no mention");
    assert.ok(summary.includes("\\#1"), "no issue reference");
    assert.ok(body.includes("~~~~text\nbroke ~~~ here"), "the fence is longer than any run inside it");
    assert.ok(body.includes("drafted by Workers AI"));
  });

  test("Reads the text of every reply shape Workers AI documents, and refuses anything else", () => {
    assert.equal(modelText({ output: [{ type: "reasoning" }, { type: "message", content: [{ type: "output_text", text: "a" }] }] }), "a");
    assert.equal(modelText({ response: "b" }), "b");
    assert.equal(modelText({ output_text: "c" }), "c");
    assert.equal(modelText({ choices: [{ message: { content: "d" } }] }), "d");
    assert.throws(() => modelText({ output: [{ type: "reasoning" }] }), /no text/);
    assert.throws(() => modelText(null), /no text/);
  });

  test("Reads an issue's status from GitHub: open, in progress, PR created, resolved, closed", async () => {
    const github = fakeGithub();
    const status = (n: number) => readIssueStatus("akbhoi/labkiosk", "github_pat_test", n, github.impl);
    github.states.set(1, { issue: { state: "open", assignees: [], labels: [] }, timeline: [] });
    github.states.set(2, { issue: { state: "open", assignees: [{ login: "dev" }], labels: [] }, timeline: [] });
    github.states.set(3, { issue: { state: "open", assignees: [], labels: [{ name: "In Progress" }] }, timeline: [] });
    github.states.set(4, {
      issue: { state: "open", assignees: [{ login: "dev" }], labels: [] },
      timeline: [
        { event: "cross-referenced", source: { issue: { pull_request: {}, html_url: "https://github.com/someone/else/pull/9" } } },
        { event: "cross-referenced", source: { issue: { pull_request: {}, html_url: "https://github.com/akbhoi/labkiosk/pull/7" } } }
      ]
    });
    github.states.set(5, { issue: { state: "closed", state_reason: "completed" }, timeline: [] });
    github.states.set(6, { issue: { state: "closed", state_reason: "not_planned" }, timeline: [] });
    assert.deepEqual(await status(1), { status: "open", prUrl: null });
    assert.deepEqual(await status(2), { status: "in_progress", prUrl: null });
    assert.deepEqual(await status(3), { status: "in_progress", prUrl: null });
    assert.deepEqual(await status(4), { status: "pr_open", prUrl: "https://github.com/akbhoi/labkiosk/pull/7" }, "only this repository's pull requests count");
    assert.deepEqual(await status(5), { status: "resolved", prUrl: null });
    assert.deepEqual(await status(6), { status: "closed", prUrl: null });
  });

  test("Lets only the organization's settings staff turn bug reports on, only under the current terms, and only when the platform has them set up", async () => {
    const on = { enabled: true, acceptTerms: BUG_REPORT_TERMS_VERSION };
    assert.ok([401, 403].includes((await call("/api/settings/bug-reports?tenant=greenwood", json(on))).status));
    const rival = await call("/api/settings/bug-reports?tenant=greenwood", { ...json(on), cookie: rivalSessionCookie });
    assert.ok([401, 403].includes(rival.status), "another organization is refused");
    for (const enabled of ["yes", 1, null]) {
      const res = await call("/api/settings/bug-reports?tenant=greenwood", { ...json({ enabled }), cookie: orgSessionCookie });
      assert.equal(res.status, 400, JSON.stringify(enabled));
    }
    // Fail closed: no AI binding, token or repository on this platform.
    const unconfigured = await callJson("/api/settings/bug-reports?tenant=greenwood", { ...json(on), cookie: orgSessionCookie });
    assert.equal(unconfigured.res.status, 409);
    const { data: listed } = await callJson("/api/workstation-issues?tenant=greenwood", { cookie: orgSessionCookie });
    assert.deepEqual(listed.bugReports, {
      enabled: false,
      available: false,
      repository: null,
      termsVersion: BUG_REPORT_TERMS_VERSION,
      acceptedTermsVersion: null,
      termsAcceptedAt: null
    });

    const env = bugEnv(fakeAi(() => ({})));
    const post = (body: unknown) =>
      worker.fetch(request("/api/settings/bug-reports?tenant=greenwood", { ...json(body), cookie: orgSessionCookie }), env);
    assert.equal((await post({ enabled: true })).status, 400, "turning it on without accepting the terms is refused");
    assert.equal((await post({ enabled: true, acceptTerms: "2000-01-01" })).status, 400, "an old version of the terms is refused");
    assert.equal((await post(on)).status, 200);
    const shown = (await (await worker.fetch(request("/api/workstation-issues?tenant=greenwood", { cookie: orgSessionCookie }), env)).json()) as any;
    assert.equal(shown.bugReports.enabled, true);
    assert.equal(shown.bugReports.repository, "akbhoi/labkiosk");
    assert.equal(shown.bugReports.acceptedTermsVersion, BUG_REPORT_TERMS_VERSION);
    assert.ok(Math.abs(shown.bugReports.termsAcceptedAt - nowSeconds()) < 60);
    const { data: audit } = await callJson("/api/audit-logs?tenant=greenwood&limit=200", { cookie: orgSessionCookie });
    assert.ok(
      audit.logs.some((e: { action: string; details: string }) => e.action === "settings.bug_reports" && e.details.includes(BUG_REPORT_TERMS_VERSION)),
      "the audit log records which terms were accepted"
    );
  });

  test("Serves the Automatic Bug Report Terms publicly, naming the repository", async () => {
    const res = await worker.fetch(request("/terms/bug-reports"), bugEnv(fakeAi(() => ({}))));
    assert.equal(res.status, 200);
    const html = await res.text();
    assert.ok(html.includes(`Version ${BUG_REPORT_TERMS_VERSION}`));
    assert.ok(html.includes('href="https://github.com/akbhoi/labkiosk"'));
    assert.ok(!/<script/i.test(html));
    const unconfigured = await (await call("/terms/bug-reports")).text();
    assert.ok(unconfigured.includes("the GitHub repository named in Settings"));
  });

  test("Files a new problem once and links its repeats, without names or addresses", async () => {
    const { data } = await callJson("/api/devices/enroll", json({ subdomain: "greenwood", enrollmentKey, clientId: "PC-BUG" }));
    bugToken = data.deviceToken;
    assert.equal((await call("/api/telemetry", { ...json({}), bearer: bugToken })).status, 200);
    bugClock = nowSeconds() - 3 * 86400;
    const error = (host: string) => bugReport({ state: "error", error: `could not record the update: ${host} 10.1.2.3 refused` });
    assert.equal((await error("boot.greenwood.example")).status, 200);
    // The same problem on another host masks to the same signature.
    assert.equal((await error("nas.riverside.example")).status, 200);
    assert.deepEqual((await issueRows("PC-BUG")).map((r) => r.report_state), ["pending", "pending"]);

    const ai = fakeAi((input) => {
      assert.deepEqual(input.existingReports, [], "nothing of this kind is filed yet");
      assert.equal(input.newProblem.problem, "could not record the update: <host> <ip> refused");
      return 'Done: {"decision": "new", "title": "Boot record could not be written", "summary": "The workstation could not record the outcome of its update. Look at the boot partition first."}';
    });
    const github = fakeGithub();
    // An unconfigured platform does nothing at all.
    assert.deepEqual(await processBugReports(getDatabase(mockEnv), mockEnv, nowSeconds(), github.impl), { filed: 0, matched: 0, linked: 0, refreshed: 0 });
    assert.deepEqual(await runBugs(ai, github), { filed: 1, matched: 0, linked: 1, refreshed: 1 });
    assert.equal(ai.calls.length, 1, "a repeat of a filed signature needs no model");
    assert.equal(github.writes.length, 1);
    const [filed] = github.writes;
    assert.equal(filed.url, "/repos/akbhoi/labkiosk/issues");
    assert.equal(filed.body.title, "[Workstation] Boot record could not be written");
    const sent = JSON.stringify(filed.body);
    for (const leak of ["PC-BUG", "greenwood", "Greenwood", "riverside", "10.1.2.3"]) {
      assert.ok(!sent.includes(leak), `${leak} must not leave the platform`);
    }
    const rows = await issueRows("PC-BUG");
    assert.deepEqual(rows.map((r) => [r.report_state, r.report_match]), [["sent", "new"], ["sent", "existing"]]);
    const listed = (await issuesOf(orgSessionCookie, "greenwood")) as any[];
    const mine = listed.filter((i) => i.client_id === "PC-BUG");
    assert.ok(mine.every((i) => i.issue_url === "https://github.com/akbhoi/labkiosk/issues/101" && i.issue_number === 101 && i.report_status === "open"));
  });

  test("Matches a variant to an open report with a reasoning model, and refuses a match it was not shown", async () => {
    assert.equal((await bugReport({ state: "error", error: "could not record the update: grubenv rename refused" })).status, 200);
    const github = fakeGithub();
    // A match to an issue the model was not shown is refused; the problem waits.
    const confused = fakeAi(() => ({ decision: "existing", issue: 999 }));
    assert.deepEqual(await runBugs(confused, github), { filed: 0, matched: 0, linked: 0, refreshed: 1 });
    assert.equal((await issueRows("PC-BUG")).at(-1)!.report_state, "pending");
    // With open reports to compare against, a model failure does not file a possible duplicate.
    const down = { async run() { throw new Error("model unavailable"); } };
    assert.deepEqual(await runBugs(down, github), { filed: 0, matched: 0, linked: 0, refreshed: 1 });
    assert.equal(github.writes.length, 0);

    const ai = fakeAi((input) => {
      assert.deepEqual(input.existingReports.map((r: any) => [r.issue, r.title, r.status]), [[101, "Boot record could not be written", "open"]]);
      // Written as a string, as a model may.
      return { decision: "existing", issue: "101" };
    });
    assert.deepEqual(await runBugs(ai, github), { filed: 0, matched: 1, linked: 0, refreshed: 1 });
    assert.equal(github.writes.length, 1);
    assert.equal(github.writes[0].url, "/repos/akbhoi/labkiosk/issues/101/comments");
    assert.ok(github.writes[0].body.body.includes("grubenv rename refused"));
    const last = (await issueRows("PC-BUG")).at(-1)!;
    assert.deepEqual([last.report_state, last.report_match], ["sent", "existing"]);
  });

  test("Shows each report's progress on GitHub: PR created, then resolved", async () => {
    assert.equal((await bugReport({ state: "failed", previous: "2.5.0", version: "2.5.1" })).status, 200);
    const github = fakeGithub();
    // No open report of this kind and no model: filed from the template.
    const down = { async run() { throw new Error("model unavailable"); } };
    assert.deepEqual(await runBugs(down, github), { filed: 1, matched: 0, linked: 0, refreshed: 2 });
    assert.equal(github.writes[0].body.title, "[Workstation] System update failed its health check (2.5.1)");
    assert.ok(!github.writes[0].body.body.includes("drafted by Workers AI"), "a template report does not claim an AI summary");

    github.states.set(101, {
      issue: { state: "open", assignees: [], labels: [] },
      timeline: [{ event: "cross-referenced", source: { issue: { pull_request: {}, html_url: "https://github.com/akbhoi/labkiosk/pull/42" } } }]
    });
    github.states.set(102, { issue: { state: "closed", state_reason: "completed" }, timeline: [] });
    assert.equal((await runBugs(fakeAi(() => ({})), github)).refreshed, 2);
    const listed = ((await issuesOf(orgSessionCookie, "greenwood")) as any[]).filter((i) => i.client_id === "PC-BUG");
    const byIssue = (n: number) => listed.filter((i) => i.issue_number === n);
    assert.equal(byIssue(101).length, 3, "every problem on issue 101 shares its status");
    assert.ok(byIssue(101).every((i) => i.report_status === "pr_open" && i.pr_url === "https://github.com/akbhoi/labkiosk/pull/42"));
    assert.deepEqual(byIssue(102).map((i) => [i.report_status, i.report_match]), [["resolved", "new"]]);
  });

  test("Sends nothing under terms the organization has not accepted, and keeps it waiting when GitHub refuses", async () => {
    const db = getDatabase(mockEnv);
    const { id: tenantId } = (await callJson("/api/auth/me", { cookie: orgSessionCookie })).data.tenant;
    await db.prepare("UPDATE tenants SET bug_reports_terms_version = '2000-01-01' WHERE id = ?").bind(tenantId).run();
    assert.equal((await bugReport({ state: "error", error: "disk full while writing grubenv" })).status, 200);
    const github = fakeGithub();
    const ai = fakeAi(() => ({ decision: "new", title: "Disk full while writing grubenv", summary: "The boot environment could not be written because the disk was full." }));
    assert.equal((await runBugs(ai, github)).filed, 0, "older terms: nothing is sent");
    assert.equal(ai.calls.length, 0);
    assert.equal((await issueRows("PC-BUG")).at(-1)!.report_state, "pending");

    await db.prepare("UPDATE tenants SET bug_reports_terms_version = ? WHERE id = ?").bind(BUG_REPORT_TERMS_VERSION, tenantId).run();
    const refusing = fakeGithub({ failWrites: 401 });
    assert.equal((await runBugs(ai, refusing)).filed, 0);
    assert.equal((await issueRows("PC-BUG")).at(-1)!.report_state, "pending", "GitHub refused: try again next run");
    assert.equal((await runBugs(ai, github)).filed, 1);
  });

  test("Sends nothing for an organization that has opted out", async () => {
    assert.equal((await bugReport({ state: "fallback" })).status, 200);
    assert.equal((await issueRows("PC-BUG")).at(-1)!.report_state, "pending");

    const off = await callJson("/api/settings/bug-reports?tenant=greenwood", { ...json({ enabled: false }), cookie: orgSessionCookie });
    assert.equal(off.res.status, 200, "turning it off works even where the platform is not set up");
    assert.equal((await issueRows("PC-BUG")).at(-1)!.report_state, "none", "what was waiting is dropped");
    assert.equal((await bugReport({ state: "fallback" })).status, 200);
    assert.equal((await issueRows("PC-BUG")).at(-1)!.report_state, "none");

    const github = fakeGithub();
    const ai = fakeAi(() => ({}));
    assert.equal((await runBugs(ai, github)).filed, 0);
    assert.equal(ai.calls.length, 0);
    assert.equal(github.writes.length, 0);
  });

  test("Revokes the device token when a workstation is decommissioned", async () => {
    const { res: removeRes } = await callJson("/api/clients/remove?tenant=greenwood", {
      ...json({ clientId: "PC-01" }),
      cookie: orgSessionCookie
    });
    assert.equal(removeRes.status, 200);

    const afterRemoval = await call("/api/telemetry", { ...json({}), bearer: deviceToken });
    assert.equal(afterRemoval.status, 401, "a decommissioned workstation must not be able to re-register itself");
  });

  // ---------------------------------------------------------------- misc

  test("Keeps the domain allowlist separate per organization", async () => {
    await callJson("/api/whitelist?tenant=greenwood", {
      ...json({ action: "add", domain: "https://nasa.gov/education" }),
      cookie: orgSessionCookie
    });

    const { data: greenwood } = await callJson("/api/whitelist?tenant=greenwood", {
      cookie: orgSessionCookie
    });
    assert.ok(allowlistHas(greenwood.whitelist, "nasa.gov"), "the domain should be normalized to a bare hostname");

    const { data: riverside } = await callJson("/api/whitelist?tenant=riverside", {
      cookie: rivalSessionCookie
    });
    assert.ok(!allowlistHas(riverside.whitelist, "nasa.gov"), "one organization's allowlist must not leak into another's");
  });

  test("Records privileged actions in the audit log", async () => {
    const { res, data } = await callJson("/api/audit-logs?tenant=greenwood", { cookie: orgSessionCookie });
    assert.equal(res.status, 200);
    const actions = data.logs.map((l: any) => l.action);
    assert.ok(actions.includes("command.lock"), "dispatched commands must be auditable");
    assert.ok(actions.includes("device.enroll"), "device enrolment must be auditable");
  });

  test("Responds to first-boot setup wizard status probe on /api/status", async () => {
    const { res, data } = await callJson("/api/status?tenant=greenwood");
    assert.equal(res.status, 200);
    assert.equal(data.status, "ok");
    assert.equal(data.subdomain, "greenwood");
    assert.equal(data.organizationName, "Greenwood Holdings");
    assert.equal(data.isActive, true);
  });

  test("Points an enrolled workstation at its own organization, whatever host it used", async () => {
    // A workstation may reach the control plane on a host that cannot carry the
    // organization name -- the Docker gateway, a *.workers.dev deployment, an IP. The
    // enrolment response must still send it to its organization's portal rather than
    // to the public landing page.
    const expectations: Array<[string, RegExp]> = [
      ["greenwood.labkiosk.org", /^https:\/\/greenwood\.labkiosk\.org\/$/],
      ["labkiosk.org", /^https:\/\/greenwood\.labkiosk\.org\/$/],
      ["host.docker.internal", /\?tenant=greenwood$/],
      ["my-worker.acct.workers.dev", /\?tenant=greenwood$/]
    ];

    let n = 0;
    for (const [host, expected] of expectations) {
      const res = await worker.fetch(
        // URL and Host agree, as they always do in a real Worker request.
        new Request(`https://${host}/api/devices/enroll`, {
          method: "POST",
          headers: { "Content-Type": "application/json", host },
          body: JSON.stringify({ subdomain: "greenwood", clientId: `PORTALTEST-${++n}`, enrollmentKey })
        }),
        mockEnv
      );
      assert.equal(res.status, 200, `enrolment via ${host} should succeed`);
      const data = (await res.json()) as any;
      assert.match(data.targetUrl, expected, `wrong portal URL for a workstation enrolled via ${host}`);
    }
  });

  test("Only treats a host under DEFAULT_DOMAIN as an organization subdomain", async () => {
    // A multi-label host that is not an organization must not have its first label read
    // as one: `host.docker.internal` is the Docker gateway, and a worker deployed
    // at `my-worker.acct.workers.dev` serves its own landing page, not an organization
    // called "my-worker". Both previously rendered "Organization Subdomain Not Found".
    for (const host of ["host.docker.internal", "my-worker.acct.workers.dev", "127.0.0.1"]) {
      const res = await worker.fetch(new Request("https://labkiosk.org/", { headers: { host } }), mockEnv);
      assert.equal(res.status, 200, `${host} should serve the landing page`);
      assert.match(await res.text(), /Turn Any Computer Into a/);
    }

    // A real organization subdomain under the configured base domain still resolves.
    const organization = await worker.fetch(
      new Request("https://labkiosk.org/", { headers: { host: "greenwood.labkiosk.org" } }),
      mockEnv
    );
    assert.equal(organization.status, 200);
    // The root is the organization homepage now; the app grid is at /home.
    assert.match(await organization.text(), /Open User Portal/);
  });

  // ---------------------------------------------------------- custom domains

  test("An organization connects its own domain itself, with no approval, and it routes by Host header", async () => {
    const connect = (domain: string, cookie = orgSessionCookie) =>
      callJson("/api/settings/custom-domain?tenant=greenwood", { ...json({ domain }), cookie });
    assert.equal((await connect("not-a-valid-domain")).res.status, 400);
    const underPlatform = await connect("kiosk.greenwood.labkiosk.org");
    assert.equal(underPlatform.res.status, 400);
    assert.match(underPlatform.data.error, /subdomain of the platform domain/);
    assert.equal((await connect("kiosk.greenwood.example", rivalSessionCookie)).res.status, 403, "only the organization's own staff");
    for (const gone of ["approve", "reject"]) {
      assert.equal((await call(`/api/super/tenants/custom-domain/${gone}`, { ...json({ subdomain: "greenwood" }), cookie: superSessionCookie })).status, 404, `nothing for the platform to ${gone}`);
    }
    await onCustomPlan(false);
    const onFree = await connect("kiosk.greenwood.example");
    assert.equal(onFree.res.status, 403, "only the Custom plan connects a domain");
    assert.match(onFree.data.error, /add-on on Starter, Standard and Education/);
    const page = await (await call("/admin/settings?tenant=greenwood&tab=domains", { cookie: orgSessionCookie })).text();
    assert.doesNotMatch(page, /id="form-custom-domain"/, "no form to connect one");
    assert.match(page, /Add a custom domain/);
    await onCustomPlan(true);

    const { res, data } = await connect("kiosk.greenwood.example");
    assert.equal(res.status, 200, JSON.stringify(data));
    assert.equal(data.customDomain, "kiosk.greenwood.example");
    assert.equal((await connect("kiosk.greenwood.example")).res.status, 409, "already connected");
    const tenant = await findTenantBySubdomain(getDatabase(mockEnv), "greenwood");
    assert.equal(tenant!.custom_domain, "kiosk.greenwood.example");
    assert.equal(tenant!.custom_domain_status, "approved");

    const settings = await (await call("/admin/settings?tenant=greenwood", { cookie: orgSessionCookie })).text();
    assert.match(settings, /https:\/\/kiosk\.greenwood\.example/);
    const html = await (await call("/super/tasks", { cookie: superSessionCookie })).text();
    assert.match(html, /\d+ custom domains? in use\. Cloudflare includes 100; each one after that costs \$0\.10 a month, up to 50,000 without Enterprise\. Subdomains cost nothing\./);
    assert.match(html, /<span class="mono">kiosk\.greenwood\.example<\/span>/, "the platform sees every connected domain");

    // Edge routing via Host: kiosk.greenwood.example now resolves Greenwood's portal
    const portal = await worker.fetch(
      new Request("https://kiosk.greenwood.example/", { headers: { host: "kiosk.greenwood.example" } }),
      mockEnv
    );
    assert.equal(portal.status, 200);
    const portalHtml = await portal.text();
    // The custom domain root is the organization homepage, same as the subdomain root.
    assert.match(portalHtml, /Open User Portal/);
    assert.match(portalHtml, /Greenwood Holdings/);
    assert.ok(!portalHtml.includes("Secure Browser Workstations for Any Organization"), "custom domain must not render landing page");

    // And /home on that domain is the app grid.
    const grid = await worker.fetch(
      new Request("https://kiosk.greenwood.example/home", { headers: { host: "kiosk.greenwood.example" } }),
      mockEnv
    );
    assert.equal(grid.status, 200);
    const gridHtml = await grid.text();
    assert.match(gridHtml, /Protected Kiosk Session/);
    assert.match(gridHtml, /<title>Greenwood Holdings - User Portal<\/title>/);

    // A plan that no longer covers the domain keeps it on file but stops serving it.
    await onCustomPlan(false);
    const off = await worker.fetch(new Request("https://kiosk.greenwood.example/", { headers: { host: "kiosk.greenwood.example" } }), mockEnv);
    assert.doesNotMatch(await off.text(), /Greenwood Holdings/, "not served once the plan has no custom domain");
    const offSettings = await (await call("/admin/settings?tenant=greenwood&tab=domains", { cookie: orgSessionCookie })).text();
    assert.match(offSettings, /This domain is not loading/);
    await onCustomPlan(true);
    assert.match(gridHtml, /Select an Approved Resource/);
  });

  test("Enrols a workstation using customDomain", async () => {
    const { res, data } = await callJson(
      "/api/devices/enroll",
      json({ customDomain: "kiosk.greenwood.example", clientId: "PC-CUSTOM", enrollmentKey })
    );
    assert.equal(res.status, 200);
    assert.equal(data.status, "ok");
    assert.equal(data.clientId, "PC-CUSTOM");
    assert.equal(data.organizationName, "Greenwood Holdings");
    assert.ok(data.deviceToken);

    // Verify custom domain is automatically included in client whitelist
    const telem = await callJson("/api/telemetry", { ...json({}), bearer: data.deviceToken });
    assert.equal(telem.res.status, 200);
    assert.ok(allowlistHas(telem.data.whitelist, "kiosk.greenwood.example"), "custom domain must be included in client whitelist");
  });

  test("Enrols a workstation using custom server URL or IP via enrollment key", async () => {
    const { res, data } = await callJson(
      "/api/devices/enroll",
      json({ customDomain: "http://host.docker.internal:8787", clientId: "PC-DOCKER", enrollmentKey })
    );
    assert.equal(res.status, 200);
    assert.equal(data.status, "ok");
    assert.equal(data.clientId, "PC-DOCKER");
    assert.equal(data.organizationName, "Greenwood Holdings");
    assert.ok(data.deviceToken);
  });

  test("Allows Organization Admin to disconnect custom domain", async () => {
    const { res, data } = await callJson("/api/settings/custom-domain?tenant=greenwood", {
      method: "DELETE",
      cookie: orgSessionCookie
    });
    assert.equal(res.status, 200);
    assert.equal(data.status, "ok");
    await onCustomPlan(false);
  });

  test("Configures Direct Single-Site Lockdown mode with custom URL and auto-whitelisting", async () => {
    // Enrol active workstation to test telemetry
    const { res: enrollRes, data: enrollData } = await callJson(
      "/api/devices/enroll",
      json({ subdomain: "greenwood", enrollmentKey, clientId: "PC-02" })
    );
    assert.equal(enrollRes.status, 200);
    deviceToken = enrollData.deviceToken;

    // 1. Rejects invalid non-http(s) URL
    const { res: badRes, data: badData } = await callJson("/api/settings/mode?tenant=greenwood", {
      ...json({ mode: "single_url", defaultUrl: "javascript:alert(1)" }),
      cookie: orgSessionCookie
    });
    assert.equal(badRes.status, 400);
    assert.match(badData.error, /valid http\(s\) (URL|address)/i);

    // 2. Accepts valid LMS / assessment platform URL
    const { res: okRes, data: okData } = await callJson("/api/settings/mode?tenant=greenwood", {
      ...json({ mode: "single_url", defaultUrl: "https://canvas.example.com" }),
      cookie: orgSessionCookie
    });
    assert.equal(okRes.status, 200);
    assert.equal(okData.status, "ok");
    assert.equal(okData.mode, "single_url");
    assert.equal(okData.defaultUrl, "https://canvas.example.com/");

    // 3. Workstation telemetry receives the single-site lockdown target URL and auto-whitelisted domain
    const telem = await callJson("/api/telemetry", { ...json({}), bearer: deviceToken });
    assert.equal(telem.res.status, 200);
    assert.equal(telem.data.targetUrl, "https://canvas.example.com/");
    assert.ok(allowlistHas(telem.data.whitelist, "canvas.example.com"), "target domain must be automatically whitelisted");

    // 4. Switching back to portal mode restores portal targetUrl
    const { res: portalRes, data: portalData } = await callJson("/api/settings/mode?tenant=greenwood", {
      ...json({ mode: "portal" }),
      cookie: orgSessionCookie
    });
    assert.equal(portalRes.status, 200);
    assert.equal(portalData.mode, "portal");
  });

  test("Updates and retrieves organization customization and reflects on user portal", async () => {
    // 1. Update customization settings
    const { res: updateRes, data: updateData } = await callJson("/api/settings/customization?tenant=greenwood", {
      ...json({
        name: "MIT Robotics Lab",
        defaultLockMessage: "Class demonstration in progress. Please focus on the operator.",
        portalTitle: "Robotics Workstation Portal",
        portalSubtitle: "Department of Mechanical Engineering",
        portalDescription: "Select an engineering simulation tool below:",
        portalFooter: "RESTRICTED LAB ENVIRONMENT • MIT COMPUTING"
      }),
      cookie: orgSessionCookie
    });
    assert.equal(updateRes.status, 200);
    assert.equal(updateData.status, "ok");
    assert.equal(updateData.name, "MIT Robotics Lab");
    assert.equal(updateData.defaultLockMessage, "Class demonstration in progress. Please focus on the operator.");

    // 2. GET /api/settings/customization returns the updated branding
    const { res: getRes, data: getData } = await callJson("/api/settings/customization?tenant=greenwood", {
      cookie: orgSessionCookie
    });
    assert.equal(getRes.status, 200);
    assert.equal(getData.name, "MIT Robotics Lab");
    assert.equal(getData.portalTitle, "Robotics Workstation Portal");
    assert.equal(getData.portalSubtitle, "Department of Mechanical Engineering");
    assert.equal(getData.portalDescription, "Select an engineering simulation tool below:");
    assert.equal(getData.portalFooter, "RESTRICTED LAB ENVIRONMENT • MIT COMPUTING");

    // 3. User Portal renders the customized branding
    const portalHtml = await (await call("/home?tenant=greenwood")).text();
    assert.ok(portalHtml.includes("Robotics Workstation Portal"), "portal title must be customized");
    assert.ok(portalHtml.includes("Department of Mechanical Engineering"), "portal subtitle must be customized");
    assert.ok(portalHtml.includes("Select an engineering simulation tool below:"), "portal description must be customized");
    assert.ok(portalHtml.includes("RESTRICTED LAB ENVIRONMENT • MIT COMPUTING"), "portal footer must be customized");

    // 4. Default lock screen announcement is used when no message is specified in lock command
    await callJson("/api/command?tenant=greenwood", {
      ...json({ target: "all", action: "lock" }),
      cookie: orgSessionCookie
    });
    const telem = await callJson("/api/telemetry", { ...json({}), bearer: deviceToken });
    const lockCmd = telem.data.commands.find((c: any) => c.action === "lock");
    assert.ok(lockCmd);
    assert.equal(lockCmd.message, "Class demonstration in progress. Please focus on the operator.");

    // Reset name back for remaining tests
    await callJson("/api/settings/customization?tenant=greenwood", {
      ...json({ name: "Greenwood Holdings" }),
      cookie: orgSessionCookie
    });
  });

  test("Manages custom broadcast presets and shortcuts per tenant", async () => {
    // 1. Rejects invalid preset URL
    const { res: badRes } = await callJson("/api/broadcast-presets?tenant=greenwood", {
      ...json({ title: "Bad", url: "ftp://not-allowed" }),
      cookie: orgSessionCookie
    });
    assert.equal(badRes.status, 400);

    // 2. Adds valid preset (also testing scheme-less input resolution)
    const { res: addRes, data: addData } = await callJson("/api/broadcast-presets?tenant=greenwood", {
      ...json({ title: "GitHub Room", url: "room.github.com" }),
      cookie: orgSessionCookie
    });
    assert.equal(addRes.status, 200);
    assert.equal(addData.status, "ok");
    assert.ok(addData.preset.id);
    assert.equal(addData.preset.title, "GitHub Room");
    assert.equal(addData.preset.url, "https://room.github.com/");

    const presetId = addData.preset.id;

    // 2b. Broadcast preset domain is automatically whitelisted in workstation telemetry
    const presetTelem = await callJson("/api/telemetry", { ...json({}), bearer: deviceToken });
    assert.ok(allowlistHas(presetTelem.data.whitelist, "room.github.com"), "broadcast preset domain must be automatically whitelisted");

    // 2c. Active broadcast URL is dynamically whitelisted in telemetry during broadcast
    await callJson("/api/command?tenant=greenwood", {
      ...json({ target: "all", action: "navigate", url: "https://custom-demo.org/simulation" }),
      cookie: orgSessionCookie
    });
    const broadcastTelem = await callJson("/api/telemetry", { ...json({}), bearer: deviceToken });
    assert.ok(allowlistHas(broadcastTelem.data.whitelist, "custom-demo.org"), "active broadcast domain must be dynamically whitelisted in telemetry");

    // 2d. Resetting broadcast restores authoritative portal target
    await callJson("/api/command?tenant=greenwood", {
      ...json({ target: "all", action: "navigate", resetPortal: true }),
      cookie: orgSessionCookie
    });
    const resetTelem = await callJson("/api/telemetry", { ...json({}), bearer: deviceToken });
    assert.equal(resetTelem.data.broadcastUrl, "");

    // 3. Lists presets
    const { res: listRes, data: listData } = await callJson("/api/broadcast-presets?tenant=greenwood", {
      cookie: orgSessionCookie
    });
    assert.equal(listRes.status, 200);
    const found = listData.presets.find((p: any) => p.id === presetId);
    assert.ok(found);
    assert.equal(found.title, "GitHub Room");

    // 4. Admin console includes the preset in rendered HTML
    const adminHtml = await (await call("/admin/workstations?tenant=greenwood", { cookie: orgSessionCookie })).text();
    assert.ok(adminHtml.includes("GitHub Room"));

    // 5. Deletes preset
    const { res: delRes, data: delData } = await callJson(`/api/broadcast-presets/${presetId}?tenant=greenwood`, {
      method: "DELETE",
      cookie: orgSessionCookie
    });
    assert.equal(delRes.status, 200);
    assert.equal(delData.status, "ok");

    // 6. Deleted preset no longer in list
    const { data: listAfter } = await callJson("/api/broadcast-presets?tenant=greenwood", {
      cookie: orgSessionCookie
    });
    assert.ok(!listAfter.presets.some((p: any) => p.id === presetId));
  });

  // ------------------------------------------------- security headers & CSP

  test("Every HTML page carries a strict CSP whose nonce matches every script and no inline handlers", async () => {
    // The third element says whether this page is expected to carry a script.
    // A page with none is legitimate -- the organization homepage has no script at
    // all -- but every script that does render must carry this nonce.
    const pages: Array<[string, string | undefined, boolean]> = [
      ["/", undefined, true],
      ["/?login=1", undefined, true],
      ["/?tenant=greenwood", undefined, false],
      ["/home?tenant=greenwood", undefined, true],
      ["/admin?tenant=greenwood", orgSessionCookie, true],
      ["/super", superSessionCookie, true]
    ];
    for (const [path, cookie, expectsScript] of pages) {
      const res = await call(path, cookie ? { cookie } : {});
      assert.equal(res.status, 200, `${path} should render`);
      const csp = res.headers.get("Content-Security-Policy") || "";
      const nonce = /script-src 'nonce-([^']+)'/.exec(csp)?.[1];
      assert.ok(nonce, `${path} must send a nonce-based script-src`);
      assert.match(csp, /frame-ancestors 'none'/);
      assert.match(csp, /object-src 'none'/);
      assert.equal(res.headers.get("Strict-Transport-Security"), "max-age=31536000; includeSubDomains");
      assert.equal(res.headers.get("Cross-Origin-Opener-Policy"), "same-origin");
      assert.ok(res.headers.get("Permissions-Policy"));

      const html = await res.text();
      const scripts = html.match(/<script\b[^>]*>/gi) || [];
      if (expectsScript) {
        assert.ok(scripts.length > 0, `${path} renders at least one script block`);
      }
      for (const tag of scripts) {
        assert.ok(tag.includes(`nonce="${nonce}"`), `${path}: script tag without this response's nonce: ${tag}`);
      }
      // Only attributes inside a tag count; an escaped "&lt;img onerror=" in text is the XSS test doing its job.
      const inlineHandler = /<[a-z][^>]*\son[a-z]+=/i.exec(html);
      assert.equal(inlineHandler, null, `${path} must not contain inline event handler attributes: ${inlineHandler?.[0]}`);
    }
  });

  test("Uses a fresh nonce on every response", async () => {
    const first = (await call("/")).headers.get("Content-Security-Policy");
    const second = (await call("/")).headers.get("Content-Security-Policy");
    assert.notEqual(first, second);
  });

  // ------------------------------------------------------------ CSRF & logout

  test("Refuses a cookie-authenticated mutation from a cross-site origin", async () => {
    const crossSite = await call("/api/command?tenant=greenwood", {
      ...json({ target: "all", action: "unlock" }),
      cookie: orgSessionCookie,
      headers: { Origin: "https://evil.example" }
    });
    assert.equal(crossSite.status, 403);

    const sameSite = await call("/api/command?tenant=greenwood", {
      ...json({ target: "all", action: "unlock" }),
      cookie: orgSessionCookie,
      headers: { Origin: "https://greenwood.labkiosk.org" }
    });
    assert.equal(sameSite.status, 200);

    // A bearer-authenticated device never relies on a cookie, so Origin is irrelevant.
    const device = await call("/api/telemetry", {
      ...json({}),
      bearer: deviceToken,
      headers: { Origin: "https://evil.example" }
    });
    assert.equal(device.status, 200);
  });

  test("With SUPER_ADMIN_HOST set, the platform console answers on its own host only", async () => {
    const confined = { ...mockEnv, SUPER_ADMIN_HOST: "super.labkiosk.org" } as Env;
    const on = (host: string, path: string, init: RequestInit & { cookie?: string } = {}) =>
      worker.fetch(request(path, { ...init, headers: { ...(init.headers as Record<string, string>), host } }), confined);

    // Elsewhere, the page moves there and the API is not there at all.
    const page = await on("labkiosk.org", "/super/organizations?x=1");
    assert.equal(page.status, 302);
    assert.equal(page.headers.get("Location"), "https://super.labkiosk.org/super/organizations?x=1");
    assert.equal((await on("labkiosk.org", "/api/super/inbox", { cookie: superSessionCookie })).status, 404);
    assert.equal((await on("greenwood.labkiosk.org", "/api/super/inbox", { cookie: superSessionCookie })).status, 404);
    // On its host it is served as before.
    assert.equal((await on("super.labkiosk.org", "/api/super/inbox?box=tasks&filter=all", { cookie: superSessionCookie })).status, 200);
    // Signed out there, "/" offers the sign-in page instead of redirecting to itself.
    const signedOut = await on("super.labkiosk.org", "/");
    assert.equal(new URL(signedOut.headers.get("Location")!).pathname + new URL(signedOut.headers.get("Location")!).search, "/?login=1");
    assert.equal((await on("super.labkiosk.org", "/?login=1")).status, 200);

    // A super admin signing in on the apex is handed to the console host.
    const res = await signIn({ email: mockEnv.SUPER_ADMIN_EMAIL!, password: mockEnv.SUPER_ADMIN_PASSWORD! }, confined);
    const { redirect } = (await res.clone().json()) as { redirect: string };
    assert.equal(destination(redirect), "https://super.labkiosk.org/super");
    assert.ok(!res.headers.getSetCookie().some((c) => c.startsWith("__Host-labkiosk_session=")), "no platform session on the public apex");

    // It must be one name under the platform domain.
    assert.throws(() => superAdminHost({ SUPER_ADMIN_HOST: "admin.example.com", DEFAULT_DOMAIN: "labkiosk.org" }), /SUPER_ADMIN_HOST/);
    assert.throws(() => superAdminHost({ SUPER_ADMIN_HOST: "a.b.labkiosk.org", DEFAULT_DOMAIN: "labkiosk.org" }), /SUPER_ADMIN_HOST/);
    assert.equal(superAdminHost({ DEFAULT_DOMAIN: "labkiosk.org" }), null);
  });

  test("A super admin's session lasts a working day, and the old domain-wide cookie is not read", async () => {
    const res = await signIn({ email: mockEnv.SUPER_ADMIN_EMAIL!, password: mockEnv.SUPER_ADMIN_PASSWORD! });
    const set = res.headers.getSetCookie().find((c) => c.startsWith("__Host-labkiosk_session="))!;
    assert.match(set, /Max-Age=43200/, "twelve hours, not seven days");
    assert.doesNotMatch(set, /Domain=/);
    const token = set.split(";")[0].split("=")[1];
    const row = await getDatabase(mockEnv).prepare("SELECT expires_at FROM sessions WHERE token = ? AND hashed = 1").bind(await sessionKey(token)).first<{ expires_at: number }>();
    assert.ok(row && Math.abs(row.expires_at - (Math.floor(Date.now() / 1000) + 43200)) < 60);

    // The same token under the old parent-domain cookie name is ignored on HTTPS.
    assert.equal((await callJson("/api/auth/me", { cookie: `labkiosk_session=${token}` })).data.user, null);
    assert.ok((await callJson("/api/auth/me", { cookie: `__Host-labkiosk_session=${token}` })).data.user);

    // Signing out clears this host's cookie and the old domain-wide one.
    const out = await call("/api/auth/logout", { method: "POST", cookie: `__Host-labkiosk_session=${token}` });
    const cleared = out.headers.getSetCookie();
    assert.ok(cleared.some((c) => c.startsWith("__Host-labkiosk_session=;") && /Max-Age=0/.test(c)));
    assert.ok(cleared.some((c) => c.startsWith("labkiosk_session=;") && /Domain=\.labkiosk\.org/.test(c)));
  });

  test("Sessions are stored under the hash of their token, and rows from before 0051 are rewritten", async () => {
    const res = await signIn({ email: mockEnv.SUPER_ADMIN_EMAIL!, password: mockEnv.SUPER_ADMIN_PASSWORD! });
    const token = res.headers.getSetCookie().find((c) => c.startsWith("__Host-labkiosk_session="))!.split(";")[0].split("=")[1];
    const db = getDatabase(mockEnv);
    assert.equal(await db.prepare("SELECT 1 FROM sessions WHERE token = ?").bind(token).first(), null, "the token itself is never stored");
    assert.ok(await db.prepare("SELECT 1 FROM sessions WHERE token = ? AND hashed = 1").bind(await sessionKey(token)).first());
    // The stored key is not a token: presented as a cookie, it opens nothing.
    assert.equal((await callJson("/api/auth/me", { cookie: `__Host-labkiosk_session=${await sessionKey(token)}` })).data.user, null);

    // A row written before 0051 holds the token itself and still works; its first use rewrites it.
    const owner = await db.prepare("SELECT user_id, role FROM sessions WHERE token = ?").bind(await sessionKey(token)).first<{ user_id: string; role: string }>();
    const legacy = "a".repeat(64), other = "b".repeat(64), expires = Math.floor(Date.now() / 1000) + 3600;
    for (const t of [legacy, other]) {
      await db.prepare("INSERT INTO sessions (token, user_id, tenant_id, role, expires_at) VALUES (?, ?, NULL, ?, ?)").bind(t, owner!.user_id, owner!.role, expires).run();
    }
    assert.equal((await getSession(db, legacy))?.token, legacy, "the caller gets the token back, not the key");
    assert.ok(await db.prepare("SELECT 1 FROM sessions WHERE token = ? AND hashed = 1").bind(await sessionKey(legacy)).first());
    assert.equal(await db.prepare("SELECT 1 FROM sessions WHERE token = ?").bind(legacy).first(), null);

    // The hourly job rewrites the rest, and a rewritten session still signs in.
    assert.equal(await hashLegacySessions(db), 1);
    assert.equal(await hashLegacySessions(db), 0);
    assert.ok((await callJson("/api/auth/me", { cookie: `__Host-labkiosk_session=${other}` })).data.user);
    for (const t of [legacy, other]) await db.prepare("DELETE FROM sessions WHERE token = ?").bind(await sessionKey(t)).run();
  });

  test("Signs out only on POST, never on a GET link", async () => {
    const viaGet = await call("/api/auth/logout", { cookie: orgSessionCookie });
    assert.equal(viaGet.status, 405);
    const still = await callJson("/api/auth/me", { cookie: orgSessionCookie });
    assert.ok(still.data.user, "a GET must not have ended the session");

    // Sign a throwaway session out properly.
    const loginRes = await signIn({ email: "operator@greenwood.example", password: "OrganizationPassword123!" });
    const throwaway = (await sessionOf(loginRes));
    const viaPost = await call("/api/auth/logout", { method: "POST", cookie: throwaway });
    assert.equal(viaPost.status, 302);
    assert.match(viaPost.headers.get("Set-Cookie")!, /Max-Age=0/);
    const gone = await callJson("/api/auth/me", { cookie: throwaway });
    assert.equal(gone.data.user, null);
  });

  // ---------------------------------------------------------- password change

  test("Lets a signed-in user change their password and ends their other sessions", async () => {
    const otherLogin = await signIn({ email: "operator@riverside.example", password: "RiversidePass456!" });
    const otherCookie = (await sessionOf(otherLogin));

    const wrong = await callJson("/api/auth/change-password", {
      ...json({ currentPassword: "NotThePassword1", newPassword: "RiversideNewPass789!" }),
      cookie: rivalSessionCookie
    });
    assert.equal(wrong.res.status, 400);
    assert.match(wrong.data.error, /Current password is not correct/);

    const weak = await callJson("/api/auth/change-password", {
      ...json({ currentPassword: "RiversidePass456!", newPassword: "short" }),
      cookie: rivalSessionCookie
    });
    assert.equal(weak.res.status, 400);

    const ok = await callJson("/api/auth/change-password", {
      ...json({ currentPassword: "RiversidePass456!", newPassword: "RiversideNewPass789!" }),
      cookie: rivalSessionCookie
    });
    assert.equal(ok.res.status, 200);

    const stillMe = await callJson("/api/auth/me", { cookie: rivalSessionCookie });
    assert.ok(stillMe.data.user, "the session that changed the password stays signed in");
    const otherGone = await callJson("/api/auth/me", { cookie: otherCookie });
    assert.equal(otherGone.data.user, null, "every other session of that user is revoked");

    const oldPassword = await call("/api/auth/login", json({ email: "operator@riverside.example", password: "RiversidePass456!" }));
    assert.equal(oldPassword.status, 401);
    const newPassword = await signIn({ email: "operator@riverside.example", password: "RiversideNewPass789!" });
    assert.equal(newPassword.status, 200);
  });

  test("Password hashes are peppered, and older ones are wrapped without the password", async () => {
    const pepper = passwordPepper(mockEnv);
    const { hashHex, saltHex } = await hashPassword("CorrectHorse2026!", pepper);
    assert.match(hashHex, /^p1\$[0-9a-f]{64}$/);
    assert.ok(await verifyPassword("CorrectHorse2026!", hashHex, saltHex, pepper));
    assert.ok(!(await verifyPassword("WrongHorse2026!", hashHex, saltHex, pepper)));
    assert.ok(!(await verifyPassword("CorrectHorse2026!", hashHex, saltHex, "x".repeat(64))), "a different pepper fails");

    // A bare PBKDF2 hash from before the pepper: still accepted, then wrapped by the cron.
    const db = getDatabase(mockEnv);
    const salt = "ab".repeat(32);
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode("LegacyPassword2026!"), { name: "PBKDF2" }, false, ["deriveBits"]);
    const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: Buffer.from(salt, "hex"), iterations: 100000, hash: "SHA-256" }, key, 256);
    const legacy = Buffer.from(bits).toString("hex");
    assert.ok(await verifyPassword("LegacyPassword2026!", legacy, salt, pepper));
    const wrapped = await pepperLegacyHash(legacy, pepper);
    assert.ok(wrapped && (await verifyPassword("LegacyPassword2026!", wrapped, salt, pepper)));
    assert.equal(await pepperLegacyHash(wrapped!, pepper), null, "an already peppered hash is left alone");

    const now = Math.floor(Date.now() / 1000);
    await db
      .prepare("INSERT INTO users (id, email, password_hash, salt, role, name, created_at) VALUES (?, ?, ?, ?, 'org_admin', 'Legacy', ?)")
      .bind("legacy-user", "legacy@example.com", legacy, salt, now)
      .run();
    assert.ok((await pepperLegacyPasswordHashes(db, pepper)) >= 1);
    const row = await db.prepare("SELECT password_hash FROM users WHERE id = 'legacy-user'").first<{ password_hash: string }>();
    assert.equal(row?.password_hash, wrapped);
    assert.equal(await pepperLegacyPasswordHashes(db, pepper), 0, "nothing left to wrap");
    const signIn = await call("/api/auth/login", json({ email: "legacy@example.com", password: "LegacyPassword2026!" }));
    assert.notEqual(signIn.status, 401, "the wrapped hash still signs in");

    // Production refuses to run without a pepper; local development has a fixed one.
    assert.throws(() => passwordPepper({}), /PASSWORD_PEPPER must be set/);
    assert.ok(passwordPepper({ ALLOW_LOCAL_DB: "1" }).length >= 32);
  });

  test("A new password that has appeared in a breach is refused; only a hash prefix leaves", async () => {
    const sha1 = (await crypto.subtle.digest("SHA-1", new TextEncoder().encode("Password123456"))).valueOf() as ArrayBuffer;
    const digest = Buffer.from(sha1).toString("hex").toUpperCase();
    const asked: string[] = [];
    const corpus = (body: string) =>
      (async (url: string | URL | Request, init?: RequestInit) => {
        asked.push(String(url));
        assert.equal(new Headers(init?.headers).get("Add-Padding"), "true");
        return new Response(body);
      }) as typeof fetch;
    const on = {};

    const breached = await breachedPasswordProblem("Password123456", on, corpus(`0000000000000000000000000000000000A:3\r\n${digest.slice(5)}:52\r\n`));
    assert.match(breached!, /appeared in a data breach/);
    assert.deepEqual(asked, [`https://api.pwnedpasswords.com/range/${digest.slice(0, 5)}`], "only the first five characters are sent");

    // Padding lines carry a count of 0 and are not a match.
    assert.equal(await breachedPasswordProblem("Password123456", on, corpus(`${digest.slice(5)}:0\r\n`)), null);
    assert.equal(await breachedPasswordProblem("Password123456", on, corpus("")), null);
    // An outage allows the password rather than blocking sign-up.
    const down = (async () => {
      throw new Error("network down");
    }) as typeof fetch;
    assert.equal(await breachedPasswordProblem("Password123456", on, down), null);
    asked.length = 0;
    assert.equal(await breachedPasswordProblem("Password123456", { BREACHED_PASSWORD_CHECK: "off" }, corpus(`${digest.slice(5)}:9\r\n`)), null);
    assert.equal(asked.length, 0, "switched off, nothing is sent");

    // The password change route asks before it stores anything.
    const pwned = mock.method(globalThis, "fetch", async () => new Response(`${digest.slice(5)}:52\r\n`));
    try {
      const res = await worker.fetch(
        request("/api/auth/change-password", {
          method: "POST",
          cookie: rivalSessionCookie,
          body: JSON.stringify({ currentPassword: "RiversideNewPass789!", newPassword: "Password123456" })
        }),
        { ...mockEnv, BREACHED_PASSWORD_CHECK: undefined }
      );
      assert.equal(res.status, 400);
      assert.match(((await res.json()) as { error: string }).error, /data breach/);
    } finally {
      pwned.mock.restore();
    }
    const unchanged = await call("/api/auth/login", json({ email: "operator@riverside.example", password: "RiversideNewPass789!" }));
    assert.equal(unchanged.status, 200);
  });

  // ------------------------------------------------------ registration rules

  test("Console addresses and organization names are screened against a word list, without refusing real places", () => {
    for (const name of ["porn-hub", "P0RN Studio", "xxx-videos", "Hot Sex Shop", "s3xy-girls", "p-o-r-n", "fuuuck", "fuuck", "sexxxy", "pooorn", "onlyfans-agency", "sbi-netbanking", "UIDAI Aadhaar Help", "chutiya"]) {
      assert.notEqual(screenName(name), null, `${name} is refused`);
    }
    assert.equal(screenName("sbi-netbanking"), "impersonation");
    for (const name of ["Bob Smith Labs", "Booker Academy", "Greenwood Holdings", "Essex County Library", "Middlesex School", "Scunthorpe College", "Sbitech Solutions", "Sussex-it", "Max X Xavier", "Analytics Hub", "Classic Assets", "Bhubaneswar Public Library", "unit-5"]) {
      assert.equal(screenName(name), null, `${name} passes`);
    }
    assert.equal(subdomainProblem("sexy-shop"), ADDRESS_REFUSAL, "the refusal does not name the word");
    assert.equal(subdomainProblem("greenwood"), null);
  });

  test("Addresses that read as the platform's own services are reserved, and none resolves as an organization", () => {
    for (const name of ["email", "cloud", "advertisement", "user", "users", "verify", "payments", "remote", "superadmin"]) {
      assert.equal(subdomainProblem(name), ADDRESS_REFUSAL, `${name} cannot be registered`);
      const request = new Request("https://labkiosk.org/", { headers: { host: `${name}.labkiosk.org` } });
      assert.equal(hostSubdomain(request, "labkiosk.org"), null, `${name}.labkiosk.org is not an organization`);
    }
    for (const name of ["ai", "ad"]) {
      const request = new Request("https://labkiosk.org/", { headers: { host: `${name}.labkiosk.org` } });
      assert.equal(hostSubdomain(request, "labkiosk.org"), null, `${name}.labkiosk.org is not an organization`);
    }
    assert.equal(subdomainProblem("greenwood-users"), null, "a name that only contains one is still allowed");
  });

  test("Registration takes the chosen console address, once, and refuses implausible emails", async () => {
    const { res, data } = await submitSignup({ email: "chosen@example.com", subdomain: "Chosen-Co" });
    assert.equal(res.status, 200, JSON.stringify(data));
    const tenant = await getDatabase(mockEnv)
      .prepare("SELECT name, subdomain, address_generated, chosen_subdomain, profile_completed_at FROM tenants WHERE user_id = (SELECT id FROM users WHERE email = 'chosen@example.com')")
      .first<any>();
    assert.equal(tenant.subdomain, "chosen-co");
    assert.equal(tenant.name, "chosen-co", "named by its address until the second step");
    assert.equal(tenant.address_generated, 0, "a chosen address, with its public homepage");
    assert.equal(tenant.profile_completed_at, null);
    assert.match(lastMailTo("chosen@example.com").text, /\bchosen-co\.labkiosk\.org\b/, "the receipt names the address");

    const taken = await submitSignup({ email: "second@example.com", subdomain: "chosen-co" });
    assert.equal(taken.res.status, 409);
    assert.match(taken.data.error, /already taken/);
    const samePhone = await submitSignup({ email: "third@example.com", subdomain: "third-co", phone: signupBody({ email: "chosen@example.com" }).phone });
    assert.equal(samePhone.res.status, 409, "one organization per phone number");
    assert.match(samePhone.data.error, /phone number is already registered/);
    const sameEmail = await call("/api/auth/register/email-code", json({ email: "chosen@example.com" }));
    assert.equal(sameEmail.status, 409, "one organization per email address");

    const badEmail = await callJson(
      "/api/auth/register",
      json(signupBody({ name: "Bad Email", email: "not-an-email", password: "BadEmailPass123!" }))
    );
    assert.equal(badEmail.res.status, 400);
    assert.match(badEmail.data.error, /valid email/);
  });

  test("Accepts a scheme-less host:port as a valid URL", async () => {
    const { res, data } = await callJson("/api/broadcast-presets?tenant=greenwood", {
      ...json({ title: "Local LMS", url: "canvas.example.com:8080/courses" }),
      cookie: orgSessionCookie
    });
    assert.equal(res.status, 200);
    assert.equal(data.preset.url, "https://canvas.example.com:8080/courses");
    await call(`/api/broadcast-presets/${data.preset.id}?tenant=greenwood`, { method: "DELETE", cookie: orgSessionCookie });

    // Host:port followed directly by query parameter or hash fragment without trailing slash
    assert.equal(
      safeHttpUrl("canvas.example.com:8080?param=1#section"),
      "https://canvas.example.com:8080/?param=1#section"
    );
    assert.equal(safeHttpUrl("canvas.example.com:8080#section"), "https://canvas.example.com:8080/#section");
  });

  test("Organization subdomains stay on one wildcard, and custom domains are budgeted", () => {
    // Every organization is served by one wildcard route and one wildcard DNS record, so there
    // is no per-organization record to hit Cloudflare's per-zone DNS quota. Adding a route or a
    // DNS record per organization would bring that limit back.
    const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
    const wrangler = JSON.parse(
      fs
        .readFileSync(path.join(root, "wrangler.jsonc"), "utf8")
        .split("\n")
        .filter((line) => !/^\s*\/\//.test(line))
        .join("\n")
    ) as { routes: Array<{ pattern: string; zone_name: string }> };
    assert.deepEqual(
      wrangler.routes.map((r) => r.pattern).sort(),
      ["*.labkiosk.org/*", "labkiosk.org/*"],
      "the Worker is routed by the apex and one wildcard only"
    );
    const srcDir = path.join(root, "src");
    for (const file of fs.readdirSync(srcDir).filter((f) => f.endsWith(".ts"))) {
      const source = fs.readFileSync(path.join(srcDir, file), "utf8");
      assert.ok(!/dns_records|workers\/routes|workers\/domains/.test(source), `${file} must not create DNS records or Workers routes per organization`);
    }

    // A second label under the platform domain is not an organization: Universal SSL does not cover it.
    const host = (h: string) => new Request("https://labkiosk.org/", { headers: { host: h } });
    assert.equal(hostSubdomain(host("greenwood.labkiosk.org"), "labkiosk.org"), "greenwood");
    assert.equal(hostSubdomain(host("eu.greenwood.labkiosk.org"), "labkiosk.org"), null);
    // Wildcard custom hostnames need Cloudflare Enterprise, so a custom domain is one hostname.
    assert.equal(cleanCustomDomain("*.example.com"), null);

    assert.deepEqual(customHostnameBudget(0), { inUse: 0, billable: 0, monthlyUsd: 0, remaining: CUSTOM_HOSTNAMES_MAX });
    assert.equal(customHostnameBudget(100).billable, 0);
    assert.deepEqual(customHostnameBudget(1000), { inUse: 1000, billable: 900, monthlyUsd: 90, remaining: 49_000 });
    assert.equal(customHostnameBudget(60_000).remaining, 0);
  });

  test("A custom domain is cleaned in linear time, whatever a workstation sends", () => {
    assert.equal(cleanCustomDomain("https://Kiosk.Example.com:8443/path/to/page"), "kiosk.example.com");
    assert.equal(cleanCustomDomain("pc-01.labkiosk.example.com"), "pc-01.labkiosk.example.com");
    assert.equal(cleanCustomDomain("not a domain"), null);
    // A run of "/" made the old path pattern quadratic (CodeQL js/polynomial-redos).
    const started = performance.now();
    assert.equal(cleanCustomDomain("/".repeat(200_000)), null);
    assert.equal(cleanCustomDomain("kiosk.example.com" + "/".repeat(2000)), "kiosk.example.com");
    assert.ok(performance.now() - started < 200, "cleaning hostile input stays fast");
  });

  test("Checks domain boundaries case-insensitively with isHostUnder", () => {
    assert.equal(isHostUnder("Organization.LabKiosk.com", "labkiosk.com"), true);
    assert.equal(isHostUnder("ORGANIZATION.LABKIOSK.COM", ".LabKiosk.COM"), true);
    assert.equal(isHostUnder("greenwood.labkiosk.org", "labkiosk.org"), true);
    assert.equal(isHostUnder("not-labkiosk.com", "labkiosk.com"), false);
    assert.equal(isHostUnder("fakelabkiosk.com", "labkiosk.com"), false);
    assert.equal(isHostUnder("labkiosk.com", undefined), false);
  });

  // --------------------------------------------------------- remote control

  test("Stores the VNC password a workstation reports and shows it to its operator", async () => {
    // An older agent still sends remoteHost; it is ignored and never shown.
    const reported = await callJson("/api/telemetry", {
      ...json({ vncPassword: "s3cr3t42", remoteHost: "PC-02.lab.greenwood.example" }),
      bearer: deviceToken
    });
    assert.equal(reported.res.status, 200);

    let { data } = await callJson("/api/clients?tenant=greenwood", { cookie: orgSessionCookie });
    assert.equal(data.clients["PC-02"].vncPassword, "s3cr3t42");
    assert.equal(data.clients["PC-02"].remoteHost, undefined);

    // A heartbeat that omits it keeps what is known.
    await callJson("/api/telemetry", { ...json({}), bearer: deviceToken });
    ({ data } = await callJson("/api/clients?tenant=greenwood", { cookie: orgSessionCookie }));
    assert.equal(data.clients["PC-02"].vncPassword, "s3cr3t42");

    // Another organization's operator never sees them.
    const rival = await call("/api/clients?tenant=greenwood", { cookie: rivalSessionCookie });
    assert.equal(rival.status, 403);
  });

  test("Keeps broadcast state in the database rather than in worker memory", async () => {
    assert.equal((workerModule as any).tenantBroadcastState, undefined, "the in-memory broadcast map must be gone");
    await callJson("/api/command?tenant=greenwood", {
      ...json({ target: "all", action: "navigate", url: "https://phet.colorado.edu/en/simulations" }),
      cookie: orgSessionCookie
    });
    const telem = await callJson("/api/telemetry", { ...json({}), bearer: deviceToken });
    assert.equal(telem.data.broadcastUrl, "https://phet.colorado.edu/en/simulations");
    await callJson("/api/command?tenant=greenwood", {
      ...json({ target: "all", action: "navigate", resetPortal: true }),
      cookie: orgSessionCookie
    });
    const after = await callJson("/api/telemetry", { ...json({}), bearer: deviceToken });
    assert.equal(after.data.broadcastUrl, "");
  });

  // ------------------------------------------------------ organization hub (OrgHub)
  //
  // Live workstation state lives in one Durable Object per organization. Node has
  // no WebSocket upgrade, so these tests connect sockets straight to the local
  // stand-in through the same acceptDevice/acceptConsole the upgrade path uses.

  const hubs = () => localHubNamespace(mockEnv);
  const portalContext = () => {
    const req = new Request(`${BASE}/api/devices/ws`);
    return portalContextFrom(req, new URL(req.url), mockEnv);
  };
  const greenwoodId = async () => (await callJson("/api/auth/me", { cookie: orgSessionCookie })).data.tenant.id as string;
  /** Greenwood on a Custom plan for a year, which a custom domain needs, or back on Free. */
  const onCustomPlan = async (on: boolean) =>
    updateTenant(getDatabase(mockEnv), await greenwoodId(), {
      license_plan: on ? "commercial" : null,
      license_expires_at: on ? Math.floor(Date.now() / 1000) + 365 * 86_400 : null
    });
  const enrolAs = async (clientId: string) => {
    const { res, data } = await callJson("/api/devices/enroll", json({ subdomain: "greenwood", enrollmentKey, clientId }));
    assert.equal(res.status, 200, `enrolling ${clientId}`);
    return data.deviceToken as string;
  };
  const ofType = (socket: { messages(): Array<Record<string, unknown>> }, type: string) =>
    socket.messages().filter((m) => m.type === type);

  test("A workstation's socket gets its configuration at once and shows as online", async () => {
    const tenantId = await greenwoodId();
    await enrolAs("WS-A");
    const device = await hubs().connectDevice({ tenantId, clientId: "WS-A", ip: "10.0.0.5", portal: portalContext() });

    const [config] = ofType(device, "config");
    assert.ok(config, "the first message is the workstation's configuration");
    assert.ok(allowlistHas(config.whitelist as string[], "khanacademy.org"));
    assert.match(String(config.targetUrl), /greenwood/);
    assert.ok(Array.isArray(config.commands));

    const { data } = await callJson("/api/clients?tenant=greenwood", { cookie: orgSessionCookie });
    assert.equal(data.clients["WS-A"]?.online, true, "a connected workstation is online");
    assert.equal(data.clients["WS-A"]?.ip, "10.0.0.5");
    await device.closeFromClient();
    const after = await callJson("/api/clients?tenant=greenwood", { cookie: orgSessionCookie });
    assert.equal(after.data.clients["WS-A"]?.online, false, "a closed connection is offline, and still listed");
  });

  test("Commands reach connected workstations immediately, once each", async () => {
    const tenantId = await greenwoodId();
    const device = await hubs().connectDevice({ tenantId, clientId: "WS-A", ip: "10.0.0.5", portal: portalContext() });

    const dispatch = await callJson("/api/command?tenant=greenwood", {
      ...json({ targets: ["WS-A"], action: "lock", message: "Briefing" }),
      cookie: orgSessionCookie
    });
    assert.equal(dispatch.res.status, 200);
    const pushed = ofType(device, "commands").flatMap((m) => m.commands as Array<Record<string, unknown>>);
    assert.deepEqual(pushed.map((c) => c.action), ["lock"], "pushed without waiting for a heartbeat");
    assert.equal(pushed[0].message, "Briefing");

    // Reconnecting does not replay it: a command for one machine retires on delivery.
    await device.closeFromClient();
    const again = await hubs().connectDevice({ tenantId, clientId: "WS-A", ip: "10.0.0.5", portal: portalContext() });
    const [config] = ofType(again, "config");
    assert.deepEqual((config.commands as unknown[]).length, 0);

    // A Reset to Portal carries this workstation's own portal address.
    await callJson("/api/command?tenant=greenwood", {
      ...json({ targets: ["WS-A"], action: "navigate", resetPortal: true }),
      cookie: orgSessionCookie
    });
    const reset = ofType(again, "commands").flatMap((m) => m.commands as Array<Record<string, unknown>>);
    assert.match(String(reset.at(-1)?.url), /greenwood/);
    await again.closeFromClient();
  });

  test("Screens are streamed only while a console is watching them, and never stored", async () => {
    const tenantId = await greenwoodId();
    const device = await hubs().connectDevice({ tenantId, clientId: "WS-A", ip: "10.0.0.5", portal: portalContext() });
    assert.equal(ofType(device, "frames").length, 0, "nobody is watching, so no frames are asked for");

    const viewer = await hubs().connectConsole({ tenantId, userId: "u-viewer" });
    const [snapshot] = ofType(viewer, "snapshot");
    assert.ok((snapshot.clients as Record<string, unknown>)["WS-A"], "the console starts from a snapshot");

    await viewer.fromClient({ type: "watch", clientIds: ["WS-A"] });
    assert.deepEqual(ofType(device, "frames").at(-1), { type: "frames", on: true, intervalSeconds: 3 });

    const frame = "data:image/jpeg;base64," + "A".repeat(64);
    await device.fromClient({ type: "frame", thumbnail: frame });
    assert.equal(ofType(viewer, "frame").at(-1)?.thumbnail, frame, "the frame is relayed to the console");
    await device.fromClient({ type: "frame", thumbnail: "javascript:alert(1)" });
    assert.equal(ofType(viewer, "frame").length, 1, "anything but an image data URL is dropped");

    const rows = (await getDatabase(mockEnv).prepare("PRAGMA table_info(client_devices)").all<{ name: string }>()).results;
    assert.ok(!rows.some((c) => c.name === "thumbnail"), "there is nowhere in D1 a screenshot could be written");

    await viewer.closeFromClient();
    assert.deepEqual(ofType(device, "frames").at(-1), { type: "frames", on: false, intervalSeconds: 3 }, "the last viewer leaving stops the frames");
    await device.closeFromClient();
  });

  test("A status change reaches consoles at once and D1 only in a batch", async () => {
    const tenantId = await greenwoodId();
    const db = getDatabase(mockEnv);
    const device = await hubs().connectDevice({ tenantId, clientId: "WS-A", ip: "10.0.0.5", portal: portalContext() });
    const viewer = await hubs().connectConsole({ tenantId, userId: "u-viewer" });

    await device.fromClient({ type: "status", activeUrl: "https://www.wikipedia.org/", isLocked: true, clientNum: 7 });
    const status = ofType(viewer, "status").at(-1)?.client as Record<string, unknown>;
    assert.equal(status.activeUrl, "https://www.wikipedia.org/");
    assert.equal(status.isLocked, true);

    const rowBefore = await db.prepare("SELECT active_url, is_locked FROM client_devices WHERE id = ?").bind(`${tenantId}:WS-A`).first<any>();
    assert.notEqual(rowBefore.active_url, "https://www.wikipedia.org/", "not written on every message");
    await hubs().runAlarm(tenantId);
    const rowAfter = await db.prepare("SELECT active_url, is_locked, client_num FROM client_devices WHERE id = ?").bind(`${tenantId}:WS-A`).first<any>();
    assert.equal(rowAfter.active_url, "https://www.wikipedia.org/", "written back by the alarm");
    assert.equal(rowAfter.is_locked, 1);
    assert.equal(rowAfter.client_num, 7);

    const online = await db.prepare("SELECT online_workstations FROM tenants WHERE id = ?").bind(tenantId).first<any>();
    assert.ok(online.online_workstations >= 1, "the directory's online count comes from the hub");
    await viewer.closeFromClient();
    await device.closeFromClient();
  });

  test("A heartbeat that changes nothing writes nothing to D1", async () => {
    const token = await enrolAs("HB-QUIET");
    const db = getDatabase(mockEnv);
    const tenantId = await greenwoodId();
    mock.timers.enable({ apis: ["Date"], now: Date.now() });
    try {
      const beat = () => callJson("/api/telemetry", { ...json({ activeUrl: "https://www.khanacademy.org/", isLocked: false }), bearer: token });
      assert.equal((await beat()).res.status, 200);
      const first = await db.prepare("SELECT updated_at FROM client_devices WHERE id = ?").bind(`${tenantId}:HB-QUIET`).first<any>();
      mock.timers.tick(30_000);
      assert.equal((await beat()).res.status, 200);
      await hubs().runAlarm(tenantId);
      const second = await db.prepare("SELECT updated_at FROM client_devices WHERE id = ?").bind(`${tenantId}:HB-QUIET`).first<any>();
      assert.equal(second.updated_at, first.updated_at, "an unchanged workstation's row is left alone");
    } finally {
      mock.timers.reset();
    }
  });

  test("The HTTP heartbeat is fast only while a console is in use, and asks for a screen only while it is watched", async () => {
    const token = await enrolAs("HB-PACE");
    const tenantId = await greenwoodId();
    mock.timers.enable({ apis: ["Date"], now: Date.now() });
    try {
      const beat = async () => (await callJson("/api/telemetry", { ...json({}), bearer: token })).data;
      // Long enough for any console request earlier in the file to have lapsed.
      mock.timers.tick(120_000);
      let reply = await beat();
      assert.equal(reply.heartbeatSeconds, HTTP_HEARTBEAT_IDLE_SECONDS, "nobody at a console: the slow pace");
      assert.equal(reply.frames, false, "nobody watching: no screen");

      const viewer = await hubs().connectConsole({ tenantId, userId: "u-viewer" });
      reply = await beat();
      assert.equal(reply.heartbeatSeconds, HTTP_HEARTBEAT_ATTENDED_SECONDS, "an open console: the fast pace");
      assert.equal(reply.frames, false, "open but not looking at this screen");
      await viewer.fromClient({ type: "watch", clientIds: ["HB-PACE"] });
      assert.equal((await beat()).frames, true, "watched: a screen with every heartbeat");
      await viewer.closeFromClient();

      mock.timers.tick(61_000);
      assert.equal((await beat()).heartbeatSeconds, HTTP_HEARTBEAT_IDLE_SECONDS, "the console closed a minute ago");
      // A console that polls instead of holding a socket counts too.
      assert.equal((await call("/api/clients?tenant=greenwood", { cookie: orgSessionCookie })).status, 200);
      assert.equal((await beat()).heartbeatSeconds, HTTP_HEARTBEAT_ATTENDED_SECONDS);

      // At the slow pace a workstation is not shown offline between two heartbeats.
      mock.timers.tick(HTTP_HEARTBEAT_IDLE_SECONDS * 2 * 1000);
      let { data } = await callJson("/api/clients?tenant=greenwood", { cookie: orgSessionCookie });
      assert.equal(data.clients["HB-PACE"].online, true, "two idle heartbeats late is still online");
      mock.timers.tick(10_000);
      ({ data } = await callJson("/api/clients?tenant=greenwood", { cookie: orgSessionCookie }));
      assert.equal(data.clients["HB-PACE"]?.online ?? false, false, "missing more than that is offline");

      // The Super Admin list says how many of an organization's workstations are on the HTTP heartbeat.
      await beat();
      await hubs().runAlarm(tenantId);
      const counts = await getDatabase(mockEnv)
        .prepare("SELECT online_workstations, http_workstations FROM tenants WHERE id = ?")
        .bind(tenantId)
        .first<any>();
      assert.ok(counts.http_workstations >= 1, "the hub writes back its HTTP heartbeat count");
      assert.ok(counts.http_workstations <= counts.online_workstations);
      const page = await (await call("/super/organizations", { cookie: superSessionCookie })).text();
      assert.ok(page.includes(`${counts.http_workstations} on the HTTP heartbeat`), "shown on the organization's row");
    } finally {
      mock.timers.reset();
    }
  });

  test("A workstation that stops pinging is marked offline by the alarm", async () => {
    const tenantId = await greenwoodId();
    mock.timers.enable({ apis: ["Date"], now: Date.now() });
    try {
      const device = await hubs().connectDevice({ tenantId, clientId: "WS-A", ip: "10.0.0.5", portal: portalContext() });
      const viewer = await hubs().connectConsole({ tenantId, userId: "u-viewer" });
      await device.fromClient(HUB_PING);
      assert.equal(device.sent.at(-1), HUB_PONG, "a ping is answered without waking the object");

      mock.timers.tick(80_000);
      await hubs().runAlarm(tenantId);
      assert.equal(device.closedWith?.code, 4008, "a silent socket is closed");
      const last = ofType(viewer, "status")
        .map((m) => m.client as Record<string, unknown>)
        .filter((c) => c.clientId === "WS-A")
        .at(-1)!;
      assert.equal(last.online, false, "consoles hear it went offline");
      await viewer.closeFromClient();
    } finally {
      mock.timers.reset();
    }
  });

  test("Removing a workstation closes its connection and refuses it from then on", async () => {
    const tenantId = await greenwoodId();
    const token = await enrolAs("WS-GONE");
    const device = await hubs().connectDevice({ tenantId, clientId: "WS-GONE", ip: "10.0.0.9", portal: portalContext() });
    const viewer = await hubs().connectConsole({ tenantId, userId: "u-viewer" });

    const removed = await call("/api/clients/remove?tenant=greenwood", { ...json({ clientId: "WS-GONE" }), cookie: orgSessionCookie });
    assert.equal(removed.status, 200);
    assert.equal(device.closedWith?.code, 4001, "its socket is closed as removed");
    // Gone, not offline: a console that heard "offline" put it back on its grid,
    // and the count stayed at one until the page was loaded again.
    await device.closeFromClient();
    assert.ok(ofType(viewer, "removed").some((m) => m.clientId === "WS-GONE"), "consoles are told it was removed");
    const afterwards = viewer.sent.slice(viewer.sent.findIndex((raw) => String(raw).includes('"removed"')) + 1).map((raw) => String(raw));
    assert.ok(!afterwards.some((raw) => raw.includes('"status"') && raw.includes("WS-GONE")), "and nothing reports it as offline afterwards");
    const listed = await callJson("/api/clients?tenant=greenwood", { ...json({}), cookie: orgSessionCookie });
    assert.equal(listed.data.clients["WS-GONE"], undefined, "it is not on the list while its connection closes");
    await viewer.closeFromClient();
    assert.equal((await call("/api/telemetry", { ...json({}), bearer: token })).status, 401);
    const socket = await call("/api/devices/ws", { headers: { Upgrade: "websocket" }, bearer: token });
    assert.equal(socket.status, 401, "and it cannot reconnect");

    // Enrolled again, it is welcome again.
    const fresh = await enrolAs("WS-GONE");
    assert.equal((await call("/api/telemetry", { ...json({}), bearer: fresh })).status, 200);
  });

  test("Suspending an organization closes its workstations' connections", async () => {
    const tenantId = await greenwoodId();
    const device = await hubs().connectDevice({ tenantId, clientId: "WS-A", ip: "10.0.0.5", portal: portalContext() });
    await callJson("/api/super/tenants/suspend", { ...json({ tenantId }), cookie: superSessionCookie });
    assert.equal(device.closedWith?.code, 4003);
    const socket = await call("/api/devices/ws", { headers: { Upgrade: "websocket" }, bearer: deviceToken });
    assert.equal(socket.status, 403, "a suspended organization's workstations are refused");
    await callJson("/api/super/tenants/reactivate", { ...json({ tenantId }), cookie: superSessionCookie });
  });

  test("An allowlist change is pushed to connected workstations", async () => {
    const tenantId = await greenwoodId();
    const device = await hubs().connectDevice({ tenantId, clientId: "WS-A", ip: "10.0.0.5", portal: portalContext() });
    await callJson("/api/whitelist?tenant=greenwood", { ...json({ action: "add", domain: "pushed.example.org" }), cookie: orgSessionCookie });
    const config = ofType(device, "config").at(-1)!;
    assert.ok(allowlistHas(config.whitelist as string[], "pushed.example.org"), "pushed without a heartbeat");
    await callJson("/api/whitelist?tenant=greenwood", { ...json({ action: "remove", domain: "pushed.example.org" }), cookie: orgSessionCookie });
    assert.ok(!allowlistHas(ofType(device, "config").at(-1)!.whitelist as string[], "pushed.example.org"));
    await device.closeFromClient();
  });

  test("The organization's own address is always in the pushed allowlist", async () => {
    // A workstation enrolled under an earlier subdomain still connects to that
    // host; its portal is now elsewhere, and only this allowlist entry lets the
    // kiosk move there instead of landing on "This page is blocked".
    const tenantId = await greenwoodId();
    const req = new Request("https://former-name.labkiosk.org/api/devices/ws");
    const portal = portalContextFrom(req, new URL(req.url), { ...mockEnv, DEFAULT_DOMAIN: "labkiosk.org" } as Env);
    const device = await hubs().connectDevice({ tenantId, clientId: "WS-RENAMED", ip: "10.0.0.9", portal });
    const config = ofType(device, "config").at(-1)!;
    const portalHost = new URL(String(config.targetUrl)).hostname;
    assert.notEqual(portalHost, "former-name.labkiosk.org", "the portal is at the organization's current address");
    assert.ok(allowlistHas(config.whitelist, portalHost), `${portalHost} is allowed`);
    await device.closeFromClient();
  });

  test("The workstation and console sockets are guarded", async () => {
    assert.equal((await call("/api/devices/ws", { bearer: deviceToken })).status, 426, "an upgrade is required");
    assert.equal((await call("/api/devices/ws", { headers: { Upgrade: "websocket" } })).status, 401, "a token is required");
    assert.equal(
      (await call("/api/devices/ws", { headers: { Upgrade: "websocket" }, bearer: "f".repeat(64) })).status,
      401,
      "a forged token is refused"
    );

    const upgrade = { Upgrade: "websocket", Origin: BASE };
    assert.equal((await call("/api/console/ws?tenant=greenwood", { cookie: orgSessionCookie })).status, 426);
    const anonymous = await call("/api/console/ws?tenant=greenwood", { headers: upgrade });
    assert.ok(anonymous.status === 401 || anonymous.status === 403, "a session is required");
    assert.equal(
      (await call("/api/console/ws?tenant=greenwood", { headers: { ...upgrade, Origin: "https://evil.example" }, cookie: orgSessionCookie })).status,
      403,
      "a cross-site page cannot open an administrator's live channel"
    );
    assert.equal(
      (await call("/api/console/ws?tenant=greenwood", { headers: { Upgrade: "websocket" }, cookie: orgSessionCookie })).status,
      403,
      "a handshake without an Origin is not a browser's and is refused"
    );
    assert.equal(
      (await call("/api/console/ws?tenant=greenwood", { headers: upgrade, cookie: rivalSessionCookie })).status,
      403,
      "another organization's administrator is refused"
    );
  });

  test("An organization's hub refuses a request naming another organization", async () => {
    const tenantId = await greenwoodId();
    const namespace = hubs();
    const stub = namespace.get(namespace.idFromName(tenantId));
    const res = await stub.fetch(new Request("https://org-hub/live", { headers: { "x-labkiosk-tenant": "some-other-organization" } }));
    assert.equal(res.status, 409);
  });

  test("The console stylesheet is one immutable file per version", async () => {
    const current = await call(CONSOLE_STYLESHEET_PATH);
    assert.equal(current.status, 200);
    assert.match(current.headers.get("content-type") || "", /text\/css/);
    assert.match(current.headers.get("cache-control") || "", /immutable/);
    const stale = await call("/assets/console-00000000.css");
    assert.equal(stale.headers.get("cache-control"), "no-store", "an old page gets today's styles, uncached");
    const page = await (await call("/admin/workstations?tenant=greenwood", { cookie: orgSessionCookie })).text();
    assert.ok(page.includes(`<link rel="stylesheet" href="${CONSOLE_STYLESHEET_PATH}">`));
  });

  test("Sign-in, registration and enrolment sit behind the rate limiter", async () => {
    const limited = { ...mockEnv, AUTH_RATE_LIMITER: { limit: async () => ({ success: false }) } as RateLimit };
    for (const path of ["/api/auth/login", "/api/auth/register", "/api/auth/register/email-code", "/api/contact", "/api/contact/email-code", "/api/devices/enroll"]) {
      const res = await worker.fetch(request(path, json({})), limited as Env);
      assert.equal(res.status, 429, `${path} is throttled`);
    }
    // A limiter that fails is logged, and the D1 lockouts behind it decide.
    const broken = { ...mockEnv, AUTH_RATE_LIMITER: { limit: async () => { throw new Error("internal error"); } } as RateLimit };
    const res = await worker.fetch(request("/api/auth/login", json({ email: "nobody@example.org", password: "wrong" })), broken as Env);
    assert.equal(res.status, 401, "a broken limiter does not take sign-in down");
  });

  test("Sign-in, registration and the contact form are limited per email address too", async () => {
    const keys: string[] = [];
    const perAccount = {
      ...mockEnv,
      ACCOUNT_RATE_LIMITER: { limit: async ({ key }: { key: string }) => { keys.push(key); return { success: !key.endsWith("|sprayed@example.org") }; } } as RateLimit
    };
    for (const path of ["/api/auth/login", "/api/auth/register", "/api/auth/register/email-code", "/api/contact", "/api/contact/email-code"]) {
      const res = await worker.fetch(request(path, json({ email: " Sprayed@Example.org ", password: "x" })), perAccount as Env);
      assert.equal(res.status, 429, `${path} is throttled for that account`);
    }
    assert.ok(keys.every((k) => k.endsWith("|sprayed@example.org")), "keyed by the address, trimmed and lower-cased");
    // Another account goes on to the route, which still reads the body.
    const other = await worker.fetch(request("/api/auth/login", json({ email: "nobody@example.org", password: "wrong" })), perAccount as Env);
    assert.equal(other.status, 401);
    // A body without an address, or a limiter that fails, leaves it to the route and the D1 lockouts.
    assert.equal((await worker.fetch(request("/api/auth/login", json({})), perAccount as Env)).status, 400);
    const broken = { ...mockEnv, ACCOUNT_RATE_LIMITER: { limit: async () => { throw new Error("internal error"); } } as RateLimit };
    assert.equal((await worker.fetch(request("/api/auth/login", json({ email: "nobody@example.org", password: "wrong" })), broken as Env)).status, 401);
  });

  test("Audit entries go through the queue, and a redelivered batch is written once", async () => {
    const sent: AuditEntryMessage[] = [];
    useAuditQueue({ send: async (m: AuditEntryMessage) => { sent.push(m); } } as unknown as Queue<AuditEntryMessage>);
    try {
      await writeAuditLog(getDatabase(mockEnv), { tenantId: null, action: "test.queued", details: "via queue" });
    } finally {
      useAuditQueue(null);
    }
    assert.equal(sent.length, 1);
    assert.equal(sent[0].action, "test.queued");

    let acked = 0;
    const batch = { messages: [{ body: sent[0] }, { body: sent[0] }], ackAll: () => { acked++; }, retryAll: () => assert.fail("no retry") };
    await worker.queue!(batch as unknown as MessageBatch<AuditEntryMessage>, mockEnv);
    await worker.queue!(batch as unknown as MessageBatch<AuditEntryMessage>, mockEnv);
    assert.equal(acked, 2);
    const rows = await getDatabase(mockEnv).prepare("SELECT COUNT(*) AS n FROM audit_logs WHERE id = ?").bind(sent[0].id).first<any>();
    assert.equal(rows.n, 1, "a batch delivered twice is written once");
  });

  test("Audit entries older than the retention period move to R2", async () => {
    const db = getDatabase(mockEnv);
    const now = Math.floor(Date.now() / 1000);
    const old = now - (AUDIT_RETENTION_DAYS + 5) * 86400;
    await insertAuditEntries(db, [
      { id: "old-1", tenantId: null, userId: null, action: "test.old", details: null, createdAt: old },
      { id: "old-2", tenantId: null, userId: null, action: "test.old", details: null, createdAt: old + 1 },
      { id: "recent-1", tenantId: null, userId: null, action: "test.recent", details: null, createdAt: now }
    ]);
    const stored: Array<{ key: string; body: string }> = [];
    const bucket = { put: async (key: string, body: string) => { stored.push({ key, body }); } } as unknown as R2Bucket;

    const archived = await archiveOldAuditLogs(db, bucket, now);
    assert.ok(archived >= 2);
    assert.equal(stored.length, 1, "one file per run");
    const lines = stored[0].body.trim().split("\n").map((line) => JSON.parse(line));
    assert.ok(lines.some((row) => row.id === "old-1") && lines.some((row) => row.id === "old-2"));
    assert.match(stored[0].key, /^audit\/\d{4}\/\d{4}-\d{2}-\d{2}-.+\.ndjson$/);
    const left = await db.prepare("SELECT id FROM audit_logs WHERE id IN ('old-1', 'old-2', 'recent-1')").all<{ id: string }>();
    assert.deepEqual(left.results.map((r) => r.id), ["recent-1"], "archived entries leave D1; recent ones stay");
  });

  test("Connecting a custom domain provisions it through Cloudflare for SaaS", async () => {
    const tenantId = await greenwoodId();
    await onCustomPlan(true);
    const connect = await callJson("/api/settings/custom-domain?tenant=greenwood", {
      ...json({ domain: "kiosk.greenwood-test.example" }),
      cookie: orgSessionCookie
    });
    assert.equal(connect.res.status, 200);
    const db = getDatabase(mockEnv);
    const local = await db.prepare("SELECT custom_hostname_status FROM tenants WHERE id = ?").bind(tenantId).first<any>();
    assert.equal(local.custom_hostname_status, "local", "local development never calls Cloudflare");

    // The job itself, against a mocked Cloudflare API: create, record, wait for the certificate.
    const calls: Array<{ method: string; url: string; body?: unknown }> = [];
    let checks = 0;
    const realFetch = globalThis.fetch;
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = init?.method || "GET";
      calls.push({ method, url, body: init?.body ? JSON.parse(String(init.body)) : undefined });
      assert.equal(new Headers(init?.headers).get("authorization"), "Bearer cf-token");
      const ok = (result: unknown) => new Response(JSON.stringify({ success: true, errors: [], result }), { status: 200 });
      if (method === "POST") return ok({ id: "ch-1", hostname: "kiosk.greenwood-test.example", status: "pending" });
      if (method === "GET") {
        checks++;
        return ok({ id: "ch-1", hostname: "kiosk.greenwood-test.example", status: checks > 1 ? "active" : "pending", ssl: { status: checks > 1 ? "active" : "pending_validation" } });
      }
      return ok({ id: "ch-1" });
    }) as typeof fetch;
    const sleeps: string[] = [];
    const step = { do: <T>(_name: string, fn: () => Promise<T>) => fn(), sleep: async (name: string) => { sleeps.push(name); } };
    const env = { ...mockEnv, CF_API_TOKEN: "cf-token", CF_ZONE_ID: "zone-1" } as Env;
    try {
      const outcome = await runCustomHostnameJob(env, { operation: "create", tenantId, hostname: "kiosk.greenwood-test.example" }, step);
      assert.equal(outcome, "active");
      assert.deepEqual(calls[0], {
        method: "POST",
        url: "https://api.cloudflare.com/client/v4/zones/zone-1/custom_hostnames",
        body: { hostname: "kiosk.greenwood-test.example", ssl: { method: "http", type: "dv" } }
      });
      assert.equal(sleeps.length, 1, "it waited once for the certificate");
      const row = await db.prepare("SELECT custom_hostname_id, custom_hostname_status FROM tenants WHERE id = ?").bind(tenantId).first<any>();
      assert.deepEqual({ ...row }, { custom_hostname_id: "ch-1", custom_hostname_status: "active" });

      const deleted = await runCustomHostnameJob(env, { operation: "delete", tenantId, hostname: "kiosk.greenwood-test.example", customHostnameId: "ch-1" }, step);
      assert.equal(deleted, "none");
      assert.deepEqual(calls.at(-1), { method: "DELETE", url: "https://api.cloudflare.com/client/v4/zones/zone-1/custom_hostnames/ch-1", body: undefined });
    } finally {
      globalThis.fetch = realFetch;
    }

    const remove = await callJson("/api/super/tenants/custom-domain/remove", { ...json({ tenantId }), cookie: superSessionCookie });
    assert.equal(remove.res.status, 200);
    const cleared = await db.prepare("SELECT custom_domain, custom_hostname_id, custom_hostname_status FROM tenants WHERE id = ?").bind(tenantId).first<any>();
    assert.deepEqual({ ...cleared }, { custom_domain: null, custom_hostname_id: null, custom_hostname_status: "none" });
  });

  // ------------------------------------------------- Remote Control through the relay

  test("Remote Control relay: a session pairs the console and the workstation, and either leaving ends it", async () => {
    const state = new FakeRelayState();
    const relay = new RemoteRelay(state as unknown as DurableObjectState, mockEnv);
    assert.equal(relay.bind("tenant-a:PC-01"), true);
    assert.equal(relay.bind("tenant-b:PC-01"), false, "a relay serves one workstation only");
    const token = "a".repeat(64);
    const hash = await hashRelayToken(token);
    const now = Math.floor(Date.now() / 1000);

    assert.equal(relay.joinRefusal("device", hash, "", now)?.status, 403, "no session is open yet");
    await relay.open(hash, "user-1", now);
    assert.equal(state.alarmAt, (now + RELAY_JOIN_SECONDS) * 1000, "an unjoined session is swept");
    assert.equal(relay.joinRefusal("device", await hashRelayToken("b".repeat(64)), "", now)?.status, 403, "another token");
    assert.equal(relay.joinRefusal("console", hash, "user-2", now)?.status, 403, "another operator");
    assert.equal(relay.joinRefusal("device", hash, "", now + RELAY_JOIN_SECONDS + 1)?.status, 410, "too late");

    // The workstation arrives first and waits: x11vnc speaks first, so nothing
    // may reach it before noVNC is there.
    assert.equal(relay.joinRefusal("device", hash, "", now), null);
    const device = new FakeRelaySocket(state);
    await relay.accept(device as unknown as WebSocket, "device", hash);
    assert.deepEqual(device.sent, []);
    assert.equal(relay.joinRefusal("device", hash, "", now)?.status, 409, "one workstation per session");
    const console_ = new FakeRelaySocket(state);
    await relay.accept(console_ as unknown as WebSocket, "console", hash);
    assert.deepEqual(device.sent, [RELAY_READY]);
    assert.equal(state.alarmAt, (now + RELAY_MAX_SECONDS) * 1000, "a joined session runs to its time limit");

    const greeting = new TextEncoder().encode("RFB 003.008\n").buffer as ArrayBuffer;
    await relay.webSocketMessage(device as unknown as WebSocket, greeting);
    assert.equal(console_.sent[0], greeting, "the workstation's bytes reach noVNC");
    const input = new Uint8Array([4, 1, 0, 0, 0, 0, 0, 0x61]).buffer;
    await relay.webSocketMessage(console_ as unknown as WebSocket, input);
    assert.equal(device.sent[1], input, "noVNC's bytes reach the workstation");
    await relay.webSocketMessage(console_ as unknown as WebSocket, "not vnc");
    assert.equal(device.sent.length, 2, "text is never passed on");

    await relay.webSocketClose(console_ as unknown as WebSocket, 1001, "", true);
    assert.equal(device.closedWith?.code, CLOSE_RELAY_PEER_GONE);
    assert.equal(relay.joinRefusal("console", hash, "user-1", now)?.status, 403, "an ended session cannot be rejoined");
  });

  test("Remote Control relay: a new session replaces the old one, and a session nobody joins is closed", async () => {
    const state = new FakeRelayState();
    const relay = new RemoteRelay(state as unknown as DurableObjectState, mockEnv);
    relay.bind("tenant-a:PC-02");
    const now = Math.floor(Date.now() / 1000);
    const first = await hashRelayToken("c".repeat(64));
    await relay.open(first, "user-1", now);
    const oldConsole = new FakeRelaySocket(state);
    await relay.accept(oldConsole as unknown as WebSocket, "console", first);

    const second = await hashRelayToken("d".repeat(64));
    await relay.open(second, "user-2", now);
    assert.equal(oldConsole.closedWith?.code, CLOSE_RELAY_REPLACED);
    await relay.webSocketClose(oldConsole as unknown as WebSocket, CLOSE_RELAY_REPLACED, "", true);
    assert.equal(relay.joinRefusal("console", second, "user-2", now), null, "the old session's close does not end the new one");

    const waiting = new FakeRelaySocket(state);
    await relay.accept(waiting as unknown as WebSocket, "console", second);
    const realNow = Date.now;
    Date.now = () => (now + RELAY_JOIN_SECONDS + 1) * 1000;
    try {
      await relay.alarm();
    } finally {
      Date.now = realNow;
    }
    assert.match(waiting.closedWith?.reason || "", /did not join/);
  });

  test("Remote Control relay routes: only the organization's staff open a session, and the workstation is asked to join", async () => {
    const tenantId = await greenwoodId();
    const relays = fakeRelayNamespace();
    const relayEnv = { ...mockEnv, REMOTE_RELAY: relays.namespace } as Env;
    const open = (clientId: string, cookie?: string, env: Env = relayEnv) =>
      worker.fetch(request("/api/clients/remote-session?tenant=greenwood", { ...json({ clientId }), cookie }), env);

    for (const cookie of [undefined, rivalSessionCookie]) {
      assert.ok([401, 403].includes((await open("WS-R", cookie)).status), "only this organization's staff");
    }
    assert.equal((await open("WS-R", orgSessionCookie, mockEnv)).status, 503, "no relay binding, no session");
    assert.equal((await open("ws r", orgSessionCookie)).status, 400);
    assert.equal((await open("WS-R", orgSessionCookie)).status, 409, "a workstation that is not connected");

    await enrolAs("WS-R");
    const device = await hubs().connectDevice({ tenantId, clientId: "WS-R", ip: "10.0.0.9", portal: portalContext() });
    const opened = await open("WS-R", orgSessionCookie);
    assert.equal(opened.status, 200);
    const body = await opened.json<any>();
    const [remote] = ofType(device, "remote");
    const asked = { session: String(remote?.session) };
    assert.match(asked.session, /^[0-9a-f]{64}$/, "the workstation was asked over its own connection");
    const socketUrl = new URL(body.socketPath, BASE);
    assert.equal(socketUrl.pathname, "/api/console/remote");
    assert.equal(socketUrl.searchParams.get("session"), asked.session);
    assert.equal(socketUrl.searchParams.get("clientId"), "WS-R");
    const relayState = relays.entry(relayName(tenantId, "WS-R")).state;
    const stored = relayState.storage.sql.exec("SELECT token_hash FROM session").toArray() as unknown as Array<{ token_hash: string }>;
    assert.equal(stored[0].token_hash, await hashRelayToken(asked.session), "only the hash is stored");

    // noVNC's side: the operator's cookie, from this site, with the session.
    const consoleSide = (query: string, init: RequestInit & { cookie?: string } = {}) =>
      worker.fetch(request(`/api/console/remote?tenant=greenwood&${query}`, init), relayEnv);
    const upgrade = { Upgrade: "websocket", Origin: BASE };
    const query = `clientId=WS-R&session=${asked.session}`;
    assert.equal((await consoleSide(query, { cookie: orgSessionCookie })).status, 426);
    assert.ok([401, 403].includes((await consoleSide(query, { headers: upgrade })).status));
    assert.ok([401, 403].includes((await consoleSide(query, { headers: upgrade, cookie: rivalSessionCookie })).status));
    for (const origin of ["https://evil.example", "https://labkiosk.org.evil.example"]) {
      assert.equal((await consoleSide(query, { headers: { ...upgrade, Origin: origin }, cookie: orgSessionCookie })).status, 403, origin);
    }
    assert.equal((await consoleSide("clientId=WS-R&session=zz", { headers: upgrade, cookie: orgSessionCookie })).status, 400);
    assert.equal((await consoleSide(`clientId=WS-R&session=${"e".repeat(64)}`, { headers: upgrade, cookie: orgSessionCookie })).status, 403);
    assert.equal(
      (await consoleSide(query, { headers: upgrade, cookie: orgSessionCookie })).status,
      501,
      "the right operator and session reach the relay's upgrade (Node has no WebSocketPair)"
    );

    // The workstation's side: its own token decides which relay it reaches.
    const deviceSide = (headers: Record<string, string>, bearer?: string) =>
      worker.fetch(request("/api/devices/remote", { headers, bearer }), relayEnv);
    const token = await enrolAs("WS-R2");
    assert.equal((await deviceSide({ "X-Labkiosk-Session": asked.session }, token)).status, 426);
    const deviceUpgrade = { Upgrade: "websocket" };
    assert.equal((await deviceSide({ ...deviceUpgrade, "X-Labkiosk-Session": asked.session }, "f".repeat(64))).status, 401);
    assert.equal((await deviceSide(deviceUpgrade, token)).status, 400);
    assert.equal(
      (await deviceSide({ ...deviceUpgrade, "X-Labkiosk-Session": asked.session }, token)).status,
      403,
      "another workstation holding the session token still reaches only its own relay"
    );
    // Nobody joined: the relay's alarm ends the session, which gives its seat back.
    const realNow = Date.now;
    Date.now = () => realNow() + (RELAY_JOIN_SECONDS + 5) * 1000;
    try {
      await relays.entry(relayName(tenantId, "WS-R")).relay.alarm();
    } finally {
      Date.now = realNow;
    }
    await device.closeFromClient();
  });

  test("Remote Control seats: one session per seat, freed when a session ends", async () => {
    const tenantId = await greenwoodId();
    const relays = fakeRelayNamespace();
    const relayEnv = { ...mockEnv, REMOTE_RELAY: relays.namespace } as Env;
    const open = (clientId: string) =>
      worker.fetch(request("/api/clients/remote-session?tenant=greenwood", { ...json({ clientId }), cookie: orgSessionCookie }), relayEnv);
    const db = getDatabase(mockEnv);
    assert.equal((await findTenantBySubdomain(db, "greenwood"))!.remote_control_seats, 1, "approved with one seat");

    await enrolAs("WS-S1");
    await enrolAs("WS-S2");
    const one = await hubs().connectDevice({ tenantId, clientId: "WS-S1", ip: "10.0.0.21", portal: portalContext() });
    const two = await hubs().connectDevice({ tenantId, clientId: "WS-S2", ip: "10.0.0.22", portal: portalContext() });
    assert.equal((await open("WS-S1")).status, 200);
    assert.equal((await open("WS-S1")).status, 200, "a new session on the same workstation replaces its own, in the same seat");
    const full = await open("WS-S2");
    assert.equal(full.status, 429, "the only seat is taken");
    assert.match(((await full.json()) as any).error, /All 1 Remote Control seat is in use \(WS-S1\)/);
    assert.equal(ofType(two, "remote").length, 0, "the second workstation was never asked to join");
    const unused = relays.entry(relayName(tenantId, "WS-S2")).state.storage.sql.exec("SELECT token_hash FROM session").toArray();
    assert.equal(unused.length, 0, "the relay session opened for it was closed again");

    // The session on WS-S1 ends (here: the workstation never joined, and its relay's alarm fires).
    const relay = relays.entry(relayName(tenantId, "WS-S1")).relay;
    const realNow = Date.now;
    Date.now = () => realNow() + (RELAY_JOIN_SECONDS + 5) * 1000;
    try {
      await relay.alarm();
    } finally {
      Date.now = realNow;
    }
    assert.equal((await open("WS-S2")).status, 200, "the seat came back when the session ended");

    const admin = await superCookie();
    for (const seats of [0, 1.5, "3", 1001]) {
      const bad = await call("/api/super/tenants/remote-control", { ...json({ tenantId, action: "seats", seats }), cookie: admin });
      assert.equal(bad.status, 400, `${seats} seats are refused`);
    }
    assert.equal(
      (await call("/api/super/tenants/remote-control", { ...json({ tenantId, action: "seats", seats: 2 }), cookie: orgSessionCookie })).status,
      403,
      "an organization cannot give itself seats"
    );
    assert.equal((await call("/api/super/tenants/remote-control", { ...json({ tenantId, action: "seats", seats: 2 }), cookie: admin })).status, 200);
    assert.equal((await open("WS-S1")).status, 200, "a second seat");
    await one.closeFromClient();
    await two.closeFromClient();
  });

  test("Revoking Remote Control ends every open session, emails the organization and can be undone", async () => {
    const tenantId = await greenwoodId();
    const relays = fakeRelayNamespace();
    const relayEnv = { ...mockEnv, REMOTE_RELAY: relays.namespace } as Env;
    const open = (clientId: string) =>
      worker.fetch(request("/api/clients/remote-session?tenant=greenwood", { ...json({ clientId }), cookie: orgSessionCookie }), relayEnv);
    const control = (body: Record<string, unknown>, cookie: string) =>
      worker.fetch(request("/api/super/tenants/remote-control", { ...json(body), cookie }), relayEnv);
    const admin = await superCookie();
    const device = await hubs().connectDevice({ tenantId, clientId: "WS-S1", ip: "10.0.0.21", portal: portalContext() });
    assert.equal((await open("WS-S1")).status, 200);
    const relayState = relays.entry(relayName(tenantId, "WS-S1")).state;
    assert.equal(relayState.storage.sql.exec("SELECT token_hash FROM session").toArray().length, 1);

    assert.equal((await control({ tenantId, action: "revoke", reason: "x" }, orgSessionCookie)).status, 403, "only the platform revokes");
    assert.equal((await control({ tenantId, action: "restore" }, admin)).status, 409, "nothing to restore while it is on");
    assert.equal((await control({ tenantId, action: "wipe" }, admin)).status, 400);
    const revoked = await control({ tenantId, action: "revoke", reason: "The subscription that included it has ended." }, admin);
    assert.equal(revoked.status, 200);
    const result = (await revoked.json()) as any;
    assert.equal(result.sessionsClosed, 2, "both sessions the earlier test left open were closed");
    assert.equal(result.emailSent, true);
    assert.equal(relayState.storage.sql.exec("SELECT token_hash FROM session").toArray().length, 0, "the relay forgot the session");
    const mail = lastMailTo("operator@greenwood.example");
    assert.equal(mail.subject, "Remote Control has been turned off");
    assert.match(mail.text, /subscription that included it has ended/);

    assert.equal((await open("WS-S1")).status, 403, "no new session");
    const tenant = (await findTenantBySubdomain(getDatabase(mockEnv), "greenwood"))!;
    assert.equal(tenant.remote_control_status, "rejected");
    assert.ok(Number(tenant.remote_control_revoked_at) > 0);
    const settings = await (await call("/admin/settings?tenant=greenwood", { cookie: orgSessionCookie })).text();
    assert.match(settings, /badge-red">Turned off/);
    assert.match(settings, /Write to support to have it turned on again/, "only Lab Kiosk turns it back on");
    assert.equal((await call("/api/tenant/remote-control/enable?tenant=greenwood", { ...json({}), cookie: orgSessionCookie })).status, 409);
    assert.equal((await control({ tenantId, action: "revoke", reason: "x" }, admin)).status, 409, "already off");

    assert.equal((await control({ tenantId, action: "restore" }, admin)).status, 200);
    assert.equal((await open("WS-S1")).status, 200, "back on, with the seats it had");

    // The organization can turn it off itself, and on again itself.
    const asRival = await call("/api/tenant/remote-control/disable?tenant=greenwood", { ...json({}), cookie: rivalSessionCookie });
    assert.equal(asRival.status, 403);
    const disabled = await worker.fetch(request("/api/tenant/remote-control/disable?tenant=greenwood", { ...json({}), cookie: orgSessionCookie }), relayEnv);
    assert.equal(disabled.status, 200);
    assert.equal(((await disabled.json()) as any).sessionsClosed, 1);
    assert.equal((await findTenantBySubdomain(getDatabase(mockEnv), "greenwood"))!.remote_control_status, "none");
    assert.equal((await control({ tenantId, action: "restore" }, admin)).status, 409, "a self-disabled organization needs no one to restore it");
    assert.equal((await call("/api/tenant/remote-control/enable?tenant=greenwood", { ...json({}), cookie: orgSessionCookie })).status, 200);
    assert.equal((await findTenantBySubdomain(getDatabase(mockEnv), "greenwood"))!.remote_control_status, "approved");
    const { data: logs } = await callJson("/api/audit-logs?tenant=greenwood", { cookie: orgSessionCookie });
    const actions = (logs.logs as any[]).map((l) => l.action);
    for (const action of ["remote_control.revoke", "remote_control.restore", "remote_control.disable", "remote_control.seats"]) {
      assert.ok(actions.includes(action), `${action} is audited`);
    }
    // The tests after this one use Remote Control again.
    await updateTenant(getDatabase(mockEnv), tenantId, { remote_control_status: "approved" });
    await device.closeFromClient();
  });

  test("Notifications: the platform tells one organization or all of them, and each user dismisses their own", async () => {
    const admin = await superCookie();
    const send = (body: unknown, cookie?: string) => callJson("/api/super/notifications", { ...json(body), cookie });
    const tenantId = await greenwoodId();
    assert.ok([401, 403].includes((await send({ tenantId: null, title: "t", body: "b" })).res.status), "anonymous");
    assert.equal((await send({ tenantId: null, title: "t", body: "b" }, orgSessionCookie)).res.status, 403, "an organization");
    assert.ok([401, 403].includes((await call("/api/notifications?tenant=greenwood")).status), "anonymous reader");
    assert.equal((await call("/api/notifications?tenant=greenwood", { cookie: rivalSessionCookie })).status, 403, "another organization");
    for (const body of [
      { tenantId: null, title: "", body: "b" },
      { tenantId: null, title: "t".repeat(121), body: "b" },
      { tenantId: null, title: "t", body: "" },
      { tenantId: null, title: "t", body: "b", email: "yes" }
    ]) {
      assert.equal((await send(body, admin)).res.status, 400, JSON.stringify(body));
    }
    assert.equal((await send({ tenantId: "nope", title: "t", body: "b" }, admin)).res.status, 404);
    // Start from a clean slate: earlier tests' platform changes notified Greenwood too.
    await callJson("/api/notifications/read?tenant=greenwood", { ...json({}), cookie: orgSessionCookie });

    const own = await send({ tenantId, title: "Maintenance tonight", body: "The console is read-only from 22:00 UTC." }, admin);
    assert.equal(own.res.status, 200);
    const everyone = await send({ tenantId: null, title: "New Content Policy", body: "Read it at /content-policy.", email: true }, admin);
    assert.equal(everyone.res.status, 200);
    assert.equal(everyone.data.emailed, (await activeOrganizationOwners(getDatabase(mockEnv), null)).length, "every customer's owner");
    assert.ok(everyone.data.notifications.some((n: any) => n.title === "New Content Policy" && n.tenant_id === null));

    const unread = async (cookie: string, tenant: string) =>
      ((await callJson(`/api/notifications?tenant=${tenant}`, { cookie })).data.notifications as any[]).filter((n) => !n.read).map((n) => n.title);
    assert.ok((await unread(orgSessionCookie, "greenwood")).includes("Maintenance tonight"));
    assert.ok((await unread(orgSessionCookie, "greenwood")).includes("New Content Policy"));
    assert.ok(!(await unread(rivalSessionCookie, "riverside")).includes("Maintenance tonight"), "one organization's stays its own");
    assert.ok((await unread(rivalSessionCookie, "riverside")).includes("New Content Policy"));

    const page = await (await call("/admin/workstations?tenant=greenwood", { cookie: orgSessionCookie })).text();
    assert.match(page, /id="notifications-card"[\s\S]*Maintenance tonight/);

    // Another organization's id is not this one's to dismiss.
    const rivalOnly = await send({ tenantId: (await findTenantBySubdomain(getDatabase(mockEnv), "riverside"))!.id, title: "Rival only", body: "b" }, admin);
    const crossed = await callJson("/api/notifications/read?tenant=greenwood", { ...json({ ids: [rivalOnly.data.id] }), cookie: orgSessionCookie });
    assert.equal(crossed.res.status, 200);
    assert.ok((await unread(rivalSessionCookie, "riverside")).includes("Rival only"));
    assert.equal((await call("/api/notifications/read?tenant=greenwood", { ...json({ ids: "all" }), cookie: orgSessionCookie })).status, 400);

    const dismissed = await callJson("/api/notifications/read?tenant=greenwood", { ...json({ ids: [own.data.id] }), cookie: orgSessionCookie });
    assert.ok(!dismissed.data.notifications.find((n: any) => n.id === own.data.id && !n.read), "dismissed");
    await callJson("/api/notifications/read?tenant=greenwood", { ...json({}), cookie: orgSessionCookie });
    assert.deepEqual(await unread(orgSessionCookie, "greenwood"), [], "all dismissed");
    const quiet = await (await call("/admin/workstations?tenant=greenwood", { cookie: orgSessionCookie })).text();
    assert.doesNotMatch(quiet, /id="notifications-card"/);

    // The platform's own changes notify the organization.
    await call("/api/super/tenants/workstation-limit", { ...json({ tenantId, limit: 50 }), cookie: admin });
    assert.ok((await unread(orgSessionCookie, "greenwood")).includes("Workstation limit changed"));
    await call("/api/super/tenants/workstation-limit", { ...json({ tenantId, limit: 45 }), cookie: admin });
    await callJson("/api/notifications/read?tenant=greenwood", { ...json({}), cookie: orgSessionCookie });

    const { data: logs } = await callJson("/api/super/audit-logs", { cookie: admin });
    assert.ok(((logs.logs ?? logs) as any[]).some((l) => l.action === "notification.send"));
  });

  test("End-of-life reminders go to every organization 60, 30 and 7 days before, and once it has passed", async () => {
    const db = getDatabase(mockEnv);
    const day = 86_400;
    const start = Math.floor(Date.now() / 1000);
    const endOfLifeAt = start + 90 * day;
    await setMajorSupport(db, 31, "supported", endOfLifeAt, null, "test");
    await setEndOfLifeReminderStage(db, 31, null);
    const remindedAt = async (daysBefore: number) => (await sendEndOfLifeReminders(mockEnv, db, endOfLifeAt - daysBefore * day)).filter((m) => m === 31);
    assert.deepEqual(await remindedAt(70), [], "too early");
    assert.deepEqual(await remindedAt(59), [31], "60 days before");
    assert.deepEqual(await remindedAt(58), [], "once");
    assert.deepEqual(await remindedAt(10), [31], "30 days before (late is still sent once)");
    assert.deepEqual(await remindedAt(6), [31], "7 days before");
    assert.deepEqual(await remindedAt(-1), [31], "the date has passed");
    assert.deepEqual(await remindedAt(-2), [], "and nothing after");
    const titles = ((await callJson("/api/notifications?tenant=greenwood", { cookie: orgSessionCookie })).data.notifications as any[])
      .map((n) => n.title)
      .filter((t: string) => /Lab Kiosk 31 /.test(t));
    assert.ok(titles.includes("Lab Kiosk 31 has reached end of life"));
    assert.ok(titles.some((t: string) => /^Reminder: Lab Kiosk 31 reaches end of life on/.test(t)));
    // A new date starts the reminders over.
    await setMajorSupport(db, 31, "supported", endOfLifeAt + 200 * day, null, "test");
    const row = await db.prepare("SELECT eol_reminder_days FROM release_support WHERE major = 31").first<{ eol_reminder_days: number | null }>();
    assert.equal(row!.eol_reminder_days, null);
    await db.prepare("DELETE FROM release_support WHERE major = 31").run();
    await callJson("/api/notifications/read?tenant=greenwood", { ...json({}), cookie: orgSessionCookie });
  });

  test("An ended plan drops to Free: workstations beyond it show a notice, Remote Control stops, and the consoles say so", async () => {
    const db = getDatabase(mockEnv);
    const tenantId = await greenwoodId();
    const admin = await superCookie();
    const license = (body: Record<string, unknown>, cookie?: string) => call("/api/super/tenants/license", { ...json(body), cookie });
    const day = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
    const before = await findTenantBySubdomain(db, "greenwood");

    assert.ok([401, 403].includes((await license({ tenantId, plan: "commercial", expiresOn: null })).status), "an anonymous caller is refused");
    assert.equal((await license({ tenantId, plan: "commercial", expiresOn: null }, orgSessionCookie)).status, 403, "an organization cannot set its own plan");
    for (const body of [
      { tenantId, plan: "gold", expiresOn: null },
      { tenantId, plan: null, expiresOn: null },
      { tenantId, plan: "commercial", expiresOn: "2027-02-30" },
      { tenantId, plan: "commercial", expiresOn: "2027/01/01" },
      { tenantId, plan: "commercial", expiresOn: 1798761600 }
    ]) {
      assert.equal((await license(body, admin)).status, 400, JSON.stringify(body));
    }
    assert.equal((await license({ tenantId: "nope", plan: "commercial", expiresOn: null }, admin)).status, 404);
    assert.equal((await call("/api/super/tenants/license", { ...json(null), cookie: admin })).status, 404, "a null body is an empty request");
    assert.equal((await findTenantBySubdomain(db, "greenwood"))!.license_plan ?? null, before!.license_plan ?? null, "nothing changed");

    // Room for more workstations than Free covers; those from earlier tests count as seen long ago.
    await updateTenant(db, tenantId, { workstation_limit: 200 });
    await db.prepare("UPDATE client_devices SET last_seen = 0 WHERE tenant_id = ?").bind(tenantId).run();
    const tokens = new Map<string, string>();
    for (let i = 1; i <= PRICING.freeWorkstations + 2; i++) {
      const clientId = `PC-PLAN-${i}`;
      const enrolled = await callJson("/api/devices/enroll", json({ subdomain: "greenwood", enrollmentKey, clientId }));
      assert.equal(enrolled.res.status, 200, clientId);
      tokens.set(clientId, enrolled.data.deviceToken);
      // Seen in order: PC-PLAN-1 least recently.
      await call("/api/telemetry?tenant=greenwood", { ...json({ clientId }), bearer: enrolled.data.deviceToken });
      await db.prepare("UPDATE client_devices SET last_seen = ? WHERE tenant_id = ? AND client_id = ?").bind(1_000 + i, tenantId, clientId).run();
    }
    const enrolled = await countEnrolledWorkstations(db, tenantId);
    assert.ok(enrolled > PRICING.freeWorkstations);

    const ended = day(-1);
    assert.equal((await license({ tenantId, plan: "subscriber", expiresOn: ended }, admin)).status, 200);
    const unlicensed = await db.prepare("SELECT client_id FROM unlicensed_workstations WHERE tenant_id = ?").bind(tenantId).all<{ client_id: string }>();
    assert.equal(unlicensed.results.length, enrolled - PRICING.freeWorkstations, "Free covers five; the rest wait");
    const waiting = new Set(unlicensed.results.map((r) => r.client_id));
    assert.ok(!waiting.has(`PC-PLAN-${PRICING.freeWorkstations + 2}`), "the workstation seen most recently keeps its licence");

    const refused = await callJson("/api/devices/enroll", json({ subdomain: "greenwood", enrollmentKey, clientId: "PC-LAPSED" }));
    assert.equal(refused.res.status, 403, "no new workstation");
    assert.match(refused.data.error, /its Free plan allows/);
    const paused = [...waiting].find((id) => tokens.has(id))!;
    const again = await callJson("/api/devices/enroll", json({ subdomain: "greenwood", enrollmentKey, clientId: paused }));
    assert.equal(again.res.status, 200, "a workstation that is already enrolled can enrol again");
    const notice = await callJson("/api/telemetry?tenant=greenwood", { ...json({ clientId: paused }), bearer: again.data.deviceToken });
    assert.equal(notice.res.status, 200);
    assert.match(notice.data.targetUrl, /\/licence-needed\?tenant=greenwood$/, "a workstation beyond the plan shows the notice");
    assert.equal(notice.data.broadcastUrl, notice.data.targetUrl);
    assert.deepEqual(notice.data.whitelist, [new URL(notice.data.targetUrl).hostname], "and nothing else");
    const page = await call(`/licence-needed?tenant=greenwood`);
    assert.equal(page.status, 200);
    assert.match(await page.text(), /<strong>Greenwood Holdings<\/strong> has more workstations enrolled than its Lab Kiosk plan covers/);

    const viewer = await callJson("/console/remote?tenant=greenwood&clientId=WS-R", { cookie: orgSessionCookie });
    assert.equal(viewer.res.status, 403, "no Remote Control session");
    assert.match(viewer.data.error, /Subscription plan of .* ended on/);
    const opened = await call("/api/clients/remote-session?tenant=greenwood", { ...json({ clientId: "WS-R" }), cookie: orgSessionCookie });
    assert.equal(opened.status, 403);

    const consolePage = await (await call("/admin/workstations?tenant=greenwood", { cookie: orgSessionCookie })).text();
    assert.match(consolePage, /id="license-notice"[\s\S]*Plan ended/);
    const superPage = await (await call("/super/organizations", { cookie: admin })).text();
    assert.match(superPage, new RegExp(`Subscription, ended ${ended}`));
    assert.match(superPage, /class="menu-item btn-license"/);

    // The administrator chooses which workstations keep their licence.
    const moved = await callJson("/api/plan/licence?tenant=greenwood", { ...json({ clientId: paused }), cookie: orgSessionCookie });
    assert.equal(moved.res.status, 200, JSON.stringify(moved.data));
    assert.equal(moved.data.displaced, "PC-PLAN-" + [...Array(PRICING.freeWorkstations + 2).keys()].map((i) => i + 1).find((i) => !waiting.has(`PC-PLAN-${i}`)));
    const back = await callJson("/api/telemetry?tenant=greenwood", { ...json({ clientId: paused }), bearer: again.data.deviceToken });
    assert.doesNotMatch(back.data.targetUrl, /licence-needed/, "the workstation given the licence leaves the notice");
    assert.equal((await callJson("/api/plan/licence?tenant=greenwood", { ...json({ clientId: paused }), cookie: orgSessionCookie })).res.status, 409);

    const soon = day(10);
    assert.equal((await license({ tenantId, plan: "commercial", expiresOn: soon }, admin)).status, 200);
    const left = await db.prepare("SELECT COUNT(*) AS n FROM unlicensed_workstations WHERE tenant_id = ?").bind(tenantId).first<{ n: number }>();
    assert.equal(Number(left!.n), 0, "a plan in force licenses them all again");
    const reminded = await (await call("/admin/workstations?tenant=greenwood", { cookie: orgSessionCookie })).text();
    assert.match(reminded, new RegExp(`Plan ending soon[\\s\\S]*ends on ${soon}`));
    const allowed = await call("/api/devices/enroll", json({ subdomain: "greenwood", enrollmentKey, clientId: "PC-LAPSED" }));
    assert.equal(allowed.status, 200, "a plan in force enrols as before");

    assert.equal((await license({ tenantId, plan: "education", expiresOn: null }, admin)).status, 200);
    const quiet = await (await call("/admin/workstations?tenant=greenwood", { cookie: orgSessionCookie })).text();
    assert.doesNotMatch(quiet, /id="license-notice"/, "no end date, no notice");
    assert.equal((await call("/console/remote?tenant=greenwood&clientId=WS-R", { cookie: orgSessionCookie })).status, 200);

    assert.equal((await license({ tenantId, plan: "free", expiresOn: "2030-01-01" }, admin)).status, 200, "free takes no end date");
    assert.equal((await findTenantBySubdomain(db, "greenwood"))!.license_plan ?? null, null);

    const { data: logs } = await callJson("/api/audit-logs?tenant=greenwood", { cookie: orgSessionCookie });
    const entries = logs.logs as any[];
    assert.ok(entries.some((l) => l.action === "device.enroll_limit" && /client=PC-LAPSED .*plan=free/.test(l.details)));
    assert.ok(entries.some((l) => l.action === "tenant.license" && /plan=subscriber expires=/.test(l.details)));
    assert.ok(entries.some((l) => l.action === "plan.licence_move"));
    for (const clientId of [...tokens.keys(), "PC-LAPSED"]) {
      await call("/api/clients/remove?tenant=greenwood", { ...json({ clientId }), cookie: orgSessionCookie });
    }
    await updateTenant(db, tenantId, { license_plan: before!.license_plan ?? null, license_expires_at: null, workstation_limit: before!.workstation_limit });
    await db.prepare("DELETE FROM unlicensed_workstations WHERE tenant_id = ?").bind(tenantId).run();
  });

  test("Only the organization's administrators use Remote Control, never other staff", async () => {
    const staff = async (role: string, email: string) => {
      const { data } = await callJson("/api/tenant/staff?tenant=greenwood", {
        ...json({ name: role, email, password: "StaffPassword123!", role, permissions: ["workstations"] }),
        cookie: orgSessionCookie
      });
      assert.equal(data.status, "ok", JSON.stringify(data));
      const login = await signIn({ email, password: "StaffPassword123!" });
      return { id: data.operator.id as string, cookie: (await sessionOf(login)) };
    };
    const operator = await staff("operator", "rc-operator@greenwood.example");
    const admin = await staff("org_admin", "rc-admin@greenwood.example");

    const viewer = await callJson("/console/remote?tenant=greenwood&clientId=WS-R", { cookie: operator.cookie });
    assert.equal(viewer.res.status, 403, "an operator with the workstations permission is refused");
    assert.match(viewer.data.error, /Only an administrator/);
    const opened = await call("/api/clients/remote-session?tenant=greenwood", { ...json({ clientId: "WS-R" }), cookie: operator.cookie });
    assert.equal(opened.status, 403);
    const socket = await call(`/api/console/remote?tenant=greenwood&clientId=WS-R&session=${"e".repeat(64)}`, {
      headers: { Upgrade: "websocket", Origin: BASE },
      cookie: operator.cookie
    });
    assert.equal(socket.status, 403);
    const operatorPage = await (await call("/admin/workstations?tenant=greenwood", { cookie: operator.cookie })).text();
    assert.match(operatorPage, /const CAN_REMOTE_CONTROL = false;/, "the console offers it no Remote Control");

    assert.equal((await call("/console/remote?tenant=greenwood&clientId=WS-R", { cookie: admin.cookie })).status, 200, "an org_admin may");
    const adminPage = await (await call("/admin/workstations?tenant=greenwood", { cookie: admin.cookie })).text();
    assert.match(adminPage, /const CAN_REMOTE_CONTROL = true;/);
    const ownerPage = await (await call("/admin/workstations?tenant=greenwood", { cookie: orgSessionCookie })).text();
    assert.match(ownerPage, /const CAN_REMOTE_CONTROL = true;/, "and so may the owner");

    for (const member of [operator, admin]) {
      await callJson(`/api/tenant/staff/${member.id}?tenant=greenwood`, { method: "DELETE", cookie: orgSessionCookie });
    }
  });

  test("The Remote Control viewer is framed only by the console and loads noVNC from this site", async () => {
    assert.ok([401, 403].includes((await call("/console/remote?tenant=greenwood&clientId=WS-R")).status));
    assert.ok([401, 403].includes((await call("/console/remote?tenant=greenwood&clientId=WS-R", { cookie: rivalSessionCookie })).status));
    assert.equal((await call("/console/remote?tenant=greenwood&clientId=%3Cx%3E", { cookie: orgSessionCookie })).status, 400);
    const res = await call("/console/remote?tenant=greenwood&clientId=WS-R", { cookie: orgSessionCookie });
    assert.equal(res.status, 200);
    const csp = res.headers.get("content-security-policy") || "";
    assert.match(csp, /script-src 'nonce-[^']+' 'self'/);
    assert.match(csp, /frame-ancestors 'self'/);
    assert.equal(res.headers.get("x-frame-options"), "SAMEORIGIN");
    const html = await res.text();
    assert.match(html, /<script type="module" nonce="[^"]+">\s*import RFB from "\/novnc\/core\/rfb\.js";/);
    assert.ok(!/ on[a-z]+="/.test(html), "no inline handlers");

    // Every other page still refuses to be framed.
    const grid = await call("/admin/workstations?tenant=greenwood", { cookie: orgSessionCookie });
    assert.match(grid.headers.get("content-security-policy") || "", /frame-ancestors 'none'/);
    assert.match(grid.headers.get("content-security-policy") || "", /frame-src 'self';/);

    // noVNC itself comes from static assets, and only from there.
    assert.equal((await call("/novnc/core/rfb.js")).status, 404, "no assets binding, nothing served");
    const served: string[] = [];
    const assetsEnv = {
      ...mockEnv,
      ASSETS: { fetch: async (req: Request) => { served.push(new URL(req.url).pathname); return new Response("export default 1;", { headers: { "Content-Type": "text/javascript" } }); } }
    } as unknown as Env;
    const asset = await worker.fetch(request("/novnc/core/rfb.js"), assetsEnv);
    assert.equal(asset.status, 200);
    assert.equal(asset.headers.get("x-content-type-options"), "nosniff");
    assert.deepEqual(served, ["/novnc/core/rfb.js"]);
  });

  // --------------------------------------------------------- suspend organization

  test("Lets the super admin suspend and reactivate an organization", async () => {
    const meRes = await callJson("/api/auth/me", { cookie: orgSessionCookie });
    const tenantId = meRes.data.tenant.id;

    const asOperator = await call("/api/super/tenants/suspend", { ...json({ tenantId }), cookie: orgSessionCookie });
    assert.equal(asOperator.status, 403);

    const suspend = await callJson("/api/super/tenants/suspend", { ...json({ tenantId }), cookie: superSessionCookie });
    assert.equal(suspend.res.status, 200);
    assert.equal(suspend.data.tenantStatus, "suspended");

    const portal = await call("/?tenant=greenwood");
    assert.equal(portal.status, 403);
    assert.match(await portal.text(), /Organization Suspended/);
    const telem = await call("/api/telemetry", { ...json({}), bearer: deviceToken });
    assert.equal(telem.status, 403);
    const enrol = await call("/api/devices/enroll", json({ subdomain: "greenwood", enrollmentKey, clientId: "PC-SUSPENDED" }));
    assert.equal(enrol.status, 403);

    const again = await call("/api/super/tenants/suspend", { ...json({ tenantId }), cookie: superSessionCookie });
    assert.equal(again.status, 400, "a suspended organization cannot be suspended twice");

    const reactivate = await callJson("/api/super/tenants/reactivate", { ...json({ tenantId }), cookie: superSessionCookie });
    assert.equal(reactivate.res.status, 200);
    assert.equal((await call("/?tenant=greenwood")).status, 200);
    assert.equal((await call("/api/telemetry", { ...json({}), bearer: deviceToken })).status, 200);
  });

  // ------------------------------------------------------------ housekeeping

  test("Status checks: each component is checked, and a failure is a result, not an error", async () => {
    const db = getDatabase(mockEnv);
    const hub = (ok: boolean) =>
      ({
        idFromName: (name: string) => name,
        get: () => ({ fetch: async (url: string) => (ok && url.endsWith("/ping") ? new Response("{}") : new Response("no", { status: 500 })) })
      }) as unknown as DurableObjectNamespace;
    const releases = (ok: boolean) =>
      ({ list: async () => { if (!ok) throw new Error("bucket gone"); return { objects: [] }; } }) as unknown as R2Bucket;
    const good = await checkComponents({ ...mockEnv, ORG_HUB: hub(true), RELEASES: releases(true) }, db);
    assert.deepEqual(good.map((r) => [r.component, r.ok]), [["console", true], ["workstations", true], ["email", true], ["updates", true]]);
    const bad = await checkComponents({ ...mockEnv, ORG_HUB: hub(false), RELEASES: releases(false) }, db);
    assert.equal(bad.find((r) => r.component === "workstations")!.ok, false);
    assert.match(bad.find((r) => r.component === "updates")!.detail!, /bucket gone/);
    assert.equal((await checkComponents(mockEnv, db)).some((r) => r.component === "updates"), false, "no releases bucket, no Updates row");

    // Counted per day: two rounds today, one of them failing.
    const at = Math.floor(Date.now() / 1000);
    await recordStatusChecks(db, good, at);
    await recordStatusChecks(db, bad, at);
    const env = { ...mockEnv, RELEASES: releases(true) };
    const updates = (await componentStatuses(env, db, at)).find((c) => c.component === "updates")!;
    assert.equal(updates.ok, false, "the latest round decides the state");
    assert.equal(updates.days.length, 90);
    assert.deepEqual(updates.days[89], { day: new Date(at * 1000).toISOString().slice(0, 10), checks: 2, failures: 1 });
    assert.equal(updates.days[0], null);

    // The 5-minute cron runs only the checks.
    await worker.scheduled({ cron: "*/5 * * * *" } as ScheduledEvent, mockEnv);
    const latest = await db.prepare("SELECT ok FROM status_latest WHERE component = 'console'").first<{ ok: number }>();
    assert.equal(latest!.ok, 1);
    const page = await call("/status", { headers: { Accept: "text/html" } });
    assert.equal(page.status, 200);
    const html = await page.text();
    assert.match(html, /Console and sign-in/);
    assert.match(html, /No incidents in the last 90 days/);
    assert.match(html, /href="\/status"/, "the footer links it");

    const health = await call("/api/health");
    assert.equal(health.status, 200);
    assert.deepEqual(await health.json(), { status: "ok" });
    assert.equal(health.headers.get("Cache-Control"), "no-store");
  });

  test("A super admin posts incidents; an open one shows on /status and in every console until resolved", async () => {
    const admin = await superCookie();
    const open = (body: unknown, cookie?: string) => call("/api/super/status/incidents", { ...json(body), ...(cookie ? { cookie } : {}) });
    const incident = { title: "Workstations cannot connect", impact: "major", body: "We are looking into it." };
    assert.equal((await open(incident)).status, 401);
    assert.equal((await open(incident, orgSessionCookie)).status, 403);
    assert.equal((await open({ ...incident, title: " " }, admin)).status, 400);
    assert.equal((await open({ ...incident, impact: "total" }, admin)).status, 400);
    assert.equal((await open({ ...incident, body: "" }, admin)).status, 400);
    const created = await callJson("/api/super/status/incidents", { ...json(incident), cookie: admin });
    assert.equal(created.res.status, 200);
    const id = created.data.id as string;
    assert.equal(created.data.incidents[0].status, "investigating");

    const console1 = await (await call("/admin/workstations?tenant=greenwood", { cookie: orgSessionCookie })).text();
    assert.ok(console1.includes('id="incident-banner"') && console1.includes("Workstations cannot connect"));
    assert.ok(console1.includes("callout-danger"), "a major incident is red");
    const page = await (await call("/status", { headers: { Accept: "text/html" } })).text();
    assert.match(page, /A major incident is under way/);
    assert.match(page, /We are looking into it\./);

    const update = (body: unknown) => callJson(`/api/super/status/incidents/${id}`, { ...json(body), cookie: admin });
    assert.equal((await update({ status: "fixed", body: "x" })).res.status, 400);
    assert.equal((await update({ status: "identified", body: "" })).res.status, 400);
    assert.equal((await callJson(`/api/super/status/incidents/${crypto.randomUUID()}`, { ...json({ status: "identified", body: "x" }), cookie: admin })).res.status, 404);
    assert.equal((await update({ status: "identified", body: "A certificate expired." })).res.status, 200);
    const resolved = await update({ status: "resolved", body: "Renewed; everything is back." });
    assert.equal(resolved.res.status, 200);
    assert.ok(resolved.data.incidents.find((i: any) => i.id === id).resolved_at);
    assert.equal((await update({ status: "monitoring", body: "Late." })).res.status, 409, "a resolved incident takes no more updates");

    const console2 = await (await call("/admin/workstations?tenant=greenwood", { cookie: orgSessionCookie })).text();
    assert.ok(!console2.includes('id="incident-banner"'));
    const after = await (await call("/status", { headers: { Accept: "text/html" } })).text();
    assert.match(after, /Renewed; everything is back\./);
    assert.doesNotMatch(after, /A major incident is under way/);
    const listed = await callJson("/api/super/status", { cookie: admin });
    assert.equal(listed.data.incidents[0].updates.length, 3);
  });

  test("Last month's summary shows on Workstations in the first half of the month, from recorded usage", async () => {
    const db = getDatabase(mockEnv);
    const tenant = (await db.prepare("SELECT * FROM tenants WHERE subdomain = 'greenwood'").first<any>())!;
    // October 2026, and September for the comparison; nothing else of these months is recorded.
    const rows: Array<[string, string, number, number]> = [
      ["SUM-A", "2026-10-05", 7200, 3],
      ["SUM-B", "2026-10-05", 3600, 2],
      ["SUM-A", "2026-10-20", 1800, 1],
      ["SUM-A", "2026-09-10", 9000, 4]
    ];
    for (const [client, day, active, sessions] of rows) {
      await db
        .prepare("INSERT INTO usage_daily (tenant_id, client_id, day, on_seconds, active_seconds, sessions) VALUES (?, ?, ?, ?, ?, ?)")
        .bind(tenant.id, client, day, active, active, sessions)
        .run();
    }
    // Earlier tests may have filed problems in October too: count those first.
    const earlier = (await db
      .prepare("SELECT COUNT(*) AS n, SUM(CASE WHEN report_state = 'sent' THEN 1 ELSE 0 END) AS sent FROM workstation_issues WHERE tenant_id = ? AND occurred_at >= ? AND occurred_at < ?")
      .bind(tenant.id, Date.UTC(2026, 9, 1) / 1000, Date.UTC(2026, 10, 1) / 1000)
      .first<{ n: number; sent: number | null }>())!;
    await db
      .prepare("INSERT INTO workstation_issues (id, tenant_id, client_id, severity, kind, occurred_at, created_at, report_state) VALUES (?, ?, 'SUM-A', 'error', 'boot', ?, ?, 'sent')")
      .bind(crypto.randomUUID(), tenant.id, Date.UTC(2026, 9, 7) / 1000, Date.UTC(2026, 9, 7) / 1000)
      .run();
    try {
      const nov3 = Date.UTC(2026, 10, 3, 9);
      const summary = (await monthlySummaryFor(db, tenant, nov3))!;
      assert.equal(summary.month, "2026-10");
      assert.equal(summary.label, "October 2026");
      assert.equal(summary.activeHours, 3.5);
      assert.equal(summary.previousActiveHours, 2.5);
      assert.equal(summary.sessions, 6);
      assert.equal(summary.workstations, 2);
      assert.deepEqual(summary.busiestDay, { day: "2026-10-05", activeHours: 3 });
      assert.equal(summary.problems, Number(earlier.n) + 1);
      assert.equal(summary.bugReports, Number(earlier.sent ?? 0) + 1);
      assert.equal(await monthlySummaryFor(db, tenant, Date.UTC(2026, 10, 15)), null, "only in the first 14 days");
      assert.equal(await monthlySummaryFor(db, { ...tenant, summary_dismissed_month: "2026-10" }, nov3), null);
      assert.equal(await monthlySummaryFor(db, tenant, Date.UTC(2026, 7, 3)), null, "a month without usage has no summary");

      mock.timers.enable({ apis: ["Date"], now: nov3 });
      try {
        const grid = await (await call("/admin/workstations?tenant=greenwood", { cookie: orgSessionCookie })).text();
        assert.ok(grid.includes('id="monthly-summary"'));
        assert.match(grid, /October 2026 at a glance/);
        assert.match(grid, /3\.5 hours<\/strong> of use on 2 workstations, up 40% on the month before/);
        assert.match(grid, /Busiest day: <strong>Monday 5 October<\/strong>/);
        assert.equal((await call("/api/tenant/monthly-summary/dismiss?tenant=greenwood", { ...json({ month: "2026-09" }), cookie: orgSessionCookie })).status, 400);
        assert.equal((await call("/api/tenant/monthly-summary/dismiss?tenant=greenwood", { ...json({ month: "2026-10" }), cookie: orgSessionCookie })).status, 200);
        const later = await (await call("/admin/workstations?tenant=greenwood", { cookie: orgSessionCookie })).text();
        assert.ok(!later.includes('id="monthly-summary"'), "dismissed until next month");
      } finally {
        mock.timers.reset();
      }
    } finally {
      await db.prepare("DELETE FROM usage_daily WHERE tenant_id = ? AND client_id LIKE 'SUM-%'").bind(tenant.id).run();
      await db.prepare("DELETE FROM workstation_issues WHERE tenant_id = ? AND client_id = 'SUM-A'").bind(tenant.id).run();
      await db.prepare("UPDATE tenants SET summary_dismissed_month = NULL WHERE id = ?").bind(tenant.id).run();
    }
  });

  test("Runs the scheduled housekeeping handler", async () => {
    await worker.scheduled({} as ScheduledEvent, mockEnv);
    const me = await callJson("/api/auth/me", { cookie: orgSessionCookie });
    assert.ok(me.data.user, "a live session survives housekeeping");
  });

  // ---------------------------------------------------- throttles (run last)

  test("Throttles repeated failed enrolments from one address", async () => {
    let throttled = false;
    for (let i = 0; i < 15 && !throttled; i++) {
      const res = await call(
        "/api/devices/enroll",
        json({ subdomain: "greenwood", enrollmentKey: "AAAAA-BBBBB-CCCCC-DDDDD", clientId: `PC-BAD-${i}` })
      );
      if (res.status === 429) throttled = true;
      else assert.equal(res.status, 401);
    }
    assert.ok(throttled, "repeated wrong keys must eventually answer 429");
  });

  test("Throttles repeated registrations from one address", async () => {
    let throttled = false;
    for (let i = 0; i < 15 && !throttled; i++) {
      const res = await call(
        "/api/auth/register",
        json(signupBody({ name: `Bulk ${i}`, email: `bulk-${i}@example.com`, password: "BulkRegisterPass123!", subdomain: `bulk-${i}` }))
      );
      if (res.status === 429) throttled = true;
      else assert.equal(res.status, 400, "no code was sent for these, so each is refused");
    }
    assert.ok(throttled, "mass registration from one address must eventually answer 429");
  });

  test("Refuses to run without a database binding unless explicitly allowed", async () => {
    await assert.rejects(
      () => worker.fetch(request("/"), { DEFAULT_DOMAIN: "labkiosk.org" } as Env),
      /No D1 database bound/
    );
  });

  test("Refuses to serve a bound database that has not been migrated", async () => {
    const empty = createLocalD1Database();
    await assert.rejects(
      () => worker.fetch(request("/api/status"), { DEFAULT_DOMAIN: "labkiosk.org", DB: empty, SUPER_ADMIN_EMAIL: "a@b.co", SUPER_ADMIN_PASSWORD: "x" } as Env),
      /migrations apply/
    );
  });

  /** A database that counts every call the Worker makes on it. */
  function countingDatabase(db: D1Database) {
    let calls = 0;
    const counted = new Proxy(db, {
      get(target, property, receiver) {
        const value = Reflect.get(target, property, receiver);
        if (typeof value !== "function") return value;
        return (...args: unknown[]) => {
          calls++;
          return value.apply(target, args);
        };
      }
    });
    return { db: counted, calls: () => calls };
  }

  test("A new isolate answers public pages and static files without touching the database", async () => {
    const migrated = createLocalD1Database();
    await initSchema(migrated);
    const counted = countingDatabase(migrated);
    const env = {
      DEFAULT_DOMAIN: "labkiosk.org",
      DB: counted.db,
      SUPER_ADMIN_EMAIL: "owner@example.com",
      SUPER_ADMIN_PASSWORD: "OwnerPassword2026!",
      PASSWORD_PEPPER: "p".repeat(64),
      ORG_HUB: {} as DurableObjectNamespace,
      REMOTE_RELAY: {} as DurableObjectNamespace,
      ASSETS: {} as Fetcher,
      AUDIT_QUEUE: { send: async () => undefined } as unknown as Queue,
      AUDIT_ARCHIVE: {} as R2Bucket,
      FLEET_METRICS: { writeDataPoint: () => undefined } as AnalyticsEngineDataset,
      AUTH_RATE_LIMITER: { limit: async () => ({ success: true }) } as RateLimit,
      ACCOUNT_RATE_LIMITER: { limit: async () => ({ success: true }) } as RateLimit,
      CUSTOM_HOSTNAMES: {} as Workflow,
      CF_API_TOKEN: "test-token",
      CF_ZONE_ID: "test-zone"
    } as Env;

    for (const path of ["/", "/features", "/pricing", "/login", "/register", "/robots.txt", "/sitemap.xml", "/favicon.svg", SITE_STYLESHEET_PATH]) {
      const res = await worker.fetch(request(path), env);
      assert.equal(res.status, 200, path);
      assert.equal(counted.calls(), 0, `${path} made no database call`);
    }
    // An analytics cookie is not a session.
    const withAnalytics = await worker.fetch(request("/", { cookie: "_ga=GA1.1.1.1" }), env);
    assert.equal(withAnalytics.status, 200);
    assert.equal(counted.calls(), 0, "a visitor's other cookies change nothing");

    // Naming an organization, or being signed in, is not a public page: startup runs.
    await worker.fetch(request("/?tenant=web-demo"), env);
    assert.ok(counted.calls() > 0, "?tenant= runs startup");
  });

  test("Public pages still refuse to serve a misconfigured Worker, and a session still runs startup", async () => {
    const migrated = createLocalD1Database();
    await initSchema(migrated);
    const counted = countingDatabase(migrated);
    const secrets = { DEFAULT_DOMAIN: "labkiosk.org", DB: counted.db, SUPER_ADMIN_EMAIL: "owner@example.com", SUPER_ADMIN_PASSWORD: "OwnerPassword2026!" };
    await assert.rejects(() => worker.fetch(request("/"), secrets as Env), /ORG_HUB/);
    assert.equal(counted.calls(), 0, "the refusal needs no database");
    // The session is checked by startup's database, whatever it turns out to hold.
    await assert.rejects(() => worker.fetch(request("/", { cookie: `${sessionCookieName(true)}=x` }), secrets as Env), /ORG_HUB/);
    assert.ok(counted.calls() > 0, "a session cookie runs startup");
  });

  test("Refuses to seed the default super admin against a real database", async () => {
    const migrated = createLocalD1Database();
    await initSchema(migrated);
    await assert.rejects(
      () => worker.fetch(request("/"), { DEFAULT_DOMAIN: "labkiosk.org", DB: migrated } as Env),
      /SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD must both be set/
    );
    await assert.rejects(
      () => worker.fetch(request("/"), { DEFAULT_DOMAIN: "labkiosk.org", DB: migrated, SUPER_ADMIN_EMAIL: "owner@example.com" } as Env),
      /must both be set/
    );
    // Both secrets are not enough: production also needs its platform bindings,
    // and the refusal names every one that is missing.
    const secrets = {
      DEFAULT_DOMAIN: "labkiosk.org",
      DB: migrated,
      SUPER_ADMIN_EMAIL: "owner@example.com",
      SUPER_ADMIN_PASSWORD: "OwnerPassword2026!"
    };
    await assert.rejects(
      () => worker.fetch(request("/"), secrets as Env),
      (err: Error) =>
        ["ORG_HUB", "REMOTE_RELAY", "ASSETS", "AUDIT_QUEUE", "AUDIT_ARCHIVE", "FLEET_METRICS", "AUTH_RATE_LIMITER", "ACCOUNT_RATE_LIMITER", "CUSTOM_HOSTNAMES", "CF_API_TOKEN", "CF_ZONE_ID"]
          .every((name) => err.message.includes(name))
    );
    const bindings = {
      ...secrets,
      ORG_HUB: {} as DurableObjectNamespace,
      REMOTE_RELAY: {} as DurableObjectNamespace,
      ASSETS: {} as Fetcher,
      AUDIT_QUEUE: { send: async () => undefined } as unknown as Queue,
      AUDIT_ARCHIVE: {} as R2Bucket,
      FLEET_METRICS: { writeDataPoint: () => undefined } as AnalyticsEngineDataset,
      AUTH_RATE_LIMITER: { limit: async () => ({ success: true }) } as RateLimit,
      ACCOUNT_RATE_LIMITER: { limit: async () => ({ success: true }) } as RateLimit,
      CUSTOM_HOSTNAMES: {} as Workflow,
      CF_API_TOKEN: "test-token",
      CF_ZONE_ID: "test-zone"
    };
    // Bound, but without PASSWORD_PEPPER no password can be hashed or checked.
    await assert.rejects(() => worker.fetch(request("/"), bindings as Env), /PASSWORD_PEPPER must be set/);
    await assert.rejects(() => worker.fetch(request("/"), { ...bindings, PASSWORD_PEPPER: "too-short" } as Env), /at least 32 characters/);
    // With the pepper too, the same database serves normally.
    const res = await worker.fetch(request("/"), { ...bindings, PASSWORD_PEPPER: "p".repeat(64) } as Env);
    assert.equal(res.status, 200);
  });

  test("Interface catalogs: only a super admin may upload one", async () => {
    const anonymous = await callJson("/api/super/i18n", json({ tag: "hi-IN", catalog: {} }));
    assert.ok(anonymous.res.status === 401 || anonymous.res.status === 403, "anonymous upload must be refused");

    const organizationAdmin = await callJson("/api/super/i18n", {
      ...json({ tag: "hi-IN", catalog: {} }),
      cookie: orgSessionCookie
    });
    assert.equal(organizationAdmin.res.status, 403, "an organization admin is not a platform admin");
  });

  test("Interface catalogs: a cross-site upload is refused", async () => {
    const res = await worker.fetch(
      new Request(`${BASE}/api/super/i18n`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: superSessionCookie,
          Origin: "https://evil.example"
        },
        body: JSON.stringify({ tag: "hi-IN", catalog: {} })
      }),
      mockEnv
    );
    assert.equal(res.status, 403);
  });

  test("Interface catalogs: a malformed one is rejected rather than stored", async () => {
    const badTag = await callJson("/api/super/i18n", {
      ...json({ tag: "not a tag", catalog: {} }),
      cookie: superSessionCookie
    });
    assert.equal(badTag.res.status, 400);

    const badValue = await callJson("/api/super/i18n", {
      ...json({ tag: "hi-IN", catalog: { "bar.home": 42 } }),
      cookie: superSessionCookie
    });
    assert.equal(badValue.res.status, 400);
    assert.match(badValue.data.error, /not a string/);

    const notAnObject = await callJson("/api/super/i18n", {
      ...json({ tag: "hi-IN", catalog: ["bar.home"] }),
      cookie: superSessionCookie
    });
    assert.equal(notAnObject.res.status, 400);
  });

  test("Interface catalogs: uploaded once, any workstation can fetch it without a session", async () => {
    const upload = await callJson("/api/super/i18n", {
      ...json({
        tag: "hi-IN",
        name: "\\u0939\\u093f\\u0928\\u094d\\u0926\\u0940",
        catalog: {
          _meta: { name: "\\u0939\\u093f\\u0928\\u094d\\u0926\\u0940", direction: "ltr" },
          "bar.home": "\\u092e\\u0941\\u0916\\u094d\\u092f \\u092a\\u0943\\u0937\\u094d\\u0920"
        }
      }),
      cookie: superSessionCookie
    });
    assert.equal(upload.res.status, 200);
    assert.equal(upload.data.entries, 1, "_meta is not counted as a string");

    // No cookie, no device token: this is what a workstation does before it is
    // enrolled, which is exactly when it needs its interface language.
    const listed = await callJson("/api/i18n");
    assert.equal(listed.res.status, 200);
    assert.ok(listed.data.languages.some((l: any) => l.tag === "hi-IN"));

    const fetched = await callJson("/i18n/hi-IN.json");
    assert.equal(fetched.res.status, 200);
    assert.equal(fetched.data["bar.home"], "\\u092e\\u0941\\u0916\\u094d\\u092f \\u092a\\u0943\\u0937\\u094d\\u0920");
    assert.equal(fetched.data._meta.direction, "ltr");

    const missing = await call("/i18n/zz-ZZ.json");
    assert.equal(missing.status, 404);

    const traversal = await call("/i18n/..%2F..%2Fapi%2Fclients.json");
    assert.equal(traversal.status, 404);
  });

  test("Interface catalogs: only a super admin may withdraw one", async () => {
    const anonymous = await call("/api/super/i18n/hi-IN", { method: "DELETE" });
    assert.ok(anonymous.status === 401 || anonymous.status === 403);

    const removed = await callJson("/api/super/i18n/hi-IN", { method: "DELETE", cookie: superSessionCookie });
    assert.equal(removed.res.status, 200);

    const gone = await call("/i18n/hi-IN.json");
    assert.equal(gone.status, 404);
  });

  test("Interface catalogs: super admin may list catalogs via /api/super/i18n", async () => {
    const anonymous = await call("/api/super/i18n");
    assert.ok(anonymous.status === 401 || anonymous.status === 403);

    const listed = await callJson("/api/super/i18n", { cookie: superSessionCookie });
    assert.equal(listed.res.status, 200);
    assert.ok(Array.isArray(listed.data.languages));
  });

  test("Interface catalogs: super admin console renders catalogs table", async () => {
    await callJson("/api/super/i18n", {
      ...json({
        tag: "fr-FR",
        name: "Français",
        catalog: {
          _meta: { name: "Français", direction: "ltr" },
          "bar.home": "Accueil"
        }
      }),
      cookie: superSessionCookie
    });

    const page = await call("/super/platform?tab=catalogs-list", { cookie: superSessionCookie });
    assert.equal(page.status, 200);
    const html = await page.text();
    assert.ok(html.includes("Workstation Interface Catalogs (i18n)"));
    assert.ok(html.includes("fr-FR"));
    assert.ok(html.includes("Français"));

    await callJson("/api/super/i18n/fr-FR", { method: "DELETE", cookie: superSessionCookie });
  });

  test("Super console renders one tab at a time", async () => {
    // The four panes were emitted together and hidden with an inline `display`,
    // except the organizations directory, which had neither a display rule nor any
    // matching CSS -- so every tenant row rendered on the approvals, catalogs
    // and system pages too.
    const directoryHeading = "Registered Organizations (";

    const organizations = await (await call("/super/organizations", { cookie: superSessionCookie })).text();
    assert.ok(organizations.includes(directoryHeading), "organizations tab shows the directory");

    for (const tab of ["/", "/super/tasks", "/super/mail", "/super/platform", "/super/account"].map((t) => (t === "/" ? "/super" : t))) {
      const res = await call(tab, { cookie: superSessionCookie });
      assert.equal(res.status, 200);
      const body = await res.text();
      assert.ok(!body.includes(directoryHeading), tab + " must not leak the organizations directory");
    }

    const tasks = await (await call("/super/tasks", { cookie: superSessionCookie })).text();
    assert.ok(tasks.includes('data-box="tasks"'), "Tasks shows the task list");
    const support = await (await call("/super/mail", { cookie: superSessionCookie })).text();
    assert.ok(support.includes('data-box="support"'), "Mail shows the conversation list");
    const system = await (await call("/super/platform", { cookie: superSessionCookie })).text();
    assert.ok(!system.includes("Platform Architecture"), "the static architecture card is gone");
    assert.ok(system.includes('id="pane-system-status"') && system.includes('id="pane-catalogs-list"'), "Platform holds status and catalogs");
    // Two-factor sign-in is the account's own page, and every console's profile menu links to it.
    const superAccount = await (await call("/super/account", { cookie: superSessionCookie })).text();
    assert.ok(superAccount.includes('id="two-factor-email"'));
    assert.ok(system.includes('href="/super/account"'));
    // The old addresses land where their views are now.
    for (const [from, to] of [
      ["/super/system", "/super/platform"],
      ["/super/system?tab=system-two-factor", "/super/account"],
      ["/super/system?tab=system-audit", "/super/organizations?tab=org-audit"],
      ["/super/catalogs", "/super/platform?tab=catalogs-list"]
    ]) {
      const moved = await call(from, { cookie: superSessionCookie });
      assert.equal(moved.status, 301, from);
      assert.ok((moved.headers.get("location") || "").endsWith(to), `${from} lands on ${to}`);
    }
    const orgs = await (await call("/super/organizations", { cookie: superSessionCookie })).text();
    assert.ok(orgs.includes('id="pane-org-audit"') && orgs.includes('id="platform-audit-rows"'), "the audit log is under Organizations");
    const workstations = await (await call("/admin/workstations?tenant=greenwood", { cookie: orgSessionCookie })).text();
    assert.match(workstations, /href="\/admin\/account(\?tenant=greenwood)?#pane-two-factor-section"/, "the profile menu links to My account");
    // Two-factor sign-in is on My account now; its old Settings address lands there.
    const settings = await (await call("/admin/account?tenant=greenwood", { cookie: orgSessionCookie })).text();
    assert.ok(settings.includes('id="pane-two-factor-section"') && settings.includes('id="two-factor-email"') && settings.includes('id="section-password"'));
    assert.ok(settings.includes('<span class="breadcrumb-page">My account</span>'), "the header names the page");
    const oldTab = await call("/admin/settings?tenant=greenwood&tab=two-factor", { cookie: orgSessionCookie });
    assert.equal(oldTab.status, 301);
    assert.match(oldTab.headers.get("location") || "", /\/admin\/account\?tenant=greenwood$/);
    for (const [tab, to] of [["usage", "usage"], ["issues", "issues"]]) {
      const moved = await call(`/admin/settings?tenant=greenwood&tab=${tab}`, { cookie: orgSessionCookie });
      assert.equal(moved.status, 301);
      assert.match(moved.headers.get("location") || "", new RegExp(`/admin/reports\\?tenant=greenwood&tab=${to}$`));
    }
    for (const page of [system, workstations, settings]) {
      assert.ok(!page.includes("two-factor-modal") && !page.includes("open-two-factor"), "no dialog any more");
    }
    assert.ok(!system.includes('id="inbox"'));
    // The old address of the queue still lands.
    const old = await call("/super/approvals", { cookie: superSessionCookie });
    assert.equal(old.status, 302);
    assert.match(old.headers.get("location") || "", /\/super\/tasks$/);
    const oldSupport = await call("/super/support", { cookie: superSessionCookie });
    assert.equal(oldSupport.status, 302);
    assert.match(oldSupport.headers.get("location") || "", /\/super\/mail$/);
  });

  // ------------------------------------------ modern admin & privacy isolation

  test("The platform has three demos, the super admin opens each, and the old demo is gone", async () => {
    for (const slug of DEMO_SLUGS) {
      const res = await call(`/admin/workstations?tenant=${slug}`, { cookie: superSessionCookie });
      assert.equal(res.status, 200, `the super admin opens ${slug}`);
    }
    const retired = await call("/admin/workstations?tenant=demo", { cookie: superSessionCookie });
    assert.notEqual(retired.status, 200, "there is no `demo` organization any more");

    const directory = await (await call("/super/organizations", { cookie: superSessionCookie })).text();
    for (const slug of DEMO_SLUGS) assert.match(directory, new RegExp(`${slug}\\.labkiosk\\.org`));
    assert.equal((directory.match(/>Open Console</g) || []).length, 3, "one Open Console per demo");
    assert.doesNotMatch(directory, />demo\.labkiosk\.org/);
  });

  test("The local demos have no custom domain", async () => {
    for (const slug of ["local-demo", "docker-demo"]) {
      const html = await (await call(`/admin/settings?tenant=${slug}&tab=domains`, { cookie: superSessionCookie })).text();
      assert.doesNotMatch(html, /id="btn-disconnect-custom"/, `${slug} has no custom domain`);
      assert.match(html, /A custom domain is included in Pro and Custom/, `${slug} has no custom domain in its plan`);
      assert.doesNotMatch(html, /setting-tunnel-domain/, "Settings has no tunnel domain");
    }
  });

  test("No organization can take a demo name, and a demo cannot be renamed or suspended", async () => {
    for (const subdomain of ["demo", ...DEMO_SLUGS]) {
      const squatter = await callJson("/api/auth/register", json(signupBody({ email: "squatter@example.com", subdomain })));
      assert.equal(squatter.res.status, 400, `${subdomain} cannot be registered`);
    }
    for (const subdomain of ["demo", ...DEMO_SLUGS]) {
      const rename = await call("/api/tenant/subdomain?tenant=greenwood", {
        ...json({ subdomain }), cookie: orgSessionCookie
      });
      assert.equal(rename.status, 400, `an organization cannot rename itself to ${subdomain}`);
    }

    const renameDemo = await call("/api/tenant/subdomain?tenant=web-demo", {
      ...json({ subdomain: "web-demo-2" }), cookie: superSessionCookie
    });
    assert.equal(renameDemo.status, 400);

    const directory = await (await call("/super/organizations", { cookie: superSessionCookie })).text();
    const row = directory.slice(directory.indexOf("web-demo.labkiosk.org"));
    const demoId = row.match(/data-tenant="([^"]+)"/)![1];
    const suspend = await call("/api/super/tenants/suspend", { ...json({ tenantId: demoId }), cookie: superSessionCookie });
    assert.equal(suspend.status, 400);

  });

  test("Startup never adopts a demo name another organization already holds", async () => {
    const db = createLocalD1Database();
    await initSchema(db);
    const platform = await createUser(db, { email: "platform@example.com", password: "PlatformPassword123!", name: "Platform", role: "super_admin" }, passwordPepper(mockEnv));
    const earlierPlatform = await createUser(db, { email: "old-platform@example.com", password: "PlatformPassword123!", name: "Old", role: "super_admin" }, passwordPepper(mockEnv));
    const stranger = await createUser(db, { email: "stranger@example.com", password: "StrangerPassword123!", name: "Stranger" }, passwordPepper(mockEnv));
    await createTenant(db, { userId: stranger.id, name: "Someone Else", subdomain: "web-demo", status: "active" });
    await createTenant(db, { userId: earlierPlatform.id, name: "Local VM Demo", subdomain: "local-demo", status: "active" });

    const demos = await ensureDemoTenants(db, platform.id);
    assert.deepEqual(demos.map((t) => t.subdomain).sort(), ["docker-demo", "local-demo"], "web-demo is not the platform's");
    assert.equal((await findTenantBySubdomain(db, "web-demo"))!.user_id, stranger.id, "left exactly as it was");
    assert.equal((await findTenantBySubdomain(db, "local-demo"))!.user_id, platform.id, "an earlier super admin's demo moves over");
    const docker = (await findTenantBySubdomain(db, "docker-demo"))!;
    assert.equal(docker.user_id, platform.id);
    assert.equal(docker.status, "active");
  });

  test("Super admin is restricted from organization consoles but allowed on the demo organizations", async () => {
    // 1. Super admin attempts to access greenwood organization console -> 403 Forbidden
    const deniedRes = await call("/admin?tenant=greenwood", { cookie: superSessionCookie });
    assert.equal(deniedRes.status, 403);
    const deniedHtml = await deniedRes.text();
    // The refusal has to say which refusal it is. Telling a platform admin
    // "you do not have access" reads like a broken account rather than the
    // privacy isolation it actually is, and gives no route onward.
    assert.match(deniedHtml, /Platform administrators cannot open an organization console/);
    assert.match(deniedHtml, /only the demo organizations \(web-demo, local-demo, docker-demo\) are available for testing/);
    assert.match(deniedHtml, /Super Admin console/);
    // And it must not claim the account lacks access.
    assert.doesNotMatch(deniedHtml, /You do not have access to that organization(?:'|&#39;)s console/);

    // 2. Super admin accesses demo tenant console -> 200 OK
    const demoRes = await call("/admin?tenant=web-demo", { cookie: superSessionCookie });
    assert.equal(demoRes.status, 200);
    const demoHtml = await demoRes.text();
    assert.match(demoHtml, /<h1 class="page-title">Overview<\/h1>/, "the console opens on its Overview");
  });

  test("Sign-in lands where the request came from, not always on /super", async () => {
    // The landing page used to decide this itself and sent every super admin to
    // /super whatever host they had signed in on. Signing in on demo.<domain> to
    // reach the demo console threw you to the platform console, and nothing in
    // the UI led back. The server decides now: it is the only side that knows
    // the host and which consoles the account may open.
    const login = (body: { email: string; password: string }, headers: Record<string, string> = {}) =>
      signIn(body, mockEnv, headers);

    const superCreds = { email: mockEnv.SUPER_ADMIN_EMAIL!, password: mockEnv.SUPER_ADMIN_PASSWORD! };

    // On the apex, a super admin belongs in the platform console.
    const onApex = await (await login(superCreds)).json();
    assert.equal(destination((onApex as { redirect: string }).redirect), "/super");

    // On the demo subdomain, they belong in the console they were looking at.
    const onDemo = await (await login(superCreds, { host: "web-demo.labkiosk.org" })).json();
    assert.equal(
      destination((onDemo as { redirect: string }).redirect),
      "https://web-demo.labkiosk.org/admin",
      "a super admin signing in on demo must land on the demo console"
    );

    // On any other organization, Rule 2 applies: they may not open it, so /super.
    const onGreenwood = await (await login(superCreds, { host: "greenwood.labkiosk.org" })).json();
    assert.equal(
      destination((onGreenwood as { redirect: string }).redirect),
      "/super",
      "a super admin must never be sent into an organization they cannot open"
    );

    // An organization admin still lands on their own console wherever they signed in.
    const asOrganization = await (await login(
      { email: "operator@greenwood.example", password: "OrganizationPassword123!" },
      { host: "labkiosk.org" }
    )).json();
    assert.equal(destination((asOrganization as { redirect: string }).redirect), "https://greenwood.labkiosk.org/admin");
  });

  test("Sign-in honours the organization the page was showing, not just the host", async () => {
    // The first version of this fix only read the Host header, and the sign-in
    // POST goes to /api/auth/login with no query string. So on a dev host, and
    // on the apex with ?tenant=web-demo, the server still saw no organization and sent a
    // super admin to /super -- which is the whole complaint, unfixed. The page
    // now sends the organization it was showing.
    const login = (body: { email: string; password: string; tenant?: string }) => signIn(body);

    const creds = { email: mockEnv.SUPER_ADMIN_EMAIL!, password: mockEnv.SUPER_ADMIN_PASSWORD! };

    const viaBody = await (await login({ ...creds, tenant: "web-demo" })).json();
    assert.equal(
      destination((viaBody as { redirect: string }).redirect),
      "https://web-demo.labkiosk.org/admin",
      "the page said it was showing demo, so that is where the sign-in belongs"
    );

    // The hint is a hint. It cannot open an organization Rule 2 keeps them out of.
    const notAllowed = await (await login({ ...creds, tenant: "greenwood" })).json();
    assert.equal(
      destination((notAllowed as { redirect: string }).redirect),
      "/super",
      "a client-supplied organization must not route a super admin into it"
    );

    // Nor does an organization admin get moved by one.
    const operator = await (await login({
      email: "operator@greenwood.example",
      password: "OrganizationPassword123!",
      tenant: "web-demo"
    })).json();
    assert.equal(
      destination((operator as { redirect: string }).redirect),
      "https://greenwood.labkiosk.org/admin",
      "an organization admin goes to their own console whatever the page claimed"
    );
  });

  test("A signed-out operator can follow /admin all the way to a sign-in form", async () => {
    // The whole chain, because every link in it was broken independently and
    // each one on its own looked fine.

    // 1. /admin while signed out redirects to the sign-in page, naming the organization.
    const bounced = await call("/admin", { headers: { host: "web-demo.labkiosk.org" } });
    assert.equal(bounced.status, 302);
    const target = bounced.headers.get("Location")!;
    assert.match(target, /login=1/);
    assert.match(target, /tenant=web-demo/);

    // 2. That target must actually render a sign-in form. Naming an organization used
    //    to route it to that organization's own page -- the portal before the
    //    homepage existed, the homepage after -- so this link never reached one.
    const page = await call(new URL(target).pathname + new URL(target).search);
    assert.equal(page.status, 200);
    const html = await page.text();
    assert.match(html, /id="login-form"/, "the sign-in redirect must reach a sign-in form");
    assert.doesNotMatch(html, /Open User Portal/, "it must not be the organization homepage");
    // Not asserting the absence of the app grid text here: the landing page's
    // own live simulator mimics the portal and legitimately contains it.

    // 3. And the page has to tell the server which organization it was showing, or the
    //    sign-in lands on /super however the rest of this works.
    assert.match(html, /currentTenantSlug/, "the page must send its tenant with the sign-in");
  });

  test("Redirects /admin on apex domain to appropriate tenant subdomain or super console", async () => {
    // Organization admin without tenant query param on apex -> 302 to https://greenwood.labkiosk.org/admin
    const organizationRes = await call("/admin", { cookie: orgSessionCookie });
    assert.equal(organizationRes.status, 302);
    assert.equal(organizationRes.headers.get("Location"), "https://greenwood.labkiosk.org/admin");

    // Super admin without tenant query param on apex -> 302 to https://labkiosk.org/super
    const superRes = await call("/admin", { cookie: superSessionCookie });
    assert.equal(superRes.status, 302);
    assert.equal(superRes.headers.get("Location"), "https://labkiosk.org/super");

    // Super admin accessing organization admin sub-routes (/admin/workstations, /admin/broadcast, etc.)
    // without tenant query param -> 302 to demo organization console (NOT to /super)
    const superWorkstationsRes = await call("/admin/workstations", { cookie: superSessionCookie });
    assert.equal(superWorkstationsRes.status, 302);
    assert.equal(superWorkstationsRes.headers.get("Location"), "https://labkiosk.org/admin/workstations?tenant=web-demo");

    const superAppsWebRes = await call("/admin/apps-web", { cookie: superSessionCookie });
    assert.equal(superAppsWebRes.status, 302);
    assert.equal(superAppsWebRes.headers.get("Location"), "https://labkiosk.org/admin/apps-web?tenant=web-demo");

    const superLegacyBroadcastRes = await call("/admin/broadcast", { cookie: superSessionCookie });
    assert.equal(superLegacyBroadcastRes.status, 302);
    assert.equal(superLegacyBroadcastRes.headers.get("Location"), "https://labkiosk.org/admin/apps-web?tab=broadcast");

    // Super admin on dev host visiting /admin/workstations without tenant param -> 302 to ?tenant=web-demo
    const devReq = new Request("http://localhost:8787/admin/workstations", {
      headers: { Cookie: plainCookie(superSessionCookie), Host: "localhost:8787" }
    });
    const devRes = await worker.fetch(devReq, mockEnv);
    assert.equal(devRes.status, 302);
    assert.equal(devRes.headers.get("Location"), "http://localhost:8787/admin/workstations?tenant=local-demo");

    // Super admin in demo console on apex domain preserves ?tenant=web-demo across all navigation links
    const demoApexRes = await call("/admin?tenant=web-demo", { cookie: superSessionCookie });
    assert.equal(demoApexRes.status, 200);
    const demoApexHtml = await demoApexRes.text();
    assert.match(demoApexHtml, /href="\/admin\/workstations\?tenant=web-demo"/);
    assert.match(demoApexHtml, /href="\/admin\/apps-web\?tenant=web-demo"/);
    assert.match(demoApexHtml, /href="\/admin\/staff\?tenant=web-demo"/);
    assert.match(demoApexHtml, /href="\/admin\/settings\?tenant=web-demo"/);
  });

  test("Renders all dedicated multi-page organization admin sub-routes with CSP nonces", async () => {
    const routes = [
      ["/admin/workstations?tenant=greenwood", /<h1 class="page-title">Workstations<\/h1>/],
      ["/admin/apps-web?tenant=greenwood", /<h1 class="page-title">Apps &amp; Web<\/h1>/],
      ["/admin/staff?tenant=greenwood", /Staff &amp; Delegation/],
      ["/admin/settings?tenant=greenwood", /<h1 class="page-title">Settings<\/h1>/]
    ] as const;

    for (const [route, pattern] of routes) {
      const res = await call(route, { cookie: orgSessionCookie });
      assert.equal(res.status, 200, `${route} should return 200`);
      const csp = res.headers.get("Content-Security-Policy") || "";
      assert.match(csp, /script-src 'nonce-[^']+'/);
      const html = await res.text();
      assert.match(html, pattern, `${route} should contain expected heading`);
    }

    // Legacy routes 302 redirect to /admin/apps-web?tab=...
    for (const legacy of ["/admin/broadcast", "/admin/portal", "/admin/whitelist"]) {
      const res = await call(`${legacy}?tenant=greenwood`, { cookie: orgSessionCookie });
      assert.equal(res.status, 302, `${legacy} should return 302`);
      assert.match(res.headers.get("Location") || "", /\/admin\/apps-web\?/);
    }
  });

  test("Manages operators and sub-admin delegation with granular permissions", async () => {
    // 1. Organization admin creates a sub-admin operator with specific permissions
    const { res: createRes, data: createData } = await callJson("/api/tenant/staff?tenant=greenwood", {
      ...json({
        name: "Assistant Operator Bob",
        email: "bob@greenwood.example",
        role: "sub_admin",
        permissions: ["workstations", "broadcast"]
      }),
      cookie: orgSessionCookie
    });
    assert.equal(createRes.status, 200);
    assert.equal(createData.status, "ok");
    const operatorId = createData.operator.id;
    assert.ok(operatorId);
    assert.equal(createData.operator.name, "Assistant Operator Bob");
    assert.deepEqual(createData.operator.permissions, ["workstations", "broadcast"]);

    // 2. List operators for the organization
    const { res: listRes, data: listData } = await callJson("/api/tenant/staff?tenant=greenwood", {
      cookie: orgSessionCookie
    });
    assert.equal(listRes.status, 200);
    assert.ok(Array.isArray(listData.staff));
    const found = listData.staff.find((t: any) => t.id === operatorId);
    assert.ok(found);
    assert.equal(found.role, "sub_admin");

    // 3. Update operator role/permissions
    const { res: updateRes, data: updateData } = await callJson("/api/tenant/staff/update?tenant=greenwood", {
      ...json({
        id: operatorId,
        role: "operator",
        permissions: ["workstations"]
      }),
      cookie: orgSessionCookie
    });
    assert.equal(updateRes.status, 200);
    assert.equal(updateData.status, "ok");

    // 4. Delete the operator
    const { res: delRes, data: delData } = await callJson(`/api/tenant/staff/${operatorId}?tenant=greenwood`, {
      method: "DELETE",
      cookie: orgSessionCookie
    });
    assert.equal(delRes.status, 200);
    assert.equal(delData.status, "ok");

    // 5. Verify deleted from list
    const { data: listAfter } = await callJson("/api/tenant/staff?tenant=greenwood", {
      cookie: orgSessionCookie
    });
    assert.ok(!listAfter.staff.some((t: any) => t.id === operatorId));
  });

  test("Delegated operator login, session scoping, and granular permissions enforcement", async () => {
    // 1. Organization admin creates an operator with password and ONLY workstations permission
    const { res: createRes, data: createData } = await callJson("/api/tenant/staff?tenant=greenwood", {
      ...json({
        name: "Math Operator Alice",
        email: "alice@greenwood.example",
        password: "AlicePassword123!",
        role: "operator",
        permissions: ["workstations"]
      }),
      cookie: orgSessionCookie
    });
    assert.equal(createRes.status, 200);
    assert.equal(createData.status, "ok");
    const operatorId = createData.operator.id;

    // 2. Operator logs in via /api/auth/login
    const { res: loginRes, data: loginData } = await callJson("/api/auth/login", {
      ...json({
        email: "alice@greenwood.example",
        password: "AlicePassword123!"
      })
    });
    assert.equal(loginRes.status, 200);
    assert.equal(loginData.status, "ok");
    assert.equal(loginData.subdomain, "greenwood");

    const operatorCookie = (await sessionOf(loginRes));

    // 3. /api/auth/me returns permissions and tenantRole
    const { res: meRes, data: meData } = await callJson("/api/auth/me", {
      cookie: operatorCookie
    });
    assert.equal(meRes.status, 200);
    assert.equal(meData.user.email, "alice@greenwood.example");
    assert.equal(meData.tenantRole, "operator");
    assert.deepEqual(meData.permissions, ["workstations"]);

    // Settings opens for her too, holding her own two-factor sign-in and nothing of the organization's.
    const ownSettings = await call("/admin/settings?tenant=greenwood", { cookie: operatorCookie });
    assert.equal(ownSettings.status, 200);
    const ownSettingsHtml = await ownSettings.text();
    assert.ok(ownSettingsHtml.includes('id="two-factor-email"'));
    for (const marker of ['id="section-enrollment"', 'id="pane-general"', 'id="org-name"']) {
      assert.ok(!ownSettingsHtml.includes(marker), `${marker} needs the settings permission`);
    }
    // Her own password is hers to change, on My account.
    const ownAccount = await call("/admin/account?tenant=greenwood", { cookie: operatorCookie });
    assert.equal(ownAccount.status, 200);
    assert.ok((await ownAccount.text()).includes('id="section-password"'));
    // Overview opens for her, without the organization's plan or reports.
    const overview = await (await call("/admin?tenant=greenwood", { cookie: operatorCookie })).text();
    assert.match(overview, /<h1 class="page-title">Overview<\/h1>/);
    assert.ok(overview.includes('id="ov-online"') && !overview.includes('id="ov-plan"') && !overview.includes('id="ov-problem-list"'));
    assert.notEqual((await call("/admin/reports?tenant=greenwood", { cookie: operatorCookie, redirect: "manual" })).status, 200, "Reports needs the settings permission");
    assert.equal((await call("/api/workstation-issues?tenant=greenwood", { cookie: operatorCookie })).status, 403);

    // 4. Allowed: Operator can view workstations list via /api/clients
    const { res: clientsRes } = await callJson("/api/clients?tenant=greenwood", {
      cookie: operatorCookie
    });
    assert.equal(clientsRes.status, 200);

    // 5. Allowed: Operator can dispatch workstation lock command
    const { res: lockRes, data: lockData } = await callJson("/api/command?tenant=greenwood", {
      ...json({ target: "all", action: "lock" }),
      cookie: operatorCookie
    });
    assert.equal(lockRes.status, 200);
    assert.equal(lockData.status, "ok");

    // 6. Refused: Operator without 'broadcast' cannot dispatch navigate command
    const { res: navRes } = await callJson("/api/command?tenant=greenwood", {
      ...json({ target: "all", action: "navigate", url: "https://khanacademy.org" }),
      cookie: operatorCookie
    });
    assert.equal(navRes.status, 403);

    // 7. Refused: Operator without 'portal' cannot create portal sites
    const { res: portalRes } = await callJson("/api/portal-sites?tenant=greenwood", {
      ...json({ title: "Alice Site", url: "https://alicesite.org" }),
      cookie: operatorCookie
    });
    assert.equal(portalRes.status, 403);

    // 8. Refused: Operator without 'whitelist' cannot modify allowlist
    const { res: wlRes } = await callJson("/api/whitelist?tenant=greenwood", {
      ...json({ action: "add", domain: "unauthorized.org" }),
      cookie: operatorCookie
    });
    assert.equal(wlRes.status, 403);

    // 9. Refused: Operator without 'settings' cannot modify subdomain or settings
    const { res: subRes } = await callJson("/api/settings/subdomain?tenant=greenwood", {
      ...json({ subdomain: "hacked" }),
      cookie: operatorCookie
    });
    assert.equal(subRes.status, 403);

    // 10. Dashboard navigation: Visiting /admin/apps-web without apps-web perm redirects to /admin
    const appsWebPageRes = await call("/admin/apps-web?tenant=greenwood", {
      cookie: operatorCookie
    });
    assert.equal(appsWebPageRes.status, 302);
    assert.match(appsWebPageRes.headers.get("Location") || "", /\/admin(\?|$)/);

    // 10b. Legacy /admin/broadcast redirects to /admin/apps-web?tab=broadcast
    const bcastPageRes = await call("/admin/broadcast?tenant=greenwood", {
      cookie: operatorCookie
    });
    assert.equal(bcastPageRes.status, 302);
    assert.match(bcastPageRes.headers.get("Location") || "", /\/admin\/apps-web\?.*tab=broadcast/);

    // Clean up operator
    await callJson(`/api/tenant/staff/${operatorId}?tenant=greenwood`, {
      method: "DELETE",
      cookie: orgSessionCookie
    });
  });

  test("Unauthenticated /admin on subdomain redirects to landing page with tenant param", async () => {
    // Simulated subdomain request: Host = greenwood.labkiosk.org
    const req = new Request("https://greenwood.labkiosk.org/admin", {
      headers: { Host: "greenwood.labkiosk.org" }
    });
    const res = await worker.fetch(req, mockEnv);
    assert.equal(res.status, 302);
    const loc = res.headers.get("Location") || "";
    assert.equal(loc, "https://labkiosk.org/?login=1&tenant=greenwood");
  });

  test("An organization changes its own address once a week, and every address it had keeps reaching it", async () => {
    const db = getDatabase(mockEnv);
    const tenantId = (await db.prepare("SELECT id FROM tenants WHERE subdomain = 'greenwood'").first<{ id: string }>())!.id;
    const change = (subdomain: string, cookie = orgSessionCookie, tenant = "greenwood") =>
      callJson(`/api/tenant/subdomain?tenant=${tenant}`, { ...json({ subdomain }), cookie });
    assert.match((await change("ab")).data.error, /3-63 characters/);
    assert.equal((await change("admin")).data.error, ADDRESS_REFUSAL, "a reserved name is refused like any unavailable one");
    assert.equal((await change("p0rn-lab")).data.error, ADDRESS_REFUSAL, "and so is a blocked word");
    const taken = await change("riverside");
    assert.equal(taken.res.status, 409);
    assert.match(taken.data.error, /already taken/);
    assert.equal((await change("greenwood")).res.status, 400, "the current address is no change");
    assert.equal((await change("greenwood-high", rivalSessionCookie)).res.status, 403, "only the organization's own staff");
    for (const gone of ["approve", "reject"]) {
      assert.equal((await call(`/api/super/tenants/${gone}`, { ...json({ tenantId, subdomain: "x-y-z" }), cookie: superSessionCookie })).status, 404, `nothing for the platform to ${gone}`);
    }

    // Changed at once, with no approval.
    const changed = await change("greenwood-high");
    assert.equal(changed.res.status, 200, JSON.stringify(changed.data));
    assert.match(changed.data.consoleUrl, /greenwood-high/);
    let row = await db.prepare("SELECT subdomain, chosen_subdomain, address_changed_at FROM tenants WHERE id = ?").bind(tenantId).first<any>();
    assert.equal(row.subdomain, "greenwood", "the first address stays");
    assert.equal(row.chosen_subdomain, "greenwood-high");
    assert.ok(row.address_changed_at);
    for (const host of ["greenwood", "greenwood-high"]) {
      assert.equal((await call(`/home?tenant=${host}`)).status, 200, `${host} reaches the organization`);
    }

    // Once a week.
    const tooSoon = await change("greenwood-hq");
    assert.equal(tooSoon.res.status, 429);
    assert.match(tooSoon.data.error, /once a week/);
    const settings = await (await call("/admin/settings?tenant=greenwood", { cookie: orgSessionCookie })).text();
    assert.match(settings, /The next change is possible on \d{4}-\d{2}-\d{2}/);
    assert.doesNotMatch(settings, /id="form-subdomain-settings"/);

    // A week later: the address it leaves is retired, and still reaches it; nobody else can take it.
    await db.prepare("UPDATE tenants SET address_changed_at = address_changed_at - 7 * 24 * 3600 WHERE id = ?").bind(tenantId).run();
    assert.equal((await change("greenwood-hq")).res.status, 200);
    row = await db.prepare("SELECT chosen_subdomain FROM tenants WHERE id = ?").bind(tenantId).first<any>();
    assert.equal(row.chosen_subdomain, "greenwood-hq");
    const retired = await db.prepare("SELECT subdomain FROM retired_addresses WHERE tenant_id = ?").bind(tenantId).all<{ subdomain: string }>();
    assert.deepEqual(retired.results.map((r) => r.subdomain), ["greenwood-high"]);
    for (const host of ["greenwood", "greenwood-high", "greenwood-hq"]) {
      assert.equal((await call(`/home?tenant=${host}`)).status, 200, `${host} still reaches the organization`);
    }
    for (const address of ["greenwood-high", "greenwood"]) {
      const squatter = await change(address, rivalSessionCookie, "riverside");
      assert.equal(squatter.res.status, 409, `${address} stays Greenwood's`);
    }
    const signup = await submitSignup({ email: "squat@example.com", subdomain: "greenwood-high" });
    assert.equal(signup.res.status, 409, "nor can a new registration take it");

    // Going back to an earlier address takes it up again.
    await db.prepare("UPDATE tenants SET address_changed_at = address_changed_at - 7 * 24 * 3600 WHERE id = ?").bind(tenantId).run();
    assert.equal((await change("greenwood-high")).res.status, 200);
    const after = await db.prepare("SELECT subdomain FROM retired_addresses WHERE tenant_id = ? ORDER BY subdomain").bind(tenantId).all<{ subdomain: string }>();
    assert.deepEqual(after.results.map((r) => r.subdomain), ["greenwood-hq"]);
    const audit = await db.prepare("SELECT details FROM audit_logs WHERE action = 'tenant.change_address' AND tenant_id = ? ORDER BY rowid DESC LIMIT 1").bind(tenantId).first<{ details: string }>();
    assert.equal(audit!.details, "from=greenwood-hq to=greenwood-high");

    // The rest of the suite uses greenwood's first address only.
    await db.prepare("DELETE FROM retired_addresses WHERE tenant_id = ?").bind(tenantId).run();
    await db.prepare("UPDATE tenants SET chosen_subdomain = NULL, address_changed_at = NULL WHERE id = ?").bind(tenantId).run();
  });

  test("A generated address has no public homepage until a chosen one is granted, and the console says so", async () => {
    const db = getDatabase(mockEnv);
    const tenantId = (await db.prepare("SELECT id FROM tenants WHERE subdomain = 'greenwood'").first<{ id: string }>())!.id;
    const before = await db.prepare("SELECT remote_control_status, feature_tip_dismissed_at FROM tenants WHERE id = ?").bind(tenantId).first<any>();
    await db.prepare("UPDATE tenants SET address_generated = 1, remote_control_status = 'none', feature_tip_dismissed_at = NULL WHERE id = ?").bind(tenantId).run();
    try {
      const root = await (await call("/?tenant=greenwood")).text();
      assert.doesNotMatch(root, /Open User Portal/, "no homepage");
      assert.match(root, /class="portal-title"/, "the root is the portal");
      const settings = await (await call("/admin/settings?tenant=greenwood", { cookie: orgSessionCookie })).text();
      assert.ok(settings.includes('id="homepage-not-live"'));

      // The console tells the organization about both features, never by email.
      const outboxBefore = localOutbox().length;
      const grid = await (await call("/admin/workstations?tenant=greenwood", { cookie: orgSessionCookie })).text();
      assert.ok(grid.includes('id="feature-tip"'));
      assert.match(grid, /Remote Control<\/strong>/);
      assert.match(grid, /Your own address<\/strong>/);
      assert.equal(localOutbox().length, outboxBefore);
      const dismiss = await call("/api/tenant/feature-tip/dismiss?tenant=greenwood", { method: "POST", cookie: orgSessionCookie });
      assert.equal(dismiss.status, 200);
      const later = await (await call("/admin/workstations?tenant=greenwood", { cookie: orgSessionCookie })).text();
      assert.ok(!later.includes('id="feature-tip"'), "dismissed for 30 days");
      await db.prepare("UPDATE tenants SET feature_tip_dismissed_at = ? WHERE id = ?").bind(Math.floor(Date.now() / 1000) - 31 * 24 * 3600, tenantId).run();
      assert.ok((await (await call("/admin/workstations?tenant=greenwood", { cookie: orgSessionCookie })).text()).includes('id="feature-tip"'), "back after 30 days");

      // Granted: the homepage is on, and the tip no longer offers an address.
      await db.prepare("UPDATE tenants SET chosen_subdomain = 'greenwood-hq' WHERE id = ?").bind(tenantId).run();
      assert.match(await (await call("/?tenant=greenwood")).text(), /Open User Portal/);
      const after = await (await call("/admin/workstations?tenant=greenwood", { cookie: orgSessionCookie })).text();
      assert.doesNotMatch(after, /Your own address<\/strong>/);
    } finally {
      await db
        .prepare("UPDATE tenants SET address_generated = 0, chosen_subdomain = NULL, remote_control_status = ?, feature_tip_dismissed_at = ? WHERE id = ?")
        .bind(before.remote_control_status, before.feature_tip_dismissed_at, tenantId)
        .run();
    }
  });

  test("Updates Settings including custom home route", async () => {
    // 1. Update settings
    const { res: setRes, data: setData } = await callJson("/api/tenant/settings?tenant=greenwood", {
      ...json({
        homeRoute: "/home",
        tunnelDomain: "ignored.example.com",
        portalTitle: "Greenwood STEM Portal"
      }),
      cookie: orgSessionCookie
    });
    assert.equal(setRes.status, 200);
    assert.equal(setData.status, "ok");
    assert.equal(setData.updates.home_route, "/home");
    assert.equal(setData.updates.tunnel_domain, undefined, "the retired tunnel domain is not stored");

    // 2. /home route serves the user portal
    const homeRes = await call("/home?tenant=greenwood");
    assert.equal(homeRes.status, 200);
    const homeHtml = await homeRes.text();
    assert.match(homeHtml, /Greenwood STEM Portal/);

    // Reset settings
    await callJson("/api/tenant/settings?tenant=greenwood", {
      ...json({ homeRoute: "/" }),
      cookie: orgSessionCookie
    });
  });

  test("Serves Privacy Policy and Terms of Service compliance pages", async () => {
    // "Last updated" on each page is its version in legal.ts, written out.
    const legalDate = (id: string) =>
      new Date(`${LEGAL_DOCUMENTS.find((d) => d.id === id)!.version}T00:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
    // /privacy
    const privRes = await call("/privacy");
    assert.equal(privRes.status, 200);
    const privHtml = await privRes.text();
    assert.match(privHtml, /Privacy Policy/);
    assert.match(privHtml, /FERPA/);
    assert.match(privHtml, /COPPA/);
    assert.match(privHtml, /100% In-Memory RAM Overlay/);
    // Every Cloudflare service the worker binds is disclosed, with Cloudflare's privacy terms.
    for (const service of ["Cloudflare Workers", "Cloudflare D1", "Durable Objects", "Queues", "R2", "Workers Analytics Engine", "Rate Limiting", "Cloudflare Email Service", "Cloudflare Turnstile", "Workflows", "Cloudflare for SaaS", "Workers AI", "GitHub", "Google Fonts", "Cloudflare Web Analytics", "Cloudflare Zaraz", "Google Analytics"]) {
      assert.ok(privHtml.includes(`<strong>${service}`) || privHtml.includes(`and ${service}`), `the Privacy Policy names ${service}`);
    }
    assert.match(privHtml, /href="https:\/\/www\.cloudflare\.com\/cloudflare-customer-dpa\/"/);
    assert.match(privHtml, /href="\/terms\/bug-reports"/);
    const privCsp = privRes.headers.get("Content-Security-Policy") || "";
    assert.match(privCsp, /script-src 'nonce-[^']+'/);
    assert.doesNotMatch(privHtml, /Cloudflare Tunnel/, "remote control no longer uses a tunnel");
    // Roles under the GDPR and India's DPDP Act, the DPA, and where data lives.
    for (const phrase of ["controller", "processor", "Data Fiduciary", "Digital Personal Data Protection Act, 2023", "UK GDPR", "section 16", "Data Protection Board of India", "section 9 of the DPDP Act", "privacy@labkiosk.org"]) {
      assert.ok(privHtml.includes(phrase), `the Privacy Policy says ${phrase}`);
    }
    assert.match(privHtml, /href="\/dpa"/);
    // Data residency is stated as configured: no region is claimed that wrangler.jsonc does not set.
    assert.match(privHtml, /We have not set a location hint or a data jurisdiction/);
    assert.doesNotMatch(privHtml, /stored (only )?in (the )?(EU|European Union|India|United States)\b/i);
    // The data each feature sends, and what never leaves the workstation.
    for (const phrase of ["Hardware Report", "MAC", "Usage Reports", "400 days", "turn off the recording of sites", "Wake-on-LAN", "Printers", "never pass through the Platform", "Google Workspace", "Microsoft Entra ID", "do not store the provider", "on-screen keyboard works entirely on the workstation", "at least three organizations"]) {
      assert.ok(privHtml.includes(phrase), `the Privacy Policy describes ${phrase}`);
    }
    assert.match(privHtml, new RegExp(`Last updated: ${legalDate("privacy")}`), "the page's date is the version legal.ts records");

    // /terms
    const termsRes = await call("/terms");
    assert.equal(termsRes.status, 200);
    const termsHtml = await termsRes.text();
    assert.match(termsHtml, /Terms of Service/);
    assert.match(termsHtml, /accredited educational institutions and non-commercial evaluation on up to 45 computers/, "it describes LICENSE");
    assert.match(termsHtml, /45-computer threshold/);
    assert.match(termsHtml, /Subscriber License/);
    assert.match(termsHtml, /Using the Platform Responsibly/);
    assert.match(termsHtml, /Third-Party Services/);
    assert.match(termsHtml, /href="\/terms\/bug-reports"/);
    assert.match(termsHtml, /href="\/content-policy"/);
    assert.match(termsHtml, new RegExp(`Version ${LEGAL_DOCUMENTS.find((d) => d.id === "terms")!.version}`), "the page shows the version consoles ask for");
    assert.match(termsHtml, new RegExp(`Last updated: ${legalDate("terms")}`));
    assert.match(termsHtml, /href="\/dpa"/);
    assert.match(termsHtml, /accepting these Terms accepts both/, "the Terms carry the DPA's acceptance");
    assert.match(termsHtml, /Anonymous statistics/);

    // /dpa: part of the Terms and versioned with them; GDPR Article 28 and DPDP processor terms, and the subprocessors.
    const dpaRes = await call("/dpa");
    assert.equal(dpaRes.status, 200);
    const dpaHtml = await dpaRes.text();
    assert.match(dpaHtml, /<h1>Data Processing Agreement<\/h1>/);
    assert.match(dpaHtml, new RegExp(`Part of the Terms of Service, Version ${LEGAL_DOCUMENTS.find((d) => d.id === "terms")!.version}`), "the DPA shows the Terms version that carries it");
    assert.match(dpaHtml, new RegExp(`Last updated: ${legalDate("terms")}`));
    assert.ok(!LEGAL_DOCUMENTS.some((d) => d.path === "/dpa"), "accepted with the Terms, not on its own");
    for (const phrase of ["documented instructions", "Article 28", "Articles 33 and 34", "section 8(6)", "Data Protection Board of India", "without undue delay", "Standard Contractual Clauses", "Section 16", "Deletion at the End", "We have not set a location hint or a data jurisdiction", "privacy@labkiosk.org"]) {
      assert.ok(dpaHtml.includes(phrase), `the DPA says ${phrase}`);
    }
    assert.match(dpaHtml, /<h2 id="subprocessors">/);
    const subprocessors = dpaHtml.slice(dpaHtml.indexOf('id="subprocessors"'));
    for (const name of ["Cloudflare, Inc.", "GitHub, Inc.", "Google and Microsoft", "Google Fonts", "Your printers"]) {
      assert.ok(subprocessors.includes(`<strong>${name}`), `the subprocessor annex names ${name}`);
    }
    assert.match(subprocessors, /not our subprocessors/, "identity providers act under their own terms");
    assert.match(dpaRes.headers.get("Content-Security-Policy") || "", /script-src 'nonce-[^']+'/);
    assert.doesNotMatch(dpaHtml, /<script/, "no legal page carries a script");
    for (const path of ["/", "/privacy", "/terms", "/content-policy", "/terms/bug-reports"]) {
      assert.match(await (await call(path)).text(), /href="\/dpa"/, `${path} links the DPA`);
    }
    assert.match(await (await call("/admin/workstations?tenant=greenwood", { cookie: orgSessionCookie })).text(), /href="\/dpa"/);
    assert.equal((await call("/dpa/")).status, 301, "a trailing slash goes to the address without it");

    // /content-policy: part of the Terms, with the link rules link_rules.ts enforces.
    const contentRes = await call("/content-policy");
    assert.equal(contentRes.status, 200);
    const contentHtml = await contentRes.text();
    assert.match(contentHtml, /<h1>Content Policy<\/h1>/);
    assert.match(contentHtml, new RegExp(`Version ${LEGAL_DOCUMENTS.find((d) => d.id === "content")!.version}`));
    assert.match(contentHtml, new RegExp(`Last updated: ${legalDate("content")}`));
    for (const rule of ["bare IP address", "link shortener", "user name or password", "blocklist", "Report this page", "legal@labkiosk.org"]) {
      assert.ok(contentHtml.includes(rule), `the Content Policy says ${rule}`);
    }
    assert.match(contentRes.headers.get("Content-Security-Policy") || "", /script-src 'nonce-[^']+'/);
    // Every public page links it.
    for (const path of ["/", "/privacy", "/terms", "/terms/bug-reports", "/home?tenant=greenwood", "/?tenant=greenwood"]) {
      assert.match(await (await call(path)).text(), /href="\/content-policy"/, `${path} links the Content Policy`);
    }
    assert.match(await (await call("/admin/workstations?tenant=greenwood", { cookie: orgSessionCookie })).text(), /href="\/content-policy"/);
    const termsCsp = termsRes.headers.get("Content-Security-Policy") || "";
    assert.match(termsCsp, /script-src 'nonce-[^']+'/);
  });

  test("Manages workstation groups and assigns client devices", async () => {
    // 0. Enrol PC-01 and report initial telemetry
    const enrollRes = await callJson("/api/devices/enroll", {
      ...json({ subdomain: "greenwood", enrollmentKey, clientId: "PC-01" }),
      headers: { "CF-Connecting-IP": "198.51.100.99" }
    });
    assert.equal(enrollRes.res.status, 200);
    deviceToken = enrollRes.data.deviceToken;
    await callJson("/api/telemetry", {
      ...json({ activeUrl: "https://khanacademy.org" }),
      bearer: deviceToken
    });

    // 1. Create a group
    const { res: createRes, data: createData } = await callJson("/api/groups?tenant=greenwood", {
      ...json({ name: "Row 1" }),
      cookie: orgSessionCookie
    });
    assert.equal(createRes.status, 200);
    assert.equal(createData.status, "ok");
    assert.equal(createData.group.name, "Row 1");
    const groupId = createData.group.id;

    // 2. List groups
    const { res: listRes, data: listData } = await callJson("/api/groups?tenant=greenwood", {
      cookie: orgSessionCookie
    });
    assert.equal(listRes.status, 200);
    assert.ok(listData.groups.some((g: any) => g.id === groupId && g.name === "Row 1"));

    // 3. Assign client PC-01 to "Row 1"
    const { res: assignRes, data: assignData } = await callJson("/api/clients/group?tenant=greenwood", {
      ...json({ clientIds: ["PC-01"], groupName: "Row 1" }),
      cookie: orgSessionCookie
    });
    assert.equal(assignRes.status, 200);
    assert.equal(assignData.status, "ok");

    // 4. Verify client list includes groupName
    const { res: clientsRes, data: clientsData } = await callJson("/api/clients?tenant=greenwood", {
      cookie: orgSessionCookie
    });
    assert.equal(clientsRes.status, 200);
    assert.equal(clientsData.clients["PC-01"].groupName, "Row 1");

    // 5. Delete group and verify client group is unassigned
    const { res: delRes, data: delData } = await callJson(`/api/groups/${groupId}?tenant=greenwood`, {
      method: "DELETE",
      cookie: orgSessionCookie
    });
    assert.equal(delRes.status, 200);
    assert.equal(delData.status, "ok");

    const { data: clientsAfterDel } = await callJson("/api/clients?tenant=greenwood", {
      cookie: orgSessionCookie
    });
    assert.equal(clientsAfterDel.clients["PC-01"].groupName, undefined);
  });

  test("Dispatches batch commands across multiple selected workstation targets", async () => {
    // Enrol PC-02
    const enrollRes2 = await callJson("/api/devices/enroll", {
      ...json({ subdomain: "greenwood", enrollmentKey, clientId: "PC-02" }),
      headers: { "CF-Connecting-IP": "198.51.100.98" }
    });
    assert.equal(enrollRes2.res.status, 200);
    const token2 = enrollRes2.data.deviceToken;
    await callJson("/api/telemetry", {
      ...json({ activeUrl: "https://khanacademy.org" }),
      bearer: token2
    });

    const { res, data } = await callJson("/api/command?tenant=greenwood", {
      ...json({
        targets: ["PC-01", "PC-02"],
        action: "lock",
        message: "Assessment in progress"
      }),
      cookie: orgSessionCookie
    });
    assert.equal(res.status, 200);
    assert.equal(data.status, "ok");
    assert.equal(data.count, 2);
    assert.equal(data.commandIds.length, 2);

    // Verify both PC-01 and PC-02 receive the lock command on their next telemetry heartbeat
    const pc1Telem = await callJson("/api/telemetry", { ...json({}), bearer: deviceToken });
    const pc2Telem = await callJson("/api/telemetry", { ...json({}), bearer: token2 });

    const pc1Lock = pc1Telem.data.commands.find((c: any) => c.action === "lock");
    const pc2Lock = pc2Telem.data.commands.find((c: any) => c.action === "lock");

    assert.ok(pc1Lock, "PC-01 must receive the lock command");
    assert.equal(pc1Lock.message, "Assessment in progress");
    assert.ok(pc2Lock, "PC-02 must receive the lock command");
    assert.equal(pc2Lock.message, "Assessment in progress");

    // Also dispatch batch shutdown command
    const { res: shutRes, data: shutData } = await callJson("/api/command?tenant=greenwood", {
      ...json({
        targets: ["PC-01", "PC-02"],
        action: "shutdown"
      }),
      cookie: orgSessionCookie
    });
    assert.equal(shutRes.status, 200);
    assert.equal(shutData.status, "ok");
    assert.equal(shutData.count, 2);

    const pc1ShutTelem = await callJson("/api/telemetry", { ...json({}), bearer: deviceToken });
    const pc1Shut = pc1ShutTelem.data.commands.find((c: any) => c.action === "shutdown");
    assert.ok(pc1Shut, "PC-01 must receive the shutdown command");
  });

  test("Workstations console renders its groups as chips and no duplicate commands", async () => {
    const res = await call("/admin/workstations?tenant=greenwood", { cookie: orgSessionCookie });
    assert.equal(res.status, 200);
    const html = await res.text();

    // The groups are a row of filter chips above the grid
    assert.match(html, /id="group-filter-chips"/);
    assert.match(html, /class="filter-chip" data-filter="group:__ungrouped__"/);
    assert.match(html, /data-action="new-group"/);
    assert.match(html, /closest\('\[data-action="new-group"\], \[data-action="delete-group"\]'\)/);

    // Verify duplicate "Batch Commands" block is absent
    assert.ok(!html.includes("Batch Commands"));
    assert.ok(!html.includes("data-action=\"open-lock-all\""));

    // Verify toolbar has Select All and targeted buttons
    assert.match(html, /id="btn-select-all"/);
    assert.match(html, /id="selection-summary"/);
    assert.match(html, /id="btn-move-group"/);
    assert.match(html, /id="btn-lock-label">Lock</);
    assert.match(html, /id="btn-unlock-label">Unlock</);
    assert.match(html, /id="btn-reboot-label">Reboot</);
    assert.match(html, /id="btn-shutdown-label">Shutdown</);
    assert.match(html, /id="btn-shutdown-all"/);
  });

  test("Staff console renders the Role filter chips and standard form-checkbox styling", async () => {
    const res = await call("/admin/staff?tenant=greenwood", {
      cookie: orgSessionCookie
    });
    assert.equal(res.status, 200);
    const html = await res.text();

    // 1. The role filter is a row of chips in the table's header, each with its count
    assert.match(html, /id="staff-role-chips"/);
    assert.match(html, /class="filter-chip active" data-filter="all">\s*<span>All Roles<\/span>\s*<span class="chip-badge">\d+<\/span>/);
    assert.match(html, /data-filter="all"/);
    assert.match(html, /data-filter="operator"/);
    assert.match(html, /data-filter="assistant"/);
    assert.match(html, /data-filter="content_manager"/);
    assert.match(html, /data-filter="org_admin"/);

    // 2. Form uses standard .form-checkbox and .form-checkbox-label styling
    assert.match(html, /class="form-checkbox"/);
    assert.match(html, /class="form-checkbox-label"/);

    // 3. Table rows are tagged with data-role for client-side filtering
    assert.match(html, /id="staff-tbody"/);
    assert.match(html, /id="staff-count"/);
  });

  test("Settings console renders tabbed panes and horizontal card grouping", async () => {
    const res = await call("/admin/settings?tenant=greenwood", {
      cookie: orgSessionCookie
    });
    assert.equal(res.status, 200);
    const html = await res.text();

    // 1. The view tabs switch panes (not scrolling anchor jumps)
    assert.match(html, /data-action="tab-general"/);
    assert.match(html, /data-action="tab-domains"/);
    assert.match(html, /data-action="tab-homepage"/);
    assert.match(html, /data-action="tab-security"/);

    // 2. All 4 tab panes exist with horizontal 2-column card grouping
    assert.match(html, /id="pane-general"/);
    assert.match(html, /id="pane-domains"/);
    assert.match(html, /id="pane-homepage"/);
    assert.match(html, /id="pane-security"/);

    // 3. Script wires window.labkioskSwitchTab
    assert.match(html, /window\.labkioskSwitchTab = switchTab/);

    // 4. Recent Lab Activity table uses table-scrollable container
    assert.match(html, /class="table-container table-scrollable"/);
  });

  // ------------------------------------------------ staff delegation limits

  test("A delegate who manages staff cannot promote themselves or grant beyond their own permissions", async () => {
    const password = "DelegatePassword123!";
    const { res: createRes } = await callJson("/api/tenant/staff?tenant=greenwood", {
      ...json({ name: "Dee Legate", email: "dee@greenwood.example", password, role: "operator", permissions: ["workstations", "staff"] }),
      cookie: orgSessionCookie
    });
    assert.equal(createRes.status, 200);

    const loginRes = await call("/api/auth/login", json({ email: "dee@greenwood.example", password }));
    assert.equal(loginRes.status, 200);
    const delegateCookie = (await sessionOf(loginRes));

    const { data: list } = await callJson("/api/tenant/staff?tenant=greenwood", { cookie: delegateCookie });
    const self = list.staff.find((t: any) => t.email === "dee@greenwood.example");
    assert.ok(self);

    // Self-promotion to co-administrator, whose permissions are "*".
    const promote = await call("/api/tenant/staff/update?tenant=greenwood", {
      ...json({ id: self.id, role: "org_admin" }),
      cookie: delegateCookie
    });
    assert.equal(promote.status, 403);

    // Settings stay out of reach afterwards.
    const settings = await call("/api/tenant/settings?tenant=greenwood", { ...json({}), cookie: delegateCookie });
    assert.equal(settings.status, 403);

    // Appointing a new co-administrator, or granting a permission not held.
    const coAdmin = await call("/api/tenant/staff?tenant=greenwood", {
      ...json({ name: "Mallory", email: "mallory@greenwood.example", password, role: "org_admin" }),
      cookie: delegateCookie
    });
    assert.equal(coAdmin.status, 403);
    const beyond = await call("/api/tenant/staff?tenant=greenwood", {
      ...json({ name: "Mallory", email: "mallory@greenwood.example", password, role: "operator", permissions: ["settings"] }),
      cookie: delegateCookie
    });
    assert.equal(beyond.status, 403);

    // Within their own permissions a delegate may still add staff.
    const within = await call("/api/tenant/staff?tenant=greenwood", {
      ...json({ name: "Lab Aide", email: "aide@greenwood.example", password, role: "assistant", permissions: ["workstations"] }),
      cookie: delegateCookie
    });
    assert.equal(within.status, 200);
  });

  test("Staff permissions are validated, and a wildcard can never be stored", async () => {
    const wildcard = await call("/api/tenant/staff?tenant=greenwood", {
      ...json({ name: "Wild", email: "wild@greenwood.example", password: "WildPassword123!", permissions: ["*"] }),
      cookie: orgSessionCookie
    });
    assert.equal(wildcard.status, 400);

    const badRole = await call("/api/tenant/staff?tenant=greenwood", {
      ...json({ name: "Wild", email: "wild@greenwood.example", password: "WildPassword123!", role: "owner" }),
      cookie: orgSessionCookie
    });
    assert.equal(badRole.status, 400);

    const weak = await call("/api/tenant/staff?tenant=greenwood", {
      ...json({ name: "Weak", email: "weak@greenwood.example", password: "short" }),
      cookie: orgSessionCookie
    });
    assert.equal(weak.status, 400);
  });

  test("Adding staff never links an account that already exists", async () => {
    // Riverside's administrator must not become a member of Greenwood.
    const res = await call("/api/tenant/staff?tenant=greenwood", {
      ...json({ name: "Poached", email: "operator@riverside.example", password: "PoachedPassword123!" }),
      cookie: orgSessionCookie
    });
    assert.equal(res.status, 409);
  });

  test("Removing a staff account ends the sessions it holds", async () => {
    const password = "RemovedPassword123!";
    await call("/api/tenant/staff?tenant=greenwood", {
      ...json({ name: "Soon Gone", email: "gone@greenwood.example", password, role: "operator", permissions: ["workstations"] }),
      cookie: orgSessionCookie
    });
    const loginRes = await call("/api/auth/login", json({ email: "gone@greenwood.example", password }));
    const goneCookie = (await sessionOf(loginRes));
    assert.equal((await call("/api/clients?tenant=greenwood", { cookie: goneCookie })).status, 200);

    const { data: list } = await callJson("/api/tenant/staff?tenant=greenwood", { cookie: orgSessionCookie });
    const gone = list.staff.find((t: any) => t.email === "gone@greenwood.example");
    const del = await call(`/api/tenant/staff/${gone.id}?tenant=greenwood`, { method: "DELETE", cookie: orgSessionCookie });
    assert.equal(del.status, 200);

    // Refused whichever way: no session (401), or a named organization it may not act on (403).
    assert.ok([401, 403].includes((await call("/api/clients?tenant=greenwood", { cookie: goneCookie })).status));
    const { data: me } = await callJson("/api/auth/me", { cookie: goneCookie });
    assert.ok(!me.user);
  });

  test("A staff name must be text, is trimmed, and is capped like a registration's", async () => {
    const add = (fields: Record<string, unknown>) =>
      callJson("/api/tenant/staff?tenant=greenwood", {
        ...json({ email: `named-${Math.random().toString(36).slice(2)}@greenwood.example`, password: "NamedPassword123!", ...fields }),
        cookie: orgSessionCookie
      });
    for (const name of [42, "   ", { first: "A" }]) {
      const { res, data } = await add({ name });
      assert.equal(res.status, 400, `name ${JSON.stringify(name)} is refused`);
      assert.equal(data.error, "Name and email are required");
    }
    const { res, data } = await add({ name: `  ${"N".repeat(300)}  ` });
    assert.equal(res.status, 200);
    const { data: list } = await callJson("/api/tenant/staff?tenant=greenwood", { cookie: orgSessionCookie });
    const created = list.staff.find((s: any) => s.id === data.operator?.id || s.email === data.operator?.email);
    assert.ok(created, "the new staff member is listed");
    assert.equal(created.name, "N".repeat(120));
  });

  test("The organization's owner can appoint a co-administrator", async () => {
    // The owner has no tenant_users row of their own; getTenantUserPermissions()
    // must still answer "*" for them, or they could not delegate at all.
    const res = await call("/api/tenant/staff?tenant=greenwood", {
      ...json({ name: "Co Admin", email: "coadmin@greenwood.example", password: "CoAdminPassword123!", role: "org_admin" }),
      cookie: orgSessionCookie
    });
    assert.equal(res.status, 200);
  });

  test("Remote Control opens the relay viewer on the console's own address, password in the fragment", async () => {
    const ws = await (await call("/admin/workstations?tenant=greenwood", { cookie: orgSessionCookie })).text();
    assert.match(ws, /labkioskApi\("\/console\/remote\?"/);
    assert.doesNotMatch(ws, /TUNNEL_DOMAIN|remoteHost|:6080/, "no workstation address is built");
    assert.doesNotMatch(ws, /params\.set\("password"/, "the password goes in the fragment, never the query");
  });

  test("Workstation groups are rendered on the Workstations page", async () => {
    const name = "Rendered Group";
    assert.equal((await call("/api/groups?tenant=greenwood", { ...json({ name }), cookie: orgSessionCookie })).status, 200);
    const html = await (await call("/admin/workstations?tenant=greenwood", { cookie: orgSessionCookie })).text();
    assert.ok(html.includes(name), "a group the organization created appears on the page");
  });

  test("The staff list is readable only with the staff permission", async () => {
    const password = "ListPassword1234!";
    await call("/api/tenant/staff?tenant=greenwood", {
      ...json({ name: "Only Screens", email: "screens@greenwood.example", password, role: "assistant", permissions: ["workstations"] }),
      cookie: orgSessionCookie
    });
    const loginRes = await call("/api/auth/login", json({ email: "screens@greenwood.example", password }));
    const cookie = (await sessionOf(loginRes));
    assert.equal((await call("/api/tenant/staff?tenant=greenwood", { cookie })).status, 403);
  });

  // --------------------------------------------- groups and batch commands

  test("Workstation group routes refuse anonymous, cross-organization and cross-site callers", async () => {
    // Anonymous: 401 without an organization, 403 once an organization is named on a production host.
    const refused = (status: number) => status === 401 || status === 403;
    assert.ok(refused((await call("/api/groups")).status));
    assert.ok(refused((await call("/api/groups?tenant=greenwood")).status));
    assert.ok(refused((await call("/api/groups?tenant=greenwood", json({ name: "Anon" }))).status));
    assert.ok(refused((await call("/api/clients/group?tenant=greenwood", json({ clientIds: ["PC-01"], groupName: null }))).status));

    // Riverside's administrator naming Greenwood.
    assert.equal((await call("/api/groups?tenant=greenwood", { cookie: rivalSessionCookie })).status, 403);
    assert.equal(
      (await call("/api/groups?tenant=greenwood", { ...json({ name: "Rival" }), cookie: rivalSessionCookie })).status,
      403
    );

    const crossSite = await call("/api/groups?tenant=greenwood", {
      ...json({ name: "Forged" }),
      cookie: orgSessionCookie,
      headers: { Origin: "https://evil.example" }
    });
    assert.equal(crossSite.status, 403);
  });

  test("Workstation groups have unique names and only existing groups can be assigned or deleted", async () => {
    const first = await call("/api/groups?tenant=greenwood", { ...json({ name: "Lab B" }), cookie: orgSessionCookie });
    assert.equal(first.status, 200);
    const duplicate = await call("/api/groups?tenant=greenwood", { ...json({ name: "lab b" }), cookie: orgSessionCookie });
    assert.equal(duplicate.status, 409);
    const tooLong = await call("/api/groups?tenant=greenwood", { ...json({ name: "x".repeat(51) }), cookie: orgSessionCookie });
    assert.equal(tooLong.status, 400);

    const phantom = await call("/api/clients/group?tenant=greenwood", {
      ...json({ clientIds: ["PC-01"], groupName: "Nowhere" }),
      cookie: orgSessionCookie
    });
    assert.equal(phantom.status, 404);

    const missing = await call("/api/groups/no-such-group?tenant=greenwood", { method: "DELETE", cookie: orgSessionCookie });
    assert.equal(missing.status, 404);

    // More ids than one D1 statement can bind are written in slices.
    const many = Array.from({ length: 150 }, (_, i) => `PC-${i}`);
    const bulk = await call("/api/clients/group?tenant=greenwood", {
      ...json({ clientIds: many, groupName: "Lab B" }),
      cookie: orgSessionCookie
    });
    assert.equal(bulk.status, 200);
  });

  test("Batch commands are capped, and a broadcast to all is queued once", async () => {
    const tooMany = await call("/api/command?tenant=greenwood", {
      ...json({ targets: Array.from({ length: 501 }, (_, i) => `PC-${i}`), action: "reload" }),
      cookie: orgSessionCookie
    });
    assert.equal(tooMany.status, 400);

    const { res, data } = await callJson("/api/command?tenant=greenwood", {
      ...json({ targets: ["all", "PC-01", "PC-01"], action: "reload" }),
      cookie: orgSessionCookie
    });
    assert.equal(res.status, 200);
    assert.equal(data.count, 1);

    // A full batch is queued by one statement, one command per workstation.
    const full = Array.from({ length: 500 }, (_, i) => `BATCH-${i}`);
    const batch = await callJson("/api/command?tenant=greenwood", {
      ...json({ targets: full, action: "reload" }),
      cookie: orgSessionCookie
    });
    assert.equal(batch.res.status, 200);
    assert.equal(batch.data.count, 500);
    assert.equal(new Set(batch.data.commandIds).size, 500);
  });

  test("A localhost origin is not same-site for a production host", async () => {
    const res = await call("/api/groups?tenant=greenwood", {
      ...json({ name: "From Localhost" }),
      cookie: orgSessionCookie,
      headers: { Origin: "http://localhost:3000" }
    });
    assert.equal(res.status, 403);
  });

  test("Console client scripts call no server-side escaping helpers", async () => {
    // escapeHtml/escapeAttr exist only on the server. A client script that
    // calls them throws at runtime, as the workstation group list once did.
    for (const page of ["workstations", "apps-web", "staff", "settings"]) {
      const html = await (await call(`/admin/${page}?tenant=greenwood`, { cookie: orgSessionCookie })).text();
      // Case-insensitive, and tolerant of `</script >`, as an HTML parser is: a
      // block spelt any other way would slip past this check.
      const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script\b[^>]*>/gi)].map((m) => m[1]).join("\n");
      assert.doesNotMatch(scripts, /\bescape(Html|Attr)\(/, `${page} calls a server-only helper in the browser`);
    }
  });

  // --------------------------------------------------- broadcasts that stick

  test("A broadcast to selected workstations survives their heartbeats, and resets outrank older broadcasts", async () => {
    const tokens: Record<string, string> = {};
    for (const [i, id] of ["BC-1", "BC-2", "BC-3"].entries()) {
      const { res, data } = await callJson("/api/devices/enroll", {
        ...json({ subdomain: "greenwood", enrollmentKey, clientId: id }),
        headers: { "CF-Connecting-IP": `198.51.100.${40 + i}` }
      });
      assert.equal(res.status, 200);
      tokens[id] = data.deviceToken;
    }
    const beat = async (id: string) =>
      (await callJson("/api/telemetry", { ...json({ activeUrl: "https://khanacademy.org" }), bearer: tokens[id] })).data;
    const command = async (body: Record<string, unknown>) => {
      await new Promise((r) => setTimeout(r, 5)); // distinct epochs, as real clicks are
      const { res } = await callJson("/api/command?tenant=greenwood", { ...json(body), cookie: orgSessionCookie });
      assert.equal(res.status, 200);
    };
    for (const id of Object.keys(tokens)) await beat(id);

    const pageA = "https://phet.colorado.edu/page-a";
    const pageB = "https://scratch.mit.edu/page-b";

    // 1. Selected workstations: the second and third heartbeats must not undo it.
    await command({ targets: ["BC-1", "BC-2"], action: "navigate", url: pageA });
    for (let n = 0; n < 3; n++) {
      const hb = await beat("BC-1");
      assert.equal(hb.targetUrl, pageA, `heartbeat ${n + 1} sent BC-1 away from the broadcast`);
      assert.ok(hb.broadcastEpoch > 0);
    }
    const bystander = await beat("BC-3");
    assert.notEqual(bystander.targetUrl, pageA, "an unselected workstation must not follow the broadcast");
    assert.equal(bystander.broadcastEpoch, 0);

    // 2. A newer organization-wide broadcast outranks the per-workstation one.
    await command({ target: "all", action: "navigate", url: pageB });
    assert.equal((await beat("BC-1")).targetUrl, pageB);
    assert.equal((await beat("BC-3")).targetUrl, pageB);

    // 3. Resetting one workstation outranks the older organization-wide broadcast for it alone.
    await command({ targets: ["BC-2"], action: "navigate", resetPortal: true });
    const reset = await beat("BC-2");
    assert.notEqual(reset.targetUrl, pageB);
    assert.equal(reset.broadcastEpoch, 0);
    assert.equal((await beat("BC-1")).targetUrl, pageB, "a reset of BC-2 must not stop BC-1's broadcast");

    // 4. Stopping the broadcast for everyone clears every screen.
    await command({ target: "all", action: "navigate", resetPortal: true });
    for (const id of Object.keys(tokens)) {
      const hb = await beat(id);
      assert.equal(hb.broadcastEpoch, 0, `${id} still has a broadcast after Stop`);
    }

    // 5. A later broadcast to one workstation still sticks.
    await command({ targets: ["BC-3"], action: "navigate", url: pageA });
    assert.equal((await beat("BC-3")).targetUrl, pageA);
    assert.equal((await beat("BC-3")).targetUrl, pageA);
  });

  // ------------------------------------------------------------ clear session

  test("Clear Session is queued for the selected workstations and delivered on their next heartbeat", async () => {
    const { res, data } = await callJson("/api/command?tenant=greenwood", {
      ...json({ targets: ["PC-01"], action: "clear-session" }),
      cookie: orgSessionCookie
    });
    assert.equal(res.status, 200);
    assert.equal(data.count, 1);

    const { data: heartbeat } = await callJson("/api/telemetry", { ...json({}), bearer: deviceToken });
    assert.ok(
      heartbeat.commands.some((c: any) => c.action === "clear-session"),
      "PC-01 must receive clear-session"
    );
  });

  test("Clear Session requires the workstations permission and refuses anonymous callers", async () => {
    const anonymous = await call("/api/command?tenant=greenwood", json({ targets: ["PC-01"], action: "clear-session" }));
    assert.ok(anonymous.status === 401 || anonymous.status === 403);

    const password = "BroadcastOnly123!";
    await call("/api/tenant/staff?tenant=greenwood", {
      ...json({ name: "Broadcast Only", email: "broadcaster@greenwood.example", password, role: "operator", permissions: ["broadcast"] }),
      cookie: orgSessionCookie
    });
    const loginRes = await call("/api/auth/login", json({ email: "broadcaster@greenwood.example", password }));
    const cookie = (await sessionOf(loginRes));
    const refused = await call("/api/command?tenant=greenwood", {
      ...json({ targets: ["PC-01"], action: "clear-session" }),
      cookie
    });
    assert.equal(refused.status, 403);

    // The console offers the control, confirmed, next to Reboot and Shutdown.
    const html = await (await call("/admin/workstations?tenant=greenwood", { cookie: orgSessionCookie })).text();
    assert.match(html, /id="btn-clear-session-all"/);
    assert.match(html, /sendCommand\(targets, "clear-session"\)/);
  });

  // ------------------------------------------------ organization vocabulary

  test("The old staff and super-console paths redirect to their new names", async () => {
    const staff = await call("/admin/teachers?tenant=greenwood", { cookie: orgSessionCookie, redirect: "manual" });
    assert.equal(staff.status, 302);
    assert.match(staff.headers.get("location") || "", /\/admin\/staff\?tenant=greenwood$/);

    const orgs = await call("/super/schools", { cookie: superSessionCookie, redirect: "manual" });
    assert.equal(orgs.status, 302);
    assert.match(orgs.headers.get("location") || "", /\/super\/organizations$/);

    const page = await call("/admin/staff?tenant=greenwood", { cookie: orgSessionCookie });
    assert.equal(page.status, 200);
    assert.match(await page.text(), /Staff &amp; Delegation/);
  });

  test("Workstations still get schoolName alongside organizationName, for agents installed before the rename", async () => {
    const { data } = await callJson("/api/status?tenant=greenwood");
    assert.equal(data.organizationName, "Greenwood Holdings");
    assert.equal(data.schoolName, data.organizationName);
  });

  test("No console, portal or organization page speaks of schools, teachers, students or lessons", async () => {
    // The landing page (which has an Education audience) and the legal pages
    // (which quote the license's educational grant) are deliberately excluded.
    const pages: [string, string?][] = [
      ["/admin/workstations?tenant=greenwood", orgSessionCookie],
      ["/admin/apps-web?tenant=greenwood", orgSessionCookie],
      ["/admin/staff?tenant=greenwood", orgSessionCookie],
      ["/admin/settings?tenant=greenwood", orgSessionCookie],
      ["/admin/plan?tenant=greenwood", orgSessionCookie],
      ["/admin?tenant=greenwood", orgSessionCookie],
      ["/admin/reports?tenant=greenwood", orgSessionCookie],
      ["/admin/account?tenant=greenwood", orgSessionCookie],
      ["/super", superSessionCookie],
      ["/super/organizations", superSessionCookie],
      ["/super/tasks", superSessionCookie],
      ["/super/mail", superSessionCookie],
      ["/super/platform", superSessionCookie],
      ["/super/organizations", superSessionCookie],
      ["/super/account", superSessionCookie],
      ["/home?tenant=greenwood"],
      ["/?tenant=greenwood"]
    ];
    // Also the leftovers a word-for-word rename produces: an education footer,
    // "Enter the Lab", and a noun doubled where "Schools & Organizations" was.
    const wrong = new RegExp(
      [
        String.raw`\b(schools?|teachers?|students?|lessons?|classrooms?|instructors?)\b`,
        String.raw`\beducational\b`,
        String.raw`\b(FERPA|COPPA)\b`,
        String.raw`\b(enter the lab|lab (activity|configuration))\b`,
        String.raw`\b(?<noun>\w{4,}) (?:&amp;|&|and) \k<noun>\b`
      ].join("|"),
      "i"
    );
    for (const [path, cookie] of pages) {
      const res = await call(path, cookie ? { cookie } : {});
      assert.equal(res.status, 200, `${path} did not render`);
      const html = await res.text();
      const hit = html.match(wrong);
      assert.equal(hit, null, `${path} still says "${hit?.[0]}" near: ${hit ? html.slice(Math.max(0, hit.index! - 80), hit.index! + 40) : ""}`);
    }
  });

  // ------------------------------------------------- search engines, analytics

  /** A request on a given host, with the zone's apex-to-www redirect configured. */
  const seoEnv: Env = { ...mockEnv, CANONICAL_HOST: "www.labkiosk.org" };
  const onHost = (host: string, path: string, init: RequestInit & { cookie?: string } = {}) => {
    const headers = new Headers({ host });
    if (init.cookie) headers.set("Cookie", init.cookie);
    return worker.fetch(new Request(`https://${host}${path}`, { headers }), seoEnv);
  };

  test("robots.txt lets crawlers into the platform's public pages and names the sitemap", async () => {
    const res = await onHost("www.labkiosk.org", "/robots.txt");
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("Content-Type"), "text/plain; charset=utf-8");
    const body = await res.text();
    assert.match(body, /^User-agent: \*$/m);
    assert.match(body, /^Allow: \/$/m);
    for (const path of ["/api/", "/admin", "/super"]) {
      assert.ok(body.split("\n").includes(`Disallow: ${path}`), `robots.txt keeps crawlers off ${path}`);
    }
    assert.match(body, /^Sitemap: https:\/\/www\.labkiosk\.org\/sitemap\.xml$/m);

    // An organization's host lets crawlers read its pages (and their noindex), names no sitemap.
    const tenant = await (await onHost("greenwood.labkiosk.org", "/robots.txt")).text();
    assert.equal(tenant, "User-agent: *\nDisallow: /api/\n");
  });

  test("sitemap.xml lists exactly the indexable pages on the canonical host, and only there", async () => {
    const res = await onHost("labkiosk.org", "/sitemap.xml");
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("Content-Type"), "application/xml; charset=utf-8");
    const xml = await res.text();
    assert.match(xml, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    assert.deepEqual(locs, [
      "https://www.labkiosk.org/",
      "https://www.labkiosk.org/features",
      "https://www.labkiosk.org/specs",
      "https://www.labkiosk.org/hardware",
      "https://www.labkiosk.org/pricing",
      "https://www.labkiosk.org/download",
      "https://www.labkiosk.org/docs",
      ...DOCS_PAGES.filter((page) => page.slug).map((page) => `https://www.labkiosk.org/docs/${page.slug}`),
      "https://www.labkiosk.org/guides",
      ...GUIDE_PAGES.map((page) => `https://www.labkiosk.org/guides/${page.slug}`),
      "https://www.labkiosk.org/about",
      "https://www.labkiosk.org/contact",
      "https://www.labkiosk.org/privacy",
      "https://www.labkiosk.org/terms",
      "https://www.labkiosk.org/content-policy",
      "https://www.labkiosk.org/dpa",
      "https://www.labkiosk.org/refunds",
      "https://www.labkiosk.org/terms/bug-reports"
    ]);
    // Every listed page really is served, indexable, on the canonical host.
    for (const loc of locs) {
      const page = await onHost("www.labkiosk.org", new URL(loc).pathname);
      assert.equal(page.status, 200, `${loc} is served`);
      assert.equal(page.headers.get("X-Robots-Tag"), null, `${loc} may be indexed`);
    }
    assert.equal((await onHost("greenwood.labkiosk.org", "/sitemap.xml")).status, 404);
    assert.equal((await onHost("labkiosk-controller.example.workers.dev", "/sitemap.xml")).status, 404);
  });

  test("ads.txt names the AdSense publisher on the platform host, and only there", async () => {
    for (const host of ["labkiosk.org", "www.labkiosk.org"]) {
      const res = await onHost(host, "/ads.txt");
      assert.equal(res.status, 200, `${host} serves ads.txt`);
      assert.equal(res.headers.get("Content-Type"), "text/plain; charset=utf-8");
      assert.equal(await res.text(), "google.com, pub-7222534809944092, DIRECT, f08c47fec0942fa0\n");
    }
    assert.equal((await onHost("greenwood.labkiosk.org", "/ads.txt")).status, 404);
    assert.equal((await onHost("labkiosk-controller.example.workers.dev", "/ads.txt")).status, 404);
  });

  test("About Us is a page of its own that says who runs Lab Kiosk and how to reach them", async () => {
    const res = await onHost("www.labkiosk.org", "/about");
    assert.equal(res.status, 200);
    const html = await res.text();
    assert.match(html, /<title>About Lab Kiosk<\/title>/);
    assert.match(html, /<meta name="description" content="[^"]{50,}">/);
    assert.ok(html.includes('<link rel="canonical" href="https://www.labkiosk.org/about">'));
    assert.match(html, /<a href="\/about" class="active">About<\/a>/);
    assert.match(html, /<h1 class="page-hero-title">About <span>Lab Kiosk<\/span><\/h1>/);
    for (const text of ["Akbhoi Innovations", 'href="/contact"', "mailto:contact@labkiosk.org", "mailto:support@labkiosk.org", 'href="/privacy#advertising"', "https://github.com/akbhoi/labkiosk"]) {
      assert.ok(html.includes(text), `About says ${text}`);
    }
    assert.equal(res.headers.get("X-Robots-Tag"), null, "About may be indexed");
    // On an organization's host it is the platform's page, not the organization's.
    const elsewhere = await onHost("greenwood.labkiosk.org", "/about");
    assert.equal(elsewhere.status, 301);
    assert.equal(elsewhere.headers.get("Location"), "https://www.labkiosk.org/about");
    assert.equal((await onHost("www.labkiosk.org", "/about/")).status, 301, "a trailing slash is sent to /about");
  });

  test("The AdSense code is on the platform's reading pages only, unchanged, with the strict CSP AdSense supports", async () => {
    const adsenseTag =
      '<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7222534809944092" crossorigin="anonymous" nonce="';
    const withAds = ["/", "/features", "/specs", "/hardware", "/pricing", "/download", "/docs", "/docs/quickstart", "/about"];
    for (const path of withAds) {
      const res = await onHost("www.labkiosk.org", path);
      assert.equal(res.status, 200, `${path} renders`);
      const html = await res.text();
      const csp = res.headers.get("Content-Security-Policy") || "";
      const nonce = csp.match(/'nonce-([^']+)'/)?.[1];
      assert.ok(nonce, `${path}: the CSP has a nonce`);
      assert.ok(html.includes(`${adsenseTag}${nonce}"></script>`), `${path}: carries the AdSense loader with this response's nonce`);
      assert.equal(html.split("adsbygoogle.js").length - 1, 1, `${path}: the loader appears once`);
      assert.ok(html.includes('<meta name="google-adsense-account" content="ca-pub-7222534809944092">'), `${path}: names the AdSense account`);
      assert.match(csp, /script-src 'nonce-[^']+' [^;]*'strict-dynamic'/, `${path}: strict-dynamic lets the loader add its scripts`);
      assert.match(csp, /frame-src [^;]*https:/, `${path}: ads may draw in frames`);
      assert.match(csp, /connect-src [^;]*https:/, `${path}: ads may call Google`);
      assert.match(csp, /object-src 'none'/);
      assert.doesNotMatch(html, /<script(?![^>]*nonce=)[^>]*>/, `${path}: every script in the markup still carries the nonce`);
    }
    // Forms, legal pages, the status page, organization hosts, the consoles and the portal never carry ads, or the looser policy.
    const without: [string, string][] = [
      ["www.labkiosk.org", "/login"],
      ["www.labkiosk.org", "/register"],
      ["www.labkiosk.org", "/iso"],
      ["www.labkiosk.org", "/?login=1"],
      ["www.labkiosk.org", "/?register=1"],
      ["www.labkiosk.org", "/contact"],
      ["www.labkiosk.org", "/privacy"],
      ["www.labkiosk.org", "/terms"],
      ["www.labkiosk.org", "/status"],
      // Not yet: the Privacy Policy names the pages that show ads, and the guides are not among them.
      ["www.labkiosk.org", "/guides"],
      ["www.labkiosk.org", `/guides/${GUIDE_PAGES[0].slug}`],
      ["www.labkiosk.org", "/?tenant=greenwood"],
      ["greenwood.labkiosk.org", "/"],
      ["greenwood.labkiosk.org", "/home"],
      ["greenwood.labkiosk.org", "/privacy"],
      ["labkiosk-controller.example.workers.dev", "/"]
    ];
    for (const [host, path] of without) {
      const res = await onHost(host, path);
      const html = await res.text();
      const csp = res.headers.get("Content-Security-Policy") || "";
      assert.ok(!html.includes("adsbygoogle") && !html.includes("google-adsense-account"), `${host}${path}: no AdSense code`);
      assert.doesNotMatch(csp, /strict-dynamic|unsafe-eval/, `${host}${path}: keeps the strict policy`);
      assert.doesNotMatch(csp, /(frame|connect)-src [^;]*https:(?!\/\/)/, `${host}${path}: frames and connections stay limited`);
    }
  });

  test("Ads go only where we placed them, at a size held in advance, once their ad units are set", async () => {
    const slotted = { ...seoEnv, ADSENSE_SLOT_IN_ARTICLE: "1234567890", ADSENSE_SLOT_END_OF_PAGE: "2345678901" };
    const page = async (path: string, env: Env = slotted) =>
      (await worker.fetch(new Request(`https://www.labkiosk.org${path}`, { headers: { host: "www.labkiosk.org" } }), env)).text();
    const units = (html: string) => [...html.matchAll(/<ins class="adsbygoogle ad-unit-([a-z-]+)" style="display:block" data-ad-client="ca-pub-7222534809944092" data-ad-slot="(\d+)"><\/ins>/g)].map((m) => `${m[1]}:${m[2]}`);

    // A long documentation page: one unit before its third section, one after the article, each with its push script carrying the nonce.
    const docs = await page("/docs/kiosk-hardening");
    assert.deepEqual(units(docs), ["in-article:1234567890", "end-of-page:2345678901"]);
    const inArticle = docs.indexOf("ad-unit-in-article");
    const h2s = [...docs.matchAll(/<h2[ >]/g)].map((m) => m.index!).filter((i) => i > docs.indexOf('<article class="docs-article docs-page">'));
    assert.ok(h2s[1] < inArticle && inArticle < h2s[2], "the in-article unit sits between the second and third sections");
    assert.ok(docs.indexOf("ad-unit-end-of-page") > docs.indexOf("</article>") && docs.indexOf("ad-unit-end-of-page") < docs.indexOf('class="docs-source"'));
    assert.equal(docs.split('(adsbygoogle = window.adsbygoogle || []).push({});').length - 1, 2);
    assert.doesNotMatch(docs, /<script(?![^>]*nonce=)[^>]*>/, "every script carries the nonce");
    assert.equal(docs.split('<p class="ad-label">Advertisement</p>').length - 1, 2, "each unit is labelled");

    // The product pages and About: one unit after the content.
    for (const path of ["/features", "/specs", "/about"]) assert.deepEqual(units(await page(path)), ["end-of-page:2345678901"], path);
    // The hardware page carries one only once its table lists a model or a reseller; empty, it has nothing to read.
    const hardware = await page("/hardware");
    assert.ok(hardware.includes("No model is run by"), "the test database lists no model");
    assert.deepEqual(units(hardware), [], "no ad under an empty table");
    // Pages whose content ends in buttons, forms and organization hosts: none.
    for (const path of ["/", "/pricing", "/download", "/contact", "/guides", "/privacy"]) assert.deepEqual(units(await page(path)), [], path);
    const tenant = await (await worker.fetch(new Request("https://greenwood.labkiosk.org/home", { headers: { host: "greenwood.labkiosk.org" } }), slotted)).text();
    assert.ok(!tenant.includes("adsbygoogle"));

    // No unit IDs, or malformed ones: no unit and no empty box, only the loader.
    assert.deepEqual(units(await page("/docs/kiosk-hardening", seoEnv)), []);
    assert.ok(!(await page("/features", seoEnv)).includes('class="ad-slot'));
    const errors = mock.method(console, "error", () => {});
    try {
      const bad = await page("/docs/kiosk-hardening", { ...seoEnv, ADSENSE_SLOT_IN_ARTICLE: "ca-pub-1", ADSENSE_SLOT_END_OF_PAGE: "12\"><script>" });
      assert.deepEqual(units(bad), []);
      assert.ok(errors.mock.calls.some((c) => String(c.arguments[0]).includes("ADSENSE_SLOT_IN_ARTICLE is not an ad unit ID")));
    } finally {
      errors.mock.restore();
    }

    // Each unit's size per column width is fixed in the stylesheet, so its space is held before the ad loads.
    const css = await (await worker.fetch(new Request(`https://www.labkiosk.org${SITE_STYLESHEET_PATH}`), slotted)).text();
    for (const rule of [
      ".ad-unit-end-of-page { width: 320px; height: 100px; }",
      "@container (min-width: 740px) { .ad-unit-end-of-page { width: 728px; height: 90px; } }",
      ".ad-unit-in-article { width: 300px; height: 250px; }",
      '.ad-slot:has(ins.adsbygoogle[data-ad-status="unfilled"]) { display: none; }'
    ]) assert.ok(css.includes(rule), rule);
  });

  test("The Privacy Policy discloses AdSense the way Google asks publishers to", async () => {
    const html = await (await onHost("www.labkiosk.org", "/privacy")).text();
    assert.ok(html.includes('<h2 id="advertising">'), "an Advertising section the cookie banner and About link to");
    for (const phrase of [
      "Third-party vendors, including Google, use cookies to serve ads based on a visitor's prior visits to this website or to other websites.",
      "Google's use of advertising cookies enables it and its partners to serve ads",
      'href="https://adssettings.google.com/"',
      'href="https://optout.aboutads.info/"',
      'href="https://support.google.com/admanager/answer/94149"',
      "<strong>Google AdSense:</strong>"
    ]) {
      assert.ok(html.includes(phrase), `the Privacy Policy says ${phrase}`);
    }
    assert.doesNotMatch(html, /It is not used for advertising/, "no longer says the website has no advertising");
    const home = await (await onHost("www.labkiosk.org", "/")).text();
    assert.ok(home.includes('Some pages show ads from Google AdSense, which uses cookies as our <a href="/privacy#advertising">Privacy Policy</a> explains.'), "the cookie banner mentions the ads");
  });

  test("Only the platform's public pages may be indexed; every other page says noindex", async () => {
    const indexable: [string, string][] = [
      ["www.labkiosk.org", "/"],
      ["www.labkiosk.org", "/?login=1"],
      ["www.labkiosk.org", "/features"],
      ["www.labkiosk.org", "/specs"],
      ["www.labkiosk.org", "/pricing"],
      ["www.labkiosk.org", "/download"],
      ["www.labkiosk.org", "/docs"],
      ["www.labkiosk.org", "/privacy"],
      ["www.labkiosk.org", "/terms"],
      ["www.labkiosk.org", "/content-policy"],
      ["www.labkiosk.org", "/dpa"],
      ["www.labkiosk.org", "/terms/bug-reports"]
    ];
    for (const [host, path] of indexable) {
      const res = await onHost(host, path);
      assert.equal(res.status, 200, `${host}${path} is served`);
      assert.equal(res.headers.get("X-Robots-Tag"), null, `${host}${path} may be indexed`);
    }
    const hidden: [string, string, string | undefined][] = [
      ["www.labkiosk.org", "/login", undefined],
      ["www.labkiosk.org", "/register", undefined],
      ["www.labkiosk.org", "/?tenant=greenwood", undefined],
      ["www.labkiosk.org", "/super/organizations", superSessionCookie],
      ["greenwood.labkiosk.org", "/", undefined],
      ["greenwood.labkiosk.org", "/home", undefined],
      ["greenwood.labkiosk.org", "/privacy", undefined],
      ["greenwood.labkiosk.org", "/admin/workstations", orgSessionCookie],
      ["no-such-organization.labkiosk.org", "/", undefined],
      ["labkiosk-controller.example.workers.dev", "/", undefined]
    ];
    for (const [host, path, cookie] of hidden) {
      const res = await onHost(host, path, cookie ? { cookie } : {});
      assert.ok((res.headers.get("Content-Type") || "").startsWith("text/html"), `${host}${path} is a page`);
      assert.equal(res.headers.get("X-Robots-Tag"), "noindex, nofollow", `${host}${path} says noindex`);
    }
  });

  test("Canonical links point at the canonical host, and only indexable pages carry one", async () => {
    const canonical = (html: string) => html.match(/<link rel="canonical" href="([^"]+)">/)?.[1] ?? null;

    const landing = await (await onHost("www.labkiosk.org", "/")).text();
    assert.equal(canonical(landing), "https://www.labkiosk.org/");
    assert.match(landing, /<meta property="og:url" content="https:\/\/www\.labkiosk\.org\/">/);
    assert.match(landing, /<meta property="og:title" content="Lab Kiosk OS - /);
    assert.match(landing, /<meta name="twitter:card" content="summary_large_image">/);
    assert.match(landing, /<meta property="og:image" content="https:\/\/www\.labkiosk\.org\/social-card\.png">/);
    // The other host name of the platform sends a public page to the canonical one.
    const other = await onHost("labkiosk.org", "/pricing");
    assert.equal(other.status, 301);
    assert.equal(other.headers.get("Location"), "https://www.labkiosk.org/pricing");
    assert.match(landing, /<link rel="icon" href="\/favicon\.svg" type="image\/svg\+xml">/);
    const ld = landing.match(/<script type="application\/ld\+json" nonce="[^"]+">([\s\S]*?)<\/script>/);
    assert.ok(ld, "the landing page carries structured data with the nonce");
    const graph = JSON.parse(ld[1])["@graph"] as { "@type": string; url: string }[];
    assert.deepEqual(graph.map((node) => [node["@type"], node.url]), [
      ["Organization", "https://www.labkiosk.org/"],
      ["WebSite", "https://www.labkiosk.org/"]
    ]);

    // A legal page served on an organization's host points at the platform's copy.
    const legal = await (await onHost("greenwood.labkiosk.org", "/privacy")).text();
    assert.equal(canonical(legal), "https://www.labkiosk.org/privacy");
    assert.match(legal, /<meta name="description" content="[^"]{50,}">/);

    for (const [host, path] of [["www.labkiosk.org", "/login"], ["www.labkiosk.org", "/?tenant=greenwood"], ["greenwood.labkiosk.org", "/"]]) {
      const html = await (await onHost(host, path)).text();
      assert.equal(canonical(html), null, `${host}${path} has no canonical link`);
      assert.doesNotMatch(html, /og:url|application\/ld\+json/, `${host}${path} has no social preview or structured data`);
    }

    // Without CANONICAL_HOST the platform domain itself is canonical.
    const apex = await (await worker.fetch(request("/"), mockEnv)).text();
    assert.equal(canonical(apex), "https://labkiosk.org/");
  });

  test("A CANONICAL_HOST outside the platform domain is refused, not published", async () => {
    for (const bad of ["www.example.com", "evil.org/labkiosk.org", "https://www.labkiosk.org"]) {
      await assert.rejects(
        () => worker.fetch(request("/"), { ...mockEnv, CANONICAL_HOST: bad }),
        /CANONICAL_HOST/,
        `${bad} is refused`
      );
    }
  });

  test("The Zaraz analytics loader may run on the platform's public pages and nowhere else", async () => {
    const scriptSrc = (res: Response) =>
      (res.headers.get("Content-Security-Policy") || "").split("; ").find((d) => d.startsWith("script-src ")) || "";
    for (const path of ["/privacy", "/terms", "/login", "/contact"]) {
      const src = scriptSrc(await onHost("www.labkiosk.org", path));
      assert.match(src, /^script-src 'nonce-[^']+' https:\/\/www\.labkiosk\.org\/cdn-cgi\/zaraz\/s\.js$/, `www${path} allows exactly the Zaraz loader`);
    }
    // Pages with ads add AdSense's strict policy (see the AdSense test) after the same loader.
    for (const path of ["/", "/features", "/specs", "/pricing", "/download", "/docs"]) {
      const src = scriptSrc(await onHost("www.labkiosk.org", path));
      assert.match(
        src,
        /^script-src 'nonce-[^']+' https:\/\/www\.labkiosk\.org\/cdn-cgi\/zaraz\/s\.js 'strict-dynamic' 'unsafe-eval' 'unsafe-inline' https:$/,
        `www${path} allows the Zaraz loader and AdSense`
      );
    }
    const blocked: [string, string, string | undefined][] = [
      ["www.labkiosk.org", "/super/organizations", superSessionCookie],
      ["www.labkiosk.org", "/?tenant=greenwood", undefined],
      ["greenwood.labkiosk.org", "/", undefined],
      ["greenwood.labkiosk.org", "/home", undefined],
      ["greenwood.labkiosk.org", "/privacy", undefined],
      ["greenwood.labkiosk.org", "/admin/workstations", orgSessionCookie],
      ["labkiosk-controller.example.workers.dev", "/", undefined]
    ];
    for (const [host, path, cookie] of blocked) {
      const src = scriptSrc(await onHost(host, path, cookie ? { cookie } : {}));
      assert.match(src, /^script-src 'nonce-[^']+'$/, `${host}${path} allows only its own nonce`);
    }
  });

  test("Without DEFAULT_DOMAIN no host is substituted: nothing is indexable but a development host", async () => {
    const bare: Env = { ...mockEnv, DEFAULT_DOMAIN: undefined };
    const fetchOn = (host: string, path: string) =>
      worker.fetch(new Request(`https://${host}${path}`, { headers: { host } }), bare);

    const landing = await fetchOn("labkiosk.org", "/");
    assert.equal(landing.headers.get("X-Robots-Tag"), "noindex, nofollow");
    assert.doesNotMatch(landing.headers.get("Content-Security-Policy") || "", /zaraz/);
    assert.doesNotMatch(await landing.text(), /rel="canonical"/);
    assert.equal(await (await fetchOn("labkiosk.org", "/robots.txt")).text(), "User-agent: *\nDisallow: /api/\n");
    assert.equal((await fetchOn("labkiosk.org", "/sitemap.xml")).status, 404);

    // A local run still links to itself.
    const local = await worker.fetch(new Request("http://localhost:8787/sitemap.xml", { headers: { host: "localhost:8787" } }), bare);
    assert.match(await local.text(), /<loc>http:\/\/localhost:8787\/<\/loc>/);

    await assert.rejects(
      () => worker.fetch(request("/"), { ...bare, CANONICAL_HOST: "www.labkiosk.org" }),
      /CANONICAL_HOST is set but DEFAULT_DOMAIN is not/
    );
  });

  test("Serves the site icon", async () => {
    const res = await onHost("www.labkiosk.org", "/favicon.svg");
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("Content-Type"), "image/svg+xml");
    const svg = await res.text();
    assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
    assert.ok(svg.includes(`fill="${PALETTE["--accent"][0]}"`), "the icon uses the accent colour");
  });

  test("Serves the BIMI logo in the SVG Tiny PS profile, on the platform host only", async () => {
    for (const host of ["labkiosk.org", "www.labkiosk.org"]) {
      const res = await onHost(host, "/bimi.svg");
      assert.equal(res.status, 200, host);
      assert.equal(res.headers.get("Content-Type"), "image/svg+xml");
      const svg = await res.text();
      assert.match(svg, /<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" version="1\.2" baseProfile="tiny-ps" viewBox="0 0 48 48">/);
      assert.match(svg, /<title>Lab Kiosk<\/title>/);
      assert.doesNotMatch(svg, /<script|href=|<image|\sx="0"\sy="0"/, "nothing external or scripted");
      assert.match(svg, /<rect width="48" height="48" fill="#[0-9a-fA-F]{6}"\/>/, "a solid square background");
    }
    assert.equal((await onHost("greenwood.labkiosk.org", "/bimi.svg")).status, 404);
  });
  // ------------------------------------------------ over-the-air updates (phase 3)

  /** An R2 bucket holding the given objects, as much of one as the releases sync reads. */
  const fakeReleasesBucket = (objects: Record<string, string>) =>
    ({
      list: async ({ prefix = "", delimiter }: { prefix?: string; delimiter?: string }) => {
        const prefixes = new Set<string>();
        for (const key of Object.keys(objects)) {
          if (!key.startsWith(prefix)) continue;
          const rest = key.slice(prefix.length);
          const cut = delimiter ? rest.indexOf(delimiter) : -1;
          if (cut >= 0) prefixes.add(prefix + rest.slice(0, cut + 1));
        }
        return { objects: [], delimitedPrefixes: [...prefixes], truncated: false };
      },
      get: async (key: string) =>
        key in objects ? { size: objects[key].length, text: async () => objects[key] } : null,
      head: async (key: string) => (key in objects ? { size: objects[key].length } : null)
    }) as unknown as R2Bucket;

  const releaseManifest = (version: string, kind = "feature", baseVersion: string | null = null) =>
    JSON.stringify({
      version,
      channel: "stable",
      kind,
      baseVersion,
      securityFloor: "2.6.0",
      builtAt: "2026-10-09T00:00:00Z",
      files: [
        { name: "vmlinuz", size: 8_000_000, sha256: "a".repeat(64), chunkSize: 8388608, chunks: [] },
        { name: "initrd.img", size: 40_000_000, sha256: "b".repeat(64), chunkSize: 8388608, chunks: [] },
        { name: "filesystem.squashfs", size: 900_000_000, sha256: "c".repeat(64), chunkSize: 8388608, chunks: [] }
      ]
    });

  const releasesEnv = {
    ...mockEnv,
    RELEASES: fakeReleasesBucket({
      "releases/2.9.0/manifest.json": releaseManifest("2.9.0"),
      "releases/2.9.0/manifest.json.sig": "sig",
      "releases/2.9.1-rc1/manifest.json": releaseManifest("2.9.1-rc1"),
      "releases/2.9.1-rc1/manifest.json.sig": "sig",
      // A folder without its signature is reported, never recorded.
      "releases/3.0.0/manifest.json": releaseManifest("3.0.0"),
      // A manifest naming another version is reported too.
      "releases/3.1.0/manifest.json": releaseManifest("2.9.0"),
      "releases/3.1.0/manifest.json.sig": "sig"
    }),
    RELEASES_BASE_URL: "https://releases.example.org/"
  } as Env;
  /** Enrol from an address of its own: an earlier test throttles the default one. */
  const enrolOta = async (clientId: string) => {
    const { res, data } = await callJson("/api/devices/enroll", {
      ...json({ subdomain: "greenwood", enrollmentKey, clientId }),
      headers: { "CF-Connecting-IP": "198.51.100.77" }
    });
    assert.equal(res.status, 200, `enrolling ${clientId}`);
    return data.deviceToken as string;
  };
  const callWith = (env: Env, path: string, init: RequestInit & { cookie?: string; bearer?: string } = {}) =>
    worker.fetch(request(path, init), env);

  /** Sign in a new staff account of Greenwood holding exactly these permissions. */
  const staffWith = async (email: string, permissions: string[]) => {
    const password = "UpdatesStaff123!";
    const created = await call("/api/tenant/staff?tenant=greenwood", {
      ...json({ name: email.split("@")[0], email, password, role: "operator", permissions }),
      cookie: orgSessionCookie
    });
    assert.equal(created.status, 200, `creating ${email}`);
    const login = await call("/api/auth/login", json({ email, password }));
    return (await sessionOf(login));
  };

  test("Release versions order as the workstation's updater orders them", () => {
    assert.ok(compareVersions("2.9.0", "2.8.0") > 0);
    assert.ok(compareVersions("2.9.0-rc1", "2.9.0") < 0);
    assert.ok(compareVersions("2.9.0-rc.2", "2.9.0-rc.10") < 0, "numeric identifiers compare as numbers");
    assert.ok(compareVersions("2.10.0", "2.9.9") > 0);
    assert.equal(compareVersions("2.9.0", "2.9.0"), 0);
    assert.ok(!isReleaseVersion("2.9"));
    assert.ok(!isReleaseVersion("2.9.0\n"));
    assert.ok(!isReleaseVersion("../2.9.0"));
  });

  test("A workstation moves one major at a time, and a pilot group alone takes a major being tried", () => {
    const release = (version: string, extra: Partial<ReleaseOffer> = {}): ReleaseOffer => ({
      version,
      kind: "feature",
      sizeBytes: 1,
      classifiedAt: 1,
      ...extra
    });
    const releases = [release("4.0.0"), release("3.1.0", { gated: true, pilotGroup: "Lab A" }), release("2.5.0"), release("2.4.0")];
    const next = (running: string, group: string | null = null) => workstationOffer(releases, running, group).release?.version ?? null;
    assert.equal(next("2.4.0"), "2.5.0", "the newest of its own major first");
    assert.equal(next("2.5.0"), "2.5.0", "3 is gated outside the pilot, and 4 is two majors away");
    assert.equal(next("2.5.0", "Lab A"), "3.1.0", "the pilot group takes 3");
    assert.equal(next("2.5.0", "Lab B"), "2.5.0");
    assert.equal(next("3.1.0"), "4.0.0", "a workstation on 3 moves on to 4");
    assert.equal(workstationOffer(releases, null).release?.version, "4.0.0", "an updater that does not say what it runs gets the newest");
    assert.equal(updateTargetFor(releases, "2.5.0", "Lab A")?.version, "3.1.0");
    assert.equal(updateTargetFor(releases, "2.5.0"), null);
    const status = { imageVersion: "2.5.0", update: { phase: "idle" } } as Parameters<typeof installTargetFor>[1];
    assert.equal(installTargetFor(releases, status, "Lab A")?.version, "3.1.0");
    assert.equal(releaseNudgeTarget(releases, { phase: "idle" }, "2.5.0", "Lab A")?.version, "3.1.0");
    assert.equal(releaseNudgeTarget(releases, { phase: "idle" }, "2.5.0"), null);
  });

  test("A workstation is reminded of a release only when it runs an older image and holds nothing newer", () => {
    const offer = { version: "2.9.0", kind: "feature" as const, sizeBytes: 1, classifiedAt: 1 };
    const wanted = (releases: ReleaseOffer[], update: Parameters<typeof releaseNudgeTarget>[1], image: string | undefined) =>
      releaseNudgeTarget(releases, update, image)?.version ?? null;
    assert.equal(wanted([offer], { phase: "idle" }, "2.8.0"), "2.9.0");
    assert.equal(wanted([offer], { phase: "error", detail: "x" }, "2.8.0"), "2.9.0");
    assert.equal(wanted([offer], { phase: "ready", version: "2.8.5" }, "2.8.0"), "2.9.0", "an older download is replaced");
    assert.equal(wanted([], { phase: "idle" }, "2.8.0"), null, "nothing offered");
    assert.equal(wanted([offer], undefined, "2.8.0"), null, "an agent too old to report updates");
    assert.equal(wanted([offer], { phase: "live" }, "2.8.0"), null, "a live session is re-flashed");
    assert.equal(wanted([offer], { phase: "idle" }, "2.9.0"), null, "already running it");
    assert.equal(wanted([offer], { phase: "idle" }, "3.0.0"), null, "running a newer one");
    assert.equal(wanted([offer], { phase: "idle" }, undefined), null);
    assert.equal(wanted([offer], { phase: "downloading", version: "2.9.0" }, "2.8.0"), null);
    assert.equal(wanted([offer], { phase: "ready", version: "2.9.0" }, "2.8.0"), null);
    assert.equal(wanted([offer], { phase: "installing", version: "2.9.0" }, "2.8.0"), null);
  });

  test("Phase 4: a security release for a workstation's own line comes before the newest release", () => {
    const at = (version: string, kind: "feature" | "security", classifiedAt = 1): ReleaseOffer => ({ version, kind, sizeBytes: 1, classifiedAt });
    // Newest first, as offeredReleases() sorts them.
    const releases = [at("2.10.0", "feature"), at("2.9.2", "security"), at("2.9.1", "security"), at("2.8.1", "security"), at("2.9.0", "feature")];
    assert.equal(updateTargetFor(releases, "2.9.0")?.version, "2.9.2", "the newest fix for its line");
    assert.equal(updateTargetFor(releases, "2.9.2")?.version, "2.10.0", "no fix left: the newest release");
    assert.equal(updateTargetFor(releases, "2.8.0")?.version, "2.8.1");
    assert.equal(updateTargetFor(releases, "2.7.0")?.version, "2.10.0", "a line nobody rebuilds");
    assert.equal(updateTargetFor(releases, "2.10.0"), null);
    assert.equal(updateTargetFor(releases, "garbage"), null);

    // A security release of a line its channel offers no feature release of reaches that line alone.
    const lineOnly = [at("3.1.1", "security"), at("3.0.0", "feature")].map((r) => (r.kind === "security" ? { ...r, lineOnly: true } : r));
    assert.equal(updateTargetFor(lineOnly, "3.1.0")?.version, "3.1.1", "a workstation already on 3.1 gets its fix");
    assert.equal(updateTargetFor(lineOnly, "2.9.0")?.version, "3.0.0", "one on another line is not moved onto 3.1");
    assert.equal(workstationOffer(lineOnly, null).release?.version, "3.0.0", "nor is an updater that does not say what it runs");

    // A minor release installs at the next boot by itself; a new major only once its administrator confirmed it.
    const minor = at("2.10.0", "feature");
    assert.equal(installsByItself(minor, "2.9.0"), true);
    assert.equal(installsByItself(minor, "2.10.0"), false, "already running it");
    assert.equal(installsByItself(minor, null), false, "an updater that does not say what it runs");
    assert.equal(installsByItself(at("3.0.0", "feature"), "2.9.0"), false, "a major nobody confirmed");
    assert.equal(installsByItself({ ...at("3.0.0", "feature"), approved: true }, "2.9.0"), true, "confirming the major is the approval");
    assert.equal(installsByItself(at("2.9.2", "security"), "2.9.0"), true);
    assert.equal(installsByItself(at("2.8.1", "security"), "2.9.0"), false, "another line's fix");
    assert.equal(releaseNudgeTarget([minor], { phase: "ready", version: "2.10.0", kind: "feature" }, "2.9.0")?.version, "2.10.0",
      "held ready (by an updater from before this), a minor release is staged");

    const nudge = (update: Parameters<typeof releaseNudgeTarget>[1], image: string) => releaseNudgeTarget(releases, update, image)?.version ?? null;
    assert.equal(nudge({ phase: "ready", version: "2.10.0", kind: "feature" }, "2.9.0"), "2.9.2", "a fix displaces a waiting feature release");
    assert.equal(nudge({ phase: "staged", version: "2.9.2", kind: "security", since: 5 }, "2.9.0"), null, "staged: nothing to do");
    assert.equal(nudge({ phase: "staged", version: "2.9.1", kind: "security", since: 5 }, "2.9.0"), "2.9.2", "a newer fix replaces a staged one");
    assert.equal(nudge({ phase: "ready", version: "2.9.2", kind: "security" }, "2.9.0"), "2.9.2", "held ready, it is staged");
    assert.equal(nudge({ phase: "ready", version: "2.10.0" }, "2.9.0"), null, "a 2.9.0 updater only ever fetches the newest release");

    const status = (imageVersion: string, update: Parameters<typeof releaseNudgeTarget>[1]) => ({
      clientId: "A", clientNum: 1, ip: "", isLocked: false, activeUrl: "", lastSeen: 0, online: true, transport: "websocket" as const, imageVersion, update
    });
    assert.equal(installTargetFor(releases, status("2.9.0", { phase: "ready", version: "2.9.2", kind: "security" }))?.version, "2.9.2");
    assert.equal(installTargetFor(releases, status("2.9.0", { phase: "ready", version: "2.10.0" }))?.version, "2.10.0", "a 2.9.0 updater");
    assert.equal(installTargetFor([], status("2.9.0", { phase: "idle" })), null);
    assert.match(
      String(installRefusal(status("2.9.0", { phase: "staged", version: "2.9.2", kind: "security", since: 5 }), "2.9.2")),
      /next restart/
    );

    const pending = securityReleasesPending(releases, [
      { image_version: "2.9.0" },
      { image_version: "2.9.1" },
      { image_version: "2.9.2" },
      { image_version: "2.8.0" },
      { image_version: null }
    ]);
    assert.deepEqual(pending, [
      { version: "2.9.2", offeredAt: 1, workstations: 2 },
      { version: "2.8.1", offeredAt: 1, workstations: 1 }
    ]);
  });

  test("Only an online workstation holding the release verified may be told to install it", () => {
    const base = { clientId: "A", clientNum: 1, ip: "", isLocked: false, activeUrl: "", lastSeen: 0, online: true, transport: "websocket" as const, imageVersion: "2.8.0" };
    assert.equal(installRefusal({ ...base, update: { phase: "ready", version: "2.9.0" } }, "2.9.0"), null);
    assert.equal(installRefusal(undefined, "2.9.0"), "Offline");
    assert.equal(installRefusal({ ...base, online: false, update: { phase: "ready", version: "2.9.0" } }, "2.9.0"), "Offline");
    assert.match(String(installRefusal({ ...base }, "2.9.0")), /too old/);
    assert.match(String(installRefusal({ ...base, update: { phase: "live" } }, "2.9.0")), /re-flashing/);
    assert.match(String(installRefusal({ ...base, update: { phase: "ready", version: "2.8.5" } }, "2.9.0")), /not downloaded/);
    assert.match(String(installRefusal({ ...base, update: { phase: "downloading", version: "2.9.0" } }, "2.9.0")), /downloading/);
    assert.match(String(installRefusal({ ...base, update: { phase: "error" } }, "2.9.0")), /failed/);
    assert.match(String(installRefusal({ ...base, imageVersion: "2.9.0", update: { phase: "up-to-date" } }, "2.9.0")), /up to date/);
  });

  test("A workstation's update report is validated, and anything unusable is dropped", () => {
    assert.deepEqual(normalizeUpdateReport({ phase: "downloading", version: "2.9.0", progress: 140.7 }), {
      phase: "downloading",
      version: "2.9.0",
      progress: 100
    });
    assert.equal(normalizeUpdateReport({ phase: "rooted" }), null);
    assert.equal(normalizeUpdateReport("ready"), null);
    assert.deepEqual(normalizeUpdateReport({ phase: "ready", version: "<script>" }), { phase: "ready" });
    assert.equal(normalizeUpdateReport({ phase: "error", detail: "x".repeat(900) })!.detail!.length, 300);
    assert.deepEqual(normalizeUpdateReport({ phase: "staged", version: "2.9.1", kind: "security", since: 1790000000 }), {
      phase: "staged",
      version: "2.9.1",
      kind: "security",
      since: 1790000000
    });
    assert.deepEqual(normalizeUpdateReport({ phase: "staged", kind: "urgent", since: "1790000000" }), { phase: "staged" });
    assert.deepEqual(normalizeUpdateReport({ phase: "staged", since: -1 }), { phase: "staged" });
  });

  test("Releases: only a super admin lists or classifies them, and the bucket is required", async () => {
    for (const cookie of [undefined, orgSessionCookie]) {
      const res = await callWith(releasesEnv, "/api/super/releases", { cookie });
      assert.ok([401, 403].includes(res.status), `listing answered ${res.status}`);
      for (const path of ["/api/super/releases/classify", "/api/super/releases/revoke"]) {
        const write = await callWith(releasesEnv, path, { ...json({ version: "2.9.0", channel: "stable" }), cookie });
        assert.ok([401, 403].includes(write.status), `${path} answered ${write.status}`);
      }
    }
    assert.equal((await call("/api/super/releases", { cookie: superSessionCookie })).status, 503, "no RELEASES binding");
    const crossSite = await callWith(releasesEnv, "/api/super/releases/classify", {
      ...json({ version: "2.9.0", channel: "stable" }),
      cookie: superSessionCookie,
      headers: { Origin: "https://evil.example" }
    });
    assert.equal(crossSite.status, 403, "a cross-site classification is refused");
  });

  test("Releases: found in the bucket, reported when broken, and offered only once classified", async () => {
    const listed = await callWith(releasesEnv, "/api/super/releases", { cookie: superSessionCookie });
    assert.equal(listed.status, 200);
    const body = await listed.json<any>();
    assert.deepEqual(body.releases.map((r: any) => r.version), ["2.9.0", "2.9.1-rc1"].sort((a, b) => compareVersions(b, a)));
    assert.equal(body.downloadsConfigured, true);
    assert.equal(body.downloadsDevelopmentOnly, false, "a custom domain on the bucket is the production address");
    const devAddress = { ...releasesEnv, RELEASES_BASE_URL: "https://pub-0123456789abcdef.r2.dev" } as Env;
    const flagged = await (await callWith(devAddress, "/api/super/releases", { cookie: superSessionCookie })).json<any>();
    assert.equal(flagged.downloadsConfigured, true, "r2.dev still works");
    assert.equal(flagged.downloadsDevelopmentOnly, true, "but Super Admin is told it is rate-limited and uncached");
    assert.ok(body.releases.every((r: any) => r.channel === null), "nothing is offered until classified");
    assert.equal(body.releases.find((r: any) => r.version === "2.9.0").sizeBytes, 948_000_000);
    const problems = Object.fromEntries(body.problems.map((p: any) => [p.version, p.problem]));
    assert.match(problems["3.0.0"], /sig is missing/);
    assert.match(problems["3.1.0"], /holds the manifest of 2\.9\.0/);

    const classify = (payload: unknown) =>
      callWith(releasesEnv, "/api/super/releases/classify", { ...json(payload), cookie: superSessionCookie });
    assert.equal((await classify({ version: "9.9.9", channel: "stable" })).status, 404);
    assert.equal((await classify({ version: "2.9.0", channel: "nightly" })).status, 400);
    assert.equal((await classify({ version: "2.9.0; DROP TABLE releases", channel: "stable" })).status, 400);
    assert.equal((await classify({ version: "2.9.0", channel: "beta" })).status, 200);

    const { logs } = await (await call("/api/super/audit-logs?limit=50", { cookie: superSessionCookie })).json<any>();
    assert.ok(logs.some((l: any) => l.action === "release.classify" && /2\.9\.0 -> beta/.test(l.details)));
  });

  test("Releases: a build for another architecture is recorded with its release and offered to that architecture alone", async () => {
    const db = createLocalD1Database();
    await initSchema(db);
    const arm = (version: string, architecture = "arm64") => JSON.stringify({ ...JSON.parse(releaseManifest(version)), architecture });
    const bucket = fakeReleasesBucket({
      // amd64 alone, as every release before arm64.
      "releases/4.0.0/manifest.json": releaseManifest("4.0.0"),
      "releases/4.0.0/manifest.json.sig": "sig",
      // Both, the arm64 build in a folder of its own.
      "releases/4.1.0/manifest.json": releaseManifest("4.1.0"),
      "releases/4.1.0/manifest.json.sig": "sig",
      "releases/4.1.0/arm64/manifest.json": arm("4.1.0"),
      "releases/4.1.0/arm64/manifest.json.sig": "sig",
      // An arm64 folder holding another version's build is reported, and the release is not recorded.
      "releases/4.2.0/manifest.json": releaseManifest("4.2.0"),
      "releases/4.2.0/manifest.json.sig": "sig",
      "releases/4.2.0/arm64/manifest.json": arm("4.1.0"),
      "releases/4.2.0/arm64/manifest.json.sig": "sig",
      // An arm64 build without its signature, too.
      "releases/4.3.0/manifest.json": releaseManifest("4.3.0"),
      "releases/4.3.0/manifest.json.sig": "sig",
      "releases/4.3.0/arm64/manifest.json": arm("4.3.0"),
      // amd64's folder holding an arm64 manifest.
      "releases/4.4.0/manifest.json": arm("4.4.0"),
      "releases/4.4.0/manifest.json.sig": "sig",
      // A manifest naming amd64 outright is not one CI writes.
      "releases/4.5.0/manifest.json": arm("4.5.0", "amd64"),
      "releases/4.5.0/manifest.json.sig": "sig"
    });
    const sync = await syncReleases(bucket, db);
    assert.deepEqual(sync.added, ["4.0.0", "4.1.0"]);
    const problems = Object.fromEntries(sync.problems.map((p) => [p.version, p.problem]));
    assert.match(problems["4.2.0"], /arm64 folder holds the arm64 manifest of 4\.1\.0/);
    assert.match(problems["4.3.0"], /arm64 build's manifest\.json\.sig is missing/);
    assert.match(problems["4.4.0"], /holds a arm64 manifest, not amd64's/);
    assert.match(problems["4.5.0"], /invalid architecture/);
    const stored = await db.prepare("SELECT version, architectures FROM releases ORDER BY version").all<{ version: string; architectures: string }>();
    assert.deepEqual(stored.results?.map((row) => ({ ...row })), [
      { version: "4.0.0", architectures: "amd64" },
      { version: "4.1.0", architectures: "amd64,arm64" }
    ]);
    await db.prepare("UPDATE releases SET channel = 'stable'").run();
    const versions = async (architecture?: string) =>
      (await offeredReleases(db, "stable", null, Math.floor(Date.now() / 1000), architecture)).map((r) => r.version);
    assert.deepEqual(await versions(), ["4.1.0", "4.0.0"], "amd64 when the workstation does not say");
    assert.deepEqual(await versions("arm64"), ["4.1.0"], "an arm64 workstation is never offered an amd64-only release");
    assert.deepEqual(await versions("riscv64"), []);
    assert.deepEqual(releaseArchitectures("arm64,amd64,../x,arm64"), ["amd64", "arm64"]);
    assert.deepEqual(releaseArchitectures(""), ["amd64"]);

    const env = { ...mockEnv, RELEASES_BASE_URL: "https://releases.example.org/" } as Env;
    assert.equal(releaseFolderUrl(env, "4.1.0"), "https://releases.example.org/releases/4.1.0");
    assert.equal(releaseFolderUrl(env, "4.1.0", "arm64"), "https://releases.example.org/releases/4.1.0/arm64");
    assert.equal(releaseFolderUrl(env, "4.1.0", "../x"), null);
  });

  test("Update settings: the channel belongs to staff holding the updates permission", async () => {
    const anonymous = await call("/api/settings/updates?tenant=greenwood");
    assert.ok([401, 403].includes(anonymous.status));
    assert.equal((await call("/api/settings/updates?tenant=greenwood", { cookie: rivalSessionCookie })).status, 403);
    const settingsOnly = await staffWith("settings-only@greenwood.example", ["settings"]);
    assert.equal((await call("/api/settings/updates?tenant=greenwood", { cookie: settingsOnly })).status, 403, "settings is not updates");
    const crossSite = await call("/api/settings/updates?tenant=greenwood", {
      ...json({ channel: "beta" }),
      cookie: orgSessionCookie,
      headers: { Origin: "https://evil.example" }
    });
    assert.equal(crossSite.status, 403);
    const bad = await call("/api/settings/updates?tenant=greenwood", { ...json({ channel: "nightly" }), cookie: orgSessionCookie });
    assert.equal(bad.status, 400);
    for (const payload of [{ securityUpdates: "never" }, {}, { channel: "stable", securityUpdates: "approval" }, { securityUpdates: "next_boot" }]) {
      const refused = await call("/api/settings/updates?tenant=greenwood", { ...json(payload), cookie: orgSessionCookie });
      assert.equal(refused.status, 400, JSON.stringify(payload));
    }
    const rivalWrite = await call("/api/settings/updates?tenant=greenwood", {
      ...json({ channel: "beta" }),
      cookie: rivalSessionCookie
    });
    assert.equal(rivalWrite.status, 403, "another organization's admin cannot change it");

    const { res, data } = await callJson("/api/settings/updates?tenant=greenwood", { cookie: orgSessionCookie });
    assert.equal(res.status, 200);
    assert.equal(data.channel, "stable", "every organization starts on stable");
    assert.equal(data.offer, null, "2.9.0 is beta only");
    assert.equal(data.securityUpdates, undefined, "minor updates and security fixes always install at the next boot");
    assert.deepEqual(data.pending, []);
  });

  test("A workstation asks for its organization's release with its own token, and the address must be set", async () => {
    const token = await enrolOta("WS-OTA");
    assert.equal((await callWith(releasesEnv, "/api/devices/update")).status, 401);
    assert.equal((await callWith(releasesEnv, "/api/devices/update", { bearer: "f".repeat(64) })).status, 401);

    const stable = await (await callWith(releasesEnv, "/api/devices/update", { bearer: token })).json<any>();
    assert.equal(stable.release, null, "a stable organization is not offered a beta release");

    const switched = await callJson("/api/settings/updates?tenant=greenwood", { ...json({ channel: "beta" }), cookie: orgSessionCookie });
    assert.equal(switched.res.status, 200);
    assert.equal(switched.data.offer.version, "2.9.0", "a beta organization is offered the newest of beta and stable");
    // The Workstations banner counts the workstations whose system image is older than the offer.
    const db = getDatabase(mockEnv);
    const reported = await db.prepare("SELECT tenant_id, image_version FROM client_devices WHERE client_id = 'PC-BUG'").first<any>();
    assert.equal(reported.image_version, "2.5.1", "an earlier test has PC-BUG report its version");
    const older = await db
      .prepare("SELECT COUNT(*) AS n FROM client_devices WHERE tenant_id = ? AND image_version IS NOT NULL")
      .bind(reported.tenant_id)
      .first<{ n: number }>();
    const behind = await callJson("/api/settings/updates?tenant=greenwood", { cookie: orgSessionCookie });
    assert.equal(behind.data.behind, older!.n);
    await db.prepare("UPDATE client_devices SET image_version = '2.9.0' WHERE client_id = 'PC-BUG'").run();
    const current = await callJson("/api/settings/updates?tenant=greenwood", { cookie: orgSessionCookie });
    assert.equal(current.data.behind, older!.n - 1, "a workstation on the offered version is not behind");
    await db.prepare("UPDATE client_devices SET image_version = '2.5.1' WHERE client_id = 'PC-BUG'").run();

    const offered = await (await callWith(releasesEnv, "/api/devices/update", { bearer: token })).json<any>();
    assert.deepEqual(offered.release, {
      version: "2.9.0",
      kind: "feature",
      sizeBytes: 948_000_000,
      url: "https://releases.example.org/releases/2.9.0",
      automatic: false
    }, "an updater that does not say what it runs installs nothing by itself");
    const amd = await (await callWith(releasesEnv, "/api/devices/update?arch=amd64", { bearer: token })).json<any>();
    assert.equal(amd.release.url, "https://releases.example.org/releases/2.9.0", "amd64's build is the folder itself");
    assert.equal((await callWith(releasesEnv, "/api/devices/update?arch=../amd64", { bearer: token })).status, 400);
    const arm = await (await callWith(releasesEnv, "/api/devices/update?arch=arm64", { bearer: token })).json<any>();
    assert.equal(arm.release, null, "an arm64 workstation is not offered a release with no arm64 build");
    assert.equal((await callWith(mockEnv, "/api/devices/update", { bearer: token })).status, 503, "no public address configured");
    const plainHttp = { ...releasesEnv, RELEASES_BASE_URL: "http://releases.example.org" } as Env;
    assert.equal((await callWith(plainHttp, "/api/devices/update", { bearer: token })).status, 503, "https only");
  });

  test("A connected workstation hears of the release, reports its download, and installs only on request", async () => {
    const tenantId = await greenwoodId();
    await enrolOta("WS-OTA2");
    const ready = await hubs().connectDevice({ tenantId, clientId: "WS-OTA", ip: "10.0.0.21", portal: portalContext() });
    const idle = await hubs().connectDevice({ tenantId, clientId: "WS-OTA2", ip: "10.0.0.22", portal: portalContext() });
    const released = (socket: typeof ready) =>
      ofType(socket, "commands").flatMap((m) => m.commands as Array<Record<string, unknown>>).filter((c) => c.action === "release-available");

    await ready.fromClient({ type: "status", activeUrl: "https://www.wikipedia.org/", isLocked: false, imageVersion: "2.8.0", agentVersion: "2.9.0", update: { phase: "idle" } });
    assert.deepEqual(released(ready).map((c) => c.version), ["2.9.0"], "told at once about the offered release");
    await ready.fromClient({ type: "status", activeUrl: "https://www.wikipedia.org/", isLocked: false, imageVersion: "2.8.0", agentVersion: "2.9.0", update: { phase: "checking" } });
    await ready.fromClient({ type: "status", activeUrl: "https://www.wikipedia.org/", isLocked: false, imageVersion: "2.8.0", agentVersion: "2.9.0", update: { phase: "idle" } });
    assert.equal(released(ready).length, 1, "not reminded again straight away");

    await ready.fromClient({ type: "status", activeUrl: "https://www.wikipedia.org/", isLocked: false, imageVersion: "2.8.0", agentVersion: "2.9.0", update: { phase: "downloading", version: "2.9.0", progress: 40 } });
    await ready.fromClient({ type: "status", activeUrl: "https://www.wikipedia.org/", isLocked: false, imageVersion: "2.8.0", agentVersion: "2.9.0", update: { phase: "ready", version: "2.9.0" } });
    await idle.fromClient({ type: "status", activeUrl: "https://www.wikipedia.org/", isLocked: false, imageVersion: "2.8.0", agentVersion: "2.9.0", update: { phase: "error", detail: "Signature check failed" } });

    const { data } = await callJson("/api/clients?tenant=greenwood", { cookie: orgSessionCookie });
    assert.deepEqual(data.clients["WS-OTA"].update, { phase: "ready", version: "2.9.0" });
    assert.equal(data.clients["WS-OTA"].imageVersion, "2.8.0");
    assert.equal(data.clients["WS-OTA"].agentVersion, "2.9.0");

    await hubs().runAlarm(tenantId);
    const row = await getDatabase(mockEnv)
      .prepare("SELECT image_version, agent_version, update_phase, update_version FROM client_devices WHERE id = ?")
      .bind(`${tenantId}:WS-OTA`)
      .first<any>();
    assert.deepEqual({ ...row }, { image_version: "2.8.0", agent_version: "2.9.0", update_phase: "ready", update_version: "2.9.0" });

    // Guards on the two console routes.
    for (const path of ["/api/clients/check-update", "/api/clients/install-update"]) {
      const route = `${path}?tenant=greenwood`;
      assert.ok([401, 403].includes((await call(route, json({ clientIds: ["WS-OTA"] }))).status), `${path}: anonymous`);
      assert.equal((await call(route, { ...json({ clientIds: ["WS-OTA"] }), cookie: rivalSessionCookie })).status, 403, `${path}: another organization`);
      const workstationsOnly = await staffWith(`ws-only-${path.length}@greenwood.example`, ["workstations", "settings"]);
      assert.equal((await call(route, { ...json({ clientIds: ["WS-OTA"] }), cookie: workstationsOnly })).status, 403, `${path}: no updates permission`);
      assert.equal(
        (await call(route, { ...json({ clientIds: ["WS-OTA"] }), cookie: orgSessionCookie, headers: { Origin: "https://evil.example" } })).status,
        403,
        `${path}: cross-site`
      );
      const tooMany = Array.from({ length: 501 }, (_, i) => `PC-${i}`);
      assert.equal((await call(route, { ...json({ clientIds: tooMany }), cookie: orgSessionCookie })).status, 400, `${path}: capped`);
      assert.equal((await call(route, { ...json({ clientIds: "WS-OTA" }), cookie: orgSessionCookie })).status, 400, `${path}: not a list`);
    }

    // A rival's workstation id is never queued, even when named.
    const install = await callJson("/api/clients/install-update?tenant=greenwood", {
      ...json({ clientIds: ["WS-OTA", "WS-OTA2", "NOT-OURS"] }),
      cookie: orgSessionCookie
    });
    assert.equal(install.res.status, 200);
    assert.equal(install.data.version, "2.9.0");
    assert.deepEqual(install.data.sent, ["WS-OTA"]);
    const reasons = Object.fromEntries(install.data.skipped.map((s: any) => [s.clientId, s.reason]));
    assert.equal(reasons["NOT-OURS"], "Not found");
    assert.match(reasons["WS-OTA2"], /last download failed/);
    const installs = ofType(ready, "commands").flatMap((m) => m.commands as Array<Record<string, unknown>>).filter((c) => c.action === "install-update");
    assert.deepEqual(installs.map((c) => c.version), ["2.9.0"]);
    assert.equal(
      ofType(idle, "commands").flatMap((m) => m.commands as Array<Record<string, unknown>>).filter((c) => c.action === "install-update").length,
      0
    );

    // A staff member holding only `updates` may check for updates, and nothing else.
    const updatesOnly = await staffWith("updates-only@greenwood.example", ["updates"]);
    const before = released(idle).length;
    const check = await callJson("/api/clients/check-update?tenant=greenwood", { ...json({ clientIds: ["WS-OTA2"] }), cookie: updatesOnly });
    assert.equal(check.res.status, 200);
    assert.deepEqual(check.data.sent, ["WS-OTA2"]);
    assert.equal(released(idle).length, before + 1, "an explicit check is sent even inside the reminder interval");
    assert.equal((await call("/api/clients?tenant=greenwood", { cookie: updatesOnly })).status, 403);
    const own = await call("/admin/settings?tenant=greenwood", { cookie: updatesOnly });
    assert.match(await own.text(), /id="form-update-channel"/, "an updates-only account sees the channel in Settings");

    const { logs } = await (await call("/api/audit-logs?tenant=greenwood&limit=100", { cookie: orgSessionCookie })).json<any>();
    assert.ok(logs.some((l: any) => l.action === "update.install" && /WS-OTA/.test(l.details)));
    assert.ok(logs.some((l: any) => l.action === "settings.update_channel"));

    // Revoked: offered to nobody, and installing it is refused.
    const revoke = await callWith(releasesEnv, "/api/super/releases/revoke", { ...json({ version: "2.9.0" }), cookie: superSessionCookie });
    assert.equal(revoke.status, 200);
    assert.equal((await callWith(releasesEnv, "/api/super/releases/revoke", { ...json({ version: "2.9.0" }), cookie: superSessionCookie })).status, 409);
    assert.equal(
      (await callWith(releasesEnv, "/api/super/releases/classify", { ...json({ version: "2.9.0", channel: "stable" }), cookie: superSessionCookie })).status,
      409,
      "a revoked release cannot come back"
    );
    const afterRevoke = await call("/api/clients/install-update?tenant=greenwood", { ...json({ clientIds: ["WS-OTA"] }), cookie: orgSessionCookie });
    assert.equal(afterRevoke.status, 409);
    const token = await enrolOta("WS-OTA3");
    assert.equal((await (await callWith(releasesEnv, "/api/devices/update", { bearer: token })).json<any>()).release, null);

    await ready.closeFromClient();
    await idle.closeFromClient();
    await call("/api/settings/updates?tenant=greenwood", { ...json({ channel: "stable" }), cookie: orgSessionCookie });
  });

  test("Phase 4: a security release for a workstation's line is staged for its next boot, or approved", async () => {
    const tenantId = await greenwoodId();
    const securityEnv = {
      ...releasesEnv,
      RELEASES: fakeReleasesBucket({
        "releases/2.8.1/manifest.json": releaseManifest("2.8.1", "security", "2.8.0"),
        "releases/2.8.1/manifest.json.sig": "sig",
        "releases/2.10.0/manifest.json": releaseManifest("2.10.0"),
        "releases/2.10.0/manifest.json.sig": "sig"
      })
    } as Env;
    assert.equal((await callWith(securityEnv, "/api/super/releases", { cookie: superSessionCookie })).status, 200);
    // A security release has no channel: it is offered as soon as it is recorded, and cannot be classified.
    for (const channel of ["stable", "beta", null]) {
      const res = await callWith(securityEnv, "/api/super/releases/classify", { ...json({ version: "2.8.1", channel }), cookie: superSessionCookie });
      assert.equal(res.status, 409, `classifying 2.8.1 as ${channel}`);
    }
    const listedSecurity = (await (await callWith(securityEnv, "/api/super/releases", { cookie: superSessionCookie })).json<any>()).releases.find(
      (r: any) => r.version === "2.8.1"
    );
    assert.equal(listedSecurity.channel, null);
    assert.equal((await callWith(securityEnv, "/api/super/releases/classify", { ...json({ version: "2.10.0", channel: "stable" }), cookie: superSessionCookie })).status, 200);

    // The offer names the fix for the line the workstation says it runs.
    const token = await enrolOta("WS-SEC");
    const ask = async (query: string) => (await callWith(securityEnv, `/api/devices/update${query}`, { bearer: token })).json<any>();
    const onOld = await ask("?running=2.8.0");
    assert.equal(onOld.release.version, "2.10.0");
    assert.deepEqual(onOld.security, {
      version: "2.8.1",
      kind: "security",
      sizeBytes: 948_000_000,
      url: "https://releases.example.org/releases/2.8.1",
      automatic: true
    });
    assert.equal(onOld.release.automatic, true, "a minor release of the running major installs at the next boot too");
    assert.equal(onOld.securityUpdates, "next_boot");
    assert.equal((await ask("?running=2.10.0")).security, null);
    assert.equal((await ask("")).security, null, "a 2.9.0 updater does not say what it runs");
    assert.equal((await callWith(securityEnv, "/api/devices/update?running=2.8", { bearer: token })).status, 400);

    // The hub sends the workstation for the fix first, and leaves it alone once staged.
    const ws = await hubs().connectDevice({ tenantId, clientId: "WS-SEC", ip: "10.0.0.31", portal: portalContext() });
    const released = () =>
      ofType(ws, "commands").flatMap((m) => m.commands as Array<Record<string, unknown>>).filter((c) => c.action === "release-available");
    const status = (update: Record<string, unknown>) =>
      ws.fromClient({ type: "status", activeUrl: "https://www.wikipedia.org/", isLocked: false, imageVersion: "2.8.0", agentVersion: "2.10.0", update });
    await status({ phase: "idle" });
    assert.deepEqual(released().map((c) => c.version), ["2.8.1"]);
    await status({ phase: "staged", version: "2.8.1", kind: "security", since: 1_790_000_000 });
    const { data } = await callJson("/api/clients?tenant=greenwood", { cookie: orgSessionCookie });
    assert.deepEqual(data.clients["WS-SEC"].update, { phase: "staged", version: "2.8.1", kind: "security", since: 1_790_000_000 });
    await hubs().runAlarm(tenantId);
    const row = await getDatabase(mockEnv)
      .prepare("SELECT update_phase, update_version, update_kind, update_since FROM client_devices WHERE id = ?")
      .bind(`${tenantId}:WS-SEC`)
      .first<any>();
    assert.deepEqual({ ...row }, { update_phase: "staged", update_version: "2.8.1", update_kind: "security", update_since: 1_790_000_000 });
    const staged = await callJson("/api/clients/install-update?tenant=greenwood", { ...json({ clientIds: ["WS-SEC"] }), cookie: orgSessionCookie });
    assert.deepEqual(staged.data.sent, []);
    assert.match(staged.data.skipped[0].reason, /next restart/);

    // There is no approval setting any more; Settings -> Updates lists the fix still pending.
    const settings = await callJson("/api/settings/updates?tenant=greenwood", { cookie: orgSessionCookie });
    assert.equal(settings.res.status, 200);
    // WS-SEC, and the two workstations of the phase 3 test, run 2.8.0.
    assert.deepEqual(settings.data.pending, [{ version: "2.8.1", offeredAt: settings.data.pending[0].offeredAt, workstations: 3 }]);
    assert.ok(settings.data.pending[0].offeredAt > 0);

    // A workstation holding the fix ready (an updater from before, or after a rollback) is told again, so it stages it,
    // and an administrator can still install it from Workstations -> Updates.
    const before = released().length;
    await status({ phase: "ready", version: "2.8.1", kind: "security", since: 1_790_000_000 });
    assert.equal(released().length, before + 1);
    const install = await callJson("/api/clients/install-update?tenant=greenwood", { ...json({ clientIds: ["WS-SEC"] }), cookie: orgSessionCookie });
    assert.deepEqual(install.data.sent, ["WS-SEC"]);
    assert.equal(install.data.version, "2.10.0", "the answer still names the newest release");
    assert.deepEqual(install.data.versions, ["2.8.1"], "and the versions sent");
    const installs = ofType(ws, "commands").flatMap((m) => m.commands as Array<Record<string, unknown>>).filter((c) => c.action === "install-update");
    assert.deepEqual(installs.map((c) => c.version), ["2.8.1"], "but the workstation installs the fix it holds");

    const { logs } = await (await call("/api/audit-logs?tenant=greenwood&limit=100", { cookie: orgSessionCookie })).json<any>();
    assert.ok(logs.some((l: any) => l.action === "update.install" && /version=2\.8\.1/.test(l.details)));

    await ws.closeFromClient();
    for (const version of ["2.8.1", "2.10.0"]) {
      await callWith(securityEnv, "/api/super/releases/revoke", { ...json({ version }), cookie: superSessionCookie });
    }
  });

  test("Major releases: end of life, security only, and a closed major granted and confirmed", async () => {
    const tenantId = await greenwoodId();
    const policyEnv = {
      ...releasesEnv,
      RELEASES: fakeReleasesBucket({
        "releases/2.20.0/manifest.json": releaseManifest("2.20.0"),
        "releases/2.20.0/manifest.json.sig": "sig",
        "releases/2.20.1/manifest.json": releaseManifest("2.20.1", "security", "2.20.0"),
        "releases/2.20.1/manifest.json.sig": "sig",
        "releases/2.21.0/manifest.json": releaseManifest("2.21.0"),
        "releases/2.21.0/manifest.json.sig": "sig",
        "releases/5.0.0/manifest.json": releaseManifest("5.0.0"),
        "releases/5.0.0/manifest.json.sig": "sig"
      })
    } as Env;
    const listed = await callWith(policyEnv, "/api/super/releases", { cookie: superSessionCookie });
    assert.equal(listed.status, 200);
    const policy = await listed.json<any>();
    assert.equal(policy.majors.find((m: any) => m.major === 5)?.state, "closed", "a new major above the known ones starts closed");
    assert.equal(policy.majors.find((m: any) => m.major === 2)?.state, "free", "the majors already in use stay offered");
    assert.equal(policy.majors.find((m: any) => m.major === 2)?.status, "supported", "a major nobody set is supported");
    assert.ok(policy.majors.find((m: any) => m.major === 2)?.workstations >= 3, "Greenwood's workstations on 2.8.0 count towards 2.x");
    for (const version of ["2.20.0", "2.21.0", "5.0.0"]) {
      const res = await callWith(policyEnv, "/api/super/releases/classify", { ...json({ version, channel: "stable" }), cookie: superSessionCookie });
      assert.equal(res.status, 200, `classifying ${version}`);
    }
    const token = await enrolOta("WS-LINES");
    const ask = async (running: string) =>
      (await callWith(policyEnv, `/api/devices/update${running ? `?running=${running}` : ""}`, { bearer: token })).json<any>();
    let offer = await ask("2.20.0");
    assert.equal(offer.release.version, "2.21.0", "a closed major is not offered");
    assert.equal(offer.security.version, "2.20.1");
    assert.equal((await ask("")).release.version, "2.21.0", "nor to an updater that does not say what it runs");
    assert.equal((await ask("5.0.0")).release.version, "5.0.0", "a workstation already on it keeps its major");

    // Only a super admin sets a major's support or its gate, with valid input.
    const support = (payload: unknown, cookie = superSessionCookie) => callWith(policyEnv, "/api/super/release-support", { ...json(payload), cookie });
    const majors = (payload: unknown, cookie = superSessionCookie) => callWith(policyEnv, "/api/super/release-majors", { ...json(payload), cookie });
    for (const cookie of ["", orgSessionCookie, rivalSessionCookie]) {
      assert.ok([401, 403].includes((await support({ major: 2, status: "end_of_life" }, cookie)).status));
      assert.ok([401, 403].includes((await majors({ major: 5, action: "open" }, cookie)).status));
    }
    for (const payload of [
      { line: "2.20", status: "end_of_life" },
      { major: "2", status: "end_of_life" },
      { major: 2.2, status: "end_of_life" },
      { major: 10000, status: "end_of_life" },
      { major: 2, status: "retired" },
      { major: 2, status: "supported", endOfLifeAt: "tomorrow" },
      { major: 2, status: "supported", note: 5 }
    ]) {
      assert.equal((await support(payload)).status, 400, JSON.stringify(payload));
    }
    for (const payload of [{ major: "5", action: "open" }, { major: 5, action: "delete" }, { major: 10000, action: "open" }]) {
      assert.equal((await majors(payload)).status, 400, JSON.stringify(payload));
    }
    assert.equal((await majors({ major: 5, action: "grant", tenantId: "nope" })).status, 404);
    assert.equal((await majors({ major: 2, action: "grant", tenantId })).status, 409, "a free major needs no grant");

    // Security only: workstations on the major keep its fixes, and none is moved onto it.
    assert.equal((await support({ major: 2, status: "security_only" })).status, 200);
    offer = await ask("2.20.0");
    assert.equal(offer.release.version, "2.20.1", "2.21.0 is a feature release of a security-only major");
    assert.equal(offer.security.version, "2.20.1");
    assert.equal((await ask("5.0.0")).release.version, "5.0.0", "a workstation on another major is not moved onto it");
    // End of life: nothing of the major is offered, security fixes included.
    const eol = await support({ major: 2, status: "end_of_life", note: "Move to 5." });
    assert.equal(eol.status, 200);
    assert.equal((await eol.json<any>()).majors.find((m: any) => m.major === 2).effectiveStatus, "end_of_life");
    offer = await ask("2.20.0");
    assert.equal(offer.security, null);
    assert.equal(offer.release, null, "2.x is at end of life and 5 is closed");
    assert.equal((await support({ major: 2, status: "supported" })).status, 200);
    assert.equal((await ask("2.20.0")).release.version, "2.21.0");
    // An announced date ends the major by itself once it has passed.
    assert.equal((await support({ major: 2, status: "supported", endOfLifeAt: Math.floor(Date.now() / 1000) + 86400 })).status, 200);
    assert.equal((await ask("2.20.0")).security.version, "2.20.1", "not yet");
    assert.equal((await support({ major: 2, status: "supported", endOfLifeAt: Math.floor(Date.now() / 1000) - 1 })).status, 200);
    assert.equal((await ask("2.20.0")).security, null, "the date has passed");
    assert.equal((await support({ major: 2, status: "supported" })).status, 200);

    // Announcing an end of life tells every organization in its console, and with
    // notify emails every customer's owner; the ones on the major hear how many run it.
    const owner = await getDatabase(mockEnv)
      .prepare("SELECT u.email FROM users u JOIN tenants t ON t.user_id = u.id WHERE t.id = ?")
      .bind(tenantId)
      .first<{ email: string }>();
    const customers = (await activeOrganizationOwners(getDatabase(mockEnv), null)).length;
    assert.ok(customers > 1, "more than one customer, demos aside");
    const eolDate = Math.floor(Date.now() / 1000) + 30 * 86400;
    const announced = await support({ major: 2, status: "supported", endOfLifeAt: eolDate, notify: true });
    assert.equal(announced.status, 200);
    assert.equal((await announced.json<any>()).emailed, customers, "every customer is emailed");
    const mail = [...localOutbox()].reverse().find((m) => m.to === owner!.email.toLowerCase() && /Lab Kiosk 2 reaches/.test(m.subject));
    assert.ok(mail, "the owner is told");
    assert.match(mail!.text, /4 of .*'s workstations run Lab Kiosk 2\./, "every Greenwood workstation on a 2.x image");
    const consoleNotices = await callJson("/api/notifications?tenant=greenwood", { cookie: orgSessionCookie });
    assert.ok(consoleNotices.data.notifications.some((n: any) => /Lab Kiosk 2 reaches end of life on/.test(n.title) && !n.read));
    const rivalNotices = await callJson("/api/notifications?tenant=riverside", { cookie: rivalSessionCookie });
    assert.ok(rivalNotices.data.notifications.some((n: any) => /Lab Kiosk 2 reaches end of life on/.test(n.title)), "every organization");
    const resent = await support({ major: 2, status: "supported", endOfLifeAt: eolDate, note: "x", notify: true });
    assert.equal((await resent.json<any>()).emailed, 0, "the same date again tells nobody anything new");
    const settings = await callJson("/api/settings/updates?tenant=greenwood", { cookie: orgSessionCookie });
    assert.deepEqual(
      settings.data.support.map((l: any) => [l.major, l.status, l.workstations]),
      [[2, "supported", 4]],
      "the organization's Updates settings warn about the date"
    );
    assert.deepEqual(settings.data.majors.map((m: any) => [m.major, m.access]), [[5, "closed"]]);
    assert.equal((await support({ major: 2, status: "supported" })).status, 200);

    // A closed major, through the pipeline: asked for, declined, asked for again,
    // granted, tried on one workstation group, then confirmed for every workstation.
    const step = (kind: string, payload: unknown, cookie = orgSessionCookie) =>
      call(`/api/settings/updates/${kind}-major?tenant=greenwood`, { ...json(payload), cookie });
    const confirm = (cookie: string) => step("confirm", { major: 5 }, cookie);
    const majorState = async () =>
      (await callJson("/api/settings/updates?tenant=greenwood", { cookie: orgSessionCookie })).data.majors.map((m: any) => [m.major, m.access]);
    const greenwoodNotices = async () =>
      (await callJson("/api/notifications?tenant=greenwood", { cookie: orgSessionCookie })).data.notifications as any[];
    assert.equal((await confirm(orgSessionCookie)).status, 403, "not granted yet");
    assert.equal((await step("pilot", { major: 5, group: "Pilot 5" })).status, 403, "nor tried");
    assert.equal((await majors({ major: 5, action: "decline", tenantId, reason: "No." })).status, 409, "nothing to decline yet");
    const noUpdates = await staffWith("no-updates@greenwood.example", ["settings"]);
    for (const cookie of [rivalSessionCookie, noUpdates]) {
      assert.equal((await step("request", { major: 5 }, cookie)).status, 403);
    }
    assert.equal((await step("request", { major: 2 })).status, 409, "a free major needs no request");
    assert.equal((await step("request", { major: 5 })).status, 200);
    assert.equal((await step("request", { major: 5 })).status, 409, "once");
    assert.deepEqual(await majorState(), [[5, "requested"]]);
    const greenwoodGrant = async () =>
      (await (await callWith(policyEnv, "/api/super/releases", { cookie: superSessionCookie })).json<any>()).majors
        .find((m: any) => m.major === 5)
        .grants.find((g: any) => g.tenantId === tenantId);
    assert.equal(typeof (await greenwoodGrant()).requestedAt, "number", "the super admin sees the request");
    assert.equal((await greenwoodGrant()).grantedAt, null);
    assert.equal((await majors({ major: 5, action: "decline", tenantId, reason: "x".repeat(501) })).status, 400);
    assert.equal((await majors({ major: 5, action: "decline", tenantId, reason: "Not on this hardware yet." })).status, 200);
    assert.deepEqual(await majorState(), [[5, "closed"]], "declined: it may ask again");
    const declined = (await greenwoodNotices()).find((n) => /request for Lab Kiosk 5 was declined/.test(n.title));
    assert.ok(declined, "the organization is told");
    assert.match(declined.body, /Not on this hardware yet\./);
    assert.equal((await step("request", { major: 5 })).status, 200);
    assert.equal((await majors({ major: 5, action: "grant", tenantId })).status, 200);
    assert.ok((await greenwoodNotices()).some((n) => /Lab Kiosk 5 is available to/.test(n.title)), "a grant is told too");
    assert.deepEqual(await majorState(), [[5, "available"]]);
    assert.equal((await ask("2.21.0")).release.version, "2.21.0", "granted but not confirmed");
    const available = await callJson("/api/settings/updates?tenant=greenwood", { cookie: orgSessionCookie });
    assert.deepEqual(available.data.majors.map((m: any) => [m.major, m.access, m.newest]), [[5, "available", "5.0.0"]]);
    assert.equal((await confirm(rivalSessionCookie)).status, 403, "another organization cannot confirm it");
    assert.equal((await confirm(noUpdates)).status, 403);
    assert.equal((await step("confirm", { major: "5" })).status, 400);

    // A pilot: only the workstations of one group are offered it.
    const group = await callJson("/api/groups?tenant=greenwood", { ...json({ name: "Pilot 5" }), cookie: orgSessionCookie });
    assert.equal(group.res.status, 200);
    const pilotToken = await enrolOta("WS-PILOT");
    // A workstation is in the registry, and so in a group, once it has connected.
    await hubs().connectDevice({ tenantId, clientId: "WS-PILOT", ip: "203.0.113.10", portal: portalContext() });
    const askAs = async (bearer: string, running: string) =>
      (await callWith(policyEnv, `/api/devices/update?running=${running}`, { bearer })).json<any>();
    assert.equal(
      (await call("/api/clients/group?tenant=greenwood", { ...json({ clientIds: ["WS-PILOT"], groupName: "Pilot 5" }), cookie: orgSessionCookie })).status,
      200
    );
    assert.equal((await callJson("/api/clients?tenant=greenwood", { cookie: orgSessionCookie })).data.clients["WS-PILOT"]?.groupName, "Pilot 5");
    assert.equal((await step("pilot", { major: 5, group: "Nowhere" })).status, 404);
    assert.equal((await step("pilot", { major: 5, group: " " })).status, 400);
    assert.equal((await step("pilot", { major: 5, group: "Pilot 5" }, rivalSessionCookie)).status, 403);
    assert.equal((await step("pilot", { major: 5, group: "Pilot 5" }, noUpdates)).status, 403);
    assert.equal((await step("pilot", { major: 5, group: "Pilot 5" })).status, 200);
    const piloting = await callJson("/api/settings/updates?tenant=greenwood", { cookie: orgSessionCookie });
    assert.deepEqual(piloting.data.majors.map((m: any) => [m.major, m.access, m.pilotGroup]), [[5, "pilot", "Pilot 5"]]);
    assert.ok(piloting.data.groups.includes("Pilot 5"), "the console lists the groups to pick from");
    assert.equal((await askAs(pilotToken, "2.21.0")).release.version, "5.0.0", "the pilot group is offered it");
    assert.equal((await ask("2.21.0")).release.version, "2.21.0", "a workstation outside it is not");
    assert.equal((await askAs(pilotToken, "2.20.0")).release.version, "2.21.0", "one step at a time: the newest of its own major first");
    assert.equal((await greenwoodGrant()).pilotGroup, "Pilot 5");
    // Deleting the group ends the trial.
    const gone = await callJson("/api/groups?tenant=greenwood", { ...json({ name: "Pilot gone" }), cookie: orgSessionCookie });
    assert.equal((await step("pilot", { major: 5, group: "Pilot gone" })).status, 200);
    assert.equal((await call(`/api/groups/${gone.data.group.id}?tenant=greenwood`, { method: "DELETE", cookie: orgSessionCookie })).status, 200);
    assert.deepEqual(await majorState(), [[5, "available"]], "no trial on a group that is gone");
    assert.equal((await step("pilot", { major: 5, group: "Pilot 5" })).status, 200);
    assert.equal((await step("pilot", { major: 5, group: null })).status, 200, "ending the trial");
    assert.deepEqual(await majorState(), [[5, "available"]]);
    assert.equal((await askAs(pilotToken, "2.21.0")).release.version, "2.21.0", "the trial is over");

    // Confirmed: every workstation, one major at a time.
    assert.equal((await confirm(orgSessionCookie)).status, 200);
    assert.equal((await confirm(orgSessionCookie)).status, 409, "once");
    assert.equal((await ask("2.21.0")).release.version, "5.0.0");
    assert.equal((await ask("2.20.0")).release.version, "2.21.0", "2.20 goes to 2.21 before 5");
    // Taking the grant back takes the confirmation with it; opening it to everyone asks again.
    assert.equal((await majors({ major: 5, action: "ungrant", tenantId })).status, 200);
    assert.ok((await greenwoodNotices()).some((n) => /Lab Kiosk 5 is no longer available/.test(n.title)));
    assert.equal((await ask("2.21.0")).release.version, "2.21.0");
    assert.equal((await majors({ major: 5, action: "open" })).status, 200);
    assert.ok((await greenwoodNotices()).some((n) => n.title === "Lab Kiosk 5 is available"), "opening it tells every organization");
    assert.equal((await ask("2.21.0")).release.version, "2.21.0", "open, but not confirmed");
    assert.equal((await confirm(orgSessionCookie)).status, 200);
    assert.equal((await ask("")).release.version, "5.0.0");
    assert.equal((await call(`/api/groups/${group.data.group.id}?tenant=greenwood`, { method: "DELETE", cookie: orgSessionCookie })).status, 200);

    const platform = await (await call("/api/super/audit-logs?limit=100", { cookie: superSessionCookie })).json<any>();
    assert.ok(platform.logs.some((l: any) => l.action === "release.support" && /^2 end_of_life/.test(l.details)));
    assert.ok(platform.logs.some((l: any) => l.action === "release.major" && l.details === "5 open"));
    const { logs } = await (await call("/api/audit-logs?tenant=greenwood&limit=100", { cookie: orgSessionCookie })).json<any>();
    assert.ok(logs.some((l: any) => l.action === "update.major_confirm" && l.details === "5"));
    assert.ok(logs.some((l: any) => l.action === "update.major_request" && l.details === "5"));
    assert.ok(logs.some((l: any) => l.action === "update.major_pilot" && l.details === "5 group=Pilot 5"));
    assert.ok(platform.logs.some((l: any) => l.action === "release.major" && l.details === `5 decline tenant=${tenantId}`));

    await majors({ major: 5, action: "close" });
    for (const version of ["2.20.0", "2.20.1", "2.21.0", "5.0.0"]) {
      await callWith(policyEnv, "/api/super/releases/revoke", { ...json({ version }), cookie: superSessionCookie });
    }
  });

  test("The security rebuild reads each major's support status with the shared token, and an ended major is listed as end of life", async () => {
    const token = "a".repeat(64);
    const supportCall = (env: Env, auth?: string, method = "GET") =>
      worker.fetch(new Request("https://labkiosk.org/api/release-support", { method, headers: auth ? { Authorization: auth } : {} }), env);
    assert.equal((await supportCall(mockEnv, `Bearer ${token}`)).status, 503, "not configured: refused");
    const configured = { ...mockEnv, RELEASE_NOTES_TOKEN: token } as Env;
    for (const auth of [undefined, `Bearer ${"b".repeat(64)}`, token, `Bearer ${token}x`]) {
      assert.equal((await supportCall(configured, auth)).status, 401, String(auth));
    }
    const db = getDatabase(mockEnv);
    const now = Math.floor(Date.now() / 1000);
    await setMajorSupport(db, 71, "security_only", null, null, "test");
    await setMajorSupport(db, 72, "end_of_life", null, null, "test");
    await setMajorSupport(db, 73, "supported", now - 60, null, "test");
    for (const [version, channel, kind, revoked] of [
      ["70.1.0", "stable", "feature", null],
      ["70.0.0", "stable", "feature", null],
      ["70.1.1", null, "security", null],
      ["70.2.0", "beta", "feature", null],
      ["70.3.0", "stable", "feature", now]
    ] as const) {
      await db
        .prepare(
          `INSERT INTO releases (version, channel, kind, base_version, security_floor, size_bytes, built_at, manifest, found_at, revoked_at)
           VALUES (?, ?, ?, ?, '0.0.0', 1, '2026-10-01T00:00:00Z', '{}', ?, ?)`
        )
        .bind(version, channel, kind, kind === "security" ? "70.1.0" : null, now, revoked)
        .run();
    }
    const res = await supportCall(configured, `Bearer ${token}`);
    assert.equal(res.status, 200);
    const answer = await res.json<any>();
    const status = new Map((answer.majors as any[]).map((m) => [m.major, m.status]));
    assert.deepEqual(
      (answer.stable as string[]).filter((v) => v.startsWith("70.")),
      ["70.0.0", "70.1.0"],
      "every unrevoked feature release classified stable: no beta, security or revoked one"
    );
    assert.equal(status.get(71), "security_only");
    assert.equal(status.get(72), "end_of_life");
    assert.equal(status.get(73), "end_of_life", "a passed end-of-life date ends the major by itself");
    await db.prepare("DELETE FROM release_support WHERE major IN (71, 72, 73)").run();
    await db.prepare("DELETE FROM releases WHERE version LIKE '70.%'").run();
  });

  test("Legal terms: registration records them, a new version is asked for, and gates the console after the notice period", async () => {
    const tenantId = await greenwoodId();
    const db = getDatabase(mockEnv);
    const admin = await superCookie();
    const record = await callJson(`/api/super/legal/acceptances?tenantId=${tenantId}`, { cookie: admin });
    assert.equal(record.res.status, 200);
    assert.deepEqual(
      record.data.acceptances.map((a: any) => [a.document, a.source]).sort(),
      [["content", "registration"], ["privacy", "registration"], ["terms", "registration"]],
      "registration records every document in force"
    );
    assert.equal((await callJson("/api/legal/status?tenant=greenwood", { cookie: orgSessionCookie })).data.pending.length, 0);

    // A version Greenwood has not accepted: asked for at once, required once the notice period has passed.
    await db.prepare("DELETE FROM legal_acceptances WHERE tenant_id = ?").bind(tenantId).run();
    let status = (await callJson("/api/legal/status?tenant=greenwood", { cookie: orgSessionCookie })).data;
    assert.deepEqual(status.pending.map((d: any) => d.id), ["terms", "content"], "the Content Policy is accepted with the Terms");
    assert.equal(status.gated, false);
    assert.equal(status.canAccept, true);
    let page = await (await call("/admin/workstations?tenant=greenwood", { cookie: orgSessionCookie })).text();
    assert.match(page, /id="legal-notice"/);
    assert.match(page, /id="btn-check-updates"/, "the console still works during the notice period");
    await db.prepare("UPDATE legal_versions SET published_at = published_at - ? WHERE document = 'terms'").bind(31 * 86400).run();
    status = (await callJson("/api/legal/status?tenant=greenwood", { cookie: orgSessionCookie })).data;
    assert.equal(status.gated, true);
    page = await (await call("/admin/workstations?tenant=greenwood", { cookie: orgSessionCookie })).text();
    assert.match(page, /Accept the updated terms/);
    assert.doesNotMatch(page, /id="btn-check-updates"/, "the terms are the page now");
    const operator = await staffWith("terms-operator@greenwood.example", ["workstations"]);
    const operatorPage = await (await call("/admin/workstations?tenant=greenwood", { cookie: operator })).text();
    assert.match(operatorPage, /owner or an administrator needs to accept/);
    assert.doesNotMatch(operatorPage, /id="form-legal-accept"/);

    // Only the organization's owner or an org_admin accepts, the current version, once.
    const accept = (versions: unknown, cookie = orgSessionCookie) => call("/api/legal/accept?tenant=greenwood", { ...json({ versions }), cookie });
    const current = status.pending[0].version;
    const contentVersion = status.pending[1].version;
    const both = { terms: current, content: contentVersion };
    assert.equal((await accept({ terms: current }, operator)).status, 403);
    assert.equal((await accept({ terms: current }, rivalSessionCookie)).status, 403);
    assert.ok([400, 403].includes((await accept({ terms: current }, admin)).status), "a platform administrator never accepts for an organization");
    assert.ok([401, 403].includes((await call("/api/legal/accept?tenant=greenwood", json({ versions: { terms: current } }))).status));
    assert.equal((await accept({ terms: "1999-01-01" })).status, 409, "an old page");
    assert.equal((await accept("terms")).status, 400);
    assert.equal((await accept({ terms: current })).status, 409, "the Content Policy too");
    const crossSite = await call("/api/legal/accept?tenant=greenwood", {
      ...json({ versions: { terms: current } }),
      cookie: orgSessionCookie,
      headers: { Origin: "https://evil.example", "User-Agent": "Evil" }
    });
    assert.equal(crossSite.status, 403);
    const accepted = await call("/api/legal/accept?tenant=greenwood", {
      ...json({ versions: both }),
      cookie: orgSessionCookie,
      headers: { "User-Agent": "TermsTest/1.0", "CF-Connecting-IP": "198.51.100.90" }
    });
    assert.equal(accepted.status, 200);
    assert.equal((await accept({ terms: current })).status, 409, "once");
    page = await (await call("/admin/workstations?tenant=greenwood", { cookie: orgSessionCookie })).text();
    assert.doesNotMatch(page, /id="legal-notice"/);
    assert.match(page, /id="btn-check-updates"/);
    const after = await callJson(`/api/super/legal/acceptances?tenantId=${tenantId}`, { cookie: admin });
    const row = after.data.acceptances.find((a: any) => a.source === "console" && a.document === "terms");
    assert.ok(after.data.acceptances.some((a: any) => a.source === "console" && a.document === "content" && a.version === contentVersion));
    assert.equal(row.document, "terms");
    assert.equal(row.version, current);
    assert.equal(row.user_agent, "TermsTest/1.0");
    assert.equal(row.ip, "198.51.100.90");
    const { logs } = await (await call("/api/audit-logs?tenant=greenwood&limit=50", { cookie: orgSessionCookie })).json<any>();
    assert.ok(logs.some((l: any) => l.action === "legal.accept" && l.details === `terms=${current} content=${contentVersion}`));

    // The platform's view, its CSV and its reminder email; only for a super admin.
    for (const cookie of ["", orgSessionCookie]) {
      assert.ok([401, 403].includes((await call("/api/super/legal", { cookie })).status));
      assert.ok([401, 403].includes((await call(`/api/super/legal/acceptances?tenantId=${tenantId}&format=csv`, { cookie })).status));
      assert.ok([401, 403].includes((await call("/api/super/legal/notify", { ...json({ document: "terms" }), cookie })).status));
    }
    const overview = await callJson("/api/super/legal", { cookie: admin });
    const terms = overview.data.documents.find((d: any) => d.id === "terms");
    assert.ok(terms.acceptedBy >= 1);
    assert.equal(terms.effectiveAt - terms.publishedAt, 30 * 86400);
    const csv = await call(`/api/super/legal/acceptances?tenantId=${tenantId}&format=csv`, { cookie: admin });
    assert.match(csv.headers.get("Content-Type") || "", /text\/csv/);
    assert.match(await csv.text(), /"terms","[0-9-]+","console"/);
    assert.equal((await call("/api/super/legal/acceptances?tenantId=nope", { cookie: admin })).status, 404);
    assert.equal((await call("/api/super/legal/notify", { ...json({ document: "cookies" }), cookie: admin })).status, 400);
    // Documents organizations do not accept are announced too, from the same button.
    const refunds = overview.data.documents.find((d: any) => d.id === "refunds");
    assert.deepEqual([refunds.required, refunds.acknowledged, refunds.path], [false, false, "/refunds"]);
    assert.equal(overview.data.documents.find((d: any) => d.id === "privacy").acknowledged, true);
    for (const document of ["privacy", "refunds"]) {
      assert.equal((await call("/api/super/legal/notify", { ...json({ document }), cookie: admin })).status, 200, document);
    }
    await db.prepare("DELETE FROM legal_acceptances WHERE tenant_id = ? AND source = 'console'").bind(tenantId).run();
    const owner = await db.prepare("SELECT u.email FROM users u JOIN tenants t ON t.user_id = u.id WHERE t.id = ?").bind(tenantId).first<{ email: string }>();
    const notified = await callJson("/api/super/legal/notify", { ...json({ document: "terms" }), cookie: admin });
    assert.equal(notified.res.status, 200);
    assert.ok(notified.data.emailed >= 1);
    assert.ok(localOutbox().some((m) => m.to === owner!.email.toLowerCase() && /Updated Lab Kiosk Terms of Service/.test(m.subject)));

    await accept({ terms: current });
    await db.prepare("UPDATE legal_versions SET published_at = published_at + ? WHERE document = 'terms'").bind(31 * 86400).run();
  });

  test("The acceptance CSV quotes every field and defuses spreadsheet formulas", () => {
    const csv = acceptancesCsv([
      { tenant_id: "t", tenant_name: '=HYPERLINK("x")', user_id: "u", user_email: "a@example.com", document: "terms", version: "2026-10-04", source: "console", accepted_at: 0, ip: null, user_agent: 'Agent "1"' }
    ]);
    const line = csv.split("\r\n")[1];
    assert.match(line, /^"t","'=HYPERLINK\(""x""\)","u"/);
    assert.match(line, /"Agent ""1"""$/);
  });

  test("Hosted links: no IP addresses, shorteners, credentials or blocklisted domains", () => {
    const blocked = ["evil.example"];
    assert.equal(hostedLinkProblem("https://www.wikipedia.org/", blocked), null);
    assert.match(String(hostedLinkProblem("http://192.168.1.10/admin", blocked)), /IP address/);
    assert.match(String(hostedLinkProblem("http://2130706433/", blocked)), /IP address/, "a decimal address is still an address");
    assert.match(String(hostedLinkProblem("http://[::1]/", blocked)), /IP address/);
    assert.match(String(hostedLinkProblem("https://bit.ly/abc", blocked)), /shortener/);
    assert.match(String(hostedLinkProblem("https://www.tinyurl.com/abc", blocked)), /shortener/);
    assert.match(String(hostedLinkProblem("https://user:pw@example.com/", blocked)), /password/);
    assert.match(String(hostedLinkProblem("https://login.evil.example/", blocked)), /evil\.example/);
    assert.equal(hostedLinkProblem("https://notevil.example/", blocked), null, "only the domain and its subdomains");
  });

  test("Hosted content: the link blocklist, homepage and card takedown, and Report this page", async () => {
    const tenantId = await greenwoodId();
    const admin = await superCookie();
    const block = (payload: unknown, cookie = admin, path = "/api/super/link-blocklist") => call(path, { ...json(payload), cookie });
    for (const cookie of ["", orgSessionCookie]) {
      assert.ok([401, 403].includes((await call("/api/super/link-blocklist", { cookie })).status));
      assert.ok([401, 403].includes((await block({ domain: "evil.example" }, cookie)).status));
      assert.ok([401, 403].includes((await call("/api/super/tenants/content", { ...json({ tenantId, target: "homepage", action: "takedown", reason: "x" }), cookie })).status));
    }
    for (const domain of ["", "https://evil.example/", "evil", "192.168.1.1"]) {
      assert.equal((await block({ domain })).status, 400, domain);
    }
    assert.equal((await block({ domain: "Evil.Example.", reason: "Phishing" })).status, 200);
    const listed = await callJson("/api/super/link-blocklist", { cookie: admin });
    assert.deepEqual(listed.data.domains.map((d: any) => [d.domain, d.reason]), [["evil.example", "Phishing"]]);

    // Organizations cannot publish such links.
    const card = (url: string) => call("/api/portal-sites?tenant=greenwood", { ...json({ title: "Card", url }), cookie: orgSessionCookie });
    assert.equal((await card("https://login.evil.example/")).status, 400);
    assert.equal((await card("https://bit.ly/x")).status, 400);
    assert.equal((await card("http://10.0.0.5/")).status, 400);
    const homepage = (blocks: unknown[]) => call("/api/tenant/homepage?tenant=greenwood", { ...json({ headline: "", intro: "", blocks }), cookie: orgSessionCookie });
    const refused = await homepage([{ title: "Short", body: "x", url: "https://tinyurl.com/x" }]);
    assert.equal(refused.status, 400);
    assert.match((await refused.json<any>()).error, /Block 1 \(Short\)/);
    assert.equal((await homepage([{ title: "Maps", body: "x", url: "https://maps.example.org/" }])).status, 200);
    const { logs } = await (await call("/api/audit-logs?tenant=greenwood&limit=50", { cookie: orgSessionCookie })).json<any>();
    assert.ok(logs.some((l: any) => l.action === "homepage.update" && /links: https:\/\/maps\.example\.org\//.test(l.details)), "link changes are audited");
    assert.equal((await block({ domain: "evil.example" }, admin, "/api/super/link-blocklist/remove")).status, 200);
    assert.equal((await block({ domain: "evil.example" }, admin, "/api/super/link-blocklist/remove")).status, 404);

    // Every hosted page carries Report this page, to the contact form preset to legal.
    for (const page of ["/?tenant=greenwood", "/home?tenant=greenwood"]) {
      const html = await (await call(page)).text();
      assert.match(html, /href="[^"]*\/contact\?reason=legal&amp;report=[^"]+"[^>]*>Report this page</, page);
    }

    // Taking the homepage down replaces it with a neutral notice and tells the owner.
    const content = (payload: Record<string, unknown>) => callJson("/api/super/tenants/content", { ...json({ tenantId, ...payload }), cookie: admin });
    assert.equal((await content({ target: "homepage", action: "takedown" })).res.status, 400, "a reason is required");
    assert.equal((await content({ target: "page", action: "takedown", reason: "x" })).res.status, 400);
    assert.equal((await content({ tenantId: "nope", target: "homepage", action: "takedown", reason: "x" })).res.status, 404);
    const down = await content({ target: "homepage", action: "takedown", reason: "Reported as misleading." });
    assert.equal(down.res.status, 200);
    assert.equal(down.data.emailSent, true);
    assert.equal((await content({ target: "homepage", action: "takedown", reason: "again" })).res.status, 409);
    let html = await (await call("/?tenant=greenwood")).text();
    assert.match(html, /This content is unavailable/);
    assert.doesNotMatch(html, /maps\.example\.org/);
    let consolePage = await (await call("/admin/workstations?tenant=greenwood", { cookie: orgSessionCookie })).text();
    assert.match(consolePage, /id="takedown-notice"/);
    assert.match(consolePage, /Reported as misleading\./);
    assert.equal((await content({ target: "homepage", action: "restore" })).res.status, 200);
    html = await (await call("/?tenant=greenwood")).text();
    assert.match(html, /maps\.example\.org/);

    // A card: hidden from the User Portal, cannot be added again, and comes back on restore.
    assert.equal((await card("https://cards.example.org/quiz")).status, 200);
    assert.equal((await content({ target: "card", action: "takedown", url: "https://cards.example.org/other", reason: "x" })).res.status, 404);
    assert.equal((await content({ target: "card", action: "takedown", url: "javascript:alert(1)", reason: "x" })).res.status, 400);
    assert.equal((await content({ target: "card", action: "takedown", url: "https://cards.example.org/quiz", reason: "Copyright complaint." })).res.status, 200);
    assert.doesNotMatch(await (await call("/home?tenant=greenwood")).text(), /cards\.example\.org\/quiz/);
    assert.equal((await card("https://cards.example.org/quiz")).status, 403, "the same link cannot simply be added again");
    consolePage = await (await call("/admin/workstations?tenant=greenwood", { cookie: orgSessionCookie })).text();
    assert.match(consolePage, /Copyright complaint\./);
    assert.equal((await content({ target: "card", action: "restore", url: "https://cards.example.org/quiz" })).res.status, 200);
    assert.match(await (await call("/home?tenant=greenwood")).text(), /cards\.example\.org\/quiz/);
    const platform = await (await call("/api/audit-logs?tenant=greenwood&limit=50", { cookie: orgSessionCookie })).json<any>();
    assert.ok(platform.logs.some((l: any) => l.action === "content.takedown" && /^card https:\/\/cards\.example\.org\/quiz/.test(l.details)));
    assert.ok(platform.logs.some((l: any) => l.action === "content.restore" && l.details.startsWith("homepage")));

    // Clean up for later tests.
    const sites = (await callJson("/api/portal-sites?tenant=greenwood")).data.sites as Array<{ id: string; url: string }>;
    for (const site of sites.filter((s) => s.url === "https://cards.example.org/quiz")) {
      await call(`/api/portal-sites/${site.id}?tenant=greenwood`, { method: "DELETE", cookie: orgSessionCookie });
    }
    await homepage([]);
  });

  test("The consoles offer updates only to those who may use them", async () => {
    const admin = await (await call("/admin/workstations?tenant=greenwood", { cookie: orgSessionCookie })).text();
    assert.match(admin, /id="btn-check-updates"/);
    assert.match(admin, /id="btn-install-update"/);
    const workstationsOnly = await staffWith("ws-view@greenwood.example", ["workstations"]);
    const operator = await (await call("/admin/workstations?tenant=greenwood", { cookie: workstationsOnly })).text();
    assert.doesNotMatch(operator, /id="btn-install-update"/);
    const settings = await (await call("/admin/settings?tenant=greenwood", { cookie: orgSessionCookie })).text();
    assert.match(settings, /data-action="tab-updates"/);
    assert.match(settings, /id="pane-updates"/);
    const staff = await (await call("/admin/staff?tenant=greenwood", { cookie: orgSessionCookie })).text();
    assert.match(staff, /name="perms" value="updates"/);
    const releases = await (await call("/super/releases", { cookie: superSessionCookie })).text();
    assert.match(releases, /id="release-rows"/);
    // Security releases have their own section, offered with no classification: they can only be revoked.
    assert.match(releases, /id="security-rows"/);
    assert.match(releases, /needs no classification/);
    assert.ok(releases.includes('badge("Offered on its line", "green")'));
    assert.match(releases, /href="\/super\/releases"[^>]*aria-current="page"|aria-current="page"[^>]*href="\/super\/releases"/);
  });

  test("Phase 5: a site is one public address and one private subnet, and its reports are validated", () => {
    assert.deepEqual(normalizeLanReport({ address: "192.168.10.23", prefix: 24 }), { address: "192.168.10.23", prefix: 24 });
    assert.deepEqual(normalizeLanReport({ address: "172.20.1.9", prefix: 16 }), { address: "172.20.1.9", prefix: 16 });
    for (const bad of [
      { address: "8.8.8.8", prefix: 24 },
      { address: "169.254.1.1", prefix: 16 },
      { address: "172.32.0.1", prefix: 16 },
      { address: "192.168.10.0", prefix: 24 },
      { address: "192.168.10.255", prefix: 24 },
      { address: "10.0.0.1", prefix: 8 },
      { address: "10.0.0.1", prefix: 31 },
      { address: "10.0.0.1", prefix: "24" },
      { address: "010.0.0.1", prefix: 24 },
      { address: "fd00::1", prefix: 64 },
      "10.0.0.1/24",
      null
    ]) {
      assert.equal(normalizeLanReport(bad), null, JSON.stringify(bad));
    }
    const lan = { address: "192.168.10.23", prefix: 24 };
    assert.equal(siteKey("203.0.113.10", lan), "203.0.113.10|192.168.10.0/24");
    assert.equal(siteKey("203.0.113.10", undefined), null, "no LAN report, no site");
    assert.equal(siteKey("2001:db8:0:12:a::1", lan), siteKey("2001:0db8::12:b:0:0:2", lan), "IPv6 egress: one /64 is one site");
    assert.notEqual(siteKey("2001:db8:0:12::1", lan), siteKey("2001:db8:0:13::1", lan));
    assert.equal(siteKey("not-an-address", lan), null);

    const now = 1_800_000_000_000;
    const at = (clientId: string, address: string, update?: Record<string, unknown>, extra: Record<string, unknown> = {}) => ({
      clientId,
      ip: "203.0.113.10",
      lan: { address, prefix: 24 },
      update: update as any,
      ...extra
    });
    const me = at("ME", "192.168.10.30", { phase: "idle" });
    const seed = (id: string, address: string) => at(id, address, { phase: "downloading", version: "2.11.0", progress: 5 });
    assert.equal(lanDecision(me, "2.11.0", [], undefined, now), "go", "alone at its site, it is a seed");
    assert.equal(lanDecision(me, "2.11.0", [seed("A", "192.168.10.11")], undefined, now), "go", "a second seed");
    const twoSeeds = [seed("A", "192.168.10.11"), seed("B", "192.168.10.12")];
    assert.equal(lanDecision(me, "2.11.0", twoSeeds, undefined, now), "hold");
    assert.equal(lanDecision(me, "2.11.0", twoSeeds, now - LAN_HOLD_MAX_MS, now), "go", "never waits longer than an hour");
    const told = at("C", "192.168.10.13", { phase: "idle" }, { nudgedAt: now - 1000, nudgedVersion: "2.11.0" });
    assert.equal(lanDecision(me, "2.11.0", [seed("A", "192.168.10.11"), told], undefined, now), "hold", "one just told counts");
    const elsewhere = { ...seed("D", "192.168.20.11"), lan: { address: "192.168.20.11", prefix: 24 } };
    const otherOffice = { ...seed("E", "192.168.10.12"), ip: "198.51.100.20" };
    assert.equal(lanDecision(me, "2.11.0", [seed("A", "192.168.10.11"), elsewhere, otherOffice], undefined, now), "go",
      "another subnet or another public address is another site");
    const holder = at("H", "192.168.10.40", { phase: "ready", version: "2.11.0", since: now / 1000 - 60 });
    assert.equal(lanDecision(me, "2.11.0", [...twoSeeds, holder], undefined, now), "go", "it copies from the holder");
    assert.deepEqual(lanPeers(me, "2.11.0", [...twoSeeds, holder, otherOffice], now), ["192.168.10.40"]);
    const stale = at("S", "192.168.10.41", { phase: "staged", version: "2.11.0", since: now / 1000 - LAN_SHARE_SECONDS - 1 });
    assert.deepEqual(lanPeers(me, "2.11.0", [stale], now), [], "past the share server's 48 hours");
    assert.deepEqual(lanPeers(me, "2.12.0", [holder], now), [], "it holds another release");
    assert.deepEqual(lanPeers({ ...me, lan: undefined }, "2.11.0", [holder], now), [], "at no site");
  });

  test("Phase 5: with LAN sharing on, a site fetches a release once or twice and copies the rest", async () => {
    const tenantId = await greenwoodId();
    const lanEnv = {
      ...releasesEnv,
      RELEASES: fakeReleasesBucket({
        "releases/2.11.0/manifest.json": releaseManifest("2.11.0"),
        "releases/2.11.0/manifest.json.sig": "sig"
      })
    } as Env;
    assert.equal((await callWith(lanEnv, "/api/super/releases", { cookie: superSessionCookie })).status, 200);
    const classified = await callWith(lanEnv, "/api/super/releases/classify", { ...json({ version: "2.11.0", channel: "stable" }), cookie: superSessionCookie });
    assert.equal(classified.status, 200);

    // The setting: off by default, validated, guarded and audited.
    const settings = "/api/settings/updates?tenant=greenwood";
    assert.equal((await callJson(settings, { cookie: orgSessionCookie })).data.lanSharing, false, "off until an administrator turns it on");
    for (const value of ["yes", 1, null]) {
      assert.equal((await call(settings, { ...json({ lanSharing: value }), cookie: orgSessionCookie })).status, 400, JSON.stringify(value));
    }
    assert.equal((await call(settings, { ...json({ lanSharing: true }), cookie: rivalSessionCookie })).status, 403);
    const settingsOnly = await staffWith("lan-settings@greenwood.example", ["settings"]);
    assert.equal((await call(settings, { ...json({ lanSharing: true }), cookie: settingsOnly })).status, 403, "settings is not updates");
    const tokens: Record<string, string> = {};
    for (const id of ["LAN-1", "LAN-2", "LAN-3", "LAN-4", "LAN-FAR"]) tokens[id] = await enrolOta(id);
    const offer = async (id: string) => (await callWith(lanEnv, "/api/devices/update?running=2.10.0", { bearer: tokens[id] })).json<any>();
    assert.equal((await offer("LAN-1")).lan, null, "no LAN sharing, no peers");
    const on = await callJson(settings, { ...json({ lanSharing: true }), cookie: orgSessionCookie });
    assert.equal(on.res.status, 200);
    assert.equal(on.data.lanSharing, true);

    // Four workstations at one site, and one at another office on the same private range.
    const sockets: Record<string, Awaited<ReturnType<ReturnType<typeof hubs>["connectDevice"]>>> = {};
    const lanOf: Record<string, string> = { "LAN-1": "192.168.10.11", "LAN-2": "192.168.10.12", "LAN-3": "192.168.10.13", "LAN-4": "192.168.10.14", "LAN-FAR": "192.168.10.15" };
    for (const id of Object.keys(lanOf)) {
      sockets[id] = await hubs().connectDevice({ tenantId, clientId: id, ip: id === "LAN-FAR" ? "198.51.100.20" : "203.0.113.10", portal: portalContext() });
      assert.equal(ofType(sockets[id], "config")[0].lanSharing, true, "the workstation hears it may share");
    }
    const status = (id: string, update: Record<string, unknown>) =>
      sockets[id].fromClient({
        type: "status",
        activeUrl: "https://www.wikipedia.org/",
        isLocked: false,
        imageVersion: "2.10.0",
        agentVersion: "2.11.0",
        update,
        lan: { address: lanOf[id], prefix: 24 }
      });
    const told = (id: string) =>
      ofType(sockets[id], "commands")
        .flatMap((m) => m.commands as Array<Record<string, unknown>>)
        .filter((c) => c.action === "release-available" && c.version === "2.11.0").length;
    for (const id of Object.keys(lanOf)) await status(id, { phase: "idle" });
    assert.deepEqual(Object.keys(lanOf).map(told), [1, 1, 0, 0, 1], "two seeds per site; the other office is its own site");
    const waiting = (await callJson("/api/clients?tenant=greenwood", { cookie: orgSessionCookie })).data.clients;
    assert.equal(typeof waiting["LAN-3"].updateWaitingSince, "number", "the console says it waits");
    assert.equal(waiting["LAN-1"].updateWaitingSince, undefined);
    assert.deepEqual((await offer("LAN-3")).lan, { peers: [] }, "nobody holds it yet");

    // A seed that leaves is replaced at once; the other still waits.
    await sockets["LAN-2"].closeFromClient();
    assert.deepEqual(["LAN-3", "LAN-4"].map(told), [1, 0]);

    // A seed that holds the release lets the rest go, and is named as their peer.
    await status("LAN-1", { phase: "downloading", version: "2.11.0", progress: 50 });
    assert.equal(told("LAN-4"), 0);
    await status("LAN-1", { phase: "ready", version: "2.11.0", kind: "feature", since: Math.floor(Date.now() / 1000) });
    assert.equal(told("LAN-4"), 1);
    assert.deepEqual((await offer("LAN-4")).lan, { peers: ["192.168.10.11"] });
    assert.deepEqual((await offer("LAN-FAR")).lan, { peers: [] }, "never a peer at another site");

    // Turning it off is audited, tells workstations to stop serving, and ends the peer list.
    const off = await callJson(settings, { ...json({ lanSharing: false }), cookie: orgSessionCookie });
    assert.equal(off.data.lanSharing, false);
    assert.equal(ofType(sockets["LAN-1"], "config").at(-1)!.lanSharing, false);
    assert.equal((await offer("LAN-4")).lan, null);
    const { logs } = await (await call("/api/audit-logs?tenant=greenwood&limit=100", { cookie: orgSessionCookie })).json<any>();
    assert.ok(logs.some((l: any) => l.action === "settings.lan_sharing" && l.details === "on"));
    assert.ok(logs.some((l: any) => l.action === "settings.lan_sharing" && l.details === "off"));

    for (const id of ["LAN-1", "LAN-3", "LAN-4", "LAN-FAR"]) await sockets[id].closeFromClient();
    await callWith(lanEnv, "/api/super/releases/revoke", { ...json({ version: "2.11.0" }), cookie: superSessionCookie });
  });

  test("Phase 5: Check for updates holds a workstation whose site is still fetching", async () => {
    const tenantId = await greenwoodId();
    const lanEnv = {
      ...releasesEnv,
      RELEASES: fakeReleasesBucket({
        "releases/2.12.0/manifest.json": releaseManifest("2.12.0"),
        "releases/2.12.0/manifest.json.sig": "sig"
      })
    } as Env;
    await callWith(lanEnv, "/api/super/releases", { cookie: superSessionCookie });
    await callWith(lanEnv, "/api/super/releases/classify", { ...json({ version: "2.12.0", channel: "stable" }), cookie: superSessionCookie });
    const ids = ["CHK-1", "CHK-2", "CHK-3"];
    for (const id of ids) await enrolOta(id);
    const sockets = await Promise.all(
      ids.map((clientId) => hubs().connectDevice({ tenantId, clientId, ip: "203.0.113.50", portal: portalContext() }))
    );
    const told = (i: number) =>
      ofType(sockets[i], "commands")
        .flatMap((m) => m.commands as Array<Record<string, unknown>>)
        .filter((c) => c.action === "release-available" && c.version === "2.12.0").length;
    // Up to date as far as the hub knows, until an administrator checks: sharing is off here.
    for (const [i, socket] of sockets.entries()) {
      await socket.fromClient({ type: "status", activeUrl: "https://www.wikipedia.org/", isLocked: false, imageVersion: "2.12.0", agentVersion: "2.12.0", update: { phase: "up-to-date" }, lan: { address: `10.20.0.${i + 2}`, prefix: 16 } });
    }
    for (const [i, socket] of sockets.entries()) {
      await socket.fromClient({ type: "status", activeUrl: "https://www.wikipedia.org/", isLocked: false, imageVersion: "2.11.5", agentVersion: "2.12.0", update: { phase: "checking" }, lan: { address: `10.20.0.${i + 2}`, prefix: 16 } });
    }
    await callJson("/api/settings/updates?tenant=greenwood", { ...json({ lanSharing: true }), cookie: orgSessionCookie });
    const check = await callJson("/api/clients/check-update?tenant=greenwood", { ...json({ clientIds: ids }), cookie: orgSessionCookie });
    assert.equal(check.res.status, 200);
    assert.deepEqual(check.data.sent, ids, "every one is on its way, now or once a seed has it");
    assert.deepEqual([0, 1, 2].map(told), [1, 1, 0]);

    await callJson("/api/settings/updates?tenant=greenwood", { ...json({ lanSharing: false }), cookie: orgSessionCookie });
    for (const socket of sockets) await socket.closeFromClient();
    await callWith(lanEnv, "/api/super/releases/revoke", { ...json({ version: "2.12.0" }), cookie: superSessionCookie });
  });

  test("A delegate cannot grant the updates permission without holding it", async () => {
    const delegate = await staffWith("staff-delegate@greenwood.example", ["staff", "workstations"]);
    const res = await call("/api/tenant/staff?tenant=greenwood", {
      ...json({ name: "Escalated", email: "escalated@greenwood.example", password: "Escalated123!", role: "operator", permissions: ["workstations", "updates"] }),
      cookie: delegate
    });
    assert.equal(res.status, 403);
  });

  // ------------------------------------------------------ power schedules and Wake-on-LAN (src/power.ts)

  // From an address of their own: earlier tests spend the shared one's enrolment budget.
  const enrolPower = async (clientId: string) => {
    const { res, data } = await callJson("/api/devices/enroll", {
      ...json({ subdomain: "greenwood", enrollmentKey, clientId }),
      headers: { "CF-Connecting-IP": "198.51.100.88" }
    });
    assert.equal(res.status, 200, `enrolling ${clientId}`);
    return data.deviceToken as string;
  };
  // Greenwood is near its workstation limit by now: each test removes what it enrolled.
  const removeAll = async (ids: string[]) => {
    for (const clientId of ids) {
      assert.equal((await call("/api/clients/remove?tenant=greenwood", { ...json({ clientId }), cookie: orgSessionCookie })).status, 200);
    }
  };

  test("Power schedules are validated: days, times, the gap between them, and one schedule per day per scope", () => {
    const ok = parsePowerScheduleInput({ days: [1, 2, 3, 4, 5], off: "18:00", on: "07:30" });
    assert.deepEqual(ok, { groupId: null, days: 0b0111110, offMinute: 1080, onMinute: 450 });
    assert.equal(parsePowerScheduleInput({ days: [0], off: "00:00", on: null }).onMinute, null);
    assert.equal(parsePowerScheduleInput({ days: [6], off: "23:59", on: "" }).onMinute, null);
    const bad: unknown[] = [
      null,
      [],
      { days: [], off: "18:00" },
      { days: [7], off: "18:00" },
      { days: [-1], off: "18:00" },
      { days: [1.5], off: "18:00" },
      { days: [1, 1], off: "18:00" },
      { days: "1,2", off: "18:00" },
      { days: [0, 1, 2, 3, 4, 5, 6, 0], off: "18:00" },
      { days: [1], off: "24:00" },
      { days: [1], off: "8:00" },
      { days: [1], off: "18:00:00" },
      { days: [1], off: 1080 },
      { days: [1] },
      { days: [1], off: "18:00", on: "18:10" },
      { days: [1], off: "23:55", on: "00:05" },
      { days: [1], off: "18:00", on: "7:30" },
      { days: [1], off: "18:00", groupId: 5 },
      { days: [1], off: "18:00", groupId: "g".repeat(65) }
    ];
    for (const body of bad) assert.throws(() => parsePowerScheduleInput(body), Error, JSON.stringify(body));
    assert.doesNotThrow(() => parsePowerScheduleInput({ days: [1], off: "18:00", on: "18:15" }), "fifteen minutes is enough");

    const existing = [
      { id: "a", groupId: null, groupName: null, days: [1, 2, 3, 4, 5] },
      { id: "b", groupId: "g1", groupName: "Library", days: [6] }
    ];
    assert.match(powerScheduleConflict(existing, parsePowerScheduleInput({ days: [5, 6], off: "20:00" }))!, /every workstation already covers Friday/);
    assert.equal(powerScheduleConflict(existing, parsePowerScheduleInput({ days: [5, 6], off: "20:00" }), "a"), null, "a schedule never collides with itself");
    assert.equal(powerScheduleConflict(existing, parsePowerScheduleInput({ days: [1, 2, 3, 4, 5], off: "20:00", groupId: "g1" })), null, "a group's schedule may cover the organization's days");
    assert.match(powerScheduleConflict(existing, parsePowerScheduleInput({ days: [6], off: "20:00", groupId: "g1" }))!, /group Library already covers Saturday/);
    assert.equal(powerScheduleConflict(existing, parsePowerScheduleInput({ days: [6], off: "20:00", groupId: "g2" })), null);
  });

  test("Each workstation follows its group's schedule on that group's days, the organization's on the rest", () => {
    const rules = [
      { groupName: null, orphaned: false, days: 0b0111110, off: 1080, on: 450 },
      { groupName: "Library", orphaned: false, days: 0b1100000, off: 1200, on: null },
      { groupName: "Gone", orphaned: true, days: 0b0000001, off: 600, on: null }
    ];
    const everyone = effectivePower(rules, null)!;
    assert.deepEqual(everyone.week, [null, { off: 1080, on: 450 }, { off: 1080, on: 450 }, { off: 1080, on: 450 }, { off: 1080, on: 450 }, { off: 1080, on: 450 }, null]);
    const library = effectivePower(rules, "Library")!;
    assert.deepEqual(library.week[5], { off: 1200, on: null }, "the group's Friday wins");
    assert.deepEqual(library.week[6], { off: 1200, on: null });
    assert.deepEqual(library.week[1], { off: 1080, on: 450 }, "the organization's Monday stands");
    assert.equal(effectivePower(rules, "Gone")!.week[0], null, "a deleted group's schedule applies to nobody");
    assert.equal(effectivePower([], "Library"), null, "no schedule, no switch-off");
  });

  test("Power schedules are for the organization's settings staff only, and malformed ones are refused", async () => {
    const base = "/api/power-schedules?tenant=greenwood";
    const valid = { days: [1, 2, 3, 4, 5], off: "18:00", on: "07:30" };
    for (const [path, init] of [
      [base, {}],
      [base, json(valid)],
      ["/api/power-schedules/x?tenant=greenwood", { method: "DELETE" }]
    ] as const) {
      assert.ok([401, 403].includes((await call(path, init)).status), `${path}: anonymous`);
      assert.ok([401, 403].includes((await call(path, { ...init, cookie: rivalSessionCookie })).status), `${path}: another organization`);
    }
    const crossSite = await call(base, { ...json(valid), cookie: orgSessionCookie, headers: { Origin: "https://evil.example" } });
    assert.equal(crossSite.status, 403, "cross-site");
    const workstationsOnly = await staffWith("power-ws@greenwood.example", ["workstations"]);
    assert.equal((await call(base, { cookie: workstationsOnly })).status, 403, "workstations is not settings");
    assert.equal((await call(base, { ...json(valid), cookie: workstationsOnly })).status, 403);
    for (const body of [{ days: [], off: "18:00" }, { days: [1], off: "25:00" }, { days: [1], off: "18:00", on: "18:05" }]) {
      assert.equal((await call(base, { ...json(body), cookie: orgSessionCookie })).status, 400, JSON.stringify(body));
    }
    assert.equal((await call(base, { method: "POST", body: "{", cookie: orgSessionCookie })).status, 400);
    assert.equal((await call(base, { ...json({ ...valid, groupId: "no-such-group" }), cookie: orgSessionCookie })).status, 404);
    assert.equal((await call(base, { ...json({ ...valid, id: "no-such-schedule" }), cookie: orgSessionCookie })).status, 404);
    assert.equal((await call("/api/power-schedules/no-such-schedule?tenant=greenwood", { method: "DELETE", cookie: orgSessionCookie })).status, 404);
    // Another organization's group and schedule are as unknown as made-up ones.
    const rivalGroup = await callJson("/api/groups?tenant=riverside", { ...json({ name: "Rival power group" }), cookie: rivalSessionCookie });
    assert.equal((await call(base, { ...json({ ...valid, groupId: rivalGroup.data.group.id }), cookie: orgSessionCookie })).status, 404);
    const rivalSchedule = await callJson("/api/power-schedules?tenant=riverside", { ...json(valid), cookie: rivalSessionCookie });
    assert.equal(rivalSchedule.res.status, 200);
    const rivalId = rivalSchedule.data.schedule.id;
    assert.equal((await call(base, { ...json({ ...valid, id: rivalId }), cookie: orgSessionCookie })).status, 404);
    assert.equal((await call(`/api/power-schedules/${rivalId}?tenant=greenwood`, { method: "DELETE", cookie: orgSessionCookie })).status, 404);
    const mine = (await callJson(base, { cookie: orgSessionCookie })).data;
    assert.ok(!mine.schedules.some((s: any) => s.id === rivalId), "another organization's schedules are not listed");
    assert.ok(!mine.groups.some((g: any) => g.id === rivalGroup.data.group.id));
    await call(`/api/power-schedules/${rivalId}?tenant=riverside`, { method: "DELETE", cookie: rivalSessionCookie });
    await call(`/api/groups/${rivalGroup.data.group.id}?tenant=riverside`, { method: "DELETE", cookie: rivalSessionCookie });
  });

  test("A saved power schedule is audited and reaches each workstation as its own week", async () => {
    const tenantId = await greenwoodId();
    const base = "/api/power-schedules?tenant=greenwood";
    await enrolPower("PWR-ALL");
    await enrolPower("PWR-LIB");
    const group = (await callJson("/api/groups?tenant=greenwood", { ...json({ name: "Power Library" }), cookie: orgSessionCookie })).data.group;
    const all = await hubs().connectDevice({ tenantId, clientId: "PWR-ALL", ip: "10.0.0.41", portal: portalContext() });
    const lib = await hubs().connectDevice({ tenantId, clientId: "PWR-LIB", ip: "10.0.0.42", portal: portalContext() });
    assert.equal(ofType(all, "config")[0].power, null, "no schedule: never switched off");
    await callJson("/api/clients/group?tenant=greenwood", { ...json({ clientIds: ["PWR-LIB"], groupName: "Power Library" }), cookie: orgSessionCookie });
    const latestPower = (socket: typeof all) => ofType(socket, "config").at(-1)!.power as { week: Array<{ off: number; on: number | null } | null> } | null;

    const weekdays = await callJson(base, { ...json({ days: [1, 2, 3, 4, 5], off: "18:00", on: "07:30" }), cookie: orgSessionCookie });
    assert.equal(weekdays.res.status, 200);
    assert.deepEqual(
      { days: weekdays.data.schedule.days, off: weekdays.data.schedule.off, on: weekdays.data.schedule.on, groupId: weekdays.data.schedule.groupId },
      { days: [1, 2, 3, 4, 5], off: "18:00", on: "07:30", groupId: null }
    );
    assert.deepEqual(latestPower(all)!.week[1], { off: 1080, on: 450 }, "pushed at once");
    assert.equal(latestPower(all)!.week[0], null);

    // The group's own Friday and Saturday; the organization's Friday stands for everyone else.
    const library = await callJson(base, { ...json({ days: [5, 6], off: "20:00", groupId: group.id }), cookie: orgSessionCookie });
    assert.equal(library.res.status, 200);
    assert.equal(library.data.schedule.groupName, "Power Library");
    assert.deepEqual(latestPower(lib)!.week[5], { off: 1200, on: null });
    assert.deepEqual(latestPower(lib)!.week[1], { off: 1080, on: 450 });
    assert.deepEqual(latestPower(all)!.week[5], { off: 1080, on: 450 });

    // Overlaps within one scope are refused with the days named.
    const overlap = await callJson(base, { ...json({ days: [0, 5], off: "17:00" }), cookie: orgSessionCookie });
    assert.equal(overlap.res.status, 409);
    assert.match(overlap.data.error, /Friday/);
    const weekend = await callJson(base, { ...json({ days: [0, 6], off: "13:00" }), cookie: orgSessionCookie });
    assert.equal(weekend.res.status, 200, "another scope's days are free");
    assert.equal((await callJson(base, { ...json({ id: weekend.data.schedule.id, days: [0, 1], off: "13:00" }), cookie: orgSessionCookie })).res.status, 409);
    const edited = await callJson(base, { ...json({ id: weekdays.data.schedule.id, days: [1, 2, 3, 4], off: "19:00", on: null }), cookie: orgSessionCookie });
    assert.equal(edited.res.status, 200);
    assert.deepEqual(latestPower(all)!.week[1], { off: 1140, on: null });
    assert.equal(latestPower(all)!.week[5], null, "Friday was taken out");

    // Moving a workstation out of the group gives it the organization's week.
    await callJson("/api/clients/group?tenant=greenwood", { ...json({ clientIds: ["PWR-LIB"], groupName: null }), cookie: orgSessionCookie });
    assert.deepEqual(latestPower(lib)!.week[6], { off: 780, on: null });
    await callJson("/api/clients/group?tenant=greenwood", { ...json({ clientIds: ["PWR-LIB"], groupName: "Power Library" }), cookie: orgSessionCookie });
    assert.deepEqual(latestPower(lib)!.week[6], { off: 1200, on: null });

    // Deleting the group deletes its schedules, and its workstations hear of it.
    assert.equal((await call(`/api/groups/${group.id}?tenant=greenwood`, { method: "DELETE", cookie: orgSessionCookie })).status, 200);
    const listed = (await callJson(base, { cookie: orgSessionCookie })).data.schedules;
    assert.ok(!listed.some((s: any) => s.id === library.data.schedule.id));
    assert.deepEqual(latestPower(lib)!.week[6], { off: 780, on: null });

    for (const s of listed) {
      assert.equal((await call(`/api/power-schedules/${s.id}?tenant=greenwood`, { method: "DELETE", cookie: orgSessionCookie })).status, 200);
    }
    assert.equal(latestPower(all), null, "every schedule deleted: never switched off");
    const { logs } = await (await call("/api/audit-logs?tenant=greenwood&limit=100", { cookie: orgSessionCookie })).json<any>();
    for (const action of ["power.schedule_create", "power.schedule_update", "power.schedule_delete"]) {
      assert.ok(logs.some((l: any) => l.action === action), action);
    }
    // The legacy heartbeat carries the same week.
    await callJson(base, { ...json({ days: [3], off: "16:00", on: "08:00" }), cookie: orgSessionCookie });
    const token = await enrolPower("PWR-HTTP");
    const beat = await callJson("/api/telemetry", { ...json({}), bearer: token });
    assert.deepEqual(beat.data.power.week[3], { off: 960, on: 480 });
    for (const s of (await callJson(base, { cookie: orgSessionCookie })).data.schedules) {
      await call(`/api/power-schedules/${s.id}?tenant=greenwood`, { method: "DELETE", cookie: orgSessionCookie });
    }
    await all.closeFromClient();
    await lib.closeFromClient();
    await removeAll(["PWR-ALL", "PWR-LIB", "PWR-HTTP"]);
  });

  test("Wake-on-LAN goes through a workstation that is on at the sleeping one's site, with its own reported addresses", async () => {
    const tenantId = await greenwoodId();
    const wake = (clientIds: unknown, cookie = orgSessionCookie) => callJson("/api/clients/wake?tenant=greenwood", { ...json({ clientIds }), cookie });
    const status = (socket: Awaited<ReturnType<ReturnType<typeof hubs>["connectDevice"]>>, address: string, agentVersion = "3.3.0") =>
      socket.fromClient({ type: "status", activeUrl: "https://www.wikipedia.org/", isLocked: false, agentVersion, lan: { address, prefix: 24 } });
    const tokens: Record<string, string> = {};
    for (const id of ["WOL-SLEEP", "WOL-PEER", "WOL-FAR", "WOL-NOMAC"]) tokens[id] = await enrolPower(id);

    // The sleeping one was on at the site once, and reported its wired adapter.
    const sleeper = await hubs().connectDevice({ tenantId, clientId: "WOL-SLEEP", ip: "203.0.113.70", portal: portalContext() });
    await status(sleeper, "192.168.40.11");
    assert.equal((await call("/api/devices/hardware", { ...json(hardwareReport({ macs: ["8c:16:45:00:00:01"] })), bearer: tokens["WOL-SLEEP"] })).status, 200);
    const already = await wake(["WOL-SLEEP"]);
    assert.equal(already.res.status, 409);
    assert.match(already.data.error, /already on/);
    await sleeper.closeFromClient();
    // One that never reported a wired adapter.
    await (await hubs().connectDevice({ tenantId, clientId: "WOL-NOMAC", ip: "203.0.113.70", portal: portalContext() })).closeFromClient();

    // Nobody on at its site yet.
    const far = await hubs().connectDevice({ tenantId, clientId: "WOL-FAR", ip: "198.51.100.70", portal: portalContext() });
    await status(far, "192.168.40.12");
    const alone = await wake(["WOL-SLEEP"]);
    assert.equal(alone.res.status, 409);
    assert.match(alone.data.error, /No workstation of this organization is on at its site/);

    // One on at the site with an agent too old to send it, then a new one.
    const peer = await hubs().connectDevice({ tenantId, clientId: "WOL-PEER", ip: "203.0.113.70", portal: portalContext() });
    await status(peer, "192.168.40.13", "3.2.0");
    assert.match((await wake(["WOL-SLEEP"])).data.error, /too old/);
    await status(peer, "192.168.40.13", "3.3.0");

    const woken = await callJson("/api/clients/wake?tenant=greenwood", {
      ...json({ clientIds: ["WOL-SLEEP", "WOL-NOMAC", "PC-EVIL"], macs: ["ff:ff:ff:ff:ff:ff"] }),
      cookie: orgSessionCookie
    });
    assert.equal(woken.res.status, 200);
    assert.deepEqual(woken.data.sent, [{ clientId: "WOL-SLEEP", via: "WOL-PEER" }]);
    const reasons = Object.fromEntries(woken.data.skipped.map((s: any) => [s.clientId, s.reason]));
    assert.equal(reasons["PC-EVIL"], "Not found");
    assert.match(reasons["WOL-NOMAC"], /no wired network adapter/);
    const commands = ofType(peer, "commands").flatMap((m) => m.commands as Array<Record<string, unknown>>).filter((c) => c.action === "wake");
    assert.deepEqual(commands.map((c) => c.macs), [["8c:16:45:00:00:01"]], "only the sleeping one's own reported address, never the request's");
    assert.equal(ofType(far, "commands").flatMap((m) => m.commands as Array<Record<string, unknown>>).filter((c) => c.action === "wake").length, 0, "never a peer at another site");
    const { logs } = await (await call("/api/audit-logs?tenant=greenwood&limit=50", { cookie: orgSessionCookie })).json<any>();
    assert.ok(logs.some((l: any) => l.action === "command.wake" && l.details === "clients=WOL-SLEEP via WOL-PEER"));

    // Who may ask, and what they may send.
    assert.ok([401, 403].includes((await call("/api/clients/wake?tenant=greenwood", json({ clientIds: ["WOL-SLEEP"] }))).status), "anonymous");
    assert.ok([401, 403].includes((await wake(["WOL-SLEEP"], rivalSessionCookie)).res.status), "another organization");
    const crossSite = await call("/api/clients/wake?tenant=greenwood", { ...json({ clientIds: ["WOL-SLEEP"] }), cookie: orgSessionCookie, headers: { Origin: "https://evil.example" } });
    assert.equal(crossSite.status, 403, "cross-site");
    const settingsOnly = await staffWith("wake-settings@greenwood.example", ["settings"]);
    assert.equal((await wake(["WOL-SLEEP"], settingsOnly)).res.status, 403, "settings is not workstations");
    for (const body of [{}, { clientIds: "WOL-SLEEP" }, { clientIds: [] }, { clientIds: Array.from({ length: 501 }, (_, i) => `W${i}`) }]) {
      assert.equal((await call("/api/clients/wake?tenant=greenwood", { ...json(body), cookie: orgSessionCookie })).status, 400, JSON.stringify(body).slice(0, 40));
    }
    for (const socket of [far, peer]) await socket.closeFromClient();
    await removeAll(["WOL-SLEEP", "WOL-PEER", "WOL-FAR", "WOL-NOMAC"]);
  });

  test("A workstation that cannot set its wake alarm is listed under Errors & Warnings, once a day", async () => {
    const report = { problem: "no-rtc", wakeAt: "2026-10-21 07:30", detail: "/sys/class/rtc/rtc0/wakealarm does not exist" };
    assert.equal((await call("/api/devices/power-report?tenant=greenwood", json(report))).status, 401);
    assert.equal((await call("/api/devices/power-report", { ...json(report), bearer: "f".repeat(64) })).status, 401);
    for (const body of [[], { ...report, problem: "late" }, { ...report, wakeAt: "tomorrow" }, { ...report, wakeAt: "2026-10-21 24:00" }, { ...report, detail: 5 }]) {
      assert.equal((await call("/api/devices/power-report", { ...json(body), bearer: deviceToken })).status, 400, JSON.stringify(body));
    }
    const token = await enrolPower("PWR-RTC");
    assert.equal((await call("/api/devices/power-report", { ...json(report), bearer: token })).status, 409, "no row yet");
    assert.equal((await call("/api/telemetry", { ...json({}), bearer: token })).status, 200);
    const first = await callJson("/api/devices/power-report", { ...json({ ...report, clientId: "PC-EVIL", tenant: "riverside" }), bearer: token });
    assert.equal(first.res.status, 200);
    assert.equal(first.data.recorded, true);
    assert.equal((await callJson("/api/devices/power-report", { ...json(report), bearer: token })).data.recorded, false, "once a day");
    const failed = await callJson("/api/devices/power-report", { ...json({ ...report, problem: "failed", detail: "write error\u0007: Invalid argument" }), bearer: token });
    assert.equal(failed.data.recorded, true, "another problem is its own row");
    const issues = (await issuesOf(orgSessionCookie, "greenwood")).filter((i) => i.client_id === "PWR-RTC");
    assert.deepEqual(issues.map((i) => [i.kind, i.severity]).sort(), [["wake_alarm", "warning"], ["wake_alarm", "warning"]]);
    assert.ok(issues.some((i) => /no hardware clock/.test(i.details) && /2026-10-21 07:30/.test(i.details)));
    assert.ok(issues.some((i) => /write error : Invalid argument/.test(i.details)), "control characters are cleaned");
    assert.ok(!(await issuesOf(rivalSessionCookie, "riverside")).some((i) => i.client_id === "PWR-RTC" || i.client_id === "PC-EVIL"));
    await removeAll(["PWR-RTC"]);
  });

  // ----------------------------------------------------------- home reset (0048)

  test("Home starts a new session by default, and Settings turns that off for every workstation", async () => {
    const tenantId = await greenwoodId();
    const settings = "/api/tenant/settings?tenant=greenwood";
    const enrolled = await call("/api/devices/enroll", {
      ...json({ subdomain: "greenwood", enrollmentKey, clientId: "HOME-1" }),
      headers: { "CF-Connecting-IP": "198.51.100.48" }
    });
    assert.equal(enrolled.status, 200);
    const socket = await hubs().connectDevice({ tenantId, clientId: "HOME-1", ip: "10.0.0.31", portal: portalContext() });
    const homeResetOf = () => ofType(socket, "config").at(-1)!.homeReset;
    assert.equal(homeResetOf(), true, "on by default");

    const off = { homeReset: false };
    assert.ok([401, 403].includes((await call(settings, json(off))).status), "anonymous");
    assert.ok([401, 403].includes((await call(settings, { ...json(off), cookie: rivalSessionCookie })).status), "another organization");
    const crossSite = await call(settings, { ...json(off), cookie: orgSessionCookie, headers: { Origin: "https://evil.example" } });
    assert.equal(crossSite.status, 403, "cross-site");
    const operator = await staffWith("home-operator@greenwood.example", ["workstations"]);
    assert.equal((await call(settings, { ...json(off), cookie: operator })).status, 403, "workstations is not settings");
    for (const value of ["false", 0, 1, null, {}]) {
      assert.equal((await call(settings, { ...json({ homeReset: value }), cookie: orgSessionCookie })).status, 400, JSON.stringify(value));
    }
    assert.equal(homeResetOf(), true, "nothing refused was stored");

    const saved = await callJson(settings, { ...json(off), cookie: orgSessionCookie });
    assert.equal(saved.res.status, 200);
    assert.equal(saved.data.updates.home_reset, 0);
    assert.equal(homeResetOf(), false, "an online workstation is told at once");
    const heartbeat = await callJson("/api/telemetry", { ...json({}), bearer: deviceToken });
    assert.equal(heartbeat.data.homeReset, false, "the HTTP heartbeat carries it too");
    const logs = (await callJson("/api/audit-logs?tenant=greenwood&limit=200", { cookie: orgSessionCookie })).data.logs as Array<{ action: string; details?: string }>;
    assert.ok(logs.some((entry) => entry.action === "settings.update" && (entry.details || "").includes("home_reset")), "the change is audited");

    await callJson(settings, { ...json({ homeReset: true }), cookie: orgSessionCookie });
    assert.equal(homeResetOf(), true);
  });

  // ------------------------------------------------------------- printing (0047)

  test("A printer address is ipp:// or ipps:// to a host name or a private address, and nothing else", () => {
    for (const good of [
      "ipp://printer.example.org/ipp/print",
      "ipps://printer.example.org:443/ipp/print",
      "IPP://Printer01/printers/Office_Laser",
      "ipp://192.168.1.40/ipp/print",
      "ipp://10.0.0.7:631/printers/Room%2012",
      "ipps://172.20.3.4/ipp/print",
      "ipp://169.254.10.20",
      "ipp://[fd12:3456::40]/ipp/print",
      "ipp://printer.example.org."
    ]) {
      assert.equal(printerUriProblem(good), null, good);
    }
    for (const bad of [
      "",
      "   ",
      42,
      null,
      "file:///etc/passwd",
      "usb://HP/LaserJet",
      "socket://192.168.1.40:9100",
      "lpd://192.168.1.40/queue",
      "http://192.168.1.40:631/ipp/print",
      "https://printer.example.org/ipp/print",
      "ipp://",
      "ipp:///ipp/print",
      "ipp://printer.example.org/ipp/print;reboot",
      "ipp://printer.example.org/$(reboot)",
      "ipp://printer.example.org/`id`",
      "ipp://printer.example.org/a|b",
      "ipp://printer.example.org/a b",
      "ipp://printer.example.org/ipp/print?x=1",
      "ipp://printer.example.org/ipp/print#x",
      "ipp://printer.example.org/%zz",
      "ipp://user:secret@printer.example.org/ipp/print",
      "ipp://printer.example.org:0/ipp/print",
      "ipp://printer.example.org:70000/ipp/print",
      "ipp://localhost/printers/x",
      "ipp://127.0.0.1:631/printers/x",
      "ipp://8.8.8.8/ipp/print",
      "ipp://192.168.1.300/ipp/print",
      "ipp://192.168.01.40/ipp/print",
      "ipp://1234/ipp/print",
      "ipp://-printer.example.org/",
      "ipp://printer..example.org/",
      "ipp://[2001:db8::1]/ipp/print",
      "ipp://[fe80::1]/ipp/print",
      "ipp://[fd00::zz]/",
      "ipp://printer.example.org/ipp\n/print",
      "ipp://printer.example.org/" + "a".repeat(260)
    ]) {
      assert.notEqual(printerUriProblem(bad), null, JSON.stringify(bad));
    }
    assert.equal(printerNameProblem("Library, ground floor"), null);
    for (const bad of ["", " ", "a".repeat(65), "Line\nbreak", "Tab\there", 7]) {
      assert.notEqual(printerNameProblem(bad), null, JSON.stringify(bad));
    }
    const printers = [
      { id: "aaaaaaaaaaaaaaaa", name: "All", uri: "ipp://p1.example.org/", groupName: null },
      { id: "bbbbbbbbbbbbbbbb", name: "Lab", uri: "ipp://p2.example.org/", groupName: "Lab A" }
    ];
    assert.deepEqual(printingFor(false, printers, "Lab A"), { enabled: false, printers: [] }, "off sends nothing to print to");
    assert.deepEqual(printingFor(true, printers, undefined).printers.map((p) => p.name), ["All"]);
    assert.deepEqual(printingFor(true, printers, "Lab A").printers.map((p) => p.name), ["All", "Lab"]);
  });

  test("Printing is off by default, and Settings -> Printing is for the organization's settings staff only", async () => {
    const settings = "/api/settings/printing?tenant=greenwood";
    const initial = await callJson(settings, { cookie: orgSessionCookie });
    assert.equal(initial.res.status, 200);
    assert.equal(initial.data.enabled, false, "off until an administrator turns it on");
    assert.deepEqual(initial.data.printers, []);
    assert.equal(initial.data.maxPrinters, MAX_PRINTERS);

    const valid = { enabled: true, printers: [{ name: "Front desk", uri: "ipp://192.168.1.40/ipp/print" }] };
    for (const init of [{}, json(valid)]) {
      assert.ok([401, 403].includes((await call(settings, init)).status), "anonymous");
      assert.ok([401, 403].includes((await call(settings, { ...init, cookie: rivalSessionCookie })).status), "another organization");
    }
    const crossSite = await call(settings, { ...json(valid), cookie: orgSessionCookie, headers: { Origin: "https://evil.example" } });
    assert.equal(crossSite.status, 403, "cross-site");
    const operator = await staffWith("printing-operator@greenwood.example", ["workstations"]);
    assert.equal((await call(settings, { cookie: operator })).status, 403, "workstations is not settings");
    assert.equal((await call(settings, { ...json(valid), cookie: operator })).status, 403);

    const printer = (overrides: Record<string, unknown>) => ({ name: "Front desk", uri: "ipp://192.168.1.40/ipp/print", ...overrides });
    for (const body of [
      [],
      { printers: [] },
      { enabled: "yes", printers: [] },
      { enabled: true },
      { enabled: true, printers: "none" },
      { enabled: true, printers: [7] },
      { enabled: true, printers: [printer({ uri: "file:///etc/shadow" })] },
      { enabled: true, printers: [printer({ uri: "usb://HP/LaserJet" })] },
      { enabled: true, printers: [printer({ uri: "ipp://192.168.1.40/;rm -rf /" })] },
      { enabled: true, printers: [printer({ uri: "ipp://203.0.113.9/ipp/print" })] },
      { enabled: true, printers: [printer({ name: "" })] },
      { enabled: true, printers: [printer({ groupName: 5 })] },
      { enabled: true, printers: [printer({}), printer({ name: "FRONT DESK", uri: "ipp://192.168.1.41/" })] },
      { enabled: true, printers: Array.from({ length: MAX_PRINTERS + 1 }, (_, i) => printer({ name: `P${i}` })) }
    ]) {
      assert.equal((await call(settings, { ...json(body), cookie: orgSessionCookie })).status, 400, JSON.stringify(body).slice(0, 120));
    }
    assert.equal((await call(settings, { method: "POST", body: "{not json", headers: { "Content-Type": "application/json" }, cookie: orgSessionCookie })).status, 400);
    const unknownGroup = await call(settings, { ...json({ enabled: true, printers: [printer({ groupName: "No such group" })] }), cookie: orgSessionCookie });
    assert.equal(unknownGroup.status, 404);
    const after = await callJson(settings, { cookie: orgSessionCookie });
    assert.equal(after.data.enabled, false, "nothing refused was stored");
    assert.deepEqual(after.data.printers, []);
  });

  test("Turning printing on sends each workstation the printers meant for it, and off takes them away", async () => {
    const tenantId = await greenwoodId();
    const settings = "/api/settings/printing?tenant=greenwood";
    const group = await callJson("/api/groups?tenant=greenwood", { ...json({ name: "Print Lab" }), cookie: orgSessionCookie });
    assert.equal(group.res.status, 200);
    for (const clientId of ["PRN-1", "PRN-2"]) {
      const enrolled = await call("/api/devices/enroll", {
        ...json({ subdomain: "greenwood", enrollmentKey, clientId }),
        headers: { "CF-Connecting-IP": "198.51.100.47" }
      });
      assert.equal(enrolled.status, 200, `enrolling ${clientId}`);
    }
    const inGroup = await hubs().connectDevice({ tenantId, clientId: "PRN-1", ip: "10.0.0.21", portal: portalContext() });
    const outside = await hubs().connectDevice({ tenantId, clientId: "PRN-2", ip: "10.0.0.22", portal: portalContext() });
    assert.equal((await call("/api/clients/group?tenant=greenwood", { ...json({ clientIds: ["PRN-1"], groupName: "Print Lab" }), cookie: orgSessionCookie })).status, 200);
    const printingOf = (socket: typeof inGroup) =>
      ofType(socket, "config").at(-1)!.printing as { enabled: boolean; printers: Array<{ id: string; name: string; uri: string }> };
    assert.deepEqual(printingOf(inGroup), { enabled: false, printers: [] }, "a workstation is told printing is off");

    const saved = await callJson(settings, {
      ...json({
        enabled: true,
        printers: [
          { name: "Library", uri: " IPPS://printer.example.org/ipp/print " },
          { name: "Lab colour", uri: "ipp://192.168.5.9/ipp/print", groupName: "Print Lab" }
        ]
      }),
      cookie: orgSessionCookie
    });
    assert.equal(saved.res.status, 200);
    assert.equal(saved.data.enabled, true);
    assert.equal(saved.data.printers[0].uri, "ipps://printer.example.org/ipp/print", "trimmed, the scheme in lower case for CUPS");
    assert.ok(saved.data.printers.every((p: any) => /^[0-9a-f]{16}$/.test(p.id)));
    assert.deepEqual(printingOf(inGroup).printers.map((p) => p.name), ["Library", "Lab colour"]);
    assert.deepEqual(printingOf(outside).printers.map((p) => p.name), ["Library"], "a printer limited to a group reaches only its members");
    assert.equal(printingOf(outside).enabled, true);

    // The HTTP heartbeat carries the same, and another organization sees none of it.
    const heartbeat = await callJson("/api/telemetry", { ...json({}), bearer: deviceToken });
    assert.equal(heartbeat.data.printing.enabled, true);
    assert.deepEqual(heartbeat.data.printing.printers.map((p: any) => p.name), ["Library"]);
    const rival = await callJson("/api/settings/printing?tenant=riverside", { cookie: rivalSessionCookie });
    assert.deepEqual(rival.data.printers, []);
    assert.equal(rival.data.enabled, false);

    // A printer that keeps its id keeps its queue; moving a workstation into the group reaches it.
    const ids = saved.data.printers.map((p: any) => p.id);
    const again = await callJson(settings, {
      ...json({
        enabled: true,
        printers: [...saved.data.printers.map((p: any) => ({ ...p })), { id: "ffffffffffffffff", name: "Extra", uri: "ipp://extra.example.org/" }]
      }),
      cookie: orgSessionCookie
    });
    assert.deepEqual(again.data.printers.slice(0, 2).map((p: any) => p.id), ids);
    assert.notEqual(again.data.printers[2].id, "ffffffffffffffff", "an id the organization does not have is replaced");
    assert.equal((await call("/api/clients/group?tenant=greenwood", { ...json({ clientIds: ["PRN-2"], groupName: "Print Lab" }), cookie: orgSessionCookie })).status, 200);
    assert.deepEqual(printingOf(outside).printers.map((p) => p.name), ["Library", "Lab colour", "Extra"], "moved into the group, told at once");

    const logs = (await callJson("/api/audit-logs?tenant=greenwood&limit=200", { cookie: orgSessionCookie })).data.logs as Array<{ action: string; details?: string }>;
    assert.ok(logs.some((entry) => entry.action === "settings.printing" && (entry.details || "").startsWith("on ")), "the change is audited");

    const off = await callJson(settings, { ...json({ enabled: false, printers: again.data.printers }), cookie: orgSessionCookie });
    assert.equal(off.data.enabled, false);
    assert.equal(off.data.printers.length, 3, "the list is kept for next time");
    assert.deepEqual(printingOf(inGroup), { enabled: false, printers: [] }, "off: nothing to print to");
    assert.deepEqual(printingOf(outside), { enabled: false, printers: [] });

    await callJson(settings, { ...json({ enabled: false, printers: [] }), cookie: orgSessionCookie });
    await inGroup.closeFromClient();
    await outside.closeFromClient();
    await callJson(`/api/groups/${group.data.group.id}?tenant=greenwood`, { method: "DELETE", cookie: orgSessionCookie });
  });

  // ------------------------------------------------------------------ exam mode (src/exams.ts)

  // Greenwood is at its workstation limit by now: each exam test makes room for its own and gives it back.
  const withRoom = async (extra: number, run: () => Promise<void>) => {
    const db = getDatabase(mockEnv);
    const tenantId = await greenwoodId();
    await db.prepare("UPDATE tenants SET workstation_limit = workstation_limit + ? WHERE id = ?").bind(extra, tenantId).run();
    try {
      await run();
    } finally {
      await db.prepare("UPDATE tenants SET workstation_limit = workstation_limit - ? WHERE id = ?").bind(extra, tenantId).run();
    }
  };

  test("An exam is validated: its name, a named https site, other sites, the group, the start and the length", () => {
    const now = 1_800_000_000;
    const ok = parseExamInput(
      { title: " Term 1 ", url: "https://exam.example.org/t?x=1", hosts: ["https://cdn.example.net/a", "EXAM.example.org", "", "cdn.example.net"], durationMinutes: 45 },
      ["Lab A"],
      now
    );
    assert.ok(ok.ok);
    assert.deepEqual(ok.ok && ok.value, {
      title: "Term 1",
      groupName: null,
      url: "https://exam.example.org/t?x=1",
      hosts: ["exam.example.org", "cdn.example.net"],
      startsAt: now,
      endsAt: now + 45 * 60
    });
    const problem = (body: Record<string, unknown>) => {
      const r = parseExamInput({ title: "T", url: "https://exam.example.org", durationMinutes: 30, ...body }, ["Lab A"], now);
      return r.ok ? null : r.error;
    };
    assert.equal(problem({}), null);
    assert.match(problem({ title: "  " })!, /name/);
    assert.match(problem({ url: "javascript:alert(1)" })!, /http/);
    assert.match(problem({ url: "https://10.0.0.1/exam" })!, /named site/);
    assert.match(problem({ hosts: ["not a domain"] })!, /not a domain name/);
    assert.match(problem({ hosts: Array.from({ length: EXAM_LIMITS.extraHosts + 1 }, (_, i) => `h${i}.example.com`) })!, /At most/);
    assert.match(problem({ groupName: "Nope" })!, /group not found/);
    assert.equal(problem({ groupName: "Lab A" }), null);
    assert.match(problem({ startsAt: now - 600 })!, /passed/);
    assert.equal(problem({ startsAt: now - 60 }), null, "a start a moment ago is now");
    assert.match(problem({ startsAt: now + (EXAM_LIMITS.aheadDays + 1) * 86400 })!, /ahead/);
    assert.match(problem({ durationMinutes: 2 })!, /minutes/);
    assert.match(problem({ durationMinutes: 30.5 })!, /minutes/);
    assert.equal(examEpoch(now), now * 1000 + 999);
  });

  test("A running exam holds its group on the exam site, refuses broadcasts there, and reports who dropped off", () => withRoom(2, async () => {
    const tenantId = await greenwoodId();
    const base = "/api/exams?tenant=greenwood";
    await enrolPower("EX-IN");
    await enrolPower("EX-OUT");
    const group = (await callJson("/api/groups?tenant=greenwood", { ...json({ name: "Exam Room" }), cookie: orgSessionCookie })).data.group;
    let inRoom = await hubs().connectDevice({ tenantId, clientId: "EX-IN", ip: "10.0.0.61", portal: portalContext() });
    const outside = await hubs().connectDevice({ tenantId, clientId: "EX-OUT", ip: "10.0.0.62", portal: portalContext() });
    await callJson("/api/clients/group?tenant=greenwood", { ...json({ clientIds: ["EX-IN"], groupName: "Exam Room" }), cookie: orgSessionCookie });
    const portal = ofType(inRoom, "config").at(-1)!.targetUrl as string;
    const outsideConfigs = ofType(outside, "config").length;

    const created = await callJson(base, {
      ...json({ title: "Science term 1", url: "https://exam.example.org/test", hosts: ["cdn.example.net"], groupName: "Exam Room", durationMinutes: 30 }),
      cookie: orgSessionCookie
    });
    assert.equal(created.res.status, 200, JSON.stringify(created.data));
    const exam = created.data.exam;
    assert.equal(exam.phase, "running");

    const during = ofType(inRoom, "config").at(-1)!;
    assert.equal(during.targetUrl, "https://exam.example.org/test");
    assert.equal(during.broadcastUrl, "https://exam.example.org/test");
    assert.equal(during.broadcastEpoch, examEpoch(exam.startsAt));
    assert.deepEqual(during.whitelist, ["cdn.example.net", "exam.example.org"], "only the exam's sites");
    assert.deepEqual(during.printing, { enabled: false, printers: [] });
    assert.equal(during.homeReset, false, "Home goes back to the exam");
    const cleared = (socket: typeof inRoom) =>
      ofType(socket, "commands").flatMap((m) => m.commands as Array<{ action: string }>).filter((c) => c.action === "clear-session").length;
    assert.equal(cleared(inRoom), 1, "its browser is cleared at the start");
    assert.notEqual(ofType(outside, "config").at(-1)!.targetUrl, "https://exam.example.org/test", "a workstation outside the group is left alone");
    assert.ok(ofType(outside, "config").length >= outsideConfigs);
    assert.equal(cleared(outside), 0);

    // Nobody can send the exam's workstations elsewhere.
    const send = (target: string) =>
      call("/api/command?tenant=greenwood", { ...json({ target, action: "navigate", url: "https://www.wikipedia.org/" }), cookie: orgSessionCookie });
    assert.equal((await send("EX-IN")).status, 409);
    assert.equal((await send("all")).status, 409);
    assert.equal((await send("EX-OUT")).status, 200, "outside the exam a broadcast works");
    assert.equal(ofType(inRoom, "config").at(-1)!.targetUrl, "https://exam.example.org/test");

    // Two exams never share a workstation.
    const clash = await callJson(base, { ...json({ title: "Other", url: "https://other.example.org", durationMinutes: 30 }), cookie: orgSessionCookie });
    assert.equal(clash.res.status, 409);
    assert.match(clash.data.error, /Science term 1/);

    // It drops off and comes back: the board counts it.
    await inRoom.closeFromClient();
    inRoom = await hubs().connectDevice({ tenantId, clientId: "EX-IN", ip: "10.0.0.61", portal: portalContext() });
    assert.equal(ofType(inRoom, "config").at(-1)!.targetUrl, "https://exam.example.org/test", "back on the exam when it reconnects");
    const board = await callJson(`/api/exams/${exam.id}?tenant=greenwood`, { cookie: orgSessionCookie });
    assert.equal(board.res.status, 200);
    assert.deepEqual(
      board.data.workstations.map((w: any) => [w.clientId, w.onlineAtStart, w.disconnections, w.online]),
      [["EX-IN", true, 1, true]],
      "only the group's workstations"
    );

    // Ended early: back to the portal, cleared again.
    const ended = await callJson(`/api/exams/${exam.id}/end?tenant=greenwood`, { method: "POST", cookie: orgSessionCookie });
    assert.equal(ended.res.status, 200);
    assert.equal(ended.data.exam.phase, "ended");
    const after = ofType(inRoom, "config").at(-1)!;
    assert.equal(after.targetUrl, portal);
    assert.equal(after.broadcastUrl, "");
    assert.equal(after.broadcastEpoch, 0, "a reset, as after an operator's Reset to portal");
    assert.ok(allowlistHas(after.whitelist as string[], "khanacademy.org"), "the organization's allowlist is back");
    assert.equal(cleared(inRoom), 1, "the reconnected socket was cleared at the end");
    assert.equal((await callJson(`/api/exams/${exam.id}/end?tenant=greenwood`, { method: "POST", cookie: orgSessionCookie })).res.status, 409);
    assert.equal((await send("EX-IN")).status, 200, "after the exam broadcasts work again");

    const report = await call(`/api/exams/${exam.id}/report.csv?tenant=greenwood`, { cookie: orgSessionCookie });
    assert.equal(report.status, 200);
    assert.match(report.headers.get("Content-Type") || "", /text\/csv/);
    assert.match(report.headers.get("Content-Disposition") || "", /attachment; filename="exam-\d{4}-\d{2}-\d{2}-science-term-1\.csv"/);
    const csv = await report.text();
    assert.match(csv, /"Exam","Science term 1"/);
    assert.match(csv, /"EX-IN","Exam Room","Yes","1","\d+"/);

    const logs = (await callJson("/api/audit-logs?tenant=greenwood&limit=200", { cookie: orgSessionCookie })).data.logs as Array<{ action: string }>;
    assert.ok(logs.some((l) => l.action === "exam.create") && logs.some((l) => l.action === "exam.end"));
    const listed = await callJson(base, { cookie: orgSessionCookie });
    assert.ok(listed.data.groups.includes("Exam Room"));
    assert.equal(listed.data.exams.find((e: any) => e.id === exam.id).phase, "ended");

    await inRoom.closeFromClient();
    await outside.closeFromClient();
    await callJson(`/api/groups/${group.id}?tenant=greenwood`, { method: "DELETE", cookie: orgSessionCookie });
    await removeAll(["EX-IN", "EX-OUT"]);
  }));

  test("A scheduled exam starts and ends on the hub's alarm, and a cancelled one never starts", () => withRoom(1, async () => {
    const tenantId = await greenwoodId();
    const base = "/api/exams?tenant=greenwood";
    await enrolPower("EX-ALL");
    const start = Math.floor(Date.now() / 1000) + 600;
    mock.timers.enable({ apis: ["Date"], now: Date.now() });
    try {
      const device = await hubs().connectDevice({ tenantId, clientId: "EX-ALL", ip: "10.0.0.63", portal: portalContext() });
      const portal = ofType(device, "config").at(-1)!.targetUrl as string;
      const cancelled = await callJson(base, {
        ...json({ title: "Cancelled", url: "https://cancelled.example.org", startsAt: start + 3600, durationMinutes: 30 }),
        cookie: orgSessionCookie
      });
      assert.equal(cancelled.data.exam.phase, "scheduled");
      const scheduled = await callJson(base, {
        ...json({ title: "Maths", url: "https://maths.example.org/paper", startsAt: start, durationMinutes: 10 }),
        cookie: orgSessionCookie
      });
      assert.equal(scheduled.res.status, 200, JSON.stringify(scheduled.data));
      assert.equal(scheduled.data.exam.phase, "scheduled");
      assert.ok(hubs().alarmAt(tenantId)! <= start * 1000, "the hub wakes for the start");
      assert.notEqual(ofType(device, "config").at(-1)!.targetUrl, "https://maths.example.org/paper", "not before it starts");
      assert.equal((await callJson(`/api/exams/${cancelled.data.exam.id}/end?tenant=greenwood`, { method: "POST", cookie: orgSessionCookie })).data.exam.cancelled, true);

      mock.timers.tick(600_000);
      await device.fromClient(HUB_PING);
      hubs().setLastPing(device, new Date());
      await hubs().runAlarm(tenantId);
      assert.equal(ofType(device, "config").at(-1)!.targetUrl, "https://maths.example.org/paper", "started by the alarm");
      assert.ok(hubs().alarmAt(tenantId)! <= (start + 600) * 1000, "and it wakes for the end");

      mock.timers.tick(600_000);
      hubs().setLastPing(device, new Date());
      await hubs().runAlarm(tenantId);
      const after = ofType(device, "config").at(-1)!;
      assert.equal(after.targetUrl, portal, "ended by the alarm");
      const row = await getDatabase(mockEnv).prepare("SELECT finalized_at FROM exam_sessions WHERE id = ?").bind(scheduled.data.exam.id).first<any>();
      assert.ok(row.finalized_at, "sent back to the portal once");
      const cancelledRow = await getDatabase(mockEnv).prepare("SELECT broadcast_epoch FROM tenants WHERE id = ?").bind(tenantId).first<any>();
      assert.ok(cancelledRow.broadcast_epoch >= (start + 600) * 1000, "the reset is recorded organization-wide");
      await device.closeFromClient();
    } finally {
      mock.timers.reset();
    }
    await removeAll(["EX-ALL"]);
  }));

  test("The Exams page and its API are for the workstations permission", async () => {
    const page = await call("/admin/exams?tenant=greenwood", { cookie: orgSessionCookie });
    assert.equal(page.status, 200);
    const html = await page.text();
    assert.match(html, /Schedule an exam/);
    assert.match(html, /data-nav="exams"/, "it is in the menu");
    const staff = await addStaffMember(orgSessionCookie, "greenwood", { name: "No Screens", email: "noscreens@greenwood.example", password: "NoScreens1234!", permissions: ["staff"] });
    assert.equal((await call("/api/exams?tenant=greenwood", { cookie: staff.cookie })).status, 403);
    const own = await (await call("/admin/staff?tenant=greenwood", { cookie: staff.cookie })).text();
    assert.doesNotMatch(own, /data-nav="exams"/, "not in its menu");
  });

  // --------------------------------------------- certified hardware and resellers (src/partners.ts)

  test("Certified models are shown first on /hardware, and only the super admin certifies", async () => {
    const certify = (cookie: string, body: unknown) => call("/api/super/hardware/certify", { ...json(body), cookie });
    assert.equal((await certify(orgSessionCookie, { vendor: "LENOVO", model: "ThinkCentre M70q" })).status, 403);
    assert.equal((await certify(superSessionCookie, { vendor: "", model: "x" })).status, 400);
    const done = await callJson("/api/super/hardware/certify", { ...json({ vendor: "LENOVO", model: "ThinkCentre M70q", note: "BIOS 1.20 or later" }), cookie: superSessionCookie });
    assert.equal(done.res.status, 200);
    assert.deepEqual(done.data.certified.map((c: any) => [c.vendor, c.model, c.note]), [["LENOVO", "ThinkCentre M70q", "BIOS 1.20 or later"]]);
    // The same model in another spelling is the same model.
    await callJson("/api/super/hardware/certify", { ...json({ vendor: "Lenovo", model: "thinkcentre m70q", note: "" }), cookie: superSessionCookie });
    const listed = await callJson("/api/super/partners", { cookie: superSessionCookie });
    assert.equal(listed.data.certified.length, 1);
    assert.equal(listed.data.certified[0].note, null);

    const page = await (await call("/hardware")).text();
    assert.match(page, /Certified models/);
    assert.match(page, /thinkcentre m70q/);
    assert.match(page, /href="\/contact\?reason=reseller"/, "anyone can apply to be a reseller");
    assert.doesNotMatch(page, /Where to buy/, "no directory before the first reseller is approved");

    assert.equal((await call("/api/super/hardware/uncertify", { ...json({ vendor: "lenovo", model: "THINKCENTRE M70Q" }), cookie: superSessionCookie })).status, 200);
    assert.equal((await call("/api/super/hardware/uncertify", { ...json({ vendor: "lenovo", model: "THINKCENTRE M70Q" }), cookie: superSessionCookie })).status, 404);
    assert.doesNotMatch(await (await call("/hardware")).text(), /Certified models/);
  });

  test("A reseller applies with the contact form, and is listed on /hardware once approved", async () => {
    const application = {
      name: "Asha Rao",
      organization: "Kalinga Computers",
      email: "asha@kalinga-computers.example",
      reason: "reseller",
      message: "We sell refurbished desktops to schools in Odisha.",
      phone: "+91 98765 43210",
      state: "Odisha",
      city: "Bhubaneswar",
      website: "kalinga-computers.example",
      stocks: "Dell OptiPlex 3000"
    };
    const contactPage = await (await call("/contact")).text();
    assert.match(contactPage, /<option value="reseller">Become a reseller<\/option>/);
    assert.match(contactPage, /id="contact-reseller" hidden/);

    const incomplete = await callJson("/api/contact", { ...json({ ...application, state: "", emailCode: "123456" }), headers: { "CF-Connecting-IP": "203.0.113.91" } });
    assert.equal(incomplete.res.status, 400);
    assert.match(incomplete.data.error, /state/);

    const sent = await submitContact(application, "203.0.113.91");
    assert.equal(sent.res.status, 200, JSON.stringify(sent.data));
    const db = getDatabase(mockEnv);
    const row = await db.prepare("SELECT * FROM resellers WHERE email = ?").bind(application.email).first<any>();
    assert.equal(row.status, "pending");
    assert.equal(row.website, "https://kalinga-computers.example/");
    const conversation = await db.prepare("SELECT category, subject FROM conversations WHERE id = ?").bind(row.conversation_id).first<any>();
    assert.deepEqual({ ...conversation }, { category: "sales", subject: "Become a reseller: Kalinga Computers" }, "filed in Mail under Sales");
    const again = await callJson("/api/contact", { ...json({ ...application, emailCode: "123456" }), headers: { "CF-Connecting-IP": "203.0.113.92" } });
    assert.equal(again.res.status, 409, "one application per address");
    assert.doesNotMatch(await (await call("/hardware")).text(), /Kalinga Computers/, "not listed while it waits");

    const decide = (decision: string) => callJson("/api/super/resellers/decide", { ...json({ id: row.id, decision }), cookie: superSessionCookie });
    assert.equal((await call("/api/super/resellers/decide", { ...json({ id: row.id, decision: "approve" }), cookie: orgSessionCookie })).status, 403);
    const approved = await decide("approve");
    assert.equal(approved.res.status, 200);
    assert.equal(approved.data.emailed, true);
    assert.match(lastMailTo(application.email).text, /now listed as a Lab Kiosk reseller/);
    assert.equal((await decide("approve")).res.status, 409);

    const page = await (await call("/hardware")).text();
    assert.match(page, /Where to buy/);
    assert.match(page, /<h3 class="hw-state">Odisha<\/h3>/);
    assert.match(page, /Kalinga Computers/);
    assert.match(page, /href="tel:\+919876543210"/);
    assert.doesNotMatch(page, /Asha Rao/, "the contact person's name stays private");

    assert.equal((await decide("reject")).res.status, 200, "taken off the directory");
    assert.doesNotMatch(await (await call("/hardware")).text(), /Where to buy/);
  });

  // ------------------------------------------------------- plans and billing

  const restorePlan = async () => {
    const db = getDatabase(mockEnv);
    const tenantId = await greenwoodId();
    await updateTenant(db, tenantId, { license_plan: null, license_expires_at: null, workstation_limit: 45, trial_started_at: null });
    await db.prepare("DELETE FROM unlicensed_workstations WHERE tenant_id = ?").bind(tenantId).run();
    return { db, tenantId };
  };
  const hmac = (secret: string, message: string) => nodeCrypto.createHmac("sha256", secret).update(message).digest("hex");

  test("A plan's limit, a lapsed plan, prices with GST and the paid period are worked out exactly", () => {
    const now = 1_800_000_000;
    assert.deepEqual(
      { ...entitlement({ license_plan: null, license_expires_at: null, workstation_limit: 5 }, now) },
      { kind: "free", label: "Free", tier: null, limit: 5, staffLimit: 2, remoteSeats: 0, customDomain: false, expiresAt: null, lapsed: false, lapsedFrom: null, endingSoon: false }
    );
    const trial = entitlement({ license_plan: "evaluation", license_expires_at: now + 86_400, workstation_limit: 45 }, now);
    assert.equal(trial.kind, "trial");
    assert.equal(trial.limit, 45);
    assert.equal(trial.endingSoon, true);
    const lapsed = entitlement({ license_plan: "subscriber", license_expires_at: now - 1, workstation_limit: 60 }, now);
    assert.deepEqual([lapsed.kind, lapsed.limit, lapsed.lapsed, lapsed.lapsedFrom], ["free", PRICING.freeWorkstations, true, "subscription"]);
    assert.equal(entitlement({ license_plan: "commercial", license_expires_at: now - 1, workstation_limit: 3 }, now).limit, 3, "Free never raises a lower limit");

    assert.deepEqual(quote("month", 0), { period: "month", extraWorkstations: 0, workstations: 45, base: 199_900, extras: 0, subtotal: 199_900, gst: 35_982, total: 235_882 });
    const yearly = quote("year", 10);
    assert.deepEqual([yearly.workstations, yearly.subtotal, yearly.gst, yearly.total], [55, 1_999_000 + 390_000, 430_020, 2_819_020]);

    const jan31 = Date.UTC(2027, 0, 31, 10, 0, 0) / 1000;
    assert.equal(new Date(periodEnd(jan31, "month") * 1000).toISOString(), "2027-02-28T10:00:00.000Z", "a month from 31 January is the end of February");
    assert.equal(new Date(periodEnd(Date.UTC(2028, 1, 29) / 1000, "year") * 1000).toISOString(), "2029-02-28T00:00:00.000Z");
    assert.equal(new Date(periodEnd(Date.UTC(2027, 4, 15) / 1000, "month") * 1000).toISOString(), "2027-06-15T00:00:00.000Z");

    assert.ok(emailMatchesWebsite("office@greenwoodacademy.in", "https://www.greenwoodacademy.in/"));
    assert.ok(emailMatchesWebsite("it@mail.greenwoodacademy.in", "https://greenwoodacademy.in"));
    assert.ok(!emailMatchesWebsite("office@greenwoodacademy.in", "https://greenwood.example"), "another domain");
    assert.ok(!emailMatchesWebsite("someone@gmail.com", "https://gmail.com"), "a free mail service proves nothing");
    assert.ok(!emailMatchesWebsite("office@evilgreenwoodacademy.in", "https://greenwoodacademy.in"), "a lookalike is not a subdomain");
  });

  test("Licences fit the limit: the workstations seen least recently wait, and get theirs back first in, most recent first", async () => {
    const { db, tenantId } = await restorePlan();
    const ids = ["PL-A", "PL-B", "PL-C"];
    await withRoom(3, async () => {
      for (const [i, clientId] of ids.entries()) {
        await callJson("/api/devices/enroll", json({ subdomain: "greenwood", enrollmentKey, clientId }));
        await call("/api/telemetry?tenant=greenwood", { ...json({ clientId }), bearer: (await callJson("/api/devices/enroll", json({ subdomain: "greenwood", enrollmentKey, clientId }))).data.deviceToken });
        await db.prepare("UPDATE client_devices SET last_seen = ? WHERE tenant_id = ? AND client_id = ?").bind(2_000_000_000 + i, tenantId, clientId).run();
      }
      const enrolled = await countEnrolledWorkstations(db, tenantId);
      const now = 1_900_000_000;
      const down = await rebalanceLicences(db, tenantId, enrolled - 2, now);
      assert.equal(down.unlicensed.length, 2);
      assert.ok(!down.unlicensed.includes("PL-C") && !down.unlicensed.includes("PL-B"), "the two seen most recently keep theirs");
      assert.deepEqual(await rebalanceLicences(db, tenantId, enrolled - 2, now + 60), { unlicensed: [], relicensed: [] }, "sticky while nothing changes");
      const up = await rebalanceLicences(db, tenantId, enrolled - 1, now + 120);
      assert.equal(up.relicensed.length, 1);
      const all = await rebalanceLicences(db, tenantId, enrolled, now + 180);
      assert.equal(all.relicensed.length, 1);
      for (const clientId of ids) await call("/api/clients/remove?tenant=greenwood", { ...json({ clientId }), cookie: orgSessionCookie });
    });
    await restorePlan();
  });

  test("An organization on Free starts its one 15-day trial of 45 workstations; staff without settings cannot", async () => {
    const { db, tenantId } = await restorePlan();
    assert.ok([401, 403].includes((await call("/api/plan/trial?tenant=greenwood", json({}))).status), "an anonymous caller is refused");
    // Free allows 2 staff, and earlier tests left more: add this one while a Custom plan has room.
    await updateTenant(db, tenantId, { license_plan: "commercial" });
    const { data: staffData } = await callJson("/api/tenant/staff?tenant=greenwood", {
      ...json({ name: "Plan operator", email: "plan-operator@greenwood.example", password: "StaffPassword123!", role: "operator", permissions: ["workstations"] }),
      cookie: orgSessionCookie
    });
    assert.equal(staffData.status, "ok", JSON.stringify(staffData));
    await updateTenant(db, tenantId, { license_plan: null, workstation_limit: PRICING.freeWorkstations });
    const operator = await sessionOf(await signIn({ email: "plan-operator@greenwood.example", password: "StaffPassword123!" }));
    assert.equal((await call("/api/plan?tenant=greenwood", { cookie: operator })).status, 403, "the plan needs the settings permission");
    assert.equal((await call("/api/plan/trial?tenant=greenwood", { ...json({}), cookie: operator })).status, 403);
    assert.equal((await call("/api/plan/trial?tenant=greenwood", { ...json({}), cookie: orgSessionCookie, headers: { Origin: "https://evil.example" } })).status, 403, "a cross-site request is refused");

    const before = (await callJson("/api/plan?tenant=greenwood", { cookie: orgSessionCookie })).data;
    assert.equal(before.plan.kind, "free");
    assert.equal(before.plan.limit, PRICING.freeWorkstations);
    assert.equal(before.trial.refusal, null);
    assert.equal(before.online, false, "Razorpay is off without its keys");

    const started = await callJson("/api/plan/trial?tenant=greenwood", { ...json({}), cookie: orgSessionCookie });
    assert.equal(started.res.status, 200, JSON.stringify(started.data));
    const tenant = (await findTenantBySubdomain(db, "greenwood"))!;
    assert.equal(tenant.license_plan, "evaluation");
    assert.equal(Number(tenant.workstation_limit), PRICING.includedWorkstations);
    const days = (Number(tenant.license_expires_at) - Math.floor(Date.now() / 1000)) / 86_400;
    assert.ok(days > 14.99 && days <= 15, `ends in 15 days, not ${days}`);
    const after = (await callJson("/api/plan?tenant=greenwood", { cookie: orgSessionCookie })).data;
    assert.equal(after.plan.label, "Trial");
    assert.match(after.trial.refusal, /already had its free trial/);
    const again = await callJson("/api/plan/trial?tenant=greenwood", { ...json({}), cookie: orgSessionCookie });
    assert.equal(again.res.status, 409);

    // Once it ends, Free again, and still no second trial.
    await updateTenant(db, tenantId, { license_expires_at: Math.floor(Date.now() / 1000) - 1 });
    assert.equal((await callJson("/api/plan/trial?tenant=greenwood", { ...json({}), cookie: orgSessionCookie })).res.status, 409);

    const page = await call("/admin/plan?tenant=greenwood", { cookie: orgSessionCookie });
    assert.equal(page.status, 200);
    const html = await page.text();
    assert.match(html, /<h1 class="page-title">Plan &amp; billing<\/h1>/);
    assert.match(html, /href="\/admin\/plan[^"]*"[^>]*data-nav="plan"/, "Plan is in the navigation");
    assert.match(html, /Start the 15-day trial/);
    assert.match(html, /&#8377;|₹/);
    const operatorPage = await call("/admin/plan?tenant=greenwood", { cookie: operator, redirect: "manual" });
    assert.notEqual(operatorPage.status, 200, "staff without settings are sent elsewhere");
    await restorePlan();
  });

  test("Plan & billing routes are the organization's own, and Billing is the platform's", async () => {
    const { db, tenantId } = await restorePlan();
    // Anonymous callers are refused everywhere.
    for (const [path, body] of [
      ["/api/billing?tenant=greenwood", undefined],
      ["/api/billing/preview?tenant=greenwood", { tier: "standard", period: "month" }],
      ["/api/billing/checkout?tenant=greenwood", { tier: "standard", period: "month" }],
      ["/api/billing/cancel?tenant=greenwood", {}],
      ["/api/billing/discard?tenant=greenwood", {}],
      ["/api/billing/details?tenant=greenwood", { gstin: "" }],
      ["/api/super/billing", undefined],
      ["/api/super/billing/extend", { tenantId, days: 3 }]
    ] as Array<[string, unknown]>) {
      const res = await call(path, body === undefined ? {} : json(body));
      assert.ok([401, 403].includes(res.status), `${path} refuses an anonymous caller (${res.status})`);
    }
    // Another organization's session cannot read or change greenwood's billing.
    assert.ok([403, 404].includes((await call("/api/billing?tenant=greenwood", { cookie: rivalSessionCookie })).status));
    assert.ok([403, 404].includes((await call("/api/billing/discard?tenant=greenwood", { ...json({}), cookie: rivalSessionCookie })).status));
    assert.ok([403, 404].includes((await call("/api/billing/details?tenant=greenwood", { ...json({ legalName: "Rival" }), cookie: rivalSessionCookie })).status));
    // A cross-site request is refused.
    assert.equal((await call("/api/billing/details?tenant=greenwood", { ...json({ legalName: "X" }), cookie: orgSessionCookie, headers: { Origin: "https://evil.example" } })).status, 403);
    // An organization is never the platform.
    assert.equal((await call("/api/super/billing", { cookie: orgSessionCookie })).status, 403);
    assert.equal((await call("/api/super/billing/payment-link", { ...json({ tenantId }), cookie: orgSessionCookie })).status, 403);

    // The owner reads the plan and prices; the browser's amounts are never used.
    const { res, data } = await callJson("/api/billing?tenant=greenwood", { cookie: orgSessionCookie });
    assert.equal(res.status, 200);
    assert.equal(data.plan.kind, "free");
    assert.equal(data.plan.staff, 2);
    assert.ok(data.catalogue.tiers.some((t: any) => t.tier === "pro" && t.monthly === 4999));
    const preview = await callJson("/api/billing/preview?tenant=greenwood", { ...json({ tier: "pro", period: "month", extraWorkstations: 0, remoteSeats: 0, total: 1 }), cookie: orgSessionCookie });
    assert.equal(preview.res.status, 200, JSON.stringify(preview.data));
    assert.equal(preview.data.quote.subtotal, 499_900);
    assert.equal(preview.data.quote.gst, 0, "no GST while the seller has no GSTIN");
    assert.equal((await callJson("/api/billing/preview?tenant=greenwood", { ...json({ tier: "pro", period: "month", extraWorkstations: -2 }), cookie: orgSessionCookie })).res.status, 400);
    assert.equal((await callJson("/api/billing/preview?tenant=greenwood", { ...json({ tier: "education", period: "month", extraWorkstations: 2 }), cookie: orgSessionCookie })).res.status, 403, "Education prices are for Education");
    assert.equal((await callJson("/api/billing/checkout?tenant=greenwood", { ...json({ tier: "pro", period: "month" }), cookie: orgSessionCookie })).res.status, 503, "no checkout without Razorpay keys");
    assert.equal((await callJson("/api/billing/cancel?tenant=greenwood", { ...json({}), cookie: orgSessionCookie })).res.status, 409, "nothing to cancel");

    // Billing details: a GSTIN must be valid and match the state.
    assert.equal((await callJson("/api/billing/details?tenant=greenwood", { ...json({ gstin: "AA211126005970R" }), cookie: orgSessionCookie })).res.status, 400);
    assert.equal((await callJson("/api/billing/details?tenant=greenwood", { ...json({ gstin: "27AAPFU0939F1ZV", state: "21" }), cookie: orgSessionCookie })).res.status, 400);
    assert.equal((await callJson("/api/billing/details?tenant=greenwood", { ...json({ legalName: "Greenwood Trust", gstin: "27aapfu0939f1zv", address: "1 Road" }), cookie: orgSessionCookie })).res.status, 200);
    const saved = (await findTenantBySubdomain(db, "greenwood"))!;
    assert.deepEqual([saved.billing_gstin, saved.billing_state], ["27AAPFU0939F1ZV", "27"], "the state follows the GSTIN");

    // An invoice of greenwood's is not found from another organization.
    assert.equal((await call("/api/billing/invoices/in" + "0".repeat(32) + "?tenant=greenwood", { cookie: orgSessionCookie })).status, 404);

    // The platform's view and its validation.
    const admin = await superCookie();
    const platform = await callJson("/api/super/billing", { cookie: admin });
    assert.equal(platform.res.status, 200);
    assert.equal(platform.data.gstRegistered, false);
    assert.equal((await callJson("/api/super/billing/extend", { ...json({ tenantId, days: 0 }), cookie: admin })).res.status, 400);
    assert.equal((await callJson("/api/super/billing/extend", { ...json({ tenantId, days: 3 }), cookie: admin })).res.status, 409, "Free has nothing to extend");
    assert.equal((await callJson("/api/super/billing/tenants/nope", { cookie: admin })).res.status, 404);
    const page = await call("/super/billing", { cookie: admin });
    assert.equal(page.status, 200);
    assert.match(await page.text(), /Monthly recurring revenue/);
    await updateTenant(db, tenantId, { billing_legal_name: null, billing_gstin: null, billing_address: null, billing_state: null });
    await restorePlan();
  });

  test("A billing document opens from its private link alone, from the console for its organization, and GSTR-1 for the platform", async () => {
    const { db, tenantId } = await restorePlan();
    const now = Math.floor(Date.now() / 1000);
    const id = "in" + "a1".repeat(16);
    await db
      .prepare(
        `INSERT INTO invoices (id, number, tenant_id, source, source_id, razorpay_payment_id, subtotal_paise, cgst_paise, sgst_paise, igst_paise, total_paise,
                               seller_gstin, buyer_name, buyer_gstin, buyer_address, place_of_supply, lines_json, issued_at)
         VALUES (?, 'LK/99-00/000001', ?, 'payment', 'pdoc', 'pay_doc', 199900, 17991, 17991, 0, 235882, '21CWZPB0039H2ZO', 'Greenwood <b>Trust</b>', NULL, NULL, '21', ?, ?)`
      )
      .bind(id, tenantId, JSON.stringify([{ description: "Lab Kiosk Standard", amount: 199900 }]), now)
      .run();
    const consolePath = `/api/billing/documents/invoice/${id}?tenant=greenwood`;

    // The console: the organization's own staff with settings, nobody else.
    const page = await call(consolePath, { cookie: orgSessionCookie });
    assert.equal(page.status, 200);
    const html = await page.text();
    assert.ok(html.includes("LK/99-00/000001") && html.includes("Greenwood &lt;b&gt;Trust&lt;/b&gt;") && html.includes("Rupees Two Thousand Three Hundred Fifty Eight and Eighty Two Paise Only"));
    const csp = page.headers.get("Content-Security-Policy") || "";
    const nonce = /script-src 'nonce-([^']+)'/.exec(csp)?.[1];
    assert.ok(nonce && html.includes(`<script nonce="${nonce}">`) && csp.includes("default-src 'none'") && csp.includes("frame-ancestors 'none'"));
    assert.equal(page.headers.get("Cache-Control"), "no-store");
    assert.ok(!/\son[a-z]+=/i.test(html), "no inline handlers");
    assert.ok([401, 403].includes((await call(consolePath)).status), "anonymous");
    assert.ok([403, 404].includes((await call(consolePath, { cookie: rivalSessionCookie })).status), "another organization");
    assert.equal((await call(`/api/billing/documents/proforma/${id}?tenant=greenwood`, { cookie: orgSessionCookie })).status, 404, "an invoice id is not a proforma");
    assert.equal((await call(`/api/billing/documents/receipt/${id}?tenant=greenwood`, { cookie: orgSessionCookie })).status, 404);

    // The private link: the token is the credential, and only its own document opens.
    const token = await createDocumentLink(db, tenantId, "invoice", id, now);
    const linked = await call(`/billing/document/${token}`);
    assert.equal(linked.status, 200);
    assert.equal(linked.headers.get("Referrer-Policy"), "no-referrer");
    assert.match(linked.headers.get("X-Robots-Tag") || "", /noindex/);
    assert.ok((await linked.text()).includes("LK/99-00/000001"));
    assert.equal((await call(`/billing/document/${"0".repeat(64)}`)).status, 404);
    assert.equal((await call(`/billing/document/${token.slice(1)}`)).status, 404);
    await db.prepare("UPDATE document_links SET expires_at = ? WHERE tenant_id = ?").bind(now - 1, tenantId).run();
    assert.equal((await call(`/billing/document/${token}`)).status, 404, "an expired link opens nothing");

    // The overview lists proformas beside invoices.
    const overview = await callJson("/api/billing?tenant=greenwood", { cookie: orgSessionCookie });
    assert.ok(Array.isArray(overview.data.proformas));
    assert.ok(overview.data.invoices.some((i: any) => i.id === id));

    // GSTR-1 is the platform's.
    assert.ok([401, 403].includes((await call("/api/super/billing/gstr1?month=2026-11&section=b2b")).status));
    assert.equal((await call("/api/super/billing/gstr1?month=2026-11&section=b2b", { cookie: orgSessionCookie })).status, 403);
    const admin = await superCookie();
    assert.equal((await call("/api/super/billing/gstr1?month=2026-13&section=b2b", { cookie: admin })).status, 400);
    assert.equal((await call("/api/super/billing/gstr1?month=2026-11&section=exports", { cookie: admin })).status, 400);
    const istMonth = new Date((now + 19_800) * 1000).toISOString().slice(0, 7);
    const csv = await call(`/api/super/billing/gstr1?month=${istMonth}&section=b2cs`, { cookie: admin });
    assert.equal(csv.status, 200);
    assert.match(csv.headers.get("Content-Type") || "", /^text\/csv/);
    assert.match(csv.headers.get("Content-Disposition") || "", new RegExp(`attachment; filename="gstr1-${istMonth}-b2cs.csv"`));
    assert.ok((await csv.text()).includes("OE,21-Odisha,,18,1999.00,0.00,"));

    await db.prepare("DELETE FROM document_links WHERE tenant_id = ?").bind(tenantId).run();
    await db.prepare("DELETE FROM invoices WHERE id = ?").bind(id).run();
    await restorePlan();
  });

  test("An education application proves the institution's address with a code; the platform reads the certificate and decides", async () => {
    const { db, tenantId } = await restorePlan();
    await updateTenant(db, tenantId, { workstation_limit: PRICING.freeWorkstations });
    const pdf = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37, 0x0a, 0x25, 0x25, 0x45, 0x4f, 0x46]);
    const apply = async (fields: Record<string, string>, file: { bytes: Uint8Array; type: string; name: string } | null, cookie = orgSessionCookie) => {
      const form = new FormData();
      for (const [k, v] of Object.entries({
        institution: "Greenwood Academy",
        board: "CBSE",
        affiliationNumber: "1530123",
        website: "https://www.greenwoodacademy.in",
        email: "office@greenwoodacademy.in",
        ...fields
      })) form.set(k, v);
      if (file) form.set("certificate", new File([file.bytes], file.name, { type: file.type }));
      const res = await worker.fetch(new Request(`${BASE}/api/plan/education?tenant=greenwood`, { method: "POST", body: form, headers: { Cookie: cookie } }), mockEnv);
      return { res, data: (await res.json()) as any };
    };
    const cert = { bytes: pdf, type: "application/pdf", name: "affiliation.pdf" };
    for (const [fields, file, pattern] of [
      [{ email: "principal@gmail.com" }, cert, /own domain/],
      [{ email: "office@other.example" }, cert, /own domain/],
      [{ website: "not a site" }, cert, /website/],
      [{ affiliationNumber: "" }, cert, /affiliation/],
      [{}, null, /certificate/],
      [{}, { bytes: new Uint8Array([1, 2, 3, 4]), type: "application/pdf", name: "fake.pdf" }, /not a real PDF/],
      [{}, { bytes: pdf, type: "text/html", name: "x.html" }, /PDF, JPEG or PNG/]
    ] as const) {
      const { res, data } = await apply(fields as Record<string, string>, file as any);
      assert.equal(res.status, 400, JSON.stringify(fields));
      assert.match(data.error, pattern);
    }

    const sent = await apply({}, cert);
    assert.equal(sent.res.status, 200, JSON.stringify(sent.data));
    assert.equal(sent.data.application.status, "verifying");
    const code = /(\d{6}) is the code/.exec(lastMailTo("office@greenwoodacademy.in").text)![1];
    const verify = (body: Record<string, unknown>) => callJson("/api/plan/education/verify?tenant=greenwood", { ...json(body), cookie: orgSessionCookie });
    const wrong = await verify({ id: sent.data.application.id, code: code === "000000" ? "111111" : "000000" });
    assert.equal(wrong.res.status, 400);
    const confirmed = await verify({ id: sent.data.application.id, code });
    assert.equal(confirmed.res.status, 200, JSON.stringify(confirmed.data));
    assert.equal(confirmed.data.application.status, "pending");
    assert.equal((await verify({ id: sent.data.application.id, code })).res.status, 409, "a code works once");
    assert.equal((await apply({}, cert)).res.status, 409, "one application waits at a time");

    const id = sent.data.application.id as string;
    assert.equal((await call("/api/super/education", { cookie: orgSessionCookie })).status, 403);
    const list = await callJson("/api/super/education", { cookie: superSessionCookie });
    const row = (list.data.applications as any[]).find((a) => a.id === id);
    assert.ok(row && row.status === "pending" && row.organization === "Greenwood Holdings" && row.hasCertificate);
    const tasks = await (await call("/super/tasks", { cookie: superSessionCookie })).text();
    assert.match(tasks, /id="pane-education"/);
    assert.match(tasks, /data-action="tab-education"[\s\S]*?>1</, "the waiting application is counted");

    const file = await call(`/api/super/education/${id}/certificate`, { cookie: superSessionCookie });
    assert.equal(file.status, 200);
    assert.equal(file.headers.get("content-type"), "application/pdf");
    assert.match(file.headers.get("content-security-policy") || "", /^sandbox/);
    assert.deepEqual(new Uint8Array(await file.arrayBuffer()), pdf);
    assert.equal((await call(`/api/super/education/${id}/certificate`, { cookie: orgSessionCookie })).status, 403);

    const decide = (body: Record<string, unknown>, cookie = superSessionCookie) => callJson("/api/super/education/decide", { ...json(body), cookie });
    assert.equal((await decide({ id, decision: "approve" }, orgSessionCookie)).res.status, 403);
    assert.equal((await decide({ id, decision: "reject" })).res.status, 400, "a rejection says why");
    const approved = await decide({ id, decision: "approve" });
    assert.equal(approved.res.status, 200, JSON.stringify(approved.data));
    const tenant = (await findTenantBySubdomain(db, "greenwood"))!;
    assert.equal(tenant.license_plan, "education");
    assert.equal(Number(tenant.workstation_limit), PRICING.educationWorkstations);
    const days = (Number(tenant.license_expires_at) - Math.floor(Date.now() / 1000)) / 86_400;
    assert.ok(days > 364.99 && days <= 365);
    assert.ok(localOutbox().some((m) => m.subject === "Your Education plan is approved"), "the owner is emailed");
    assert.equal((await decide({ id, decision: "reject", reason: "Too late now" })).res.status, 409);

    const { data: logs } = await callJson("/api/audit-logs?tenant=greenwood", { cookie: orgSessionCookie });
    for (const action of ["plan.education_apply", "plan.education_submit", "plan.education_approve"]) {
      assert.ok((logs.logs as any[]).some((l) => l.action === action), action);
    }
    await db.prepare("DELETE FROM education_applications WHERE tenant_id = ?").bind(tenantId).run();
    await restorePlan();
  });

  test("Plan & billing opens Razorpay's checkout in the page, prefilled, and can discard an unpaid checkout", async () => {
    await restorePlan();
    const env: Env = { ...mockEnv, RAZORPAY_KEY_ID: "rzp_test_key", RAZORPAY_KEY_SECRET: "key-secret", RAZORPAY_WEBHOOK_SECRET: "hook-secret" };
    const send = (path: string, init: RequestInit & { cookie?: string } = {}) => worker.fetch(request(path, init), env);

    const page = await send("/admin/plan?tenant=greenwood", { cookie: orgSessionCookie });
    assert.equal(page.status, 200);
    const csp = page.headers.get("Content-Security-Policy") ?? "";
    assert.match(csp, /script-src [^;]*https:\/\/checkout\.razorpay\.com/);
    assert.match(csp, /frame-src [^;]*https:\/\/api\.razorpay\.com/);
    assert.match(page.headers.get("Permissions-Policy") ?? "", /payment=\(self "https:\/\/api\.razorpay\.com"\)/);
    const html = await page.text();
    assert.match(html, /subscription_id: razorpayId/);
    assert.match(html, /id="plan-cancel-note"/);
    // Without Razorpay keys, and on every other page, none of Razorpay is allowed.
    const plain = await call("/admin/plan?tenant=greenwood", { cookie: orgSessionCookie });
    assert.doesNotMatch(plain.headers.get("Content-Security-Policy") ?? "", /razorpay/);
    const settings = await send("/admin/settings?tenant=greenwood", { cookie: orgSessionCookie });
    assert.doesNotMatch(settings.headers.get("Content-Security-Policy") ?? "", /razorpay/);

    const bill = (await (await send("/api/billing?tenant=greenwood", { cookie: orgSessionCookie })).json()) as any;
    assert.equal(bill.checkout.key, "rzp_test_key");
    assert.match(bill.checkout.email, /@/);
    assert.ok(bill.checkout.contact === null || /^\+\d+$/.test(bill.checkout.contact));
    assert.equal((await callJson("/api/billing?tenant=greenwood", { cookie: orgSessionCookie })).data.checkout, null, "no keys, no checkout");

    // Nothing open: discarding is a no-op; the audit log says it was asked.
    const discard = await send("/api/billing/discard?tenant=greenwood", { ...json({}), cookie: orgSessionCookie });
    assert.equal(discard.status, 200);
    assert.equal((await send("/api/billing/discard?tenant=greenwood", { ...json({}), cookie: orgSessionCookie, headers: { Origin: "https://evil.example" } })).status, 403);
  });

  test("A subscription is paid through a Razorpay link: the signed return or webhook extends the plan once", async () => {
    const { db, tenantId } = await restorePlan();
    const env: Env = { ...mockEnv, RAZORPAY_KEY_ID: "rzp_test_key", RAZORPAY_KEY_SECRET: "key-secret", RAZORPAY_WEBHOOK_SECRET: "hook-secret" };
    const send = (path: string, init: RequestInit & { cookie?: string } = {}) => worker.fetch(request(path, init), env);

    const off = await callJson("/api/plan/checkout?tenant=greenwood", { ...json({ period: "month" }), cookie: orgSessionCookie });
    assert.equal(off.res.status, 503);
    assert.equal(off.data.contactSales, true, "without keys, sales");

    const created: any[] = [];
    const realFetch = globalThis.fetch;
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input instanceof Request ? input.url : input);
      assert.equal(url, "https://api.razorpay.com/v1/payment_links");
      assert.equal(new Headers(init?.headers).get("authorization"), `Basic ${btoa("rzp_test_key:key-secret")}`);
      const body = JSON.parse(String(init?.body));
      created.push(body);
      return new Response(JSON.stringify({ id: `plink_${created.length}`, short_url: `https://rzp.io/i/${created.length}`, status: "created" }), { status: 200 });
    }) as typeof fetch;
    try {
      for (const body of [{ period: "week" }, { period: "month", extraWorkstations: -1 }, { period: "month", extraWorkstations: 1.5 }, { period: "year", extraWorkstations: 156 }]) {
        const res = await send("/api/plan/checkout?tenant=greenwood", { ...json(body), cookie: orgSessionCookie });
        assert.equal(res.status, 400, JSON.stringify(body));
      }
      const monthly = (await (await send("/api/plan/checkout?tenant=greenwood", { ...json({ period: "month", extraWorkstations: 5 }), cookie: orgSessionCookie })).json()) as any;
      assert.equal(monthly.url, "https://rzp.io/i/1");
      assert.equal(created[0].amount, quote("month", 5).total, "the price is worked out on the server");
      assert.equal(created[0].currency, "INR");
      assert.equal(created[0].callback_url, "https://labkiosk.org/api/billing/return");
      assert.equal(created[0].callback_method, "get");
      const reference = created[0].reference_id as string;
      assert.ok(reference.length <= 40);

      const returned = (q: Record<string, string>) =>
        send(`/api/billing/return?${new URLSearchParams(q).toString()}`, { redirect: "manual" });
      const params = { razorpay_payment_id: "pay_1", razorpay_payment_link_id: "plink_1", razorpay_payment_link_reference_id: reference, razorpay_payment_link_status: "paid" };
      const forged = await returned({ ...params, razorpay_signature: "0".repeat(64) });
      assert.equal(forged.status, 302);
      assert.match(forged.headers.get("location") || "", /payment=unverified/);
      assert.equal((await findTenantBySubdomain(db, "greenwood"))!.license_plan ?? null, null, "a forged return pays nothing");

      const signature = hmac("key-secret", `plink_1|${reference}|paid|pay_1`);
      const paid = await returned({ ...params, razorpay_signature: signature });
      assert.equal(paid.status, 302);
      assert.equal(paid.headers.get("location"), "https://greenwood.labkiosk.org/admin/plan?payment=paid");
      let tenant = (await findTenantBySubdomain(db, "greenwood"))!;
      assert.equal(tenant.license_plan, "subscriber");
      assert.equal(Number(tenant.workstation_limit), PRICING.includedWorkstations + 5);
      const firstEnd = Number(tenant.license_expires_at);
      assert.ok(firstEnd - Date.now() / 1000 > 27 * 86_400 && firstEnd - Date.now() / 1000 < 32 * 86_400, "about a month");
      await returned({ ...params, razorpay_signature: signature });
      assert.equal(Number((await findTenantBySubdomain(db, "greenwood"))!.license_expires_at), firstEnd, "a repeated return pays once");

      // A year more, through the webhook, from the end of the month already paid.
      await (await send("/api/plan/checkout?tenant=greenwood", { ...json({ period: "year" }), cookie: orgSessionCookie })).json();
      const yearRef = created[1].reference_id as string;
      const event = JSON.stringify({
        event: "payment_link.paid",
        payload: { payment_link: { entity: { id: "plink_2", reference_id: yearRef, status: "paid" } }, payment: { entity: { id: "pay_2" } } }
      });
      const hook = (body: string, signature: string) =>
        send("/api/billing/razorpay/webhook", { method: "POST", body, headers: { "X-Razorpay-Signature": signature } });
      assert.equal((await hook(event, hmac("wrong", event))).status, 401);
      assert.equal((await hook(event, hmac("hook-secret", event))).status, 200);
      tenant = (await findTenantBySubdomain(db, "greenwood"))!;
      assert.equal(Number(tenant.license_expires_at), periodEnd(firstEnd, "year"), "extended from the end of the paid month");
      assert.equal(Number(tenant.workstation_limit), PRICING.includedWorkstations);
      assert.equal((await hook(event, hmac("hook-secret", event))).status, 200);
      assert.equal(Number((await findTenantBySubdomain(db, "greenwood"))!.license_expires_at), periodEnd(firstEnd, "year"), "a redelivered webhook pays once");
      const other = JSON.stringify({ event: "payment.failed", payload: {} });
      assert.equal((await hook(other, hmac("hook-secret", other))).status, 200, "other events are acknowledged");

      const plan = (await (await send("/api/plan?tenant=greenwood", { cookie: orgSessionCookie })).json()) as any;
      assert.equal(plan.online, true);
      assert.equal(plan.payments.length, 2);
      assert.equal(plan.payments[0].paymentId, "pay_2");
    } finally {
      globalThis.fetch = realFetch;
    }
    await db.prepare("DELETE FROM payments WHERE tenant_id = ?").bind(tenantId).run();
    await restorePlan();
  });
  test("A Custom plan is asked for, priced by a super admin with a payment link, and applied when paid", async () => {
    const { db, tenantId } = await restorePlan();
    const env: Env = { ...mockEnv, RAZORPAY_KEY_ID: "rzp_test_key", RAZORPAY_KEY_SECRET: "key-secret", RAZORPAY_WEBHOOK_SECRET: "hook-secret" };
    const send = async (path: string, body: unknown, cookie: string) => {
      const res = await worker.fetch(request(path, { ...json(body), cookie }), env);
      return { res, data: (await res.json()) as any };
    };
    const ask = (body: unknown, cookie = orgSessionCookie) => send("/api/plan/custom?tenant=greenwood", body, cookie);

    assert.equal((await ask({ workstations: 0, period: "year" })).res.status, 400, "at least one workstation");
    assert.equal((await ask({ workstations: 300, remoteSeats: 301, period: "year" })).res.status, 400, "no more seats than workstations");
    assert.equal((await ask({ workstations: 300, period: "week" })).res.status, 400);
    assert.equal((await callJson("/api/super/custom-plans", { cookie: orgSessionCookie })).res.status, 403, "only the platform sees every request");
    const asked = await ask({ workstations: 300, remoteSeats: 20, staff: 50, period: "year", notes: "Three campuses" });
    assert.equal(asked.res.status, 200, JSON.stringify(asked.data));
    assert.equal(asked.data.request.status, "open");
    assert.equal((await ask({ workstations: 300, period: "year" })).res.status, 409, "one open request at a time");
    assert.ok(localOutbox().some((m) => m.subject === "We received your Custom plan request"), "the requester gets a receipt");
    const id = asked.data.request.id as string;

    const list = await callJson("/api/super/custom-plans", { cookie: superSessionCookie });
    assert.equal(list.res.status, 200);
    assert.ok((list.data.requests as any[]).some((r) => r.id === id && r.organization && r.notes === "Three campuses"));

    const approve = (body: Record<string, unknown>) => send("/api/super/custom-plans/approve", { id, ...body }, superSessionCookie);
    assert.equal((await send("/api/super/custom-plans/approve", { id, price: 100000 }, orgSessionCookie)).res.status, 403);
    const created: any[] = [];
    const realFetch = globalThis.fetch;
    let failNext = true;
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      assert.equal(String(input instanceof Request ? input.url : input), "https://api.razorpay.com/v1/payment_links");
      if (failNext) {
        failNext = false;
        return new Response(JSON.stringify({ error: { description: "Amount exceeds maximum" } }), { status: 400 });
      }
      created.push(JSON.parse(String(init?.body)));
      return new Response(JSON.stringify({ id: "plink_custom", short_url: "https://rzp.io/i/custom", status: "created" }), { status: 200 });
    }) as typeof fetch;
    try {
      assert.equal((await approve({ price: 0 })).res.status, 400, "a price is needed");
      assert.equal((await approve({ price: 100000, validDays: 31 })).res.status, 400);
      const failed = await approve({ price: 100000 });
      assert.equal(failed.res.status, 502);
      assert.match(failed.data.error, /Amount exceeds maximum/);
      assert.equal((await db.prepare("SELECT status FROM custom_plan_requests WHERE id = ?").bind(id).first<any>()).status, "open", "a failed link leaves the request waiting");

      const sent = await approve({ price: 100000, workstations: 320, validDays: 10, note: "Includes onboarding" });
      assert.equal(sent.res.status, 200, JSON.stringify(sent.data));
      assert.equal(sent.data.url, "https://rzp.io/i/custom");
      assert.equal(created[0].amount, 100000 * 100 + Math.round(100000 * 100 * gstPercentFor(env) / 100), "the price set, with GST");
      assert.equal(created[0].notify.email, false, "Lab Kiosk's own email carries the link");
      assert.match(created[0].description, /Custom plan/);
      assert.ok(localOutbox().some((m) => m.subject === "Your Custom plan: payment link" && /(^|\s)https:\/\/rzp\.io\/i\/custom(\s|$)/.test(m.text)), "the owner is emailed the link");
      assert.equal((await approve({ price: 1 })).res.status, 409, "decided once");
      const mine = await callJson("/api/plan/custom?tenant=greenwood", { cookie: orgSessionCookie });
      assert.equal(mine.data.request.status, "sent");
      assert.equal(mine.data.request.workstations, 320, "the terms the platform set");

      const reference = created[0].reference_id as string;
      const event = JSON.stringify({
        event: "payment_link.paid",
        payload: { payment_link: { entity: { id: "plink_custom", reference_id: reference, status: "paid" } }, payment: { entity: { id: "pay_custom" } } }
      });
      const hook = () =>
        worker.fetch(request("/api/billing/razorpay/webhook", { method: "POST", body: event, headers: { "X-Razorpay-Signature": hmac("hook-secret", event) } }), env);
      assert.equal((await hook()).status, 200);
      const tenant = (await findTenantBySubdomain(db, "greenwood"))!;
      assert.equal(tenant.license_plan, "commercial");
      assert.equal(Number(tenant.workstation_limit), 320);
      assert.equal(Number(tenant.staff_limit), 50);
      assert.equal(Number(tenant.remote_seats_paid), 20);
      const ends = Number(tenant.license_expires_at);
      assert.equal(ends, periodEnd(Number((await db.prepare("SELECT paid_at FROM payments WHERE id = ?").bind(reference).first<any>()).paid_at), "year"));
      assert.equal(entitlement(tenant, Math.floor(Date.now() / 1000)).kind, "custom");
      assert.equal((await db.prepare("SELECT status FROM custom_plan_requests WHERE id = ?").bind(id).first<any>()).status, "paid");
      const invoice = await db.prepare("SELECT subtotal_paise FROM invoices WHERE tenant_id = ? AND source_id = ?").bind(tenantId, reference).first<any>();
      assert.equal(Number(invoice?.subtotal_paise), 100000 * 100, "an invoice for the price");
      assert.equal((await hook()).status, 200);
      assert.equal(Number((await findTenantBySubdomain(db, "greenwood"))!.license_expires_at), ends, "a redelivered webhook applies the plan once");
    } finally {
      globalThis.fetch = realFetch;
    }

    // A new request after it was paid; declining one needs a reason.
    const again = await ask({ workstations: 400, period: "month" });
    assert.equal(again.res.status, 200);
    const decline = (body: Record<string, unknown>) => send("/api/super/custom-plans/decline", { id: again.data.request.id, ...body }, superSessionCookie);
    assert.equal((await decline({})).res.status, 400);
    assert.equal((await decline({ reason: "Not at this size yet" })).res.status, 200);
    const declined = await callJson("/api/plan/custom?tenant=greenwood", { cookie: orgSessionCookie });
    assert.equal(declined.data.request.status, "declined");
    assert.equal(declined.data.request.decisionNote, "Not at this size yet");

    const { data: logs } = await callJson("/api/audit-logs?tenant=greenwood", { cookie: orgSessionCookie });
    for (const action of ["plan.custom_request", "plan.custom_approve", "plan.paid", "plan.custom_decline"]) {
      assert.ok((logs.logs as any[]).some((l) => l.action === action), action);
    }
    await db.prepare("DELETE FROM custom_plan_requests WHERE tenant_id = ?").bind(tenantId).run();
    await db.prepare("DELETE FROM invoices WHERE tenant_id = ? AND source_id = ?").bind(tenantId, created[0]?.reference_id ?? "").run();
    await db.prepare("DELETE FROM payments WHERE tenant_id = ?").bind(tenantId).run();
    await updateTenant(db, tenantId, { staff_limit: null, remote_seats_paid: 0 });
    await restorePlan();
  });
  test("The Razorpay relay forwards only signed, fresh payment-link calls, and passes Razorpay's answer back", async () => {
    const secret = "r".repeat(40);
    const body = JSON.stringify({ amount: 235882 });
    const now = 1_800_000_000;
    const forwarded: { url: string; init: RequestInit }[] = [];
    const razorpay = (async (url: string, init: RequestInit) => {
      forwarded.push({ url, init });
      return new Response(JSON.stringify({ id: "plink_x", short_url: "https://rzp.io/i/x" }), { status: 200, headers: { "content-type": "application/json; charset=utf-8" } });
    }) as unknown as typeof fetch;
    const signed = (over: Partial<Parameters<typeof handleRelay>[0]> = {}, ts = String(now)) =>
      handleRelay({
        method: "POST",
        path: "/v1/payment_links",
        headers: { "x-relay-timestamp": ts, "x-relay-signature": relaySignature(secret, ts, "POST", "/v1/payment_links", body), authorization: "Basic cnpwOnNlY3JldA==" },
        body,
        secret,
        nowSeconds: now,
        fetchImpl: razorpay,
        ...over
      });
    const realError = console.error;
    console.error = () => {};
    try {
      const ok = await signed();
      assert.equal(ok.status, 200);
      assert.equal(JSON.parse(ok.body).short_url, "https://rzp.io/i/x");
      assert.equal(forwarded.length, 1);
      assert.equal(forwarded[0].url, "https://api.razorpay.com/v1/payment_links");
      assert.equal((forwarded[0].init.headers as Record<string, string>).authorization, "Basic cnpwOnNlY3JldA==", "the Worker's own authorization goes through");
      assert.equal(forwarded[0].init.body, body);

      assert.equal((await signed({ path: "/v1/payments" })).status, 404, "only payment links");
      assert.equal((await signed({ method: "GET" })).status, 404);
      assert.equal((await signed({ body: body + " " })).status, 401, "a changed body breaks the signature");
      assert.equal((await signed({}, String(now - 301))).status, 401, "an old request is refused");
      assert.equal((await signed({ headers: { "x-relay-timestamp": String(now), "x-relay-signature": "zz", authorization: "Basic eA==" } })).status, 401);
      assert.equal((await signed({ headers: { "x-relay-timestamp": String(now), "x-relay-signature": relaySignature(secret, String(now), "POST", "/v1/payment_links", body) } })).status, 400, "no authorization");
      assert.equal((await signed({ secret: "short" })).status, 503, "a relay without a proper secret forwards nothing");
      assert.equal((await signed({ secret: secret + "\n" })).status, 200, "a stored secret's trailing newline is ignored");
      assert.equal(forwarded.length, 2, "only the two accepted calls were forwarded");
      const down = await signed({ fetchImpl: (async () => { throw new TypeError("network"); }) as unknown as typeof fetch });
      assert.equal(down.status, 502);
    } finally {
      console.error = realError;
    }

    assert.deepEqual(razorpayRoute({ ...mockEnv }), { kind: "direct" });
    assert.throws(() => razorpayRoute({ ...mockEnv, RAZORPAY_RELAY_URL: "https://relay.example.run.app" }), /both/);
    assert.throws(() => razorpayRoute({ ...mockEnv, RAZORPAY_RELAY_URL: "http://relay.example", RAZORPAY_RELAY_SECRET: secret }), /https/);
    assert.throws(() => razorpayRoute({ ...mockEnv, RAZORPAY_RELAY_URL: "https://relay.example", RAZORPAY_RELAY_SECRET: "short" }), /32/);
    assert.deepEqual(razorpayRoute({ ...mockEnv, RAZORPAY_RELAY_URL: "https://relay.example/fn/", RAZORPAY_RELAY_SECRET: secret }), { kind: "relay", url: "https://relay.example/fn", secret });
    assert.deepEqual(razorpayRoute({ ...mockEnv, RAZORPAY_RELAY_URL: "https://relay.example/fn", RAZORPAY_RELAY_SECRET: ` ${secret}\n` }), { kind: "relay", url: "https://relay.example/fn", secret }, "whitespace around the secret is ignored");
  });

  test("With the relay set, checkout creates the payment link through it, signed, and a half-set relay writes nothing", async () => {
    const { db, tenantId } = await restorePlan();
    const secret = "s".repeat(40);
    const env: Env = { ...mockEnv, RAZORPAY_KEY_ID: "rzp_test_key", RAZORPAY_KEY_SECRET: "key-secret", RAZORPAY_WEBHOOK_SECRET: "hook-secret", RAZORPAY_RELAY_URL: "https://asia-south1-labkiosk.cloudfunctions.net/razorpay-relay", RAZORPAY_RELAY_SECRET: secret };
    const checkout = (e: Env) => worker.fetch(request("/api/plan/checkout?tenant=greenwood", { ...json({ period: "year" }), cookie: orgSessionCookie }), e);
    const realFetch = globalThis.fetch;
    const realError = console.error;
    console.error = () => {};
    let razorpayCalls = 0;
    try {
      // The stub stands in for the relay itself, so the Worker's request is checked by the relay's own code.
      globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = new URL(String(input instanceof Request ? input.url : input));
        assert.equal(url.origin + url.pathname, "https://asia-south1-labkiosk.cloudfunctions.net/razorpay-relay/v1/payment_links");
        const headers: Record<string, string> = {};
        new Headers(init?.headers).forEach((v, k) => (headers[k] = v));
        const result = await handleRelay({
          method: String(init?.method),
          path: "/v1/payment_links",
          headers,
          body: String(init?.body),
          secret,
          nowSeconds: Math.floor(Date.now() / 1000),
          fetchImpl: (async () => (razorpayCalls++, new Response(JSON.stringify({ id: "plink_relay", short_url: "https://rzp.io/i/relay" }), { status: 200 }))) as unknown as typeof fetch
        });
        return new Response(result.body, { status: result.status, headers: result.headers });
      }) as typeof fetch;
      const res = await checkout(env);
      assert.equal(res.status, 200);
      assert.equal(((await res.json()) as any).url, "https://rzp.io/i/relay");
      assert.equal(razorpayCalls, 1, "the relay accepted the Worker's signature and forwarded once");

      globalThis.fetch = (async () => { throw new Error("must not be called"); }) as typeof fetch;
      const half = await checkout({ ...env, RAZORPAY_RELAY_SECRET: undefined });
      assert.equal(half.status, 502);
      assert.match(((await half.json()) as any).error, /RAZORPAY_RELAY_URL and RAZORPAY_RELAY_SECRET/);

      globalThis.fetch = (async () => { throw new TypeError("connection refused"); }) as typeof fetch;
      const down = await checkout(env);
      assert.equal(down.status, 502);
      assert.match(((await down.json()) as any).error, /could not be reached/);
      assert.equal(
        Number((await db.prepare("SELECT COUNT(*) AS n FROM payments WHERE tenant_id = ? AND link_id IS NULL").bind(tenantId).first<{ n: number }>())!.n),
        0,
        "no payment is left behind without a link"
      );
    } finally {
      globalThis.fetch = realFetch;
      console.error = realError;
    }
    await db.prepare("DELETE FROM payments WHERE tenant_id = ?").bind(tenantId).run();
    await restorePlan();
  });

  test("A Razorpay call Cloudflare could not complete TLS for is sent once more, and a second failure names the edge that answered", async () => {
    const { db, tenantId } = await restorePlan();
    const env: Env = { ...mockEnv, RAZORPAY_KEY_ID: "rzp_test_key", RAZORPAY_KEY_SECRET: "key-secret", RAZORPAY_WEBHOOK_SECRET: "hook-secret" };
    const checkout = () =>
      worker.fetch(request("/api/plan/checkout?tenant=greenwood", { ...json({ period: "month" }), cookie: orgSessionCookie }), env);
    const edgeFailure = () => new Response("<html>525</html>", { status: 525, headers: { server: "cloudflare", "cf-ray": "a54c-MAA" } });
    const realFetch = globalThis.fetch;
    const realError = console.error;
    let calls = 0;
    console.error = () => {};
    try {
      globalThis.fetch = (async () => (++calls === 1 ? edgeFailure() : new Response(JSON.stringify({ id: "plink_r", short_url: "https://rzp.io/i/r" }), { status: 200 }))) as typeof fetch;
      const retried = await checkout();
      assert.equal(retried.status, 200);
      assert.equal(((await retried.json()) as any).url, "https://rzp.io/i/r");
      assert.equal(calls, 2, "one more try after a 525");

      calls = 0;
      globalThis.fetch = (async () => (++calls, edgeFailure())) as typeof fetch;
      const failed = await checkout();
      assert.equal(failed.status, 502);
      assert.equal(calls, 2, "only one more try");
      assert.match(((await failed.json()) as any).error, /HTTP 525 \(server cloudflare, ray a54c-MAA\)/);

      calls = 0;
      globalThis.fetch = (async () => (++calls, new Response(JSON.stringify({ error: { description: "Authentication failed" } }), { status: 401 }))) as typeof fetch;
      const refused = await checkout();
      assert.equal(calls, 1, "an answer from Razorpay itself is not retried");
      assert.match(((await refused.json()) as any).error, /Authentication failed/);
      assert.equal(
        Number((await db.prepare("SELECT COUNT(*) AS n FROM payments WHERE tenant_id = ? AND link_id IS NULL").bind(tenantId).first<{ n: number }>())!.n),
        0,
        "a failed link leaves no payment behind"
      );
    } finally {
      globalThis.fetch = realFetch;
      console.error = realError;
    }
    await db.prepare("DELETE FROM payments WHERE tenant_id = ?").bind(tenantId).run();
    await restorePlan();
  });
});

/**
 * `SCHEMA_SQL` in db.ts builds the in-memory database the tests and `wrangler
 * dev` run against; `migrations/` is what a deployed D1 actually has. They are
 * two hand-maintained copies of one schema, so they drift silently unless
 * something compares them -- and a drifted adapter makes the whole suite test a
 * shape production does not have.
 */
describe("Schema sources agree", () => {
  const readMigrations = () => {
    // String paths, not URL objects: this project's `URL` is the Workers one,
    // which is not assignable to the `URL` node:fs expects.
    const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "migrations");
    return fs
      .readdirSync(dir)
      .filter((f) => f.endsWith(".sql"))
      .sort()
      .map((f) => fs.readFileSync(path.join(dir, f), "utf8"))
      .join("\n");
  };

  /** Every table and its column names, as declared by a bundle of SQL. */
  function tableColumns(sql: string): Map<string, Set<string>> {
    const stripped = sql.replace(/--[^\n]*/g, "");
    const tables = new Map<string, Set<string>>();

    const createRe = /CREATE TABLE IF NOT EXISTS\s+(\w+)\s*\(([\s\S]*?)\n\s*\);/g;
    for (const [, name, bodyText] of stripped.matchAll(createRe)) {
      const columns = new Set<string>();
      let depth = 0;
      let current = "";
      for (const ch of bodyText) {
        if (ch === "(") depth++;
        if (ch === ")") depth--;
        if (ch === "," && depth === 0) {
          columns.add(current.trim().split(/\s+/)[0]);
          current = "";
        } else {
          current += ch;
        }
      }
      if (current.trim()) columns.add(current.trim().split(/\s+/)[0]);
      // Table-level constraints are not columns.
      for (const keyword of ["UNIQUE", "PRIMARY", "FOREIGN", "CHECK", "CONSTRAINT"]) {
        columns.delete(keyword);
      }
      tables.set(name, columns);
    }

    // Columns added by a later migration belong to the table too.
    const alterRe = /ALTER TABLE\s+(\w+)\s+ADD COLUMN\s+(\w+)/g;
    for (const [, table, column] of stripped.matchAll(alterRe)) {
      tables.get(table)?.add(column);
    }
    // ...and columns or tables a later migration retired do not (0014). A plain
    // DROP TABLE is part of 0011's rebuild, which recreates the table at once.
    const dropColumnRe = /ALTER TABLE\s+(\w+)\s+DROP COLUMN\s+(\w+)/g;
    for (const [, table, column] of stripped.matchAll(dropColumnRe)) {
      tables.get(table)?.delete(column);
    }
    const dropTableRe = /DROP TABLE IF EXISTS\s+(\w+)/g;
    for (const [, table] of stripped.matchAll(dropTableRe)) {
      tables.delete(table);
    }

    return tables;
  }

  test("db.ts SCHEMA_SQL declares the same tables and columns as migrations/", () => {
    const fromMigrations = tableColumns(readMigrations());
    const fromAdapter = tableColumns(SCHEMA_SQL);

    assert.deepEqual(
      [...fromAdapter.keys()].sort(),
      [...fromMigrations.keys()].sort(),
      "SCHEMA_SQL and migrations/ declare different tables"
    );

    for (const [table, migrationColumns] of fromMigrations) {
      assert.deepEqual(
        [...(fromAdapter.get(table) ?? [])].sort(),
        [...migrationColumns].sort(),
        `Columns of "${table}" differ between SCHEMA_SQL and migrations/`
      );
    }
  });

  // ---------------------------------------------------- the real engine

  const migrationDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "migrations");
  const migrationFiles = () => fs.readdirSync(migrationDir).filter((f) => f.endsWith(".sql")).sort();

  /**
   * Apply migrations the way D1 does: foreign keys enforced, each file as one
   * unit (so defer_foreign_keys lasts for exactly that file).
   */
  function migratedDb(upTo?: string): DatabaseSync {
    const db = new DatabaseSync(":memory:");
    db.exec("PRAGMA foreign_keys = ON;");
    for (const f of migrationFiles()) {
      if (upTo && f >= upTo) break;
      db.exec("BEGIN;");
      db.exec(fs.readFileSync(path.join(migrationDir, f), "utf8"));
      db.exec("COMMIT;");
    }
    return db;
  }

  /** Everything SQLite knows about a table that a column-name comparison misses. */
  function describeSchema(db: DatabaseSync): Record<string, unknown> {
    const out: Record<string, unknown> = {};
    const tables = db
      .prepare("SELECT name, sql FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE 'd1_%'")
      .all() as { name: string; sql: string }[];
    for (const { name, sql } of tables) {
      out[name] = {
        columns: (db.prepare(`PRAGMA table_info(${name})`).all() as any[])
          .map((c) => `${c.name} ${c.type} notnull=${c.notnull} default=${c.dflt_value} pk=${c.pk}`)
          .sort(),
        foreignKeys: (db.prepare(`PRAGMA foreign_key_list(${name})`).all() as any[])
          .map((k) => `${k.from}->${k.table}.${k.to} ${k.on_delete}`)
          .sort(),
        indexes: (db.prepare(`PRAGMA index_list(${name})`).all() as any[])
          .filter((i) => i.origin === "c")
          .map((i) => `${i.name}${i.unique ? " UNIQUE" : ""}`)
          .sort(),
        checks: [...sql.matchAll(/CHECK\s*\(([^()]*(?:\([^()]*\))?[^()]*)\)/g)].map((m) => m[1].replace(/\s+/g, " ")).sort()
      };
    }
    return out;
  }

  test("SCHEMA_SQL builds exactly the schema migrations/ builds: types, defaults, keys, indexes and CHECKs", () => {
    // The column-name test above could not see that SCHEMA_SQL had made
    // idx_tenants_custom_domain non-unique while production had it UNIQUE.
    const fromSchema = new DatabaseSync(":memory:");
    fromSchema.exec(SCHEMA_SQL);
    assert.deepEqual(describeSchema(fromSchema), describeSchema(migratedDb()));
  });

  /** Just enough of D1 for assertSchemaCurrent(), over a real SQLite database. */
  function asD1(db: DatabaseSync): D1Database {
    const statement = (sql: string) => ({
      sql,
      bind: () => statement(sql),
      run: async () => { db.prepare(sql).all(); return { success: true, results: [], meta: {} }; },
      first: async () => (db.prepare(sql).get() as unknown) ?? null
    });
    return {
      prepare: statement,
      batch: async (statements: { sql: string }[]) =>
        statements.map(({ sql }) => ({ success: true, results: db.prepare(sql).all(), meta: {} }))
    } as unknown as D1Database;
  }

  test("The schema check is one round trip to the database", async () => {
    const real = asD1(migratedDb());
    let batches = 0;
    let singleStatements = 0;
    const counted = {
      prepare: (sql: string) => {
        const statement = real.prepare(sql);
        return new Proxy(statement, {
          get(target, property, receiver) {
            if (property === "run" || property === "first" || property === "all") singleStatements++;
            return Reflect.get(target, property, receiver);
          }
        });
      },
      batch: (statements: D1PreparedStatement[]) => {
        batches++;
        return real.batch(statements);
      }
    } as unknown as D1Database;
    await assertSchemaCurrent(counted);
    assert.equal(batches, 1);
    assert.equal(singleStatements, 0);
  });

  test("A worker refuses a database that has not had 0011 or 0012 applied, and accepts one that has", async () => {
    await assert.rejects(assertSchemaCurrent(asD1(migratedDb("0011"))), /missing the current schema/);
    await assert.rejects(assertSchemaCurrent(asD1(migratedDb("0012"))), /missing the current schema/);
    // 0015 adds the boot report columns; a Worker that writes them must refuse a database without them.
    await assert.rejects(assertSchemaCurrent(asD1(migratedDb("0015"))), /missing the current schema/);
    await assert.rejects(assertSchemaCurrent(asD1(migratedDb("0016"))), /missing the current schema/);
    await assert.rejects(assertSchemaCurrent(asD1(migratedDb("0017"))), /missing the current schema/);
    await assert.rejects(assertSchemaCurrent(asD1(migratedDb("0018"))), /missing the current schema/);
    await assert.rejects(assertSchemaCurrent(asD1(migratedDb("0019"))), /missing the current schema/);
    await assert.rejects(assertSchemaCurrent(asD1(migratedDb("0032"))), /missing the current schema/);
    await assert.rejects(assertSchemaCurrent(asD1(migratedDb("0033"))), /missing the current schema/);
    await assert.rejects(assertSchemaCurrent(asD1(migratedDb("0034"))), /missing the current schema/);
    await assert.rejects(assertSchemaCurrent(asD1(migratedDb("0035"))), /missing the current schema/);
    await assert.rejects(assertSchemaCurrent(asD1(migratedDb("0036"))), /missing the current schema/);
    await assert.rejects(assertSchemaCurrent(asD1(migratedDb("0044"))), /missing the current schema/);
    // 0046: single sign-on settings and the sign-ins in flight.
    await assert.rejects(assertSchemaCurrent(asD1(migratedDb("0046"))), /missing the current schema/);
    await assert.rejects(assertSchemaCurrent(asD1(migratedDb("0045"))), /missing the current schema/);
    await assert.rejects(assertSchemaCurrent(asD1(migratedDb("0047"))), /missing the current schema/);
    await assert.rejects(assertSchemaCurrent(asD1(migratedDb("0048"))), /missing the current schema/);
    await assertSchemaCurrent(asD1(migratedDb()));
  });

  test("0033 gives organizations already using Remote Control five seats, and new approvals one", () => {
    const db = migratedDb("0033");
    db.exec(`
      INSERT INTO users (id, email, password_hash, salt, role, name, created_at) VALUES ('u1', 'a@example.com', 'h', 's', 'org_admin', 'A', 1);
      INSERT INTO tenants (id, user_id, name, subdomain, status, remote_control_status, created_at, updated_at) VALUES ('on', 'u1', 'On', 'on', 'active', 'approved', 1, 1);
      INSERT INTO tenants (id, user_id, name, subdomain, status, remote_control_status, created_at, updated_at) VALUES ('off', 'u1', 'Off', 'off', 'active', 'none', 1, 1);
    `);
    db.exec("BEGIN;");
    db.exec(fs.readFileSync(path.join(migrationDir, "0033_remote_control_seats.sql"), "utf8"));
    db.exec("COMMIT;");
    const seats = (id: string) => (db.prepare("SELECT remote_control_seats AS n, remote_control_revoked_at AS r FROM tenants WHERE id = ?").get(id) as { n: number; r: number | null });
    assert.deepEqual({ ...seats("on") }, { n: 5, r: null });
    assert.deepEqual({ ...seats("off") }, { n: 1, r: null });
    assert.throws(() => db.exec("UPDATE tenants SET remote_control_seats = 1001 WHERE id = 'on'"), /CHECK/);
  });

  test("0061 marks every organization registered before it as set up", () => {
    const db = migratedDb("0061");
    db.exec(`
      INSERT INTO users (id, email, password_hash, salt, role, name, created_at) VALUES ('u1', 'a@example.com', 'h', 's', 'org_admin', 'A', 1);
      INSERT INTO tenants (id, user_id, name, subdomain, status, created_at, updated_at) VALUES ('old', 'u1', 'Old', 'old', 'active', 1234, 5678);
      INSERT INTO tenants (id, user_id, name, subdomain, status, created_at, updated_at) VALUES ('waiting', 'u1', 'Waiting', 'waiting', 'pending', 99, 99);
    `);
    db.exec("BEGIN;");
    db.exec(fs.readFileSync(path.join(migrationDir, "0061_two_step_signup.sql"), "utf8"));
    db.exec("COMMIT;");
    const completed = (id: string) => (db.prepare("SELECT profile_completed_at AS at FROM tenants WHERE id = ?").get(id) as { at: number | null }).at;
    assert.equal(completed("old"), 1234, "its details were entered with its registration");
    assert.equal(completed("waiting"), 99, "a pending registration entered them too");
    const indexes = (db.prepare("PRAGMA index_list(organization_profiles)").all() as { name: string }[]).map((i) => i.name);
    assert.ok(indexes.includes("idx_organization_profiles_email") && indexes.includes("idx_organization_profiles_phone"));
  });

  test("0062 lets an organization keep every address it gave up, and goes with the organization", () => {
    const db = migratedDb("0062");
    db.exec(`
      INSERT INTO users (id, email, password_hash, salt, role, name, created_at) VALUES ('u1', 'a@example.com', 'h', 's', 'org_admin', 'A', 1);
      INSERT INTO tenants (id, user_id, name, subdomain, status, created_at, updated_at) VALUES ('old', 'u1', 'Old', 'old', 'active', 1, 1);
    `);
    db.exec("BEGIN;");
    db.exec(fs.readFileSync(path.join(migrationDir, "0062_self_serve_addresses.sql"), "utf8"));
    db.exec("COMMIT;");
    db.exec("PRAGMA foreign_keys = ON;");
    assert.equal((db.prepare("SELECT address_changed_at AS at FROM tenants WHERE id = 'old'").get() as { at: number | null }).at, null, "no change made yet");
    db.exec("INSERT INTO retired_addresses (subdomain, tenant_id, retired_at) VALUES ('old-name', 'old', 5)");
    assert.throws(() => db.exec("INSERT INTO retired_addresses (subdomain, tenant_id, retired_at) VALUES ('old-name', 'old', 6)"), /UNIQUE|PRIMARY KEY/, "one holder per address");
    db.exec("DELETE FROM tenants WHERE id = 'old'");
    assert.equal((db.prepare("SELECT COUNT(*) AS n FROM retired_addresses").get() as { n: number }).n, 0);
  });

  test("0064 records the custom domain add-on, off for everything that exists", () => {
    const db = migratedDb("0064");
    db.exec(`
      INSERT INTO users (id, email, password_hash, salt, role, name, created_at) VALUES ('u1', 'a@example.com', 'h', 's', 'org_admin', 'A', 1);
      INSERT INTO tenants (id, user_id, name, subdomain, status, created_at, updated_at) VALUES ('t1', 'u1', 'T', 't1', 'active', 1, 1);
    `);
    db.exec("BEGIN;");
    db.exec(fs.readFileSync(path.join(migrationDir, "0064_custom_domain_addon.sql"), "utf8"));
    db.exec("COMMIT;");
    assert.equal((db.prepare("SELECT custom_domain_paid AS v FROM tenants WHERE id = 't1'").get() as { v: number }).v, 0);
    assert.throws(() => db.exec("UPDATE tenants SET custom_domain_paid = 2 WHERE id = 't1'"), /CHECK/);
    for (const table of ["subscriptions", "payments", "proformas"]) {
      const cols = (db.prepare(`PRAGMA table_info(${table})`).all() as { name: string; dflt_value: string | null }[]).filter((c) => c.name === "custom_domain");
      assert.equal(cols.length, 1, `${table}.custom_domain`);
      assert.equal(cols[0].dflt_value, "0");
    }
  });

  test("0063 keeps Custom plan requests with their organization, and checks what they hold", () => {
    const db = migratedDb("0063");
    db.exec(`
      INSERT INTO users (id, email, password_hash, salt, role, name, created_at) VALUES ('u1', 'a@example.com', 'h', 's', 'org_admin', 'A', 1);
      INSERT INTO tenants (id, user_id, name, subdomain, status, created_at, updated_at) VALUES ('big', 'u1', 'Big', 'big', 'active', 1, 1);
    `);
    db.exec("BEGIN;");
    db.exec(fs.readFileSync(path.join(migrationDir, "0063_custom_plans.sql"), "utf8"));
    db.exec("COMMIT;");
    db.exec("PRAGMA foreign_keys = ON;");
    db.exec("INSERT INTO custom_plan_requests (id, tenant_id, requested_by, workstations, period, created_at) VALUES ('r1', 'big', 'u1', 300, 'year', 5)");
    const row = db.prepare("SELECT status, remote_seats, notes FROM custom_plan_requests WHERE id = 'r1'").get() as { status: string; remote_seats: number; notes: string };
    assert.deepEqual({ ...row }, { status: "open", remote_seats: 0, notes: "" });
    assert.throws(() => db.exec("INSERT INTO custom_plan_requests (id, tenant_id, workstations, period, created_at) VALUES ('r2', 'big', 0, 'year', 5)"), /CHECK/);
    assert.throws(() => db.exec("INSERT INTO custom_plan_requests (id, tenant_id, workstations, period, created_at) VALUES ('r3', 'big', 5, 'week', 5)"), /CHECK/);
    assert.throws(() => db.exec("UPDATE custom_plan_requests SET status = 'approved' WHERE id = 'r1'"), /CHECK/);
    db.exec("DELETE FROM tenants WHERE id = 'big'");
    assert.equal((db.prepare("SELECT COUNT(*) AS n FROM custom_plan_requests").get() as { n: number }).n, 0);
  });

  test("0032 gives every organization a workstation limit of 45, or what it already has when that is more", () => {
    const db = migratedDb("0032");
    db.exec(`
      INSERT INTO users (id, email, password_hash, salt, role, name, created_at) VALUES ('u1', 'a@example.com', 'h', 's', 'org_admin', 'A', 1);
      INSERT INTO tenants (id, user_id, name, subdomain, status, created_at, updated_at) VALUES ('small', 'u1', 'Small', 'small', 'active', 1, 1);
      INSERT INTO tenants (id, user_id, name, subdomain, status, created_at, updated_at) VALUES ('big', 'u1', 'Big', 'big', 'active', 1, 1);
    `);
    const token = db.prepare("INSERT INTO device_tokens (id, token_hash, tenant_id, client_id, created_at, last_used_at, revoked) VALUES (?, ?, ?, ?, 1, 1, ?)");
    for (let i = 0; i < 60; i++) token.run(`b${i}`, `hb${i}`, "big", `PC-${i}`, 0);
    token.run("b-again", "hb-again", "big", "PC-0", 0);
    for (let i = 0; i < 10; i++) token.run(`r${i}`, `hr${i}`, "big", `GONE-${i}`, 1);
    for (let i = 0; i < 3; i++) token.run(`s${i}`, `hs${i}`, "small", `PC-${i}`, 0);
    db.exec("BEGIN;");
    db.exec(fs.readFileSync(path.join(migrationDir, "0032_workstation_limit.sql"), "utf8"));
    db.exec("COMMIT;");
    const limit = (id: string) => (db.prepare("SELECT workstation_limit AS n FROM tenants WHERE id = ?").get(id) as { n: number }).n;
    assert.equal(limit("small"), 45);
    assert.equal(limit("big"), 60, "counted by workstation, valid tokens only");
    assert.throws(() => db.exec("UPDATE tenants SET workstation_limit = 0 WHERE id = 'small'"), /CHECK/);
  });

  test("0019 drops the tunnel columns and keeps every organization, workstation and session", () => {
    const db = migratedDb("0019");
    db.exec(`
      INSERT INTO users (id, email, password_hash, salt, role, name, created_at) VALUES ('u1', 'a@example.com', 'h', 's', 'org_admin', 'A', 1);
      INSERT INTO tenants (id, user_id, name, subdomain, status, tunnel_domain, created_at, updated_at) VALUES ('t1', 'u1', 'Acme', 'acme', 'active', 'tunnels.example.com', 1, 1);
      INSERT INTO sessions (token, user_id, tenant_id, role, expires_at) VALUES ('s1', 'u1', 't1', 'org_admin', 99999999999);
      INSERT INTO client_devices (id, tenant_id, client_id, vnc_password, remote_host, last_seen, created_at, updated_at) VALUES ('t1:PC', 't1', 'PC', 'pw', 'pc.tunnels.example.com', 1, 1, 1);
    `);
    db.exec("BEGIN;");
    db.exec(fs.readFileSync(path.join(migrationDir, "0019_drop_remote_tunnel_columns.sql"), "utf8"));
    db.exec("COMMIT;");
    const count = (table: string) => (db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n;
    assert.deepEqual([count("users"), count("tenants"), count("sessions"), count("client_devices")], [1, 1, 1, 1]);
    const columns = (table: string) => (db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[]).map((c) => c.name);
    assert.ok(!columns("tenants").includes("tunnel_domain"));
    assert.ok(!columns("client_devices").includes("remote_host"));
    assert.equal((db.prepare("SELECT vnc_password FROM client_devices").get() as { vnc_password: string }).vnc_password, "pw");
  });

  test("0013 removes the old demo and everything in it, and nothing else", async () => {
    const db = migratedDb("0013");
    const seed = (t: string, owner: string) => `
      INSERT INTO tenants (id, user_id, name, subdomain, status, created_at, updated_at) VALUES ('${t}', '${owner}', '${t}', '${t === "t-demo" ? "demo" : "acme"}', 'active', 1, 1);
      INSERT INTO sessions (token, user_id, tenant_id, role, expires_at) VALUES ('s-${t}', '${owner}', '${t}', 'org_admin', 99999999999);
      INSERT INTO portal_sites (id, tenant_id, title, url, domain, created_at) VALUES ('p-${t}', '${t}', 'Docs', 'https://docs.example', 'docs.example', 1);
      INSERT INTO client_devices (id, tenant_id, client_id, last_seen, created_at, updated_at) VALUES ('${t}:PC', '${t}', 'PC', 1, 1, 1);
      INSERT INTO commands (id, tenant_id, target, action, created_at, expires_at) VALUES ('c-${t}', '${t}', 'PC', 'lock', 1, 99);
      INSERT INTO command_deliveries (command_id, client_id, delivered_at) VALUES ('c-${t}', 'PC', 1);
      INSERT INTO audit_logs (id, tenant_id, user_id, action, created_at) VALUES ('a-${t}', '${t}', '${owner}', 'auth.login', 1);
      INSERT INTO device_tokens (id, token_hash, tenant_id, client_id, created_at, last_used_at) VALUES ('d-${t}', 'h-${t}', '${t}', 'PC', 1, 1);
      INSERT INTO tenant_whitelist (id, tenant_id, domain, created_at) VALUES ('w-${t}', '${t}', 'docs.example', 1);
      INSERT INTO broadcast_presets (id, tenant_id, title, url, created_at) VALUES ('b-${t}', '${t}', 'Handbook', 'https://docs.example/h', 1);
      INSERT INTO workstation_groups (id, tenant_id, name, created_at) VALUES ('g-${t}', '${t}', 'Floor 1', 1);
    `;
    db.exec(`
      INSERT INTO users (id, email, password_hash, salt, role, name, created_at) VALUES
        ('u-super', 'root@example.com', 'h', 's', 'super_admin', 'Root', 1),
        ('u-acme', 'owner@acme.example', 'h', 's', 'org_admin', 'Owner', 1);
      ${seed("t-demo", "u-super")}
      ${seed("t-acme", "u-acme")}
    `);
    await assert.rejects(assertSchemaCurrent(asD1(db)), /missing the current schema/, "a database still holding demo is refused");

    db.exec("BEGIN;");
    db.exec(fs.readFileSync(path.join(migrationDir, "0013_retire_demo_tenant.sql"), "utf8"));
    db.exec("COMMIT;");

    const tables: [string, string][] = [
      ["tenants", "id"], ["sessions", "tenant_id"], ["portal_sites", "tenant_id"], ["client_devices", "tenant_id"],
      ["commands", "tenant_id"], ["audit_logs", "tenant_id"], ["device_tokens", "tenant_id"],
      ["tenant_whitelist", "tenant_id"], ["broadcast_presets", "tenant_id"], ["workstation_groups", "tenant_id"]
    ];
    for (const [table, column] of tables) {
      const count = (t: string) => (db.prepare(`SELECT count(*) AS n FROM ${table} WHERE ${column} = ?`).get(t) as any).n;
      assert.equal(count("t-demo"), 0, `${table} still holds the demo's rows`);
      assert.equal(count("t-acme"), 1, `${table} lost another organization's row`);
    }
    const deliveries = (id: string) => (db.prepare("SELECT count(*) AS n FROM command_deliveries WHERE command_id = ?").get(id) as any).n;
    assert.equal(deliveries("c-t-demo"), 0, "the demo's delivery receipts are gone");
    assert.equal(deliveries("c-t-acme"), 1);
    assert.equal((db.prepare("SELECT count(*) AS n FROM audit_logs WHERE tenant_id IS NULL").get() as any).n, 0,
      "no demo history is left behind as platform history");
    assert.equal((db.prepare("SELECT count(*) AS n FROM users").get() as any).n, 2, "user accounts are kept");
    assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(), []);
    // Current once the migrations after 0013 are applied as well.
    for (const f of migrationFiles().filter((name) => name > "0013")) {
      db.exec("BEGIN;");
      db.exec(fs.readFileSync(path.join(migrationDir, f), "utf8"));
      db.exec("COMMIT;");
    }
    await assertSchemaCurrent(asD1(db));
  });

  test("0012 folds duplicate group names into one group and keeps every member grouped", () => {
    const db = migratedDb("0012");
    db.exec(`
      INSERT INTO users (id, email, password_hash, salt, role, name, created_at) VALUES ('u1', 'owner@example.com', 'h', 's', 'org_admin', 'Owner', 1);
      INSERT INTO tenants (id, user_id, name, subdomain, status, created_at, updated_at) VALUES ('t1', 'u1', 'Acme', 'acme', 'active', 1, 1);
      INSERT INTO tenants (id, user_id, name, subdomain, status, created_at, updated_at) VALUES ('t2', 'u1', 'Other', 'other', 'active', 1, 1);
      INSERT INTO workstation_groups (id, tenant_id, name, created_at) VALUES ('g-old', 't1', 'Floor 1', 10);
      INSERT INTO workstation_groups (id, tenant_id, name, created_at) VALUES ('g-new', 't1', 'floor 1', 20);
      INSERT INTO workstation_groups (id, tenant_id, name, created_at) VALUES ('g-t2', 't2', 'Floor 1', 5);
      INSERT INTO client_devices (id, tenant_id, client_id, last_seen, group_name, created_at, updated_at) VALUES ('t1:A', 't1', 'A', 1, 'Floor 1', 1, 1);
      INSERT INTO client_devices (id, tenant_id, client_id, last_seen, group_name, created_at, updated_at) VALUES ('t1:B', 't1', 'B', 1, 'floor 1', 1, 1);
      INSERT INTO client_devices (id, tenant_id, client_id, last_seen, group_name, created_at, updated_at) VALUES ('t2:C', 't2', 'C', 1, 'Floor 1', 1, 1);
    `);

    db.exec("BEGIN;");
    db.exec(fs.readFileSync(path.join(migrationDir, "0012_unique_workstation_group_names.sql"), "utf8"));
    db.exec("COMMIT;");

    const groups = db.prepare("SELECT id FROM workstation_groups ORDER BY id").all().map((r: any) => r.id);
    assert.deepEqual(groups, ["g-old", "g-t2"], "the oldest group of each name survives, per organization");
    const members = db.prepare("SELECT id, group_name FROM client_devices ORDER BY id").all().map((r: any) => `${r.id}=${r.group_name}`);
    assert.deepEqual(members, ["t1:A=Floor 1", "t1:B=Floor 1", "t2:C=Floor 1"]);

    assert.throws(() => db.exec("INSERT INTO workstation_groups (id, tenant_id, name, created_at) VALUES ('dup', 't1', 'FLOOR 1', 30)"));
    db.exec("INSERT INTO workstation_groups (id, tenant_id, name, created_at) VALUES ('ok', 't1', 'Floor 2', 30)");
  });

  // @vocab-keep-start: this test seeds the pre-0011 values on purpose.
  test("0011 renames the stored roles without losing a single row or breaking a reference", () => {
    const db = migratedDb("0011");
    const now = 1_700_000_000;
    const oldLock = "Screens locked by the instructor. Please look to the front.";
    db.exec(`
      INSERT INTO users (id, email, password_hash, salt, role, name, created_at) VALUES
        ('u-super', 'root@example.com', 'h', 's', 'super_admin', 'Root', ${now}),
        ('u-owner', 'owner@example.com', 'h', 's', 'school_admin', 'Owner', ${now}),
        ('u-op', 'op@example.com', 'h', 's', 'school_admin', 'Op', ${now}),
        ('u-asst', 'asst@example.com', 'h', 's', 'school_admin', 'Asst', ${now});
      INSERT INTO tenants (id, user_id, name, subdomain, status, custom_domain, created_at, updated_at) VALUES
        ('t1', 'u-owner', 'Acme', 'acme', 'active', 'kiosk.acme.example', ${now}, ${now});
      INSERT INTO tenants (id, user_id, name, subdomain, status, default_lock_message, created_at, updated_at) VALUES
        ('t2', 'u-super', 'Demo', 'demo', 'active', 'Custom message kept', ${now}, ${now});
      INSERT INTO sessions (token, user_id, tenant_id, role, expires_at) VALUES
        ('s-owner', 'u-owner', 't1', 'school_admin', ${now + 999}),
        ('s-super', 'u-super', NULL, 'super_admin', ${now + 999});
      INSERT INTO tenant_users (id, tenant_id, user_id, role, permissions, created_at) VALUES
        ('tu-op', 't1', 'u-op', 'teacher', '["workstations","teachers"]', ${now}),
        ('tu-asst', 't1', 'u-asst', 'lab_assistant', '["workstations"]', ${now});
      INSERT INTO portal_sites (id, tenant_id, title, url, domain, created_at) VALUES ('p1', 't1', 'Docs', 'https://docs.example', 'docs.example', ${now});
      INSERT INTO client_devices (id, tenant_id, client_id, last_seen, group_name, broadcast_url, broadcast_epoch, created_at, updated_at)
        VALUES ('t1:PC-01', 't1', 'PC-01', ${now}, 'Floor 1', 'https://docs.example', 5, ${now}, ${now});
      INSERT INTO commands (id, tenant_id, target, action, created_at, expires_at) VALUES ('c1', 't1', 'PC-01', 'lock', ${now}, ${now + 60});
      INSERT INTO audit_logs (id, tenant_id, user_id, action, created_at) VALUES ('a1', 't1', 'u-owner', 'auth.login', ${now});
      INSERT INTO device_tokens (id, token_hash, tenant_id, client_id, created_at, last_used_at) VALUES ('d1', 'hash', 't1', 'PC-01', ${now}, ${now});
      INSERT INTO tenant_whitelist (id, tenant_id, domain, created_at) VALUES ('w1', 't1', 'docs.example', ${now});
      INSERT INTO broadcast_presets (id, tenant_id, title, url, created_at) VALUES ('b1', 't1', 'Handbook', 'https://docs.example/h', ${now});
      INSERT INTO workstation_groups (id, tenant_id, name, created_at) VALUES ('g1', 't1', 'Floor 1', ${now});
    `);
    const tables = [
      "users", "tenants", "sessions", "portal_sites", "client_devices", "commands", "audit_logs",
      "device_tokens", "tenant_whitelist", "broadcast_presets", "tenant_users", "workstation_groups"
    ];
    const counts = () => Object.fromEntries(tables.map((t) => [t, (db.prepare(`SELECT count(*) AS n FROM ${t}`).get() as any).n]));
    const before = counts();

    db.exec("BEGIN;");
    db.exec(fs.readFileSync(path.join(migrationDir, "0011_organization_vocabulary.sql"), "utf8"));
    db.exec("COMMIT;");

    assert.deepEqual(counts(), before, "a table lost or gained rows");
    assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(), [], "a reference was left dangling");
    const leftovers = db.prepare("SELECT name FROM sqlite_master WHERE name LIKE '_hold_%'").all();
    assert.deepEqual(leftovers, [], "holding tables must be dropped");

    const value = (sql: string) => db.prepare(sql).get() as any;
    assert.equal(value("SELECT role FROM users WHERE id = 'u-owner'").role, "org_admin");
    assert.equal(value("SELECT role FROM users WHERE id = 'u-super'").role, "super_admin");
    assert.equal(value("SELECT role FROM sessions WHERE token = 's-owner'").role, "org_admin");
    assert.equal(value("SELECT role FROM tenant_users WHERE id = 'tu-op'").role, "operator");
    assert.equal(value("SELECT role FROM tenant_users WHERE id = 'tu-asst'").role, "assistant");
    assert.deepEqual(JSON.parse(value("SELECT permissions FROM tenant_users WHERE id = 'tu-op'").permissions), ["workstations", "staff"]);
    assert.equal(
      value("SELECT default_lock_message AS m FROM tenants WHERE id = 't1'").m,
      "This screen has been locked by an administrator. Please wait."
    );
    assert.equal(value("SELECT default_lock_message AS m FROM tenants WHERE id = 't2'").m, "Custom message kept");
    assert.notEqual(oldLock, "");
    const device = value("SELECT group_name, broadcast_url, broadcast_epoch FROM client_devices WHERE id = 't1:PC-01'");
    assert.deepEqual({ ...device }, { group_name: "Floor 1", broadcast_url: "https://docs.example", broadcast_epoch: 5 });

    // The new CHECKs are in force, and the old values can no longer be written.
    assert.throws(() => db.exec(`INSERT INTO users (id, email, password_hash, salt, role, name, created_at) VALUES ('x', 'x@example.com', 'h', 's', 'school_admin', 'X', ${now})`));
    assert.throws(() => db.exec(`UPDATE tenant_users SET role = 'teacher' WHERE id = 'tu-op'`));
    // And the custom domain is unique again.
    assert.throws(() => db.exec(`UPDATE tenants SET custom_domain = 'kiosk.acme.example' WHERE id = 't2'`));
    // Deleting an organization still cascades to its own rows only.
    db.exec("DELETE FROM tenants WHERE id = 't1'");
    assert.equal(value("SELECT count(*) AS n FROM client_devices").n, 0);
    assert.equal(value("SELECT count(*) AS n FROM users").n, 4);
  });
  // @vocab-keep-end
});

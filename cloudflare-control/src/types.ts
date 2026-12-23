import type { VideoDecoding } from "./boot_report";
import type { Hardware } from "./hardware";
import type { UpdateReport } from "./releases";
export type UserRole = "super_admin" | "org_admin";
export type TenantStatus = "active" | "pending" | "rejected" | "suspended";
export type KioskMode = "portal" | "single_url";
export type CommandAction = "lock" | "unlock" | "navigate" | "reload" | "reboot" | "shutdown" | "clear-session" | "mute";
export type CustomHostnameStatus = "none" | "pending" | "active" | "failed" | "local";
export type RemoteControlStatus = "none" | "pending" | "approved" | "rejected";
/** Which grant of LICENSE an organization runs under (0037). */
export type LicensePlan = "education" | "evaluation" | "subscriber" | "commercial";
export type TenantUserRole = "org_admin" | "sub_admin" | "operator" | "assistant" | "content_manager";

export interface TenantUser {
  id: string;
  tenant_id: string;
  user_id: string;
  role: TenantUserRole;
  permissions: string[];
  created_at: number;
  email?: string;
  name?: string;
}

export interface User {
  id: string;
  email: string;
  password_hash: string;
  salt: string;
  role: UserRole;
  name: string;
  created_at: number;
  /** 1 when sign-in asks this account for an emailed code (migration 0023). */
  two_factor_email?: number;
}

export interface Tenant {
  id: string;
  user_id: string;
  name: string;
  subdomain: string;
  requested_subdomain?: string | null;
  status: TenantStatus;
  mode: KioskMode;
  default_url: string;
  admin_pin: string;
  enrollment_key: string;
  custom_domain?: string | null;
  requested_custom_domain?: string | null;
  custom_domain_status?: "none" | "pending" | "approved" | "rejected";
  default_lock_message?: string;
  portal_title?: string | null;
  portal_subtitle?: string | null;
  portal_description?: string | null;
  portal_footer?: string | null;
  /** Active broadcast page URL, or null when workstations should sit on their portal. */
  broadcast_url?: string | null;
  /** Monotonic marker workstations use to detect a new broadcast; 0 when none is active. */
  broadcast_epoch?: number;
  home_route?: string | null;
  /** Headline on the organization homepage. Falls back to the organization name. */
  homepage_headline?: string | null;
  /** One or two lines under the headline. */
  homepage_intro?: string | null;
  /** A JSON array of HomepageBlock; read it with parseHomepageBlocks. */
  homepage_blocks?: string | null;
  /** Workstations online, as the organization's OrgHub last counted them. */
  online_workstations?: number;
  http_workstations?: number;
  /** Cloudflare for SaaS custom hostname id for `custom_domain`, once provisioned. */
  custom_hostname_id?: string | null;
  /** none, pending (certificate being issued), active, failed, or local (development). */
  custom_hostname_status?: CustomHostnameStatus;
  created_at: number;
  updated_at: number;
  /** 1 when the organization opted in to automatic bug reports (src/bug_reports.ts). */
  bug_reports_enabled?: number;
  /** The Automatic Bug Report Terms version the organization accepted, and when. */
  bug_reports_terms_version?: string | null;
  bug_reports_terms_accepted_at?: number | null;
  /** Remote Control is approved per organization by the platform (migration 0020). */
  remote_control_status?: RemoteControlStatus;
  /** Which classified releases its workstations are offered (migration 0027). */
  update_channel?: UpdateChannel;
  /**
   * Phase 4's choice of installing security releases at the next boot or on
   * approval. No longer read: security fixes and minor releases always install
   * at the next boot. Kept because dropping a tenants column is a table rebuild.
   */
  security_updates?: SecurityUpdateMode;
  /** 1 when its workstations at one site share a new system image over the LAN (phase 5). */
  lan_sharing?: number;
  /** 1 when its usage reports record the sites visited, by hostname (0044). */
  usage_sites?: number;
  /** 1 when its workstations may print to its network printers; 0 by default (0047, src/printing.ts). */
  printing_enabled?: number;
  /** 1 when Home in the kiosk bar asks "Start over?" and signs everyone out; on by default (0048). */
  home_reset?: number;
  /** 1 when the console address was generated at registration rather than chosen (0053, src/addresses.ts). */
  address_generated?: number;
  /** A chosen address granted on request, served beside `subdomain` (0053). */
  chosen_subdomain?: string | null;
  /** When the console's feature tip was last dismissed (0053). */
  feature_tip_dismissed_at?: number | null;
  /** The month ("YYYY-MM") whose summary the organization dismissed (0055, src/monthly_summary.ts). */
  summary_dismissed_month?: string | null;
  /** Workstations the organization may enrol (0032). */
  workstation_limit?: number;
  /** Remote Control sessions the organization may have open at once (0033). */
  remote_control_seats?: number;
  /** When a super admin turned Remote Control off; NULL otherwise (0033). */
  remote_control_revoked_at?: number | null;
  /** A super admin took the organization homepage down; it shows a neutral notice. */
  homepage_takedown_at?: number | null;
  homepage_takedown_reason?: string | null;
  /** Which grant of LICENSE the organization runs under; NULL until recorded (0037). */
  license_plan?: LicensePlan | null;
  /** Unix seconds the license ends; NULL: no end date (0037). */
  license_expires_at?: number | null;
  /** When the owner entered the organization's details, signup's second step; NULL until then (0061). */
  profile_completed_at?: number | null;
  /** When the organization last changed its console address itself; once a week at most (0062). */
  address_changed_at?: number | null;
  /** When the organization started its one free trial (0058, src/plans.ts). */
  trial_started_at?: number | null;
  /** The paid tier of a subscriber; NULL for every other plan (0059, src/plans.ts). */
  plan_tier?: PaidTier | null;
  /** Staff accounts the plan allows besides the owner; NULL: the plan's default (0059). */
  staff_limit?: number | null;
  /** Remote Control seats paid for, each on one workstation (0059). */
  remote_seats_paid?: number;
  /** 1 while a Starter, Standard or Education plan pays for the custom domain add-on (0064). */
  custom_domain_paid?: number;
  /** A halted subscription's organization falls to Free at this time (0059). */
  grace_ends_at?: number | null;
  /** Who invoices are made out to (0059, src/invoices.ts). */
  billing_legal_name?: string | null;
  billing_gstin?: string | null;
  billing_address?: string | null;
  /** The buyer's GST state code, "01".."38", for the place of supply. */
  billing_state?: string | null;
}

/** The tiers sold online (src/plans.ts CATALOGUE). */
export type PaidTier = "starter" | "standard" | "pro";

/** A release channel: `beta` organizations are offered beta and stable releases. */
export type UpdateChannel = "stable" | "beta";
export type SecurityUpdateMode = "next_boot" | "approval";

export interface BroadcastPreset {
  id: string;
  tenant_id: string;
  title: string;
  url: string;
  created_at: number;
}

export interface Session {
  token: string;
  user_id: string;
  tenant_id?: string | null;
  role: UserRole;
  expires_at: number;
}

export interface PortalSite {
  id: string;
  tenant_id: string;
  title: string;
  url: string;
  domain: string;
  category: string;
  icon?: string | null;
  thumbnail_url?: string | null;
  order_index: number;
  is_active: number; // 0 or 1
  created_at: number;
  /** A super admin took this card down (it is inactive too). */
  takedown_at?: number | null;
  takedown_reason?: string | null;
}

export interface ClientDevice {
  id: string;
  tenant_id: string;
  client_id: string;
  client_num: number;
  ip?: string | null;
  last_seen: number;
  is_locked: number; // 0 or 1
  active_url?: string | null;
  /** x11vnc password the workstation generated at boot; reported over telemetry. */
  vnc_password?: string | null;
  group_name?: string | null;
  /** Last broadcast addressed to this workstation alone; NULL with an epoch is a reset. */
  broadcast_url?: string | null;
  broadcast_epoch?: number;
  created_at: number;
  updated_at: number;
  /** The system image the workstation reported running (0015). */
  image_version?: string | null;
  /** Its last boot outcome: installed, failed, rolled-back, fallback or error. */
  update_state?: string | null;
  update_error?: string | null;
  /** When the workstation recorded that outcome, by its own clock; 0 = never. */
  update_state_at?: number;
  /** What it last said about an update it is fetching or holding (0027); see UpdatePhase. */
  update_phase?: string | null;
  /** The release that phase is about. */
  update_version?: string | null;
  /** Download progress, 0-100, while downloading. */
  update_progress?: number | null;
  /** Why the last update attempt failed, when it did. */
  update_detail?: string | null;
  update_kind?: string | null;
  update_since?: number | null;
  /** The workstation agent's own version. */
  agent_version?: string | null;
  /** Its last video decoding report, as JSON (0043; parseVideoDecodingReport). */
  video_decoding?: string | null;
  /** When that report arrived, seconds. */
  video_decoding_at?: number | null;
  /** Its last hardware report, as JSON (0044; parseHardwareReport). */
  hardware?: string | null;
  /** When that report arrived, seconds. */
  hardware_at?: number | null;
}

export interface WorkstationGroup {
  id: string;
  tenant_id: string;
  name: string;
  created_at: number;
}

export interface DeviceToken {
  id: string;
  token_hash: string;
  tenant_id: string;
  client_id: string;
  created_at: number;
  last_used_at: number;
  revoked: number; // 0 or 1
}

export interface WhitelistEntry {
  id: string;
  tenant_id: string;
  domain: string;
  created_at: number;
}

/** One editable section of an organization homepage. */
export interface HomepageBlock {
  title: string;
  body: string;
  /** An http(s) link, already validated by safeHttpUrl. */
  url: string | null;
}

/** An error or warning a workstation reported (`workstation_issues`, 0016). */
export interface WorkstationIssue {
  id: string;
  client_id: string;
  severity: "error" | "warning";
  kind: string;
  image_version?: string | null;
  details?: string | null;
  /** When the workstation recorded it, by its own clock. */
  occurred_at: number;
  created_at: number;
  /** 1 when a log is kept with it (a restart without a shutdown); read it with GET /api/workstation-issues/log. */
  has_log?: number;
  /** none, pending (waiting for the hourly bug report run) or sent. */
  report_state?: "none" | "pending" | "sent";
  /** The GitHub issue it was filed under, once sent. */
  issue_url?: string | null;
  issue_number?: number | null;
  /** Whether it opened that issue or was matched to one already filed. */
  report_match?: "new" | "existing" | null;
  /** Where the issue stands on GitHub. */
  report_status?: BugReportStatus | null;
  pr_url?: string | null;
}

export type BugReportStatus = "open" | "in_progress" | "pr_open" | "resolved" | "closed";

export interface AuditLogEntry {
  id: string;
  tenant_id?: string | null;
  user_id?: string | null;
  action: string;
  details?: string | null;
  created_at: number;
}

export interface ClientTelemetry {
  clientId: string; // e.g. "PC-01"
  clientNum: number; // e.g. 1..40
  activeUrl: string;
  isLocked: boolean;
  thumbnail?: string;
  timestamp: number;
  ip?: string;
  lastSeen?: string;
  online?: boolean;
  vncPassword?: string;
  groupName?: string;
  /** The system image it runs. */
  imageVersion?: string;
  agentVersion?: string;
  /** The update it is fetching or holding; absent from an agent too old to say. */
  update?: UpdateReport;
  /** It waits for a workstation at its site to fetch the release it is due, since (ms; phase 5). */
  updateWaitingSince?: number;
  /** What its GPUs decode in hardware, from its last start; absent until an agent new enough reports it. */
  videoDecoding?: VideoDecoding & { reportedAt: number };
  /** The machine it runs on, from its last start; absent until an agent new enough reports it. */
  hardware?: Hardware & { reportedAt: number };
}

export interface RemoteCommand {
  id: string;
  target: "all" | string;
  action: CommandAction;
  url?: string;
  message?: string;
  epoch?: number;
  /**
   * A "Reset to Portal": the URL is filled in when the command is delivered,
   * from the workstation's own request, because the operator who queued it may
   * have reached the console under a different host.
   */
  portal?: boolean;
  timestamp: number;
}

export interface LabConfig {
  version: number;
  updatedAt: string;
  defaultHomepage: string;
  homeRoute?: string;
  /** Effective allowlist for this organization: its own domains plus portal app hosts. */
  whitelist: string[];
  scheduledShutdown: string;
}

/** What the audit queue carries: one entry, as `writeAuditLog` received it. */
export interface AuditEntryMessage {
  id: string;
  tenantId: string | null;
  userId: string | null;
  action: string;
  details: string | null;
  createdAt: number;
}

/** A custom hostname job for the CUSTOM_HOSTNAMES workflow. */
export interface CustomHostnameParams {
  operation: "create" | "delete";
  tenantId: string;
  hostname: string;
  /** For "delete": the Cloudflare for SaaS custom hostname id to remove. */
  customHostnameId?: string | null;
}

export interface Env {
  DB?: D1Database;
  /**
   * The bindings below are required in production (bootstrap refuses to serve
   * without them). Tests and `ALLOW_LOCAL_DB=1` development use in-process
   * stand-ins, so they are optional in the type.
   */
  /** One OrgHub Durable Object per organization (src/org_hub.ts). */
  ORG_HUB?: DurableObjectNamespace;
  /** One RemoteRelay Durable Object per workstation in a Remote Control session (src/remote_relay.ts). */
  REMOTE_RELAY?: DurableObjectNamespace;
  /** Static files: the noVNC client the Remote Control viewer loads (`public/`). */
  ASSETS?: Fetcher;
  /** Audit entries, written to D1 in batches by the queue consumer. */
  AUDIT_QUEUE?: Queue<AuditEntryMessage>;
  /** Audit entries older than the retention period, as NDJSON files. */
  AUDIT_ARCHIVE?: R2Bucket;
  /**
   * The bucket CI uploads signed system images to (`releases/<version>/`), read
   * by the super admin's Releases page. Optional: without it, and without
   * RELEASES_BASE_URL, over-the-air updates are off and their routes say so.
   */
  RELEASES?: R2Bucket;
  /** Public read-only address of that bucket, e.g. `https://releases.labkiosk.org` (dashboard variable). */
  RELEASES_BASE_URL?: string;
  /** AdSense display ad unit IDs (dashboard variables, optional): the in-article and end-of-page positions (src/seo.ts adSlots). */
  ADSENSE_SLOT_IN_ARTICLE?: string;
  ADSENSE_SLOT_END_OF_PAGE?: string;
  /** Fleet history: connections, disconnections and online counts per organization. */
  FLEET_METRICS?: AnalyticsEngineDataset;
  /** Coarse per-address throttle in front of sign-in, registration and enrolment. */
  AUTH_RATE_LIMITER?: RateLimit;
  /** The same routes, limited per email address the request names (src/index.ts). */
  ACCOUNT_RATE_LIMITER?: RateLimit;
  /** Provisions and removes Cloudflare for SaaS custom hostnames. */
  CUSTOM_HOSTNAMES?: Workflow<CustomHostnameParams>;
  /** API token with SSL and Certificates: Edit on the zone (Cloudflare for SaaS). */
  CF_API_TOKEN?: string;
  /** The zone custom hostnames are created in (the platform domain's zone). */
  CF_ZONE_ID?: string;
  SUPER_ADMIN_EMAIL?: string;
  SUPER_ADMIN_PASSWORD?: string;
  /** HMAC key over every stored password hash; required in production (auth.ts passwordPepper). */
  PASSWORD_PEPPER?: string;
  /** Optional: confine /super and /api/super to this host, e.g. "super.labkiosk.org" (guard.ts superAdminHost). */
  SUPER_ADMIN_HOST?: string;
  /** "off" skips the Have I Been Pwned check on new passwords (auth.ts breachedPasswordProblem). */
  BREACHED_PASSWORD_CHECK?: string;
  DEFAULT_DOMAIN?: string; // e.g. "labkiosk.org"
  /**
   * The host the public pages are listed under in search results, when the zone
   * redirects the apex to it (e.g. "www.labkiosk.org"). Defaults to DEFAULT_DOMAIN.
   */
  CANONICAL_HOST?: string;
  /**
   * Opt-in to the ephemeral in-memory database (tests & local dev only).
   * Without it a missing DB binding is a hard failure rather than silent data loss.
   */
  ALLOW_LOCAL_DB?: string;
  /** Public download URL for the built kiosk ISO, shown on the landing page. */
  ISO_DOWNLOAD_URL?: string;
  /** Default homepage URL for non-enrolled clients. Defaults to https://labkiosk.org. */
  DEFAULT_HOMEPAGE?: string;
  /**
   * Automatic bug reports (src/bug_reports.ts). Optional: without all three
   * the feature is unavailable and organizations cannot turn it on.
   * Workers AI drafts each issue's title and summary.
   */
  AI?: WorkersAiBinding;
  /** Fine-grained GitHub token with Issues: Read and write on GITHUB_ISSUES_REPO (secret). */
  GITHUB_ISSUES_TOKEN?: string;
  /** "owner/repo" the issues are filed in. */
  GITHUB_ISSUES_REPO?: string;
  /**
   * Bearer token the ISO build sends to POST /api/release-notes/sync after it
   * publishes a release (secret, at least 32 characters). Without it the route
   * answers 503 and /download picks a new release up on the next hourly run.
   */
  RELEASE_NOTES_TOKEN?: string;
  /**
   * Staff sign-in with Google Workspace or Microsoft Entra ID (src/sso.ts), secrets.
   * One OAuth client per provider for the whole platform, its redirect URI
   * https://<CANONICAL_HOST or DEFAULT_DOMAIN>/api/auth/sso/callback. A provider without both
   * of its values is not offered.
   */
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  MICROSOFT_CLIENT_ID?: string;
  MICROSOFT_CLIENT_SECRET?: string;
  /**
   * Outbound email through Cloudflare Email Service (src/mail.ts): signup codes,
   * approval decisions and replies written in the Super Admin console. Without
   * the binding and MAIL_FROM, signup and replies refuse with 503 rather than
   * pretend a message went out.
   */
  EMAIL?: SendEmail;
  /**
   * labkiosk-email-routing, which renders and sends every outgoing message
   * (`POST /send`). Without it, or when it fails, mail goes out through EMAIL.
   */
  MAILER?: Fetcher;
  /** Sender on the onboarded sending domain, e.g. "Lab Kiosk <support@labkiosk.org>". */
  MAIL_FROM?: string;
  /** Where customers reply, and the address the support inbox answers from, e.g. "support@labkiosk.org". */
  SUPPORT_ADDRESS?: string;
  /**
   * Optional: a verified Email Routing destination. Inbound support mail is
   * forwarded there as well as stored, and new tasks are announced there.
   */
  SUPPORT_FORWARD_TO?: string;
  /**
   * Cloudflare Turnstile in front of the signup email code, the contact form's
   * email code and sign-in (src/turnstile.ts). On only when both are set; one without the other
   * makes those forms refuse.
   */
  TURNSTILE_SITE_KEY?: string;
  TURNSTILE_SECRET_KEY?: string;
  /**
   * Firebase Authentication, used only to text a code to the phone number a
   * registration gives (src/phone_verify.ts). All three are the project's public
   * web values; with all of them set every registration needs a verified phone,
   * and with only some of them set registration refuses.
   */
  FIREBASE_PROJECT_ID?: string;
  FIREBASE_API_KEY?: string;
  FIREBASE_AUTH_DOMAIN?: string;
  /**
   * Razorpay, for paying for a subscription online (src/billing.ts). The key id
   * and secret create Payment Links and check their redirect's signature; the
   * webhook secret checks Razorpay's webhook. Without the key id and secret,
   * subscribing asks sales instead.
   */
  RAZORPAY_KEY_ID?: string;
  RAZORPAY_KEY_SECRET?: string;
  RAZORPAY_WEBHOOK_SECRET?: string;
  /**
   * Optional: the Razorpay relay on Google Cloud (relay/razorpay), for when
   * Razorpay's API refuses connections from Workers (HTTP 525). Set both, and
   * payment links are created through the relay; set neither, and the Worker
   * calls Razorpay itself. The secret is at least 32 characters and equals the
   * relay's RELAY_SECRET.
   */
  RAZORPAY_RELAY_URL?: string;
  RAZORPAY_RELAY_SECRET?: string;
  /**
   * The seller printed on invoices (src/invoices.ts). SELLER_STATE is the GST
   * state code ("21" for Odisha) that decides CGST + SGST or IGST. Until
   * SELLER_GSTIN is set, invoices are receipts that carry no GST.
   */
  SELLER_LEGAL_NAME?: string;
  /** The trade name on the GST registration, when there is one: shown first, the legal name under it. */
  SELLER_TRADE_NAME?: string;
  SELLER_ADDRESS?: string;
  SELLER_STATE?: string;
  SELLER_GSTIN?: string;
  /** Optional SAC code printed on invoice lines, when the seller's CA gives one. */
  SELLER_SAC?: string;
}

/** The one Workers AI method the Worker uses. */
export interface WorkersAiBinding {
  run(model: string, input: Record<string, unknown>): Promise<unknown>;
}


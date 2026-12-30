/**
 * Public SaaS Landing Page
 * Hosted at labkiosk.org
 *
 * Dedicated experiences for:
 *   - IT & operations teams who run the workstations
 *   - The people who use them
 *   - Schools, colleges & universities
 *   - Leadership & finance
 *   - CSR & hardware partners
 *
 * Architectural & Security Invariants:
 *   - 0 runtime npm dependencies
 *   - 100% inline CSS & SVG icons for sub-20ms global edge delivery
 *   - WCAG 2.2 AA accessible (min target size 24px, focus rings, semantic markup)
 *   - Native top-level navigation (never load apps in iframes)
 *   - Escapes all server-rendered values via escapeHtml / escapeJson / safeHttpUrl
 */

import { CertifiedModel, PublicReseller, certifiedLookup } from "./partners";
import { CATALOGUE, PRICING, STAFF_LIMITS } from "./plans";
import { escapeHtml, escapeJson, safeHttpUrl, escapeAttr } from "./escape";
import { fnv1a } from "./ui_layout";
import { GEO_DATA_PATH } from "./geo";
import { DOCS_NAV, DOCS_PAGES, DocsPage } from "./docs_content.generated";
import { GUIDE_PAGES, GuidePage } from "./guides_content.generated";
import { LinkResolver, renderMarkdown } from "./markdown";
import { ARM64_RELEASE_ISO_NAME, LATEST_CHECKSUM_URL, LATEST_ISO_URL, MajorDownload, RELEASES_URL, RELEASE_ISO_NAME, ReleaseNote, isoDebianRelease, isoFileName, releaseHighlights } from "./release_notes";
import { SupportStatus } from "./releases";
import { BUSY_CSS, BUSY_SCRIPT, FONT_LINKS, rootTokensCss, LEGACY_LANDING_ALIASES, PALETTE, THEME_TOGGLE_SCRIPT, themeHeadHtml } from "./ui_tokens";
import { AdSlots, FAVICON_LINK_HTML, FAVICON_PATH, adUnitHtml, adsenseHeadHtml, canonicalLinkHtml } from "./seo";
import { TURNSTILE_ORIGIN } from "./turnstile";
import { FIREBASE_SDK_ORIGIN, FIREBASE_SDK_VERSION, FirebaseConfig } from "./phone_verify";
import { ComponentStatus, Incident } from "./status";
import { statusMainHtml } from "./ui_status_public";
import { CONTACT_REASONS } from "./conversations";
import { HardwareModel, PUBLIC_MODEL_MIN_ORGANIZATIONS } from "./hardware";

/** The public source repository, linked from the navigation and the footer. */
const SOURCE_REPOSITORY_URL = "https://github.com/akbhoi/labkiosk";

/** The company that builds and runs Lab Kiosk, linked from the footer, the About page and the structured data. */
export const OPERATOR_NAME = "Akbhoi Innovations";
export const OPERATOR_URL = "https://www.akbhoi.com/";

const PAGE_TITLE = "Lab Kiosk OS - Secure Browser Workstations for Any Organization";
const PAGE_DESCRIPTION =
  "Turn any computer into a secure browser workstation. Central management for companies, public services, libraries and schools: 100% RAM overlay, one-click screen lock, allowlist-only browsing, zero SSD wear, on Cloudflare's edge.";

/**
 * Social previews and structured data for the canonical landing page. Only the
 * canonical page gets them: the dialog views (/login, /register, ...) are
 * noindex copies of it.
 */
/** The picture a shared link shows (public/social-card.png, 1200 by 630). */
export const SOCIAL_IMAGE_PATH = "/social-card.png";

function landingSeoHeadHtml(canonicalUrl: string, contactEmail: string, nonce: string, title = PAGE_TITLE, description = PAGE_DESCRIPTION): string {
  const origin = new URL(canonicalUrl).origin;
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${origin}/#organization`,
        name: "Lab Kiosk",
        url: `${origin}/`,
        logo: `${origin}${FAVICON_PATH}`,
        email: contactEmail,
        sameAs: [SOURCE_REPOSITORY_URL],
        parentOrganization: { "@type": "Organization", name: OPERATOR_NAME, url: OPERATOR_URL }
      },
      {
        "@type": "WebSite",
        "@id": `${origin}/#website`,
        name: "Lab Kiosk OS",
        url: `${origin}/`,
        description: description,
        inLanguage: "en",
        publisher: { "@id": `${origin}/#organization` }
      }
    ]
  };
  return `${canonicalLinkHtml(canonicalUrl)}  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Lab Kiosk OS">
  <meta property="og:title" content="${escapeAttr(title)}">
  <meta property="og:description" content="${escapeAttr(description)}">
  <meta property="og:url" content="${escapeAttr(canonicalUrl)}">
  <meta property="og:locale" content="en_US">
  <meta property="og:image" content="${escapeAttr(new URL(SOCIAL_IMAGE_PATH, canonicalUrl).toString())}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="Lab Kiosk: turn any computer into a secure browser workstation">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:image" content="${escapeAttr(new URL(SOCIAL_IMAGE_PATH, canonicalUrl).toString())}">
  <meta name="twitter:title" content="${escapeAttr(title)}">
  <meta name="twitter:description" content="${escapeAttr(description)}">
  <script type="application/ld+json" nonce="${escapeAttr(nonce)}">${escapeJson(structuredData)}</script>
`;
}

export interface LandingOptions {
  /** Message shown in a banner above the hero, e.g. after a rejected redirect. */
  error?: string;
  /**
   * "login" and "register" render the sign-in or registration page instead of the home page; "iso" opens the home
   * page's download dialog; "organization" is signup's second step, on the organization's own host (/admin/setup).
   */
  openModal?: "login" | "register" | "iso" | "organization";
  /** For "organization": the console being set up, and whether the viewer is its owner (only they may enter its details). */
  organization?: { subdomain: string; host: string; owner: boolean };
  /** Public download URL for the built ISO, if configured. */
  isoDownloadUrl?: string;
  /** The newest release of each major, newest first, for /download (src/release_notes.ts); empty until the hourly run has read them. */
  releases?: MajorDownload[];
  /** Each major's support status now, for /download (src/releases.ts); a major not listed is supported. */
  releaseSupport?: ReadonlyArray<{ major: number; status: SupportStatus; endOfLifeAt: number | null }>;
  /** Apex / base domain for organization subdomains (defaults to labkiosk.org). */
  baseDomain?: string;
  /** Primary contact email (defaults to contact@labkiosk.org). */
  contactEmail?: string;
  /** This page on the canonical host; set only where the page may be indexed (src/seo.ts). */
  canonicalUrl?: string;
  /** Per-response CSP nonce; the page's single <script> must carry it. */
  nonce: string;
  /** Turnstile's public site key when it is on (src/turnstile.ts); the registration code, the contact code and sign-in then carry a check. */
  turnstileSiteKey?: string | null;
  /** False on an organization's own domain, where the sign-in form carries no check (the router says why). */
  loginTurnstile?: boolean;
  /** Firebase's public web settings when registration proves the phone by a texted code (src/phone_verify.ts). */
  firebase?: FirebaseConfig | null;
  /** The GST rate prices are charged with (src/invoices.ts gstPercentFor), for Pricing. */
  gstPercent?: number;
  /** The page may show Google AdSense ads, so it carries the AdSense code (src/seo.ts allowsAds). */
  ads?: boolean;
  /** The ad unit IDs for the positions a page may fill (src/seo.ts adSlots); used only where `ads` is set. */
  adSlots?: AdSlots;
  /** On one organization's sign-in page: the single sign-on providers it offers (src/sso.ts). */
  sso?: { providers: ReadonlyArray<"google" | "microsoft">; tenantSlug: string };
}

/** Brand marks in their owners' colours (the --brand-* tokens): no external image, no literal colour. */
const SSO_MARKS: Record<"google" | "microsoft", { label: string; svg: string }> = {
  google: {
    label: "Google",
    svg: `<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path class="sso-google-red" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path class="sso-google-blue" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path class="sso-google-yellow" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path class="sso-google-green" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>`
  },
  microsoft: {
    label: "Microsoft",
    svg: `<svg width="18" height="18" viewBox="0 0 23 23" aria-hidden="true"><rect class="sso-microsoft-red" x="1" y="1" width="10" height="10"/><rect class="sso-microsoft-green" x="12" y="1" width="10" height="10"/><rect class="sso-microsoft-blue" x="1" y="12" width="10" height="10"/><rect class="sso-microsoft-yellow" x="12" y="12" width="10" height="10"/></svg>`
  }
};

/** "Continue with …" links for an organization's sign-in page; plain links, so they work before any script. */
function ssoOptionsHtml(sso: LandingOptions["sso"]): string {
  if (!sso || !sso.providers.length) return "";
  const links = sso.providers
    .map(
      (provider) =>
        `<a class="btn btn-ghost btn-block sso-btn" href="/api/auth/sso/start?provider=${provider}&amp;tenant=${encodeURIComponent(sso.tenantSlug)}">${SSO_MARKS[provider].svg}<span>Continue with ${SSO_MARKS[provider].label}</span></a>`
    )
    .join("\n        ");
  return `<div class="sso-options" id="login-sso">
        ${links}
        <div class="sso-divider" role="separator"><span>or sign in with your password</span></div>
      </div>
      `;
}

/** The ad slot shown at a position, or null where the page carries no AdSense code or the unit is not set up. */
function adSlotFor(data: LandingOptions, position: "in-article" | "end-of-page"): string | null {
  return data.ads ? data.adSlots?.[position] ?? null : null;
}

/** The end-of-page ad, after a reading page's content and before the footer. */
function endOfPageAdHtml(data: LandingOptions, wanted: boolean): string {
  const slot = wanted ? adSlotFor(data, "end-of-page") : null;
  return slot
    ? `
    <section class="section-wrap ad-section">${adUnitHtml("end-of-page", slot, data.nonce)}
    </section>`
    : "";
}

function renderPublicShell(
  data: LandingOptions,
  meta: {
    title: string;
    description: string;
    activeNav?: string;
    mainHtml: string;
    /** The sign-in or registration page, or signup's second step: its form is the page. Every other page links to the first two. */
    authPage?: "login" | "register" | "organization";
    /** The page's own form carries a Turnstile slot (the contact page). */
    turnstile?: boolean;
    /** A reading page with no buttons near its end: an ad may follow its content (src/seo.ts adUnitHtml). */
    adAfterContent?: boolean;
  }
): string {
  const baseDomain = (data.baseDomain || "labkiosk.org").toLowerCase().replace(/^\./, "");
  const contactEmail = (data.contactEmail || "contact@labkiosk.org").toLowerCase();
  const turnstileKey = data.turnstileSiteKey || null;
  const turnstileSlot = (id: string) => (turnstileKey ? `<div class="form-group turnstile-slot" id="${id}"></div>` : "");
  const loginTurnstileSlot = data.loginTurnstile === false ? "" : turnstileSlot("login-turnstile");
  // Only the registration page texts a code, and only it is given Firebase's settings and their CSP.
  const firebase = meta.authPage === "register" && data.firebase ? data.firebase : null;
  const phoneHint = "Without the country code or a leading 0. We text a code to this number to confirm it.";
  const smsHtml = firebase
    ? `
              <div class="code-row" style="margin-top: 8px;">
                <button type="button" class="btn btn-ghost" id="reg-sms-send">Text me a code</button>
              </div>
              <div id="reg-sms-code-group" hidden style="margin-top: 8px;">
                <label class="form-label" for="reg-sms-code">Six-digit code from the text message</label>
                <div class="code-row">
                  <input type="text" class="form-input" id="reg-sms-code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" placeholder="123456" style="font-family: var(--font-mono); letter-spacing: 0.2em;">
                  <button type="button" class="btn btn-ghost" id="reg-sms-verify">Verify</button>
                </div>
              </div>
              <div class="input-hint" id="reg-sms-status" role="status" aria-live="polite"></div>
              <div id="reg-sms-recaptcha"></div>`
    : "";
  // Turnstile's script, and the challenge each widget runs, load only on a page whose form has a slot.
  const turnstileOnPage =
    Boolean(turnstileKey) && (meta.turnstile === true || meta.authPage === "register" || (meta.authPage === "login" && Boolean(loginTurnstileSlot)));

  const banner = data.error
    ? `<div class="page-alert" role="alert" aria-live="polite">${escapeHtml(data.error)}</div>`
    : "";

  // ISO_DOWNLOAD_URL names a mirror; without one, /download offers each
  // architecture's ISO of the newest release it knows.
  const mirrorUrl = data.isoDownloadUrl ? safeHttpUrl(data.isoDownloadUrl) : null;
  const isoAction = `<a href="${escapeHtml(mirrorUrl || "/download")}"${mirrorUrl ? ' target="_blank" rel="noopener noreferrer"' : ""} class="btn btn-primary btn-block">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
        ${mirrorUrl ? "Download Latest Release (.ISO)" : "Choose the Latest Release (x86-64 or ARM64)"}
      </a>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(meta.title)}</title>
  <meta name="description" content="${escapeAttr(meta.description)}">
${FAVICON_LINK_HTML}${data.canonicalUrl ? landingSeoHeadHtml(data.canonicalUrl, contactEmail, data.nonce, meta.title, meta.description) : ""}${data.ads ? adsenseHeadHtml(data.nonce) : ""}  <meta name="theme-color" media="(prefers-color-scheme: light)" content="${PALETTE["--bg-base"][0]}">
  <meta name="theme-color" media="(prefers-color-scheme: dark)" content="${PALETTE["--bg-base"][1]}">
${themeHeadHtml(data.nonce)}
${FONT_LINKS}
  <link rel="stylesheet" href="${SITE_STYLESHEET_PATH}">
</head>
<body>
  <header>
    <a class="brand" href="/" aria-label="Lab Kiosk home">
      <div class="brand-logo" aria-hidden="true">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
      </div>
      <div class="brand-title">
        Lab Kiosk
        <span>OS &amp; Edge SaaS</span>
      </div>
    </a>

    <nav class="nav-links" aria-label="Main Navigation">
      <a href="/"${meta.activeNav ? "" : ' class="active"'}>Home</a>
      <a href="/features"${meta.activeNav === "features" ? ' class="active"' : ""}>Features</a>
      <a href="/specs"${meta.activeNav === "specs" ? ' class="active"' : ""}>Hardware</a>
      <a href="/pricing"${meta.activeNav === "pricing" ? ' class="active"' : ""}>Pricing</a>
      <a href="/download"${meta.activeNav === "download" ? ' class="active"' : ""}>Download</a>
      <a href="/docs"${meta.activeNav === "docs" ? ' class="active"' : ""}>Docs</a>
      <a href="/guides"${meta.activeNav === "guides" ? ' class="active"' : ""}>Guides</a>
      <a href="/about"${meta.activeNav === "about" ? ' class="active"' : ""}>About</a>
      <a href="/contact"${meta.activeNav === "contact" ? ' class="active"' : ""}>Contact</a>
    </nav>

    <div class="nav-actions">
      <a class="icon-link" href="${SOURCE_REPOSITORY_URL}" target="_blank" rel="noopener" aria-label="Lab Kiosk source code on GitHub" title="Source code on GitHub">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>
      </a>
      <button type="button" class="theme-toggle" data-action="toggle-theme" aria-label="Switch theme" title="Switch between light and dark">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 0 0 18z" fill="currentColor"/></svg>
      </button>
      <a class="btn btn-ghost nav-signin-btn" href="/login">Sign In</a>
      <a class="btn btn-primary nav-register-btn" href="/register">Get Started</a>
      <button class="mobile-menu-btn" id="mobile-toggle" aria-label="Toggle navigation menu" aria-expanded="false" data-action="toggle-drawer">
        <svg class="icon-menu" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
        <svg class="icon-close" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" style="display: none;"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
      </button>
    </div>
  </header>

  <!-- Mobile Drawer & Backdrop -->
  <div class="mobile-drawer-backdrop" id="mobile-drawer-backdrop" data-action="close-drawer"></div>
  <div class="mobile-drawer" id="mobile-drawer" aria-label="Mobile Navigation" role="dialog" aria-modal="true">
    <div class="mobile-drawer-header">
      <div class="brand">
        <div class="brand-logo">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
        </div>
        <div class="brand-title">Lab Kiosk</div>
      </div>
      <button class="drawer-close-btn" data-action="close-drawer" aria-label="Close menu">&times;</button>
    </div>
    <nav class="mobile-drawer-nav">
      <a href="/" data-action="close-drawer">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/></svg>
        Home
      </a>
      <a href="/features" data-action="close-drawer">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
        Features
      </a>
      <a href="/specs" data-action="close-drawer">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><line x1="9" y1="1" x2="9" y2="4"/><line x1="15" y1="1" x2="15" y2="4"/><line x1="9" y1="20" x2="9" y2="23"/><line x1="15" y1="20" x2="15" y2="23"/><line x1="20" y1="9" x2="23" y2="9"/><line x1="20" y1="14" x2="23" y2="14"/><line x1="1" y1="9" x2="4" y2="9"/><line x1="1" y1="14" x2="4" y2="14"/></svg>
        Hardware Specs
      </a>
      <a href="/pricing" data-action="close-drawer">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
        Pricing
      </a>
      <a href="/download" data-action="close-drawer">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
        Download ISO
      </a>
      <a href="/docs" data-action="close-drawer">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
        Documentation
      </a>
      <a href="/guides" data-action="close-drawer">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>
        Guides
      </a>
      <a href="/#simulator" data-action="close-drawer">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="14" rx="2"/><polyline points="8 21 16 21 12 17"/></svg>
        Live Simulator
      </a>
      <a href="/about" data-action="close-drawer">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
        About Us
      </a>
      <a href="/contact" data-action="close-drawer">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
        Contact
      </a>
      <a href="${SOURCE_REPOSITORY_URL}" target="_blank" rel="noopener" data-action="close-drawer">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>
        Source code on GitHub
      </a>
    </nav>
    <div class="mobile-drawer-actions">
      <a class="btn btn-primary btn-block" href="/register">Register Organization</a>
      <a class="btn btn-ghost btn-block" href="/login">Operator Sign In</a>
    </div>
  </div>

  <main>
    ${banner}
    ${
      meta.authPage === "login"
        ? `<section class="auth-page">
      <div class="modal-box">
        <h1 class="modal-title">Admin &amp; Staff Sign In</h1>
        <p class="modal-sub">Sign in to manage your organization's workstations.</p>
        <div class="alert-box" id="login-alert" role="alert"></div>
        ${ssoOptionsHtml(data.sso)}<form id="login-form">
          <div class="form-group">
            <label class="form-label" for="login-email">Email Address</label>
            <input type="email" class="form-input" id="login-email" required placeholder="you@example.com" autocomplete="email">
          </div>
          <div class="form-group">
            <label class="form-label" for="login-password">Password</label>
            <input type="password" class="form-input" id="login-password" required placeholder="••••••••" autocomplete="current-password">
          </div>
          ${loginTurnstileSlot}
          <button type="submit" class="btn btn-primary btn-block" style="margin-top: 10px;">Sign In to Admin Console</button>
        </form>
        <form id="login-2fa-form" hidden>
          <div class="notice-box" id="login-2fa-notice" role="status"></div>
          <button type="button" class="btn btn-primary btn-block" id="login-2fa-passkey" hidden style="margin-bottom: 14px;">Use your passkey</button>
          <div class="form-group">
            <label class="form-label" for="login-2fa-code" id="login-2fa-label">Sign-in code</label>
            <input type="text" class="form-input" id="login-2fa-code" required inputmode="numeric" autocomplete="one-time-code" maxlength="11" placeholder="123456" style="font-family: var(--font-mono); letter-spacing: 0.2em;">
          </div>
          <div class="form-group">
            <label class="check-row"><input type="checkbox" id="login-2fa-trust"> <span>Trust this browser for 30 days</span></label>
          </div>
          <button type="submit" class="btn btn-primary btn-block">Verify and sign in</button>
          <div class="code-row" style="margin-top: 10px;">
            <button type="button" class="btn btn-ghost" id="login-2fa-email">Email me a code instead</button>
            <button type="button" class="btn btn-ghost" id="login-2fa-back">Start over</button>
          </div>
          <p class="modal-sub" id="login-2fa-recovery" style="margin: 12px 0 0;">Lost your phone? Enter one of your recovery codes instead of the six digits.</p>
        </form>
        <div class="modal-switch">
          New organization? <a href="/register">Register your organization</a>
        </div>
      </div>
    </section>`
        : meta.authPage === "register" && !firebase
          ? `<section class="auth-page">
      <div class="modal-box">
        <h1 class="modal-title">Registration Is Closed for Now</h1>
        <p class="modal-sub">New accounts need a phone number confirmed by a texted code, and that is not available at the moment. Please try again later or <a href="/contact">write to us</a>.</p>
        <div class="modal-switch">
          Already registered? <a href="/login">Sign in</a>
        </div>
      </div>
    </section>`
        : meta.authPage === "register"
          ? `<section class="auth-page">
      <div class="modal-box modal-wide">
        <h1 class="modal-title">Create Your Account</h1>
        <p class="modal-sub">Step 1 of 2. After you sign in, you enter your organization's name and address. The Free plan covers ${PRICING.freeWorkstations} workstations; you can choose another plan any time.</p>
        <div class="alert-box" id="register-alert" role="alert"></div>
        <div class="notice-box" id="register-done" role="status"></div>
        <form id="register-form">
          <div class="form-group">
            <label class="form-label" for="reg-contact-name">Full name</label>
            <input type="text" class="form-input" id="reg-contact-name" required maxlength="120" placeholder="Jane Smith" autocomplete="name">
          </div>
          <div class="form-group">
            <label class="form-label" for="reg-phone">Phone number</label>
            <div class="phone-row">
              <div class="dial-picker">
                <button type="button" class="form-input dial-button" id="reg-dial-button" aria-haspopup="listbox" aria-expanded="false" aria-controls="reg-dial-panel" aria-label="Country calling code">
                  <span class="flag" id="reg-dial-flag" aria-hidden="true"></span>
                  <span id="reg-dial-code">Code</span>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>
                </button>
                <div class="dial-panel" id="reg-dial-panel" hidden>
                  <input type="search" class="form-input" id="reg-dial-search" placeholder="Search by country or code" autocomplete="off" role="combobox" aria-expanded="true" aria-controls="reg-dial-list" aria-autocomplete="list" aria-label="Search countries">
                  <ul class="dial-list" id="reg-dial-list" role="listbox" aria-label="Countries"></ul>
                </div>
              </div>
              <input type="tel" class="form-input" id="reg-phone" required inputmode="numeric" maxlength="20" placeholder="98765 43210" autocomplete="tel-national" aria-describedby="reg-phone-hint reg-phone-error">
            </div>
            <div class="input-hint" id="reg-phone-hint">${phoneHint}</div>
            <div class="field-error" id="reg-phone-error" role="alert"></div>${smsHtml}
          </div>
          <div class="form-group">
            <label class="form-label" for="reg-email">Work email (your sign-in)</label>
            <div class="code-row">
              <input type="email" class="form-input" id="reg-email" required placeholder="jane@greenwood.example" autocomplete="email">
              <button type="button" class="btn btn-ghost" id="reg-send-code">Send code</button>
            </div>
          </div>
          ${turnstileSlot("reg-turnstile")}
          <div class="form-group">
            <label class="form-label" for="reg-code">Six-digit code from that email</label>
            <input type="text" class="form-input" id="reg-code" required inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" placeholder="123456" style="font-family: var(--font-mono); letter-spacing: 0.2em;">
          </div>
          <div class="form-group">
            <label class="form-label" for="reg-password">Password</label>
            <input type="password" class="form-input" id="reg-password" required minlength="12" placeholder="••••••••" autocomplete="new-password">
            <div class="input-hint">At least 12 characters, with letters and numbers.</div>
          </div>

          <div class="form-group">
            <label class="form-label" for="reg-subdomain">Console address</label>
            <div class="code-row">
              <input type="text" class="form-input" id="reg-subdomain" required minlength="3" maxlength="63" pattern="[a-z0-9]+(-+[a-z0-9]+)*" placeholder="greenwood" autocomplete="off" autocapitalize="none" spellcheck="false" aria-describedby="reg-subdomain-hint">
              <span class="input-hint">.${escapeHtml(baseDomain)}</span>
            </div>
            <div class="input-hint" id="reg-subdomain-hint">Lower-case letters, numbers and hyphens. Your workstations and your public page use this address, and it cannot be changed later.</div>
          </div>
          <div class="form-group">
            <label class="check-row"><input type="checkbox" id="reg-terms" required> <span>I accept the <a href="/terms" target="_blank" rel="noopener">Terms of Service</a>, including the <a href="/content-policy" target="_blank" rel="noopener">Content Policy</a> and the <a href="/dpa" target="_blank" rel="noopener">Data Processing Agreement</a>, and the <a href="/privacy" target="_blank" rel="noopener">Privacy Policy</a>.</span></label>
          </div>
          <button type="submit" class="btn btn-primary btn-block" style="margin-top: 10px;">Create Account</button>
        </form>
        <div class="modal-switch">
          Already registered? <a href="/login">Sign in</a>
        </div>
      </div>
    </section>`
        : meta.authPage === "organization"
          ? data.organization && !data.organization.owner
            ? `<section class="auth-page">
      <div class="modal-box">
        <h1 class="modal-title">Almost Ready</h1>
        <p class="modal-sub">The person who registered ${escapeHtml(data.organization.host)} has not entered the organization's details yet. The console opens once they have.</p>
        <form class="modal-switch" action="/api/auth/logout" method="POST">
          Not your account? <button type="submit" class="modal-switch-button">Sign out</button>
        </form>
      </div>
    </section>`
            : `<section class="auth-page">
      <div class="modal-box modal-wide">
        <h1 class="modal-title">Set Up Your Organization</h1>
        <p class="modal-sub">Step 2 of 2 for ${escapeHtml(data.organization?.host ?? "your console")}. Invoices and your public page use these details.</p>
        <div class="alert-box" id="register-alert" role="alert"></div>
        <form id="organization-form">
          <div class="form-legend">Organization</div>
          <div class="form-split">
            <div class="form-group">
              <label class="form-label" for="reg-name">Organization name</label>
              <input type="text" class="form-input" id="reg-name" required maxlength="120" placeholder="Greenwood Holdings" autocomplete="organization">
            </div>
            <div class="form-group">
              <label class="form-label" for="reg-legal-name">Legal or billing name <span class="input-hint">(optional)</span></label>
              <input type="text" class="form-input" id="reg-legal-name" maxlength="160" placeholder="Greenwood Holdings Pvt Ltd">
            </div>
          </div>
          <div class="form-split">
            <div class="form-group">
              <label class="form-label" for="reg-type">Type</label>
              <select class="form-input" id="reg-type">
                <option value="business">Business</option>
                <option value="government">Government or public body</option>
                <option value="library">Library</option>
                <option value="education">Education</option>
                <option value="nonprofit">Non-profit</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="reg-workstations">Expected workstations</label>
              <input type="number" class="form-input" id="reg-workstations" min="1" max="100000" placeholder="40" inputmode="numeric">
            </div>
          </div>

          <div class="form-legend">Address &amp; billing</div>
          <div class="form-group">
            <label class="form-label" for="reg-country">Country</label>
            <select class="form-input" id="reg-country" required autocomplete="country" disabled aria-describedby="reg-country-error">
              <option value="">Loading countries…</option>
            </select>
            <div class="field-error" id="reg-country-error" role="alert"></div>
          </div>
          <div class="form-group">
            <label class="form-label" for="reg-address1">Street address</label>
            <input type="text" class="form-input" id="reg-address1" required maxlength="200" autocomplete="address-line1">
          </div>
          <div class="form-group">
            <label class="form-label" for="reg-address2">Address line 2 <span class="input-hint">(optional)</span></label>
            <input type="text" class="form-input" id="reg-address2" maxlength="200" autocomplete="address-line2">
          </div>
          <div class="form-split">
            <div class="form-group">
              <label class="form-label" for="reg-city">City</label>
              <input type="text" class="form-input" id="reg-city" required maxlength="100" autocomplete="address-level2">
            </div>
            <div class="form-group">
              <label class="form-label" for="reg-region" id="reg-region-label">State or region</label>
              <select class="form-input" id="reg-region-select" autocomplete="address-level1" hidden></select>
              <input type="text" class="form-input" id="reg-region" maxlength="100" autocomplete="address-level1">
            </div>
          </div>
          <div class="form-split">
            <div class="form-group">
              <label class="form-label" for="reg-postal"><span id="reg-postal-label">Postal code</span> <span class="input-hint" id="reg-postal-optional" hidden>(optional)</span></label>
              <input type="text" class="form-input" id="reg-postal" required maxlength="20" autocomplete="postal-code" aria-describedby="reg-postal-error">
              <div class="field-error" id="reg-postal-error" role="alert"></div>
            </div>
            <div class="form-group">
              <label class="form-label" for="reg-tax-id"><span id="reg-tax-label">Tax ID</span> <span class="input-hint">(optional)</span></label>
              <input type="text" class="form-input" id="reg-tax-id" maxlength="40" aria-describedby="reg-tax-error">
              <div class="field-error" id="reg-tax-error" role="alert"></div>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="reg-billing-email">Billing email <span class="input-hint">(optional)</span></label>
            <input type="email" class="form-input" id="reg-billing-email" autocomplete="email">
          </div>
          <div class="form-group">
            <label class="form-label" for="reg-notes">Anything we should know? <span class="input-hint">(optional)</span></label>
            <textarea class="form-input" id="reg-notes" rows="3" maxlength="1000" placeholder="Where the workstations are, when you want to start, licensing questions..."></textarea>
          </div>
          <button type="submit" class="btn btn-primary btn-block" style="margin-top: 10px;">Open My Console</button>
        </form>
        <form class="modal-switch" action="/api/auth/logout" method="POST">
          Not your account? <button type="submit" class="modal-switch-button">Sign out</button>
        </form>
      </div>
    </section>`
          : meta.mainHtml + endOfPageAdHtml(data, meta.adAfterContent === true)
    }
  </main>

  <!-- The home page demo's dialog: what a demo button would do, and the address to broadcast -->
  <div class="modal-overlay" id="sim-modal" role="dialog" aria-modal="true" aria-labelledby="sim-modal-title">
    <div class="modal-box">
      <button class="modal-close" data-action="close-modal" data-modal="sim" aria-label="Close dialog">✕</button>
      <h2 class="modal-title" id="sim-modal-title">Demo</h2>
      <p class="modal-sub" id="sim-modal-text" aria-live="polite"></p>
      <form id="sim-broadcast-form" hidden>
        <div class="form-group">
          <label class="form-label" for="sim-broadcast-url">Page address</label>
          <input type="url" class="form-input" id="sim-broadcast-url" required value="https://intranet.example.com" placeholder="https://intranet.example.com">
        </div>
        <button type="submit" class="btn btn-primary btn-block">Broadcast to Every Screen</button>
      </form>
      <button type="button" class="btn btn-primary btn-block" id="sim-modal-ok" data-action="close-modal" data-modal="sim">OK</button>
    </div>
  </div>

  <!-- ISO Download Modal -->
  <div class="modal-overlay" id="iso-modal" role="dialog" aria-modal="true" aria-labelledby="iso-modal-title">
    <div class="modal-box" style="max-width: 540px;">
      <button class="modal-close" data-action="close-modal" data-modal="iso" aria-label="Close dialog">✕</button>
      <h2 class="modal-title" id="iso-modal-title">Download Lab Kiosk ISO</h2>
      <p class="modal-sub">Flash to a USB drive and boot any PC or Thin Client.</p>
      <div style="background: var(--bg-surface); border: 1px solid var(--border); border-radius: 12px; padding: 20px; margin-bottom: 20px; text-align: left;">
        <h3 style="font-size: 14px; margin-bottom: 8px; color: var(--accent-text);">Step 1: Write ISO to USB Drive</h3>
        <p style="font-size: 13px; color: var(--muted); line-height: 1.5; margin-bottom: 14px;">
          Download <code>${RELEASE_ISO_NAME}</code> (Intel and AMD PCs) or <code>${ARM64_RELEASE_ISO_NAME}</code> (64-bit ARM computers that boot with UEFI) and flash it to a 2 GB+ USB drive using <strong>Rufus</strong> (Windows, DD image mode) or <strong>balenaEtcher</strong> (Mac/Linux).
        </p>
        <h3 style="font-size: 14px; margin-bottom: 8px; color: var(--accent-text);">Step 2: Boot Client &amp; First-Boot Wizard</h3>
        <p style="font-size: 13px; color: var(--muted); line-height: 1.5;">
          Boot your PC from USB. On first boot, the setup wizard prompts for your <strong>Organization Subdomain</strong>, <strong>PC Identifier (e.g. PC-01)</strong>, and <strong>Enrollment Key</strong>. Once verified, the workstation permanently links to your cloud dashboard!
        </p>
      </div>
      ${isoAction}
    </div>
  </div>

  <footer>
    <div class="footer-content">
      <div class="footer-col">
        <div class="brand" style="margin-bottom: 12px;">
          <div class="brand-logo">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
          </div>
          <span style="font-weight: 800; font-size: 16px; color: var(--text-main);">Lab Kiosk OS</span>
        </div>
        <p style="font-size: 13px; line-height: 1.6; margin-bottom: 12px;">
          Secure browser workstations for any organization. 100% RAM overlay, zero SSD degradation, and central control from Cloudflare's serverless edge.
        </p>
        <p style="font-size: 12px; color: var(--text-subtle);">
          Hosted globally at <code>${escapeHtml(baseDomain)}</code>
        </p>
      </div>

      <div class="footer-col">
        <h2>Stakeholders</h2>
        <ul>
          <li><a href="/#audiences" data-action="audience-tab" data-tab="tab-operators">For IT &amp; Operations</a></li>
          <li><a href="/#audiences" data-action="audience-tab" data-tab="tab-users">For End Users</a></li>
          <li><a href="/#audiences" data-action="audience-tab" data-tab="tab-universities">For Education</a></li>
          <li><a href="/#audiences" data-action="audience-tab" data-tab="tab-smc">For Leadership &amp; Finance</a></li>
          <li><a href="/#audiences" data-action="audience-tab" data-tab="tab-corporate">For CSR Donors</a></li>
        </ul>
      </div>

      <div class="footer-col">
        <h2>Platform</h2>
        <ul>
          <li><a href="/features">Core Features</a></li>
          <li><a href="/specs">Hardware Specs</a></li>
          <li><a href="/pricing">Pricing</a></li>
          <li><a href="/download">Download ISO</a></li>
          <li><a href="/docs">Documentation</a></li>
          <li><a href="/guides">Guides</a></li>
          <li><a href="${SOURCE_REPOSITORY_URL}" target="_blank" rel="noopener">Source code on GitHub</a></li>
          <li><a href="/#faq">FAQ</a></li>
          <li><a href="/about">About Us</a></li>
          <li><a href="/status">System status</a></li>
        </ul>
      </div>

      <div class="footer-col">
        <h2>Global Contact</h2>
        <ul>
          <li><span style="color: var(--text-muted); font-size: 13px;">General:</span> <a href="mailto:${escapeHtml(contactEmail)}">${escapeHtml(contactEmail)}</a></li>
          <li><span style="color: var(--text-muted); font-size: 13px;">Support:</span> <a href="mailto:support@labkiosk.org">support@labkiosk.org</a></li>
          <li><span style="color: var(--text-muted); font-size: 13px;">Partners:</span> <a href="mailto:partners@labkiosk.org">partners@labkiosk.org</a></li>
          <li><a href="/contact" style="color: var(--accent-text); font-weight: 600; margin-top: 6px; display: inline-block;">Contact Us &rarr;</a></li>
        </ul>
      </div>
    </div>

    <div class="footer-bottom">
      <div>&copy; 2026 Lab Kiosk OS by <a href="${OPERATOR_URL}">${OPERATOR_NAME}</a> • Free on ${PRICING.freeWorkstations} workstations • ${PRICING.trialDays}-day free trial • Free for verified education institutions • <a href="/pricing">Plans &amp; pricing</a></div>
      <div style="display: flex; gap: 16px; flex-wrap: wrap;">
        <a href="/login">Sign In</a>
        <a href="/register">Register Organization</a>
        <a href="/privacy">Privacy Policy</a>
        <a href="/terms">Terms of Service</a>
        <a href="/content-policy">Content Policy</a>
        <a href="/dpa">Data Processing Agreement</a>
        <a href="/refunds">Refund &amp; Cancellation</a>
        <button type="button" class="footer-link-button" id="cookie-settings-link" data-action="cookie-settings" hidden>Cookie Settings</button>
        <a href="/#security">Security</a>
      </div>
    </div>
  </footer>

  <div class="cookie-banner" id="cookie-banner" role="region" aria-label="Cookie choice" hidden>
    <p>We use Google Analytics to count visits to these pages, and nothing is sent to Google Analytics unless you accept. Some pages show ads from Google AdSense, which uses cookies as our <a href="/privacy#advertising">Privacy Policy</a> explains.</p>
    <div class="cookie-banner-actions">
      <button type="button" class="btn btn-ghost btn-sm" data-action="cookie-reject">Reject</button>
      <button type="button" class="btn btn-primary btn-sm" data-action="cookie-accept">Accept</button>
    </div>
  </div>

  <script nonce="${escapeAttr(data.nonce)}">
    function openModal(id) {
      const el = document.getElementById(id);
      if (el) el.classList.add('active');
    }
    function closeModal(id) {
      const el = document.getElementById(id);
      if (el) el.classList.remove('active');
    }

    // Mobile Navigation Drawer Toggle
    function toggleMobileNav(force) {
      const drawer = document.getElementById('mobile-drawer');
      const backdrop = document.getElementById('mobile-drawer-backdrop');
      const toggleBtn = document.getElementById('mobile-toggle');
      const iconMenu = toggleBtn ? toggleBtn.querySelector('.icon-menu') : null;
      const iconClose = toggleBtn ? toggleBtn.querySelector('.icon-close') : null;

      const isOpen = drawer ? drawer.classList.contains('active') : false;
      const willOpen = typeof force === 'boolean' ? force : !isOpen;

      if (drawer) drawer.classList.toggle('active', willOpen);
      if (backdrop) backdrop.classList.toggle('active', willOpen);
      if (toggleBtn) toggleBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
      if (iconMenu) iconMenu.style.display = willOpen ? 'none' : 'block';
      if (iconClose) iconClose.style.display = willOpen ? 'block' : 'none';
      document.body.style.overflow = willOpen ? 'hidden' : '';
    }

    // One delegated listener replaces inline handlers: the Content-Security-Policy
    // allows only nonce-carrying script blocks, never on*= attributes.
    document.addEventListener('click', (event) => {
      const target = event.target.closest('[data-action]');
      if (!target) return;
      const action = target.dataset.action;
      if (action === 'open-modal') {
        event.preventDefault();
        openModal(target.dataset.modal + '-modal');
      } else if (action === 'close-modal') {
        closeModal(target.dataset.modal + '-modal');
      } else if (action === 'close-drawer') {
        toggleMobileNav(false);
      } else if (action === 'toggle-drawer') {
        toggleMobileNav();
      } else if (action === 'audience-tab') {
        switchAudienceTab(target.dataset.tab);
      } else if (action === 'sim-view') {
        setSimView(target.dataset.view);
      } else if (action === 'sim-broadcast') {
        simulateBroadcast();
      } else if (action === 'sim-app') {
        showSimMessage('User Portal demo', target.dataset.message);
      } else if (action === 'toggle-faq') {
        toggleFaq(target);
      } else if (action === 'cookie-accept') {
        recordCookieChoice(true);
      } else if (action === 'cookie-reject') {
        recordCookieChoice(false);
      } else if (action === 'cookie-settings') {
        document.getElementById('cookie-banner').hidden = false;
      }
    });

    // Website analytics consent. Zaraz is injected only on the public pages
    // (src/seo.ts) and its own modal is turned off in the dashboard, so this
    // bar asks instead, through the Zaraz Consent API, without blocking the
    // page. Where Zaraz is absent the bar and its footer link stay hidden.
    function zarazConsent() {
      const consent = window.zaraz && window.zaraz.consent;
      return consent && consent.APIReady ? consent : null;
    }
    function recordCookieChoice(accepted) {
      const consent = zarazConsent();
      if (!consent) return;
      consent.setAll(accepted);
      consent.sendQueuedEvents();
      document.getElementById('cookie-banner').hidden = true;
    }
    function initCookieConsent() {
      const consent = zarazConsent();
      if (!consent) return;
      document.getElementById('cookie-settings-link').hidden = false;
      // consent.getAll() reports false for an undecided purpose, so the
      // choice cookie (named in Zaraz's consent settings) says whether one was made.
      const decided = document.cookie.split('; ').some((c) => c.startsWith('zaraz-consent='));
      if (!decided && !consent.modal) document.getElementById('cookie-banner').hidden = false;
    }
    if (zarazConsent()) initCookieConsent();
    else document.addEventListener('zarazConsentAPIReady', initCookieConsent, { once: true });

    // Escape key closes modals and mobile drawer
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.modal-overlay.active').forEach(m => m.classList.remove('active'));
        toggleMobileNav(false);
      }
    });

    // Close on backdrop click
    document.querySelectorAll('.modal-overlay').forEach(m => {
      m.addEventListener('click', (e) => {
        if (e.target === m) m.classList.remove('active');
      });
    });

    // Open the modal requested by the server
    const requestedModal = ${escapeJson(data.openModal || null)};
    if (requestedModal === 'iso') {
      openModal(requestedModal + '-modal');
    }

    // Stakeholder tab switcher
    function switchAudienceTab(tabId) {
      document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
      const activeContent = document.getElementById(tabId);
      if (activeContent) activeContent.classList.add('active');
      const buttons = document.querySelectorAll('.tab-btn');
      const tabMap = {
        'tab-operators': 0,
        'tab-users': 1,
        'tab-universities': 2,
        'tab-smc': 3,
        'tab-corporate': 4
      };
      if (buttons[tabMap[tabId]]) buttons[tabMap[tabId]].classList.add('active');
    }

    // Simulator view switcher
    function setSimView(view) {
      const p = document.getElementById('sim-view-portal');
      const t = document.getElementById('sim-view-operator');
      const c = document.getElementById('sim-view-curtain');
      const bp = document.getElementById('sim-btn-portal');
      const bt = document.getElementById('sim-btn-operator');
      const bc = document.getElementById('sim-btn-curtain');
      
      p.style.display = view === 'portal' ? 'block' : 'none';
      t.style.display = view === 'operator' ? 'block' : 'none';
      c.style.display = view === 'curtain' ? 'block' : 'none';

      bp.classList.toggle('active', view === 'portal');
      bt.classList.toggle('active', view === 'operator');
      bc.classList.toggle('active', view === 'curtain');
    }

    // The demo's dialog. It used to be the browser's own alert and prompt
    // boxes, which carry the browser's wording and look like nothing else here.
    function showSimMessage(title, text) {
      document.getElementById('sim-modal-title').textContent = title;
      document.getElementById('sim-modal-text').textContent = text;
      document.getElementById('sim-broadcast-form').hidden = true;
      const ok = document.getElementById('sim-modal-ok');
      ok.hidden = false;
      openModal('sim-modal');
      ok.focus();
    }

    function simulateBroadcast() {
      document.getElementById('sim-modal-title').textContent = 'Broadcast a page';
      document.getElementById('sim-modal-text').textContent = 'Enter the address to open on every workstation screen.';
      document.getElementById('sim-broadcast-form').hidden = false;
      document.getElementById('sim-modal-ok').hidden = true;
      openModal('sim-modal');
      const field = document.getElementById('sim-broadcast-url');
      field.focus();
      field.select();
    }

    document.getElementById('sim-broadcast-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const url = document.getElementById('sim-broadcast-url').value.trim();
      if (url) showSimMessage('Broadcast sent', 'Every workstation screen is navigating to ' + url);
    });

    // FAQ Accordion Toggle
    function toggleFaq(el) {
      const item = el.parentElement;
      item.classList.toggle('open');
    }

    // Cloudflare Turnstile, when the platform turned it on: one widget in front of
    // the registration code, one in front of the contact form's code and one in
    // front of sign-in. A token works once, so each widget is reset after every attempt.
    const TURNSTILE_SITE_KEY = ${escapeJson(turnstileKey)};
    // Firebase's public web settings, on the registration page when it texts a code to the phone.
    const FIREBASE = ${escapeJson(firebase)};
    const FIREBASE_SDK = ${escapeJson(`${FIREBASE_SDK_ORIGIN}/firebasejs/${FIREBASE_SDK_VERSION}`)};
    const turnstileWidgets = {};
    window.lkTurnstileReady = function () {
      const actions = { 'reg-turnstile': 'signup', 'contact-turnstile': 'contact', 'login-turnstile': 'login' };
      Object.keys(actions).forEach((id) => {
        if (document.getElementById(id) && window.turnstile) {
          turnstileWidgets[id] = window.turnstile.render('#' + id, {
            sitekey: TURNSTILE_SITE_KEY,
            action: actions[id]
          });
        }
      });
    };
    function turnstileToken(id) {
      if (!TURNSTILE_SITE_KEY) return '';
      return window.turnstile && turnstileWidgets[id] !== undefined ? (window.turnstile.getResponse(turnstileWidgets[id]) || '') : '';
    }
    function turnstileReset(id) {
      if (window.turnstile && turnstileWidgets[id] !== undefined) window.turnstile.reset(turnstileWidgets[id]);
    }

    // The contact page: a code proves the sender's address, then the message is
    // filed into the platform's mail and answered by email.
    const contactForm = document.getElementById('contact-form');
    if (contactForm) {
      const contactAlert = document.getElementById('contact-alert');
      const contactDone = document.getElementById('contact-done');
      const contactSend = document.getElementById('contact-send-code');
      const contactMessage = document.getElementById('contact-message');
      const contactCount = document.getElementById('contact-count');
      function contactError(message) {
        contactAlert.textContent = message;
        contactAlert.style.display = 'block';
        contactAlert.scrollIntoView({ block: 'nearest' });
      }
      function contactCountShow() {
        contactCount.textContent = contactMessage.value.length + ' / ' + contactMessage.maxLength;
      }
      contactMessage.addEventListener('input', contactCountShow);
      contactCountShow();
      // A link such as /contact?reason=sales arrives with that reason chosen.
      const wantedReason = new URLSearchParams(window.location.search).get('reason');
      const reasonSelect = document.getElementById('contact-reason');
      if (wantedReason && Array.from(reasonSelect.options).some((o) => o.value === wantedReason)) reasonSelect.value = wantedReason;
      // Become a reseller asks for the listing's details as well.
      const resellerFields = document.getElementById('contact-reseller');
      function resellerShow() {
        resellerFields.hidden = reasonSelect.value !== 'reseller';
      }
      reasonSelect.addEventListener('change', resellerShow);
      resellerShow();
      // "Report this page" on an organization's hosted page arrives with that page's address.
      const reported = new URLSearchParams(window.location.search).get('report');
      if (reported && /^https?:\\/\\/\\S{1,500}$/.test(reported) && !contactMessage.value) {
        contactMessage.value = 'I am reporting this page: ' + reported + '\\n\\nWhat is wrong with it: ';
        contactCountShow();
      }

      contactSend.addEventListener('click', async () => {
        const emailInput = document.getElementById('contact-email');
        const email = emailInput.value.trim();
        contactAlert.style.display = 'none';
        if (!email || !emailInput.checkValidity()) {
          contactError('Enter your email address first.');
          return;
        }
        const token = turnstileToken('contact-turnstile');
        if (TURNSTILE_SITE_KEY && !token) {
          contactError('Complete the check under your email address first.');
          return;
        }
        contactSend.disabled = true;
        try {
          const res = await fetch('/api/contact/email-code', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, turnstileToken: token })
          });
          turnstileReset('contact-turnstile');
          const data = await res.json();
          if (res.ok && data.status === 'ok') {
            contactSend.textContent = 'Code sent';
            document.getElementById('contact-code').focus();
            // A new code may be asked for after a minute.
            setTimeout(() => { contactSend.disabled = false; contactSend.textContent = 'Resend code'; }, 60000);
            return;
          }
          contactError(data.error || 'The code could not be sent.');
        } catch (err) {
          contactError('Network error while sending the code.');
        }
        contactSend.disabled = false;
      });

      contactForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        contactAlert.style.display = 'none';
        const payload = {
          name: document.getElementById('contact-name').value.trim(),
          organization: document.getElementById('contact-org').value.trim(),
          email: document.getElementById('contact-email').value.trim(),
          emailCode: document.getElementById('contact-code').value.trim(),
          reason: reasonSelect.value,
          message: contactMessage.value.trim()
        };
        if (reasonSelect.value === 'reseller') {
          for (const field of ['phone', 'state', 'city', 'website', 'stocks']) {
            payload[field] = document.getElementById('contact-' + field).value.trim();
          }
          if (!payload.organization || !payload.phone || !payload.state || !payload.city) {
            contactError('A reseller listing needs your company name (under Organization), a phone number, the state and the city.');
            return;
          }
        }
        if (!payload.name || !payload.email || !payload.message) {
          contactError('Your name, email address and a message are required.');
          return;
        }
        if (!/^[0-9]{6}$/.test(payload.emailCode)) {
          contactError('Enter the six-digit code we emailed you. Use Send code if you do not have one.');
          return;
        }
        const submit = document.getElementById('contact-submit');
        submit.disabled = true;
        try {
          const res = await fetch('/api/contact', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          const data = await res.json();
          if (res.ok && data.status === 'ok') {
            contactForm.hidden = true;
            contactDone.textContent = 'Thank you. Your message is with us under reference ' + data.reference + '. We sent a receipt to ' + payload.email + ' and will reply there.';
            contactDone.style.display = 'block';
            contactDone.scrollIntoView({ block: 'nearest' });
            return;
          }
          contactError(data.error || 'Your message could not be sent.');
        } catch (err) {
          contactError('Network error. Please try again.');
        }
        submit.disabled = false;
      });
    }

    const BASE_DOMAIN = ${escapeJson(baseDomain)};

    /**
     * Which organization this page is showing, if any.
     *
     * The sign-in POST goes to /api/auth/login with no query string, so the
     * server cannot see the ?tenant= that put this page on screen. On a real
     * subdomain the Host header carries it; on a dev host, and on the apex
     * with ?tenant=, nothing did -- which is why signing in to reach the demo
     * console still landed on /super.
     *
     * This is a hint for where to go next, not a claim of access: the server
     * decides what to do with it, and every console is guarded on arrival.
     */
    function currentTenantSlug() {
      const named = new URLSearchParams(window.location.search).get('tenant');
      if (named) return named;
      const host = window.location.hostname;
      const suffix = '.' + BASE_DOMAIN;
      if (host.endsWith(suffix)) {
        const prefix = host.slice(0, -suffix.length);
        if (prefix && prefix.indexOf('.') === -1) return prefix;
      }
      return '';
    }

    // The sign-in page (/login). A named organization (?tenant=, on a dev host or the apex) is
    // carried onto it from any other page, as the dialog it replaced kept the address.
    const namedTenant = new URLSearchParams(window.location.search).get('tenant');
    if (namedTenant) {
      document.querySelectorAll('a[href="/login"]').forEach((link) => {
        link.setAttribute('href', '/login?tenant=' + encodeURIComponent(namedTenant));
      });
    }
    if (document.getElementById('login-form')) {
    // Login Form Submission
    document.getElementById('login-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('login-email').value.trim();
      const password = document.getElementById('login-password').value;
      const alertBox = document.getElementById('login-alert');
      alertBox.style.display = 'none';
      const token = turnstileToken('login-turnstile');
      if (TURNSTILE_SITE_KEY && document.getElementById('login-turnstile') && !token) {
        alertBox.textContent = 'Complete the check above the button first.';
        alertBox.style.display = 'block';
        return;
      }

      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password, tenant: currentTenantSlug(), turnstileToken: token })
        });
        turnstileReset('login-turnstile');
        const data = await res.json();
        if (data.status === 'ok') {
          // The server decides. It is the only side that knows which host this
          // request arrived on and which consoles the account may open. This used
          // to be worked out here, and sent every super admin to /super whatever
          // subdomain they had signed in on.
          window.location.href = data.redirect || '/admin';
        } else if (data.status === 'two_factor') {
          showSecondStep(data);
        } else {
          alertBox.textContent = data.error || 'Login failed';
          alertBox.style.display = 'block';
        }
      } catch (err) {
        alertBox.textContent = 'Network error during login';
        alertBox.style.display = 'block';
      }
    });

    // The second step of a two-factor sign-in: the app's code, an emailed one, or a recovery code.
    const loginForm = document.getElementById('login-form');
    const ssoOptions = document.getElementById('login-sso');
    const secondForm = document.getElementById('login-2fa-form');
    const secondNotice = document.getElementById('login-2fa-notice');
    let loginChallenge = '';
    function loginError(message) {
      const alertBox = document.getElementById('login-alert');
      alertBox.textContent = message;
      alertBox.style.display = 'block';
    }
    // The second step leads with a passkey, then an authenticator app, then an emailed code.
    const passkeyButton = document.getElementById('login-2fa-passkey');
    const passkeysWork = Boolean(window.PublicKeyCredential && navigator.credentials);
    function showSecondStep(data) {
      const byEmail = data.method === 'email';
      const byPasskey = data.method === 'passkey' && passkeysWork;
      loginChallenge = data.challenge;
      loginForm.hidden = true;
      if (ssoOptions) ssoOptions.hidden = true;
      secondForm.hidden = false;
      secondNotice.textContent = byEmail
        ? 'We emailed a six-digit code to ' + data.sentTo + '. Enter it below.'
        : byPasskey
          ? 'Your account has a passkey. Use it to finish signing in' + (data.app ? ', or enter a code from your authenticator app.' : ', or have a code emailed to you.')
          : data.app
            ? 'Your account uses two-factor sign-in. Enter the six-digit code from your authenticator app.'
            : 'This browser cannot use your passkey. Have a code emailed to you and enter it below.';
      passkeyButton.hidden = !byPasskey;
      document.getElementById('login-2fa-label').textContent = byEmail ? 'Code from the email' : data.app ? 'Code from your authenticator app' : 'Code from the email';
      document.getElementById('login-2fa-email').textContent = byEmail ? 'Send a new code' : 'Email me a code instead';
      document.getElementById('login-2fa-recovery').hidden = !data.app;
      secondNotice.style.display = 'block';
      document.getElementById('login-2fa-code').value = '';
      if (byPasskey) passkeyButton.focus();
      else document.getElementById('login-2fa-code').focus();
    }
    function fromB64url(value) {
      const text = atob(value.replace(/-/g, '+').replace(/_/g, '/'));
      return Uint8Array.from(text, (c) => c.charCodeAt(0));
    }
    function toB64url(buffer) {
      let text = '';
      new Uint8Array(buffer).forEach((b) => { text += String.fromCharCode(b); });
      return btoa(text).replace(/\\+/g, '-').replace(/\\//g, '_').replace(/=+$/, '');
    }
    passkeyButton.addEventListener('click', async () => {
      document.getElementById('login-alert').style.display = 'none';
      passkeyButton.disabled = true;
      try {
        const asked = await fetch('/api/auth/login/passkey', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ challenge: loginChallenge })
        });
        const options = await asked.json();
        if (!asked.ok) {
          loginError(options.error || 'The passkey could not be used.');
          if (asked.status === 401) startOver();
          return;
        }
        let credential;
        try {
          credential = await navigator.credentials.get({
            publicKey: {
              challenge: fromB64url(options.challenge),
              rpId: options.rpId,
              timeout: options.timeout,
              userVerification: options.userVerification,
              allowCredentials: options.allowCredentials.map((c) => ({ type: c.type, id: fromB64url(c.id) }))
            }
          });
        } catch (err) {
          loginError('The passkey was not used. Try again, or use a code instead.');
          return;
        }
        const res = await fetch('/api/auth/login/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            challenge: loginChallenge,
            trustBrowser: document.getElementById('login-2fa-trust').checked,
            passkey: {
              id: toB64url(credential.rawId),
              clientDataJSON: toB64url(credential.response.clientDataJSON),
              authenticatorData: toB64url(credential.response.authenticatorData),
              signature: toB64url(credential.response.signature)
            }
          })
        });
        const data = await res.json();
        if (data.status === 'ok') {
          window.location.href = data.redirect || '/admin';
          return;
        }
        loginError(data.error || 'The passkey was not accepted.');
        if (res.status === 401) startOver();
      } catch (err) {
        loginError('Network error during sign-in');
      } finally {
        passkeyButton.disabled = false;
      }
    });
    function startOver() {
      loginChallenge = '';
      secondForm.hidden = true;
      loginForm.hidden = false;
      if (ssoOptions) ssoOptions.hidden = false;
      document.getElementById('login-password').value = '';
      document.getElementById('login-password').focus();
    }

    // Back from Google or Microsoft (src/sso.ts): the callback left a one-time code, or why it
    // refused, in the address. Both leave the address at once; the code is redeemed on this host,
    // in this browser, and answers as a password sign-in does: the console, or the second step.
    const SSO_ERRORS = {
      cancelled: 'The sign-in with your work account was cancelled.',
      unavailable: 'Single sign-on is not available for this organization right now. Sign in with your password.',
      directory: 'That account is not in a directory this organization allows. Choose your work account.',
      no_account: 'No staff account of this organization uses that email address. Ask an administrator to add you.',
      locked: 'Too many failed sign-in attempts. Try again in a few minutes.',
      provider: 'Google or Microsoft could not complete the sign-in. Try again.',
      identity: 'The sign-in could not be verified. Try again.'
    };
    (function finishSingleSignOn() {
      const params = new URLSearchParams(window.location.search);
      const code = params.get('sso');
      const refused = params.get('sso_error');
      if (code === null && refused === null) return;
      params.delete('sso');
      params.delete('sso_error');
      const rest = params.toString();
      history.replaceState(null, '', window.location.pathname + (rest ? '?' + rest : '') + window.location.hash);
      if (refused !== null) {
        loginError(Object.prototype.hasOwnProperty.call(SSO_ERRORS, refused) ? SSO_ERRORS[refused] : SSO_ERRORS.identity);
        return;
      }
      if (!/^[0-9a-f]{64}$/.test(code)) {
        loginError(SSO_ERRORS.identity);
        return;
      }
      (async () => {
        try {
          const res = await fetch('/api/auth/sso/redeem', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ code })
          });
          const data = await res.json();
          if (data.status === 'ok') {
            window.location.href = data.redirect || '/admin';
          } else if (data.status === 'two_factor') {
            showSecondStep(data);
          } else {
            loginError(data.error || SSO_ERRORS.identity);
          }
        } catch (err) {
          loginError('Network error during sign-in');
        }
      })();
    })();
    document.getElementById('login-2fa-back').addEventListener('click', () => {
      document.getElementById('login-alert').style.display = 'none';
      startOver();
    });
    secondForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      document.getElementById('login-alert').style.display = 'none';
      try {
        const res = await fetch('/api/auth/login/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            challenge: loginChallenge,
            code: document.getElementById('login-2fa-code').value.trim(),
            trustBrowser: document.getElementById('login-2fa-trust').checked
          })
        });
        const data = await res.json();
        if (data.status === 'ok') {
          window.location.href = data.redirect || '/admin';
          return;
        }
        loginError(data.error || 'That code is not right.');
        // An expired or exhausted sign-in needs the password again.
        if (res.status === 401) startOver();
      } catch (err) {
        loginError('Network error during sign-in');
      }
    });
    document.getElementById('login-2fa-email').addEventListener('click', async () => {
      document.getElementById('login-alert').style.display = 'none';
      try {
        const res = await fetch('/api/auth/login/email-code', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ challenge: loginChallenge })
        });
        const data = await res.json();
        if (res.ok && data.status === 'ok') {
          secondNotice.textContent = 'We emailed a six-digit code to ' + data.sentTo + '. Enter it below.';
          document.getElementById('login-2fa-code').focus();
          return;
        }
        loginError(data.error || 'The code could not be sent.');
        if (res.status === 401) startOver();
      } catch (err) {
        loginError('Network error while sending the code');
      }
    });

    }

    // The registration page (/register): confirm the email with a code, then create the account.
    // No session follows: the customer signs in with the new password, like any sign-in.
    const registerAlert = document.getElementById('register-alert');
    function registerError(message) {
      registerAlert.textContent = message;
      registerAlert.style.display = 'block';
      registerAlert.scrollIntoView({ block: 'nearest' });
    }

    // Signup's second step (/admin/setup on the organization's host) shares the
    // country, state, postal code and tax ID handling; only the first has a phone.
    const registerForm = document.getElementById('register-form');
    const organizationForm = document.getElementById('organization-form');
    if (registerForm || organizationForm) {
    const sendCodeButton = document.getElementById('reg-send-code');
    if (sendCodeButton) sendCodeButton.addEventListener('click', async () => {
      const email = document.getElementById('reg-email').value.trim();
      registerAlert.style.display = 'none';
      if (!email) {
        registerError('Enter your work email first.');
        return;
      }
      const token = turnstileToken('reg-turnstile');
      if (TURNSTILE_SITE_KEY && !token) {
        registerError('Complete the check under your email address first.');
        return;
      }
      sendCodeButton.disabled = true;
      try {
        const res = await fetch('/api/auth/register/email-code', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, turnstileToken: token })
        });
        turnstileReset('reg-turnstile');
        const data = await res.json();
        if (res.ok && data.status === 'ok') {
          sendCodeButton.textContent = 'Code sent';
          document.getElementById('reg-code').focus();
          // A new code may be asked for after a minute.
          setTimeout(() => { sendCodeButton.disabled = false; sendCodeButton.textContent = 'Resend code'; }, 60000);
          return;
        }
        registerError(data.error || 'The code could not be sent.');
      } catch (err) {
        registerError('Network error while sending the code.');
      }
      sendCodeButton.disabled = false;
    });

    // ---- Registration: calling codes, states, postal codes and tax IDs by country.
    // The table is src/geo.ts, the one the server checks the registration against;
    // it is asked for when the dialog is first opened.
    const regCountry = document.getElementById('reg-country');
    const regRegionLabel = document.getElementById('reg-region-label');
    const regRegionSelect = document.getElementById('reg-region-select');
    const regRegionText = document.getElementById('reg-region');
    const regPostal = document.getElementById('reg-postal');
    const regTaxId = document.getElementById('reg-tax-id');
    const regPhone = document.getElementById('reg-phone');
    const dialButton = document.getElementById('reg-dial-button');
    const dialPanel = document.getElementById('reg-dial-panel');
    const dialSearch = document.getElementById('reg-dial-search');
    const dialList = document.getElementById('reg-dial-list');
    let geo = null;
    let geoRequest = null;
    let dialCountry = null;
    let dialShown = [];
    let dialActive = -1;

    // A country's flag is its two letters as regional indicator symbols.
    function flagOf(code) {
      return String.fromCodePoint(127397 + code.charCodeAt(0), 127397 + code.charCodeAt(1));
    }

    // Lower case without accents, so "turkiye" finds Türkiye.
    function plainText(text) {
      return String(text).normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').toLowerCase();
    }

    function fieldProblem(input, errorId, message) {
      document.getElementById(errorId).textContent = message || '';
      input.classList.toggle('is-invalid', Boolean(message));
      // The browser then refuses to submit, and names the problem on the field.
      input.setCustomValidity(message || '');
    }

    function countryRow(code) {
      return geo ? geo.countries.find((row) => row[0] === code) || null : null;
    }

    function checkPostal() {
      const code = regCountry.value;
      const format = geo && geo.postal[code];
      const value = regPostal.value.trim().replace(/ +/g, ' ').toUpperCase();
      const wrong = Boolean(format && value && !new RegExp(format[0]).test(value));
      fieldProblem(regPostal, 'reg-postal-error', wrong ? 'Not a postal code of ' + countryRow(code)[1] + '. Example: ' + format[1] : '');
    }

    function checkTaxId() {
      const format = geo && geo.tax[regCountry.value];
      const value = regTaxId.value.replace(/ /g, '').toUpperCase();
      const wrong = Boolean(format && format.pattern && value && !new RegExp(format.pattern).test(value));
      fieldProblem(regTaxId, 'reg-tax-error', wrong ? 'Not a valid ' + format.label + '. Example: ' + format.example : '');
    }

    function checkPhone(tidy) {
      // Digits only. A leading 0 is dropped, because the calling code replaces it,
      // except in the few countries whose numbers keep it (Italy's +39 06 ...).
      const keepsZero = Boolean(geo && dialCountry) && geo.keepZero.includes(dialCountry[0]);
      const typed = regPhone.value.replace(/[^0-9]/g, '');
      const digits = keepsZero ? typed : typed.replace(/^0+/, '');
      // The field is rewritten only once it is left or the form is sent. Rewriting it
      // on every key moves the cursor to the end, which makes the middle of a number
      // impossible to edit, so spaces and dashes are left alone while typing.
      if (tidy === true && regPhone.value !== digits) regPhone.value = digits;
      let problem = '';
      if (digits && (digits.length < 4 || digits.length > 14)) problem = 'Enter the number without the country code.';
      else if (digits && dialCountry && dialCountry[2].length + digits.length > 15) problem = 'That number is too long for +' + dialCountry[2] + '.';
      fieldProblem(regPhone, 'reg-phone-error', problem);
      return digits;
    }

    function applyCountry() {
      const code = regCountry.value;
      const states = geo && geo.states[code];
      regRegionSelect.hidden = !states;
      regRegionSelect.required = Boolean(states);
      regRegionText.hidden = Boolean(states);
      regRegionLabel.textContent = states ? states.label : 'State or region';
      regRegionLabel.htmlFor = states ? 'reg-region-select' : 'reg-region';
      regRegionSelect.replaceChildren();
      if (states) {
        regRegionSelect.append(new Option('Select', ''));
        for (const name of states.names) regRegionSelect.append(new Option(name, name));
      }

      const noPostal = Boolean(geo) && geo.noPostal.includes(code);
      regPostal.required = !noPostal;
      document.getElementById('reg-postal-optional').hidden = !noPostal;
      regPostal.placeholder = geo && geo.postal[code] ? geo.postal[code][1] : '';
      checkPostal();

      const tax = geo && geo.tax[code];
      document.getElementById('reg-tax-label').textContent = tax ? tax.label : (geo ? geo.taxLabel : 'Tax ID');
      regTaxId.placeholder = tax && tax.example ? tax.example : '';
      checkTaxId();

      // The phone number is usually in the same country.
      if (dialButton && !dialCountry && code) setDialCountry(countryRow(code));
    }

    function setDialCountry(row) {
      if (!row) return;
      dialCountry = row;
      document.getElementById('reg-dial-flag').textContent = flagOf(row[0]);
      document.getElementById('reg-dial-code').textContent = '+' + row[2];
      dialButton.setAttribute('aria-label', 'Country calling code: ' + row[1] + ' +' + row[2]);
      dialButton.classList.remove('is-invalid');
      document.getElementById('reg-phone-hint').textContent =
        (geo.keepZero.includes(row[0]) ? 'Without the country code; keep the leading 0. ' : 'Without the country code or a leading 0. ') +
        'We text a code to this number to confirm it.';
      checkPhone(true);
      if (regCountry && !regCountry.value) {
        regCountry.value = row[0];
        applyCountry();
      }
    }

    function markDialActive(index) {
      dialActive = index;
      dialList.querySelectorAll('.dial-option').forEach((option, i) => {
        option.setAttribute('aria-selected', i === index ? 'true' : 'false');
        if (i === index) option.scrollIntoView({ block: 'nearest' });
      });
      if (index >= 0 && dialShown[index]) dialSearch.setAttribute('aria-activedescendant', 'reg-dial-option-' + dialShown[index][0]);
      else dialSearch.removeAttribute('aria-activedescendant');
    }

    function renderDialList() {
      const wanted = plainText(dialSearch.value.trim());
      const digits = wanted.replace(/[^0-9]/g, '');
      dialShown = (geo ? geo.countries : []).filter((row) => {
        if (!wanted) return true;
        if (digits && digits === wanted.replace(/[+ ]/g, '')) return row[2].startsWith(digits);
        return plainText(row[1] + ' ' + row[0] + ' ' + (row[3] || '')).includes(wanted);
      });
      if (wanted && !digits) {
        // "india" lists India before British Indian Ocean Territory: a name that
        // starts with what was typed, then a word that does, then the rest.
        const rank = (row) => {
          const name = plainText(row[1]);
          if (name.startsWith(wanted) || row[0].toLowerCase() === wanted) return 0;
          return (' ' + name + ' ' + plainText(row[3] || '')).includes(' ' + wanted) ? 1 : 2;
        };
        dialShown = dialShown.map((row, index) => [rank(row), index, row])
          .sort((a, b) => a[0] - b[0] || a[1] - b[1])
          .map((entry) => entry[2]);
      }
      dialList.replaceChildren();
      if (!dialShown.length) {
        const empty = document.createElement('li');
        empty.className = 'dial-empty';
        empty.textContent = geo ? 'No country matches.' : 'Loading countries…';
        dialList.append(empty);
      }
      for (const row of dialShown) {
        const option = document.createElement('li');
        option.className = 'dial-option';
        option.id = 'reg-dial-option-' + row[0];
        option.setAttribute('role', 'option');
        option.setAttribute('aria-selected', 'false');
        option.dataset.code = row[0];
        const flag = document.createElement('span');
        flag.className = 'flag';
        flag.setAttribute('aria-hidden', 'true');
        flag.textContent = flagOf(row[0]);
        const dial = document.createElement('span');
        dial.className = 'dial-option-code';
        dial.textContent = '+' + row[2];
        const name = document.createElement('span');
        name.textContent = row[1];
        const short = document.createElement('span');
        short.className = 'dial-option-short';
        short.textContent = row[0];
        option.append(flag, dial, name, short);
        dialList.append(option);
      }
      markDialActive(dialShown.length && wanted ? 0 : -1);
    }

    function closeDialPanel(returnFocus) {
      dialPanel.hidden = true;
      dialButton.setAttribute('aria-expanded', 'false');
      if (returnFocus) dialButton.focus();
    }

    function chooseDialOption(code) {
      setDialCountry(countryRow(code));
      closeDialPanel(false);
      regPhone.focus();
    }

    if (dialButton) {
    dialButton.addEventListener('click', () => {
      if (!dialPanel.hidden) { closeDialPanel(true); return; }
      loadGeo();
      dialPanel.hidden = false;
      dialButton.setAttribute('aria-expanded', 'true');
      dialSearch.value = '';
      renderDialList();
      dialSearch.focus();
    });
    dialSearch.addEventListener('input', renderDialList);
    dialSearch.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        if (!dialShown.length) return;
        const step = event.key === 'ArrowDown' ? 1 : -1;
        // With nothing marked yet, Down starts at the first country and Up at the last.
        const next = dialActive === -1
          ? (step === 1 ? 0 : dialShown.length - 1)
          : (dialActive + step + dialShown.length) % dialShown.length;
        markDialActive(next);
      } else if (event.key === 'Enter') {
        // Never the registration itself: Enter here picks a country.
        event.preventDefault();
        if (dialActive >= 0 && dialShown[dialActive]) chooseDialOption(dialShown[dialActive][0]);
      } else if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        closeDialPanel(true);
      }
    });
    dialList.addEventListener('click', (event) => {
      const option = event.target.closest('.dial-option');
      if (option) chooseDialOption(option.dataset.code);
    });
    document.addEventListener('click', (event) => {
      if (!dialPanel.hidden && !event.target.closest('.dial-picker')) closeDialPanel(false);
    });
    regPhone.addEventListener('input', () => checkPhone(false));
    regPhone.addEventListener('change', () => checkPhone(true));
    }

    if (regCountry) {
      regCountry.addEventListener('change', applyCountry);
      regPostal.addEventListener('input', checkPostal);
      regTaxId.addEventListener('input', checkTaxId);
    }

    function countryListFailed() {
      const message = 'The country list could not be loaded. Reload the page to try again.';
      const slot = document.getElementById('reg-country-error');
      if (slot) slot.textContent = message;
      else registerError(message);
    }

    function loadGeo() {
      if (geo) return Promise.resolve(geo);
      if (!geoRequest) {
        const slot = document.getElementById('reg-country-error');
        if (slot) slot.textContent = '';
        geoRequest = fetch('${GEO_DATA_PATH}')
          .then((res) => {
            if (!res.ok) throw new Error('HTTP ' + res.status);
            return res.json();
          })
          .then((table) => {
            geo = table;
            if (regCountry) {
              regCountry.replaceChildren(new Option('Select a country', ''));
              for (const row of geo.countries) regCountry.append(new Option(row[1], row[0]));
              regCountry.disabled = false;
            }
            // Windows has no flag glyphs of its own; this font carries them.
            const flags = document.createElement('link');
            flags.rel = 'stylesheet';
            flags.href = 'https://fonts.googleapis.com/css2?family=Noto+Color+Emoji&display=swap';
            document.head.append(flags);
            if (dialPanel && !dialPanel.hidden) renderDialList();
            return geo;
          })
          .catch(() => {
            // Shown where the list should be; the next request for it tries again.
            geoRequest = null;
            countryListFailed();
            return null;
          });
      }
      return geoRequest;
    }

    loadGeo();

    // ---- Registration: the phone is proved by a code Firebase texts to it
    // (src/phone_verify.ts). Firebase hands back an ID token naming the number;
    // the server checks it, so the token is all this page keeps. Changing the
    // number or its country code discards it.
    let phoneToken = '';
    let phoneTokenFor = '';
    let smsConfirmation = null;
    let firebaseAuth = null;
    let smsVerifier = null;
    function smsStatus(message) {
      document.getElementById('reg-sms-status').textContent = message;
    }
    function typedPhone() {
      const digits = checkPhone(true);
      return dialCountry && digits ? '+' + dialCountry[2] + digits : '';
    }
    async function firebaseModules() {
      const appModule = await import(FIREBASE_SDK + '/firebase-app.js');
      const authModule = await import(FIREBASE_SDK + '/firebase-auth.js');
      if (!firebaseAuth) {
        const app = appModule.initializeApp(FIREBASE);
        // Nothing of the phone sign-in is kept in the browser: the token goes with the form.
        firebaseAuth = authModule.initializeAuth(app, { persistence: authModule.inMemoryPersistence });
      }
      return authModule;
    }
    if (FIREBASE && registerForm) {
      const smsSend = document.getElementById('reg-sms-send');
      const smsVerify = document.getElementById('reg-sms-verify');
      const forget = () => {
        if (phoneToken && typedPhone() !== phoneTokenFor) {
          phoneToken = '';
          phoneTokenFor = '';
          smsStatus('The number changed. Text a code to the new number.');
        }
      };
      regPhone.addEventListener('change', forget);
      smsSend.addEventListener('click', async () => {
        registerAlert.style.display = 'none';
        const phone = typedPhone();
        if (!phone) {
          registerError('Choose the country code and enter your phone number first.');
          regPhone.focus();
          return;
        }
        if (!/^[0-9]{6}$/.test(document.getElementById('reg-code').value.trim())) {
          registerError('Enter the six-digit code we emailed you first, then ask for the text message.');
          document.getElementById('reg-code').focus();
          return;
        }
        smsSend.disabled = true;
        smsStatus('Sending a code to ' + phone + '...');
        try {
          const auth = await firebaseModules();
          if (!smsVerifier) smsVerifier = new auth.RecaptchaVerifier(firebaseAuth, 'reg-sms-recaptcha', { size: 'invisible' });
          smsConfirmation = await auth.signInWithPhoneNumber(firebaseAuth, phone, smsVerifier);
          phoneTokenFor = phone;
          document.getElementById('reg-sms-code-group').hidden = false;
          document.getElementById('reg-sms-code').focus();
          smsStatus('We texted a code to ' + phone + '. It can take a minute to arrive.');
          setTimeout(() => { smsSend.disabled = false; smsSend.textContent = 'Text a new code'; }, 60000);
          return;
        } catch (err) {
          const code = err && err.code ? String(err.code) : '';
          smsStatus('');
          registerError(
            code === 'auth/invalid-phone-number' ? 'That phone number is not valid. Check the country code and the number.'
            : code === 'auth/too-many-requests' ? 'Too many codes were asked for this number. Try again later, or write to us.'
            : code === 'auth/operation-not-allowed' ? 'We cannot text numbers in this country yet. Please write to us to register.'
            : 'The text message could not be sent. Try again in a moment.'
          );
          if (smsVerifier) { smsVerifier.clear(); smsVerifier = null; }
        }
        smsSend.disabled = false;
      });
      smsVerify.addEventListener('click', async () => {
        registerAlert.style.display = 'none';
        const code = document.getElementById('reg-sms-code').value.trim();
        if (!smsConfirmation || !/^[0-9]{6}$/.test(code)) {
          registerError('Enter the six-digit code from the text message.');
          return;
        }
        smsVerify.disabled = true;
        try {
          const result = await smsConfirmation.confirm(code);
          phoneToken = await result.user.getIdToken();
          smsStatus('Phone number verified.');
          document.getElementById('reg-sms-code-group').hidden = true;
        } catch (err) {
          const expired = err && err.code === 'auth/code-expired';
          registerError(expired ? 'That code has expired. Text a new one.' : 'That code is not correct.');
        }
        smsVerify.disabled = false;
      });
    }

    if (registerForm) registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      registerAlert.style.display = 'none';
      const phoneDigits = checkPhone(true);
      if (!dialCountry) {
        dialButton.classList.add('is-invalid');
        registerError('Choose the country code of your phone number.');
        dialButton.focus();
        return;
      }
      if (FIREBASE && (!phoneToken || phoneTokenFor !== '+' + dialCountry[2] + phoneDigits)) {
        registerError('Verify your phone number: use Text me a code, then enter the code we text you.');
        document.getElementById('reg-sms-send').focus();
        return;
      }
      const value = (id) => document.getElementById(id).value.trim();
      const payload = {
        contactName: value('reg-contact-name'),
        phone: '+' + dialCountry[2] + phoneDigits,
        phoneToken: FIREBASE ? phoneToken : undefined,
        email: value('reg-email'),
        emailCode: value('reg-code'),
        password: document.getElementById('reg-password').value,
        subdomain: value('reg-subdomain').toLowerCase(),
        acceptTerms: document.getElementById('reg-terms').checked
      };

      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (res.ok && data.status === 'ok') {
          registerForm.style.display = 'none';
          const done = document.getElementById('register-done');
          done.replaceChildren();
          done.append('Your account is ready. Sign in with ' + payload.email + ' and your password to enter the organization details. ');
          const link = document.createElement('a');
          link.href = '/login';
          link.textContent = 'Sign in';
          done.append(link);
          done.style.display = 'block';
          return;
        }
        registerError(data.error || 'Registration failed');
      } catch (err) {
        registerError('Network error during registration');
      }
    });

    // Signup's second step: the organization's details, then the console.
    if (organizationForm) organizationForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      registerAlert.style.display = 'none';
      const value = (id) => document.getElementById(id).value.trim();
      const workstations = parseInt(value('reg-workstations'), 10);
      const payload = {
        name: value('reg-name'),
        legalName: value('reg-legal-name'),
        organizationType: value('reg-type'),
        workstationEstimate: Number.isFinite(workstations) ? workstations : null,
        addressLine1: value('reg-address1'),
        addressLine2: value('reg-address2'),
        city: value('reg-city'),
        region: regRegionSelect.hidden ? value('reg-region') : regRegionSelect.value,
        postalCode: value('reg-postal'),
        country: value('reg-country'),
        taxId: value('reg-tax-id'),
        billingEmail: value('reg-billing-email'),
        notes: value('reg-notes')
      };
      // On a dev host the organization rides along as ?tenant= (Rule 5e).
      const tenant = new URLSearchParams(location.search).get('tenant');
      const scope = tenant ? '?tenant=' + encodeURIComponent(tenant) : '';
      try {
        const res = await fetch('/api/tenant/organization' + scope, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (res.ok && data.status === 'ok') {
          location.assign('/admin' + scope);
          return;
        }
        registerError(data.error || 'The details could not be saved');
      } catch (err) {
        registerError('Network error while saving the details');
      }
    });
    }
  </script>
  <script nonce="${escapeAttr(data.nonce)}">${THEME_TOGGLE_SCRIPT}</script>
  <script nonce="${escapeAttr(data.nonce)}">${BUSY_SCRIPT}</script>
  ${
    turnstileOnPage
      ? `<script nonce="${escapeAttr(data.nonce)}" src="${TURNSTILE_ORIGIN}/turnstile/v0/api.js?render=explicit&amp;onload=lkTurnstileReady" async defer></script>`
      : ""
  }
</body>
</html>`;
}

function landingMainHtml(baseDomain: string, contactEmail: string): string {
  return `
    <!-- Hero Section -->
    <section class="hero">
      <div class="hero-badge-container">
        <span class="badge badge-blue">Source-Available &bull; Free for Education up to 45 PCs</span>
        <span class="badge badge-green">Debian 13 + Cloudflare Edge</span>
      </div>
      <h1 class="hero-title">Turn Any Computer Into a <span>Secure Browser Workstation</span></h1>
      <p class="hero-desc">
        For companies, public services, retail, libraries, schools and anyone who puts shared computers in front of people: manage every screen remotely, lock them in one click, allow only the sites you approve, and wipe every session clean. Runs on any PC or thin client, with zero SSD wear.
      </p>
      <div class="hero-ctas">
        <a class="btn btn-primary btn-lg" href="/register">
          Register Your Organization
        </a>
        <button class="btn btn-ghost btn-lg" data-action="open-modal" data-modal="iso">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          Download Kiosk ISO
        </button>
        <a href="#simulator" class="btn btn-ghost btn-lg">
          Try Live Simulator &rarr;
        </a>
      </div>

      <!-- Trust Metrics Bar -->
      <div class="metrics-bar">
        <div class="metric-item">
          <div class="metric-value">0 KB</div>
          <div class="metric-label">SSD Write Cycles (100% RAM Overlay)</div>
        </div>
        <div class="metric-item">
          <div class="metric-value">3 s</div>
          <div class="metric-label">Live Screen Refresh While You Watch</div>
        </div>
        <div class="metric-item">
          <div class="metric-value">1-Click</div>
          <div class="metric-label">Lock Every Screen</div>
        </div>
        <div class="metric-item">
          <div class="metric-value">Any PC</div>
          <div class="metric-label">Old Desktops, Thin Clients &amp; New Hardware</div>
        </div>
      </div>
    </section>

    <!-- Stakeholder Solutions Matrix -->
    <section class="section-wrap" id="audiences">
      <div class="section-header">
        <h2 class="section-title">Built for Everyone Who Runs Shared Computers</h2>
        <p class="section-sub">From the IT team and the people at the screens to leadership, educators and hardware partners.</p>
      </div>

      <div class="tabs-nav" role="tablist">
        <button class="tab-btn active" data-action="audience-tab" data-tab="tab-operators" role="tab">For IT &amp; Operations</button>
        <button class="tab-btn" data-action="audience-tab" data-tab="tab-users" role="tab">For End Users</button>
        <button class="tab-btn" data-action="audience-tab" data-tab="tab-universities" role="tab">For Education</button>
        <button class="tab-btn" data-action="audience-tab" data-tab="tab-smc" role="tab">For Leadership &amp; Finance</button>
        <button class="tab-btn" data-action="audience-tab" data-tab="tab-corporate" role="tab">For CSR &amp; Partners</button>
      </div>

      <!-- Operators Tab -->
      <div class="tab-content active" id="tab-operators">
        <div class="audience-card">
          <div class="audience-info">
            <span class="badge badge-blue" style="margin-bottom: 12px;">One Console for Every Screen</span>
            <h3>Run Every Workstation From One Place</h3>
            <p>Looking after dozens of shared computers across a floor, a branch or a campus used to mean walking from desk to desk. With Lab Kiosk you manage all of them from a laptop, tablet or phone, with nothing to install.</p>
            <ul class="audience-bullets">
              <li>
                <span class="bullet-icon">✓</span>
                <span><strong>One-Click Screen Lock:</strong> Cover every selected screen with a message, for a briefing, a maintenance window or the end of a shift.</span>
              </li>
              <li>
                <span class="bullet-icon">✓</span>
                <span><strong>Live Screen Thumbnails:</strong> Previews refresh every 3 seconds, so you can see at a glance what every workstation is showing.</span>
              </li>
              <li>
                <span class="bullet-icon">✓</span>
                <span><strong>Remote Assist:</strong> Take over the keyboard and mouse of any workstation to help someone without leaving your desk.</span>
              </li>
              <li>
                <span class="bullet-icon">✓</span>
                <span><strong>Broadcast Pages:</strong> Open the same approved page on every selected workstation at once.</span>
              </li>
            </ul>
          </div>
          <div class="audience-preview">
            <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--border); padding-bottom: 12px;">
              <span style="font-weight: 700; font-size: 14px;">Admin Console • Front Office</span>
              <span class="badge badge-green">38 Workstations Online</span>
            </div>
            <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px;">
              <div style="background: var(--bg-surface); border-radius: 8px; padding: 10px; text-align: center; border: 1px solid var(--border);">
                <div style="font-size: 11px; color: var(--muted);">PC-01</div>
                <div style="height: 48px; background: var(--bg-subtle); border-radius: 4px; margin: 6px 0; display: flex; align-items: center; justify-content: center; font-size: 11px; color: var(--accent-text);">Intranet</div>
                <div style="font-size: 10px; color: var(--success-text);">● Active</div>
              </div>
              <div style="background: var(--bg-surface); border-radius: 8px; padding: 10px; text-align: center; border: 1px solid var(--border);">
                <div style="font-size: 11px; color: var(--muted);">PC-02</div>
                <div style="height: 48px; background: var(--bg-subtle); border-radius: 4px; margin: 6px 0; display: flex; align-items: center; justify-content: center; font-size: 11px; color: var(--accent-text);">Service Portal</div>
                <div style="font-size: 10px; color: var(--success-text);">● Active</div>
              </div>
              <div style="background: var(--bg-surface); border-radius: 8px; padding: 10px; text-align: center; border: 1px solid var(--danger);">
                <div style="font-size: 11px; color: var(--muted);">PC-03</div>
                <div style="height: 48px; background: var(--bg-subtle); border-radius: 4px; margin: 6px 0; display: flex; align-items: center; justify-content: center; font-size: 11px; color: var(--danger-text);">Blocked Site</div>
                <div style="font-size: 10px; color: var(--danger-text);">● Intercepted</div>
              </div>
            </div>
            <a class="btn btn-primary btn-block" style="margin-top: 8px;" href="/register">Register Your Organization</a>
          </div>
        </div>
      </div>

      <!-- Users Tab -->
      <div class="tab-content" id="tab-users">
        <div class="audience-card">
          <div class="audience-info">
            <span class="badge badge-green" style="margin-bottom: 12px;">Safe &amp; Distraction-Free</span>
            <h3>A Fast, Focused Browser Station</h3>
            <p>People get a smooth, full-screen browser with only the sites they need: no malware, no pop-ups, no leftover sign-ins from the person before them.</p>
            <ul class="audience-bullets">
              <li>
                <span class="bullet-icon">✓</span>
                <span><strong>Visual App Launcher:</strong> One-click cards for the approved apps and sites your organization chooses.</span>
              </li>
              <li>
                <span class="bullet-icon">✓</span>
                <span><strong>Zero-Lag Native Browsing:</strong> Full-screen high-performance Chromium rendering without restrictive or laggy iframes.</span>
              </li>
              <li>
                <span class="bullet-icon">✓</span>
                <span><strong>Clean Sessions:</strong> No browsing history, cookies, sign-ins or files are kept. Clear Session wipes them on demand; a restart wipes everything.</span>
              </li>
              <li>
                <span class="bullet-icon">✓</span>
                <span><strong>Auto-Hiding Navigation Bar:</strong> The top bar glides off-screen, leaving the whole display to the page.</span>
              </li>
            </ul>
          </div>
          <div class="audience-preview">
            <div style="background: var(--bg-subtle); border: 1px solid var(--border); border-radius: 10px; padding: 16px;">
              <h4 style="font-size: 14px; margin-bottom: 10px; color: var(--accent-text);">User Portal Launcher</h4>
              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
                <div style="background: var(--bg-surface); padding: 12px; border-radius: 8px; border: 1px solid var(--border); text-align: center;">
                  <div style="font-size: 20px; margin-bottom: 4px;">🗂️</div>
                  <div style="font-weight: 700; font-size: 12px;">Document Library</div>
                </div>
                <div style="background: var(--bg-surface); padding: 12px; border-radius: 8px; border: 1px solid var(--border); text-align: center;">
                  <div style="font-size: 20px; margin-bottom: 4px;">🧾</div>
                  <div style="font-weight: 700; font-size: 12px;">Self-Service Forms</div>
                </div>
              </div>
            </div>
            <div style="font-size: 12px; color: var(--muted); text-align: center;">All sessions reset upon computer shutdown.</div>
          </div>
        </div>
      </div>

      <!-- Universities Tab -->
      <div class="tab-content" id="tab-universities">
        <div class="audience-card">
          <div class="audience-info">
            <span class="badge badge-blue" style="margin-bottom: 12px;">Schools, Colleges &amp; Universities</span>
            <h3>Computer Labs and Secure Assessments</h3>
            <p>Run school computer labs, coding practicals and invigilated assessments on the same locked-down image, across one room or hundreds of campus workstations. Free for verified education institutions, on up to ${PRICING.educationWorkstations} computers.</p>
            <ul class="audience-bullets">
              <li>
                <span class="bullet-icon">✓</span>
                <span><strong>Examination Lockdown Browser:</strong> Enforce strict whitelists for midterms, coding practicals, and aptitude assessments.</span>
              </li>
              <li>
                <span class="bullet-icon">✓</span>
                <span><strong>Web IDE &amp; Jupyter Ready:</strong> Supports WebAssembly compilers, JupyterLite, and VS Code Web with zero client install.</span>
              </li>
              <li>
                <span class="bullet-icon">✓</span>
                <span><strong>Global Edge Scalability:</strong> Powered by Cloudflare Workers and D1, easily handling simultaneous lab traffic across multiple campus buildings.</span>
              </li>
              <li>
                <span class="bullet-icon">✓</span>
                <span><strong>Hardware Independence:</strong> Run the exact same secure image on legacy Intel Core 2 Duos, modern i7 desktops, or thin clients.</span>
              </li>
            </ul>
          </div>
          <div class="audience-preview">
            <h4 style="font-size: 15px; margin-bottom: 12px;">Campus Examination Mode</h4>
            <div style="background: var(--bg-surface); border-radius: 8px; padding: 16px; border: 1px solid var(--border); font-size: 13px; line-height: 1.6;">
              <p><strong>Status:</strong> Strict Examination Lockdown Active</p>
              <p><strong>DevTools &amp; Extensions:</strong> Disabled</p>
              <p><strong>Domain Allowlist:</strong> <code>assessments.university.edu</code> only</p>
              <p><strong>External USB / TTY:</strong> Blocked</p>
            </div>
            <a href="mailto:${escapeHtml(contactEmail)}?subject=Education%20Deployment" class="btn btn-primary btn-block">Inquire About Education Deployments</a>
          </div>
        </div>
      </div>

      <!-- SMC / Organization Board Tab -->
      <div class="tab-content" id="tab-smc">
        <div class="audience-card">
          <div class="audience-info">
            <span class="badge badge-green" style="margin-bottom: 12px;">Budget &amp; TCO Optimization</span>
            <h3>Lower Running Costs &amp; Zero SSD Wear</h3>
            <p>Leadership and finance teams can retire per-seat desktop OS and antivirus licenses on shared machines and keep existing hardware in service for years longer.</p>
            <ul class="audience-bullets">
              <li>
                <span class="bullet-icon">✓</span>
                <span><strong>Zero SSD Wear:</strong> Thin client flash drives (16GB-32GB) degrade rapidly under Windows. Lab Kiosk diverts session writes to volatile RAM (<code>tmpfs</code>), so the drive is not worn by everyday use.</span>
              </li>
              <li>
                <span class="bullet-icon">✓</span>
                <span><strong>Hardware Resurrection:</strong> Put older desktop PCs (Core 2 Duo class, 2 GB RAM) back to work as browser workstations.</span>
              </li>
              <li>
                <span class="bullet-icon">✓</span>
                <span><strong>No Desktop OS Licenses:</strong> A Debian-based, source-available stack replaces Windows and antivirus licenses on every shared seat.</span>
              </li>
              <li>
                <span class="bullet-icon">✓</span>
                <span><strong>Allowlist-Only Browsing:</strong> Every site is blocked unless you approve its domain, enforced by the browser's managed policy.</span>
              </li>
            </ul>
          </div>
          <div class="audience-preview">
            <h4 style="font-size: 15px; margin-bottom: 12px;">What a Shared Seat Costs</h4>
            <table style="width: 100%; font-size: 13px; border-collapse: collapse; margin-bottom: 16px;">
              <tr style="border-bottom: 1px solid var(--border);">
                <td style="padding: 8px 0; color: var(--muted);">OS &amp; Antivirus Licenses</td>
                <td style="padding: 8px 0; text-align: right; color: var(--muted);">Per seat, every year</td>
              </tr>
              <tr style="border-bottom: 1px solid var(--border);">
                <td style="padding: 8px 0; color: var(--muted);">SSD Replacements</td>
                <td style="padding: 8px 0; text-align: right; color: var(--muted);">As drives wear out</td>
              </tr>
              <tr style="border-bottom: 1px solid var(--border);">
                <td style="padding: 8px 0; font-weight: 700; color: var(--text-main);">Lab Kiosk</td>
                <td style="padding: 8px 0; text-align: right; font-weight: 800; color: var(--success-text); font-size: 13px;">Free on ${PRICING.freeWorkstations} PCs; plans from &#8377;${CATALOGUE.starter.monthly.toLocaleString("en-IN")}/month</td>
              </tr>
            </table>
            <a class="btn btn-primary btn-block" href="/register">Register Your Organization</a>
          </div>
        </div>
      </div>

      <!-- Corporate / CSR Tab -->
      <div class="tab-content" id="tab-corporate">
        <div class="audience-card">
          <div class="audience-info">
            <span class="badge badge-blue" style="margin-bottom: 12px;">Corporate CSR &amp; EdTech</span>
            <h3>Turn Corporate E-Waste into Community Workstations</h3>
            <p>Companies and donors can partner with Lab Kiosk to refurbish off-lease computers into turnkey, secure workstations for schools, libraries and community centers in underserved areas.</p>
            <ul class="audience-bullets">
              <li>
                <span class="bullet-icon">✓</span>
                <span><strong>Circular Economy &amp; ESG:</strong> Divert functional e-waste from landfill and put it to work in high-need communities.</span>
              </li>
              <li>
                <span class="bullet-icon">✓</span>
                <span><strong>Turnkey Flash-and-Go:</strong> Write the Lab Kiosk ISO onto a batch of USB keys. Each computer boots into an enrollment screen in seconds.</span>
              </li>
              <li>
                <span class="bullet-icon">✓</span>
                <span><strong>Ready-Made Launchers:</strong> Pre-configure the approved platforms each site needs directly into the user launcher.</span>
              </li>
              <li>
                <span class="bullet-icon">✓</span>
                <span><strong>Verifiable Impact:</strong> Real-time telemetry lets donors see workstation usage and uptime transparently.</span>
              </li>
            </ul>
          </div>
          <div class="audience-preview">
            <h4 style="font-size: 15px; margin-bottom: 12px;">CSR Sponsorship &amp; Partnerships</h4>
            <p style="font-size: 13px; color: var(--muted); margin-bottom: 16px;">
              Whether your enterprise has 50 or 5,000 PCs to donate, we provide the operating system, cloud control plane, and training materials.
            </p>
            <a href="mailto:partners@labkiosk.org?subject=CSR%20Hardware%20Donation%20Inquiry" class="btn btn-primary btn-block">Contact CSR &amp; Partner Team</a>
          </div>
        </div>
      </div>
    </section>

    <!-- Live In-Page Interactive Simulator -->
    <section class="section-wrap" id="simulator">
      <div class="section-header">
        <h2 class="section-title">Experience the Platform Live</h2>
        <p class="section-sub">Try the user portal, the admin console, and the screen lock.</p>
      </div>

      <div class="simulator-wrap">
        <div class="simulator-bar">
          <div class="window-dots">
            <span class="window-dot"></span>
            <span class="window-dot"></span>
            <span class="window-dot"></span>
            <span class="window-url">https://web-demo.${escapeHtml(baseDomain)}</span>
          </div>
          <div class="sim-controls">
            <button class="sim-tab-btn active" id="sim-btn-portal" data-action="sim-view" data-view="portal">User Portal</button>
            <button class="sim-tab-btn" id="sim-btn-operator" data-action="sim-view" data-view="operator">Admin Console</button>
            <button class="sim-tab-btn" id="sim-btn-curtain" data-action="sim-view" data-view="curtain">Screen Lock</button>
          </div>
        </div>

        <div class="simulator-body" id="sim-body">
          <!-- User Portal Simulation -->
          <div id="sim-view-portal" style="display: block;">
            <div style="text-align: center; margin-bottom: 24px;">
              <h3 style="font-size: 22px; font-weight: 800; color: var(--text-main);">Select an Approved Resource</h3>
              <p style="font-size: 14px; color: var(--muted);">Click any approved application below to open it.</p>
            </div>
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 16px; max-width: 800px; margin: 0 auto;">
              <div class="sim-app-card" style="background: var(--panel); border: 1px solid var(--border); border-radius: 12px; padding: 20px; text-align: center; cursor: pointer;" data-action="sim-app" data-message="Opening the Company Intranet as a full, native page.">
                <div style="font-size: 32px; margin-bottom: 8px;">🏢</div>
                <div style="font-weight: 700; font-size: 14px;">Company Intranet</div>
                <div style="font-size: 11px; color: var(--muted); margin-top: 4px;">News &amp; Policies</div>
              </div>
              <div class="sim-app-card" style="background: var(--panel); border: 1px solid var(--border); border-radius: 12px; padding: 20px; text-align: center; cursor: pointer;" data-action="sim-app" data-message="Opening the Service Desk.">
                <div style="font-size: 32px; margin-bottom: 8px;">🎧</div>
                <div style="font-weight: 700; font-size: 14px;">Service Desk</div>
                <div style="font-size: 11px; color: var(--muted); margin-top: 4px;">Tickets &amp; Requests</div>
              </div>
              <div class="sim-app-card" style="background: var(--panel); border: 1px solid var(--border); border-radius: 12px; padding: 20px; text-align: center; cursor: pointer;" data-action="sim-app" data-message="Opening the Training Portal.">
                <div style="font-size: 32px; margin-bottom: 8px;">📚</div>
                <div style="font-weight: 700; font-size: 14px;">Training Portal</div>
                <div style="font-size: 11px; color: var(--muted); margin-top: 4px;">Courses &amp; Guides</div>
              </div>
              <div class="sim-app-card" style="background: var(--panel); border: 1px solid var(--border); border-radius: 12px; padding: 20px; text-align: center; cursor: pointer;" data-action="sim-app" data-message="Opening Self-Service Forms.">
                <div style="font-size: 32px; margin-bottom: 8px;">🧾</div>
                <div style="font-weight: 700; font-size: 14px;">Self-Service Forms</div>
                <div style="font-size: 11px; color: var(--muted); margin-top: 4px;">Applications &amp; Requests</div>
              </div>
            </div>
          </div>

          <!-- Admin Console Simulation -->
          <div id="sim-view-operator" style="display: none;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 18px; flex-wrap: wrap; gap: 12px;">
              <div>
                <h4 style="font-size: 18px; font-weight: 700;">Workstation Grid • Front Office</h4>
                <p style="font-size: 13px; color: var(--muted);">Click 'Lock Screens' to pause every screen, or broadcast a URL.</p>
              </div>
              <div style="display: flex; gap: 10px;">
                <button class="btn btn-ghost btn-sm" data-action="sim-broadcast">Broadcast URL</button>
                <button class="btn btn-danger-solid btn-sm" data-action="sim-view" data-view="curtain">Lock Screens 🔒</button>
              </div>
            </div>
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 12px;">
              <div style="background: var(--bg-surface); border-radius: 8px; padding: 12px; text-align: center; border: 1px solid var(--border);">
                <div style="font-size: 12px; font-weight: 700;">PC-01</div>
                <div style="height: 50px; background: var(--bg-subtle); border-radius: 4px; margin: 8px 0; display: flex; align-items: center; justify-content: center; font-size: 11px; color: var(--accent-text);">Intranet</div>
                <span style="font-size: 10px; color: var(--success-text);">● Online</span>
              </div>
              <div style="background: var(--bg-surface); border-radius: 8px; padding: 12px; text-align: center; border: 1px solid var(--border);">
                <div style="font-size: 12px; font-weight: 700;">PC-02</div>
                <div style="height: 50px; background: var(--bg-subtle); border-radius: 4px; margin: 8px 0; display: flex; align-items: center; justify-content: center; font-size: 11px; color: var(--accent-text);">Service Desk</div>
                <span style="font-size: 10px; color: var(--success-text);">● Online</span>
              </div>
              <div style="background: var(--bg-surface); border-radius: 8px; padding: 12px; text-align: center; border: 1px solid var(--border);">
                <div style="font-size: 12px; font-weight: 700;">PC-03</div>
                <div style="height: 50px; background: var(--bg-subtle); border-radius: 4px; margin: 8px 0; display: flex; align-items: center; justify-content: center; font-size: 11px; color: var(--accent-text);">Training Portal</div>
                <span style="font-size: 10px; color: var(--success-text);">● Online</span>
              </div>
              <div style="background: var(--bg-surface); border-radius: 8px; padding: 12px; text-align: center; border: 1px solid var(--border);">
                <div style="font-size: 12px; font-weight: 700;">PC-04</div>
                <div style="height: 50px; background: var(--bg-subtle); border-radius: 4px; margin: 8px 0; display: flex; align-items: center; justify-content: center; font-size: 11px; color: var(--accent-text);">Self-Service Forms</div>
                <span style="font-size: 10px; color: var(--success-text);">● Online</span>
              </div>
            </div>
          </div>

          <!-- Screen Lock Simulation -->
          <div id="sim-view-curtain" style="display: none; background: var(--bg-base); border: 2px dashed var(--danger); border-radius: 12px; padding: 48px 24px; text-align: center;">
            <div style="font-size: 48px; margin-bottom: 16px;">🔒</div>
            <h3 style="font-size: 26px; font-weight: 800; color: var(--danger-text); margin-bottom: 8px;">Screens Paused</h3>
            <p style="font-size: 16px; color: var(--text-muted); max-width: 500px; margin: 0 auto 24px;">
              "This workstation has been paused by an administrator. Please wait."
            </p>
            <div style="font-size: 12px; color: var(--muted); margin-bottom: 20px;">All keyboard input and clicks are blocked until an administrator unlocks.</div>
            <button class="btn btn-primary" data-action="sim-view" data-view="operator">Unlock Screens</button>
          </div>
        </div>
      </div>
    </section>

    <!-- Detailed Features Grid -->
    <section class="section-wrap" id="features">
      <div class="section-header">
        <h2 class="section-title">Engineered for Shared Workstations</h2>
        <p class="section-sub">Zero maintenance, central control, and tamper-proof by design.</p>
      </div>

      <div class="features-grid">
        <div class="feature-card">
          <div class="feature-icon" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
          </div>
          <h3 class="feature-title">Zero SSD Wear (RAM Overlay)</h3>
          <p class="feature-desc">All disk writes are strictly directed to volatile RAM via <code>overlayroot="tmpfs:recurse=0"</code>. Protects thin-client SSDs from wearing out and erases user files on every reboot.</p>
        </div>

        <div class="feature-card">
          <div class="feature-icon" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
          </div>
          <h3 class="feature-title">Instant Screen Lock</h3>
          <p class="feature-desc">One click covers the selected screens with a fullscreen message. Unlocks instantly when you are ready.</p>
        </div>

        <div class="feature-card">
          <div class="feature-icon" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="14" rx="2"/><polyline points="8 21 16 21 12 17"/></svg>
          </div>
          <h3 class="feature-title">Live Grid &amp; Remote Control</h3>
          <p class="feature-desc">Live screen thumbnails update every 3 seconds on your dashboard. Click any workstation to instantly take interactive keyboard and mouse control via noVNC.</p>
        </div>

        <div class="feature-card">
          <div class="feature-icon" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>
          </div>
          <h3 class="feature-title">Your Own Console Address</h3>
          <p class="feature-desc">Every organization gets its own console address. Ask for one you choose (e.g. <code>greenwood.${escapeHtml(baseDomain)}</code>) with a public homepage, or bring your own domain. Thin clients stay isolated to your organization's private dashboard.</p>
        </div>

        <div class="feature-card">
          <div class="feature-icon" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
          </div>
          <h3 class="feature-title">Visual User App Launcher</h3>
          <p class="feature-desc">Admins configure cards with custom thumbnails for the websites they approve. Users launch them in one click.</p>
        </div>

        <div class="feature-card">
          <div class="feature-icon" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
          </div>
          <h3 class="feature-title">Auto-Hiding Floating Navigation</h3>
          <p class="feature-desc">The 4-button locked navigation bar hides off-screen and smoothly slides down only when moving the mouse to the top edge, ensuring zero webpage overflow.</p>
        </div>

        <div class="feature-card">
          <div class="feature-icon" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
          </div>
          <h3 class="feature-title">Runs in Your Language</h3>
          <p class="feature-desc">The workstation interface itself is translatable, with right-to-left layout where a language needs it. New languages reach workstations over the air, without a new ISO.</p>
        </div>

        <div class="feature-card">
          <div class="feature-icon" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
          </div>
          <h3 class="feature-title">A Record of Every Change</h3>
          <p class="feature-desc">Subdomain changes, staff accounts, allowlist edits and key rotations are recorded and readable from your console, including anything the platform did to your organization.</p>
        </div>

        <div class="feature-card">
          <div class="feature-icon" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
          </div>
          <h3 class="feature-title">Exam Mode</h3>
          <p class="feature-desc">Hold a group of workstations on one exam site for a set time, with printing blocked and the browser cleared before and after. Watch it live and download a report.</p>
        </div>

        <div class="feature-card">
          <div class="feature-icon" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18.36 6.64a9 9 0 1 1-12.73 0"/><line x1="12" y1="2" x2="12" y2="12"/></svg>
          </div>
          <h3 class="feature-title">Power Schedules</h3>
          <p class="feature-desc">Workstations switch themselves off at the end of the day after an on-screen warning, and on again in the morning, per group or for every workstation.</p>
        </div>

        <div class="feature-card">
          <div class="feature-icon" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
          </div>
          <h3 class="feature-title">Usage Reports</h3>
          <p class="feature-desc">How long each workstation is switched on and in use, and which sites it spends that time on, by host name only. Export any report as CSV.</p>
        </div>

        <div class="feature-card">
          <div class="feature-icon" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
          </div>
          <h3 class="feature-title">Managed Printing</h3>
          <p class="feature-desc">Off until you turn it on; then workstations print to the network printers you list, for every workstation or per group. Printing stays off during an exam.</p>
        </div>

        <div class="feature-card">
          <div class="feature-icon" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/></svg>
          </div>
          <h3 class="feature-title">Single Sign-On for Staff</h3>
          <p class="feature-desc">Staff sign in to the console with their Google Workspace or Microsoft Entra ID account, followed by the second factor your organization requires. On every plan.</p>
        </div>
      </div>
    </section>

    <!-- Hardware: the short version; /specs and /hardware have the detail -->
    <section class="section-wrap" id="specs">
      <div class="section-header">
        <h2 class="section-title">Runs on the Computers You Have</h2>
        <p class="section-sub">Bring older desktops back into service or run on modern thin clients, without hardware upgrades.</p>
      </div>
      <div class="teaser-grid">
        <div class="teaser-card"><strong>64-bit PC or ARM</strong><span>Any 64-bit x86 desktop, laptop or thin client, a 64-bit ARM computer with UEFI, or a Raspberry Pi 4.</span></div>
        <div class="teaser-card"><strong>2 GB RAM</strong><span>The system and the browser run from RAM; 4 GB or more for heavier sites.</span></div>
        <div class="teaser-card"><strong>A 2 GB+ USB drive</strong><span>Start from the stick, or install to the internal disk. No hard disk needed.</span></div>
      </div>
      <p class="teaser-links"><a href="/specs">Full requirements</a> &middot; <a href="/hardware">Models organizations run it on</a> &middot; <a href="/download">Download the ISO</a></p>
    </section>

    <!-- Pricing: the short version -->
    <section class="section-wrap" id="pricing-teaser">
      <div class="section-header">
        <h2 class="section-title">Start Free, Pay as You Grow</h2>
        <p class="section-sub">Free on ${PRICING.freeWorkstations} workstations with no end date, a ${PRICING.trialDays}-day free trial of ${CATALOGUE.standard.label}, then plans from &#8377;${CATALOGUE.starter.monthly.toLocaleString("en-IN")} a month. Free for verified education institutions.</p>
      </div>
      <p class="teaser-links"><a class="btn btn-primary" href="/pricing">See plans and pricing</a></p>
    </section>

    <!-- Security & Architecture Section -->
    <section class="section-wrap" id="security">
      <div class="section-header">
        <h2 class="section-title">Tamper-Proof Architecture</h2>
        <p class="section-sub">Engineered defense-in-depth from the Linux kernel up to Cloudflare's serverless edge.</p>
      </div>

      <div style="background: var(--panel); border: 1px solid var(--border); border-radius: var(--radius-lg); padding: 36px;">
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 24px;">
          <div>
            <h3 style="font-size: 16px; font-weight: 700; color: var(--accent-text); margin-bottom: 8px;">1. Client OS Lockdown</h3>
            <p style="font-size: 14px; color: var(--muted); line-height: 1.6;">
              Virtual TTY consoles (TTY1-6) and X11 VT-switching keys are masked. Openbox runs without window border escape keybindings. The root filesystem is mounted strictly read-only.
            </p>
          </div>
          <div>
            <h3 style="font-size: 16px; font-weight: 700; color: var(--accent-text); margin-bottom: 8px;">2. Managed Enterprise Chromium</h3>
            <p style="font-size: 14px; color: var(--muted); line-height: 1.6;">
              <code>URLBlocklist</code> denies every <code>http</code> and <code>https</code> address by default. The local agent applies the organization's approved list to <code>URLAllowlist</code> as soon as it changes.
            </p>
          </div>
          <div>
            <h3 style="font-size: 16px; font-weight: 700; color: var(--accent-text); margin-bottom: 8px;">3. Cloudflare Edge &amp; Web Crypto</h3>
            <p style="font-size: 14px; color: var(--muted); line-height: 1.6;">
              Control plane runs across 300+ edge colocations. Passwords are protected using native Web Crypto <code>PBKDF2-HMAC-SHA256</code> with 100,000 iterations. Workstations communicate via cryptographically hashed device tokens.
            </p>
          </div>
        </div>
      </div>
    </section>

    <!-- FAQ Section -->
    <section class="section-wrap" id="faq">
      <div class="section-header">
        <h2 class="section-title">Frequently Asked Questions</h2>
        <p class="section-sub">Common questions from IT administrators, operations managers and education leads.</p>
      </div>

      <div class="faq-list">
        <div class="faq-item">
          <div class="faq-question" data-action="toggle-faq">
            <span>Does Lab Kiosk work with weak or intermittent internet?</span>
            <span class="faq-chevron">▼</span>
          </div>
          <div class="faq-answer">
            Yes! Unlike streaming thin-client OS solutions that download their rootfs over the internet, the entire Lab Kiosk operating system resides in the computer's local RAM. Once booted, thin clients only transmit lightweight JSON telemetry heartbeats (&lt; 2 KB). If the internet drops temporarily, running approved tools and local web pages continue to function.
          </div>
        </div>

        <div class="faq-item">
          <div class="faq-question" data-action="toggle-faq">
            <span>What happens if a user tries to open other websites or download software?</span>
            <span class="faq-chevron">▼</span>
          </div>
          <div class="faq-answer">
            All unauthorized browsing is immediately denied by Chromium's enterprise managed policy (<code>URLBlocklist</code> covers every web address that is not on your allowlist). Downloads, print menus, bookmarks, extension installations, and DevTools (<code>F12</code>) are permanently disabled. In addition, USB thumb drive automounting is blocked, preventing users from running unauthorized scripts.
          </div>
        </div>

        <div class="faq-item">
          <div class="faq-question" data-action="toggle-faq">
            <span>How does the 100% RAM Overlay protect our thin-client hardware?</span>
            <span class="faq-chevron">▼</span>
          </div>
          <div class="faq-answer">
            Thin clients typically ship with small eMMC or flash SSDs (16 GB–32 GB) that burn through limited write endurance cycles under Windows logging and pagefiles. Lab Kiosk mounts the root filesystem as read-only and redirects all file creation and browser caches to volatile system RAM (<code>tmpfs</code>). Flash storage is not written to during user sessions.
          </div>
        </div>

        <div class="faq-item">
          <div class="faq-question" data-action="toggle-faq">
            <span>Is Lab Kiosk free to use?</span>
            <span class="faq-chevron">▼</span>
          </div>
          <div class="faq-answer">
            Yes, on up to ${PRICING.freeWorkstations} workstations, with no end date. For more, try ${CATALOGUE.standard.label} free for ${PRICING.trialDays} days; paid plans start at &#8377;${CATALOGUE.starter.monthly.toLocaleString("en-IN")} a month for ${CATALOGUE.starter.includedWorkstations} workstations (${CATALOGUE.standard.label}: &#8377;${CATALOGUE.standard.monthly.toLocaleString("en-IN")} a month for ${CATALOGUE.standard.includedWorkstations}), renew monthly or yearly, and can be cancelled any time. Institutions recognised by an education board, university or regulator get ${PRICING.educationWorkstations} workstations free once we verify them. See <a href="/pricing">Plans &amp; pricing</a>. To host it yourself, the source is available under the LabKiosk Software License: free for accredited educational institutions and non-commercial evaluation on up to 45 computers, and a commercial license for everyone else.
          </div>
        </div>

        <div class="faq-item">
          <div class="faq-question" data-action="toggle-faq">
            <span>How do we deploy this across many sites?</span>
            <span class="faq-chevron">▼</span>
          </div>
          <div class="faq-answer">
            Create an account on this website, sign in, and enter your organization's name and address. Your console then shows your enrollment key. Write the ISO to a USB flash drive, boot your lab computers, and complete the 3-step setup wizard on each machine. They immediately link to your private cloud dashboard.
          </div>
        </div>
      </div>
    </section>

    <!-- Global Contact & Deployment Support -->
    <section class="section-wrap" id="contact">
      <div class="section-header">
        <h2 class="section-title">Global Contact &amp; Support</h2>
        <p class="section-sub">Questions about onboarding, large deployments, education licensing or CSR hardware donations? Get in touch with our team.</p>
      </div>

      <div class="contact-grid">
        <div class="contact-card">
          <div class="feature-icon" aria-hidden="true" style="margin-bottom: 12px;">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
          </div>
          <h3>General &amp; Sales Inquiries</h3>
          <p>For organizations evaluating Lab Kiosk, commercial licensing, and general questions.</p>
          <a href="mailto:${escapeHtml(contactEmail)}" class="contact-link">${escapeHtml(contactEmail)}</a>
        </div>

        <div class="contact-card">
          <div class="feature-icon" aria-hidden="true" style="margin-bottom: 12px;">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
          </div>
          <h3>Technical &amp; Deployment Support</h3>
          <p>Assistance with ISO flashing, thin client hardware compatibility, and network setup.</p>
          <a href="mailto:support@labkiosk.org" class="contact-link">support@labkiosk.org</a>
        </div>

        <div class="contact-card">
          <div class="feature-icon" aria-hidden="true" style="margin-bottom: 12px;">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
          </div>
          <h3>Education, CSR &amp; Partners</h3>
          <p>Education deployments, hardware donation partnerships, and platform allowlisting.</p>
          <a href="mailto:partners@labkiosk.org" class="contact-link">partners@labkiosk.org</a>
        </div>
      </div>

      <div style="text-align: center; margin-top: 36px;">
        <a class="btn btn-ghost" href="/contact">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
          Write to Us With the Contact Form
        </a>
      </div>
    </section>`;
}

export function renderLandingHtml(data: LandingOptions): string {
  const baseDomain = (data.baseDomain || "labkiosk.org").toLowerCase().replace(/^\./, "");
  const contactEmail = (data.contactEmail || "contact@labkiosk.org").toLowerCase();
  // Sign-in and registration are pages of their own, so the home page loads no form and no Turnstile.
  if (data.openModal === "login") {
    return renderPublicShell(data, {
      title: "Sign In - Lab Kiosk",
      description: "Sign in to manage your organization's Lab Kiosk workstations.",
      activeNav: "login",
      mainHtml: "",
      authPage: "login"
    });
  }
  if (data.openModal === "organization") {
    return renderPublicShell(data, {
      title: "Set Up Your Organization - Lab Kiosk",
      description: "Enter your organization's name and address to open its Lab Kiosk console.",
      mainHtml: "",
      authPage: "organization"
    });
  }
  if (data.openModal === "register") {
    return renderPublicShell(data, {
      title: "Register Your Organization - Lab Kiosk",
      description: `Create a Lab Kiosk account for your organization: free on ${PRICING.freeWorkstations} workstations, with plans for more.`,
      activeNav: "register",
      mainHtml: "",
      authPage: "register"
    });
  }
  return renderPublicShell(data, {
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    mainHtml: landingMainHtml(baseDomain, contactEmail)
  });
}

function featuresMainHtml(): string {
  return `
    <section class="page-hero">
      <div class="hero-badge-container">
        <span class="badge badge-blue">Built for Central Management</span>
        <span class="badge badge-green">Debian 13 + Cloudflare Edge</span>
      </div>
      <h1 class="page-hero-title">Enterprise Kiosk <span>Capabilities</span></h1>
      <p class="page-hero-desc">
        Defense-in-depth from the Linux kernel to the serverless edge. Everything needed to secure public terminals, shared workstations, and thin-client fleets without hardware wear.
      </p>
    </section>

    <section class="section-wrap" style="padding-top: 0;">
      <div class="features-deep-grid">
        <div class="feature-deep-card">
          <div class="feature-deep-header">
            <div class="feature-icon" aria-hidden="true">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
            </div>
            <h2 class="feature-deep-title">Tamper-Proof OS Lockdown</h2>
          </div>
          <p class="feature-deep-text">
            Virtual TTY consoles (TTY1-6) and X11 VT-switching shortcuts (Ctrl+Alt+F1-F7) are permanently masked. Openbox window manager runs without escape keybindings. USB storage automounting is blocked, preventing unauthorized execution.
          </p>
          <div class="feature-badge-list">
            <span class="feature-tag">Read-Only Root</span>
            <span class="feature-tag">Masked TTYs</span>
            <span class="feature-tag">Openbox Lockdown</span>
            <span class="feature-tag">No USB Mount</span>
          </div>
        </div>

        <div class="feature-deep-card">
          <div class="feature-deep-header">
            <div class="feature-icon" aria-hidden="true">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>
            </div>
            <h2 class="feature-deep-title">Managed Enterprise Chromium</h2>
          </div>
          <p class="feature-deep-text">
            A system-level <code>URLBlocklist</code> covers every <code>http</code> and <code>https</code> address. Workstations access only the domains explicitly approved in your organization console. DevTools, downloads, extensions, and print dialogs are permanently disabled.
          </p>
          <div class="feature-badge-list">
            <span class="feature-tag">URL Allowlisting</span>
            <span class="feature-tag">F12 Blocked</span>
            <span class="feature-tag">Zero Extensions</span>
            <span class="feature-tag">Managed Policy</span>
          </div>
        </div>

        <div class="feature-deep-card">
          <div class="feature-deep-header">
            <div class="feature-icon" aria-hidden="true">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>
            </div>
            <h2 class="feature-deep-title">100% RAM Overlay (Zero SSD Wear)</h2>
          </div>
          <p class="feature-deep-text">
            The root filesystem mounts read-only with a volatile tmpfs overlay (<code>overlayroot="tmpfs:recurse=0"</code>). Browser caches, temporary logs, and session files live strictly in RAM. Thin clients with small flash SSDs experience zero write cycles.
          </p>
          <div class="feature-badge-list">
            <span class="feature-tag">0 KB Flash Writes</span>
            <span class="feature-tag">tmpfs Overlay</span>
            <span class="feature-tag">Stateless Boot</span>
            <span class="feature-tag">Hardware Longevity</span>
          </div>
        </div>

        <div class="feature-deep-card">
          <div class="feature-deep-header">
            <div class="feature-icon" aria-hidden="true">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
            </div>
            <h2 class="feature-deep-title">Real-Time OrgHub WebSockets</h2>
          </div>
          <p class="feature-deep-text">
            Every workstation maintains an authenticated WebSocket connection to its organization's dedicated Cloudflare Durable Object (OrgHub). Remote commands (lock, navigate, reload, reboot, shutdown) are pushed to connected workstations the moment you send them.
          </p>
          <div class="feature-badge-list">
            <span class="feature-tag">Durable Objects</span>
            <span class="feature-tag">WebSockets</span>
            <span class="feature-tag">Instant Push</span>
            <span class="feature-tag">HTTP Fallback</span>
          </div>
        </div>

        <div class="feature-deep-card">
          <div class="feature-deep-header">
            <div class="feature-icon" aria-hidden="true">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="14" rx="2"/><polyline points="8 21 16 21 12 17"/></svg>
            </div>
            <h2 class="feature-deep-title">VNC Remote Control Relay</h2>
          </div>
          <p class="feature-deep-text">
            Assist users directly from your browser without opening firewall ports. RemoteRelay pairs the operator console's browser with the workstation's loopback x11vnc session over WebSockets encrypted with TLS, relayed through Cloudflare.
          </p>
          <div class="feature-badge-list">
            <span class="feature-tag">noVNC In-Browser</span>
            <span class="feature-tag">Zero Port Forwarding</span>
            <span class="feature-tag">RemoteRelay</span>
            <span class="feature-tag">TLS Encrypted</span>
          </div>
        </div>

        <div class="feature-deep-card">
          <div class="feature-deep-header">
            <div class="feature-icon" aria-hidden="true">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
            </div>
            <h2 class="feature-deep-title">Multi-Lingual Interface (i18n)</h2>
          </div>
          <p class="feature-deep-text">
            Complete internationalization support for workstation UI, top bar, lock curtain, and setup wizard. Full right-to-left (RTL) layout switching for Arabic, Hebrew, and Urdu. Translation catalogs synchronize over the air.
          </p>
          <div class="feature-badge-list">
            <span class="feature-tag">OTA Translation</span>
            <span class="feature-tag">RTL Support</span>
            <span class="feature-tag">Multi-Lingual</span>
            <span class="feature-tag">JSON Catalogs</span>
          </div>
        </div>

        <div class="feature-deep-card">
          <div class="feature-deep-header">
            <div class="feature-icon" aria-hidden="true">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
            </div>
            <h2 class="feature-deep-title">Anti-Escalation Staff Delegation</h2>
          </div>
          <p class="feature-deep-text">
            Delegate operational tasks without risking security. Pre-defined roles (Operator, Assistant, Content Manager, Sub-Admin) enforce strict permission boundaries. Staff can never escalate permissions beyond what their creator holds.
          </p>
          <div class="feature-badge-list">
            <span class="feature-tag">Least Privilege</span>
            <span class="feature-tag">5 Staff Roles</span>
            <span class="feature-tag">No Wildcards</span>
            <span class="feature-tag">Audit Log</span>
          </div>
        </div>

        <div class="feature-deep-card">
          <div class="feature-deep-header">
            <div class="feature-icon" aria-hidden="true">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
            </div>
            <h2 class="feature-deep-title">Curated User Portal Launcher</h2>
          </div>
          <p class="feature-deep-text">
            Provide end users with an intuitive, clean grid of approved services. Administrators configure app tiles with high-resolution thumbnails, descriptions, and categories. Users click to launch without typing complex URLs.
          </p>
          <div class="feature-badge-list">
            <span class="feature-tag">One-Click Launch</span>
            <span class="feature-tag">Visual Grid</span>
            <span class="feature-tag">Category Filter</span>
            <span class="feature-tag">Responsive Cards</span>
          </div>
        </div>
      </div>

      <div style="text-align: center; margin-top: 48px;">
        <a class="btn btn-primary btn-lg" href="/register">Register Your Organization</a>
        <a href="/download" class="btn btn-ghost btn-lg" style="margin-left: 12px;">Download Kiosk ISO &rarr;</a>
      </div>
    </section>`;
}

function specsMainHtml(): string {
  return `
    <section class="page-hero">
      <div class="hero-badge-container">
        <span class="badge badge-blue">Hardware Compatibility</span>
        <span class="badge badge-green">Linux 6.1 LTS Kernel</span>
      </div>
      <h1 class="page-hero-title">Technical Specifications &amp; <span>Hardware Requirements</span></h1>
      <p class="page-hero-desc">
        Engineered to give existing computers a second life and run lightning-fast on modern x86-64 and ARM64 thin clients without costly storage or RAM upgrades.
      </p>
    </section>

    <section class="section-wrap" style="padding-top: 0;">
      <div class="specs-table-container">
        <table class="specs-table">
          <thead>
            <tr>
              <th>Component</th>
              <th>Minimum Requirement</th>
              <th>Recommended Specification</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>Processor (CPU)</strong></td>
              <td>64-bit x86-64 (Intel Core 2 Duo, AMD Athlon 64, or newer), or 64-bit ARM that boots with UEFI</td>
              <td>Intel Core i3/i5/i7 (2nd gen+), Celeron J4105, or modern AMD Ryzen</td>
            </tr>
            <tr>
              <td><strong>System Memory (RAM)</strong></td>
              <td>2 GB RAM (the system and the browser run from RAM)</td>
              <td>4 GB or 8 GB RAM for ultra-smooth multi-app switching</td>
            </tr>
            <tr>
              <td><strong>Storage Drive</strong></td>
              <td>2 GB+ USB flash drive (USB 2.0 or 3.0); internal disk not required</td>
              <td>Fast USB 3.0/3.1 Thumb Drive or Internal M.2 / SATA SSD</td>
            </tr>
            <tr>
              <td><strong>Network</strong></td>
              <td>10/100 Mbps Fast Ethernet or 802.11n Wi-Fi</td>
              <td>Gigabit Ethernet (1000 Mbps) or 802.11ac Wi-Fi</td>
            </tr>
            <tr>
              <td><strong>Display Output</strong></td>
              <td>VGA / DVI / HDMI supporting 1024x768 resolution</td>
              <td>1080p Full HD (1920x1080) or higher via HDMI/DisplayPort</td>
            </tr>
            <tr>
              <td><strong>Compatibility</strong></td>
              <td colspan="2">Any 64-bit x86 desktop, laptop or thin client that can start from a USB drive, with legacy BIOS or UEFI firmware (Secure Boot supported); a 64-bit ARM computer with UEFI firmware; or a Raspberry Pi 4, Pi 400 or Compute Module 4 from its own card image. <a href="/hardware">The models organizations run it on</a></td>
            </tr>
          </tbody>
        </table>
      </div>

      <div style="margin-top: 48px; background: var(--bg-surface); border: 1px solid var(--border); border-radius: var(--radius-lg); padding: 36px;">
        <h2 style="font-size: 1.5rem; font-weight: 700; margin-bottom: 16px; color: var(--text-main);">Edge &amp; Software Architecture</h2>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 24px;">
          <div>
            <h3 style="font-size: 1.0625rem; font-weight: 650; margin-bottom: 8px; color: var(--accent-text);">Workstation Client Stack</h3>
            <ul style="list-style: disc; padding-left: 20px; font-size: 0.875rem; color: var(--text-muted); line-height: 1.6;">
              <li>Debian 13 (Trixie) Live-Build distribution, for x86-64 and ARM64</li>
              <li>Kiosk session started by the kiosk user without a login prompt, X running without root where the graphics allow</li>
              <li>Openbox minimal window manager with disabled keybindings</li>
              <li>Loopback Agent Daemon (Python 3.13, bound strictly to 127.0.0.1:8888)</li>
              <li>MV3 Browser Extension with shadow-DOM navigation &amp; lock curtain</li>
            </ul>
          </div>
          <div>
            <h3 style="font-size: 1.0625rem; font-weight: 650; margin-bottom: 8px; color: var(--accent-text);">Cloudflare Edge Controller</h3>
            <ul style="list-style: disc; padding-left: 20px; font-size: 0.875rem; color: var(--text-muted); line-height: 1.6;">
              <li>Serverless Cloudflare Worker deployed across 300+ edge locations</li>
              <li>D1 distributed SQLite database for configuration and audit trails</li>
              <li>OrgHub Durable Objects for real-time WebSocket state distribution</li>
              <li>RemoteRelay Durable Objects for in-browser VNC bridging</li>
              <li>Zero runtime npm dependencies, 100% Web Crypto PBKDF2-HMAC-SHA256</li>
            </ul>
          </div>
        </div>
      </div>
    </section>`;
}

function hardwareMainHtml(
  models: HardwareModel[],
  computedAt: number | null,
  certified: CertifiedModel[],
  resellers: PublicReseller[]
): string {
  const isCertified = certifiedLookup(certified);
  const day = (seconds: number) => new Date(seconds * 1000).toISOString().slice(0, 10);
  const certifiedRows = certified
    .map(
      (c) => `
            <tr>
              <td><strong>${escapeHtml(c.vendor)}</strong></td>
              <td>${escapeHtml(c.model)}</td>
              <td>${escapeHtml(day(c.certifiedAt))}</td>
              <td>${c.note ? escapeHtml(c.note) : "\u2014"}</td>
            </tr>`
    )
    .join("");
  const certifiedHtml = certified.length
    ? `
      <h2 class="hw-state" id="certified">Certified models</h2>
      <p class="docs-source">We tested these ourselves: each starts, plays video with hardware decoding and stays on the network on the current release.</p>
      <div class="specs-table-container">
        <table class="specs-table">
          <thead><tr><th>Manufacturer</th><th>Model</th><th>Certified on</th><th>Notes</th></tr></thead>
          <tbody>${certifiedRows}
          </tbody>
        </table>
      </div>
      <h2 class="hw-state">In use</h2>`
    : "";
  const states = new Map<string, PublicReseller[]>();
  for (const r of resellers) states.set(r.state, [...(states.get(r.state) ?? []), r]);
  const resellersHtml = resellers.length
    ? `
    <section class="section-wrap" style="padding-top: 0;" id="resellers">
      <h2 class="section-title">Where to buy</h2>
      <p class="docs-source">Resellers who sell and set up computers for Lab Kiosk. They are independent businesses; we list them, we do not take a share.</p>
      ${[...states.entries()]
        .map(
          ([state, list]) => `
      <h3 class="hw-state">${escapeHtml(state)}</h3>
      <div class="hw-resellers">${list
        .map((r) => {
          const site = r.website ? safeHttpUrl(r.website) : null;
          return `
        <article class="hw-reseller">
          <h3>${escapeHtml(r.company)}</h3>
          <p>${escapeHtml(r.city)}</p>
          ${r.stocks ? `<p>Stocks: ${escapeHtml(r.stocks)}</p>` : ""}
          <p><a href="tel:${escapeAttr(r.phone.replace(/[^0-9+]/g, ""))}">${escapeHtml(r.phone)}</a> · <a href="mailto:${escapeAttr(r.email)}">${escapeHtml(r.email)}</a></p>
          ${site ? `<p><a href="${escapeAttr(site)}" target="_blank" rel="noopener noreferrer nofollow">${escapeHtml(new URL(site).hostname)}</a></p>` : ""}
        </article>`;
        })
        .join("")}
      </div>`
        )
        .join("")}
    </section>`
    : "";
  const percent = (part: number, whole: number) => (whole ? `${Math.round((part / whole) * 100)}%` : "\u2014");
  const memory = (mb: number | null) => (mb === null ? "\u2014" : mb >= 1024 ? `${Math.round(mb / 1024)} GB` : `${mb} MB`);
  const rows = models
    .map(
      (m) => `
            <tr>
              <td><strong>${escapeHtml(m.vendor)}</strong></td>
              <td>${escapeHtml(m.model)}${isCertified(m.vendor, m.model) ? ` <span class="hw-certified">Certified</span>` : ""}</td>
              <td>${m.organizations}</td>
              <td>${m.workstations}</td>
              <td>${percent(m.uefi, m.workstations)}</td>
              <td>${percent(m.touch, m.workstations)}</td>
              <td>${memory(m.minMemoryMb)}</td>
            </tr>`
    )
    .join("");
  const updated = computedAt ? new Date(computedAt * 1000).toISOString().slice(0, 10) : null;
  return `
    <section class="page-hero">
      <h1 class="page-hero-title">Hardware <span>organizations run it on</span></h1>
      <p class="page-hero-desc">
        Every Lab Kiosk workstation reports its manufacturer and model when it starts. This list shows each model that at least ${PUBLIC_MODEL_MIN_ORGANIZATIONS} organizations run, so no row points at one organization. It is what is in use, not a promise: check a new model with the live USB stick before you buy many.
      </p>
    </section>

    <section class="section-wrap" style="padding-top: 0;">${certifiedHtml}
      <div class="specs-table-container">
        <table class="specs-table">
          <thead>
            <tr>
              <th>Manufacturer</th>
              <th>Model</th>
              <th>Organizations</th>
              <th>Workstations</th>
              <th>Starting in UEFI mode</th>
              <th>With a touchscreen</th>
              <th>Least memory seen</th>
            </tr>
          </thead>
          <tbody>${
            rows ||
            `
            <tr><td colspan="7">No model is run by ${PUBLIC_MODEL_MIN_ORGANIZATIONS} organizations yet.</td></tr>`
          }
          </tbody>
        </table>
      </div>
      <p class="docs-source">${updated ? `Counted on ${escapeHtml(updated)}, from each workstation's latest start. ` : ""}The minimum and recommended hardware are on the <a href="/specs">specifications page</a>.</p>
    </section>${resellersHtml}
    <section class="section-wrap" style="padding-top: 0;">
      <p class="docs-source">Do you sell or service computers? <a href="/contact?reason=reseller">Become a reseller</a> and be listed here once we approve you.</p>
    </section>`;
}

/** /status: the platform's checks and incidents (src/status.ts). */
export function renderPlatformStatusHtml(data: LandingOptions, components: ComponentStatus[], incidents: Incident[], nowSeconds: number): string {
  return renderPublicShell(data, {
    title: "Lab Kiosk Status",
    description: "Whether the Lab Kiosk console, workstation connections, email and updates are working, and the incidents of the last 90 days.",
    // Not in the top navigation; naming a page keeps Home from being marked as the current one.
    activeNav: "status",
    mainHtml: statusMainHtml(components, incidents, nowSeconds)
  });
}

/** /hardware: the models enough organizations run, from their workstations' own reports (src/hardware.ts). */
export function renderHardwareHtml(
  data: LandingOptions,
  models: HardwareModel[],
  computedAt: number | null,
  certified: CertifiedModel[] = [],
  resellers: PublicReseller[] = []
): string {
  return renderPublicShell(data, {
    title: "Lab Kiosk OS - Hardware Organizations Run It On",
    description: `The computer models at least ${PUBLIC_MODEL_MIN_ORGANIZATIONS} organizations run Lab Kiosk on, counted from their workstations' own reports.`,
    activeNav: "specs",
    mainHtml: hardwareMainHtml(models, computedAt, certified, resellers),
    // An ad under an empty table is an ad on a page with nothing to read: none until it lists something.
    adAfterContent: models.length > 0 || resellers.length > 0
  });
}

/** A tier's price per month in both periods, for the period switch: the monthly figure shows until a script picks yearly. */
function periodPrice(monthly: number, yearly: number): string {
  const inr = (n: number) => `&#8377;${Math.round(n).toLocaleString("en-IN")}`;
  return `<span data-price-month>${inr(monthly)}</span><span data-price-year hidden>${inr(yearly / 12)}</span> <small>a month</small>`;
}

function periodNote(yearly: number): string {
  return `<p class="pricing-billed"><span data-price-month>Billed monthly</span><span data-price-year hidden>Billed &#8377;${yearly.toLocaleString("en-IN")} once a year</span></p>`;
}

/**
 * Plans & pricing, from the catalogue the console sells from (src/plans.ts
 * CATALOGUE), so this page and checkout can never disagree. The calculator
 * works a total out the way checkout does.
 */
function pricingMainHtml(nonce: string, gstPercent: number): string {
  const p = PRICING;
  const t = CATALOGUE;
  const tick = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>`;
  const list = (items: string[]) => `<ul class="pricing-features">${items.map((i) => `<li>${tick}<span>${i}</span></li>`).join("")}</ul>`;
  const inr = (n: number) => `&#8377;${n.toLocaleString("en-IN")}`;
  const yes = `<span class="compare-yes" role="img" aria-label="Included">${tick}</span>`;
  const no = `<span class="compare-no" role="img" aria-label="Not included">&mdash;</span>`;
  const gstLine = gstPercent ? `Prices are before ${gstPercent}% GST.` : "No GST is charged at present.";
  const row = (label: string, cells: string[]) => `<tr><th scope="row">${label}</th>${cells.map((c) => `<td>${c}</td>`).join("")}</tr>`;
  const calcTiers = (["starter", "standard", "pro"] as const).map((k) => ({
    tier: k,
    label: t[k].label,
    monthly: t[k].monthly,
    yearly: t[k].yearly,
    included: t[k].includedWorkstations,
    extraMonthly: t[k].extraMonthly,
    extraYearly: t[k].extraYearly,
    seatsIncluded: t[k].includedRemoteSeats,
    seatMonthly: t[k].remoteMonthly,
    seatYearly: t[k].remoteYearly
  }));
  return `
    <section class="page-hero">
      <div class="hero-badge-container">
        <span class="badge badge-blue">Plans &amp; Pricing</span>
        <span class="badge badge-green">${p.trialDays}-day free trial</span>
      </div>
      <h1 class="page-hero-title">Plans that <span>grow with your site</span></h1>
      <p class="page-hero-desc">
        Start free on ${p.freeWorkstations} workstations, try ${t.standard.label} free for ${p.trialDays} days, then pay monthly or yearly. Plans renew by themselves, and you can cancel any time. Verified education institutions use Lab Kiosk free.
      </p>
      <div class="pricing-period" role="group" aria-label="Billing period">
        <button type="button" data-period="month" aria-pressed="true">Monthly</button>
        <button type="button" data-period="year" aria-pressed="false">Yearly <span class="badge badge-green">2 months free</span></button>
      </div>
    </section>

    <section class="section-wrap" style="padding-top: 0;">
      <div class="pricing-grid pricing-grid-4">
        <div class="pricing-card">
          <h2 class="pricing-tier">Free</h2>
          <div class="pricing-sub">For trying Lab Kiosk on a few computers, for as long as you like.</div>
          <div class="pricing-price">${inr(0)} <small>forever</small></div>
          <p class="pricing-billed">No card needed</p>
          ${list([
            `Up to ${p.freeWorkstations} workstations`,
            `${STAFF_LIMITS.free} staff accounts besides you`,
            "Tamper-proof OS and managed Chromium",
            "Central web console and User Portal"
          ])}
          <a class="btn btn-ghost btn-block" href="/register">Create a free account</a>
        </div>

        <div class="pricing-card">
          <h2 class="pricing-tier">${t.starter.label}</h2>
          <div class="pricing-sub">For a small room or office.</div>
          <div class="pricing-price">${periodPrice(t.starter.monthly, t.starter.yearly)}</div>
          ${periodNote(t.starter.yearly)}
          ${list([
            `${t.starter.includedWorkstations} workstations, then ${inr(t.starter.extraMonthly)} a month each`,
            `${t.starter.staff} staff accounts`,
            "Every console feature, including exams and usage reports",
            "Remote Control as an add-on"
          ])}
          <a class="btn btn-ghost btn-block" href="/register">Get started</a>
        </div>

        <div class="pricing-card featured">
          <div class="pricing-card-badge">${p.trialDays} days free</div>
          <h2 class="pricing-tier">${t.standard.label}</h2>
          <div class="pricing-sub">For a whole site, and the plan most organizations choose.</div>
          <div class="pricing-price">${periodPrice(t.standard.monthly, t.standard.yearly)}</div>
          ${periodNote(t.standard.yearly)}
          ${list([
            `${t.standard.includedWorkstations} workstations, then ${inr(t.standard.extraMonthly)} a month each`,
            `${t.standard.staff} staff accounts`,
            "Every console feature, including exams and usage reports",
            "Remote Control as an add-on",
            `Try it free for ${p.trialDays} days, no card needed`
          ])}
          <a class="btn btn-primary btn-block" href="/register">Start the free trial</a>
        </div>

        <div class="pricing-card">
          <h2 class="pricing-tier">${t.pro.label}</h2>
          <div class="pricing-sub">For large sites and several rooms run by one team.</div>
          <div class="pricing-price">${periodPrice(t.pro.monthly, t.pro.yearly)}</div>
          ${periodNote(t.pro.yearly)}
          ${list([
            `${t.pro.includedWorkstations} workstations, then ${inr(t.pro.extraMonthly)} a month each`,
            `${t.pro.staff} staff accounts`,
            `Remote Control on ${t.pro.includedRemoteSeats} workstations included`,
            "Priority support"
          ])}
          <a class="btn btn-ghost btn-block" href="/register">Get started</a>
        </div>
      </div>
      <p class="pricing-footnote">${gstLine} A yearly plan costs ten months. Online plans go up to ${p.salesAbove} workstations; for more, ask for a Custom plan from Plan &amp; billing in your console, or <a href="/contact?reason=sales">talk to sales</a>.</p>

      <div class="pricing-grid pricing-grid-2">
        <div class="pricing-card pricing-card-row">
          <h2 class="pricing-tier">Education</h2>
          <div class="pricing-sub">For institutions recognised by an education board, university or regulator.</div>
          ${list([
            `${t.education.includedWorkstations} workstations and ${t.education.staff} staff, free for a year at a time`,
            `Remote Control at half price: ${inr(t.education.remoteMonthly)} a month per workstation`,
            `A custom domain for ${inr(t.education.domainMonthly)} a month`,
            "Apply from Plan &amp; billing in your console; we check every application by hand"
          ])}
          <a class="btn btn-ghost" href="/register">Register, then apply</a>
        </div>
        <div class="pricing-card pricing-card-row">
          <h2 class="pricing-tier">Custom</h2>
          <div class="pricing-sub">For more than ${p.salesAbove} computers, several sites, or invoiced billing.</div>
          ${list(["Any number of workstations and sites", "Your own domain, such as kiosk.example.org", "Ask from Plan &amp; billing in your console; we email a payment link with the price", "Priority onboarding, and help with certified hardware"])}
          <a class="btn btn-ghost" href="/register">Register, then ask</a>
          <a class="btn btn-ghost" href="/contact?reason=sales">Contact sales</a>
        </div>
      </div>

      <div class="docs-callout pricing-addon">
        <strong>Remote Control add-on:</strong> see and control a workstation's screen from the console. ${inr(t.standard.remoteMonthly)} a month (${inr(t.standard.remoteYearly)} a year) for each workstation that carries a seat; ${t.pro.label} includes ${t.pro.includedRemoteSeats}. Move a seat to another workstation whenever you like.<br>
        <strong>Custom domain add-on:</strong> serve the console and homepage from your own domain. ${inr(t.standard.domainMonthly)} a month (${inr(t.standard.domainYearly)} a year) on ${t.starter.label}, ${t.standard.label} and Education; included in ${t.pro.label} and Custom.
      </div>
    </section>

    <section class="section-wrap">
      <h2 class="section-title">Compare plans</h2>
      <div class="compare-wrap">
        <table class="compare-table">
          <thead><tr><th scope="col"><span class="visually-hidden">Feature</span></th><th scope="col">Free</th><th scope="col">${t.starter.label}</th><th scope="col">${t.standard.label}</th><th scope="col">${t.pro.label}</th></tr></thead>
          <tbody>
            ${row("Workstations included", [String(p.freeWorkstations), String(t.starter.includedWorkstations), String(t.standard.includedWorkstations), String(t.pro.includedWorkstations)])}
            ${row("Each extra workstation, a month", [no, inr(t.starter.extraMonthly), inr(t.standard.extraMonthly), inr(t.pro.extraMonthly)])}
            ${row("Staff accounts besides you", [String(STAFF_LIMITS.free), String(t.starter.staff), String(t.standard.staff), String(t.pro.staff)])}
            ${row("Remote Control seats included", [no, "0", "0", String(t.pro.includedRemoteSeats)])}
            ${row("More Remote Control seats, a month", [no, `${inr(t.starter.remoteMonthly)} each`, `${inr(t.standard.remoteMonthly)} each`, `${inr(t.pro.remoteMonthly)} each`])}
            ${row("Custom domain, a month", [no, inr(t.starter.domainMonthly), inr(t.standard.domainMonthly), "Included"])}
            ${row("Live screens, lock and broadcast", [yes, yes, yes, yes])}
            ${row("User Portal and domain allowlist", [yes, yes, yes, yes])}
            ${row("Exam mode, power schedules, usage reports", [yes, yes, yes, yes])}
            ${row("Single sign-on with Google or Microsoft", [yes, yes, yes, yes])}
            ${row("Invoices for every payment", [no, yes, yes, yes])}
            ${row("Support", ["Docs", "Email", "Email", "Priority"])}
          </tbody>
        </table>
      </div>
    </section>

    <section class="section-wrap">
      <h2 class="section-title">Work out your price</h2>
      <div class="pricing-calc" id="pricing-calc">
        <div class="calc-fields">
          <label class="calc-field">Plan
            <select id="calc-tier">${calcTiers.map((c) => `<option value="${c.tier}"${c.tier === "standard" ? " selected" : ""}>${c.label}</option>`).join("")}</select>
          </label>
          <label class="calc-field">Workstations
            <input type="number" id="calc-ws" min="1" max="${p.salesAbove}" step="1" value="${t.standard.includedWorkstations}" inputmode="numeric">
          </label>
          <label class="calc-field">Remote Control seats
            <input type="number" id="calc-seats" min="0" max="${p.salesAbove}" step="1" value="0" inputmode="numeric">
          </label>
        </div>
        <div class="calc-result" aria-live="polite">
          <div class="calc-row"><span>Paid monthly</span><strong id="calc-month">&mdash;</strong></div>
          <div class="calc-row"><span>Paid yearly</span><strong id="calc-year">&mdash;</strong></div>
          <p class="calc-note" id="calc-note">${gstLine} The total at checkout is worked out the same way.</p>
        </div>
      </div>
    </section>

    <section class="section-wrap">
      <h2 class="section-title">Questions about billing</h2>
      <div class="pricing-faq">
        <details><summary>How does renewal work?</summary><p>A plan renews by itself at the end of each month or year, through the card, UPI mandate or netbanking mandate you authorised on Razorpay. Razorpay tells you before each charge.</p></details>
        <details><summary>How do I cancel?</summary><p>Under Plan &amp; billing in your console. Nothing more is charged, and the plan stays until the end of the period you paid for; resume before then and nothing changes. Payments already made are not refunded; see the <a href="/refunds">Refund &amp; Cancellation Policy</a>.</p></details>
        <details><summary>What if a payment fails?</summary><p>Razorpay tries again over the next few days and we tell you. If it still fails, the plan stays for 7 more days so you can update the payment method; after that the organization moves to Free.</p></details>
        <details><summary>Can I change plans in the middle of a period?</summary><p>Yes. Moving up applies at once, and you pay only the difference for the rest of the period. Moving down, or between monthly and yearly, applies when the period ends.</p></details>
        <details><summary>What happens above my plan's limits?</summary><p>Workstations beyond the plan stay enrolled and show a notice instead of your portal until a licence is free; staff beyond it are suspended until there is room. Nothing is deleted, and you choose which ones stay active.</p></details>
        <details><summary>Do I get an invoice?</summary><p>Every payment has an invoice under Plan &amp; billing. Add your GSTIN and billing address there to have them printed on it.</p></details>
      </div>
      <div class="docs-callout" style="margin-top: 32px;">
        <strong>Self-hosting:</strong> the source is available to run the control plane on your own Cloudflare account. Self-hosted use is free only for accredited educational institutions and non-commercial evaluation on up to 45 computers, under the <a href="/terms">LabKiosk Software License</a>; everyone else needs a commercial license. <a href="/docs">Read the self-host docs</a>.
      </div>
    </section>
    <script nonce="${escapeAttr(nonce)}">
      (function () {
        "use strict";
        var TIERS = ${escapeJson(calcTiers)};
        var GST = ${escapeJson(gstPercent)};
        var SALES_ABOVE = ${escapeJson(p.salesAbove)};
        var buttons = document.querySelectorAll(".pricing-period [data-period]");
        function setPeriod(period) {
          buttons.forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.period === period)); });
          document.querySelectorAll("[data-price-month]").forEach(function (el) { el.hidden = period !== "month"; });
          document.querySelectorAll("[data-price-year]").forEach(function (el) { el.hidden = period !== "year"; });
        }
        buttons.forEach(function (b) { b.addEventListener("click", function () { setPeriod(b.dataset.period); }); });
        function rupees(n) { return "₹" + Math.round(n).toLocaleString("en-IN"); }
        function whole(input, min) {
          var v = parseInt(input.value, 10);
          if (!isFinite(v) || v < min) v = min;
          var max = parseInt(input.max, 10);
          if (isFinite(max) && v > max) v = max;
          return v;
        }
        function calc() {
          var chosen = document.getElementById("calc-tier").value;
          var tier = TIERS.filter(function (x) { return x.tier === chosen; })[0];
          var ws = whole(document.getElementById("calc-ws"), 1);
          var seats = whole(document.getElementById("calc-seats"), 0);
          var extra = Math.max(0, ws - tier.included);
          var paidSeats = Math.max(0, seats - tier.seatsIncluded);
          var tax = 1 + GST / 100;
          var month = (tier.monthly + extra * tier.extraMonthly + paidSeats * tier.seatMonthly) * tax;
          var year = (tier.yearly + extra * tier.extraYearly + paidSeats * tier.seatYearly) * tax;
          document.getElementById("calc-month").textContent = rupees(month) + " a month";
          document.getElementById("calc-year").textContent = rupees(year) + " a year";
          document.getElementById("calc-note").textContent =
            tier.label + " covers " + tier.included + " workstations" + (tier.seatsIncluded ? " and " + tier.seatsIncluded + " Remote Control seats" : "") + "; " +
            (extra ? extra + " more workstation" + (extra === 1 ? "" : "s") + " added. " : "nothing extra. ") +
            (GST ? "Includes " + GST + "% GST. " : "No GST is charged at present. ") +
            (ws >= SALES_ABOVE ? "For more workstations, ask for a Custom plan from Plan & billing." : "The total at checkout is worked out the same way.");
        }
        ["calc-tier", "calc-ws", "calc-seats"].forEach(function (id) { document.getElementById(id).addEventListener("input", calc); });
        calc();
      })();
    </script>`;
}

/** "7 October 2026": a release's date as people write one. */
const RELEASE_DATE = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** "~720 MB", from the size GitHub reports for the ISO. */
function isoSizeLabel(bytes: number | null | undefined): string {
  const mb = Math.round((Number(bytes) || 0) / (1024 * 1024) / 10) * 10;
  return mb > 0 ? `~${mb} MB` : "";
}

/** A security rebuild's GitHub release, named by security-rebuild.yml. */
const SECURITY_RELEASE_NAME = /\(security\)$/;

/** "7 October 2026", from Unix seconds. */
function releaseDay(seconds: number): string {
  return RELEASE_DATE.format(new Date(seconds * 1000));
}

/**
 * One major release in the version history: its newest release, what changed,
 * where its files are, and its support status. `newest` marks the release
 * offered as the download.
 */
function releaseCardHtml(
  entry: MajorDownload,
  newest: boolean,
  support: { status: SupportStatus; endOfLifeAt: number | null } | undefined
): string {
  const { note, overTheAir } = entry;
  const name = `Lab Kiosk ${entry.major}.x`;
  const overTheAirUrl = overTheAir ? safeHttpUrl(overTheAir.url) : null;
  const { items, writtenByAi } = releaseHighlights(note);
  const releaseUrl = safeHttpUrl(note.url);
  const isoUrl = note.iso_url ? safeHttpUrl(note.iso_url) : null;
  const checksumUrl = note.checksum_url ? safeHttpUrl(note.checksum_url) : null;
  const size = isoSizeLabel(note.iso_bytes);
  const arm64Url = note.arm64_iso_url ? safeHttpUrl(note.arm64_iso_url) : null;
  const arm64Size = isoSizeLabel(note.arm64_iso_bytes);
  return `
          <div class="changelog-card">
            <div class="changelog-head">
              <span class="changelog-version">${escapeHtml(note.tag)}</span>
              <span class="changelog-date">${newest ? `<span class="badge badge-green">Latest</span> ` : ""}${support?.status === "security_only" ? `<span class="badge badge-yellow">Security fixes only</span> ` : ""}${SECURITY_RELEASE_NAME.test(note.name) ? `<span class="badge badge-yellow">Security update</span> ` : ""}${escapeHtml(releaseDay(note.published_at))}</span>
            </div>
            ${
              items.length
                ? `<ul class="changelog-bullets">${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`
                : `<p class="changelog-note">The changes in this release are listed in its notes on GitHub.</p>`
            }
            ${writtenByAi ? `<p class="changelog-note">Summary written by AI from this release\u2019s change list. The full list is in the release notes.</p>` : ""}
            ${isoUrl ? "" : `<p class="changelog-note">This release has no ISO of its own: installed workstations running its line receive it over the air. A new install starts from the ISO above.</p>`}
            ${
              overTheAir
                ? `<p class="changelog-note">Security update ${overTheAirUrl ? `<a href="${escapeHtml(overTheAirUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(overTheAir.tag)}</a>` : escapeHtml(overTheAir.tag)} (${escapeHtml(releaseDay(overTheAir.published_at))}) reaches installed workstations over the air; a new install from this ISO receives it the same way.</p>`
                : ""
            }
            ${
              support?.endOfLifeAt
                ? `<p class="changelog-note">${escapeHtml(name)} reaches end of life on ${escapeHtml(releaseDay(support.endOfLifeAt))}: from then on it receives no updates, security fixes included.</p>`
                : support?.status === "security_only"
                ? `<p class="changelog-note">${escapeHtml(name)} receives security fixes only. Start a new install from the newest version.</p>`
                : ""
            }
            ${note.iso_sha256 ? `<p class="changelog-checksum">SHA256 <code>${escapeHtml(note.iso_sha256)}</code></p>` : ""}
            <div style="margin-top: 16px; display: flex; align-items: center; flex-wrap: wrap; gap: 12px;">
              ${releaseUrl ? `<a href="${escapeHtml(releaseUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">Release notes</a>` : ""}
              ${isoUrl ? `<a href="${escapeHtml(isoUrl)}" class="btn btn-secondary btn-sm">Download ${escapeHtml(note.tag)} ISO${arm64Url ? " for x86-64" : ""}${size ? ` (${escapeHtml(size)})` : ""}</a>` : ""}
              ${arm64Url ? `<a href="${escapeHtml(arm64Url)}" class="btn btn-secondary btn-sm">Download ${escapeHtml(note.tag)} ISO for ARM64${arm64Size ? ` (${escapeHtml(arm64Size)})` : ""}</a>` : ""}
              ${checksumUrl ? `<a href="${escapeHtml(checksumUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-ghost btn-sm">${note.iso_sha256 ? "SHA256 file" : "SHA256"}</a>` : ""}
            </div>
          </div>`;
}

/**
 * The newest release's arm64 ISO, when it has one: for 64-bit ARM computers
 * and virtual machines that boot with UEFI. A Raspberry Pi boots with its own
 * firmware, not UEFI, and does not start it.
 */
function arm64DownloadHtml(latest: ReleaseNote | null): string {
  const isoUrl = latest?.arm64_iso_url ? safeHttpUrl(latest.arm64_iso_url) : null;
  if (!latest || !isoUrl) return "";
  const checksumUrl = latest.arm64_checksum_url ? safeHttpUrl(latest.arm64_checksum_url) : null;
  const isoName = isoFileName(isoUrl) || ARM64_RELEASE_ISO_NAME;
  const size = isoSizeLabel(latest.arm64_iso_bytes);
  const releaseUrl = safeHttpUrl(latest.url);
  return `
      <div class="download-hero-card">
        <div style="display: flex; justify-content: space-between; align-items: baseline; flex-wrap: wrap; gap: 12px; margin-bottom: 8px;">
          <h2 style="font-size: 1.375rem; font-weight: 700; color: var(--text-main);">Lab Kiosk OS ${escapeHtml(latest.tag)} for ARM64</h2>
          <span class="badge badge-blue">UEFI</span>
        </div>
        <p style="font-size: 0.9375rem; color: var(--text-muted); margin-bottom: 20px;">
          For 64-bit ARM computers and virtual machines that boot with UEFI. A Raspberry Pi starts from its own firmware, not UEFI: a Raspberry Pi 4, Pi 400 or Compute Module 4 takes the SD card image <code>labkiosk-debian13-raspi-arm64.img.xz</code>${releaseUrl ? `, published with <a href="${escapeHtml(releaseUrl)}" target="_blank" rel="noopener noreferrer">the release</a>` : ""}.
        </p>
        <div style="margin: 24px 0; display: flex; flex-wrap: wrap; gap: 12px;">
          <a href="${escapeHtml(isoUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-lg">Download ${escapeHtml(latest.tag)} for ARM64${size ? ` (${escapeHtml(size)})` : ""}</a>
          ${checksumUrl ? `<a href="${escapeHtml(checksumUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-ghost btn-lg">${escapeHtml(isoName)}.sha256</a>` : ""}
        </div>
        ${
          latest.arm64_iso_sha256
            ? `<div class="checksum-box"><strong>SHA256 Checksum:</strong><br><code class="checksum-value">${escapeHtml(latest.arm64_iso_sha256)}</code><br>
          Compare it with the output of <code>sha256sum ${escapeHtml(isoName)}</code> before writing the image.</div>`
            : ""
        }
      </div>
`;
}

function downloadMainHtml(
  mirrorUrl: string | null,
  majors: readonly MajorDownload[],
  support: ReadonlyArray<{ major: number; status: SupportStatus; endOfLifeAt: number | null }>
): string {
  // Everything about a release on this page is what GitHub published for it:
  // nothing here names a version, a size or a checksum of its own. Each major
  // is listed by its newest release only, and a major at end of life is named
  // instead of listed. The download is the newest listed release with an ISO;
  // a newer security release, which has none, is named in its card.
  const supportOf = new Map(support.map((s) => [s.major, s]));
  const listed = majors.filter((m) => supportOf.get(m.major)?.status !== "end_of_life");
  const latest = listed.find((m) => m.note.iso_url)?.note ?? null;
  const isoUrl = mirrorUrl || (latest?.iso_url ? safeHttpUrl(latest.iso_url) : null) || LATEST_ISO_URL;
  const checksumUrl = (latest?.checksum_url ? safeHttpUrl(latest.checksum_url) : null) || LATEST_CHECKSUM_URL;
  const size = isoSizeLabel(latest?.iso_bytes) || "~720 MB";
  // The names and the Debian release are the release's own, from its files.
  const isoName = isoFileName(latest?.iso_url) || RELEASE_ISO_NAME;
  const checksumName = `${isoName}.sha256`;
  const debian = isoDebianRelease(isoName) || "Debian";
  const arm64 = arm64DownloadHtml(latest);
  const downloadAction = `<a href="${escapeHtml(isoUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-lg btn-block">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
        Download ${latest ? escapeHtml(latest.tag) : "the latest release"} (.ISO)
      </a>`;
  const ended = support.filter((s) => s.status === "end_of_life").sort((a, b) => b.major - a.major);
  const endedHtml = ended.length
    ? `
        <div class="docs-callout" style="border-left-color: var(--danger);">
          <strong>End of life:</strong> ${ended
            .map((s) => `Lab Kiosk ${escapeHtml(String(s.major))}.x${s.endOfLifeAt ? ` (since ${escapeHtml(releaseDay(s.endOfLifeAt))})` : ""}`)
            .join(", ")}. ${ended.length === 1 ? "It receives" : "They receive"} no further updates, security fixes included, and ${ended.length === 1 ? "is" : "are"} no longer offered here. Move workstations on ${ended.length === 1 ? "it" : "them"} to the newest version.
        </div>`
    : "";
  const historyHtml = listed.length
    ? listed.map((m) => releaseCardHtml(m, m.note.tag === latest?.tag, supportOf.get(m.major))).join("")
    : `
          <div class="changelog-card">
            <div class="changelog-head">
              <span class="changelog-version">Release notes</span>
              <span class="badge badge-blue">x86-64 Hybrid ISO</span>
            </div>
            <ul class="changelog-bullets">
              <li>Every release is published on GitHub with its notes, its ISO and the ISO's SHA256 checksum.</li>
              <li>The newest release is always at the same address, so a bookmark or a script keeps working.</li>
            </ul>
            <div style="margin-top: 16px; display: flex; align-items: center; flex-wrap: wrap; gap: 12px;">
              <a href="${RELEASES_URL}/latest" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">Latest release notes</a>
              <a href="${LATEST_ISO_URL}" class="btn btn-secondary btn-sm">Download the latest ISO (~720 MB)</a>
            </div>
          </div>`;

  return `
    <section class="page-hero">
      <div class="hero-badge-container">
        <span class="badge badge-blue">Official Distribution</span>
        <span class="badge badge-green">${latest ? `Latest Release ${escapeHtml(latest.tag)}` : "Latest Release"}</span>
      </div>
      <h1 class="page-hero-title">Download <span>Lab Kiosk OS</span></h1>
      <p class="page-hero-desc">
        Lightweight, immutable ${escapeHtml(debian)} live-build image for ${arm64 ? "x86-64 and ARM64 computers" : "Intel and AMD (x86-64) computers"}. Flash it to a USB drive and turn any computer into a managed browser workstation.
      </p>
    </section>

    <section class="section-wrap" style="padding-top: 0;">
      <div class="download-hero-card">
        <div style="display: flex; justify-content: space-between; align-items: baseline; flex-wrap: wrap; gap: 12px; margin-bottom: 8px;">
          <h2 style="font-size: 1.375rem; font-weight: 700; color: var(--text-main);">Lab Kiosk OS${latest ? ` ${escapeHtml(latest.tag)}` : ""} for Intel and AMD (x86-64)</h2>
          <span class="badge badge-green">Stable Release</span>
        </div>
        <p style="font-size: 0.9375rem; color: var(--text-muted); margin-bottom: 20px;">
          Includes the ${escapeHtml(debian)} long-term kernel, Chromium enterprise policy, loopback agent daemon, and tmpfs RAM overlay.
        </p>

        <div class="download-meta-grid">
          <div class="download-meta-item">
            <span class="download-meta-label">Architecture</span>
            <span class="download-meta-val">x86-64 (AMD64)</span>
          </div>
          <div class="download-meta-item">
            <span class="download-meta-label">Format</span>
            <span class="download-meta-val">Hybrid ISO (BIOS + UEFI)</span>
          </div>
          <div class="download-meta-item">
            <span class="download-meta-label">Size</span>
            <span class="download-meta-val">${escapeHtml(size)}</span>
          </div>
          <div class="download-meta-item">
            <span class="download-meta-label">Base OS</span>
            <span class="download-meta-val">${escapeHtml(debian)}</span>
          </div>
        </div>

        <div style="margin: 24px 0;">
          ${downloadAction}
        </div>

        <div class="checksum-box">
          <strong>SHA256 Checksum:</strong><br>
          ${
            latest?.iso_sha256
              ? `<code class="checksum-value">${escapeHtml(latest.iso_sha256)}</code><br>
          Compare it with the output of <code>sha256sum ${escapeHtml(isoName)}</code> before writing the image. It is also published with the release as
          <a href="${escapeHtml(checksumUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(checksumName)}</a>.`
              : `Published with every release as
          <a href="${escapeHtml(checksumUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(checksumName)}</a>.
          Compare it with the output of <code>sha256sum ${escapeHtml(isoName)}</code> before writing the image.`
          }
        </div>
      </div>
${arm64}
      <div style="max-width: 840px; margin: 0 auto 56px;">
        <h2 style="font-size: 1.5rem; font-weight: 700; color: var(--text-main); margin-bottom: 6px;">3-Step Deployment Guide</h2>
        <p style="font-size: 0.9375rem; color: var(--text-muted); margin-bottom: 20px;">
          Get your first workstation booted and enrolled in under five minutes.
        </p>

        <div class="steps-grid">
          <div class="step-card">
            <div class="step-num">1</div>
            <h3 class="step-title">Write to USB</h3>
            <p class="step-desc">
              Flash the ISO onto a 2 GB+ USB flash drive using Rufus (choose 'DD Image' mode) on Windows or BalenaEtcher on Mac/Linux.
            </p>
          </div>
          <div class="step-card">
            <div class="step-num">2</div>
            <h3 class="step-title">Boot Hardware</h3>
            <p class="step-desc">
              Insert the USB into the computer, turn it on, and press F12, F10 or Esc to select the USB boot device. It boots directly into RAM.
            </p>
          </div>
          <div class="step-card">
            <div class="step-num">3</div>
            <h3 class="step-title">Complete Wizard</h3>
            <p class="step-desc">
              The setup wizard appears on first launch. Connect to Wi-Fi or Ethernet, enter your organization's enrollment key, and you're live.
            </p>
          </div>
        </div>
        <p class="download-next">The enrollment key is in your console, under <strong>Overview &rarr; Enrol a workstation</strong> (Settings &rarr; Security). No account yet? <a href="/register">Register your organization</a>, free on ${PRICING.freeWorkstations} workstations. Not sure your computers will run it? Check the <a href="/specs">requirements</a> and the <a href="/hardware">models organizations run it on</a>.</p>
      </div>

      <div style="max-width: 840px; margin: 0 auto;">
        <h2 style="font-size: 1.5rem; font-weight: 700; color: var(--text-main); margin-bottom: 6px;">Version History &amp; Changelog</h2>
        <p style="font-size: 0.9375rem; color: var(--text-muted); margin: 0 0 12px;">The newest release of each version. Earlier releases stay in the GitHub Releases Archive below.</p>${endedHtml}
        <div class="changelog-list">${historyHtml}
        </div>

        <div style="margin-top: 32px; padding: 18px 24px; background: var(--bg-surface); border: 1px solid var(--border); border-radius: var(--radius); text-align: center;">
          <p style="font-size: 0.9375rem; color: var(--text-muted); margin: 0;">
            Looking for historical releases, commit logs, or container builder tags? Browse the
            <a href="https://github.com/akbhoi/labkiosk/releases" target="_blank" rel="noopener noreferrer" style="color: var(--accent-text); text-decoration: underline; font-weight: 600;">GitHub Releases Archive &rarr;</a>
          </p>
        </div>
      </div>
    </section>`;
}

/** The documentation's address for a page: "/docs" for the index, "/docs/<slug>" otherwise. */
export function docsPath(slug: string): string {
  return slug ? `/docs/${slug}` : "/docs";
}

/** The documentation page at a path, or null. */
export function findDocsPage(path: string): DocsPage | null {
  if (path === "/docs") return DOCS_PAGES.find((page) => page.slug === "") || null;
  if (!path.startsWith("/docs/")) return null;
  const slug = path.slice("/docs/".length);
  return slug ? DOCS_PAGES.find((page) => page.slug === slug) || null : null;
}

/** Every documentation address, for the sitemap and the indexing rules. */
export const DOCS_PATHS: readonly string[] = DOCS_PAGES.map((page) => docsPath(page.slug));

const DOCS_BY_FILE = new Map(DOCS_PAGES.map((page) => [page.file.slice(0, -3).toLowerCase(), page]));
const DOCS_SOURCE_URL = `${SOURCE_REPOSITORY_URL}/blob/main`;

/**
 * Where a link in a wiki page leads on the site: another page of the wiki is
 * its /docs address, a file of the repository is that file on GitHub, an
 * http(s) address is itself. Anything else is shown as text.
 */
const resolveDocsLink: LinkResolver = (target) => {
  if (target.startsWith("#")) return { href: target, external: false };
  if (target.startsWith("https://") || target.startsWith("http://")) {
    const url = safeHttpUrl(target);
    return url ? { href: url, external: true } : null;
  }
  const hash = target.indexOf("#");
  const name = (hash < 0 ? target : target.slice(0, hash)).toLowerCase();
  const fragment = hash < 0 ? "" : target.slice(hash);
  const page = DOCS_BY_FILE.get(name);
  if (page) return { href: docsPath(page.slug) + fragment, external: false };
  if (target.startsWith("../") && !target.includes("..", 3)) return { href: `${DOCS_SOURCE_URL}/${target.slice(3)}`, external: true };
  return null;
};

/**
 * A long page's in-article ad goes before its third section, so readers meet
 * it after two sections of text and never beside the title or the sidebar.
 */
function withInArticleAd(html: string, sectionCount: number, slot: string | null, nonce: string): string {
  if (!slot || sectionCount < 4) return html;
  let at = -1;
  for (let i = 0; i < 3; i++) {
    at = html.indexOf("<h2", at + 1);
    if (at < 0) return html;
  }
  return html.slice(0, at) + adUnitHtml("in-article", slot, nonce) + "\n" + html.slice(at);
}

function docsMainHtml(page: DocsPage, data: LandingOptions): string {
  const { html: articleHtml, headings } = renderMarkdown(page.markdown, resolveDocsLink);
  const html = withInArticleAd(articleHtml, headings.filter((h) => h.level === 2).length, adSlotFor(data, "in-article"), data.nonce);
  const endSlot = adSlotFor(data, "end-of-page");
  const navHtml = DOCS_NAV.map(
    (group) => `
        <div class="docs-sidebar-section">
          <div class="docs-sidebar-title">${escapeHtml(group.title)}</div>
          <ul class="docs-sidebar-links">${group.pages
            .map((slug) => {
              const item = DOCS_PAGES.find((candidate) => candidate.slug === slug);
              return item
                ? `
            <li><a href="${escapeAttr(docsPath(slug))}"${slug === page.slug ? ' class="active" aria-current="page"' : ""}>${escapeHtml(item.title)}</a></li>`
                : "";
            })
            .join("")}
          </ul>
        </div>`
  ).join("");
  // The sections of this page, when it is long enough to need a way around it.
  const sections = headings.filter((h) => h.level === 2);
  const onThisPage =
    sections.length >= 3
      ? `
        <div class="docs-sidebar-section">
          <div class="docs-sidebar-title">On this page</div>
          <ul class="docs-sidebar-links">${sections.map((h) => `
            <li><a href="#${escapeAttr(h.id)}">${escapeHtml(h.text)}</a></li>`).join("")}
          </ul>
        </div>`
      : "";
  return `
    <div class="docs-container">
      <aside class="docs-sidebar" aria-label="Documentation">
        <div class="docs-sidebar-section">
          <ul class="docs-sidebar-links">
            <li><a href="/docs"${page.slug === "" ? ' class="active" aria-current="page"' : ""}>Overview</a></li>
          </ul>
        </div>${navHtml}${onThisPage}
      </aside>
      <main class="docs-content">
        <article class="docs-article docs-page">
${html}
        </article>${endSlot ? adUnitHtml("end-of-page", endSlot, data.nonce) : ""}
        <p class="docs-source">
          This page is <a href="${escapeAttr(`${DOCS_SOURCE_URL}/wiki/${page.file}`)}" target="_blank" rel="noopener noreferrer">wiki/${escapeHtml(page.file)}</a> in the repository.
        </p>
      </main>
    </div>`;
}

/** The first paragraph of a page, as plain text, for its description. */
function docsDescription(page: DocsPage): string {
  for (const block of page.markdown.split("\n\n")) {
    const text = block.trim();
    if (!text || text.startsWith("#") || text.startsWith("|") || text.startsWith("```") || text.startsWith("-") || text.startsWith(">")) continue;
    const plain = text.split("**").join("").split("`").join("").replace(/\s+/g, " ");
    return plain.length > 200 ? `${plain.slice(0, 197)}...` : plain;
  }
  return "Lab Kiosk documentation.";
}

/** Who writes the guides, as each one's byline and its Article structured data say. */
export const GUIDE_AUTHOR = {
  name: "Ashish Kumar Bhoi",
  url: "https://www.akbhoi.com/",
  github: "https://github.com/akbhoi"
} as const;

/** A guide's address: "/guides/<slug>". */
export function guidePath(slug: string): string {
  return `/guides/${slug}`;
}

/** The guide at a path, or null. "/guides" itself is the index, not a guide. */
export function findGuidePage(path: string): GuidePage | null {
  if (!path.startsWith("/guides/")) return null;
  const slug = path.slice("/guides/".length);
  return slug ? GUIDE_PAGES.find((page) => page.slug === slug) || null : null;
}

/** The index and every guide, for the sitemap and the indexing rules. */
export const GUIDE_PATHS: readonly string[] = ["/guides", ...GUIDE_PAGES.map((page) => guidePath(page.slug))];

/** Platform pages a guide may link to by their own address. */
const GUIDE_SITE_LINKS: ReadonlySet<string> = new Set(["/", "/features", "/specs", "/hardware", "/pricing", "/download", "/docs", "/guides", "/about", "/contact", "/register"]);
const GUIDES_BY_SLUG = new Map(GUIDE_PAGES.map((page) => [page.slug, page]));
const GUIDES_SOURCE_URL = `${SOURCE_REPOSITORY_URL}/blob/main/guides`;

/**
 * Where a link in a guide leads: a wiki page's name is its /docs address, as
 * in the documentation; another guide's slug is that guide; a platform page's
 * own address is itself; an http(s) address is itself. Anything else is text.
 */
const resolveGuideLink: LinkResolver = (target) => {
  if (target.startsWith("#") || target.startsWith("https://") || target.startsWith("http://")) return resolveDocsLink(target);
  const hash = target.indexOf("#");
  const name = hash < 0 ? target : target.slice(0, hash);
  const fragment = hash < 0 ? "" : target.slice(hash);
  if (GUIDE_SITE_LINKS.has(name)) return { href: name + fragment, external: false };
  const guide = GUIDES_BY_SLUG.get(name);
  if (guide) return { href: guidePath(guide.slug) + fragment, external: false };
  const page = DOCS_BY_FILE.get(name.toLowerCase());
  return page ? { href: docsPath(page.slug) + fragment, external: false } : null;
};

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** "2026-12-23" as "23 December 2026". */
export function guideDateText(date: string): string {
  const [year, month, day] = date.split("-").map(Number);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

function guideBylineHtml(page: GuidePage): string {
  const updated =
    page.updated !== page.published
      ? ` · Updated <time datetime="${escapeAttr(page.updated)}">${escapeHtml(guideDateText(page.updated))}</time>`
      : "";
  return `
        <p class="guide-byline">
          By <a href="${escapeAttr(GUIDE_AUTHOR.url)}" rel="author">${escapeHtml(GUIDE_AUTHOR.name)}</a>
          (<a href="${escapeAttr(GUIDE_AUTHOR.github)}" target="_blank" rel="noopener noreferrer">GitHub</a>)
          · Published <time datetime="${escapeAttr(page.published)}">${escapeHtml(guideDateText(page.published))}</time>${updated}
        </p>`;
}

/** schema.org Article for one guide, so search engines can name its author and dates. */
function guideStructuredDataHtml(page: GuidePage, nonce: string, canonicalUrl: string | undefined): string {
  const data = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: page.title,
    description: page.description,
    datePublished: page.published,
    dateModified: page.updated,
    author: { "@type": "Person", name: GUIDE_AUTHOR.name, url: GUIDE_AUTHOR.url, sameAs: [GUIDE_AUTHOR.github] },
    publisher: { "@type": "Organization", name: OPERATOR_NAME, url: OPERATOR_URL },
    ...(canonicalUrl ? { mainEntityOfPage: canonicalUrl } : {})
  };
  return `
    <script type="application/ld+json" nonce="${escapeAttr(nonce)}">${escapeJson(data)}</script>`;
}

function guideMainHtml(page: GuidePage, nonce: string, canonicalUrl: string | undefined): string {
  const { html } = renderMarkdown(page.markdown, resolveGuideLink);
  // The byline goes under the title: the guide's first line is its heading.
  const titleEnd = html.indexOf("</h1>");
  const body = titleEnd < 0 ? guideBylineHtml(page) + html : html.slice(0, titleEnd + 5) + guideBylineHtml(page) + html.slice(titleEnd + 5);
  return `
    <section class="section-wrap guide-wrap">
      <nav class="guide-crumbs" aria-label="Breadcrumb"><a href="/guides">Guides</a></nav>
      <article class="docs-article docs-page guide-article">
${body}
      </article>
      <p class="docs-source guide-article">
        This guide is <a href="${escapeAttr(`${GUIDES_SOURCE_URL}/${page.file}`)}" target="_blank" rel="noopener noreferrer">guides/${escapeHtml(page.file)}</a> in the repository. Spotted a mistake? <a href="/contact">Tell us</a> or open an issue on GitHub.
      </p>
    </section>${guideStructuredDataHtml(page, nonce, canonicalUrl)}`;
}

function guidesIndexMainHtml(): string {
  const items = GUIDE_PAGES.map(
    (page) => `
        <li class="guide-card">
          <h2><a href="${escapeAttr(guidePath(page.slug))}">${escapeHtml(page.title)}</a></h2>
          <p>${escapeHtml(page.description)}</p>
          <p class="guide-card-meta"><time datetime="${escapeAttr(page.published)}">${escapeHtml(guideDateText(page.published))}</time> · ${escapeHtml(GUIDE_AUTHOR.name)}</p>
        </li>`
  ).join("");
  return `
    <section class="page-hero">
      <h1 class="page-hero-title">Lab Kiosk <span>Guides</span></h1>
      <p class="page-hero-desc">
        Practical articles on running shared computers: reusing old hardware, locking browsers down, running exams and setting up rooms. Each one is written from how Lab Kiosk works, and most of it applies to any setup.
      </p>
    </section>

    <section class="section-wrap guide-wrap" style="padding-top: 0;">
      <ul class="guide-list">${items}
      </ul>
      <p class="docs-source guide-article">For step-by-step reference, see the <a href="/docs">documentation</a>.</p>
    </section>`;
}

/** /guides: every guide, newest first. */
export function renderGuidesIndexHtml(data: LandingOptions): string {
  return renderPublicShell(data, {
    title: "Guides - Lab Kiosk",
    description: "Practical guides to running shared computers: old hardware as browser workstations, browser allowlists, exams in computer labs, network boot and firmware settings.",
    activeNav: "guides",
    mainHtml: guidesIndexMainHtml()
  });
}

/** /guides/<slug>: one guide, rendered from guides/<slug>.md (src/markdown.ts). */
export function renderGuideHtml(data: LandingOptions, page: GuidePage): string {
  return renderPublicShell(data, {
    title: `${page.title} - Lab Kiosk Guides`,
    description: page.description,
    activeNav: "guides",
    mainHtml: guideMainHtml(page, data.nonce, data.canonicalUrl)
  });
}

export function renderFeaturesHtml(data: LandingOptions): string {
  return renderPublicShell(data, {
    title: "Lab Kiosk OS - Features & Technical Capabilities",
    description: "Deep dive into Lab Kiosk capabilities: 100% RAM overlay, instant screen lock, interactive VNC remote control, managed Chromium policies, and granular staff delegation.",
    activeNav: "features",
    mainHtml: featuresMainHtml(),
    adAfterContent: true
  });
}

export function renderSpecsHtml(data: LandingOptions): string {
  return renderPublicShell(data, {
    title: "Lab Kiosk OS - Hardware Specifications & System Requirements",
    description: "Technical specifications, hardware requirements, and edge architecture for Lab Kiosk OS and Cloudflare control plane.",
    activeNav: "specs",
    mainHtml: specsMainHtml(),
    adAfterContent: true
  });
}

export function renderPricingHtml(data: LandingOptions): string {
  return renderPublicShell(data, {
    title: "Lab Kiosk OS - Plans & Pricing",
    description: `Free on ${PRICING.freeWorkstations} workstations, a ${PRICING.trialDays}-day free trial, and Starter, Standard and Pro plans from ₹${CATALOGUE.starter.monthly.toLocaleString("en-IN")} a month, renewing monthly or yearly. Free for verified education institutions.`,
    activeNav: "pricing",
    mainHtml: pricingMainHtml(data.nonce, data.gstPercent ?? 0)
  });
}

function contactMainHtml(data: LandingOptions): string {
  const contactEmail = (data.contactEmail || "contact@labkiosk.org").toLowerCase();
  const turnstileSlot = data.turnstileSiteKey ? `<div class="form-group turnstile-slot" id="contact-turnstile"></div>` : "";
  return `
    <section class="page-hero">
      <h1 class="page-hero-title">Contact <span>Lab Kiosk</span></h1>
      <p class="page-hero-desc">
        Write to us about licensing, a deployment, a problem or anything else. Your message goes straight to the people who run Lab Kiosk, and the reply comes to your email.
      </p>
    </section>

    <section class="section-wrap contact-page">
      <div class="contact-layout">
        <div class="contact-form-card">
          <div class="alert-box" id="contact-alert" role="alert"></div>
          <div class="notice-box" id="contact-done" role="status"></div>
          <form id="contact-form" novalidate>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="contact-name">Your name</label>
                <input type="text" class="form-input" id="contact-name" required maxlength="120" placeholder="Jane Smith" autocomplete="name">
              </div>
              <div class="form-group">
                <label class="form-label" for="contact-org">Organization <span class="form-optional">(optional)</span></label>
                <input type="text" class="form-input" id="contact-org" maxlength="160" placeholder="City Library" autocomplete="organization">
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="contact-reason">What is it about?</label>
              <select class="form-input" id="contact-reason" required>${CONTACT_REASONS.map(
                (reason) => `
                <option value="${escapeAttr(reason.value)}">${escapeHtml(reason.label)}</option>`
              ).join("")}
              </select>
            </div>
            <fieldset class="contact-reseller" id="contact-reseller" hidden>
              <legend class="form-label">Your listing on the hardware page</legend>
              <div class="input-hint">Enter your company's name under Organization. Once we approve it, your company appears on the <a href="/hardware">hardware page</a> with these details and your email address.</div>
              <div class="form-row">
                <div class="form-group">
                  <label class="form-label" for="contact-phone">Phone for customers</label>
                  <input type="tel" class="form-input" id="contact-phone" maxlength="40" placeholder="+91 98765 43210" autocomplete="tel">
                </div>
                <div class="form-group">
                  <label class="form-label" for="contact-website">Website <span class="form-optional">(optional)</span></label>
                  <input type="url" class="form-input" id="contact-website" maxlength="300" placeholder="https://example.com" autocomplete="url">
                </div>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label class="form-label" for="contact-state">State</label>
                  <input type="text" class="form-input" id="contact-state" maxlength="80" placeholder="Odisha" autocomplete="address-level1">
                </div>
                <div class="form-group">
                  <label class="form-label" for="contact-city">City</label>
                  <input type="text" class="form-input" id="contact-city" maxlength="80" placeholder="Bhubaneswar" autocomplete="address-level2">
                </div>
              </div>
              <div class="form-group">
                <label class="form-label" for="contact-stocks">Models you stock <span class="form-optional">(optional)</span></label>
                <input type="text" class="form-input" id="contact-stocks" maxlength="500" placeholder="Lenovo ThinkCentre M70q, Dell OptiPlex 3000">
              </div>
            </fieldset>
            <div class="form-group">
              <label class="form-label" for="contact-email">Your email address</label>
              <div class="code-row">
                <input type="email" class="form-input" id="contact-email" required maxlength="254" placeholder="jane@example.org" autocomplete="email">
                <button type="button" class="btn btn-ghost" id="contact-send-code">Send code</button>
              </div>
              <div class="input-hint">We email a six-digit code to this address to confirm it is yours, so our reply reaches you.</div>
            </div>
            ${turnstileSlot}
            <div class="form-group">
              <label class="form-label" for="contact-code">Six-digit code from that email</label>
              <input type="text" class="form-input contact-code-input" id="contact-code" required inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" placeholder="123456">
            </div>
            <div class="form-group">
              <label class="form-label" for="contact-message">Your message</label>
              <textarea class="form-input" id="contact-message" rows="7" required maxlength="5000" placeholder="Tell us what you need. For a deployment: how many computers, where, and by when."></textarea>
              <div class="input-hint contact-count" id="contact-count" aria-live="off"></div>
            </div>
            <button type="submit" class="btn btn-primary btn-block" id="contact-submit">Send message</button>
            <p class="input-hint contact-privacy">We use what you write here only to answer you. See the <a href="/privacy">privacy policy</a>.</p>
          </form>
        </div>

        <aside class="contact-aside" aria-label="Other ways to reach us">
          <h2>Prefer email?</h2>
          <p>Write to the address that fits. Each one reaches the same team.</p>
          <ul>
            <li><span>General and sales</span><a href="mailto:${escapeAttr(contactEmail)}">${escapeHtml(contactEmail)}</a></li>
            <li><span>Technical support</span><a href="mailto:support@labkiosk.org">support@labkiosk.org</a></li>
            <li><span>Education and partners</span><a href="mailto:partners@labkiosk.org">partners@labkiosk.org</a></li>
          </ul>
          <h2>Before you write</h2>
          <ul>
            <li><a href="/docs/troubleshooting">Troubleshooting</a></li>
            <li><a href="/docs/installation-guide">Installation guide</a></li>
            <li><a href="/pricing">Licensing and pricing</a></li>
            <li><a href="${SOURCE_REPOSITORY_URL}/issues" target="_blank" rel="noopener noreferrer">Report a bug on GitHub</a></li>
          </ul>
        </aside>
      </div>
    </section>`;
}

/** /about: who runs Lab Kiosk, what it is for, and how it is paid for. */
function aboutMainHtml(contactEmail: string): string {
  const docsCount = DOCS_PAGES.filter((page) => page.slug).length;
  return `
    <section class="page-hero">
      <h1 class="page-hero-title">About <span>Lab Kiosk</span></h1>
      <p class="page-hero-desc">
        Lab Kiosk turns ordinary computers into locked-down browser workstations that an organization manages from one web console.
      </p>
    </section>

    <section class="section-wrap" style="padding-top: 0;">
      <article class="docs-article about-article">
        <h2>What Lab Kiosk is</h2>
        <p>Lab Kiosk has two parts. <strong>Lab Kiosk OS</strong> is a small Debian 13 based operating system for x86-64 and ARM64 computers. It starts straight into a full-screen browser, runs from memory so nothing a visitor does is kept after a restart, and opens only the sites the organization allows. The <strong>control plane</strong> is the web console, hosted on Cloudflare, where staff see every workstation, send a message to the screens, lock them, change the allowed sites and the apps on the User Portal, and take remote control when someone needs help.</p>
        <p>It is meant for any place where many people share the same computers: offices, public services, libraries, training centres, schools, colleges and universities.</p>

        <h2>Why it exists</h2>
        <p>Shared computers are usually full desktop installations. Anyone can change their settings, install things, leave files and signed-in accounts behind, and wear out the disk. Fixing that is often done with per-seat commercial kiosk software, or by hand, one machine at a time. Lab Kiosk takes a different approach: every start is a clean start, browsing is limited to an allowlist, and the whole fleet is managed from a browser. Because the system is light, it also gives older computers a useful second life; the <a href="/specs">hardware page</a> lists what it needs.</p>

        <h2>Who runs it</h2>
        <p>Lab Kiosk is built and operated by <a href="${OPERATOR_URL}"><strong>${OPERATOR_NAME}</strong></a>, which is the party named in our <a href="/terms">Terms of Service</a>, <a href="/privacy">Privacy Policy</a> and <a href="/dpa">Data Processing Agreement</a>. The work happens in the open: the source of the operating system and the control plane is on <a href="${SOURCE_REPOSITORY_URL}" target="_blank" rel="noopener">GitHub</a>, where anyone can read it, follow changes and report problems. The project is developed together with AI coding assistants, as the repository's README explains; changes go through the automated tests before they are released.</p>

        <h2>What we publish</h2>
        <ul>
          <li><a href="/docs">Documentation</a>: ${docsCount} pages covering installation, the admin console, the User Portal, remote control, security, troubleshooting and running the platform yourself.</li>
          <li><a href="/guides">Guides</a>: articles on running shared computers, from reusing old hardware to running an exam in a computer lab, written by ${escapeHtml(GUIDE_AUTHOR.name)}.</li>
          <li><a href="/download">Releases</a>: each version of Lab Kiosk OS, with its checksum and a summary of what changed.</li>
          <li><a href="/features">Features</a> and <a href="/hardware">hardware other organizations run it on</a>.</li>
          <li><a href="/status">System status</a>: whether the console, workstation connections and email are working.</li>
        </ul>

        <h2>How it is paid for</h2>
        <p>Lab Kiosk is free on ${PRICING.freeWorkstations} workstations with no end date, and institutions recognised by an education board, university or regulator get ${PRICING.educationWorkstations} workstations free once we verify them. Larger organizations pay for a plan; see <a href="/pricing">Plans &amp; pricing</a>. The public reading pages of this website (the home page, the product pages, the documentation and this page) may also show ads from Google AdSense. Ads never appear on workstations, the User Portal, organization consoles or an organization's own address, and the <a href="/privacy#advertising">Privacy Policy</a> explains the cookies they use.</p>

        <h2>Get in touch</h2>
        <p>Write to us with the <a href="/contact">contact form</a>, or by email: <a href="mailto:${escapeAttr(contactEmail)}">${escapeHtml(contactEmail)}</a> for general questions, <a href="mailto:support@labkiosk.org">support@labkiosk.org</a> for help with a deployment and <a href="mailto:partners@labkiosk.org">partners@labkiosk.org</a> for hardware and reseller partnerships. Bugs can be reported as <a href="${SOURCE_REPOSITORY_URL}/issues" target="_blank" rel="noopener noreferrer">GitHub issues</a>, and security problems as the repository's security policy describes.</p>
      </article>
    </section>`;
}

/** /about: the About Us page. */
export function renderAboutHtml(data: LandingOptions): string {
  return renderPublicShell(data, {
    title: "About Lab Kiosk",
    description: "Who builds and runs Lab Kiosk, why it exists, what we publish and how it is paid for: secure browser workstations for organizations, from Akbhoi Innovations.",
    activeNav: "about",
    mainHtml: aboutMainHtml((data.contactEmail || "contact@labkiosk.org").toLowerCase()),
    adAfterContent: true
  });
}

/** /contact: a message to the platform, from an address proved with an emailed code. */
export function renderContactHtml(data: LandingOptions): string {
  return renderPublicShell(data, {
    title: "Contact Lab Kiosk",
    description: "Write to the Lab Kiosk team about licensing, a deployment or a problem. Your message is answered by email.",
    activeNav: "contact",
    mainHtml: contactMainHtml(data),
    turnstile: true
  });
}

export function renderDownloadHtml(data: LandingOptions): string {
  const mirrorUrl = data.isoDownloadUrl ? safeHttpUrl(data.isoDownloadUrl) : null;
  return renderPublicShell(data, {
    title: "Lab Kiosk OS - Download Bootable ISO & Flashing Guide",
    description: "Download the latest Lab Kiosk Debian live-build ISO image for x86-64 or ARM64, SHA256 checksums, 3-step flashing instructions, and Docker build commands.",
    activeNav: "download",
    mainHtml: downloadMainHtml(mirrorUrl, data.releases || [], data.releaseSupport || [])
  });
}

/** A documentation page: a page of the repository's wiki, rendered (src/markdown.ts). */
export function renderDocsHtml(data: LandingOptions, page: DocsPage): string {
  return renderPublicShell(data, {
    title: page.slug ? `${page.title} - Lab Kiosk Documentation` : "Lab Kiosk Documentation",
    description: docsDescription(page),
    activeNav: "docs",
    mainHtml: docsMainHtml(page, data)
  });
}

/**
 * The stylesheet of the public pages. It used to be written into every one of
 * them, about 60 KB that no browser could keep; it is one file now, named by
 * its own hash and cached for a year, as the consoles' is.
 */
const SITE_CSS = `${rootTokensCss(LEGACY_LANDING_ALIASES)}
    *, *::before, *::after { box-sizing: border-box; }
    :where(h1, h2, h3, h4, h5, p, ul, ol, li, figure) { margin: 0; }
    :where(ul, ol) { padding: 0; }
    html { scroll-behavior: smooth; accent-color: var(--accent); scroll-padding-top: 72px; }
    @media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } }
    body {
      margin: 0;
      font-family: var(--font-sans);
      font-feature-settings: "cv11", "ss01";
      background: var(--bg-base);
      color: var(--text-main);
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      overflow-x: hidden;
      line-height: 1.6;
      -webkit-font-smoothing: antialiased;
    }
    :where(a, button, input, select, textarea, summary, [tabindex]):focus-visible {
      outline: 2px solid var(--border-focus);
      outline-offset: 2px;
    }
    ::selection { background: var(--accent-glow); }

    /* Typography & Utilities */
    a { color: inherit; text-decoration: none; }
    code {
      font-family: var(--font-mono);
      font-size: 0.8125em;
      color: var(--text-main);
      background: var(--bg-subtle);
      border: 1px solid var(--border-subtle);
      padding: 1px 6px;
      border-radius: var(--radius-xs);
    }
    .badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 3px 12px;
      border-radius: 999px;
      font-size: 0.75rem;
      font-weight: 500;
      line-height: 1.5;
      border: 1px solid var(--border);
      background: var(--bg-surface);
      color: var(--text-muted);
    }
    .badge-blue { background: var(--accent-soft); color: var(--accent-text); border-color: transparent; }
    .badge-green { background: var(--success-soft); color: var(--success-text); border-color: transparent; }
    .badge-yellow { background: var(--warning-soft); color: var(--warning-text); border-color: transparent; }

    /* Header & Navigation */
    header {
      padding: 12px 32px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      border-bottom: 1px solid var(--border-subtle);
      background: var(--bg-base);
      background: color-mix(in oklab, var(--bg-base) 82%, transparent);
      -webkit-backdrop-filter: saturate(1.4) blur(14px);
      backdrop-filter: saturate(1.4) blur(14px);
      position: sticky;
      top: 0;
      z-index: 100;
    }
    .brand { display: flex; align-items: center; gap: 10px; }
    a.brand { color: inherit; text-decoration: none; }
    .brand-logo {
      width: 34px;
      height: 34px;
      background: var(--accent);
      color: var(--accent-fg);
      border-radius: var(--radius);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .brand-logo svg { width: 19px; height: 19px; }
    .brand-title { font-size: 1rem; font-weight: 650; letter-spacing: -0.01em; display: flex; align-items: center; gap: 8px; }
    .brand-title span {
      font-size: 0.6875rem;
      font-weight: 500;
      color: var(--text-muted);
      background: var(--bg-subtle);
      padding: 1px 7px;
      border-radius: 999px;
      border: 1px solid var(--border-subtle);
    }

    .nav-links { display: flex; align-items: center; gap: 4px; list-style: none; }
    .nav-links a {
      font-size: 0.875rem;
      font-weight: 500;
      color: var(--text-muted);
      transition: color 0.15s, background-color 0.15s;
      padding: 6px 10px;
      border-radius: var(--radius-sm);
    }
    .nav-links a:hover { color: var(--text-main); background: var(--hover); }

    .nav-actions { display: flex; align-items: center; gap: 8px; }
    .btn {
      padding: 0 16px;
      border-radius: var(--radius-sm);
      font-size: 0.875rem;
      font-weight: 500;
      font-family: inherit;
      cursor: pointer;
      transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      min-height: 36px;
      border: 1px solid transparent;
      white-space: nowrap;
    }
${BUSY_CSS}    .btn.is-loading::before { margin-inline-end: 0; }
    .btn-ghost { background: var(--bg-surface); color: var(--text-main); border-color: var(--border); box-shadow: var(--shadow-sm); }
    .btn-ghost:hover { background: var(--bg-card-hover); border-color: var(--border-input); }
    .btn-primary { background: var(--accent); color: var(--accent-fg); box-shadow: var(--shadow-sm); }
    .btn-primary:hover { background: var(--accent-hover); }
    .btn-lg { min-height: 44px; padding: 0 22px; font-size: 0.9375rem; }
    .btn-sm { min-height: 32px; padding: 0 12px; font-size: 0.8125rem; }
    .btn-danger-solid { background: var(--danger); color: var(--on-solid); }
    .btn-danger-solid:hover { filter: brightness(0.92); }
    .btn-block { width: 100%; }
    .theme-toggle, .icon-link {
      width: 36px;
      height: 36px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border);
      background: var(--bg-surface);
      color: var(--text-muted);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }
    .theme-toggle:hover, .icon-link:hover { color: var(--text-main); background: var(--bg-card-hover); }

    /* Edge Status Indicator */
    .edge-status {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 4px 12px;
      background: var(--success-soft);
      border-radius: 999px;
      font-size: 0.75rem;
      font-weight: 500;
      color: var(--success-text);
      white-space: nowrap;
    }
    .status-dot { width: 7px; height: 7px; background: var(--success); border-radius: 50%; box-shadow: 0 0 0 3px var(--success-glow); animation: pulse 2s infinite; }
    @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.45; } }
    @media (prefers-reduced-motion: reduce) { .status-dot { animation: none; } }

    /* Hero Section */
    .hero {
      padding: clamp(56px, 10vw, 112px) 24px 64px;
      text-align: center;
      max-width: 1080px;
      margin: 0 auto;
      position: relative;
    }
    .hero-badge-container { display: flex; align-items: center; justify-content: center; gap: 8px; margin-bottom: 24px; flex-wrap: wrap; }
    .hero-title {
      font-size: clamp(2.25rem, 1.4rem + 4vw, 4rem);
      font-weight: 700;
      line-height: 1.08;
      letter-spacing: -0.035em;
      margin-bottom: 22px;
      text-wrap: balance;
    }
    .hero-title span { color: var(--accent-text); }
    .hero-desc {
      font-size: clamp(1rem, 0.9rem + 0.45vw, 1.1875rem);
      color: var(--text-muted);
      line-height: 1.65;
      max-width: 760px;
      margin: 0 auto 36px;
      text-wrap: pretty;
    }
    .hero-ctas { display: flex; align-items: center; justify-content: center; gap: 12px; flex-wrap: wrap; margin-bottom: 56px; }

    /* Metrics Trust Bar */
    .metrics-bar {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(200px, 100%), 1fr));
      max-width: 1000px;
      margin: 0 auto;
      background: var(--bg-surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-lg);
      box-shadow: var(--shadow-sm);
      overflow: hidden;
    }
    .metric-item { text-align: center; padding: 22px 16px; }
    .metric-item + .metric-item { border-left: 1px solid var(--border-subtle); }
    .metric-value { font-size: 1.625rem; font-weight: 700; letter-spacing: -0.02em; color: var(--text-main); font-variant-numeric: tabular-nums; }
    .metric-label { font-size: 0.8125rem; color: var(--text-muted); margin-top: 4px; }

    /* Sections */
    .section-wrap { padding: clamp(56px, 8vw, 96px) 24px; max-width: 1200px; margin: 0 auto; width: 100%; }
    .section-header { text-align: center; margin: 0 auto 48px; max-width: 720px; }
    .section-title { font-size: clamp(1.75rem, 1.2rem + 2vw, 2.5rem); font-weight: 700; letter-spacing: -0.03em; line-height: 1.15; margin-bottom: 12px; text-wrap: balance; }
    .section-sub { font-size: 1.0625rem; color: var(--text-muted); text-wrap: pretty; }

    /* Stakeholder Tabs */
    .tabs-nav {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 2px;
      margin: 0 auto 32px;
      flex-wrap: wrap;
      width: fit-content;
      max-width: 100%;
      padding: 4px;
      background: var(--bg-subtle);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius);
    }
    .tab-btn {
      background: transparent;
      border: none;
      color: var(--text-muted);
      padding: 7px 14px;
      border-radius: var(--radius-sm);
      font-size: 0.875rem;
      font-weight: 500;
      font-family: inherit;
      cursor: pointer;
      transition: color 0.15s, background-color 0.15s;
    }
    .tab-btn:hover { color: var(--text-main); }
    .tab-btn.active { background: var(--bg-surface); color: var(--text-main); box-shadow: var(--shadow-sm), 0 0 0 1px var(--border); }

    .tab-content { display: none; }
    .tab-content.active { display: block; animation: fadeIn 0.3s ease; }
    @keyframes fadeIn { from { opacity: 0; translate: 0 6px; } to { opacity: 1; translate: 0 0; } }
    @media (prefers-reduced-motion: reduce) { .tab-content.active { animation: none; } }

    .audience-card {
      background: var(--bg-surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-lg);
      box-shadow: var(--shadow-sm);
      padding: 40px;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 40px;
      align-items: center;
    }
    @media (max-width: 900px) { .audience-card { grid-template-columns: 1fr; padding: 24px; } }
    .audience-info h3 { font-size: 1.625rem; font-weight: 700; letter-spacing: -0.02em; line-height: 1.2; margin-bottom: 14px; color: var(--text-main); text-wrap: balance; }
    .audience-info p { font-size: 1rem; color: var(--text-muted); margin-bottom: 24px; line-height: 1.65; }
    .audience-bullets { list-style: none; display: flex; flex-direction: column; gap: 12px; }
    .audience-bullets li { display: flex; align-items: flex-start; gap: 12px; font-size: 0.9375rem; color: var(--text-muted); }
    .audience-bullets strong { color: var(--text-main); font-weight: 600; }
    .bullet-icon {
      color: var(--success-text);
      background: var(--success-soft);
      flex-shrink: 0;
      width: 20px;
      height: 20px;
      border-radius: 50%;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.6875rem;
      font-weight: 700;
      margin-top: 2px;
    }

    .audience-preview {
      background: var(--bg-base);
      border: 1px solid var(--border);
      border-radius: var(--radius-lg);
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 14px;
      box-shadow: var(--shadow-md);
    }

    /* Live Interactive Simulator */
    .simulator-wrap {
      background: var(--bg-base);
      border: 1px solid var(--border);
      border-radius: var(--radius-lg);
      overflow: hidden;
      box-shadow: var(--shadow-lg);
    }
    .simulator-bar {
      background: var(--bg-surface);
      padding: 10px 16px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 1px solid var(--border);
      flex-wrap: wrap;
      gap: 12px;
    }
    .sim-controls { display: flex; align-items: center; gap: 2px; padding: 3px; background: var(--bg-subtle); border-radius: var(--radius); }
    .sim-app-card { transition: translate 0.2s var(--ease-spring), border-color 0.15s; }
    .sim-app-card:hover { translate: 0 -2px; border-color: var(--border-input); }
    .sim-tab-btn {
      padding: 5px 12px;
      border-radius: var(--radius-sm);
      font-size: 0.8125rem;
      font-weight: 500;
      font-family: inherit;
      cursor: pointer;
      background: transparent;
      color: var(--text-muted);
      border: none;
      transition: color 0.15s, background-color 0.15s;
    }
    .sim-tab-btn:hover { color: var(--text-main); }
    .sim-tab-btn.active { background: var(--bg-surface); color: var(--text-main); box-shadow: var(--shadow-sm), 0 0 0 1px var(--border); }
    .simulator-body { padding: 32px; min-height: 440px; display: flex; flex-direction: column; justify-content: center; }

    /* Features Grid */
    .features-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(300px, 100%), 1fr));
      gap: 16px;
    }
    .feature-card {
      background: var(--bg-surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-lg);
      padding: 28px;
      box-shadow: var(--shadow-sm);
      transition: border-color 0.15s ease, box-shadow 0.2s ease;
      display: flex;
      flex-direction: column;
    }
    .feature-card:hover { border-color: var(--border-input); box-shadow: var(--shadow-md); }
    .feature-icon {
      width: 40px;
      height: 40px;
      background: var(--accent-soft);
      border-radius: var(--radius);
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--accent-text);
      margin-bottom: 18px;
    }
    .feature-title { font-size: 1.0625rem; font-weight: 600; letter-spacing: -0.01em; margin-bottom: 8px; color: var(--text-main); }
    .feature-desc { font-size: 0.875rem; color: var(--text-muted); line-height: 1.65; }

    /* Hardware Specs Table */
    .specs-table-container {
      width: 100%;
      overflow-x: auto;
      border-radius: var(--radius-lg);
      border: 1px solid var(--border);
      box-shadow: var(--shadow-sm);
      margin-top: 24px;
      scrollbar-width: thin;
      scrollbar-color: var(--border-input) transparent;
      -webkit-overflow-scrolling: touch;
    }
    .specs-table {
      width: 100%;
      border-collapse: collapse;
      background: var(--bg-surface);
      font-variant-numeric: tabular-nums;
    }
    .specs-table th, .specs-table td { padding: 14px 20px; text-align: left; border-bottom: 1px solid var(--border-subtle); font-size: 0.875rem; }
    .specs-table th { background: var(--bg-subtle); color: var(--text-muted); font-weight: 500; font-size: 0.8125rem; }
    .specs-table td { color: var(--text-muted); }
    .specs-table td:first-child { color: var(--text-main); font-weight: 500; }
    .specs-table tr:last-child td { border-bottom: none; }

    /* FAQ Accordion */
    .faq-list { max-width: 820px; margin: 0 auto; display: flex; flex-direction: column; gap: 8px; }
    .faq-item {
      background: var(--bg-surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      overflow: hidden;
    }
    .faq-question {
      padding: 16px 20px;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      font-weight: 600;
      font-size: 0.9375rem;
      user-select: none;
      color: var(--text-main);
    }
    .faq-question:hover { background: var(--hover); }
    .faq-chevron { transition: transform 0.2s; color: var(--text-subtle); flex-shrink: 0; }
    .faq-item.open .faq-chevron { transform: rotate(180deg); }
    .faq-answer { padding: 0 20px 18px; font-size: 0.875rem; color: var(--text-muted); line-height: 1.7; display: none; }
    .faq-item.open .faq-answer { display: block; }

    /* Contact Section Cards */
    .contact-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(260px, 100%), 1fr));
      gap: 16px;
    }
    .contact-card {
      background: var(--bg-surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-lg);
      box-shadow: var(--shadow-sm);
      padding: 28px;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
    }
    .contact-card h3 { font-size: 1.0625rem; font-weight: 600; margin: 14px 0 8px; color: var(--text-main); }
    .contact-card p { font-size: 0.875rem; color: var(--text-muted); margin-bottom: 18px; line-height: 1.55; }
    .contact-link {
      color: var(--accent-text);
      font-family: var(--font-mono);
      font-size: 0.875rem;
      font-weight: 500;
      text-decoration: underline;
      text-underline-offset: 4px;
      overflow-wrap: anywhere;
    }
    .contact-link:hover { text-decoration-thickness: 2px; }

    /* Modals */
    .modal-overlay {
      position: fixed;
      inset: 0;
      background: var(--overlay);
      display: none;
      align-items: center;
      justify-content: center;
      z-index: 1000;
      padding: 20px;
    }
    .modal-overlay.active { display: flex; }
    .auth-page { display: flex; justify-content: center; padding: 56px 20px 80px; }
    .auth-page .modal-box { max-height: none; overflow: visible; box-shadow: var(--shadow-md); }
    .auth-page .modal-title { padding-right: 0; }
    .modal-box {
      background: var(--bg-surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-lg);
      padding: 32px;
      max-width: 460px;
      width: 100%;
      box-shadow: var(--shadow-lg);
      position: relative;
      max-height: 90vh;
      overflow-y: auto;
      opacity: 1;
      scale: 1;
      transition: opacity 0.16s ease, scale 0.2s var(--ease-out);
    }
    @starting-style {
      .modal-overlay.active .modal-box { opacity: 0; scale: 0.97; }
    }
    .modal-close {
      position: absolute;
      top: 16px;
      right: 16px;
      background: transparent;
      border: none;
      color: var(--text-muted);
      cursor: pointer;
      font-size: 1.25rem;
      width: 32px;
      height: 32px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: var(--radius-sm);
    }
    .modal-close:hover { color: var(--text-main); background: var(--hover); }
    .modal-title { font-size: 1.375rem; font-weight: 700; letter-spacing: -0.02em; margin-bottom: 6px; color: var(--text-main); padding-right: 36px; }
    .modal-sub { font-size: 0.875rem; color: var(--text-muted); margin-bottom: 24px; }
    .form-group { margin-bottom: 16px; text-align: left; }
    .turnstile-slot { min-height: 65px; }
    .form-label { display: block; font-size: 0.8125rem; font-weight: 500; margin-bottom: 6px; color: var(--text-main); }
    .form-input {
      width: 100%;
      min-height: 40px;
      background: var(--bg-card);
      border: 1px solid var(--border-input);
      border-radius: var(--radius-sm);
      padding: 8px 12px;
      color: var(--text-main);
      font-size: 0.875rem;
      font-family: inherit;
      transition: border-color 0.12s ease, box-shadow 0.12s ease;
    }
    .form-input::placeholder { color: var(--text-subtle); opacity: 1; }
    .form-input:focus-visible { outline: none; border-color: var(--border-focus); box-shadow: var(--focus-ring); }
    .form-input:user-invalid { border-color: var(--danger); }
    .input-hint { font-size: 0.75rem; color: var(--text-muted); margin-top: 6px; line-height: 1.45; }
    .form-input[hidden], .input-hint[hidden] { display: none; }
    .form-input.is-invalid { border-color: var(--danger); }
    .field-error { font-size: 0.75rem; color: var(--danger-text); margin-top: 6px; line-height: 1.45; }
    .field-error:empty { display: none; }
    /* The registration form's phone number: a calling code picker beside the number. */
    .phone-row { position: relative; display: flex; gap: 8px; align-items: stretch; }
    .phone-row > .form-input { flex: 1; min-width: 0; }
    .dial-picker { flex: none; }
    .dial-button { display: inline-flex; align-items: center; gap: 6px; width: auto; min-width: 96px; height: 100%; cursor: pointer; white-space: nowrap; font-variant-numeric: tabular-nums; }
    .flag { font-family: "Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", sans-serif; font-size: 1.0625rem; line-height: 1; }
    .dial-panel {
      position: absolute;
      z-index: 30;
      top: calc(100% + 6px);
      /* As wide as the phone field, so it never reaches past the dialog. */
      left: 0;
      right: 0;
      padding: 8px;
      background: var(--bg-card);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      box-shadow: var(--shadow-lg);
    }
    .dial-panel[hidden] { display: none; }
    .dial-list { list-style: none; margin: 8px 0 0; padding: 0; max-height: 264px; overflow-y: auto; }
    .dial-option {
      display: grid;
      grid-template-columns: 24px 52px 1fr auto;
      gap: 8px;
      align-items: center;
      min-height: 40px;
      padding: 6px 10px;
      border-radius: var(--radius-sm);
      font-size: 0.8125rem;
      color: var(--text-main);
      cursor: pointer;
    }
    .dial-option:hover, .dial-option[aria-selected="true"] { background: var(--bg-subtle); }
    .dial-option-code { color: var(--text-muted); font-variant-numeric: tabular-nums; }
    .dial-option-short { color: var(--text-muted); font-family: var(--font-mono); font-size: 0.75rem; }
    .dial-empty { padding: 12px 10px; font-size: 0.8125rem; color: var(--text-muted); }
    .modal-switch { text-align: center; margin-top: 18px; font-size: 0.8125rem; color: var(--text-muted); }
    .modal-switch a { color: var(--accent-text); text-decoration: none; cursor: pointer; font-weight: 600; }
    .modal-switch a:hover { text-decoration: underline; }
    .modal-switch-button { background: none; border: 0; padding: 0; font: inherit; color: var(--accent-text); cursor: pointer; font-weight: 600; }
    .modal-switch-button:hover { text-decoration: underline; }
    .modal-wide { max-width: 640px; }
    .form-split { display: grid; grid-template-columns: 1fr 1fr; gap: 0 12px; }
    .form-legend { font-size: 0.75rem; font-weight: 600; letter-spacing: 0.04em; text-transform: uppercase; color: var(--text-muted); margin: 20px 0 10px; text-align: left; }
    .form-legend:first-of-type { margin-top: 0; }
    .code-row { display: flex; gap: 8px; align-items: stretch; }
    .code-row .form-input { flex: 1; min-width: 0; }
    .code-row .btn { white-space: nowrap; }
    .check-row { display: flex; gap: 10px; align-items: flex-start; font-size: 0.8125rem; color: var(--text-muted); text-align: left; line-height: 1.5; }
    .check-row input { margin-top: 3px; }
    #login-form[hidden], #login-2fa-form[hidden], #login-2fa-passkey[hidden], #login-sso[hidden] { display: none; }
    .sso-options { display: grid; gap: 10px; margin-bottom: 18px; }
    .sso-btn { min-height: 44px; }
    .sso-google-blue { fill: var(--brand-google-blue); }
    .sso-google-red { fill: var(--brand-google-red); }
    .sso-google-yellow { fill: var(--brand-google-yellow); }
    .sso-google-green { fill: var(--brand-google-green); }
    .sso-microsoft-red { fill: var(--brand-microsoft-red); }
    .sso-microsoft-green { fill: var(--brand-microsoft-green); }
    .sso-microsoft-blue { fill: var(--brand-microsoft-blue); }
    .sso-microsoft-yellow { fill: var(--brand-microsoft-yellow); }
    .sso-divider { display: flex; align-items: center; gap: 12px; margin-top: 8px; font-size: 0.8125rem; color: var(--text-muted); }
    .sso-divider::before, .sso-divider::after { content: ""; flex: 1; border-top: 1px solid var(--border); }
    #sim-broadcast-form[hidden], #sim-modal-ok[hidden] { display: none; }
    #sim-modal-text { overflow-wrap: anywhere; }
    .check-row a { color: var(--accent-text); }
    .notice-box {
      background: var(--success-soft);
      border: 1px solid var(--border);
      border-left: 3px solid var(--success);
      color: var(--text-main);
      padding: 12px 14px;
      border-radius: var(--radius-sm);
      font-size: 0.875rem;
      line-height: 1.55;
      margin-bottom: 18px;
      text-align: left;
      display: none;
    }
    .alert-box {
      background: var(--danger-soft);
      border: 1px solid var(--border);
      border-left: 3px solid var(--danger);
      color: var(--danger-text);
      padding: 10px 14px;
      border-radius: var(--radius-sm);
      font-size: 0.8125rem;
      margin-bottom: 18px;
      display: none;
    }
    .iso-build-note {
      background: var(--bg-subtle);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 16px;
      font-size: 0.8125rem;
      color: var(--text-muted);
      line-height: 1.6;
      text-align: left;
    }
    .iso-build-note strong { color: var(--text-main); }
    .iso-build-note code { display: block; margin: 8px 0; padding: 8px 12px; background: var(--bg-base); overflow-x: auto; }
    .page-alert {
      max-width: 900px;
      margin: 24px auto -12px;
      background: var(--danger-soft);
      border: 1px solid var(--border);
      border-left: 3px solid var(--danger);
      color: var(--danger-text);
      padding: 12px 18px;
      border-radius: var(--radius);
      font-size: 0.875rem;
      font-weight: 500;
      text-align: center;
    }

    /*
     * Website analytics consent: a bar along the bottom that leaves the page
     * usable while the visitor decides, unlike Zaraz's own modal dialog.
     */
    .cookie-banner {
      position: fixed;
      left: 16px;
      right: 16px;
      bottom: 16px;
      z-index: 900;
      max-width: 960px;
      margin: 0 auto;
      display: flex;
      align-items: center;
      gap: 12px 20px;
      flex-wrap: wrap;
      background: var(--bg-surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-lg);
      box-shadow: var(--shadow-lg);
      padding: 14px 18px;
      font-size: 0.875rem;
      line-height: 1.5;
      color: var(--text-muted);
    }
    .cookie-banner[hidden] { display: none; }
    .cookie-banner p { flex: 1 1 320px; min-width: 0; }
    .cookie-banner a { color: var(--accent-text); text-decoration: underline; text-underline-offset: 3px; }
    .cookie-banner-actions { display: flex; gap: 8px; flex-wrap: wrap; }
    .footer-link-button {
      background: none;
      border: none;
      padding: 0;
      font: inherit;
      color: inherit;
      cursor: pointer;
    }
    .footer-link-button[hidden] { display: none; }
    .footer-link-button:hover { color: var(--text-main); }

    /* The small illustrations inside the audience and simulator panels. */
    .demo-row { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
    .demo-row-head { border-bottom: 1px solid var(--border); padding-bottom: 12px; }
    .demo-title { font-weight: 600; font-size: 0.875rem; }
    .demo-grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
    .demo-pc {
      background: var(--bg-surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-sm);
      padding: 10px;
      text-align: center;
    }
    .demo-pc.is-blocked { border-color: var(--danger); }
    .demo-pc-name { font-size: 0.6875rem; color: var(--text-muted); font-family: var(--font-mono); }
    .demo-screen {
      height: 48px;
      background: var(--bg-subtle);
      border-radius: var(--radius-xs);
      margin: 6px 0;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 0.6875rem;
      color: var(--accent-text);
    }
    .demo-pc.is-blocked .demo-screen { color: var(--danger-text); }
    .demo-status { font-size: 0.625rem; color: var(--success-text); }
    .demo-pc.is-blocked .demo-status { color: var(--danger-text); }
    .window-dots { display: flex; align-items: center; gap: 6px; }
    .window-dot { width: 10px; height: 10px; border-radius: 50%; background: var(--border-input); }
    .window-url { font-size: 0.75rem; color: var(--text-muted); font-family: var(--font-mono); margin-left: 8px; }

    /* Footer */
    footer {
      background: var(--bg-surface);
      border-top: 1px solid var(--border-subtle);
      padding: 56px 24px 32px;
      margin-top: auto;
      font-size: 0.875rem;
      color: var(--text-muted);
    }
    .footer-content {
      max-width: 1200px;
      margin: 0 auto 36px;
      display: grid;
      grid-template-columns: 2fr 1fr 1fr 1.5fr;
      gap: 36px;
    }
    @media (max-width: 800px) { .footer-content { grid-template-columns: 1fr 1fr; } }
    @media (max-width: 500px) { .footer-content { grid-template-columns: 1fr; } }
    footer .footer-col h2 { font-size: 0.8125rem; font-weight: 600; line-height: 1.5; letter-spacing: 0; color: var(--text-main); margin: 0 0 14px; }
    .footer-col ul { list-style: none; display: flex; flex-direction: column; gap: 10px; }
    .footer-col ul a { color: var(--text-muted); font-size: 0.8125rem; }
    .footer-col ul a:hover { color: var(--text-main); }
    .footer-bottom {
      max-width: 1200px;
      margin: 0 auto;
      padding-top: 24px;
      border-top: 1px solid var(--border-subtle);
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
      font-size: 0.8125rem;
      color: var(--text-subtle);
    }

    /* Mobile Drawer */
    .mobile-drawer-backdrop {
      position: fixed;
      inset: 0;
      background: var(--overlay);
      z-index: 998;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.25s ease;
    }
    .mobile-drawer-backdrop.active { opacity: 1; pointer-events: auto; }
    .mobile-drawer {
      position: fixed;
      top: 0;
      right: 0;
      bottom: 0;
      width: 300px;
      max-width: 85vw;
      background: var(--bg-surface);
      border-left: 1px solid var(--border);
      z-index: 999;
      transform: translateX(100%);
      /* Hidden, not just off-screen, while closed: its links would otherwise sit
         in the Tab order and be read out by screen readers. Visibility flips
         after the slide-out and before the slide-in. */
      visibility: hidden;
      transition: transform 0.25s cubic-bezier(0.16, 1, 0.3, 1), visibility 0s linear 0.25s;
      display: flex;
      flex-direction: column;
      box-shadow: var(--shadow-lg);
    }
    .mobile-drawer.active {
      transform: translateX(0);
      visibility: visible;
      transition: transform 0.25s cubic-bezier(0.16, 1, 0.3, 1), visibility 0s;
    }
    .mobile-drawer-header {
      padding: 14px 16px 14px 20px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 1px solid var(--border-subtle);
    }
    .drawer-close-btn {
      background: transparent;
      border: none;
      color: var(--text-muted);
      font-size: 1.5rem;
      line-height: 1;
      cursor: pointer;
      width: 36px;
      height: 36px;
      border-radius: var(--radius-sm);
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .drawer-close-btn:hover { color: var(--text-main); background: var(--hover); }
    .mobile-drawer-nav { flex: 1; padding: 12px; display: flex; flex-direction: column; gap: 2px; overflow-y: auto; }
    .mobile-drawer-nav a {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 10px 12px;
      border-radius: var(--radius-sm);
      font-size: 0.9375rem;
      font-weight: 500;
      color: var(--text-main);
      transition: background-color 0.15s;
    }
    .mobile-drawer-nav a svg { color: var(--text-muted); }
    .mobile-drawer-nav a:hover, .mobile-drawer-nav a:focus-visible { background: var(--hover); }
    .mobile-drawer-actions {
      padding: 16px 20px;
      border-top: 1px solid var(--border-subtle);
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    /* Mobile Nav Toggle Button */
    .mobile-menu-btn {
      display: none;
      background: var(--bg-surface);
      border: 1px solid var(--border);
      color: var(--text-main);
      cursor: pointer;
      padding: 0;
      border-radius: var(--radius-sm);
      align-items: center;
      justify-content: center;
      width: 36px;
      height: 36px;
    }
    .mobile-menu-btn:hover { background: var(--bg-card-hover); }

    @media (forced-colors: active) {
      .btn, .badge, .feature-card, .faq-item, .contact-card, .audience-card, .metrics-bar, .form-input, .tab-btn.active, .sim-tab-btn.active {
        border: 1px solid CanvasText;
      }
    }

    /* Responsive Breakpoints */
    /* The decorative status badge gives way before the brand name has to wrap. */
    @media (max-width: 1360px) { .edge-status { display: none; } }
    /* With About in the bar, the tagline beside the name is the first thing to go. */
    @media (max-width: 1240px) { .brand-title span { display: none; } }
    .brand-title { white-space: nowrap; }
    @media (max-width: 1140px) {
      .nav-links { display: none; }
      .mobile-menu-btn { display: inline-flex; }
    }
    @media (max-width: 768px) {
      header { padding: 10px 16px; }
      .edge-status { display: none; }
      .nav-register-btn { display: none; }
      .section-wrap { padding: 56px 16px; }
      .tabs-nav {
        overflow-x: auto;
        flex-wrap: nowrap;
        justify-content: flex-start;
        width: 100%;
        margin-bottom: 24px;
        scrollbar-width: none;
      }
      .tab-btn { flex-shrink: 0; white-space: nowrap; }
      .metric-item + .metric-item { border-left: none; }
    }
    @media (max-width: 640px) {
      .brand-title span { display: none; }
      .hero { padding: 44px 14px 32px; }
      .hero-desc { margin-bottom: 24px; }
      .hero-ctas { flex-direction: column; width: 100%; gap: 10px; }
      .hero-ctas .btn { width: 100%; min-height: 48px; }

      .metrics-bar { grid-template-columns: 1fr 1fr; }
      .metric-item { padding: 16px 10px; }
      .metric-value { font-size: 1.25rem; }
      .metric-label { font-size: 0.6875rem; }

      .audience-card { padding: 18px 14px; gap: 20px; }
      .audience-info h3 { font-size: 1.25rem; }
      .audience-info p { font-size: 0.875rem; }

      .simulator-bar { flex-direction: column; align-items: stretch; gap: 10px; padding: 12px 14px; }
      .sim-controls { width: 100%; }
      .sim-tab-btn { flex: 1; text-align: center; padding: 7px 6px; font-size: 0.75rem; }
      .simulator-body { min-height: auto; padding: 18px 14px; }

      .feature-card { padding: 20px 16px; }
      .specs-table { min-width: 540px; }

      .faq-question { padding: 14px 16px; font-size: 0.9375rem; }
      .faq-answer { padding: 0 16px 16px; }

      .contact-card { padding: 20px 16px; }

      .modal-box {
        padding: 22px 16px;
        margin: 10px;
        max-width: calc(100vw - 20px);
        max-height: 92vh;
      }
      .modal-title { font-size: 1.25rem; }
      .form-input { font-size: 1rem; }
      .form-split { grid-template-columns: 1fr; }
    }

    /* Sub-page Navigation & Hero */
    .nav-links a.active { color: var(--text-main); background: var(--hover); font-weight: 600; }
    .page-hero {
      padding: clamp(48px, 7vw, 84px) 24px 36px;
      text-align: center;
      max-width: 900px;
      margin: 0 auto;
    }
    .page-hero-title {
      font-size: clamp(2rem, 1.5rem + 3vw, 3.25rem);
      font-weight: 700;
      letter-spacing: -0.035em;
      line-height: 1.12;
      margin-bottom: 18px;
      text-wrap: balance;
    }
    .page-hero-title span { color: var(--accent-text); }
    .page-hero-desc {
      font-size: clamp(1rem, 0.95rem + 0.3vw, 1.125rem);
      color: var(--text-muted);
      line-height: 1.65;
      max-width: 720px;
      margin: 0 auto 28px;
      text-wrap: pretty;
    }

    /* Features Grid (Deep Dive) */
    .features-deep-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(340px, 100%), 1fr));
      gap: 24px;
      margin-top: 32px;
    }
    .feature-deep-card {
      background: var(--bg-surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-lg);
      padding: 32px;
      display: flex;
      flex-direction: column;
      gap: 16px;
      transition: border-color 0.15s ease, box-shadow 0.15s ease;
    }
    .feature-deep-card:hover {
      border-color: var(--border-hover);
      box-shadow: var(--shadow-md);
    }
    .feature-deep-header { display: flex; align-items: center; gap: 14px; }
    .feature-deep-title { font-size: 1.25rem; font-weight: 700; letter-spacing: -0.01em; color: var(--text-main); }
    .feature-deep-text { font-size: 0.9375rem; color: var(--text-muted); line-height: 1.65; }
    .feature-badge-list { display: flex; flex-wrap: wrap; gap: 6px; margin-top: auto; padding-top: 12px; }
    .feature-tag { font-size: 0.75rem; font-family: var(--font-mono); background: var(--bg-subtle); color: var(--text-muted); padding: 2px 8px; border-radius: var(--radius-xs); border: 1px solid var(--border-subtle); }

    /* Pricing Grid */
    .pricing-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(300px, 100%), 1fr));
      gap: 24px;
      align-items: stretch;
      margin-top: 36px;
    }
    .pricing-grid-4 { grid-template-columns: repeat(auto-fit, minmax(min(240px, 100%), 1fr)); gap: 20px; }
    .pricing-grid-4 .pricing-card { padding: 32px 22px; }
    .pricing-card {
      background: var(--bg-surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-lg);
      padding: 36px 28px;
      display: flex;
      flex-direction: column;
      position: relative;
    }
    .pricing-card.featured {
      border-color: var(--accent);
      box-shadow: 0 0 0 1px var(--accent), var(--shadow-md);
    }
    .pricing-card-badge {
      position: absolute;
      top: -12px;
      right: 24px;
      background: var(--accent);
      color: var(--accent-fg);
      font-size: 0.75rem;
      font-weight: 600;
      padding: 3px 12px;
      border-radius: 999px;
      letter-spacing: 0.02em;
    }
    .pricing-tier { font-size: 1.375rem; font-weight: 700; letter-spacing: -0.02em; margin-bottom: 6px; color: var(--text-main); }
    .pricing-sub { font-size: 0.875rem; color: var(--text-muted); min-height: 40px; margin-bottom: 20px; line-height: 1.45; }
    .pricing-price { font-size: 2rem; font-weight: 800; letter-spacing: -0.03em; color: var(--text-main); margin-bottom: 24px; font-variant-numeric: tabular-nums; }
    .pricing-price small { font-size: 0.875rem; font-weight: 500; color: var(--text-muted); }
    .pricing-features { list-style: none; display: flex; flex-direction: column; gap: 12px; margin-bottom: 32px; flex: 1; }
    .pricing-features li { display: flex; align-items: flex-start; gap: 10px; font-size: 0.875rem; color: var(--text-main); line-height: 1.5; }
    .pricing-features li svg { color: var(--success-text); flex-shrink: 0; margin-top: 2px; }

    .teaser-grid { display: grid; gap: 16px; grid-template-columns: repeat(auto-fit, minmax(min(240px, 100%), 1fr)); max-width: 960px; margin: 0 auto; }
    .teaser-card { display: grid; gap: 6px; padding: 20px; border: 1px solid var(--border); border-radius: var(--radius-lg); background: var(--bg-surface); }
    .teaser-card strong { font-size: 1.125rem; color: var(--text-main); }
    .teaser-card span { font-size: 0.875rem; color: var(--text-muted); line-height: 1.5; }
    .teaser-links { text-align: center; margin-top: 20px; color: var(--text-muted); }
    .download-next { margin-top: 20px; font-size: 0.9375rem; color: var(--text-muted); line-height: 1.6; }
    .pricing-billed { font-size: 0.8125rem; color: var(--text-muted); margin: -16px 0 20px; }
    .pricing-footnote { font-size: 0.875rem; color: var(--text-muted); text-align: center; margin-top: 20px; }
    .pricing-grid-2 { grid-template-columns: repeat(auto-fit, minmax(min(420px, 100%), 1fr)); gap: 20px; }
    .pricing-card-row { padding: 28px; }
    .pricing-card-row .pricing-features { margin-bottom: 20px; }
    .pricing-addon { margin-top: 32px; border-left-color: var(--accent); }
    .pricing-period { display: inline-flex; gap: 4px; padding: 4px; margin-top: 28px; border: 1px solid var(--border); border-radius: 999px; background: var(--bg-subtle); }
    .pricing-period button { border: 0; background: transparent; color: var(--text-muted); padding: 8px 18px; border-radius: 999px; font: inherit; font-size: 0.875rem; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; gap: 8px; }
    .pricing-period button[aria-pressed="true"] { background: var(--bg-surface); color: var(--text-main); box-shadow: var(--shadow-sm); }
    .compare-wrap { overflow-x: auto; border: 1px solid var(--border); border-radius: var(--radius-lg); background: var(--bg-surface); margin-top: 24px; }
    .compare-table { width: 100%; border-collapse: collapse; min-width: 640px; font-size: 0.875rem; }
    .compare-table th, .compare-table td { padding: 14px 18px; border-bottom: 1px solid var(--border-subtle); text-align: center; color: var(--text-main); }
    .compare-table thead th { font-weight: 700; background: var(--bg-subtle); }
    .compare-table tbody th { text-align: left; font-weight: 500; color: var(--text-muted); }
    /* On a phone the table scrolls sideways; the feature names stay in view. */
    .compare-table tbody th, .compare-table thead th:first-child { position: sticky; left: 0; z-index: 1; background: var(--bg-surface); max-width: 46vw; }
    .compare-table thead th:first-child { background: var(--bg-subtle); }
    .compare-table tr:last-child th, .compare-table tr:last-child td { border-bottom: 0; }
    .compare-yes { color: var(--success-text); display: inline-flex; }
    .compare-no { color: var(--text-subtle); }
    .pricing-calc { display: grid; gap: 24px; grid-template-columns: repeat(auto-fit, minmax(min(320px, 100%), 1fr)); margin-top: 24px; padding: 28px; border: 1px solid var(--border); border-radius: var(--radius-lg); background: var(--bg-surface); }
    .calc-fields { display: grid; gap: 16px; }
    .calc-field { display: grid; gap: 6px; font-size: 0.875rem; font-weight: 600; color: var(--text-main); }
    .calc-field select, .calc-field input { font: inherit; font-weight: 400; padding: 10px 12px; border: 1px solid var(--border-input); border-radius: var(--radius-sm); background: var(--bg-base); color: var(--text-main); }
    .calc-result { padding: 20px; border-radius: var(--radius-md); background: var(--bg-subtle); align-self: start; }
    .calc-row { display: flex; justify-content: space-between; gap: 12px; padding: 6px 0; font-size: 1rem; color: var(--text-muted); }
    .calc-row strong { color: var(--text-main); font-size: 1.25rem; font-variant-numeric: tabular-nums; }
    .calc-note { font-size: 0.8125rem; color: var(--text-muted); margin-top: 12px; line-height: 1.5; }
    .pricing-faq { display: grid; gap: 12px; margin-top: 24px; max-width: 840px; }
    .pricing-faq details { border: 1px solid var(--border); border-radius: var(--radius-md); background: var(--bg-surface); padding: 0 20px; }
    .pricing-faq summary { cursor: pointer; padding: 16px 0; font-weight: 600; color: var(--text-main); }
    .pricing-faq details p { padding: 0 0 16px; color: var(--text-muted); font-size: 0.9375rem; line-height: 1.6; }
    .visually-hidden { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }

    /* Download Page Cards */
    .download-hero-card {
      background: var(--bg-surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-lg);
      padding: 36px;
      max-width: 840px;
      margin: 0 auto 48px;
      box-shadow: var(--shadow-sm);
      overflow-wrap: anywhere;
    }
    .download-hero-card .btn { white-space: normal; max-width: 100%; }
    @media (max-width: 640px) {
      .download-hero-card { padding: 20px; }
    }
    .download-meta-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
      gap: 16px;
      margin: 24px 0;
      padding: 16px;
      background: var(--bg-subtle);
      border-radius: var(--radius);
      border: 1px solid var(--border-subtle);
    }
    .download-meta-item { display: flex; flex-direction: column; gap: 4px; }
    .download-meta-label { font-size: 0.75rem; color: var(--text-muted); font-weight: 500; text-transform: uppercase; letter-spacing: 0.04em; }
    .download-meta-val { font-size: 0.9375rem; font-weight: 600; color: var(--text-main); font-family: var(--font-mono); }
    .checksum-box {
      margin-top: 16px;
      padding: 12px 16px;
      background: var(--bg-subtle);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-sm);
      font-size: 0.8125rem;
      font-family: var(--font-mono);
      color: var(--text-muted);
      word-break: break-all;
    }
    .checksum-value {
      display: block;
      margin: 6px 0;
      color: var(--text-main);
      font-size: 0.875rem;
      user-select: all;
    }
    .steps-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(260px, 100%), 1fr));
      gap: 20px;
      margin-top: 24px;
    }
    .step-card {
      background: var(--bg-surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 24px;
    }
    .step-num {
      width: 28px;
      height: 28px;
      border-radius: 50%;
      background: var(--accent-soft);
      color: var(--accent-text);
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.875rem;
      margin-bottom: 12px;
    }
    .step-title { font-size: 1rem; font-weight: 650; margin-bottom: 8px; color: var(--text-main); }
    .step-desc { font-size: 0.875rem; color: var(--text-muted); line-height: 1.55; }

    /* Changelog */
    .changelog-list { display: flex; flex-direction: column; gap: 16px; margin-top: 24px; }
    .changelog-card {
      background: var(--bg-surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 20px 24px;
    }
    .changelog-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 10px; flex-wrap: wrap; }
    .changelog-version { font-size: 1.0625rem; font-weight: 700; font-family: var(--font-mono); color: var(--text-main); }
    .changelog-date { font-size: 0.8125rem; color: var(--text-muted); }
    .changelog-note { margin-top: 10px; font-size: 0.75rem; color: var(--text-subtle); }
    .changelog-checksum { margin-top: 10px; font-size: 0.75rem; color: var(--text-muted); font-family: var(--font-mono); word-break: break-all; }
    .changelog-checksum code { display: block; margin-top: 4px; color: var(--text-main); user-select: all; }
    .changelog-bullets { list-style: disc; padding-left: 20px; font-size: 0.875rem; color: var(--text-muted); line-height: 1.6; }

    /* Documentation Layout */
    .docs-container {
      display: grid;
      grid-template-columns: 260px 1fr;
      gap: 40px;
      max-width: 1280px;
      margin: 0 auto;
      padding: 36px 24px 80px;
      align-items: flex-start;
    }
    @media (max-width: 900px) {
      .docs-container { grid-template-columns: 1fr; gap: 24px; padding: 24px 16px 60px; }
      .docs-sidebar { position: static !important; max-height: none !important; order: 2; border-top: 1px solid var(--border); padding-top: 20px; }
    }
    .docs-sidebar {
      position: sticky;
      top: 80px;
      max-height: calc(100vh - 100px);
      overflow-y: auto;
      padding-right: 12px;
    }
    .docs-sidebar-section { margin-bottom: 24px; }
    .docs-sidebar-title {
      font-size: 0.75rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--text-muted);
      margin-bottom: 8px;
    }
    .docs-sidebar-links { list-style: none; display: flex; flex-direction: column; gap: 4px; }
    .docs-sidebar-links a {
      display: block;
      padding: 6px 10px;
      border-radius: var(--radius-sm);
      font-size: 0.875rem;
      color: var(--text-muted);
      transition: color 0.15s, background-color 0.15s;
    }
    .docs-sidebar-links a:hover { color: var(--text-main); background: var(--hover); }
    .docs-sidebar-links a.active { color: var(--accent-text); background: var(--accent-soft); font-weight: 600; }
    .docs-content { min-width: 0; }
    .docs-article { margin-bottom: 48px; scroll-margin-top: 90px; }
    .about-article { max-width: 760px; margin: 0 auto; }
    /* Ads: each unit's size per screen width is fixed here, so its space is held before it loads (src/seo.ts adUnitHtml). */
    .ad-section { padding-top: 0; }
    /* Sized by the column the unit sits in, not the window: the documentation's column is narrower than the page. */
    .ad-slot { margin: 32px auto; text-align: center; container-type: inline-size; }
    .ad-label { font-size: 0.6875rem; letter-spacing: 0.06em; text-transform: uppercase; color: var(--text-subtle); margin-bottom: 6px; }
    .ad-slot .adsbygoogle { margin: 0 auto; }
    .ad-unit-end-of-page { width: 320px; height: 100px; }
    @container (min-width: 480px) { .ad-unit-end-of-page { width: 468px; height: 60px; } }
    @container (min-width: 740px) { .ad-unit-end-of-page { width: 728px; height: 90px; } }
    .ad-unit-in-article { width: 300px; height: 250px; }
    @container (min-width: 348px) { .ad-unit-in-article { width: 336px; height: 280px; } }
    /* A unit Google could not fill is taken out, label and all. */
    .ad-slot:has(ins.adsbygoogle[data-ad-status="unfilled"]) { display: none; }
    .guide-wrap { max-width: 808px; margin: 0 auto; }
    .guide-article { max-width: 760px; margin-left: auto; margin-right: auto; }
    .guide-crumbs { max-width: 760px; margin: 0 auto 12px; font-size: 0.875rem; }
    .guide-crumbs a { color: var(--accent-text); text-decoration: underline; text-underline-offset: 2px; }
    .guide-byline { font-size: 0.875rem !important; color: var(--text-subtle) !important; margin: -6px 0 28px !important; }
    .guide-list { list-style: none; max-width: 760px; margin: 0 auto 32px; display: grid; gap: 16px; }
    .guide-card { background: var(--bg-surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 20px 24px; }
    .guide-card h2 { font-size: 1.25rem; font-weight: 650; line-height: 1.35; margin-bottom: 8px; }
    .guide-card h2 a { color: var(--text-main); }
    .guide-card h2 a:hover { color: var(--accent-text); text-decoration: underline; }
    .guide-card p { font-size: 0.9375rem; color: var(--text-muted); line-height: 1.6; }
    .guide-card .guide-card-meta { font-size: 0.8125rem; color: var(--text-subtle); margin-top: 10px; }
    .about-article h2 { margin-top: 32px; }
    .docs-article h2 { font-size: 1.75rem; font-weight: 700; letter-spacing: -0.02em; margin-bottom: 14px; color: var(--text-main); padding-bottom: 8px; border-bottom: 1px solid var(--border-subtle); }
    .docs-article h3 { font-size: 1.25rem; font-weight: 650; margin: 24px 0 10px; color: var(--text-main); }
    .docs-article p { font-size: 0.9375rem; color: var(--text-muted); line-height: 1.7; margin-bottom: 16px; overflow-wrap: anywhere; }
    .docs-article ul { list-style: disc; padding-left: 24px; margin-bottom: 16px; font-size: 0.9375rem; color: var(--text-muted); line-height: 1.65; }
    .docs-article li { margin-bottom: 6px; overflow-wrap: anywhere; }
    .docs-article pre {
      background: var(--bg-surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 16px;
      overflow-x: auto;
      margin: 16px 0 24px;
    }
    .docs-article pre code { background: none; border: none; padding: 0; font-size: 0.875rem; color: var(--text-main); }
    .docs-callout {
      background: var(--bg-surface);
      border-left: 3px solid var(--accent);
      border-radius: 0 var(--radius) var(--radius) 0;
      padding: 16px 20px;
      margin: 20px 0;
      font-size: 0.875rem;
      color: var(--text-muted);
      line-height: 1.6;
    }
    .docs-callout strong { color: var(--text-main); }
    /* The contact page. */
    .contact-reseller { border: 1px solid var(--border); border-radius: var(--radius); padding: 14px 16px 2px; margin: 0 0 18px; min-width: 0; }
    .contact-reseller[hidden] { display: none; }
    .contact-reseller legend { padding: 0 6px; }
    .contact-reseller > .input-hint { margin: 0 0 12px; }
    .hw-certified { display: inline-block; margin-left: 6px; padding: 1px 8px; border-radius: 999px; font-size: 11px; font-weight: 600; background: var(--success-soft); color: var(--success-text); vertical-align: middle; }
    .hw-resellers { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 16px; margin-top: 16px; }
    .hw-reseller { border: 1px solid var(--border); border-radius: var(--radius); background: var(--bg-surface); padding: 16px; overflow-wrap: anywhere; }
    .hw-reseller h3 { font-size: 1rem; margin: 0 0 4px; }
    .hw-reseller p { margin: 4px 0; color: var(--text-muted); font-size: 0.875rem; }
    .hw-state { margin: 28px 0 0; font-size: 1.0625rem; }
    .contact-layout { display: grid; grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr); gap: 32px; align-items: start; max-width: 1040px; margin: 0 auto; }
    .contact-form-card { background: var(--bg-surface); border: 1px solid var(--border); border-radius: var(--radius-lg, 14px); padding: 28px; text-align: left; }
    .contact-form-card .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
    .contact-form-card select.form-input { background: var(--bg-surface); color: var(--text-main); }
    .contact-form-card textarea.form-input { resize: vertical; min-height: 140px; line-height: 1.55; }
    .contact-code-input { font-family: var(--font-mono); letter-spacing: 0.3em; max-width: 220px; }
    .contact-count { text-align: right; }
    .contact-privacy { text-align: center; margin-top: 14px; }
    .contact-privacy a { color: var(--accent-text); }
    .form-optional { color: var(--text-subtle); font-weight: 400; }
    .contact-aside { text-align: left; }
    .contact-aside h2 { font-size: 1rem; font-weight: 650; color: var(--text-main); margin: 0 0 8px; }
    .contact-aside h2:not(:first-child) { margin-top: 28px; }
    .contact-aside p { font-size: 0.875rem; color: var(--text-muted); line-height: 1.55; margin-bottom: 12px; }
    .contact-aside ul { list-style: none; padding: 0; margin: 0; }
    .contact-aside li { padding: 9px 0; border-bottom: 1px solid var(--border-subtle); font-size: 0.875rem; }
    .contact-aside li:last-child { border-bottom: 0; }
    .contact-aside li span { display: block; color: var(--text-muted); font-size: 0.75rem; margin-bottom: 2px; }
    .contact-aside a { color: var(--accent-text); text-decoration: none; overflow-wrap: anywhere; }
    .contact-aside a:hover { text-decoration: underline; }
    @media (max-width: 860px) {
      .contact-layout { grid-template-columns: 1fr; }
      .contact-form-card { padding: 20px 16px; }
      .contact-form-card .form-row { grid-template-columns: 1fr; gap: 0; }
    }
    /* A wiki page rendered from markdown: everything the renderer can emit. */
    .docs-page h1 { font-size: 2rem; font-weight: 750; letter-spacing: -0.03em; line-height: 1.2; margin-bottom: 18px; color: var(--text-main); }
    .docs-page h2 { margin-top: 40px; scroll-margin-top: 90px; }
    .docs-page h3, .docs-page h4 { scroll-margin-top: 90px; }
    .docs-page h4 { font-size: 1rem; font-weight: 650; margin: 20px 0 8px; color: var(--text-main); }
    .docs-page ol { list-style: decimal; padding-left: 24px; margin-bottom: 16px; font-size: 0.9375rem; color: var(--text-muted); line-height: 1.7; }
    .docs-page li > ul, .docs-page li > ol { margin: 6px 0 0; }
    .docs-page a { color: var(--accent-text); text-decoration: underline; text-underline-offset: 2px; }
    .docs-page strong { color: var(--text-main); font-weight: 600; }
    .docs-page code { font-family: var(--font-mono); font-size: 0.8125em; background: var(--bg-surface); border: 1px solid var(--border-subtle); border-radius: 4px; padding: 1px 5px; overflow-wrap: anywhere; }
    .docs-page hr { border: 0; border-top: 1px solid var(--border-subtle); margin: 32px 0; }
    .docs-page blockquote { margin: 20px 0; padding: 14px 18px; background: var(--bg-surface); border-left: 3px solid var(--accent); border-radius: 0 var(--radius) var(--radius) 0; }
    .docs-page blockquote p { margin-bottom: 8px; }
    .docs-page blockquote p:last-child { margin-bottom: 0; }
    .docs-table { overflow-x: auto; margin: 16px 0 24px; border: 1px solid var(--border); border-radius: var(--radius); }
    .docs-table table { width: 100%; border-collapse: collapse; font-size: 0.875rem; }
    .docs-table th, .docs-table td { padding: 9px 12px; text-align: left; vertical-align: top; border-bottom: 1px solid var(--border-subtle); color: var(--text-muted); line-height: 1.55; }
    .docs-table th { color: var(--text-main); font-weight: 600; background: var(--bg-surface); white-space: nowrap; }
    .docs-table tr:last-child td { border-bottom: 0; }
    .docs-source { font-size: 0.8125rem; color: var(--text-subtle); border-top: 1px solid var(--border-subtle); padding-top: 16px; }
    .docs-source a { color: var(--text-muted); text-decoration: underline; }
`;

export const SITE_STYLESHEET_PATH = `/assets/site-${fnv1a(SITE_CSS)}.css`;

export function siteStylesheet(): string {
  return SITE_CSS;
}

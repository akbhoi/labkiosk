---
description: How to limit a public or shared computer's browser to a list of approved sites with Chromium's managed policies, which escape routes to close beyond the address bar, and what an allowlist cannot stop.
published: 2026-12-23
updated: 2026-12-23
---
# Locking a browser to an allowlist on public computers

A computer in a library, a training room, a reception area or a service counter is usually meant for a handful of sites: the organization's own services, a government portal, a learning platform. Everything else is a risk to the organization, a distraction, or both.

The obvious approach is a blocklist of bad sites. It never ends, because new sites appear every day. The approach that holds is the opposite: block everything, then allow exactly the sites people need. This guide explains how that works in Chromium, the browser Lab Kiosk OS runs, and which side doors you have to close for the allowlist to mean anything.

## Deny all, then allow

Chromium reads enterprise policies from JSON files that an administrator places on the system. Two of them do the main work:

- **`URLBlocklist`** lists address patterns the browser refuses to open.
- **`URLAllowlist`** lists patterns that are allowed even when the blocklist matches them.

When a pattern appears in both, the allowlist wins. So a policy that blocks `http://*` and `https://*` and then allows `example.org` permits that one site, and its subdomains, and nothing else on the web.

Lab Kiosk's base policy blocks every web address, and also the browser's own internal pages and other ways of reaching content:

- `chrome://*` pages, which include settings, extensions and flags;
- `view-source:`, which developer tools settings alone do not cover;
- `file://`, which would otherwise let a page or a user browse the computer's own files;
- `javascript:` addresses.

The organization's allowlist then re-permits its own domains and the hosts of the apps on its User Portal. An administrator manages it in the admin console under **Apps & Web → Domain Allowlist**, and adding an app to the User Portal adds its domain automatically. Changes reach connected workstations straight away; nobody has to visit the machines.

When someone follows a link to a site that is not on the list, the workstation does not leave them on a bare browser error. It shows a page that says the site is not allowed on this workstation, names the site, and keeps the kiosk's navigation bar so they can go back.

## Closing the side doors

An allowlist on the address bar is only the front door. A browser offers many other ways to reach content or the system, and a public computer has to close each one. These are the ones Lab Kiosk closes through policy:

| What | Policy setting | Why it matters |
| :--- | :--- | :--- |
| Developer tools | `DeveloperToolsAvailability: 2` | Developer tools can run any script and inspect any page |
| Private windows | `IncognitoModeAvailability: 1` | A private window would start without the managed session |
| Downloads | `DownloadRestrictions: 3` | Nothing can be saved to, or run from, the computer |
| File dialogs | `AllowFileSelectionDialogs: false` | An upload button would otherwise open a file browser over the whole system |
| Saved passwords and autofill | `PasswordManagerEnabled`, `AutofillAddressEnabled`, `AutofillCreditCardEnabled` set to `false` | Nothing one person types is offered to the next |
| Browser sign-in and sync | `BrowserSignin: 0`, `SyncDisabled: true` | Nobody signs the browser itself into a personal account |
| Default search | `DefaultSearchProviderEnabled: false` | An allowlisted kiosk has nowhere to search to |
| Location and notifications | `DefaultGeolocationSetting`, `DefaultNotificationsSetting` set to `2` | Deny without asking; nobody is there to answer a prompt |

Printing is off by default too. An organization can turn it on for chosen network printers, and even then the print preview lists only those printers, never "Save as PDF".

The file dialog setting deserves a special mention. With downloads blocked, it is easy to forget that an ordinary file upload button opens the operating system's file picker. On a kiosk with no desktop, that picker is a file manager the user otherwise has no way to open.

The camera and microphone are deliberately left available. Language practice, video calls and some assessments need them, and blocking them breaks real uses of the room.

## Beyond the browser's own settings

A determined user does not only try the address bar. Keyboard shortcuts, the right-click menu and the window manager are all routes out of a full-screen browser. Lab Kiosk closes these in layers, each assuming the layer before it may fail:

1. **The window manager binds nothing.** There is no shortcut for switching windows, closing the browser or opening a menu on the desktop.
2. **Keys are taken off the keyboard.** At the start of each session the keyboard map is rewritten so the function keys, the Windows keys, the menu key, Print Screen and media keys produce nothing at all. A key that produces nothing cannot trigger any shortcut, including the browser's own.
3. **The kiosk's extension refuses the rest.** It blocks every Ctrl, Alt and Meta combination and the context menu in every frame of every page. Its own interface lives in a closed Shadow DOM, so a page's scripts cannot reach it.

Below the browser, there is no route to a shell: the text consoles are disabled, root login is locked, there is no SSH server, and the kiosk session runs as an unprivileged user. Even a page that escaped the browser's sandbox would land in a session that resets at the next restart, because the system disk is read-only.

## Choosing what goes on the list

The technical side is the easy part; the list is where most of the work is:

- **Start from the tasks, not the sites.** Write down what people do at the computer, then find the domains each task needs.
- **Test each site from a workstation.** Many sites load sign-in, fonts, maps or video from other domains. A site that half-loads is usually missing one of those.
- **Prefer narrow domains.** Allowing a large platform's top-level domain allows everything hosted on it. If a service lives on `app.example.com`, allow that rather than `example.com` when it works.
- **Review the list.** Remove domains nobody uses. A short list is easier to reason about.
- **Keep one source of truth.** Lab Kiosk's allowlist is per organization and applies to all its workstations, so the same list covers every room.

For timed events such as an exam, use a temporary, narrower list instead of changing the organization's everyday one. The Exams page does this: it allows only the exam's sites for the length of the exam, then puts everything back. See [Running an online exam in a computer lab](running-an-exam-in-a-computer-lab).

## What an allowlist cannot do

An allowlist decides which sites open. It does not decide what happens inside them:

- **An allowed site is fully allowed.** If a permitted site has a chat, a search box or links to user content on the same domain, those are permitted too.
- **It trusts the network path.** The workstation trusts its management server to send the right list. Someone who controlled that server could change what is allowed, within what the browser can reach.
- **Physical access defeats software.** Someone who can boot the computer from their own USB stick bypasses everything above. Set a firmware password and make the internal disk the only boot device.
- **People are still people.** A phone in a pocket reaches every site the kiosk blocks.

Stated plainly: an allowlist makes a shared computer do the job it is there for, and stops casual and accidental misuse. It is one layer, not a guarantee. The full list of layers, including those this guide does not cover, is in [Kiosk Hardening](Kiosk-Hardening) and the [Security Model](Security-Model).

---
description: How to run an online exam on a room of shared computers so that only the exam site opens, nothing is printed or saved, and you can see which machines dropped off.
published: 2026-12-23
updated: 2026-12-23
---
# Running an online exam in a computer lab without the open internet

Online exams, certification tests and recruitment assessments have moved into the browser, but the rooms they are taken in often have not changed. A shared computer with a normal desktop gives the person in front of it a search engine, a chat app, a file manager and a USB port. The exam platform may watch its own tab, but it cannot see what the rest of the computer is doing.

This guide covers what a room needs to hold people to one site for the length of an exam, and how to run one with Lab Kiosk's Exams page. Most of the ideas apply to any setup: limit what can be opened, clear what the last person left, and keep a record of which machines dropped off.

## What an exam room has to guarantee

Before choosing tools, it helps to write down what you actually need. For most browser-based exams it is these five things:

1. **Only the exam opens.** Every other site is unreachable, including search, mail and chat, for the whole exam.
2. **The page cannot be sent elsewhere by mistake.** Staff running other rooms should not be able to push a different page to these screens halfway through.
3. **Nothing comes in or goes out on a device.** No USB drives, no downloads, no file uploads from local storage, and no printing.
4. **Everyone starts clean and leaves clean.** Nobody inherits the previous person's sign-in, history or clipboard, and nobody leaves theirs for the next person.
5. **You know what happened.** If a machine went offline for ten minutes, you can see it during the exam and show it afterwards.

A normal desktop can meet some of these with group policies and careful setup, machine by machine. The rest of this guide shows how they are met on workstations that are built for it.

## Prepare the room before exam day

### Put the exam's workstations in a group

An exam can cover every workstation in the organization or one workstation group. If the exam room is one part of a larger fleet, create a group for it under **Workstations** (for example "Exam Hall") and move those machines into it. The exam then affects only that room, and other rooms carry on as normal.

### Find every site the exam needs

The exam page is rarely the only address it loads. Sign-in providers, font and file hosts, and video services are common. Lab Kiosk lets you list up to 20 extra domains for an exam, and each one allows its subdomains too.

The reliable way to find them is to take the exam yourself, or a practice version, on one workstation before the day. When a link or a sign-in leaves for a domain that is not listed, the workstation shows a "This site isn't allowed" page naming that domain; add it to the exam and try again. A part of the page that stays blank usually means a file from an unlisted domain, which shows no such page. Exam providers often publish the list of domains to allow for locked-down browsers, and that is the quickest way to find those; ask for it.

### Check the hardware once

Check the machines in the room the day before, not the morning of. Each workstation card in the admin console shows whether it is online. If the exam includes video, the card also says whether video is decoded on the graphics chip or the processor; an old machine decoding on the processor may stutter on a high-resolution video.

## Schedule the exam

Open **Exams** in the admin console. You need the `workstations` permission to see it.

Under **Schedule an exam**, fill in:

- **Name**: what the report and the list will call it, such as "Term 1 science" or "Graduate trainee assessment".
- **Exam address**: the page the exam starts on, as a full web address (`https://…`) on a named site, not an IP address.
- **Other sites the exam needs**: one domain per line, as found above.
- **Workstations**: all workstations, or the group you created.
- **Starts**: now, or a date and time up to 90 days ahead. Times are in your browser's time zone.
- **Length in minutes**: from 5 minutes to 10 hours.

Then choose **Schedule exam**. A scheduled exam can be cancelled from the list until it starts.

## What happens when it starts

At the start time, each workstation the exam covers changes together, with nobody needing to touch the machines:

- **The browser is cleared.** Every website sign-in, cookie, cached page and the clipboard are removed, so nobody starts the exam signed in to their own mail, and nothing copied before the exam can be pasted into it.
- **The exam page opens** on every screen.
- **Only the exam's sites are allowed.** Everything else is blocked by the browser's managed policy, not by a page script, so it holds even if the exam page itself has a bug.
- **Printing is off**, even if your organization normally allows it.
- **Home stays on the exam.** The browser's home button returns to the exam instead of the usual User Portal.
- **Broadcasts are refused.** If someone tries to send a page to these workstations while the exam runs, the console refuses it and says which exam is running, so a busy colleague cannot interrupt the room by accident.

Some protections are not specific to exams: downloads, file pickers and `file://` addresses are blocked on every Lab Kiosk workstation at all times, so USB storage cannot be reached from the browser with or without an exam. Keyboard shortcuts that would open developer tools, a new window or another program are blocked as well.

## Watch the room during the exam

While an exam runs, the top of the Exams page shows it with a live board, one row per workstation:

| Column | What it tells you |
| :--- | :--- |
| Now | Online, online and locked, or offline |
| On the exam site | Whether the screen is on the exam's address |
| Disconnections | How many times it lost its connection during the exam |
| Minutes offline | How long it has been offline in total |

The board lists problems first: offline workstations, then those not on the exam site, then the rest. It refreshes every few seconds while the page is open.

The usual room controls still work from the **Workstations** page. **Lock** puts a curtain over the selected screens with your message ("Pens down, please") and blocks keyboard, mouse and touch until you unlock them. That is useful while instructions are read out or a problem is sorted at one desk.

If you need to finish early, **End exam now** ends it for every workstation it covers.

## When it ends

At the end time, every covered workstation clears its browser again, which signs everyone out of the exam site and empties the clipboard, and returns to your organization's portal. The room is ready for the next session without anyone visiting each desk.

Choose **Download report** for a CSV file with the exam's name, the workstations it covered, when it started and ended, and one row per workstation: whether it was online at the start, how many times it disconnected and how many minutes it spent offline. Reports are kept for 90 days after an exam ends, so download the ones you need to keep for longer.

The report is a record of connections, not of behaviour. It tells you that machine 14 was offline for six minutes, which is worth checking against what the invigilator saw. It does not tell you why.

## Limits worth knowing

No software makes a room exam-proof on its own:

- **Phones and notes are not stopped by a locked browser.** Invigilation still matters.
- **The exam site's own rules apply.** If the exam platform allows something inside its pages, such as a built-in calculator or chat, the workstation will not block it.
- **An allowed site is fully allowed.** If you list a large general domain because the exam loads one file from it, everything on that domain opens too. Prefer the narrowest domain that works.
- **The network has to hold.** A workstation that loses its connection shows an offline page and goes back to the exam page once the connection returns, still under the exam's restrictions, but the exam site may not have saved answers in between. The board shows you which machines were affected.

## A checklist for exam day

1. The exam's workstations are in their own group, and each one is online.
2. You took the exam, or a practice version, on one workstation and every part of it loaded.
3. The exam is scheduled with its address, extra domains, group, start time and length.
4. Someone has the Exams page open during the exam to watch the board.
5. After the exam, the report is downloaded and stored with the invigilator's notes.

For the other controls a room needs day to day, see the room recipes in the [Admin Console Guide](Admin-Console-Guide#6-room-recipes).

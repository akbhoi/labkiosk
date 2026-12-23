---
description: How a read-only system with a RAM overlay makes a shared computer start clean every time, what it still keeps on disk, and what that means for privacy, malware and SSD wear.
published: 2026-12-23
updated: 2026-12-23
---
# Shared computers that reset at every restart: how a read-only system works

Every shared computer slowly fills up with other people. Saved passwords, signed-in accounts, downloads, browser extensions, changed settings and the occasional piece of malware all stay behind for the next person. The usual fixes are a cleanup script, a reimaging schedule, or a product that rolls the disk back at restart.

Lab Kiosk OS takes a simpler approach: the system image is never changed while the computer runs. Everything a user does lives in memory and disappears at power-off, and the few writes the system itself still makes are listed below. This guide explains how that works, what is deliberately kept, and where the approach has limits.

## The idea: a read-only system with a layer in memory

Linux can combine two filesystems into one view, called an overlay. The lower layer is read-only; the upper layer receives every change. Reading a file looks in the upper layer first and falls back to the lower one.

On a Lab Kiosk workstation:

- **The lower layer is the system image**, a compressed, read-only file that is identical on every workstation running the same release.
- **The upper layer is a `tmpfs`**, a filesystem that exists only in memory.

The result looks like a normal, writable system to every program running on it. The browser writes its cache, the system writes its logs, and a downloaded file (if downloads were allowed) would be saved somewhere. All of it lands in memory. When the computer powers off, the memory is gone, and the next start begins from the unchanged image.

This is the same whether the workstation runs from a USB stick or from its internal disk. An installed disk boots the very same system image the USB stick carries, through the same overlay.

## What a user can and cannot leave behind

Because nothing reaches the disk, these do not survive a restart:

- browser history, cookies, website sign-ins and cached pages;
- anything saved to the filesystem by a page or a program;
- changed system settings;
- malware that managed to write itself somewhere.

The last point matters most. Malware that wants to survive a restart has to write itself to disk, and there is no writable system disk to write to. A workstation that was compromised during the day starts clean the next morning. That is not a reason to ignore security inside the session, and Lab Kiosk has several other layers for that, but it removes a whole class of slow, accumulating problems.

You do not have to wait for a restart to clear a session, either. In the admin console, **Clear Session** signs every user out of the selected workstations without restarting them: the browser restarts in a few seconds with every sign-in, cookie, history entry and cached page removed, and the machine is ready for the next person.

## What is kept, and why

A workstation that forgot everything at every start would also forget which organization it belongs to and how to reach the network. So an installed disk has one small writable area, a 512 MiB data partition mounted at `/etc/labkiosk`. It holds:

- the workstation's enrolment: the token that identifies it to its organization;
- its network settings: Wi-Fi profiles, static addresses and a proxy if your organization uses one;
- the system journal of the last seven days, at most 128 MiB, so a crash or unexpected restart can be explained afterwards.

On a machine with a TPM 2.0 chip, this partition is encrypted, and the key is sealed to that chip and to the Secure Boot state. The partition opens on that machine, with nobody at the keyboard, and on no other. A disk removed from the computer shows only the system image, which is public anyway.

Two other things are written to disk in normal operation:

- **A tiny boot record**, about 1 KiB, that says which system image to start. It is how an update installs beside the running system and how the computer falls back to the previous image if a new one does not start properly.
- **Swap**, a 1 GiB partition that is used only once compressed swap in memory is full. It is encrypted at every start with a key that never leaves memory, so its contents are unreadable after power-off.

Beside those, the disk holds the system images themselves: a downloaded update waiting for its first start, and the previous image kept so the workstation can roll back to it. Nothing else, including the browser profile, survives.

## The effect on disks

The read-only design was chosen as much for hardware as for privacy. Thin clients and small desktops often have SSDs as small as 12 GB, or eMMC modules soldered to the board, with a limited number of write cycles. A normal desktop writes to its disk constantly: browser caches, indexing, updates, logs, swap.

With every one of those writes going to memory, the disk sees almost no writes during operation, which is what a small, already-used SSD needs most. The workstation still reports a disk that does start to wear out or fail under Errors & Warnings in the admin console, so it can be replaced before it stops working.

## Updates without a writable system

A read-only system still needs updates. Lab Kiosk does not patch the running system in place. It downloads a complete new system image beside the current one and, once an administrator approves it in the console (security releases can go in at the next start by themselves), gives it exactly one try:

1. The new image is downloaded and checked while the workstation runs.
2. At the next start the boot loader spends that one try on the new image.
3. If the agent and the browser stay up, the new image becomes the current one.
4. If they do not, the workstation restarts into the previous image, and the console shows what happened.

Because both images are complete and read-only, there is no half-applied update to repair. That is also why the installer needs room for two images, and why the minimum disk is 7 GiB.

## Trade-offs

A system that forgets is not right for every computer:

- **Nothing a user saves locally is kept.** Work has to live on the web: in the organization's online services, cloud storage or the exam platform. On Lab Kiosk workstations downloads and local file pickers are blocked anyway, so users are not given a place to lose work.
- **Memory does more work.** Every write goes to memory, so 2 GB is the minimum and 4 GB is comfortable. A long session that writes a lot of cache uses memory that a normal desktop would have put on disk.
- **Live media forget the enrolment.** Running from a USB stick without installing keeps the enrolment in memory, so the workstation would have to be enrolled again after every restart. Install it, or use network boot, which enrols each workstation automatically at every start when the boot server is prepared with the organization's enrollment key.
- **Physical access is still physical access.** Someone who can start the computer from their own USB stick bypasses all of this. Lock the firmware with a password and set the internal disk as the only boot device.

## Summary

A read-only system with a memory overlay turns "clean up the shared computers" from a recurring job into a property of the system. Each start is a clean start; the only thing kept is what the workstation needs to rejoin its organization and the network; and the disk is spared almost every write. The technical detail, including the exact overlay settings, is in [Kiosk Hardening](Kiosk-Hardening) and the [Disk Installer](Disk-Installer) documentation.

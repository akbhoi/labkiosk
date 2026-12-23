---
description: What an old desktop or thin client needs to run as a locked-down browser workstation: memory, disk, firmware, graphics and network, and where each limit comes from.
published: 2026-12-23
updated: 2026-12-23
---
# What old computers still need to run as browser workstations

Most organizations have a cupboard of computers that were retired because Windows became too heavy for them, not because the hardware failed. If the work people do at a shared computer happens in a web browser (forms, online services, research, training, an exam site), those machines can often come back into service as browser-only workstations.

This guide explains what such a computer actually needs, part by part, using Lab Kiosk OS as the worked example. The numbers are the ones the project documents, and each section says why the limit is where it is, so you can judge a machine that is not on any list.

## Why a browser-only system needs so little

A full desktop operating system keeps many things running that a shared computer never uses: indexing, update services, sync clients, office suites, a user profile that grows every day. A browser workstation runs one program, the browser, inside a very small system.

Lab Kiosk OS is built on Debian 13 and starts straight into a full-screen Chromium session with a minimal window manager. There is no desktop, file manager or app store. That is what lets a computer with 2 GB of memory do useful work.

The other half of the saving is storage. The system image is read-only and every change made while the computer runs is kept in memory, so the disk is barely used at all. That changes what you need from the disk, as the storage section explains.

## Processor

Any 64-bit x86 processor will start Lab Kiosk OS: Intel Core 2 Duo, AMD Athlon 64 or anything newer. On ARM, it needs a 64-bit ARM computer whose firmware is UEFI, or a Raspberry Pi 4, which has its own card image.

The processor matters less for starting the system than for what happens inside the browser. A modern web application with heavy scripts, or a video call, will feel slow on a Core 2 Duo even when the system itself runs fine. For everyday use, a 2nd generation Intel Core i3 or later, a Celeron J4105, or a recent AMD Ryzen is the comfortable range.

32-bit-only processors cannot run it: Lab Kiosk OS is built only for 64-bit x86 and 64-bit ARM.

## Memory

**2 GB is the minimum, and 4 GB is the reference machine the project is built around.**

Memory carries more weight here than on a normal desktop, because it holds three things at once:

- the running system and the browser;
- every file written while the computer runs, because the disk is read-only (browser cache, logs, temporary files);
- compressed swap in memory, which is used before the small swap partition on disk.

2 GB is enough to run it; 4 GB or more is recommended for heavier sites, since memory also holds everything written during the session. If you are choosing which machines to keep from a mixed batch, keep the ones with more memory first; memory is usually the cheapest upgrade an old desktop can take, too.

Two ways of running need more memory. Starting from the network with no disk downloads the whole system image, about 720 MB, into memory before it starts, so network-booted workstations need at least 4 GB. The **Load into RAM** boot option, which copies the image off a USB stick so the stick can be removed, also needs more memory than the image itself.

## Storage

The minimum installed disk is **7 GiB**, which a drive sold as "8 GB" meets. The reference is a 12 GB SATA SSD.

The size comes from the installer's layout, not from how much the system writes. An installed disk holds two copies of the system image, so an update can be installed beside the running system and the computer can fall back to the previous one if the new one fails to start. Beside the images there is a 512 MiB data partition for the workstation's enrolment and settings, and a 1 GiB swap partition.

What matters more for old hardware is wear. Small SSDs and eMMC modules in thin clients have a limited number of write cycles. Because the system disk is read-only and every write lands in memory, the only things written to disk during normal operation are the data partition (at enrolment, when settings change, and by the system journal, which is kept for seven days), a tiny boot record, swap once compressed memory is full, and downloaded system updates. A small SSD that has already seen long desktop use is spared the constant writing that wore it down.

You do not even need an internal disk to try a machine: Lab Kiosk OS runs from a USB stick of 2 GB or more. For permanent use you should install it, though. A live USB keeps the workstation's enrolment in memory, so it would have to be enrolled again at every start.

When a disk does start to fail, the workstation reports it. The admin console's Errors & Warnings list shows a disk that is wearing out or failing, from its SMART data or an eMMC card's wear figures, so you can replace it before it stops working.

## Firmware: BIOS or UEFI

Both work. The installation media starts on legacy BIOS and on UEFI, and the installed disk is laid out so it starts in either mode.

UEFI is the better choice when the machine offers it:

- **Secure Boot** works with the keys every PC ships with, because the system starts through Microsoft's signed shim and Debian's signed boot loader and kernel. With Secure Boot on, the firmware refuses a boot loader or kernel that has been tampered with.
- **Installing beside another system** (keeping Windows on the same disk, for example) needs UEFI and a GPT disk.
- **Network boot with Secure Boot** needs UEFI; legacy BIOS machines can network boot through iPXE, without Secure Boot.

Turn Secure Boot on before you install. On a machine with a TPM chip, the data partition's key is tied to the Secure Boot state, so switching it on afterwards resets the data partition and the workstation has to be enrolled again.

## Graphics and video

No dedicated graphics card is needed. Chromium uses whatever graphics hardware there is, and the system includes basic display drivers for machines with nothing better.

Video is where the graphics chip matters. Decoding video in hardware takes the load off the processor; without it, every video plays on the CPU, which an old thin client struggles to do above 720p.

- **Intel and AMD graphics** decode H.264, HEVC and VP9 in hardware, and AV1 on recent chips. Their drivers are part of the system image.
- **NVIDIA graphics** work, but decode video on the CPU. NVIDIA's own driver is a kernel module from outside Debian, which would need a key enrolled by hand on every machine to keep Secure Boot and unattended starts, so it is not in the image. The open driver gives no usable hardware decoding.

You do not have to guess. Each workstation's card in the admin console says how it decodes video, for example `Video: GPU · H.264, HEVC, VP9, AV1` or `Video: CPU · NVIDIA graphics`. If video matters to your users, check that line on one machine of each model before you roll out a room.

A display of 1024x768 is the minimum; 1080p over HDMI or DisplayPort is a better experience.

## Network

A wired connection is the most reliable choice for a room of shared computers, and it is required for network boot, because firmware cannot boot over Wi-Fi. Wi-Fi works for installed workstations; the setup wizard connects to it, and a prepared USB stick can carry the network name and passphrase so each machine joins on its own.

Fast Ethernet is enough for browsing. Gigabit helps when a whole room downloads a system update at once, though Lab Kiosk can also let workstations at the same site share an update with each other over the local network.

## A quick checklist for each machine

1. It has a 64-bit processor.
2. It has at least 2 GB of memory, preferably 4 GB or more.
3. It has a disk of at least 7 GiB, or you plan to network boot it with 4 GB of memory.
4. Its firmware can start from USB (or from the network, for network boot).
5. You know its graphics: Intel or AMD if video matters.
6. It can be reached by Ethernet, or by Wi-Fi you can configure.

If a machine passes, write the release to a USB stick, start it, and choose **Live Preview & Temporary Enrollment** to see the browser on that exact hardware before installing anything. The [Installation Guide](Installation-Guide) walks through the rest, and the [hardware requirements page](/specs) and the [models other organizations run it on](/hardware) are useful when you buy or reuse a batch.

## What this does not fix

An old computer is still old. Batteries in retired laptops, failing power supplies and worn keyboards are not helped by a lighter system. Machines that no longer get firmware updates from their manufacturer also keep any firmware security problems they had. A browser-only system with a read-only disk reduces what a user can break or leave behind, but it is worth replacing hardware that is physically failing rather than nursing it along.

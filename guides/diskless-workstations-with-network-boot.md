---
description: How network boot works for a room of computers with no disks, what a boot server needs, how each workstation enrols itself at every start, and what the boot network must be trusted with.
published: 2026-12-23
updated: 2026-12-23
---
# Diskless lab workstations with network boot

Disks in shared computers wear out, go missing and drift out of date. In a room where every computer should run exactly the same system, there is an old alternative: do not give the computers disks at all, and have them start from a server on the local network every morning.

This guide explains how network boot works, what you need to run it for a room of Lab Kiosk workstations, and what it asks you to trust. The steps follow the project's own [Network Boot](Network-Boot) documentation, which has the full command reference.

## How a computer starts from the network

Almost every desktop and thin client made in the last couple of decades can start from its network card instead of a disk. The standard is called **PXE** (Preboot Execution Environment). In outline:

1. The computer's firmware asks the network for an address, using DHCP, the same way any device joins a network.
2. The DHCP answer also names a **boot file** and the server that holds it.
3. The firmware downloads that boot file over **TFTP**, a very simple file transfer protocol, and runs it.
4. The boot file, usually a boot loader, downloads the kernel and the rest of the system and starts it.

Older machines with legacy BIOS firmware can only do the first, small step over PXE. For them a second boot program, **iPXE**, is loaded first, and iPXE fetches the rest over HTTP.

Network boot needs a wired connection. Firmware does not start from Wi-Fi.

## Why run a room this way

- **One system, one place.** Every workstation runs the release on the server. Updating the room means preparing the next release on the server and restarting the workstations.
- **No disks to fail, wear or steal.** A computer without a disk has nothing to lose. A replacement machine is ready once its firmware is set to start from the network.
- **Nothing persists.** Lab Kiosk workstations already keep every change in memory, but an installed disk keeps a small data partition for the enrolment and network settings. A network-booted workstation keeps nothing at all, not even that.

The cost is memory and a dependency on the network, both covered below.

## What you need

- **A boot server** on the same network as the workstations: any Linux machine with a web server on port 80, a TFTP server, and a DHCP server you can configure. If the network's DHCP belongs to someone else, `dnsmasq` can run beside it as a proxy that only answers boot requests.
- **Workstations with at least 4 GB of memory.** The whole system image, about 720 MB, is downloaded into memory before it starts, on top of what the browser uses.
- **On the server:** Python 3, `xorriso` and `squashfs-tools`, and the `ipxe` package if any workstation has legacy BIOS.
- **A release ISO** of Lab Kiosk OS and your organization's enrollment key from the admin console.

## Preparing the server

A script in the repository, `distro-builder/tools/labkiosk-netboot.py`, turns a release ISO into a folder the web and TFTP servers publish. You give it:

- the ISO;
- the output folder;
- the server's address as the workstations see it;
- your organization's subdomain and enrollment key, so each workstation enrols itself;
- an administrator password digest, which locks the boot menu against editing. This is optional but strongly recommended.

It writes the signed boot loaders taken from the release itself, the boot menus for UEFI and iPXE, and a folder for the release's kernel and system image. Running it again with a newer release adds that version and switches the menus to it in one step. The workstations pick it up at their next start. An older version's folder can be deleted once nothing boots it.

## Pointing the network at it

The DHCP server sends each kind of machine to the right boot file:

| Firmware | Boot file |
| :--- | :--- |
| UEFI, 64-bit x86 | `labkiosk/shimx64.efi`, over TFTP |
| UEFI, 64-bit ARM | `labkiosk/shimaa64.efi`, over TFTP, from a folder prepared for ARM |
| Legacy BIOS | `labkiosk/undionly.kpxe` over TFTP, then `boot.ipxe` over HTTP once iPXE is running |

Every DHCP server expresses this differently; its documentation on "PXE" and "iPXE chainloading" covers it. Then, in each workstation's firmware, enable network boot and put it first.

UEFI workstations start with **Secure Boot on**: the firmware checks the signed shim, shim checks the boot loader, and the boot loader checks the kernel, exactly as when starting from a disk. UEFI HTTP Boot is not supported: Debian 12's signed boot loader, which Secure Boot requires, has no HTTP client, and Debian 13's has not been checked for it yet. PXE is used to start, and the large system image still comes over HTTP.

## What each workstation does at every start

1. The firmware fetches the boot loader, which shows the menu for three seconds and starts Lab Kiosk OS with nobody at the keyboard.
2. The kernel starts and downloads the system image into memory.
3. The workstation names itself `labkiosk-` followed by six characters derived from its network card. The name is the same at every start.
4. It enrols with your organization using the key in the boot menu. If the management server cannot be reached it tries again every 15 seconds; if the key is refused it waits 10 minutes between tries, because failed enrolments are rate-limited per public address and a whole room shares one.
5. Because the name is the same as last time, the management server gives it a fresh device token and it keeps its place, its group and its history in the admin console.

The setup wizard on such a workstation shows **NETWORK BOOT** and offers no installer.

## Updates

A network-booted workstation is never updated over the air; there is nothing on it to update. The admin console says so and points to the boot server. To update the room, prepare the new release on the server and restart the workstations, for example at the end of the day from the console's **Session & Power** menu.

## What you are trusting

Network boot moves trust from the disk to the network. Know what that means before you use it:

- **The boot network itself.** The boot menu, kernel, initial system and system image travel unencrypted, and Secure Boot checks only the boot loader chain and the kernel. Anyone who can answer DHCP or intercept TFTP or HTTP on that network could start a modified system on the workstations. Keep the boot network to the workstations and the server, on its own VLAN, with DHCP snooping on the switches if they support it.
- **The enrollment key.** It is in the boot menu, so anyone on that network can read it, and it is on each workstation's kernel command line. It can only enrol workstations, and every enrolment shows in the console. If it leaks, generate a new one in the console and prepare the server again.
- **The boot menu.** Without the administrator password digest, anyone at a UEFI workstation could edit the boot entry and start a root shell. iPXE on legacy BIOS cannot be locked this way: pressing Ctrl+B while it starts opens its shell. Prefer UEFI machines.
- **The firmware.** As with any kiosk, set a firmware password and allow only network boot.

## Is it right for your room?

Network boot fits a fixed room of wired computers with enough memory, a network you control, and someone who can run a small Linux server. It is less suited to machines with 2 GB of memory, to Wi-Fi-only sites, or to networks shared with guests. For those, installing Lab Kiosk OS on each machine's disk gives the same locked-down browser with one small data partition kept per machine; see [What old computers still need to run as browser workstations](old-computers-as-browser-workstations) for the hardware side of that choice.

---
description: The BIOS and UEFI settings to check on every shared computer before it goes into a room: boot mode, Secure Boot, boot order, a firmware password, and the wake settings that let machines switch themselves on.
published: 2026-12-23
updated: 2026-12-23
---
# A firmware checklist before you deploy a computer lab

The best locked-down operating system can be bypassed in a minute by someone who starts the computer from their own USB stick. Whatever runs on a shared computer, the firmware (the BIOS or UEFI setup that runs before any operating system) decides what the machine is allowed to start, and it is easy to forget once the system is installed.

This checklist covers the firmware settings that matter for a room of shared computers, in the order you would set them on a new machine. The examples use Lab Kiosk OS, but the reasons apply to any kiosk system.

Firmware menus differ between manufacturers and models. The names below are the common ones; look for the nearest equivalent on your machines. The setup screen is usually opened by pressing F2, F10, F12 or Delete while the computer starts.

## 1. Update the firmware first, if you can

If the manufacturer still publishes firmware updates for the model, install the latest one before anything else. Updates fix security problems in the firmware itself and sometimes boot problems with newer operating systems.

Do this before you install the operating system and enable encryption. On a machine with a TPM chip, the encryption key is sealed to the Secure Boot state, so a firmware update that changes the Secure Boot keys makes Lab Kiosk reset its data partition and ask for the workstation to be enrolled again. Updating first avoids that.

## 2. Choose UEFI mode

Set the boot mode to **UEFI**, not Legacy or CSM, if the machine offers it. Lab Kiosk OS starts in either mode, but several things work only with UEFI:

- Secure Boot (next step);
- installing beside another operating system on the same disk;
- network boot with Secure Boot.

Only very old machines have no UEFI. They still work, with legacy BIOS and without Secure Boot.

## 3. Turn on Secure Boot, with the standard keys

Set **Secure Boot** to Enabled. If the firmware offers key modes, choose **Standard**, **Factory** or **Microsoft keys**; on some machines the option is "Install default Secure Boot keys".

With Secure Boot on, the firmware refuses a boot loader or kernel that has not been signed by a trusted key. Lab Kiosk OS starts through Microsoft's signed shim and Debian's signed boot loader and kernel, so it works with the keys every PC ships with, and nobody has to enrol a key by hand on each machine. The kernel then runs in lockdown mode, which refuses unsigned kernel modules.

Set this **before** installing. On a machine with a TPM 2.0 chip, the workstation's data partition is encrypted with a key sealed to the Secure Boot state. Turning Secure Boot on afterwards counts as a change, so the data partition is reset and the workstation must be enrolled again.

To check it worked, start the workstation and open the setup wizard's **Agent Log & Diagnostics**. The line under the heading says `Secure Boot: On`. `Off` means the firmware did not enforce it on this start; `Off (started in legacy BIOS mode)` means the machine did not start through UEFI.

## 4. Enable the TPM, if the machine has one

Many business desktops and laptops have a TPM chip, sometimes switched off in the firmware. Turn it on (it may be called TPM, PTT on Intel or fTPM on AMD) before installing.

With a TPM 2.0 chip, Lab Kiosk encrypts the small data partition that holds the workstation's enrolment, Wi-Fi passwords and logs, and unlocks it automatically on that machine only. A disk taken out and read elsewhere shows nothing but the public system image. Without a TPM, the partition is not encrypted.

## 5. Install, then set the boot order

Install the operating system from USB first. Then return to the firmware and:

- set the **internal disk as the only boot device**, or, for network-booted workstations, **network boot (PXE) as the only boot device**;
- **disable USB booting**;
- **disable the boot device menu** (often F12), which lets anyone pick another device at start-up.

This is the step that stops someone starting their own system from a USB stick, which would bypass every protection the installed system has.

## 6. Set a firmware password

Set a strong **Supervisor** or **Administrator** password. Without it, anyone can open the firmware setup and undo steps 3 to 5.

Most firmware has two passwords: one for entering setup and one for starting the computer. Set only the **setup** password. A start-up password would stop the machine at a prompt every morning, and a kiosk has to start with nobody at the keyboard.

Record the password somewhere your IT staff can find it. A lost firmware password on a business machine can mean a trip to the manufacturer.

Lab Kiosk also has a password of its own for the boot menu, set by the setup wizard during installation. It does not prompt during a normal start; it is asked for only if someone tries to edit a boot entry or open the boot loader's command line. The firmware password and the boot menu password protect different layers, so set both.

## 7. Let the machine switch itself on

A room of computers is easier to run if nobody has to walk round pressing power buttons. Two firmware settings make that possible, and each matches a feature of the admin console.

**Wake from the real-time clock.** Lab Kiosk's power schedules switch workstations off at the end of the day and, optionally, on again in the morning. Switching on works by setting a wake-up time in the computer's hardware clock just before it shuts down. The firmware must allow it; the setting is often called **Wake on RTC**, **RTC Alarm** or **Resume by Alarm**. A workstation that cannot set its wake-up time reports "Cannot switch itself on" under Errors & Warnings.

**Wake-on-LAN.** The console's **Wake** command switches on a workstation that is off by asking another workstation at the same site, which is on, to send it a Wake-on-LAN signal. The firmware must allow Wake-on-LAN (sometimes **Power On by PCI-E** or **Remote Wake Up**) and the machine needs a wired network adapter.

For both, the machine has to keep power when it is off. A wall socket that is switched off at night, or a power strip on a timer, defeats them.

## 8. Settings worth checking while you are there

- **Power loss behaviour.** "Restore on AC power loss" set to **Power On** brings a room back after a power cut without anyone visiting. Set it to **Last State** if you would rather machines that were off stay off.
- **Sleep.** Lab Kiosk workstations never sleep: the power button powers off cleanly and sleep is disabled in the system. You do not need to change firmware sleep settings for it, but if the firmware has an "energy saving" mode that cuts power to the network card when off, disable it if you want Wake-on-LAN.
- **Date and time.** Check the firmware clock is roughly right. Secure web connections fail on a computer whose clock is far out.

## The checklist

For each machine, before it goes into the room:

1. Firmware updated, if the manufacturer still supplies updates.
2. Boot mode UEFI.
3. Secure Boot on, with the standard keys.
4. TPM on, if present.
5. Operating system installed; internal disk (or network) as the only boot device; USB boot and the boot menu disabled.
6. Setup password set and recorded; no start-up password.
7. Wake on RTC and Wake-on-LAN enabled, if you will use power schedules and the Wake command.
8. Restore on power loss set to your preference; firmware clock correct.

The boot-order and password steps also appear in Lab Kiosk's [Installation Guide](Installation-Guide#step-5--lock-down-the-firmware), and the reasons behind each protection are in [Kiosk Hardening](Kiosk-Hardening#securing-the-boot-chain).

---
title: Using Ventoy to Create a Universal Bootable USB Drive
description: "Install Ventoy on a USB drive, copy multiple ISO files to it and choose an image at boot. Find operating system downloads and verify the images."
date: 2022-12-11
categories: [systems]
tags: [ventoy, windows, linux]
cover: https://images.unsplash.com/photo-1562408590-e32931084e23?auto=format&fit=crop&w=1600&q=85
lightgallery: false
comment: true
---

If you install operating systems regularly, you know the drill: every time you need a different OS, you have to re-flash your USB drive from scratch.

Is there a tool that sets up a bootable USB once and for all? Yes—**Ventoy**, one of the handiest multi-boot USB tools around.

## Download Ventoy

You can grab it from the official site, though if downloads are slow in mainland China, the [Gitee releases page](https://gitee.com/longpanda/Ventoy/releases/) is a faster mirror. Download the archive with `windows` in its filename.

![Download](https://files.seeusercontent.com/2026/12/05/Y1sn/image.avif)

Extract the archive and double-click `Ventoy2Disk.exe` to launch Ventoy.

## Interface Overview

Once opened, Ventoy's main window is clean and simple:

- The menu bar provides configuration options.
- The **Device** dropdown lists connected USB drives. If yours doesn't show up, replug it and click the refresh icon on the right.
- Below that, you'll see the local Ventoy package version alongside the version currently installed on the USB drive. When a new release comes out, click **Update** to upgrade the drive in place.

![Ventoy](https://files.seeusercontent.com/2026/12/05/2yuK/image.avif)

## Getting Started

### Create the Bootable USB Drive

Plug in your USB drive and open Ventoy. On a fresh drive, only the local Ventoy version will appear.

Open the **Option** menu, make sure **Secure Boot Support** is checked, and click **Install**. **Warning: installing Ventoy erases everything on the USB drive, so back up any important files first.**

![Install to USB](https://files.seeusercontent.com/2026/12/05/No8o/image.avif)

If Ventoy is already installed and you're only upgrading to a newer version, clicking **Update** preserves all existing files on the drive.

### Copy OS Images

That's it—your Ventoy drive is ready. Really? **Really, it's that simple.**

Open File Explorer and you'll see a USB volume named `Ventoy`. Simply copy your `.iso` files straight onto the drive. You can drop in Windows 7, Windows 10, Windows 11, WinPE rescue images, and Linux distributions side by side—Ventoy handles them all without re-formatting.

Even better, the drive still works as an ordinary flash drive for music, videos, and documents. It only acts as a bootable installer when you reboot and select it as the boot device.

### Boot from Ventoy

Restart your PC, enter BIOS/UEFI (or the boot menu), and choose the Ventoy USB drive. Ventoy will present a menu listing every ISO on the drive—highlight the one you want with the arrow keys and press Enter to boot.

![Ventoy boot menu](https://www.ventoy.net/static/img/screen/screen_bios2.png)

## Further Reading

### Where to Download Windows ISOs

[NEXT, ITELLYOU (MSDN)](https://next.itellyou.cn/) is a reliable place to find untouched official Microsoft images. Since Windows 7 and Windows 8 are end-of-life, stick to Windows 10 or Windows 11.

![OS list](https://files.seeusercontent.com/2026/12/05/xT2q/image.avif)

Select an OS to view its download links and grab the ISO via BitTorrent. Choosing the **Business Editions** image and selecting Pro during installation gives you the same features as Retail Pro while making volume activation much simpler.

![System download](https://files.seeusercontent.com/2026/12/05/2bBo/image.avif)

Before copying a freshly downloaded ISO onto your Ventoy drive, it's good practice to verify its checksum first.

### WinPE Rescue Environments

A WinPE environment is a lightweight, bootable Windows image bundled with partitioning, backup, and repair utilities—invaluable if you frequently troubleshoot PCs.

Many third-party PE builds bundle adware, so be careful where you download them. Here are two clean options I've personally used (**use the direct links below rather than clicking random search results, and always verify the domain**):

- [EasyU (优启通)](https://www.upe.net/) — my personal favorite.
- [WePE (微 PE)](https://www.wepe.com.cn/) — another solid choice, though updated less frequently.

By default, EasyU wants to format and write directly to a USB drive. Since we're using Ventoy, we just need an ISO instead: switch to the **Generate ISO** tab, click **Generate ISO**, and copy the resulting `.iso` file onto your Ventoy drive.

![Generate ISO](https://files.seeusercontent.com/2026/12/05/xfB7/image.avif)

### Verifying Image Checksums

Large downloads like OS ISOs usually come with a checksum (MD5, SHA1, or SHA256) so you can confirm the file wasn't corrupted in transit. If an official hash is provided, verify it before installing; if it doesn't match, re-download the file.

On Windows, [fHash](https://apps.microsoft.com/detail/9p4clcrv93dq?hl=zh-cn&gl=TW) from the Microsoft Store makes this effortless: drag and drop the ISO into the window and compare the computed hash against the published one. Matching any one of MD5, SHA1, or SHA256 is enough to confirm integrity.

![fHash](https://store-images.s-microsoft.com/image/apps.16986.14595527768898469.c25b2aed-5c60-4e71-b5d8-67f46c353307.a04087f4-8e50-4e07-bec9-9229b706d158)

### Activating Windows

If you installed the Business Editions image recommended above, you don't need any third-party activator—just two built-in commands.

Search for `cmd` in the Start menu, right-click **Command Prompt**, and choose **Run as administrator**. Then run these two commands one after the other (pressing Enter after each):

```cmd
slmgr /skms kms.03k.org
slmgr /ato
```

![Windows activation](https://files.seeusercontent.com/2026/12/05/c0hW/image.avif)

---
title: Things to Do After Installing Fedora 42
description: "After installing Fedora 42, update the system, set up NVIDIA drivers and tune startup. Customize GNOME with extensions, the WhiteSur theme and a new GRUB theme."
date: 2025-05-31
categories: [systems]
tags: [linux, fedora]
cover: https://images.unsplash.com/photo-1461749280684-dccba630e2f6?auto=format&fit=crop&w=1600&q=85
lightgallery: false
comment: true
---

After installing Fedora 42 Workstation on bare metal or in a virtual machine (make sure to enable third-party repositories during setup), follow this checklist to configure and polish the system. If you're running a different Fedora release, some steps may vary.

## System Configuration

### Passwordless `sudo`

By default, `sudo` prompts for your password. If you'd rather skip password prompts on a personal machine, add a drop-in rule:

```sh
echo "$(whoami) ALL=(ALL) NOPASSWD: ALL" | sudo tee "/etc/sudoers.d/$(whoami)"
```

### Update the System

A fresh install is rarely up to date, so pull the latest packages first:

```sh
sudo dnf -y update
```

Reboot once the update finishes.

### NVIDIA Drivers

If your machine has an NVIDIA GPU, install the proprietary driver package:

```sh
sudo dnf install -y akmod-nvidia
```

Wait a few moments for the kernel module to finish building, verify it with the command below, and then reboot:

```sh
modinfo -F version nvidia
```

### Set the Hostname

```sh
sudo hostnamectl set-hostname myfedora
```

### Speed Up Boot Time

```sh
sudo systemctl disable NetworkManager-wait-online.service
sudo rm /etc/xdg/autostart/org.gnome.Software.desktop
```

## Desktop Customization

### Install GNOME Shell Extensions

First install GNOME Tweaks and the Extensions manager:

```sh
sudo dnf install -y gnome-tweaks gnome-extensions-app
```

Install the GNOME Shell extensions you need from Fedora's repositories:

```sh
sudo dnf install -y gnome-shell-extension-pop-shell xprop
sudo dnf install -y gnome-shell-extension-user-theme
sudo dnf install -y gnome-shell-extension-just-perfection
sudo dnf install -y gnome-shell-extension-dash-to-dock
sudo dnf install -y gnome-shell-extension-blur-my-shell
sudo dnf install -y gnome-shell-extension-caffeine
sudo dnf install -y gnome-shell-extension-drive-menu
```

Some extensions are only available online via GNOME Extensions:

- [Vitals](https://extensions.gnome.org/extension/1460/vitals/) — displays system metrics in the top bar.

Open the Extensions app afterward to enable and fine-tune each extension.

### Window Effects

These extensions can also be installed and enabled via the Extensions app:

- [Burn My Windows](https://extensions.gnome.org/extension/4679/burn-my-windows/) — open/close animations for windows.
- [Compiz Windows Effect](https://extensions.gnome.org/extension/3210/compiz-windows-effect/) — wobbly window movement.
- [Compiz alike magic lamp effect](https://extensions.gnome.org/extension/3740/compiz-alike-magic-lamp-effect/) — genie minimize/unminimize animation.

### Icon Theme

```sh
git clone https://github.com/vinceliuice/Tela-icon-theme --depth=1
cd Tela-icon-theme
./install.sh -a
```

### WhiteSur GTK Theme

Clone and install the theme:

```sh
git clone https://github.com/vinceliuice/WhiteSur-gtk-theme --depth=1
cd WhiteSur-gtk-theme
./install.sh
```

### GRUB 2 Theme

```sh
git clone https://github.com/vinceliuice/grub2-themes --depth=1
cd grub2-themes
sudo ./install.sh -t whitesur -i whitesur
```

### Terminal Shell Setup

Using Zsh:

```sh
sudo dnf install -y zsh
curl -fsSL https://raw.githubusercontent.com/zimfw/install/master/install.zsh | zsh
```

Using Fish:

```sh
sudo dnf install -y fish
```

## Reference

- <https://github.com/devangshekhawat/Fedora-42-Post-Install-Guide?tab=readme-ov-file>

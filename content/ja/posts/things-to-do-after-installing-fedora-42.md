---
title: Fedora 42 をインストールした後にやることリスト
description: "Fedora 42 導入後にシステム更新・NVIDIA ドライバ導入・ホスト名設定・起動高速化を行い、GNOME Shell 拡張機能と WhiteSur テーマ・アイコンでデスクトップをカスタマイズする手順をまとめました。"
date: 2025-05-31
categories: [systems]
tags: [linux, fedora]
cover: https://images.unsplash.com/photo-1461749280684-dccba630e2f6?auto=format&fit=crop&w=1600&q=85
lightgallery: false
comment: true
---

実機または仮想マシンに Fedora 42 Workstation をインストールします（セットアップ時にサードパーティリポジトリを有効にしておきます）。導入が完了したら、以下の手順で初期設定とカスタマイズを進めていきましょう。他のバージョンの Fedora では一部手順が異なる場合があります。

## システム設定

### `sudo` のパスワード入力を省略する

デフォルトでは `sudo` 実行のたびにパスワードを求められます。個人用環境で毎回入力を省きたい場合は次を実行します。

```sh
echo "$(whoami) ALL=(ALL) NOPASSWD: ALL" | sudo tee "/etc/sudoers.d/$(whoami)"
```

### システムを最新に更新する

インストール直後のパッケージは最新ではないため、最初にシステム全体を更新しておきます。

```sh
sudo dnf -y update
```

更新が完了したら一度再起動します。

### NVIDIA ドライバの導入

NVIDIA 製 GPU を搭載している場合はドライバをインストールします。

```sh
sudo dnf install -y akmod-nvidia
```

少し待ってからカーネルモジュールがビルド済みか確認し、その後再起動します。

```sh
modinfo -F version nvidia
```

### ホスト名の設定

```sh
sudo hostnamectl set-hostname myfedora
```

### 起動時間の短縮

```sh
sudo systemctl disable NetworkManager-wait-online.service
sudo rm /etc/xdg/autostart/org.gnome.Software.desktop
```

## デスクトップのカスタマイズ

### GNOME Shell 拡張機能の導入

まず GNOME Tweaks と拡張機能管理アプリをインストールします。

```sh
sudo dnf install -y gnome-tweaks gnome-extensions-app
```

リポジトリからインストールできる GNOME Shell 拡張機能を必要に応じて入れます。

```sh
sudo dnf install -y gnome-shell-extension-pop-shell xprop
sudo dnf install -y gnome-shell-extension-user-theme
sudo dnf install -y gnome-shell-extension-just-perfection
sudo dnf install -y gnome-shell-extension-dash-to-dock
sudo dnf install -y gnome-shell-extension-blur-my-shell
sudo dnf install -y gnome-shell-extension-caffeine
sudo dnf install -y gnome-shell-extension-drive-menu
```

オンラインでのみ提供されている拡張機能もあります。

- [Vitals](https://extensions.gnome.org/extension/1460/vitals/)：トップバーにシステム情報を表示する拡張機能

導入後は「拡張機能」アプリから各項目を有効化し、好みに合わせて調整します。

### ウィンドウエフェクト

以下の拡張機能も同様に「拡張機能」アプリで有効化できます。

- [Burn My Windows - GNOME Shell Extensions](https://extensions.gnome.org/extension/4679/burn-my-windows/)：ウィンドウ開閉時のエフェクト
- [compiz-windows-effect](https://extensions.gnome.org/extension/3210/compiz-windows-effect/)：ウィンドウ移動時のぷるぷるエフェクト
- [compiz-alike-magic-lamp-effect](https://extensions.gnome.org/extension/3740/compiz-alike-magic-lamp-effect/)：最小化・復元時の魔法のランプ風エフェクト

### アイコンテーマの導入

```sh
git clone https://github.com/vinceliuice/Tela-icon-theme --depth=1
cd Tela-icon-theme
./install.sh -a
```

### WhiteSur GTK テーマ

クローンしてインストールします。

```sh
git clone https://github.com/vinceliuice/WhiteSur-gtk-theme --depth=1
cd WhiteSur-gtk-theme
./install.sh
```

### GRUB 2 テーマ

```sh
git clone https://github.com/vinceliuice/grub2-themes --depth=1
cd grub2-themes
sudo ./install.sh -t whitesur -i whitesur
```

### ターミナルシェルの設定

Zsh を使う場合：

```sh
sudo dnf install -y zsh
curl -fsSL https://raw.githubusercontent.com/zimfw/install/master/install.zsh | zsh
```

Fish を使う場合：

```sh
sudo dnf install -y fish
```

## 参考

- <https://github.com/devangshekhawat/Fedora-42-Post-Install-Guide?tab=readme-ov-file>

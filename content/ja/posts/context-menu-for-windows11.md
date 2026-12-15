---
title: ContextMenuForWindows11 で右クリックメニューをカスタマイズする
description: "Windows 11 の新しい右クリックメニューを残したまま、毎回「その他のオプションを表示」を押さずに済ませたいときに。ContextMenuForWindows11 で任意のアプリ項目を追加する手順を紹介します。"
date: 2025-06-04
categories: [systems]
tags: [windows, customization]
cover: https://images.unsplash.com/photo-1546624206-4f74d06601a2?auto=format&fit=crop&w=1600&q=85
lightgallery: false
comment: true
---

Windows 11 でよく不満の声が上がるポイントのひとつが、よく使う項目を「その他のオプションを表示」の奥へ隠してしまった新しい右クリックメニューです。クラシックメニューに戻す人も多いですが、新メニューの見た目は気に入っていて、必要な項目だけ直接追加したいという人もいるはずです。そんなときに便利なのが [ContextMenuForWindows11](https://github.com/ikas-mc/ContextMenuForWindows11) で、Windows 11 の新しい右クリックメニューへ自由に項目を追加できます。

## 📥 インストール

一番簡単なのは Microsoft Store からのインストールですが、ストア版は有料です。無料で使いたい場合は [GitHub リリース版](https://github.com/ikas-mc/ContextMenuForWindows11/releases) をダウンロードします。

GitHub 版をインストールする前に証明書のインポートが必要です。証明書ファイルを開き、「証明書のインストール ➡️ ローカルコンピューター ➡️ 証明書をすべて次のストアに配置する ➡️ 信頼されたユーザー」の順に選んで完了します。

その後、`.appx` パッケージをインストールします。依存パッケージの不足が表示された場合は、案内に従って追加インストールしてください。

## 🖱️ 使い方

操作はとてもシンプルです。左側の「＋」ボタンをクリックし、メニュー名・実行ファイルのパス・起動引数・アイコンなどを入力して下の「保存」を押すだけで、Windows 11 の新しい右クリックメニューにカスタム項目が追加されます。

🖼️ ![アプリのスクリーンショット](https://files.seeusercontent.com/2026/12/05/m6tM/20250613125340.avif)

---
title: Ventoy で万能マルチブート USB メモリを作成する
description: "Ventoy を使って 1 本の USB メモリをマルチ OS 起動ドライブに。複数の ISO イメージをそのままコピーし、起動メニューから OS を選んで立ち上げる手順と、イメージ検証・PE ツールの活用法を解説します。"
date: 2022-12-11
categories: [systems]
tags: [ventoy, windows, linux]
cover: https://images.unsplash.com/photo-1562408590-e32931084e23?auto=format&fit=crop&w=1600&q=85
lightgallery: false
comment: true
---

OS をよくインストールする方なら、起動用 USB メモリを何度も作り直す手間はご存じのはずです。別の OS を入れたいたびに USB をフォーマットして焼き直すのは本当に面倒です。

一度作れば繰り返し使い回せるツールはないでしょうか？あります。それが今回紹介するマルチブート USB 作成ツール **Ventoy** です。

## Ventoy のダウンロード

公式サイトからも入手できますが、中国本土などから速度が出ない場合は [Gitee リリースページ](https://gitee.com/longpanda/Ventoy/releases/) が高速です。ファイル名に `windows` が含まれるアーカイブをダウンロードします。

![ダウンロード](https://files.seeusercontent.com/2026/12/05/Y1sn/image.avif)

アーカイブを展開し、`Ventoy2Disk.exe` をダブルクリックして起動します。

## 画面の見方

Ventoy を開くとシンプルなメイン画面が表示されます。

- 上部のメニューバーから各種オプションを設定できます。
- 「デバイス」欄には接続中の USB メモリが一覧表示されます。表示されない場合は抜き差しして右側の更新ボタンを押してみてください。
- 下部にはローカルパッケージの Ventoy バージョンと、USB メモリに導入済みのバージョンが表示されます。新しい版が出たら「アップデート」ボタンでそのまま更新できます。

![Ventoy](https://files.seeusercontent.com/2026/12/05/2yuK/image.avif)

## 使い方

### 起動用 USB の作成

USB メモリを挿して Ventoy を開きます。初回はローカル側のバージョンだけが表示されています。

メニューの *オプション* から *セキュアブート対応* にチェックを入れ、「インストール」をクリックします。**注意：インストール時に USB メモリ内のデータはすべて消去されるため、大切なファイルは事前にバックアップしてください。**

![USB へインストール](https://files.seeusercontent.com/2026/12/05/No8o/image.avif)

すでに Ventoy を導入済みでバージョンアップしたい場合は、「アップデート」を使えば USB 内の既存データを消さずに更新できます。

### OS イメージのコピー

これで Ventoy 起動ドライブの準備は完了です。「え、これだけ？」と思うかもしれませんが、**本当にこれだけです。**

エクスプローラーを開くと `Ventoy` という名前の USB ドライブが見えます。あとは必要な OS の `.iso` ファイルをそのままコピーするだけです。Windows 7 / 10 / 11、WinPE レスキューイメージ、各種 Linux ディストリビューションを同じ USB に入れてもすべて認識します。

さらに、普段は普通の USB メモリとして音楽や動画、書類を一緒に保存しておけます。PC を再起動して USB から起動したときだけブートドライブとして動作します。

### 起動する

PC を再起動して BIOS / UEFI（またはブートメニュー）から Ventoy USB を起動優先に設定すると、USB 内の全 ISO を並べたメニューが表示されます。矢印キーで起動したいイメージを選び、Enter を押すだけです。

![Ventoy ブートメニュー](https://www.ventoy.net/static/img/screen/screen_bios2.png)

## 補足ガイド

### OS イメージの入手先

Windows の純正イメージを探すなら [NEXT, ITELLYOU（MSDN）](https://next.itellyou.cn/) が信頼できます。Windows 7 や 8 はすでにサポート終了しているため、Windows 10 または 11 を選びましょう。

![OS 一覧](https://files.seeusercontent.com/2026/12/05/xT2q/image.avif)

OS をクリックしてダウンロードリンクを表示し、BitTorrent クライアントで取得します。*business エディション* を選んでインストール時に Pro を選択すると、機能はリテール版 Pro と同じままボリュームライセンス認証が扱いやすくなります。

![システムダウンロード](https://files.seeusercontent.com/2026/12/05/2bBo/image.avif)

ダウンロードが終わったら、Ventoy USB へ入れる前にチェックサムを検証しておくと安心です。

### WinPE レスキュー環境

WinPE は軽量な起動用 Windows 環境で、パーティション操作やシステム修復ツールがまとまっています。PC メンテナンスをよく行うなら 1 つ常備しておくと非常に便利です。

サードパーティ製 PE の中には不要なソフトが同梱されたものもあるため、入手元には注意が必要です（**検索結果の広告リンクではなく、以下の公式 URL を直接開いて確認してください**）。

- [EasyU（优启通）](https://www.upe.net/)：私自身も愛用しているおすすめツール
- [WePE（微 PE）](https://www.wepe.com.cn/)：こちらもクリーンで安定（更新はややゆっくりめ）

EasyU はデフォルトで USB 全体をフォーマットして書き込みますが、Ventoy を使うなら「ISO 生成」タブから `.iso` ファイルを書き出し、Ventoy USB へコピーするだけで起動できます。

![ISO 生成](https://files.seeusercontent.com/2026/12/05/xfB7/image.avif)

### イメージのチェックサム検証

OS イメージのような大容量ファイルには、破損がないか確認するためのチェックサム（MD5 / SHA1 / SHA256）が公開されています。公式ハッシュがある場合は、インストール前に一度照合しておくと安全です。一致しない場合は再ダウンロードしてください。

Windows なら Microsoft Store から入手できる [fHash](https://apps.microsoft.com/detail/9p4clcrv93dq?hl=zh-cn&gl=TW) が手軽です。ウィンドウへ ISO ファイルをドラッグ＆ドロップし、算出されたハッシュ値が公式の値と一致すれば問題ありません（MD5・SHA1・SHA256 のいずれか 1 つが一致すれば十分です）。

![fHash](https://store-images.s-microsoft.com/image/apps.16986.14595527768898469.c25b2aed-5c60-4e71-b5d8-67f46c353307.a04087f4-8e50-4e07-bec9-9229b706d158)

### Windows のライセンス認証

上記で紹介した business エディションを入れた場合、サードパーティ製の認証ツールを使わず以下の 2 コマンドだけで認証できます。

スタートメニューで `cmd` を検索し、コマンドプロンプトを**管理者として実行**した上で、次の 2 行を順番に入力して Enter を押します。

```cmd
slmgr /skms kms.03k.org
slmgr /ato
```

![システム認証](https://files.seeusercontent.com/2026/12/05/c0hW/image.avif)

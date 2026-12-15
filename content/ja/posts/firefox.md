---
title: Firefox ブラウザ活用・カスタマイズガイド
description: "Firefox で垂直タブを有効にし、ブックマークや検索結果を常に新しいタブで開く設定を解説。さらにプロファイルフォルダへ Firefox-WinUI テーマを導入して Windows 11 風の半透明デザインに仕上げる手順を紹介します。"
date: 2025-11-19
categories: [tools]
tags: [firefox, browser]
cover: https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=1600&q=85
lightgallery: false
comment: true
---

これまでいろいろなブラウザを渡り歩いてきましたが、巡り巡って結局 Firefox に戻ってきました。理由はとてもシンプルで、「ブックマークを新しいタブで開く」「検索結果を新しいタブで表示する」という 2 つの挙動です。Chrome にも Edge にも標準設定が用意されていないのは意外で、結果的に Firefox が最有力になりました。この記事では、私が普段使っている Firefox の設定と見た目のカスタマイズをまとめます。

## 機能のカスタマイズ

### 垂直タブを有効にする

まず Firefox のツールバーの空き領域を右クリックして「ツールバーをカスタマイズ」を開くと、好みに合わせて UI レイアウトをかなり自由に組み替えられます。

あわせてタブバーを右クリックし、「垂直タブをオンにする」を選ぶのがおすすめです。最近のワイドモニターは横幅に余裕がある一方で、多くの Web サイトは左右に広い余白が残ります。タブを縦方向に並べれば横の余白を有効活用できるうえ、縦の表示領域も広がり、大量のタブを開いたときも目的のページを探しやすくなります。

### ブックマークと検索結果を新しいタブで開く

ページを開くたびに手動で空タブを作る手間が省ける、個人的に手放せない機能です。主流ブラウザでは Firefox と一部の Chromium 派生ブラウザしか標準対応していません。

有効化は簡単です。アドレスバーで `about:config` を開き、以下の 3 項目を検索してすべて `true` に切り替えます。

- `browser.search.openintab`
- `browser.tabs.loadBookmarksInTabs`
- `browser.urlbar.openintab`

## 見た目のカスタマイズ

### Firefox-WinUI テーマ

Firefox の標準デザインはやや素朴ですが、ユーザーテーマで大きく雰囲気を変えられます。私は [Firefox-WinUI](https://github.com/Lockframe/Firefox-WinUI) を使っており、Windows 11 になじむデザインとアクリル半透明エフェクトがかなり気に入っています。

### テーマファイルのコピー

まず Firefox で `about:support` を開き、`Profile Folder`（日本語 UI では「プロファイルフォルダー」）の横にある「フォルダーを開く」をクリックします。

次に `Firefox-WinUI` のテーマアーカイブをダウンロードして展開し、中の `chrome` フォルダと `user.js` ファイルをプロファイルフォルダへコピーします。

### テーマ設定

最後に `about:config` で以下の項目を新規作成または変更します（他にも細かな設定項目があるので、詳しくは `Firefox-WinUI` のリポジトリを参照してください）。

半透明エフェクトを有効にする設定：

- `widget.windows.mica`
- `widget.windows.mica.popups`（`1` または `2` に設定）
- `browser.tabs.allow_transparent_browser`
- `uc.winui.more-acrylic`（ナビゲーションバー・ブックマークバー・選択中タブにアクリル効果を追加）
- `uc.winui.acrylic-animations`（実験的なアクリルアニメーション効果）

すべて設定してブラウザを再起動すれば、洗練された半透明デザインの Firefox が完成します。きっと毎日使いたくなるはずです。

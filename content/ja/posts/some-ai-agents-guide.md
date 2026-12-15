---
title: CLI 系 AI コーディングエージェントの使い方まとめ
description: "GLM Coding Plan と組み合わせて試したコマンドライン AI コーディングエージェントのセットアップ記録。Claude Code・OpenCode・Factory Droid・Crush の導入手順と Claude Code スキルの追加方法を紹介します。"
date: 2026-01-14
categories: [ai]
tags: [ai, agent, workflow]
cover: https://images.unsplash.com/photo-1737644467636-6b0053476bb2?auto=format&fit=crop&w=1600&q=85
lightgallery: false
comment: true
---

最近 AI エージェントの話題がとても盛り上がっているので、自分でもいくつか試してみました。実際に使ったコマンドライン系エージェントの導入・設定手順をまとめておきます。

## 利用モデル

世界的に最も人気なのは Anthropic・Google・OpenAI のモデルですが、中国本土からはアクセスしづらく利用料金も高めです。そこで今回はコストパフォーマンスに優れた智譜 AI の **GLM Coding Plan** を使うことにしました。

## Claude Code

まずは一番人気の **Claude Code**（以下 CC）から。Claude モデル向けに設計されたツールですが、設定を変更することでサードパーティの Anthropic 互換エンドポイントも利用できます。

### インストール

```sh
irm https://claude.ai/install.ps1 | iex
```

インストール後、`claude` コマンドで起動できます。Claude Pro アカウントがあればそのまま使えますが、サードパーティモデルを使う場合は追加設定が必要です。

### 設定

一番手軽なのは智譜 AI の自動設定ヘルパーを使う方法です。次のコマンドを実行して案内に従うだけで完了します。

```sh
npx @z_ai/coding-helper
```

手動で設定する場合は、`$HOME/.claude/settings.json`（なければ新規作成）に以下の内容を記述し、自分の API Key を入力します。

```json
{
  "env": {
    "ANTHROPIC_AUTH_TOKEN": "your-api-key",
    "ANTHROPIC_BASE_URL": "https://open.bigmodel.cn/api/anthropic",
    "API_TIMEOUT_MS": "3000000",
    "CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC": "1"
  }
}
```

設定後、プロジェクトディレクトリへ移動して CC を起動し、ログイン画面が出なければ成功です。なお、智譜のモデルへ切り替えたあとも CC の UI 上は Claude モデル名が表示されますが、実際の推論は GLM モデルで動いています。

### スキルの追加

Claude Code には **Agent Skills** という強力な機能があります。本質的にはモデルへ手順を伝えるプロンプトですが、仕組みがよくできています。以前は複雑な作業を自動化するために複数のエージェントとフローチャートを個別に組む必要があり、手間もトークン消費も膨らみがちでした。

一方、Claude Skills は Markdown 形式の手順書や補助スクリプトとして定義され、モデルが必要なタイミングでオンデマンドに読み込みます。トークンを節約できるうえ、スキル単位で再利用・共有しやすいのが利点です。コミュニティ製のスキル市場も増えており、プラグイン感覚で機能を拡張できます。

CC では内蔵コマンドから簡単にインストールできます。`planning-with-files` を例にすると、CC 上で次の 2 行を実行するだけです。

```sh
/plugin marketplace add OthmanAdi/planning-with-files
/plugin install planning-with-files@planning-with-files
```

その他のスキルは以下のサイトで探せます。サードパーティ製スキルにはセキュリティリスクも伴うため、導入前に中身を確認しておくことをおすすめします。

- [skillsmp](https://skillsmp.com/zh)
- [mcpservers](https://mcpservers.org/claude-skills)

## OpenCode

オープンソースのコーディングエージェントとして人気の **OpenCode** です。

### インストール

```sh
npm i -g opencode-ai
```

使い勝手は Claude Code に近く、デフォルトで無料の `GLM-4.7` モデルを利用できるのが魅力です。まずは気軽に試してみたい場合の有力候補になります。

## Factory Droid

こちらも人気のある CLI エージェントです。

### インストール

```sh
irm https://app.factory.ai/cli/windows | iex
```

### 設定

自動設定：

```sh
npx @z_ai/coding-helper
```

手動設定ファイルは `$HOME/.factory/config.json` に配置します。

```json
{
  "custom_models": [
    {
      "model_display_name": "GLM-4.7 [GLM Coding Plan China]",
      "model": "glm-4.7",
      "base_url": "https://open.bigmodel.cn/api/coding/paas/v4",
      "api_key": "your_api_key",
      "provider": "generic-chat-completion-api",
      "max_tokens": 131072
    }
  ]
}
```

## Crush

### インストール

```sh
npm install -g @charmland/crush
```

### 設定

自動設定：

```sh
npx @z_ai/coding-helper
```

手動設定ファイルは `$HOME/.config/crush/crush.json` に配置します。

```json
{
  "providers": {
    "zai": {
      "id": "zai",
      "name": "ZAI Provider",
      "base_url": "https://open.bigmodel.cn/api/coding/paas/v4",
      "api_key": "your-key"
    }
  }
}
```

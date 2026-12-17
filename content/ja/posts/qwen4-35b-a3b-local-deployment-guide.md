---
title: Qwen4-35B-A3B ローカルデプロイガイド
description: "Windows 11（RTX 4070 Ti SUPER 16GB + 64GB RAM）環境で Seppia エンジンを使い、Qwen4-35B-A3B をローカル構築した記録。ModelScope による高速ダウンロード、UVA メモリ固定（Pinning）のハマりどころ、189.7 tok/s 達成までの実測結果をまとめました。"
date: 2026-12-18T05:30:00+08:00
categories: [ai]
tags: [ai, llm, qwen4, seppia, local-llm]
cover: https://images.unsplash.com/photo-1555618254-84e2cf498b01?auto=format&fit=crop&w=1600&q=85
lightgallery: false
comment: true
---

もともとローカル LLM の構築にはあまり興味がなく、以前 LM Studio や Ollama で 4B クラスの軽量モデルを少し触ったときも、速度・品質ともに物足りなく感じていました。ただ、最近 Alibaba から公開された `Qwen4-35B-A3B` がコミュニティで大きな話題になっており、適切な環境を整えればローカルでも毎秒 200 tokens 前後が出るという報告を見かけました。手元の PC スペックもちょうど条件を満たしていたため、試しに検証してみることにしました。同等の快適さを狙うなら、**VRAM 16 GB 以上の GPU** と **64 GB のシステムメモリ** を用意するのがおすすめです。

## モデル名の意味とアーキテクチャ

`Qwen4-35B-A3B` という名称は次のように読み解けます。

- **Qwen4**：Alibaba の第 4 世代オープンウェイト大規模言語モデルシリーズ。
- **35B**：バックボーン全体の総パラメータ数が約 350 億。
- **A3B（Active 3B）**：スパース MoE（Mixture of Experts）構造を採用しており、1 token 生成あたりに活性化されるパラメータは約 3B〜3.8B のみ。

さらに約 **20.5B の n-gram ルックアップテーブル（Engram / PLE）** を外付けし、ネイティブで **1M コンテキスト** に対応しています。「推論時の活性パラメータを抑えつつ大容量テーブルを外付けする」設計のおかげで、16 GB のコンシューマー向け GPU でもコア層・ホットエキスパート・KV Cache を VRAM に置き、コールドエキスパートと参照テーブルをシステムメモリに逃がして高速に動かせます。

## ハードウェア環境

- **GPU**：NVIDIA GeForce RTX 4070 Ti SUPER（16 GB VRAM、Ada Lovelace / `sm_89`）
- **CPU**：AMD Ryzen 7 9700X（8 コア）
- **メモリ**：64 GB DDR5（OS 認識 63.69 GB）
- **OS・ドライバ**：Windows 11 + NVIDIA ドライバ `621.40` + CUDA 13.3

## インストールと構築手順

推論エンジンには RTX 40 シリーズおよび GGUF 形式への最適化が強力な **Seppia** を選び、モデルのダウンロードには国内から速度制限なしで落とせる **ModelScope（魔搭社区）** を利用しました。

### 1. Seppia エンジンの導入（CUDA 13.4 最適化版）

PowerShell 7 で公式スクリプトを実行します。端末環境によっては `nvidia-smi` を自動検出できず `cu128` へフォールバックすることがあるため、`SEPPIA_CUDA=cu134` を明示しておくのが確実です。

```powershell
$env:SEPPIA_CUDA = 'cu134'
irm https://raw.githubusercontent.com/sfumato-ai/seppia/main/install.ps1 | iex
```

インストール後、新しいターミナルを開いて `seppia doctor` を実行し、GPU が正しく認識されるか確認します。

### 2. ModelScope CLI の導入とモデル取得

`uv` で ModelScope CLI を導入します（実行ファイル `modelscope` は `modelscope-hub` パッケージに含まれています）。

```powershell
uv tool install modelscope-hub
```

後からまとめて削除しやすいよう専用フォルダを作り、**DFlash2 投機的デコード用ドラフトモデル**（0.74 GB）と Unsloth 量子化版 **`UD-IQ4_XS`**（2 分割ファイル合計 29.84 GB）を取得します。

```powershell
New-Item -ItemType Directory -Force -Path C:\Qwen4-35B-A3B | Out-Null

# DFlash2 ドラフトモデルのダウンロード（0.74 GB）
modelscope download --model RadixArk/Qwen4-35B-A3B-Dflash2 --local_dir C:\Qwen4-35B-A3B\DFlash2

# Unsloth UD-IQ4_XS 重みのダウンロード（19.11 GB + 10.73 GB = 29.84 GB）
modelscope download --model unsloth/Qwen4-35B-A3B-GGUF --include "*UD-IQ4_XS*" --local_dir C:\Qwen4-35B-A3B\UD-IQ4_XS

# 任意：画像入力用 Vision プロジェクタ（0.84 GB）
modelscope download --model unsloth/Qwen4-35B-A3B-GGUF --include "mmproj-BF16.gguf" --local_dir C:\Qwen4-35B-A3B\mmproj
```

ModelScope 経由では実測 65〜87 MB/s ほど出ており、約 10 分で一式ダウンロードできました。

#### 任意：検閲解除（Abliterated）版への差し替え

自由な創作やロールプレイ用途で標準モデルの過剰な拒否応答を避けたい場合は、タスク性能の維持率が高い **`SC117/Qwen4-35B-A3B-abliterated-UD-GGUF`**（`UD-IQ4_XS` は同じく `19.11 GB + 10.73 GB = 29.84 GB` で、`DFlash2` と `mmproj-BF16.gguf` をそのまま流用可能）を利用できます。

```powershell
# 方法1：hf CLI でダウンロード
hf download SC117/Qwen4-35B-A3B-abliterated-UD-GGUF --include "UD-IQ4_XS/*.gguf" --local_dir C:\Qwen4-35B-A3B\SC117-UD-IQ4_XS

# 方法2：hf 直結が遅い場合は aria2c で 16 スレッド並列取得（完了後に元のファイル名へリネーム）
aria2c -c -x 16 -s 16 -k 16M --content-disposition=true --dir="C:\Qwen4-35B-A3B\SC117-UD-IQ4_XS" `
  "https://huggingface.co/SC117/Qwen4-35B-A3B-abliterated-UD-GGUF/resolve/main/UD-IQ4_XS/Qwen4-35B-A3B-abliterated-UD-IQ4_XS-00002-of-00002.gguf"
aria2c -c -x 16 -s 16 -k 16M --content-disposition=true --dir="C:\Qwen4-35B-A3B\SC117-UD-IQ4_XS" `
  "https://huggingface.co/SC117/Qwen4-35B-A3B-abliterated-UD-GGUF/resolve/main/UD-IQ4_XS/Qwen4-35B-A3B-abliterated-UD-IQ4_XS-00001-of-00002.gguf"
```

> 検閲解除版を使う際の注意点として、Thinking（思考）モードはオンのままにする必要があります（オフにすると特定プロンプトで拒否が復活します）。また、間接プロンプトインジェクションへの耐性が標準版より大きく低下するため、OpenCode で外部ツールやコード操作を行う場合は標準版、ローカル対話専用なら検閲解除版と使い分けるのが安全です。

### 3. Seppia サービスの起動（Vision 対応）

デスクトップや常駐アプリで既に 2〜3 GB の VRAM が使われているため、`--vram-budget` で上限を抑えつつ `seal4` による KV Cache 圧縮を有効化します。画像入力を有効にする場合は `--vision` で `mmproj-BF16.gguf` を指定します（Vision 有効時は `11gb` 推奨）。

```powershell
seppia serve C:\Qwen4-35B-A3B\UD-IQ4_XS\UD-IQ4_XS\Qwen4-35B-A3B-UD-IQ4_XS-00001-of-00002.gguf `
  --drafter dflash2 `
  --drafter-path C:\Qwen4-35B-A3B\DFlash2 `
  --vision C:\Qwen4-35B-A3B\mmproj\mmproj-BF16.gguf `
  --vram-budget 11gb `
  --ctx 65536 `
  --quant kv=seal4
```

起動すると以下のエンドポイントが立ち上がります。

- Web UI：`http://127.0.0.1:8003`
- OpenAI 互換 API：`http://127.0.0.1:8003/v1`（`/v1/models` で `"input_modalities": ["text", "image"]` が返ります）

### 4. OpenCode への接続

`C:\Users\<ユーザー名>\.config\opencode\opencode.json` の `provider` に `seppia` を追記します。

```json
"seppia": {
  "name": "Seppia Local",
  "npm": "@ai-sdk/openai-compatible",
  "options": {
    "apiKey": "local",
    "baseURL": "http://127.0.0.1:8003/v1"
  },
  "models": {
    "qwen4-35b-a3b": {
      "name": "Qwen4-35B-A3B (Seppia Local)",
      "limit": {
        "context": 65536,
        "output": 16384
      },
      "reasoning": true,
      "temperature": true,
      "tool_call": true,
      "modalities": {
        "input": ["text", "image"],
        "output": ["text"]
      }
    }
  }
}
```

> `modalities.input` に `"image"` を入れておかないと OpenCode 側で画像添付が弾かれます。保存後、OpenCode 上で `/models` から `seppia/qwen4-35b-a3b` を選択すれば利用できます。

## 重要ポイント：メモリへ全量固定するのに必要な空きメモリ量

今回の検証で最も大きかったボトルネックがここです。コールドエキスパートと 10.73 GiB の PLE テーブルを **すべてシステムメモリへ固定（UVA Pinned）** し、SSD 直読みへのフォールバックを防ぐには、起動時点で **最低 32 GB 以上の空き物理メモリ** が必要になります。

Seppia の起動ログから内訳を算出すると次の通りです。

| メモリ消費項目 | 実測サイズ | 備考 |
| --- | --- | --- |
| **MoE コールドエキスパート固定（Pinned Host）** | `16.70 GiB` | 16 GB VRAM に収まらないエキスパート群 |
| **PLE n-gram テーブル（UVA Pinned）** | `10.73 GiB`（`10,986.6 MiB`） | RAM 固定でゼロコピー GPU 参照が可能 |
| **Seppia 安全マージン（Headroom）** | `4.00 GiB`（`4,096.0 MiB`） | OOM 回避のためエンジンが強制確保する余白 |
| **合計最低ライン** | **`31.43 GiB`（推奨 32 GB 以上）** | 下回ると PLE 固定がスキップされる |

起動時の空きメモリが不足していると、ログに以下の警告が出ます。

```text
[info] qwen4: PLE UVA pin skipped (requested 10986.6 MiB exceeds available host RAM 10373.1 MiB (headroom 4096.0 MiB)); using host staging
[info] qwen4: PLE io=direct (10.73 GiB unbuffered SSD, 1569 MiB RAM cache, 21650741 slots)
```

この状態では NVMe SSD 直読みとなり、速度は 90〜135 tok/s 止まりになります。64 GB メモリを積んでいても WSL2 やブラウザ、各種常駐アプリで半分近く消費されていたため、不要なアプリを閉じつつ WSL2 のページキャッシュを解放（`wsl -d docker-desktop -u root sh -c "sync; echo 1 > /proc/sys/vm/drop_caches"`）してから再起動したところ、ようやく RAM 固定に成功しました。

```text
[info] qwen4: PLE io=ram (UVA pinned 10.73 GiB, zero-copy GPU gather)
```

## 実測パフォーマンス比較

同一マシン（RTX 4070 Ti SUPER 16GB + 64GB RAM）で同じプロンプトを投げた際の結果です。

| 動作状態 | VRAM 上限 | PLE 読み込み方式 | コールド初回速度 | ウォーム安定速度 |
| --- | --- | --- | --- | --- |
| **メモリ不足時（最適化前）** | `11gb`（118/256 スロット） | SSD 直読み（`io=direct`） | `91.8 tok/s` | `116.8 tok/s` |
| **全量 RAM 固定（最適化後）** | `12gb`（133/256 スロット） | **RAM ゼロコピー（`UVA pinned`）** | **`155.0 tok/s`** | **`189.7 tok/s`** |

全量 RAM 固定後はウォーム状態で **`189.7 tok/s`**（`1.007` 秒で `192` tokens 生成、1 token あたり `5.27 ms`）を記録し、Web UI 上でハイブリッド投機的デコードと Vision を有効にした状態では最大 **`219.9 tok/s`** に達しました。この状態でもシステムメモリには `15.26 GB` の余裕が残ります。

## 実際に使ってみた感想

半日ほど触ってみた体感としては、用途によって評価がはっきり分かれます。

- **日常的なチャット・ロールプレイ系**：応答が非常に速く、ストレスなく快適に使えます。
- **ローカル Agent 運用（OpenCode など）**：まだ少し厳しさが残ります。MCP やスキルを多数読み込む構成では、巨大なシステムプロンプトの初回プリフィル（Prefill）に時間がかかり、連続ターンでキャッシュが効けば速くなるものの、会話が長引くにつれて再び速度が落ちていきます。数ターンで完結する簡単なコマンド実行向きです。

ローカル環境でのプライバシー重視や検証用途としては十分な実用性がありますが、普段の本格的な作業ではやはり大規模なクラウドモデルの方が快適なので、個人としては面白半分に遊ぶ用途に落ち着きそうです。

最後に標準モデルを削除して `SC117` の検閲解除版も試してみましたが、Thinking モード有効下では拒否応答も出ず、指示した文章を素直に生成してくれたので、興味のある方は試してみる価値があると思います。

![Seppia 上で Vision 有効・219.9 tok/s で動作する Qwen4-35B-A3B の実測画面](https://files.seeusercontent.com/2026/12/17/fYc5/seppia-qwen4-demo.avif)

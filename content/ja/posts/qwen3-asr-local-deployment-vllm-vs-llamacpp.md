---
title: "Qwen3-ASR-0.6B ローカルデプロイ 2 方式（Docker vLLM と llama.cpp の実測比較）"
description: "Qwen3-ASR-0.6B のローカルデプロイ 2 方式（Docker 版 vLLM と Windows ネイティブ llama.cpp GGUF）をまとめた記録。どちらも CPU 版 Silero-VAD (ONNX) 自動分割プロキシと組み合わせ、28 分・36 分・97 分の音声での実測比較データ付きです。"
date: 2026-12-19T04:30:00+08:00
categories: [ai]
tags: [ai, asr, qwen3-asr, vllm, llama-cpp, docker, silero-vad]
lightgallery: false
comment: true
---

以前、Alibaba の FunASR プロジェクトをダウンロードし、ローカルに音声認識（ASR）サービスを構築しようとしたことがあります。当時は中国語の文字起こし精度が高い `Fun-ASR-Nano` モデルを選んだものの、動かしてみると推論速度がとても遅い状態でした。ドキュメントを読み漁り、Python 仮想環境の構築から WSL 側での依存関係入れ直しまでいろいろ試したものの、ビルドエラーで詰まるか精度・速度が振るわないかのどちらかになり、結局そのまま放置していました。

ここ最近、AI が一気に賢くなり、ついには超難問のリーマン予想まで解けるようになりました。そこで以前うまくいかずに寝かせていたネタをいくつか引っ張り出し、AI に改めて調べ直してもらいました。いくつかのアプローチを比較したうえで提案を採用し、もう一度ローカルデプロイに挑戦してみたのが今回の記事です。

## ハードウェア環境

- **GPU**：NVIDIA GeForce RTX 4070 Ti SUPER（16 GB VRAM）
- **CPU**：AMD Ryzen 7 9700X（8 コア）
- **メモリ**：64 GB DDR5
- **OS・ドライバ**：Windows 11 + Docker Desktop + NVIDIA ドライバ `621.40`

## 方式 1：Docker + vLLM でのデプロイ

サービス全体を 2 つのコンテナに分け、独立したディレクトリ（`docker/qwen3-asr`）に配置しています。Dockge で 1 つの独立 Stack としてまとめて管理しやすい構成です。

1. **`qwen3-asr`（推論バックエンド）**：公式の `vllm/vllm-openai:latest`（今回の実測バージョンは `v0.35.0`）をそのまま利用し、`VLLM_USE_MODELSCOPE=true` を有効にして ModelScope から `Qwen/Qwen3-ASR-0.6B` をダウンロードします。起動直後に 16 GB の VRAM を食い尽くさないよう、VRAM 使用率の上限は `0.35`、`--max-model-len` は `4096` に抑えています。
2. **`qwen3-asr-proxy`（自動分割プロキシ）**：`python:3.12-slim` ベースで構築し、`ffmpeg`、`onnxruntime`、そしてわずか `2.1 MB` の `silero_vad.onnx` を同梱しています（完全 CPU 動作、VRAM 消費ゼロ）。
   - 短い音声（`<= 420s`）：バックエンドの vLLM `/v1/audio/transcriptions` へそのまま透過転送し、分割オーバーヘッドをゼロに抑えます。
   - 長い音声（`> 420s`）：CPU 版 Silero-VAD で自然な無音区間を見つけ、目安 `240s`（上限 `360s`）の 16 kHz モノラル WAV に分割してから、`4` 並列でバックエンドへ投げて文字起こしします。最後にオフセットを計算して全文とタイムスタンプを結合して返します。

呼び出し側は音声の長さを気にして事前分割する必要がありません。6 分のクリップでも 30 分の録音でも、1 回のリクエストでタイムスタンプ付きの結果を取得できます。

### Docker Compose の設定

#### `compose.yaml`

```yaml
services:
  qwen3-asr:
    image: vllm/vllm-openai:latest
    container_name: qwen3-asr
    restart: "no"
    ipc: host
    volumes:
      - ./huggingface:/root/.cache/huggingface
      - ./modelscope:/root/.cache/modelscope
    environment:
      - NVIDIA_VISIBLE_DEVICES=all
      - VLLM_USE_MODELSCOPE=true
      - TZ=Asia/Shanghai
    deploy:
      resources:
        reservations:
          devices:
            - driver: nvidia
              count: 1
              capabilities: [gpu]
    command:
      - Qwen/Qwen3-ASR-0.6B
      - --host
      - 0.0.0.0
      - --port
      - "8000"
      - --dtype
      - bfloat16
      - --max-model-len
      - "4096"
      - --gpu-memory-utilization
      - "0.35"
      - --served-model-name
      - qwen3-asr-0.6b

  qwen3-asr-proxy:
    build:
      context: ./proxy
    container_name: qwen3-asr-proxy
    restart: "no"
    ports:
      - "18000:18000"
    depends_on:
      - qwen3-asr
    environment:
      - TZ=Asia/Shanghai
      - VLLM_BASE_URL=http://qwen3-asr:8000
      - DEFAULT_MODEL=qwen3-asr-0.6b
      - MAX_DIRECT_SEC=420
      - CHUNK_TARGET_SEC=240
      - CHUNK_MAX_SEC=360
      - VAD_MODE=silero
      - SILERO_THRESHOLD=0.5
      - SILENCE_NOISE_DB=-35dB
      - SILENCE_MIN_DUR=0.35
      - CONCURRENCY=4
      - REQUEST_TIMEOUT_SEC=600
```

どちらのコンテナも `restart: "no"` にしてあり、使わないときは Stack ごと止めておきます。ホスト側のポートも `18000` に変更しているため、ローカルで `8000` 番ポートを使う他サービスと競合しません。

##### `command` 内の VRAM 調整パラメータについて

`command` で `--max-model-len 4096` と `--gpu-memory-utilization 0.35` を明示しているのは、この PC が普段使いのデスクトップ機だからです。ブラウザや壁紙アプリ、LM Studio などの常駐ソフトだけで普段から `5～7 GB` の VRAM を消費します。vLLM はデフォルトで VRAM の `0.9` を予約しようとするため、制限をかけないと 16 GB の GPU では起動直後に OOM を起こしやすくなります。

**推論専用機や VRAM に余裕がある環境**（24 GB 以上、または GPU を使う他プロセスがほとんどない場合）であれば、`--gpu-memory-utilization` や `--max-model-len` を外して vLLM のデフォルト値のまま動かせます。逆にローカル LLM やゲームと併用する場合は、`--gpu-memory-utilization` を `0.35`（またはそれ以下）に抑えておくほうが安定します。

#### プロキシイメージ `proxy/Dockerfile`

```dockerfile
FROM python:3.12-slim

RUN apt-get update \
    && apt-get install -y --no-install-recommends ffmpeg \
    && rm -rf /var/lib/apt/lists/*

RUN pip install --no-cache-dir fastapi uvicorn python-multipart httpx onnxruntime numpy

WORKDIR /app
COPY silero_vad.onnx /app/silero_vad.onnx
COPY app.py /app/app.py

EXPOSE 18000
CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "18000"]
```

ビルドしたプロキシイメージのサイズは約 `1.05 GB` です。

#### 起動と API 呼び出しの例

```powershell
# サービスを起動
docker compose up -d

# サービスを停止して VRAM を解放
docker compose stop

# OpenAI 互換 API で文字起こしを実行
curl.exe -X POST http://127.0.0.1:18000/v1/audio/transcriptions `
  -F "model=qwen3-asr-0.6b" `
  -F "response_format=verbose_json" `
  -F "file=@sample.mp3"
```

### 速度と VRAM の実測結果

同じ RTX 4070 Ti SUPER 環境で、実際の Bilibili 動画音声（および人工的に 2 倍連結した長時間音声）を処理した実測結果は以下のとおりです。

| 構成 | テスト音声 | 音声長 | ファイルサイズ | 処理モード | 所要時間 | スループット（RTFx） | 分割数 / 文字数 |
| :--- | :--- | :---: | :---: | :--- | :---: | :---: | :---: |
| 公式 `vLLM` 直結 | `BV1LHJ26VEdM`（2080Ti vs 5060） | `404.2s` | `2.31 MB` | 直結 | `1.822s` | **`221.82x`** | 1 / - |
| 公式 `vLLM` + プロキシ | `BV1LHJ26VEdM`（2080Ti vs 5060） | `404.2s` | `2.31 MB` | `direct`（透過） | `1.895s` | **`213.33x`** | 1 / - |
| サードパーティ `lancelrq` `latest-vllm` | `BV1LHJ26VEdM`（2080Ti vs 5060） | `404.2s` | `2.31 MB` | VAD 未発火 | `6.799s` | `59.45x` | 1 / - |
| 公式 `vLLM` + プロキシ | `BV1LHJ26VEdM` 2 倍連結 | `808.5s` | - | `silero_onnx` | `4.881s` | **`165.63x`** | 3 / - |
| 公式 `vLLM` + プロキシ | `BV1PfmXz8E2k`（AI 絶滅実験） | `698.1s`（11m38s） | `3.99 MB` | `silero_onnx` | `4.879s` | **`143.08x`** | 3 / `4,211` |
| 公式 `vLLM` + プロキシ | `BV1WsmozuEZw`（AI 社会実験） | `1665.9s`（27m46s） | `9.53 MB` | `silero_onnx` | `13.002s` | **`128.12x`** | 7 / `8,388` |

実測から分かったポイントです。

- **速度**：6 分超の音声は 2 秒未満で完了します。約 **28 分** の長時間音声でも、Silero-VAD の検出・ffmpeg での分割・4 並列推論・HTTP 転送をすべて含めたエンドツーエンドで **13 秒**（`RTF = 0.0078`）です。
- **VRAM**：`qwen3-asr` Stack を停止すると、`nvidia-smi` 上の VRAM 使用量は `15,384 MiB` から `5,225 MiB` まで下がり、一気に約 **`10,159 MiB`（`9.92 GiB`）** 解放されます。ゲーム前は `docker compose stop` で止め、まとめて文字起こしするときだけ起動する運用が便利です（コールドスタートは約 30 秒〜1 分）。
- **認識精度**：中国語の区切りや句読点、よくある英単語（`NVIDIA`、`DLSS`、`Mac`、`GitHub`、`Alex`）は安定しています。一方、`0.6B` モデルのため珍しい外国語の人名や新しいモデル名では音訳がぶれることがあり、数字も漢数字とアラビア数字がときどき混在します。LLM に動画内容を要約させる用途なら十分実用的です。

### 小括

AI が提案してくれたこの構成は確かに実用的で、速度も申し分なく、当初はここで記事を締めるつもりでした。ただ、ふと「かなり大きなイメージを落とした気がする」と思い出して確認してみたところ、`vLLM` イメージ単体で `36.4 GB` も使っていました。モデル本体は約 `1 GB` なのに、実行環境だけで 30 GB 超を背負うのはさすがに本末転倒です。そこで AI にもう一度相談し、より軽量な別方式を調べてもらいました。

## 方式 2：Windows ネイティブ `llama.cpp` でのデプロイ

Docker 版は速い反面、ディスク消費が大きいのが難点です。そこで `llama.cpp`（CUDA 版 `llama-server.exe`）から GGUF 量子化モデルを直接動かす方法も試してみました。

```powershell
llama-server.exe `
  -m Qwen3-ASR-0.6B-Q8_0.gguf `
  --mmproj mmproj-Qwen3-ASR-0.6B-BF16.gguf `
  --host 127.0.0.1 --port 18080 `
  -ngl 99 -c 24576 -np 4 -fa on
```

同じマシンで 2 方式を比較した実測データは以下のとおりです（どちらも `http://127.0.0.1:18000/v1/audio/transcriptions` 経由、`silero_onnx`、4 並列）。

| テスト音声 | Docker `vLLM` + `Silero-VAD` | Windows ネイティブ `llama.cpp` + `Silero-VAD` | 比較メモ |
| :--- | :---: | :---: | :--- |
| **`27 分 46 秒`**（`9.53 MB`、`7` 分割） | **`13.00s`**（`128.12x`） | `24.55s`（`67.86x`） | Docker が `1.89x` 高速 |
| **`36 分 22 秒`**（`12.49 MB`、`9` 分割） | **`11.76s`**（`185.55x`） | `32.70s`（`66.73x`） | Docker が `2.78x` 高速 |
| **`97 分 22 秒`**（`33.43 MB`、`25` 分割） | **`34.94s`**（`167.23x`） | `86.55s`（`67.50x`） | Docker が `2.48x` 高速 |
| **36 分 + 97 分 純文字起こし合計**（`133 分 44 秒`） | **`46.70s`**（平均 `171.8x`） | `119.25s`（平均 `67.3x`） | Docker が `2.55x` 高速 |
| **36 分 + 97 分 コールドスタート込み合計**（`133 分 44 秒`） | **`113.10s`** | `123.51s` | 約 `115 分` で損益分岐 |
| コールドスタート時間 | `28～66.40s`（長時間検証回 `66.40s`） | **`4.01～4.26s`**（長時間検証回 `4.26s`） | `llama.cpp` が約 `15.6x` 高速 |
| 推論ピーク VRAM 増分 | `+7.51～9.92 GiB`（ピーク `15,072 MiB`） | **`+4.35～4.41 GiB`**（ピーク `11,883 MiB`） | `llama.cpp` が約 `3.1 GiB` 省メモリ |
| 実測ディスク使用量 | 約 `39.25 GB`（イメージ `36.4 GB` + プロキシ `1.05 GB` + キャッシュ `1.80 GB`） | **`~1.24 GB`**（モデル `1,128.5 MB` + `.venv` 込みディレクトリ `112.1 MB`） | `llama.cpp` が約 `38 GB` 節約 |

ここが一番悩ましいところです。`vLLM` は圧倒的に速いものの、約 `1 GB` のモデルのために `36.4 GB` のイメージを抱える必要があります。一方、`llama.cpp` は圧倒的に軽く実用十分な速度は出るものの、`vLLM` と比べると明確な差があります。1 時間超の長い動画になると純粋な文字起こしだけで数十秒余計にかかり、動画が長いほど速く終わらせたい気持ちが強くなります。そのため、現状はこの 2 方式を両方残しておき、もっと軽くて速い新しいローカル推論環境が出てきたらまた試す予定です。

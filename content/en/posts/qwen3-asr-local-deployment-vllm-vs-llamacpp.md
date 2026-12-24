---
title: "Two Ways to Deploy Qwen3-ASR-0.6B Locally (Docker vLLM vs. llama.cpp Benchmarks)"
description: "Notes on two local deployments of Qwen3-ASR-0.6B: Dockerized vLLM and native Windows llama.cpp GGUF, both paired with a CPU-only Silero-VAD (ONNX) auto-chunking proxy, with real-world benchmarks on 28-, 36-, and 97-minute audio files."
date: 2026-12-19T04:30:00+08:00
categories: [ai]
tags: [ai, asr, qwen3-asr, vllm, llama-cpp, docker, silero-vad]
lightgallery: false
comment: true
---

Some time ago, I downloaded Alibaba's FunASR project to set up a local speech-to-text (ASR) service. I started with `Fun-ASR-Nano`, which has strong Chinese transcription quality, but once I got it running locally the throughput was painfully slow. I dug through docs and tried every fix I could find—from setting up fresh Python virtual environments to reinstalling dependencies inside WSL—only to keep running into build errors or mediocre results. Eventually, I shelved the whole thing.

Recently, AI has gotten dramatically stronger—strong enough to tackle even the Riemann hypothesis. That nudged me to pull out a few old unfinished projects and have AI take another look at them. After comparing several approaches, I went with its recommendation and gave local ASR deployment another try, which brings us to this post.

## Hardware Environment

- **GPU**: NVIDIA GeForce RTX 4070 Ti SUPER (16 GB VRAM)
- **CPU**: AMD Ryzen 7 9700X (8 cores)
- **RAM**: 64 GB DDR5
- **OS & Driver**: Windows 11 + Docker Desktop + NVIDIA Driver `621.40`

## Approach 1: Docker + vLLM Deployment

The service is split into two containers inside a standalone directory (`docker/qwen3-asr`), so it can be managed as an independent Stack in Dockge:

1. **`qwen3-asr` (inference backend)**: Uses the official `vllm/vllm-openai:latest` image (tested on `v0.35.0`) with `VLLM_USE_MODELSCOPE=true` to pull `Qwen/Qwen3-ASR-0.6B` from ModelScope. GPU memory utilization is capped at `0.35` and `--max-model-len` is set to `4096` so it does not grab all 16 GB of VRAM on startup.
2. **`qwen3-asr-proxy` (auto-chunking proxy)**: Built on `python:3.12-slim` with `ffmpeg`, `onnxruntime`, and the `2.1 MB` `silero_vad.onnx` model (CPU-only, zero VRAM overhead).
   - Short audio (`<= 420s`): Passed straight through to vLLM's `/v1/audio/transcriptions` endpoint with zero chunking overhead.
   - Long audio (`> 420s`): CPU-based Silero-VAD finds natural pauses and splits the file into 16 kHz mono WAV chunks targeting `240s` (max `360s`). Chunks are sent to the backend with `4` concurrent requests, then stitched back together with offset-adjusted text and timestamps.

Callers never have to chunk audio themselves—whether you send a 6-minute clip or a half-hour recording, a single request returns the full transcript with timestamps.

### Docker Compose Configuration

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

Both containers use `restart: "no"` so the Stack can simply be stopped when idle. Mapping the host port to `18000` also avoids conflicts with other local services using port `8000`.

##### GPU Memory Tuning Flags in `command`

`command` explicitly sets `--max-model-len 4096` and `--gpu-memory-utilization 0.35` because this is my daily desktop machine. Browsers, wallpaper apps, and background tools like LM Studio already consume `5–7 GB` of VRAM. By default, vLLM tries to pre-allocate `0.9` of total GPU memory, which easily triggers an OOM on startup on a 16 GB card.

On a **dedicated inference box or a GPU with plenty of headroom** (such as 24 GB+ VRAM with nothing else running on the GPU), you can drop `--gpu-memory-utilization` and `--max-model-len` and stick with vLLM's defaults. Conversely, if you also keep local LLMs or games open, capping `--gpu-memory-utilization` at `0.35` (or lower) is much safer.

#### Proxy Image `proxy/Dockerfile`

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

The resulting proxy image is roughly `1.05 GB`.

#### Startup and API Example

```powershell
# Start the service
docker compose up -d

# Stop the service and free VRAM
docker compose stop

# Call the OpenAI-compatible transcription endpoint
curl.exe -X POST http://127.0.0.1:18000/v1/audio/transcriptions `
  -F "model=qwen3-asr-0.6b" `
  -F "response_format=verbose_json" `
  -F "file=@sample.mp3"
```

### Speed and VRAM Benchmarks

Below are the real-world measurements on the same RTX 4070 Ti SUPER rig, using audio tracks from several Bilibili videos (plus one artificially doubled long track):

| Setup | Test Audio | Duration | File Size | Mode | Elapsed | Throughput (RTFx) | Chunks / Chars |
| :--- | :--- | :---: | :---: | :--- | :---: | :---: | :---: |
| Official `vLLM` (direct) | `BV1LHJ26VEdM` (2080Ti vs 5060) | `404.2s` | `2.31 MB` | Direct | `1.822s` | **`221.82x`** | 1 / - |
| Official `vLLM` + proxy | `BV1LHJ26VEdM` (2080Ti vs 5060) | `404.2s` | `2.31 MB` | `direct` (passthrough) | `1.895s` | **`213.33x`** | 1 / - |
| Third-party `lancelrq` `latest-vllm` | `BV1LHJ26VEdM` (2080Ti vs 5060) | `404.2s` | `2.31 MB` | VAD not triggered | `6.799s` | `59.45x` | 1 / - |
| Official `vLLM` + proxy | `BV1LHJ26VEdM` (2x concatenated) | `808.5s` | - | `silero_onnx` | `4.881s` | **`165.63x`** | 3 / - |
| Official `vLLM` + proxy | `BV1PfmXz8E2k` (AI extinction test) | `698.1s` (11m38s) | `3.99 MB` | `silero_onnx` | `4.879s` | **`143.08x`** | 3 / `4,211` |
| Official `vLLM` + proxy | `BV1WsmozuEZw` (AI social experiment) | `1665.9s` (27m46s) | `9.53 MB` | `silero_onnx` | `13.002s` | **`128.12x`** | 7 / `8,388` |

Key takeaways:

- **Speed**: A 6+ minute clip finishes in under 2 seconds. Even an almost **28-minute** recording completes end-to-end in **13 seconds** (`RTF = 0.0078`), including Silero-VAD detection, ffmpeg chunking, 4-way concurrent inference, and HTTP overhead.
- **VRAM**: Stopping the `qwen3-asr` Stack drops `nvidia-smi` memory usage from `15,384 MiB` to `5,225 MiB`, freeing roughly **`10,159 MiB` (`9.92 GiB`)** at once. Stop it before gaming with `docker compose stop`, and spin it back up for batch transcription (cold start takes about 30 to 60 seconds).
- **Transcription quality**: Chinese sentence segmentation, punctuation, and common English terms (`NVIDIA`, `DLSS`, `Mac`, `GitHub`, `Alex`) are all solid. At `0.6B`, uncommon foreign names and newly coined model names still get transliterated awkwardly, and numbers occasionally flip between Chinese and Arabic numerals. For feeding video transcripts to an LLM to summarize, it is more than good enough.

### Summary

The vLLM setup works well and runs fast, and I originally meant to end the article right here. Then I remembered pulling a pretty hefty image—checked disk usage, and sure enough, the `vLLM` image alone took `36.4 GB`. Carrying over 30 GB of runtime just to serve a `~1 GB` model feels lopsided, so I asked AI to research a lighter alternative.

## Approach 2: Native Windows `llama.cpp` Deployment

Disk footprint was the biggest drawback of the Docker approach, so I tested running a GGUF-quantized build directly with `llama.cpp` (CUDA `llama-server.exe`):

```powershell
llama-server.exe `
  -m Qwen3-ASR-0.6B-Q8_0.gguf `
  --mmproj mmproj-Qwen3-ASR-0.6B-BF16.gguf `
  --host 127.0.0.1 --port 18080 `
  -ngl 99 -c 24576 -np 4 -fa on
```

Here is the head-to-head comparison on the same machine (both routed through `http://127.0.0.1:18000/v1/audio/transcriptions` with `silero_onnx` and 4-way concurrency):

| Test Audio | Docker `vLLM` + `Silero-VAD` | Native Windows `llama.cpp` + `Silero-VAD` | Notes |
| :--- | :---: | :---: | :--- |
| **`27m 46s`** (`9.53 MB`, `7` chunks) | **`13.00s`** (`128.12x`) | `24.55s` (`67.86x`) | Docker is `1.89x` faster |
| **`36m 22s`** (`12.49 MB`, `9` chunks) | **`11.76s`** (`185.55x`) | `32.70s` (`66.73x`) | Docker is `2.78x` faster |
| **`97m 22s`** (`33.43 MB`, `25` chunks) | **`34.94s`** (`167.23x`) | `86.55s` (`67.50x`) | Docker is `2.48x` faster |
| **36m + 97m transcription only** (`133m 44s`) | **`46.70s`** (avg `171.8x`) | `119.25s` (avg `67.3x`) | Docker is `2.55x` faster |
| **36m + 97m incl. cold start** (`133m 44s`) | **`113.10s`** | `123.51s` | Break-even at `~115 min` |
| Cold start time | `28–66.40s` (`66.40s` in long run) | **`4.01–4.26s`** (`4.26s` in long run) | `llama.cpp` is `~15.6x` faster |
| Peak VRAM delta | `+7.51–9.92 GiB` (peak `15,072 MiB`) | **`+4.35–4.41 GiB`** (peak `11,883 MiB`) | `llama.cpp` uses `~3.1 GiB` less |
| Disk usage | `~39.25 GB` (image `36.4 GB` + proxy `1.05 GB` + cache `1.80 GB`) | **`~1.24 GB`** (models `1,128.5 MB` + dir incl. `.venv` `112.1 MB`) | `llama.cpp` saves `~38 GB` |

That leaves an awkward trade-off: `vLLM` is the fastest by a wide margin, yet it demands a `36.4 GB` container image for a `~1 GB` model. `llama.cpp` is drastically lighter and still reasonably quick, yet it noticeably trails `vLLM` on throughput. When processing recordings over an hour long, pure transcription adds dozens of extra seconds—and the longer the video, the more I care about getting the transcript fast. For now I am keeping both setups around until something newer, lighter, and faster comes along.

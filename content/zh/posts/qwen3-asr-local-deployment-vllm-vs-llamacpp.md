---
title: "本地两种方法部署 Qwen3-ASR-0.6B（Docker vLLM 与 llama.cpp 实测对比）"
description: "记录本地部署 Qwen3-ASR-0.6B 的两种方案：Docker 版 vLLM 与 Windows 原生 llama.cpp GGUF，均搭配 CPU 版 Silero-VAD (ONNX) 自动切片代理，并附上 28 分钟、36 分钟和 97 分钟音频的实测对比数据。"
date: 2026-12-19T04:30:00+08:00
categories: [ai]
tags: [ai, asr, qwen3-asr, vllm, llama-cpp, docker, silero-vad]
lightgallery: false
comment: true
---

之前我下载了阿里的 FunASR 项目，想在本地部署一套音频转文字（ASR）服务。当时选用的是中文转写效果比较好的 `Fun-ASR-Nano` 模型，但自己部署跑起来之后发现速度非常慢。于是我对着文档到处搜解决方案，从配置 Python 虚拟环境，到切到 WSL 里重新装依赖，前前后后折腾了好几种办法，最后要么卡在编译依赖上，要么效果依然不太理想，干脆就把这个项目放一边了。

最近一段时间，AI 变得越来越强，甚至连最难的黎曼猜想都能攻克了。我干脆把以前折腾过但没搞出来的一些玩意拿出来，让 AI 帮我重新研究一下。对比了几种路线之后，我采纳了它的建议，重新做了一次本地部署尝试，于是就有了这篇文章。

## 硬件环境

- **GPU**：NVIDIA GeForce RTX 4070 Ti SUPER（16 GB VRAM）
- **CPU**：AMD Ryzen 7 9700X（8 核）
- **内存**：64 GB DDR5
- **系统与驱动**：Windows 11 + Docker Desktop + NVIDIA 驱动 `621.40`

## 方案一：Docker + vLLM 部署

整个服务拆成两个容器，放在独立的目录（`docker/qwen3-asr`）里，方便在 Dockge 里当成一个独立 Stack 统一管理：

1. **`qwen3-asr`（推理后端）**：直接拉取官方 `vllm/vllm-openai:latest`（当前实测版本 `v0.35.0`），开启 `VLLM_USE_MODELSCOPE=true` 从魔搭社区下载 `Qwen/Qwen3-ASR-0.6B`。显存占比限制在 `0.35`，`--max-model-len` 设为 `4096`，避免一启动就把 16 GB 显存吃满。
2. **`qwen3-asr-proxy`（自动切片代理）**：基于 `python:3.12-slim` 构建，内置 `ffmpeg`、`onnxruntime` 和只有 `2.1 MB` 的 `silero_vad.onnx`（纯 CPU 运行，零显存占用）。
   - 短音频（`<= 420s`）：直接透传给后端 `vllm` 的 `/v1/audio/transcriptions`，零额外切片开销。
   - 长音频（`> 420s`）：用 CPU 版 Silero-VAD 找自然停顿点，按目标 `240s`（上限 `360s`）切成 16 kHz 单声道 WAV，再以 `4` 路并发发给后端转写，最后按偏移量拼回完整文本和分段时间戳。

这样调用方完全不需要自己切音频，不管丢进去 6 分钟还是半小时的文件，请求一次就能拿回带时间戳的结果。

### Docker Compose 配置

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

这里把两个容器的 `restart` 都设为 `"no"`，平时不转写时直接停掉 Stack。因为宿主端口改成了 `18000`，也不会和本机其他使用 `8000` 端口的服务冲突。

##### 关于 `command` 里的显存调优参数

`command` 中显式指定了 `--max-model-len 4096` 和 `--gpu-memory-utilization 0.35`，主要是因为我这台机器是日常主力桌面机，浏览器、壁纸和 LM Studio 等后台软件平时就会占掉 `5～7 GB` 显存。vLLM 默认会按 `0.9` 的比例预占显存，不加限制的话，在 16 GB 显卡上很容易启动即 OOM。

如果你是**专用推理机或者显存充裕**（比如 24 GB 以上，或者几乎没有其他程序占用 GPU），可以去掉 `--gpu-memory-utilization` 和 `--max-model-len` 这些限制参数，直接沿用 vLLM 的默认值；相反，如果你同时还开着本地大模型或游戏，把 `--gpu-memory-utilization` 压到 `0.35`（甚至更低）会稳很多。

#### 代理镜像 `proxy/Dockerfile`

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

构建出来的代理镜像体量约 `1.05 GB`。

#### 启动与调用示例

```powershell
# 启动服务
docker compose up -d

# 停止服务并释放显存
docker compose stop

# OpenAI 兼容接口调用
curl.exe -X POST http://127.0.0.1:18000/v1/audio/transcriptions `
  -F "model=qwen3-asr-0.6b" `
  -F "response_format=verbose_json" `
  -F "file=@sample.mp3"
```

### 实际速度与显存对比

下面是在同一台 RTX 4070 Ti SUPER 机器上，用几段真实 B 站视频音频（加上一段人工双倍拼接的长音频）跑出来的实测结果：

| 方案 | 测试音频 | 音频时长 | 文件大小 | 处理模式 | 耗时 | 吞吐速度（RTFx） | 切片数 / 字数 |
| :--- | :--- | :---: | :---: | :--- | :---: | :---: | :---: |
| 官方 `vLLM` 直连 | `BV1LHJ26VEdM`（2080Ti vs 5060） | `404.2s` | `2.31 MB` | 直连 | `1.822s` | **`221.82x`** | 1 / - |
| 官方 `vLLM` + 代理 | `BV1LHJ26VEdM`（2080Ti vs 5060） | `404.2s` | `2.31 MB` | `direct`（透传） | `1.895s` | **`213.33x`** | 1 / - |
| 第三方 `lancelrq` `latest-vllm` | `BV1LHJ26VEdM`（2080Ti vs 5060） | `404.2s` | `2.31 MB` | 未触发 VAD | `6.799s` | `59.45x` | 1 / - |
| 官方 `vLLM` + 代理 | `BV1LHJ26VEdM` 双倍拼接 | `808.5s` | - | `silero_onnx` | `4.881s` | **`165.63x`** | 3 / - |
| 官方 `vLLM` + 代理 | `BV1PfmXz8E2k`（AI 灭绝实验） | `698.1s`（11m38s） | `3.99 MB` | `silero_onnx` | `4.879s` | **`143.08x`** | 3 / `4,211` |
| 官方 `vLLM` + 代理 | `BV1WsmozuEZw`（AI 社会实验） | `1665.9s`（27m46s） | `9.53 MB` | `silero_onnx` | `13.002s` | **`128.12x`** | 7 / `8,388` |

几个直观结论：

- **速度**：6 分多钟的音频不到 2 秒就出结果；将近 **28 分钟**的长音频，算上 Silero-VAD 检测、ffmpeg 切片、4 路并发推理和 HTTP 传输，端到端也只要 **13 秒**（`RTF = 0.0078`）。
- **显存**：停止 `qwen3-asr` Stack 后，`nvidia-smi` 显示已用显存从 `15,384 MiB` 回落到 `5,225 MiB`，一次释放约 **`10,159 MiB`（`9.92 GiB`）**。平时打游戏前直接 `docker compose stop`，需要批量转写时再启动（冷启动约半分钟到一分钟）。
- **识别质量**：中文断句、标点和常见英文词（`NVIDIA`、`DLSS`、`Mac`、`GitHub`、`Alex`）都很稳定；不过 `0.6B` 模型对生僻外语人名或新模型名仍有音译跑偏的情况，数字也偶尔会在中文和阿拉伯数字之间混用。用来给大模型做视频内容总结完全够用。

### 小结

AI 给出的这套方案确实可行，速度也够快，原本文章写到这里就准备收尾了。但后来突然想起好像拉取了一个挺大的镜像，查了一下果然如此——光 `vLLM` 镜像就占了 `36.4 GB`。模型本体只有 `1 GB` 左右，为了跑它还要背上一个 30 多 GB 的运行环境，多少有点舍本逐末。所以我又让 AI 帮忙调研了另一种更轻量的方案。

## 方案二：Windows 原生 `llama.cpp` 部署

前一版方案速度很快，最大的问题是磁盘占用太高。于是我又试了一下直接用 `llama.cpp`（CUDA 版 `llama-server.exe`）跑 GGUF 量化模型的方案。

```powershell
llama-server.exe `
  -m Qwen3-ASR-0.6B-Q8_0.gguf `
  --mmproj mmproj-Qwen3-ASR-0.6B-BF16.gguf `
  --host 127.0.0.1 --port 18080 `
  -ngl 99 -c 24576 -np 4 -fa on
```

两套方案在同一台机器上的实测对比如下（均走 `http://127.0.0.1:18000/v1/audio/transcriptions`、`silero_onnx`、4 路并发）：

| 测试音频 | Docker `vLLM` + `Silero-VAD` | Windows 原生 `llama.cpp` + `Silero-VAD` | 对比说明 |
| :--- | :---: | :---: | :--- |
| **`27 分 46 秒`**（`9.53 MB`，`7` 段） | **`13.00s`**（`128.12x`） | `24.55s`（`67.86x`） | Docker 快 `1.89x` |
| **`36 分 22 秒`**（`12.49 MB`，`9` 段） | **`11.76s`**（`185.55x`） | `32.70s`（`66.73x`） | Docker 快 `2.78x` |
| **`97 分 22 秒`**（`33.43 MB`，`25` 段） | **`34.94s`**（`167.23x`） | `86.55s`（`67.50x`） | Docker 快 `2.48x` |
| **36m + 97m 纯转写合计**（`133 分 44 秒`） | **`46.70s`**（均值 `171.8x`） | `119.25s`（均值 `67.3x`） | Docker 快 `2.55x` |
| **36m + 97m 含冷启动合计**（`133 分 44 秒`） | **`113.10s`** | `123.51s` | 约 `115 分钟` 盈亏平衡 |
| 冷启动耗时 | `28～66.40s`（长音频轮 `66.40s`） | **`4.01～4.26s`**（长音频轮 `4.26s`） | `llama.cpp` 快约 `15.6x` |
| 推理峰值显存增量 | `+7.51～9.92 GiB`（峰值 `15,072 MiB`） | **`+4.35～4.41 GiB`**（峰值 `11,883 MiB`） | `llama.cpp` 少约 `3.1 GiB` |
| 实测磁盘占用 | 约 `39.25 GB`（镜像 `36.4 GB` + 代理 `1.05 GB` + 缓存 `1.80 GB`） | **`~1.24 GB`**（模型 `1,128.5 MB` + 目录含 `.venv` `112.1 MB`） | `llama.cpp` 省约 `38 GB` |

这也是目前最尴尬的地方：`vLLM` 速度最快，但体积太大——模型本体只要 `1 GB` 左右，却要为了跑它准备一个 `36.4 GB` 的 `vLLM` 镜像。换成 `llama.cpp` 方案后，体量轻得多，速度也不算慢，但和 `vLLM` 相比仍有明显差距。碰到 1 小时以上的长视频时，纯转写会多等几十秒，而视频越长我越希望越快出结果。所以目前这两套方案就先都留着，等以后有更新、更轻也更快的本地推理方案再折腾。

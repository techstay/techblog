---
title: Qwen4-35B-A3B Local Deployment Guide
description: "Complete setup notes for running Qwen4-35B-A3B locally on Windows 11 (RTX 4070 Ti SUPER 16GB + 64GB RAM) with Seppia, high-speed ModelScope downloads, UVA memory pinning troubleshooting, and achieving 189.7 tok/s."
date: 2026-12-18T05:30:00+08:00
categories: [ai]
tags: [ai, llm, qwen4, seppia, local-llm]
cover: https://images.unsplash.com/photo-1555618254-84e2cf498b01?auto=format&fit=crop&w=1600&q=85
lightgallery: false
comment: true
---

I used to be pretty lukewarm about running LLMs locally—having played around with LM Studio and Ollama a few times before, even tiny 4B models felt sluggish and underwhelming in quality, good for little more than casual small talk. Recently, though, Alibaba's open-weights `Qwen4-35B-A3B` sparked a lot of buzz in the community, with people reporting around 200 tokens/s locally when configured properly. Checking my own specs, my rig happened to hit the sweet spot, so I decided to dive in and see how it performs. If you want a similar experience, aim for at least a **16 GB VRAM GPU** and **64 GB of system RAM** to unlock full speed.

## Model Name & Architecture

Breaking down the name `Qwen4-35B-A3B` is straightforward:

- **Qwen4**: Alibaba's fourth-generation open-weights Qwen model family.
- **35B**: Roughly 35 billion total backbone parameters.
- **A3B (Active 3B)**: A sparse Mixture-of-Experts (MoE) design where only ~3B–3.8B parameters are activated per generated token.

Beyond the 35B backbone, `Qwen4-35B-A3B` attaches a ~**20.5B n-gram lookup table (Engram / PLE)** and supports a native **1M context window**. This "low active parameter count + large external lookup table" layout fits consumer 16 GB GPUs well: VRAM holds core layers, hot experts, and KV Cache, while system RAM handles cold experts and the lookup table.

## Hardware Baseline

- **GPU**: NVIDIA GeForce RTX 4070 Ti SUPER (16 GB VRAM, Ada Lovelace / `sm_89`)
- **CPU**: AMD Ryzen 7 9700X (8 cores)
- **RAM**: 64 GB DDR5 (63.69 GB usable)
- **OS & Drivers**: Windows 11 + NVIDIA Driver `621.40` + CUDA 13.3

## Installation & Setup

I chose **Seppia** as the inference engine for its strong RTX 40-series and GGUF support, paired with **ModelScope** for unthrottled domestic downloads.

### 1. Install Seppia (CUDA 13.4 Build)

Run the official PowerShell installer. Since the script may fail to detect `nvidia-smi` in some terminal environments and fall back to `cu128`, explicitly set `SEPPIA_CUDA=cu134`:

```powershell
$env:SEPPIA_CUDA = 'cu134'
irm https://raw.githubusercontent.com/sfumato-ai/seppia/main/install.ps1 | iex
```

Open a new terminal window afterward and run `seppia doctor` to verify GPU detection.

### 2. Install ModelScope CLI & Download Weights

Install the ModelScope CLI via `uv` (note that the `modelscope` executable lives inside the `modelscope-hub` package):

```powershell
uv tool install modelscope-hub
```

Create a dedicated model directory for easy cleanup later, then pull the **DFlash2 speculative decoding drafter** (0.74 GB) and Unsloth's **`UD-IQ4_XS` quant** (two shards totaling 29.84 GB):

```powershell
New-Item -ItemType Directory -Force -Path C:\Qwen4-35B-A3B | Out-Null

# Download DFlash2 draft model (0.74 GB)
modelscope download --model RadixArk/Qwen4-35B-A3B-Dflash2 --local_dir C:\Qwen4-35B-A3B\DFlash2

# Download Unsloth UD-IQ4_XS weights (19.11 GB + 10.73 GB = 29.84 GB)
modelscope download --model unsloth/Qwen4-35B-A3B-GGUF --include "*UD-IQ4_XS*" --local_dir C:\Qwen4-35B-A3B\UD-IQ4_XS

# Optional: Download vision projector (0.84 GB, required for image input)
modelscope download --model unsloth/Qwen4-35B-A3B-GGUF --include "mmproj-BF16.gguf" --local_dir C:\Qwen4-35B-A3B\mmproj
```

ModelScope nodes averaged 65–87 MB/s, finishing the download in roughly ten minutes.

#### Optional: Switching to an Abliterated (Uncensored) Variant

For unrestricted creative writing, roleplay, or free-form chat where stock safety guardrails can trigger false-positive refusals, **`SC117/Qwen4-35B-A3B-abliterated-UD-GGUF`** offers the best task-capability retention (`UD-IQ4_XS` is also `19.11 GB + 10.73 GB = 29.84 GB` and reuses `DFlash2` and `mmproj-BF16.gguf`):

```powershell
# Option 1: Using hf CLI
hf download SC117/Qwen4-35B-A3B-abliterated-UD-GGUF --include "UD-IQ4_XS/*.gguf" --local-dir C:\Qwen4-35B-A3B\SC117-UD-IQ4_XS

# Option 2: Multi-threaded pull via aria2c (rename files to original names afterward)
aria2c -c -x 16 -s 16 -k 16M --content-disposition=true --dir="C:\Qwen4-35B-A3B\SC117-UD-IQ4_XS" `
  "https://huggingface.co/SC117/Qwen4-35B-A3B-abliterated-UD-GGUF/resolve/main/UD-IQ4_XS/Qwen4-35B-A3B-abliterated-UD-IQ4_XS-00002-of-00002.gguf"
aria2c -c -x 16 -s 16 -k 16M --content-disposition=true --dir="C:\Qwen4-35B-A3B\SC117-UD-IQ4_XS" `
  "https://huggingface.co/SC117/Qwen4-35B-A3B-abliterated-UD-GGUF/resolve/main/UD-IQ4_XS/Qwen4-35B-A3B-abliterated-UD-IQ4_XS-00001-of-00002.gguf"
```

> Two caveats for the abliterated build: keep Thinking mode enabled (disabling thinking causes refusals to resurface on certain prompts), and note that indirect prompt-injection susceptibility is significantly higher than stock—stick to the stock model for coding/agentic tool use, and save the abliterated build for local chat.

### 3. Start Seppia Server (with Vision Enabled)

Because desktop apps already consume ~2–3 GB of VRAM, cap Seppia's VRAM budget and enable `seal4` KV Cache compression. Pass `--vision` pointing to `mmproj-BF16.gguf` for multimodal support (`11gb` VRAM budget is recommended with vision active):

```powershell
seppia serve C:\Qwen4-35B-A3B\UD-IQ4_XS\UD-IQ4_XS\Qwen4-35B-A3B-UD-IQ4_XS-00001-of-00002.gguf `
  --drafter dflash2 `
  --drafter-path C:\Qwen4-35B-A3B\DFlash2 `
  --vision C:\Qwen4-35B-A3B\mmproj\mmproj-BF16.gguf `
  --vram-budget 11gb `
  --ctx 65536 `
  --quant kv=seal4
```

Once ready:
- Web UI: `http://127.0.0.1:8003`
- OpenAI-compatible API: `http://127.0.0.1:8003/v1` (`/v1/models` will report `"input_modalities": ["text", "image"]`)

### 4. Integrate with OpenCode

Add a `seppia` provider to `C:\Users\<username>\.config\opencode\opencode.json`:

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

> Make sure `"image"` is included in `modalities.input`; otherwise OpenCode blocks image attachments. Reload OpenCode and select `seppia/qwen4-35b-a3b` via `/models`.

## The Key Bottleneck: How Much Free RAM Is Needed for Full Pinning?

This was the single biggest performance catch during setup. For Seppia to pin both cold MoE experts and the 10.73 GiB PLE lookup table into system RAM (**UVA Pinned**) instead of falling back to direct SSD reads, you need **at least ~32 GB of free physical RAM** at launch.

The exact breakdown from Seppia's startup logs:

| Memory Component | Measured Size | Notes |
| --- | --- | --- |
| **Cold MoE Experts (Pinned Host)** | `16.70 GiB` | Sparse experts that do not fit in 16 GB VRAM |
| **PLE n-gram Table (UVA Pinned)** | `10.73 GiB` (`10,986.6 MiB`) | Lookup table enabling zero-copy GPU gather |
| **Seppia Safety Headroom** | `4.00 GiB` (`4,096.0 MiB`) | Reserved anti-OOM buffer enforced by the engine |
| **Minimum Free RAM Required** | **`31.43 GiB` (recommend ≥ 32 GB)** | Falling short skips PLE pinning |

If free RAM is below this threshold (e.g., WSL2, browsers, and desktop apps eating memory), the log prints:

```text
[info] qwen4: PLE UVA pin skipped (requested 10986.6 MiB exceeds available host RAM 10373.1 MiB (headroom 4096.0 MiB)); using host staging
[info] qwen4: PLE io=direct (10.73 GiB unbuffered SSD, 1569 MiB RAM cache, 21650741 slots)
```

Direct SSD reads cap generation around 90–135 tok/s. Even with 64 GB total RAM, background apps (WSL2, browsers, multiple AI clients) easily eat nearly half of it. After closing idle apps and dropping WSL2 page cache (`wsl -d docker-desktop -u root sh -c "sync; echo 1 > /proc/sys/vm/drop_caches"`), restarting Seppia finally gave:

```text
[info] qwen4: PLE io=ram (UVA pinned 10.73 GiB, zero-copy GPU gather)
```

## Benchmark Comparison

Measured on the same machine (RTX 4070 Ti SUPER 16GB + 64GB RAM) with the same test prompt:

| State | VRAM Budget | PLE I/O Mode | Cold First-Run | Warm Steady-State |
| --- | --- | --- | --- | --- |
| **RAM-Constrained (Before)** | `11gb` (118/256 slots) | Direct SSD (`io=direct`) | `91.8 tok/s` | `116.8 tok/s` |
| **Full UVA Pinned (After)** | `12gb` (133/256 slots) | **Zero-Copy RAM (`UVA pinned`)** | **`155.0 tok/s`** | **`189.7 tok/s`** |

Once fully pinned in RAM, warm generation reached **`189.7 tok/s`** (`1.007 s` for `192` tokens, `5.27 ms/token`), peaking at **`219.9 tok/s`** in the Web UI with hybrid speculative decoding and vision enabled—while still leaving `15.26 GB` of free system RAM.

## Real-World Impressions

After playing around with it for a while, here is how it feels across different workloads:

- **Casual Chat / Roleplay**: Fast, snappy, and more than capable.
- **Local Agentic Coding (e.g., OpenCode)**: Still feels somewhat limited. With many MCP servers and skills loaded, the massive system prompt makes initial prefill noticeably slow; subsequent turns speed up via prefix caching, but as context grows over many turns, throughput drops again. It works fine for short, few-turn command tasks.

Overall, it has genuine practical value if you care about local privacy or enjoy tinkering with local inference. Personally, I still prefer larger, stronger cloud models for heavy work, and treat local deployment mainly as a fun side experiment.

I also swapped out the stock weights for the `SC117` abliterated build afterward. While I rarely use roleplay frontends, I threw a few creative writing prompts at it—with Thinking enabled, it complied smoothly without refusals and produced solid output. Worth a try if you're curious.

![Seppia running Qwen4-35B-A3B locally at 219.9 tok/s with vision enabled](https://files.seeusercontent.com/2026/12/17/fYc5/seppia-qwen4-demo.avif)

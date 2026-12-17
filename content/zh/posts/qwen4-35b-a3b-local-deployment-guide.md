---
title: Qwen4-35B-A3B 本地部署指南
description: "记录在 Windows 11（RTX 4070 Ti SUPER 16GB + 64GB RAM）上使用 Seppia 引擎本地部署 Qwen4-35B-A3B、通过魔搭社区高速下载权重、内存锁页（UVA Pinned）排坑与实测加速到 189.7 tok/s 的完整过程。"
date: 2026-12-18T05:30:00+08:00
categories: [ai]
tags: [ai, llm, qwen4, seppia, local-llm]
cover: https://images.unsplash.com/photo-1555618254-84e2cf498b01?auto=format&fit=crop&w=1600&q=85
lightgallery: false
comment: true
---

本来我对本地部署模型并不太感冒——以前用 LM Studio 和 Ollama 玩过几次，哪怕是 4B 的小模型，生成速度和实际效果都很一般，也就图个新鲜聊聊天。最近阿里开源的 `Qwen4-35B-A3B` 在社区里讨论度很高，看到不少人实测在合理配置下，本地推理竟然能跑到 200 tokens/s 左右。对照了一下自己的机器配置正好达标，干脆动手折腾一遍。如果你想获得类似的流畅体验，建议至少准备 **16 GB 显存的显卡** 和 **64 GB 系统内存**。

## 模型名称与含义

`Qwen4-35B-A3B` 这个名字拆开来看非常直观：

- **Qwen4**：阿里云通义千问第四代开源大模型系列。
- **35B**：模型主干的总参数量约为 350 亿。
- **A3B（Active 3B）**：表示模型采用稀疏混合专家（MoE，Mixture of Experts）架构，每次推理生成单个 token 时，实际仅激活约 3B～3.8B 参数。

除了 35B 主干外，Qwen4-35B-A3B 还外挂了一张约 **20.5B 的 n-gram 查找表（Engram / PLE）**，并原生支持 **1M 上下文**。这种“低单步激活量 + 外挂大容量查找表”的设计，让 16 GB 消费级显卡也能轻松承载：显卡负责核心层、热专家与 KV Cache，系统内存负责承接冷专家和查找表。

## 硬件环境基线

本机环境如下：

- **GPU**：NVIDIA GeForce RTX 4070 Ti SUPER（16 GB VRAM）
- **CPU**：AMD Ryzen 7 9700X（8 核）
- **内存**：64 GB DDR5
- **系统与驱动**：Windows 11 + NVIDIA 驱动 `621.40` + CUDA 13.3

## 安装与部署步骤

在推理引擎上选择了对 40 系显卡和 GGUF 格式支持极佳的 **Seppia**，模型下载则走国内不限速的 **魔搭社区（ModelScope）**。

### 1. 安装 Seppia 引擎（CUDA 13.4 优化版）

在 PowerShell 7 中运行官方安装脚本。由于脚本在部分终端环境里可能无法自动识别 `nvidia-smi` 而回退到 `cu128`，建议显式指定 `SEPPIA_CUDA=cu134`：

```powershell
$env:SEPPIA_CUDA = 'cu134'
irm https://raw.githubusercontent.com/sfumato-ai/seppia/main/install.ps1 | iex
```

安装完成后重开一个终端窗口，运行 `seppia doctor` 确认能正常识别 GPU。

### 2. 安装魔搭 CLI 并下载模型

使用 `uv` 安装魔搭命令行工具。需要注意可执行文件 `modelscope` 位于 `modelscope-hub` 包中：

```powershell
uv tool install modelscope-hub
```

创建专门的模型目录（方便日后整目录清理），随后分别拉取 **DFlash2 投机解码草稿模型**（0.74 GB）和 Unsloth 量化的 **`UD-IQ4_XS` 权重**（两个分片合计 29.84 GB）：

```powershell
New-Item -ItemType Directory -Force -Path C:\Qwen4-35B-A3B | Out-Null

# 下载 DFlash2 草稿模型（0.74 GB）
modelscope download --model RadixArk/Qwen4-35B-A3B-Dflash2 --local_dir C:\Qwen4-35B-A3B\DFlash2

# 下载 Unsloth UD-IQ4_XS 量化权重（19.11 GB + 10.73 GB = 29.84 GB）
modelscope download --model unsloth/Qwen4-35B-A3B-GGUF --include "*UD-IQ4_XS*" --local_dir C:\Qwen4-35B-A3B\UD-IQ4_XS

# 可选：下载视觉投影模型（0.84 GB，启用图片输入需要）
modelscope download --model unsloth/Qwen4-35B-A3B-GGUF --include "mmproj-BF16.gguf" --local_dir C:\Qwen4-35B-A3B\mmproj
```

魔搭国内节点实测下载速度在 65～87 MB/s 左右，约十分钟即可全部落盘。

#### 可选：改用去甲（破甲）版权重

如果主要用途是本地自由对话、故事创作或角色扮演，原版自带的安全对齐有时会误伤正常请求，可以改用社区实测任务能力保留最稳的去甲版 **`SC117/Qwen4-35B-A3B-abliterated-UD-GGUF`**（`UD-IQ4_XS` 档位同样是 `19.11 GB + 10.73 GB = 29.84 GB`，且能直接复用前面下好的 `DFlash2` 和 `mmproj-BF16.gguf`）：

```powershell
# 方式一：使用 hf CLI 下载
hf download SC117/Qwen4-35B-A3B-abliterated-UD-GGUF --include "UD-IQ4_XS/*.gguf" --local-dir C:\Qwen4-35B-A3B\SC117-UD-IQ4_XS

# 方式二：若 hf 直连较慢，可用 aria2c 16 线程并发拉取（下载后按原文件名重命名即可）
aria2c -c -x 16 -s 16 -k 16M --content-disposition=true --dir="C:\Qwen4-35B-A3B\SC117-UD-IQ4_XS" `
  "https://huggingface.co/SC117/Qwen4-35B-A3B-abliterated-UD-GGUF/resolve/main/UD-IQ4_XS/Qwen4-35B-A3B-abliterated-UD-IQ4_XS-00002-of-00002.gguf"
aria2c -c -x 16 -s 16 -k 16M --content-disposition=true --dir="C:\Qwen4-35B-A3B\SC117-UD-IQ4_XS" `
  "https://huggingface.co/SC117/Qwen4-35B-A3B-abliterated-UD-GGUF/resolve/main/UD-IQ4_XS/Qwen4-35B-A3B-abliterated-UD-IQ4_XS-00001-of-00002.gguf"
```

> 使用去甲版需要注意两点：一是建议保持开启思考模式（关闭思考后部分场景下拒绝机制会复活）；二是去甲版的间接提示词注入风险明显高于原版，因此接 OpenCode 跑代码或外部工具时用原版更稳，纯本地聊天再换去甲版。

### 3. 启动 Seppia 服务（含视觉多模态）

由于桌面和其它常驻应用也会占用约 2～3 GB 显存，启动时需要通过 `--vram-budget` 限制显存上限，并开启 `seal4` KV Cache 压缩给上下文留足空间；如需开启图片理解，加上 `--vision` 指向刚才下载的 `mmproj-BF16.gguf`（开启视觉塔后建议将显存预算设为 `11gb`）：

```powershell
seppia serve C:\Qwen4-35B-A3B\UD-IQ4_XS\UD-IQ4_XS\Qwen4-35B-A3B-UD-IQ4_XS-00001-of-00002.gguf `
  --drafter dflash2 `
  --drafter-path C:\Qwen4-35B-A3B\DFlash2 `
  --vision C:\Qwen4-35B-A3B\mmproj\mmproj-BF16.gguf `
  --vram-budget 11gb `
  --ctx 65536 `
  --quant kv=seal4
```

启动成功后，内置 Web 聊天界面和 OpenAI 兼容接口分别位于：

- Web UI：`http://127.0.0.1:8003`
- API Base URL：`http://127.0.0.1:8003/v1`（此时 `/v1/models` 会返回 `"input_modalities": ["text", "image"]`）

### 4. 接入 OpenCode

在 `C:\Users\<用户名>\.config\opencode\opencode.json` 的 `provider` 中新增 `seppia` 配置：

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

> 一定要加上 `modalities.input` 中的 `"image"`，否则 OpenCode 客户端会拦截图片输入。保存后在 OpenCode 中输入 `/models` 即可切换使用 `seppia/qwen4-35b-a3b`。

## 关键门槛：全量锁进内存需要多少空闲内存？

这是本次部署踩到的最核心性能坑。如果想让 Seppia 把冷专家和 10.73 GiB 的 PLE 查找表**全部锁进系统内存（UVA Pinned）**、避免推理时回退到 SSD 直读，启动前必须保证系统有 **至少 32 GB 以上的空闲物理内存**。

具体构成可以从 Seppia 的启动日志中精确算出来：

| 内存占用项 | 实测大小 | 说明 |
| --- | --- | --- |
| **MoE 冷专家锁页（Pinned Host）** | `16.70 GiB` | 无法放进 16 GB 显存的稀疏专家权重 |
| **PLE n-gram 查找表（UVA Pinned）** | `10.73 GiB`（`10,986.6 MiB`） | 外挂查找表，锁进 RAM 后支持零拷贝 GPU 读取 |
| **Seppia 预留安全余量（Headroom）** | `4.00 GiB`（`4,096.0 MiB`） | 引擎内部强制扣除的防 OOM 缓冲阈值 |
| **合计最低要求** | **`31.43 GiB`（建议 ≥ 32 GB）** | 低于此值会自动跳过 PLE 锁页 |

如果启动时空闲内存不足，日志会出现如下提示：

```text
[info] qwen4: PLE UVA pin skipped (requested 10986.6 MiB exceeds available host RAM 10373.1 MiB (headroom 4096.0 MiB)); using host staging
[info] qwen4: PLE io=direct (10.73 GiB unbuffered SSD, 1569 MiB RAM cache, 21650741 slots)
```

此时查找表只能走 NVMe SSD 直读，生成速度会被卡在 90～135 tok/s。本来以为 64 GB 内存绰绰有余，结果平时后台同时开着 WSL2、浏览器和一堆客户端就已经吃掉近半内存；为了跑满性能，我把占内存的闲置应用关掉一大堆，又清了一遍 WSL2 页缓存，终于在启动日志里看到了全量锁进 RAM 的提示：

```text
[info] qwen4: PLE io=ram (UVA pinned 10.73 GiB, zero-copy GPU gather)
```

## 实测效果对比

以下为同一台机器（RTX 4070 Ti SUPER 16GB + 64GB RAM）在相同测试 Prompt 下的 API 实测对比：

| 运行状态 | 显存预算 | PLE 读取方式 | 冷启动首轮速度 | 热身稳定速度 |
| --- | --- | --- | --- | --- |
| **内存受限（优化前）** | `11gb`（118/256 专家槽） | SSD 直读（`io=direct`） | `91.8 tok/s` | `116.8 tok/s` |
| **全量锁页（优化后）** | `12gb`（133/256 专家槽） | **RAM 零拷贝（`UVA pinned`）** | **`155.0 tok/s`** | **`189.7 tok/s`** |

在全量锁进内存后，热身状态下的生成速度达到 **`189.7 tok/s`**（`1.007` 秒输出 `192` 个 tokens，平均每 token 仅 `5.27 ms`），Web UI 中开启混合投机解码与视觉模块后甚至能跑出 **`219.9 tok/s`** 的峰值表现，同时 64 GB 系统内存仍剩余 `15.26 GB` 可用。

## 实际体验总结

折腾完实测了半天，简单总结一下不同场景的手感：

- **日常对话 / 酒馆聊天**：速度很快，响应跟手，完全可以胜任。
- **本地 Agent 调用（如 OpenCode）**：体验就略显吃力。如果挂载的 MCP 或技能较多，庞大的系统提示词会导致首次 Token 预填充（Prefill）很慢；后续几轮命中前缀缓存后速度能提上来，但随着上下文越叠越长、调用轮次变多，速度又会逐渐掉下去，只适合几轮以内的简单命令执行。

总体而言，对于有强本地隐私需求、或者热衷折腾本地模型的人来说，这套方案已经具备不错的实用价值；不过对我自己而言，主力干活还是更偏爱更大更强的在线旗舰模型，本地部署权当尝鲜玩一玩。

顺带我还把官方原版删掉，换成了前面提到的 `SC117` 破甲版试了一下。平时我不太玩酒馆，只是随便让它写了几段内容，效果确实不错——在开启思考模式下没有触发拒绝，想写的内容也能顺利输出，感兴趣的朋友可以自己拉下来试试。

![Seppia 本地运行 Qwen4-35B-A3B 实测效果（219.9 tok/s，已开启视觉）](https://files.seeusercontent.com/2026/12/17/fYc5/seppia-qwen4-demo.avif)

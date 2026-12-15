---
title: A Guide to Using CLI AI Coding Agents
description: "Follow my setup notes for Claude Code, OpenCode, Factory Droid and Crush, including model configuration with GLM Coding Plan and Claude Code skills."
date: 2026-01-14
categories: [ai]
tags: [ai, agent, workflow]
cover: https://images.unsplash.com/photo-1737644467636-6b0053476bb2?auto=format&fit=crop&w=1600&q=85
lightgallery: false
comment: true
---

AI coding agents have been everywhere lately, so I spent some time trying out several popular CLI agents. Here is a quick setup summary of the ones I've been using.

## Models

Models from Anthropic, Google, and OpenAI remain the most popular worldwide, but accessing them from China can be inconvenient and their pricing adds up quickly. For day-to-day coding, I went with Zhipu AI's **GLM Coding Plan**, which is much more budget-friendly.

## Claude Code

First up is the hottest CLI agent right now: **Claude Code** (CC for short). Although built for Claude models, it can also be configured to run against third-party Anthropic-compatible endpoints with solid results.

### Installation

```sh
irm https://claude.ai/install.ps1 | iex
```

Once installed, run `claude` to launch CC. If you already have a Claude Pro subscription, you can start right away. To point it at a third-party model, a bit of extra configuration is needed.

### Configuration

The easiest route is Zhipu's automated setup helper—run the command below and follow the prompts:

```sh
npx @z_ai/coding-helper
```

Alternatively, configure it manually by editing `$HOME/.claude/settings.json` (creating the file if it doesn't exist) and filling in your own API key:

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

Navigate to your project directory in the terminal and run `claude`. If it opens without asking you to log in, you're all set. Note that even after switching to Zhipu's endpoint, the CC UI still displays Claude model names—under the hood, requests are actually being served by GLM.

### Installing Skills

Claude Code also introduced a powerful feature called **Agent Skills**. At its core, a skill is still structured prompting that guides the model on how to tackle a task, but packaged cleanly. Previously, building complex workflows meant wiring up multiple custom agents and rigid flowcharts—tedious, hard to reuse, and expensive in tokens.

Skills take a lighter approach: they are plain Markdown instructions and helper scripts that the model loads only when needed. That saves tokens and makes capabilities portable across projects. Community skill directories already exist where you can browse and install skills much like browser extensions.

Installing a skill in CC is built right in. Using `planning-with-files` as an example, open CC and run:

```sh
/plugin marketplace add OthmanAdi/planning-with-files
/plugin install planning-with-files@planning-with-files
```

You can discover more community skills on the following sites. Keep in mind that third-party skills can carry security risks, so always inspect what you install:

- [skillsmp](https://skillsmp.com/zh)
- [mcpservers](https://mcpservers.org/claude-skills)

## OpenCode

**OpenCode** is another popular open-source coding agent.

### Installation

```sh
npm i -g opencode-ai
```

Its workflow is very similar to Claude Code. Notably, OpenCode comes with free access to the `GLM-4.7` model out of the box, making it a great zero-friction option if you just want to try out a CLI agent.

## Factory Droid

**Factory Droid** is another widely used CLI coding agent.

### Installation

```sh
irm https://app.factory.ai/cli/windows | iex
```

### Configuration

Automated setup:

```sh
npx @z_ai/coding-helper
```

Manual configuration lives at `$HOME/.factory/config.json`:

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

### Installation

```sh
npm install -g @charmland/crush
```

### Configuration

Automated setup:

```sh
npx @z_ai/coding-helper
```

Manual configuration lives at `$HOME/.config/crush/crush.json`:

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

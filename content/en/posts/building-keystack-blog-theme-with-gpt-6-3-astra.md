---
title: Building the KeyStack Blog Theme with GPT 6.3 Astra
description: "With a free first month of OpenAI Plus, I used GPT 6.3 Astra and Three.js to build KeyStack, a mechanical keyboard Hugo theme for my tech blog—here is how it came together."
date: 2026-12-15
categories: [ai]
tags: [ai, hugo, theme]
cover: https://images.unsplash.com/photo-1626958390898-162d3577f293?auto=format&fit=crop&w=1600&q=85
lightgallery: false
comment: true
---

OpenAI recently released its new flagship model, GPT 6.3 Astra, with noticeable improvements across the board compared to 6.2 Astra. Curious to try it out, I took advantage of a promotion for a free first month of OpenAI Plus. Since Plus usage limits are fairly tight, I rarely dare to crank Astra up to its highest setting and mostly stick to medium for day-to-day work.

## How the Theme Came Together

Not long ago, I used Neon to overhaul my personal lifestyle blog until it finally looked the way I wanted. With Astra in hand, it felt like the right time to give my tech blog the same treatment.

This tech blog has gone through several iterations already. I started out with `vuepress-theme-hope`, which was capable enough but always had a few rough edges I was not quite happy with. Later I moved to Hugo and tried several popular themes, yet none of them really fit what I had in mind. So I decided to let Astra design a new theme from scratch.

The first version was fairly ordinary. Then I casually suggested trying Three.js for the design—and to my surprise, it ran with the idea and built a mechanical-keyboard-inspired Hugo theme powered by Three.js. That immediately caught my eye. From there, I reviewed and refined plenty of visual and interactive details until it took shape as **KeyStack**.

## About KeyStack and This Blog

What you are browsing right now is running on **KeyStack**, a bilingual Hugo theme for technical writing built around a tactile mechanical desk aesthetic:

- **Interactive 3D Mechanical Macropad**: A Three.js 3×3 keypad that you can orbit, explode, and reassemble, with a rotary knob in the top-right corner for switching light/dark modes and accent hues. When WebGL is unavailable, it gracefully falls back to CSS 3D.
- **Tactile Keycaps & Dynamic Lighting**: Physical keycap shadows and press feedback throughout the UI, paired with light/dark themes, live accent hue tuning, and automatic color extraction from article banners.
- **Built for Technical Writing**: List and grid views, in-place category filtering, a sticky table of contents, and a reading progress bar; code blocks with language badges, non-selectable line numbers, auto-folding for long snippets, and fullscreen view; plus out-of-the-box GitHub-style alerts, KaTeX math, Mermaid diagrams, and shortcodes.

> [!TIP]
> Press `Ctrl/Cmd + K`, `/`, or `` ` `` anywhere on the site to open the command palette for instant search, quick navigation, and terminal toys like `/matrix` and `/pipes`.

If you would like to take a closer look at the theme, check out the repository below:

{{< card-link title="KeyStack Theme Repository" url="https://github.com/techstay/hugo-theme-keystack" desc="A bilingual mechanical desktop Hugo theme for technical writing. MIT licensed, with Hugo Module support and one-click deployment." >}}

## Getting Back to Writing

A few years back, I bought a ten-year domain registration with every intention of blogging regularly. Six years later, I had only published nine posts. Now that I finally have a theme I enjoy using—and a bit of help from AI—I plan to pick this tech blog back up and keep writing from here.

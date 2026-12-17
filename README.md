# techstay.tech

[![Hugo](https://img.shields.io/badge/Hugo-FF4088?style=for-the-badge&logo=hugo&logoColor=white)](https://gohugo.io/)
[![Theme: KeyStack](https://img.shields.io/badge/Theme-KeyStack-2563EB?style=for-the-badge)](https://github.com/techstay/hugo-theme-keystack)

Techstay's blog, <https://techstay.tech>

## Development

```sh
npm ci
hugo server
```

## Build

```sh
hugo
```

Output goes to `public/`.

## Notes

- Multilingual site: 简体中文 at `/`, English at `/en/` (config in `hugo.toml`, content in `content/zh` and `content/en`).
- Local and Vercel builds use the same KeyStack release pinned in `go.mod`. Install Go 1.23 or later alongside Hugo. To upgrade, run `hugo mod get github.com/techstay/hugo-theme-keystack@latest` and commit the module files.
- Configure search, comments and article features in `hugo.toml`. Only production builds with credentials should run the index sync.
- Old VuePress URLs (`/posts/foo.html`) redirect to the new paths via Hugo aliases.
- Category covers are set in the term pages under `content/{zh,en}/categories/<term>/_index.md` (`cover`, `banner`). The folder name must match the category exactly as written in post front matter, for example `systems-&-os`. Images live in `assets/img/categories/` and are published at `/img/categories/` as WebP: a 720px card and a 1600px banner for each category.
- To find new cover photos, use the Unsplash helper (ported from the life blog): `uv run scripts/unsplash.py search "keyword" --orientation landscape`. It lists candidates; adding `--no-interactive` downloads the first result to `output/`. The key is read from `scripts/.env` (`UNSPLASH_ACCESS_KEY`). Downscale and convert downloads to WebP before committing them.
- Every post sets `cover` (list card) and `banner` (article header) in its front matter. The files live in `assets/img/posts/<slug>-card.webp` (640px) and `<slug>-banner.webp` (1600px, with a dark gradient at the top so the white title stays readable). The Chinese and English versions of a post share the same files.
- The site-wide header background is `assets/img/banner.webp` (1920px WebP), set with `banner` in `hugo.toml`.

## Image credits

All cover photos come from [Unsplash](https://unsplash.com) and are used under the Unsplash License. Photo IDs link to the source: `https://unsplash.com/photos/<id>`.

| Use | Photo ID | Photographer |
| --- | --- | --- |
| Site banner | `TJjTEJt0iHA` | Dillon Shook |
| Systems & OS / 系统与环境 | `FO7JIlwjOtU` | Alexandre Debiève |
| Tools & Security / 效率与工具 | `2WxnKStKQTs` | Ionela Mat |
| AI & Automation / AI 与自动化 | `nGoCBxiaRO0` | Growtika |
| Programming / 编程与原理 | `XJXWbfSo2f0` | Luca Bravo |
| `firefox` | `JySoEnr-eOg` | Denny Müller |
| `keepassxc` | `cX8kNl8X0Ys` | Sasun Bughdaryan |
| `ventoy` | `Bb_X4JgSqIM` | Brina Blum |
| `context-menu-for-windows11` | `oI6zrBj3nKw` | Caspar Camille Rubin |
| `things-to-do-after-installing-fedora-42` | `MPKQiDpMyqU` | Jake Walker |
| `some-ai-agents-guide` | `rDxP1tF3CmA` | Franck V. |
| `understanding-python-async-in-ten-minutes` | `ieic5Tq8YMk` | Chris Ried |
| `understanding-variance-in-10-minutes` | `aTpgq-1PdrU` | Erwan Hesry |
| `anki-quickstart` | `mHjvJqvj1XE` | Wulan Sari |

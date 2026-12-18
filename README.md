# techstay.tech

[![Hugo](https://img.shields.io/badge/Hugo-FF4088?style=for-the-badge&logo=hugo&logoColor=white)](https://gohugo.io/)
[![Theme: KeyStack](https://img.shields.io/badge/Theme-KeyStack-2563EB?style=for-the-badge)](https://github.com/techstay/hugo-theme-keystack)

Techstay's blog, <https://techstay.tech>

## Development

```powershell
# Start local preview with drafts, LAN binding, and auto-open browser
.\LocalRun.ps1

# Or run Hugo directly
hugo server -D
```

VS Code tasks are configured in `.vscode/tasks.json` (`Serve Drafts`, `Build`, `New Post`, `Update Theme`).

## New Post

```powershell
# Create a Chinese draft in content/zh/posts/<slug>.md (default)
.\NewPost.ps1 my-new-post

# Or specify language (zh / en / ja)
.\NewPost.ps1 my-new-post -Lang en
```

Or run Hugo directly: `hugo new content/zh/posts/<slug>.md`. Default archetype (`archetypes/posts.md`) populates local `+08:00` `date` and `draft: true`.

## Build

```sh
hugo --gc --minify
```

Output goes to `public/`.

## Notes

- Chinese, English and Japanese content lives in `content/zh`, `content/en` and `content/ja`.
- Install Go 1.23+ and Hugo. The pinned KeyStack module builds the site and search indexes. Run `.\UpdateTheme.ps1` to track the latest `main` commit (or pass a release tag such as `.\UpdateTheme.ps1 v1.0.1`).
- Configure site-specific overrides in `hugo.toml`; general defaults and code highlighting live in KeyStack. Vercel resolves the module with `jq` and delegates builds to `$module/scripts/build.mjs`. For a local theme checkout, set `HUGO_MODULE_REPLACEMENTS=github.com/techstay/hugo-theme-keystack->C:/path/to/hugo-theme-keystack` before building. Keep write credentials in production environment variables.
- Set `cover` and `banner` in front matter. Static images under `static/img/` are served at `/img/`.
- To find new cover photos, use the Unsplash helper (ported from the life blog): `uv run scripts/unsplash.py search "keyword" --orientation landscape`. It lists candidates; adding `--no-interactive` downloads the first result to `output/`. The key is read from `scripts/.env` (`UNSPLASH_ACCESS_KEY`). Downscale and convert downloads to WebP before committing them.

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

# AGENTS Rules — techblog

## Blog & Content Guidelines

- **Multilingual Support**: English content is located in `content/en/`, Japanese in `content/ja/`, and Simplified Chinese in `content/zh/`.
- **New Posts**: Use `.\NewPost.ps1 <slug> [-Lang zh|en|ja] [-All]` (or `hugo new content/<lang>/posts/<slug>.md`), which uses `archetypes/posts.md` with accurate local `date` and `draft: true`.
- **Theme**: KeyStack lives in the independent sibling repository `../hugo-theme-keystack`. Site overrides belong in `hugo.toml`.
- **Content Integrity**: When updating or deleting posts, ensure no orphaned links exist in menus, taxonomies, or other articles.

## Build & Deployment Guidelines

- **Hugo Modules without vendoring**: The theme is pulled as a Hugo Module (`go.mod`) without committing `_vendor/`. Vercel's build container ships no Go binary by default, so `vercel.json` installs it via `dnf install -y golang jq` in `installCommand`.
- **Flexible `@main` or tagged theme updates**: Push routine theme changes to `main` in `../hugo-theme-keystack` without requiring a version tag, and create/push a release tag (e.g., `v1.0.0`) whenever changes are verified and ready for a release. In `techblog`, run `.\UpdateTheme.ps1` (defaults to `@main`, or pass a tag/commit ref such as `.\UpdateTheme.ps1 v1.0.0`), then commit the updated `go.mod`/`go.sum`.
- **Local build parity**: `hugo --gc --minify` builds the site; Vercel production builds delegate to the theme's `scripts/build.mjs` resolved via `hugo config mounts`, which builds and runs `sync-algolia.mjs` (a no-op unless `VERCEL_ENV=production` and Algolia credentials are set).

## Version Control & Commit Guidelines

The repository is configured in co-located mode with both Git and **Jujutsu (`jj`)** (`--colocate`). Both `git` and `jj` commands can be used seamlessly.

### General Commit Conventions
- **Commit promptly after meaningful changes**: Always commit meaningful changes once completed and verified (e.g., via `jj describe` and `jj new`), rather than leaving them uncommitted in the working copy; Jujutsu makes squashing, absorbing, or reorganizing commits later effortless.
- Use meaningful one-line messages; for complex updates, use multiple lines to detail changes.
- Prefix commit messages with standard Gitmoji / Conventional Commits (e.g., `✨ feat: ...`, `📝 docs: ...`, `🐛 fix: ...`, `🔥 remove: ...`, `chore: ...`).
- Keep atomic commits: standalone articles, theme updates, and configuration adjustments should have separate commits.
- All code, comments, and commit messages must be in standard English.

### Jujutsu (`jj`) Best Practices
- **Working with changes**:
  - Use `jj describe -m "<emoji> <type>: <message>"` to set or update the description of the current working change (`@`).
  - Use `jj new` to finalize the current change and open a clean working copy for the next task.
- **Incremental updates & absorption**:
  - When making secondary amendments to already committed changes, run `jj absorb` to automatically fold modifications back into their respective historical commits without manual rebasing.
  - To selectively assign files to a specific commit, use `jj squash --into <change-id> <path>`.
- **Syncing & Publishing**:
  - Update local bookmarks and push changes using `jj git push --bookmark main` or standard `git push`.
  - For safe experimentation and undoing mistakes, leverage `jj undo` and `jj op log`.

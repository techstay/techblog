# AGENTS Rules — techblog

## Blog & Content Guidelines

- **Multilingual Support**: English content is located in `content/en/`, Simplified Chinese in `content/zh/`.
- **Theme**: KeyStack lives in the independent sibling repository `../hugo-theme-keystack`. Site overrides belong in `hugo.toml`.
- **Content Integrity**: When updating or deleting posts, ensure no orphaned links exist in menus, taxonomies, or other articles.

## Build & Deployment Guidelines

- **Hugo Modules without vendoring**: The theme is pulled as a Hugo Module (`go.mod`) without committing `_vendor/`. Vercel's build container ships no Go binary by default, so `vercel.json` installs it via `dnf install -y golang && npm ci` in `installCommand`.
- **After any theme release**: tag and push the new version in `../hugo-theme-keystack`, then run `hugo mod get github.com/techstay/hugo-theme-keystack@<tag> && hugo mod tidy` and commit the updated `go.mod`/`go.sum`.
- **Local build parity**: `hugo --gc --minify` is the same command Vercel runs via `scripts/build.sh`; production also runs `scripts/sync-algolia.sh` afterwards, which no-ops unless `VERCEL_ENV=production` and `ALGOLIA_APP_ID` are set.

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

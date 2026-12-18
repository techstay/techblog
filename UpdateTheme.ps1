# Usage: .\UpdateTheme.ps1 [ref]
# Example: .\UpdateTheme.ps1         (defaults to latest `main` commit via Go pseudo-version)
#          .\UpdateTheme.ps1 v1.0.0  (pin a release tag)
#          .\UpdateTheme.ps1 <sha>   (pin a specific commit)
#
# KeyStack tracks `main` by default for routine updates, and optionally uses release tags.
param(
  [string]$Version = 'main'
)

$prevGoProxy = $env:GOPROXY
$env:GOPROXY = 'direct'
try {
  hugo mod get "github.com/techstay/hugo-theme-keystack@$Version"
  if ($LASTEXITCODE -ne 0) {
    throw "hugo mod get failed for ref '$Version'."
  }

  hugo mod tidy
  if ($LASTEXITCODE -ne 0) {
    throw "hugo mod tidy failed."
  }
} finally {
  if ($null -eq $prevGoProxy) {
    Remove-Item Env:GOPROXY -ErrorAction SilentlyContinue
  } else {
    $env:GOPROXY = $prevGoProxy
  }
}

# Usage: .\NewPost.ps1 <slug> [-Lang zh|en|ja] [-All]
# Example: .\NewPost.ps1 my-new-post
#          .\NewPost.ps1 my-new-post -Lang en
#          .\NewPost.ps1 my-new-post -All
param(
  [Parameter(Mandatory = $true, Position = 0)]
  [string]$Slug,

  [ValidateSet('zh', 'en', 'ja')]
  [string]$Lang = 'zh',

  [switch]$All
)

$cleanSlug = ($Slug.Trim() -replace '\.md$', '')
if ([string]::IsNullOrWhiteSpace($cleanSlug)) {
  throw 'Post slug cannot be empty.'
}

$targets = if ($All) { @('zh', 'en', 'ja') } else { @($Lang) }
foreach ($targetLang in $targets) {
  $relPath = "content/$targetLang/posts/$cleanSlug.md"
  hugo new $relPath
  if ($LASTEXITCODE -ne 0) {
    throw "hugo new failed for '$relPath'."
  }
}

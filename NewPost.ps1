# Usage: .\NewPost.ps1 <slug> [-Lang zh|en|ja]
# Example: .\NewPost.ps1 my-new-post
#          .\NewPost.ps1 my-new-post -Lang en
param(
  [Parameter(Mandatory = $true, Position = 0)]
  [string]$Slug,

  [ValidateSet('zh', 'en', 'ja')]
  [string]$Lang = 'zh'
)

$cleanSlug = ($Slug.Trim() -replace '\.md$', '')
if ([string]::IsNullOrWhiteSpace($cleanSlug)) {
  throw 'Post slug cannot be empty.'
}

$relPath = "content/$Lang/posts/$cleanSlug.md"
hugo new $relPath
if ($LASTEXITCODE -ne 0) {
  throw "hugo new failed for '$relPath'."
}

<#
  Builds a clean upload folder (deploy\site) for Netlify Drop or Cloudflare Pages.
  Leaves out git, editor settings, the local server and these tools.
  With -Url, swaps the sample domain for the live address in canonical links,
  social share tags, sitemap.xml and robots.txt (only in the copy, not the source).

  Usage:
    powershell -ExecutionPolicy Bypass -File tools\build-deploy.ps1
    powershell -ExecutionPolicy Bypass -File tools\build-deploy.ps1 -Url https://lumora-dental-demo.netlify.app
#>
param([string]$Url = "")
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$Out  = Join-Path $Root "deploy\site"
$Sample = "https://www.lumoradentalstudio.com"

if ($Url) {
  $Url = $Url.TrimEnd("/")
  if ($Url -notmatch '^https://[a-z0-9.-]+$') { throw "Url must be https:// plus a domain only (got '$Url')" }
}

if (Test-Path $Out) { Remove-Item -Recurse -Force $Out }
New-Item -ItemType Directory -Force $Out | Out-Null

$skip = @('.git', '.claude', 'deploy', 'tools', 'case-study', 'serve.ps1', '.gitignore', 'README.md')
Get-ChildItem -Path $Root -Force | Where-Object { $skip -notcontains $_.Name } |
  ForEach-Object { Copy-Item -Path $_.FullName -Destination $Out -Recurse -Force }

$count = 0
if ($Url) {
  $utf8 = New-Object System.Text.UTF8Encoding($false)
  Get-ChildItem -Path $Out -Recurse -File -Include *.html, *.xml, *.txt | ForEach-Object {
    $text = [System.IO.File]::ReadAllText($_.FullName, $utf8)
    if ($text.Contains($Sample)) {
      $count += ([regex]::Matches($text, [regex]::Escape($Sample))).Count
      [System.IO.File]::WriteAllText($_.FullName, $text.Replace($Sample, $Url), $utf8)
    }
  }
}
$files = (Get-ChildItem -Path $Out -Recurse -File).Count
Write-Host "Built $Out : $files files, $count address replacement(s)."

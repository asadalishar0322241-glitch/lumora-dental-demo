<#
  Replaces the [SITE URL] placeholder in canonical links, social tags, sitemap.xml
  and robots.txt with the live domain. Run once before deploying, on a copy or a
  build folder if you want to keep the placeholders in the source.

  Usage:
    powershell -ExecutionPolicy Bypass -File tools\set-site-url.ps1 -Url https://www.example-clinic.com
    powershell -ExecutionPolicy Bypass -File tools\set-site-url.ps1 -Url https://www.example-clinic.com -Root D:\build -WhatIf
#>
param(
  [Parameter(Mandatory = $true)][string]$Url,
  [string]$Root = "",
  [switch]$WhatIf
)
$ErrorActionPreference = "Stop"
if (-not $Root) { $Root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path) }

$Url = $Url.TrimEnd("/")
if ($Url -notmatch '^https://[a-z0-9.-]+(:\d+)?$') {
  throw "Url must be https:// followed by a domain only, e.g. https://www.example-clinic.com (got '$Url')"
}

$utf8 = New-Object System.Text.UTF8Encoding($false)
$count = 0
Get-ChildItem -Path $Root -Recurse -File -Include *.html, *.xml, *.txt |
  Where-Object { $_.FullName -notmatch '\\(\.claude|tools|node_modules)\\' } |
  ForEach-Object {
    $text = [System.IO.File]::ReadAllText($_.FullName, $utf8)
    if ($text.Contains("[SITE URL]")) {
      $n = ([regex]::Matches($text, [regex]::Escape("[SITE URL]"))).Count
      if ($WhatIf) { Write-Host "Would update $n in $($_.FullName)" }
      else {
        [System.IO.File]::WriteAllText($_.FullName, $text.Replace("[SITE URL]", $Url), $utf8)
        Write-Host "Updated $n in $($_.FullName)"
      }
      $count += $n
    }
  }
Write-Host "$count replacement(s) $(if ($WhatIf) {'found'} else {'made'})."

$ErrorActionPreference = 'Stop'
$AndroidRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$WebSrc = Join-Path (Split-Path -Parent $AndroidRoot) 'u25-football-scout'
$AssetsDst = Join-Path $AndroidRoot 'app\src\main\assets\www'

if (-not (Test-Path $WebSrc)) {
    Write-Error "未找到网页源码目录：$WebSrc"
    exit 1
}

New-Item -ItemType Directory -Path (Join-Path $AssetsDst 'css') -Force | Out-Null
New-Item -ItemType Directory -Path (Join-Path $AssetsDst 'js') -Force | Out-Null

Copy-Item (Join-Path $WebSrc 'index.html') (Join-Path $AssetsDst 'index.html') -Force
Copy-Item (Join-Path $WebSrc 'icon.svg') (Join-Path $AssetsDst 'icon.svg') -Force
Copy-Item (Join-Path $WebSrc 'css\*') (Join-Path $AssetsDst 'css\') -Force
Copy-Item (Join-Path $WebSrc 'js\*') (Join-Path $AssetsDst 'js\') -Force

Write-Host "[OK] 已将最新 PitchPulse U25 网页资源同步至 Android 工程：$AssetsDst" -ForegroundColor Green

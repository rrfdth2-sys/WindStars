# Test only a verified disposable extraction of the local bundle.
param([Parameter(Mandatory=$true)][string]$Unpacked)
$ErrorActionPreference='Stop'
if ($Unpacked -ne 'W41' -and $Unpacked -notmatch '^unpacked-[a-zA-Z0-9_-]{6}$') {throw 'Use fresh package verification folder'}
$proof=Get-Content -LiteralPath 'checks/m02/local-m02-train-ux-20261224/41-package.json' -Encoding UTF8 -Raw | ConvertFrom-Json
if (-not $proof.experimental -or $proof.web.sha256 -ne '75c64c8bab646f1a7f6ecf3ad41f041bcf5d4940eb483f1b5022c98935c598c7') {throw 'Wrong candidate'}
if ($proof.scope -ne 'local private archive verification only' -or $proof.app -ne 'WindStars-R20-D19-Experimental') {throw 'Unexpected package'}
$base=(Resolve-Path -LiteralPath 'evidence/map-p019').Path
if ($Unpacked -eq 'W41') {
 $base=(Resolve-Path -LiteralPath '.').Path
 if (Test-Path -LiteralPath 'W41') {throw 'Use a new disposable extraction'}
 if ((Get-FileHash -LiteralPath $proof.zip.file -Algorithm SHA256).Hash.ToLowerInvariant() -ne '8ba568accb5244595a02d32187f130b11d16d061882abc54f62afd3c8e22af24') {throw 'Unexpected archive'}
 New-Item -ItemType Directory -Path 'W41' | Out-Null
 tar.exe -xf $proof.zip.file -C 'W41'
 if ($LASTEXITCODE -ne 0) {throw 'Unpack failed'}
}
$folder=(Resolve-Path -LiteralPath (Join-Path (Join-Path $base $Unpacked) $proof.app)).Path
if (-not $folder.StartsWith($base+[IO.Path]::DirectorySeparatorChar)) {throw 'Outside evidence folder'}
foreach ($file in @('check-profile','desktop-profile','start-check.log','startup-check.json')) {
 if (Test-Path -LiteralPath (Join-Path $folder $file)) {throw 'Fresh unpacked copy required'}
}
foreach ($file in @('WindStars.exe','Microsoft.Web.WebView2.Core.dll','Microsoft.Web.WebView2.WinForms.dll','WebView2Loader.dll')) {
 if ((Get-FileHash -LiteralPath (Join-Path $folder $file) -Algorithm SHA256).Hash.ToLowerInvariant() -ne $proof.host.$file) {throw 'Pinned WebView2 host changed'}
}
foreach ($line in Get-Content -LiteralPath (Join-Path $folder 'SHA256SUMS.txt') -Encoding UTF8) {
 if ($line -notmatch '^([0-9a-f]{64})  (.+)$') {throw 'Invalid manifest line'}
 $name=$Matches[2]
 $expected=$Matches[1]
 $p=(Resolve-Path -LiteralPath (Join-Path $folder $name)).Path
 if (-not $p.StartsWith($folder+[IO.Path]::DirectorySeparatorChar)) {throw 'Unexpected file'}
 if ((Get-FileHash -LiteralPath $p -Algorithm SHA256).Hash.ToLowerInvariant() -ne $expected) {throw 'Changed package file'}
}
if (Test-Path -LiteralPath '../P0-Performance/checks/p0/work/p0-browser.lock') {throw 'P0 currently testing'}
$exe=Join-Path $folder 'WindStars.exe'
$proc=Start-Process -FilePath $exe -WorkingDirectory $folder -WindowStyle Hidden -ArgumentList '--check' -PassThru
if (-not $proc.WaitForExit(215000)) {
 if (-not $proc.HasExited) {[void]$proc.CloseMainWindow()}
 throw 'Local check timed out'
}
if ($proc.ExitCode -ne 0) {throw ('WebView2 exit '+$proc.ExitCode)}
$check=Join-Path $folder 'startup-check.json'
$info=Get-Content -LiteralPath $check -Raw -Encoding UTF8 | ConvertFrom-Json
if ($info.ready -ne '1' -or $info.error -or -not $info.perf) {throw 'WebView2 failed to enter the world'}
if (Test-Path -LiteralPath (Join-Path $folder 'desktop-profile')) {throw 'Unexpected desktop profile'}
$log=Get-Content -LiteralPath (Join-Path $folder 'start-check.log') -Encoding UTF8
$log | Where-Object {$_ -match 'WEBVIEW_READY|NAVIGATION | READY |PROCESS_FAILED|HOST_ERROR'}
Get-Content -LiteralPath $check -Raw -Encoding UTF8

# Run once in the private P0 workspace on a fresh, verified extraction, never on an existing player profile.
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path -LiteralPath '.').Path
$out = Join-Path $root 'checks/p0/37-preview'
$work = Join-Path $root 'checks/p0/work/37-preview'
$pkg = Get-Content -LiteralPath (Join-Path $out 'archive.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$folder = (Resolve-Path -LiteralPath 'W37/WindStars-P0-37').Path
if ($folder -ne (Join-Path $root 'W37\WindStars-P0-37')) { throw 'Unexpected target' }
function Confirm-PrivateWebFile ([string]$path, [string]$pin) {
  if ((Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash.ToLowerInvariant() -ne $pin) { throw 'Content changed' }
}
if ($pkg.web.sha256 -ne '12a2f4696dfe02a3566dc6b56fcec32708ab666ffbcbe3e5c8698bbd93689897' -or $pkg.stage -ne 'P0-37') {throw 'Wrong entry'}
Confirm-PrivateWebFile 'WindStars-P0-37.zip' $pkg.zip.sha256
$manifest = Join-Path $folder 'SHA256SUMS.txt'
Confirm-PrivateWebFile $manifest $pkg.manifestSHA256
$exe = Join-Path $folder 'WindStars.exe'
Confirm-PrivateWebFile $exe 'ef641f8d144936a3c9b6a06a12fa505fc488f8027f0dd7d10be0d7514b1849ca'
$files = @(Get-ChildItem -LiteralPath $folder -Recurse -Force -File)
if ($files.Count -ne $pkg.allFiles -or $files.Count -ne 112) {throw 'Not a clean extraction'}
$count = 0
foreach ($line in Get-Content -LiteralPath $manifest -Encoding UTF8) {
  if ($line -notmatch '^([0-9a-f]{64})  (.+)$') {throw 'Invalid hash line'}
  $pin = $Matches[1]
  $file = (Resolve-Path -LiteralPath (Join-Path $folder $Matches[2])).Path
  if (-not $file.StartsWith($folder+[IO.Path]::DirectorySeparatorChar)) {throw 'Unexpected file'}
  Confirm-PrivateWebFile $file $pin
  $count++
}
if ($count -ne 111) {throw 'Missing files'}
foreach ($name in @('check-profile','desktop-profile','start-check.log','startup-check.json')) {
  if (Test-Path -LiteralPath (Join-Path $folder $name)) {throw 'This directory has already been used'}
}
foreach ($l in @('../M02-Train-UX/evidence/map-p021/m02-browser.lock','../M03-Exploration-Art/checks/m03-frame-matrices/private/host/checks/p0/work/p0-browser.lock')) {
  if (Test-Path -LiteralPath $l) {throw 'A coordinated test is active'}
}
if (Get-Process -Name WindStars -ErrorAction SilentlyContinue) {throw 'Another game is running'}
$os = Get-CimInstance -ClassName Win32_OperatingSystem -Property FreePhysicalMemory
if ($os.FreePhysicalMemory -lt 2883584) {throw 'Insufficient free memory'}
$lock = Join-Path $root 'checks/p0/work/p0-browser.lock'
$released = Join-Path $work 'host-released.lock'
if (Test-Path -LiteralPath $released) {throw 'Already checked'}
$handle = [IO.File]::Open($lock,[IO.FileMode]::CreateNew,[IO.FileAccess]::Write,[IO.FileShare]::Read)
try {
  $idBytes = [Text.Encoding]::ASCII.GetBytes([string]$PID)
  $handle.Write($idBytes,0,$idBytes.Length)
  $handle.Flush()
  $t = [Diagnostics.Stopwatch]::StartNew()
  $proc = Start-Process -FilePath $exe -WorkingDirectory $folder -WindowStyle Hidden -ArgumentList '--check' -PassThru
  if (-not $proc.WaitForExit(215000)) {
    if (-not $proc.HasExited) {[void]$proc.CloseMainWindow()}
    throw 'Only the check instance timed out'
  }
  $t.Stop()
  if ($proc.ExitCode -ne 0) {throw ('Host failed with '+$proc.ExitCode)}
  $state = Get-Content -LiteralPath (Join-Path $folder 'startup-check.json') -Raw -Encoding UTF8 | ConvertFrom-Json
  $log = Get-Content -LiteralPath (Join-Path $folder 'start-check.log') -Encoding UTF8 -Raw
  if ($state.ready -ne '1' -or $state.error -or -not $state.perf -or -not $state.gpu) {throw 'World not ready'}
  if ($log -match 'PROCESS_FAILED|HOST_ERROR|HOLD_TIMEOUT|Blocked external navigation') {throw 'Host log requires review'}
  if (Test-Path -LiteralPath (Join-Path $folder 'desktop-profile')) {throw 'Non-test profile'}
  $ver = [regex]::Match($log,'WEBVIEW_READY ([\d.]+)').Groups[1].Value
  $seconds = [regex]::Match($log,'\bREADY ([\d.,]+) seconds').Groups[1].Value
  $receipt = [ordered]@{stage='P0-37'; zipSHA256=$pkg.zip.sha256; checkedFiles=$files.Count; web=$pkg.web; mode='WindStars.exe --check'; entry='https://appassets.androidplatform.net/index.html'; os=[Environment]::OSVersion.VersionString; webView2=$ver; exitCode=$proc.ExitCode; readySeconds=$seconds; elapsedMs=$t.ElapsedMilliseconds; state=$state; userProfileCreated=$false; rendererBusyMessages=([regex]::Matches($log,'RENDERER_BUSY')).Count; result='PASS'; interactiveSession='NOT RUN'; webViewFPS='NOT RUN'}
  $json = $receipt | ConvertTo-Json -Depth 6
  [IO.File]::WriteAllText((Join-Path $out 'windows.json'),$json+"`n",[Text.UTF8Encoding]::new($false))
  $json
} finally {
  $handle.Dispose()
  if ((Get-Content -LiteralPath $lock -Raw) -eq [string]$PID) {Move-Item -LiteralPath $lock -Destination $released}
}

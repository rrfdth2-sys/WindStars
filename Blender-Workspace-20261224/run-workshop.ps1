[CmdletBinding()]
param(
    [ValidateSet('Verify','Find','Clips','Batch','NewBatch','StudioCheck','Assemble','Fresh','Continue')]
    [string]$Mode = 'Verify',
    [string]$Name,
    [string]$Clips,
    [string]$Recipe = 'scene-recipes',
    [ValidateSet('jade','indigo')][string]$Palette = 'jade',
    [ValidateRange(1,23)][int]$Pines = 11,
    [ValidateRange(1,20)][int]$Flowers = 15,
    [ValidateRange(1,2147483640)][int]$Seed = 81617,
    [ValidateRange(0.85,1)][double]$LampScale = 0.95,
    [switch]$Cool,
    [string]$Sections
)
$ErrorActionPreference = 'Stop'
$commandLine = @('--max-old-space-size=650','tools/dispatch.mjs',$Mode)
if ($Mode -in 'Find','Clips','NewBatch','Assemble') {
    if ([string]::IsNullOrWhiteSpace($Name)) { throw 'A name or search term is required.' }
    $commandLine += $Name
}
switch ($Mode) {
    'Clips' {
        if ([string]::IsNullOrWhiteSpace($Clips)) { throw 'Supply original clip names as one comma-separated string.' }
        $commandLine += $Clips
    }
    'Batch' { $commandLine += $Recipe }
    'NewBatch' {
        $temperature = if ($Cool) { 'cool' } else { 'warm' }
        $commandLine += @($Palette.ToLowerInvariant(),$Pines,$Flowers,$Seed,$LampScale.ToString([cultureinfo]::InvariantCulture),$temperature)
    }
    'Assemble' {
        if ([string]::IsNullOrWhiteSpace($Sections)) { throw 'Supply a comma-separated list of actual partition keys.' }
        $commandLine += $Sections
    }
}
Push-Location -LiteralPath $PSScriptRoot
try {
    & node @commandLine
    if ($LASTEXITCODE -ne 0) { throw "Workshop stopped with exit code $LASTEXITCODE." }
} finally {
    Pop-Location
}

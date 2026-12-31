$ErrorActionPreference='Stop'
$now=[DateTime]::UtcNow.ToString('yyyy-MM-ddTHH:mm:ssZ')
$os=Get-CimInstance -ClassName Win32_OperatingSystem -Property Caption,Version,BuildNumber,FreePhysicalMemory,TotalVisibleMemorySize
$machine=Get-CimInstance -ClassName Win32_ComputerSystem -Property Manufacturer,Model
$video=@(Get-CimInstance -ClassName Win32_VideoController -Property Name,DriverVersion,CurrentHorizontalResolution,CurrentVerticalResolution,CurrentRefreshRate,Status | Select-Object Name,DriverVersion,CurrentHorizontalResolution,CurrentVerticalResolution,CurrentRefreshRate,Status)
$ac='unknown'
try {Add-Type -AssemblyName System.Windows.Forms;$ac=[string][System.Windows.Forms.SystemInformation]::PowerStatus.PowerLineStatus} catch {}
$online=$null
try {$online=@(Get-CimInstance -Namespace root/wmi -ClassName BatteryStatus -Property PowerOnline | ForEach-Object {[bool]$_.PowerOnline})}catch{}
$idle='unknown';$state='unknown'
try {
 $session=(Get-Process -Id $PID).SessionId
 $cmd=Get-Command -Name quser.exe -CommandType Application
 $u=@(& $cmd.Source 2>$null | Where-Object {$_ -match ('\s'+$session+'\s+')})
 if($u.Count -eq 1 -and $u[0] -match ('\s'+$session+'\s+(\S+)\s+(\S+)\s+')) {
   $state=$Matches[1];$idle=$Matches[2]
 }
} catch {}
$cpu=$null;$gpu=$null;$avail=$null
try {$cpu=[int](Get-CimInstance -ClassName Win32_PerfFormattedData_PerfOS_Processor -Filter "Name='_Total'" -Property PercentProcessorTime).PercentProcessorTime}catch{}
try {$gpu=(Get-CimInstance -ClassName Win32_PerfFormattedData_GPUPerformanceCounters_GPUEngine -Property UtilizationPercentage | Measure-Object -Property UtilizationPercentage -Maximum).Maximum}catch{}
try {$avail=(Get-CimInstance -ClassName Win32_PerfFormattedData_PerfOS_Memory -Property AvailableMBytes).AvailableMBytes} catch{}
[pscustomobject]@{atUtc=$now;os=$os.Caption;build=$os.BuildNumber;make=$machine.Manufacturer;model=$machine.Model;video=$video;availableGiB=[Math]::Round($os.FreePhysicalMemory/1048576,3);availableMiB=$avail;memoryGiB=[Math]::Round($os.TotalVisibleMemorySize/1048576,3);powerLine=$ac;powerOnline=$online;cpuPercent=$cpu;maxGpuEnginePercent=$gpu;sessionState=$state;idleDisplay=$idle} | ConvertTo-Json -Depth 4 -Compress

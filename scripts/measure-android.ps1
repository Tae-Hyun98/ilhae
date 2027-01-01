param([Parameter(Mandatory)][string]$Serial, [ValidateRange(1,10)][int]$Runs=5)
$ErrorActionPreference='Stop'
$pkg='com.workleft.mintday'
function Invoke-DeviceCommand {
  $lines = & adb -s $Serial shell @args
  if ($LASTEXITCODE) { throw "ADB command failed: $args" }
  return ($lines -join "`n")
}
function Read-Number([string]$Body,[string]$Pattern) {
  if ($Body -notmatch $Pattern) { throw "Missing metric $Pattern" }
  return [int]$Matches[1]
}
$info=Invoke-DeviceCommand dumpsys package $pkg
if ($info -notmatch 'versionCode=23\s' -or $info -notmatch 'versionName=0\.22\.0\b') { throw 'Expected installed v0.22.0 (23)' }
$model=Invoke-DeviceCommand getprop ro.product.model
$api=Invoke-DeviceCommand getprop ro.build.version.sdk
$emu=Invoke-DeviceCommand getprop ro.kernel.qemu
# Use only on a dedicated test installation. Each cold start stops the app.
for ($i=1;$i -le $Runs;$i++){
  $start=Invoke-DeviceCommand am start -W -S -n "$pkg/.MainActivity"
  if ($start -notmatch 'Status: ok' -or $start -notmatch 'LaunchState: COLD') { throw $start }
  Start-Sleep 8
  $window=Invoke-DeviceCommand dumpsys activity activities
  if ($window -notmatch '(?m)(?:topResumedActivity|mTopResumedActivity|mResumedActivity|ResumedActivity).*com\.workleft\.mintday/') { throw "Activity not foreground" }
  $memory=Invoke-DeviceCommand dumpsys meminfo $pkg
  [pscustomobject]@{
    model=$model; api=$api; emulator=($emu -eq '1'); run=$i
    coldMs=Read-Number $start 'TotalTime:\s*(\d+)'
    pssKiB=Read-Number $memory 'TOTAL PSS:\s*(\d+)'
  }
}

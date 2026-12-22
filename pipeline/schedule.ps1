# Runs the daily video job every morning, or later that day if the PC was off.
#   npm run schedule            turn on (10:00)
#   npm run schedule off        turn off
param([string]$Mode = 'on', [string]$At = '10:00')
$ErrorActionPreference = 'Stop'
$name = 'Dota Mythos daily video'

if ($Mode -eq 'off') {
    Unregister-ScheduledTask -TaskName $name -Confirm:$false
    "Turned off: $name"
    return
}
$root = Split-Path $PSScriptRoot -Parent
$node = (Get-Command node.exe).Source
$tsx = Join-Path $root 'node_modules\tsx\dist\cli.mjs'
if (-not (Test-Path -LiteralPath $tsx)) { throw 'Run npm install first.' }
$run = "& '{0}' '{1}' pipeline/daily.ts; exit `$LASTEXITCODE" -f ($node -replace "'", "''"), ($tsx -replace "'", "''")
$action = New-ScheduledTaskAction -Execute 'powershell.exe' -WorkingDirectory $root `
    -Argument "-NoProfile -NonInteractive -WindowStyle Hidden -Command `"$run`""
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -MultipleInstances IgnoreNew `
    -ExecutionTimeLimit (New-TimeSpan -Hours 1) -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
Register-ScheduledTask -TaskName $name -Action $action -Trigger (New-ScheduledTaskTrigger -Daily -At $At) `
    -Settings $settings -Description 'Makes Dota Mythos videos for review. Never publishes.' -Force | Out-Null
"Turned on: $name, every day at $At"

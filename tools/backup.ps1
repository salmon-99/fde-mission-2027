# Windows PowerShell. Reads libpq settings from a private service file and pgpass.conf.
[CmdletBinding()]
param([switch]$Install)
$ErrorActionPreference = 'Stop'
$folder = Join-Path $env:LOCALAPPDATA 'FDE-Backups'
$env:PGSERVICEFILE = Join-Path $env:APPDATA 'postgresql\pg_service.conf'
$env:PGPASSFILE = Join-Path $env:APPDATA 'postgresql\pgpass.conf'
foreach ($file in @($env:PGSERVICEFILE,$env:PGPASSFILE)) {
    if (-not (Test-Path -LiteralPath $file)) { throw "Configure $file first. See HIRING_SETUP.md" }
}
$dump = (Get-Command pg_dump.exe -CommandType Application).Source
$restore = (Get-Command pg_restore.exe -CommandType Application).Source
New-Item -ItemType Directory -Force -Path $folder | Out-Null
$name = Join-Path $folder ("fde-" + (Get-Date -Format 'yyyyMMdd-HHmmss') + ".dump")
$temp = "$name.partial"
try {
    & $dump --dbname="service=fde" --no-password --format=custom --schema=public --no-owner --no-privileges --file=$temp
    if ($LASTEXITCODE -ne 0) { throw 'pg_dump failed' }
    $toc = & $restore --list $temp
    if ($LASTEXITCODE -ne 0 -or -not ($toc -match 'TABLE DATA public campus_students ')) { throw 'Backup missing campus_students' }
    Move-Item -LiteralPath $temp -Destination $name
    Write-Output "Saved $name"
} finally {
    if (Test-Path -LiteralPath $temp) { Remove-Item -LiteralPath $temp }
}
if ($Install) {
    $copy = Join-Path $folder 'daily-backup.ps1'
    Copy-Item -LiteralPath $PSCommandPath -Destination $copy -Force
    $action = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument ('-NoProfile -NonInteractive -File "' + $copy + '"')
    $trigger = New-ScheduledTaskTrigger -Daily -At '20:00'
    $settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -MultipleInstances IgnoreNew
    Register-ScheduledTask -TaskName 'FDE Campus Daily Backup' -Action $action -Trigger $trigger -Settings $settings -Description 'FDE public schema backup under the current Windows account' -Force
}

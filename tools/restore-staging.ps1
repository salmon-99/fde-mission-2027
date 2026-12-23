# Inspect an FDE public-schema archive, or restore it into an empty local staging database.
[CmdletBinding()]
param(
    [Parameter(Mandatory=$true)][string]$Archive,
    [switch]$Restore
)
$ErrorActionPreference = 'Stop'
$path = (Resolve-Path -LiteralPath $Archive).Path
$pgRestore = (Get-Command pg_restore.exe -CommandType Application).Source
$toc = & $pgRestore --list $path
if ($LASTEXITCODE -ne 0 -or -not ($toc -match 'TABLE DATA public campus_students ')) {
    throw 'Expected a trusted FDE custom-format backup with public.campus_students'
}
$tables = @($toc | Where-Object { $_ -match 'TABLE DATA public ' })
Write-Output ("Archive contains {0} public table data entries" -f $tables.Count)
$tables | Write-Output
if (-not $Restore) { return }
$psql = (Get-Command psql.exe -CommandType Application).Source
# Ignore inherited remote connection settings. Use the local Supabase development port only.
$env:PGSERVICE = $null
$env:PGHOSTADDR = '127.0.0.1'
$env:PGHOST = '127.0.0.1'
$env:PGPORT = '54322'
$env:PGDATABASE = 'fde_restore'
$env:PGUSER = 'postgres'
$env:PGPASSFILE = Join-Path $env:APPDATA 'postgresql\pgpass.conf'
$check = "select current_database()='fde_restore' and to_regclass('auth.users') is not null and not exists(select from pg_class where relnamespace='public'::regnamespace and relkind in ('r','p','v','m','S','f')) and not exists(select from pg_proc where pronamespace='public'::regnamespace)"
$result = & $psql -X --no-password -At -v ON_ERROR_STOP=1 -c $check
if ($LASTEXITCODE -ne 0 -or $result -ne 't') {
    throw 'Prepare local fde_restore with the matching auth schema and accounts and an empty public schema first.'
}
$list = [System.IO.Path]::GetTempFileName()
try {
    $entries = @($toc | Where-Object { $_ -notmatch ' SCHEMA - public ' -and $_ -notmatch ' COMMENT - SCHEMA public ' })
    [System.IO.File]::WriteAllLines($list, [string[]]$entries, [System.Text.UTF8Encoding]::new($false))
    & $pgRestore --no-password --dbname=fde_restore --no-owner --no-privileges --single-transaction --exit-on-error --use-list=$list $path
    if ($LASTEXITCODE -ne 0) { throw 'Restore failed. Check matching dependencies and account IDs. Transaction rolled back.' }
} finally {
    Remove-Item -LiteralPath $list -ErrorAction SilentlyContinue
}
& $psql -X --no-password -v ON_ERROR_STOP=1 -c 'select count(*) as restored_students from public.campus_students'
if ($LASTEXITCODE -ne 0) { throw 'Restore completed but verification failed.' }
Write-Output 'Local staging restored. Keep it isolated. Production permissions and storage objects are not part of this backup.'

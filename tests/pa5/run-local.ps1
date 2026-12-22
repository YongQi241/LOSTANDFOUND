# Run in a fresh PowerShell process. This suite resets schemas in its own temporary cluster.
param(
    [string]$PgBin = 'C:\Program Files\PostgreSQL\19\bin',
    [ValidateRange(1024,65535)][int]$Port = 55492,
    [switch]$WithRegression
)
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath (Resolve-Path -LiteralPath "$PSScriptRoot\..\..").Path
$base = [System.IO.Path]::GetFullPath((Join-Path (Get-Location).Path '.cache'))
New-Item -Path $base -ItemType Directory -Force | Out-Null
if ((Get-Item -LiteralPath $base).Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'Unexpected cache path' }
$work = Join-Path $base ('tcdev-pg-' + [guid]::NewGuid().ToString('N'))
if ((Split-Path -Parent $work) -ne $base -or (Test-Path -LiteralPath $work)) { throw 'Unexpected test folder' }
New-Item -Path $work -ItemType Directory | Out-Null
$data = Join-Path $work 'data'
$pw = Join-Path $work 'init-password'
$env:PGPASSWORD = [guid]::NewGuid().ToString('N')
$env:PGSSLMODE = 'disable'
$env:TEST_DATABASE_URL = "postgresql://tcdev_test@127.0.0.1:$Port/lostandfound_test"
$env:PA5_DISPOSABLE = 'yes'
$running = $false
try {
    try {
        [IO.File]::WriteAllText($pw, $env:PGPASSWORD, [Text.Encoding]::ASCII)
        & "$PgBin\initdb.exe" -D $data --no-locale --encoding=UTF8 -A scram-sha-256 -U tcdev_test --pwfile=$pw --no-sync
        if ($LASTEXITCODE) { throw 'initdb failed' }
    } finally {
        if (Test-Path -LiteralPath $pw) { Remove-Item -LiteralPath $pw -Force }
    }
    & "$PgBin\pg_ctl.exe" -D $data -l "$work\pg.log" -o "-p $Port -h 127.0.0.1" -w start
    if ($LASTEXITCODE) { throw 'pg_ctl failed' }
    $running = $true
    & "$PgBin\createdb.exe" -h 127.0.0.1 -p $Port -U tcdev_test lostandfound_test
    if ($LASTEXITCODE) { throw 'createdb failed' }
    node --experimental-vm-modules node_modules/jest/bin/jest.js --config tests/pa5/tc-dev.config.js --runInBand --verbose
    $result = $LASTEXITCODE
    if ($WithRegression) {
        npm.cmd test -- --selectProjects unit integration
        if ($LASTEXITCODE) { $result = $LASTEXITCODE }
    }
} finally {
    if ($running) {
        & "$PgBin\pg_ctl.exe" -D $data -m fast -w stop
        if ($LASTEXITCODE) { throw 'Check temporary PostgreSQL server before cleanup' }
    }
    if ((Resolve-Path -LiteralPath $work).Path -eq $work -and (Split-Path -Parent $work) -eq $base -and
        (Split-Path -Leaf $work) -match '^tcdev-pg-[0-9a-f]{32}$' -and !(Test-Path -LiteralPath "$data\postmaster.pid")) {
        Remove-Item -LiteralPath $work -Recurse -Force
    }
}
exit $result

param(
  [Parameter(Mandatory = $true)]
  [string]$BackupFile,
  [switch]$ConfirmRestore,
  [string]$DbHost = $(if ($env:DB_HOST) { $env:DB_HOST } else { '127.0.0.1' }),
  [int]$DbPort = $(if ($env:DB_PORT) { [int]$env:DB_PORT } else { 3306 }),
  [string]$DbUser = $(if ($env:DB_USERNAME) { $env:DB_USERNAME } else { 'rice_mill' }),
  [string]$DbPassword = $(if ($env:DB_PASSWORD) { $env:DB_PASSWORD } else { 'rice_mill' }),
  [string]$DbName = $(if ($env:DB_NAME) { $env:DB_NAME } else { 'rice_mill_erp' })
)

$ErrorActionPreference = 'Stop'

if (-not $ConfirmRestore) {
  Write-Warning "SAFETY LOCK: Restoring a database overwrites existing records. Re-run with -ConfirmRestore after taking a fresh backup."
  exit 1
}

if (-not (Test-Path $BackupFile)) {
  throw "Backup file not found: $BackupFile"
}

$shaFile = "${BackupFile}.sha256"
if (Test-Path $shaFile) {
  $expected = (Get-Content $shaFile -Raw).Trim().Split(' ')[0]
  $actual = (Get-FileHash -Path $BackupFile -Algorithm SHA256).Hash
  if ($expected -ne $actual) {
    throw "SHA256 mismatch! Expected $expected but got $actual. Aborting restore."
  }
  Write-Host "SHA256 integrity check PASSED ($actual)."
}

$mysql = Get-Command mysql -ErrorAction SilentlyContinue
if (-not $mysql) {
  throw "mysql client was not found in PATH. Install MySQL 8 client tools or add MySQL\bin to PATH."
}

Write-Host "Restoring '$BackupFile' into '$DbName' on ${DbHost}:${DbPort} ..."
$env:MYSQL_PWD = $DbPassword
try {
  Get-Content -Path $BackupFile -Raw | & $mysql.Source --host=$DbHost --port=$DbPort --user=$DbUser $DbName
  if ($LASTEXITCODE -ne 0) {
    throw "mysql restore exited with code $LASTEXITCODE"
  }
} finally {
  Remove-Item Env:MYSQL_PWD -ErrorAction SilentlyContinue
}

Write-Host "Database restore completed successfully."

param(
  [string]$DbHost = $(if ($env:DB_HOST) { $env:DB_HOST } else { '127.0.0.1' }),
  [int]$DbPort = $(if ($env:DB_PORT) { [int]$env:DB_PORT } else { 3306 }),
  [string]$DbUser = $(if ($env:DB_USERNAME) { $env:DB_USERNAME } else { 'rice_mill' }),
  [string]$DbPassword = $(if ($env:DB_PASSWORD) { $env:DB_PASSWORD } else { 'rice_mill' }),
  [string]$DbName = $(if ($env:DB_NAME) { $env:DB_NAME } else { 'rice_mill_erp' }),
  [string]$OutputDir = 'd:\RICE mill\backups'
)

$ErrorActionPreference = 'Stop'
if (-not (Test-Path $OutputDir)) {
  New-Item -ItemType Directory -Path $OutputDir -Force | Out-Null
}

$timestamp = Get-Date -Format 'yyyyMMdd_HHmmss'
$backupFile = Join-Path $OutputDir "${DbName}_${timestamp}.sql"
$shaFile = "${backupFile}.sha256"

$mysqldump = Get-Command mysqldump -ErrorAction SilentlyContinue
if (-not $mysqldump) {
  throw "mysqldump was not found in PATH. Install MySQL 8 client tools or add MySQL\bin to PATH."
}

Write-Host "Creating verified transactional backup of '$DbName' -> $backupFile ..."
$env:MYSQL_PWD = $DbPassword
try {
  & $mysqldump.Source --host=$DbHost --port=$DbPort --user=$DbUser --single-transaction --routines --triggers --hex-blob $DbName | Out-File -FilePath $backupFile -Encoding utf8
  if ($LASTEXITCODE -ne 0) {
    throw "mysqldump exited with code $LASTEXITCODE"
  }
} finally {
  Remove-Item Env:MYSQL_PWD -ErrorAction SilentlyContinue
}

$hash = (Get-FileHash -Path $backupFile -Algorithm SHA256).Hash
"$hash  $(Split-Path $backupFile -Leaf)" | Out-File -FilePath $shaFile -Encoding ascii
$sizeKb = [Math]::Round((Get-Item $backupFile).Length / 1KB, 2)
Write-Host "Backup complete: $backupFile ($sizeKb KB) | SHA256: $hash"

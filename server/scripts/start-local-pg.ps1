# Starts the local portable PostgreSQL 16 server (bound to 127.0.0.1:5432)
$pgRoot = "$env:LOCALAPPDATA\campuspulse-pg16"
$postgres = "$pgRoot\package\native\bin\postgres.exe"
$data = "$pgRoot\data"

if (-not (Test-Path $postgres)) {
  Write-Error "Portable PostgreSQL not found at $postgres"
  exit 1
}

Write-Host "Starting PostgreSQL 16 on 127.0.0.1:5432 (Ctrl+C to stop)..."
& $postgres -D $data -h 127.0.0.1 -p 5432

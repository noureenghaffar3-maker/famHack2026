# Starts MongoDB, the Sahulat API and the Vite frontend, then opens the browser.
# Usage:  npm run start:all   (or)   powershell -ExecutionPolicy Bypass -File scripts/start-all.ps1
$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
$mongod = Join-Path $env:USERPROFILE ".cache\mongodb-binaries\mongod-x64-win32-7.0.24.exe"
$dataDir = Join-Path $root ".mongo-data"
$mongoLog = Join-Path $dataDir "mongod.log"

function PortOpen($port) {
  try { return (Test-NetConnection 127.0.0.1 -Port $port -WarningAction SilentlyContinue).TcpTestSucceeded }
  catch { return $false }
}

# 1) MongoDB (real local mongod)
if (-not (PortOpen 27017)) {
  if (-not (Test-Path $mongod)) {
    throw "mongod not found at $mongod. Install MongoDB or set MONGODB_URI to an Atlas URI."
  }
  New-Item -ItemType Directory -Force -Path $dataDir | Out-Null
  Start-Process -FilePath $mongod `
    -ArgumentList "--dbpath `"$dataDir`" --bind_ip 127.0.0.1 --port 27017 --logpath `"$mongoLog`"" `
    -WindowStyle Hidden
  Write-Host "[mongo] started on 127.0.0.1:27017"
  Start-Sleep -Seconds 4
} else {
  Write-Host "[mongo] already running on 127.0.0.1:27017"
}

# 2) API
if (-not (PortOpen 5000)) {
  $apiOut = Join-Path $root "server\api.log"
  $apiErr = Join-Path $root "server\api.err.log"
  Start-Process -FilePath "node" -ArgumentList "src/server.js" `
    -WorkingDirectory (Join-Path $root "server") `
    -RedirectStandardOutput $apiOut -RedirectStandardError $apiErr `
    -WindowStyle Hidden
  Write-Host "[api] starting on http://localhost:5000"
} else {
  Write-Host "[api] already running on http://localhost:5000"
}

# 3) Frontend
if (-not (PortOpen 5173)) {
  $clientLog = Join-Path $root "client\vite.log"
  Start-Process -FilePath "cmd.exe" -ArgumentList "/c","npm run dev > `"$clientLog`" 2>&1" `
    -WorkingDirectory (Join-Path $root "client") -WindowStyle Hidden
  Write-Host "[client] starting on http://localhost:5173"
} else {
  Write-Host "[client] already running on http://localhost:5173"
}

Start-Sleep -Seconds 4
Start-Process "http://localhost:5173"
Write-Host ""
Write-Host "Sahulat is running -> http://localhost:5173"
Write-Host "Demo: customer@sahulat.pk / Customer@123 | provider@sahulat.pk / Provider@123 | admin@sahulat.pk / Admin@123"

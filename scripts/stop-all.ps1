# Stops the Sahulat API, Vite dev server and local mongod.
# Usage:  npm run stop:all   (or)   powershell -ExecutionPolicy Bypass -File scripts/stop-all.ps1

$targets = Get-CimInstance Win32_Process | Where-Object {
  ($_.Name -eq "node.exe" -and (
    $_.CommandLine -like "*src/server.js*" -or
    $_.CommandLine -like "*vite*" -or
    $_.CommandLine -like "*mongo_killer*"
  )) -or $_.Name -eq "mongod.exe"
}

if (-not $targets) {
  Write-Host "Nothing to stop."
  exit 0
}

foreach ($p in $targets) {
  Stop-Process -Id $p.ProcessId -Force -ErrorAction SilentlyContinue
  Write-Host "Stopped $($p.Name) PID $($p.ProcessId)"
}

Start-Sleep -Seconds 2
Write-Host "Sahulat stack stopped. MongoDB data is kept in .mongo-data/"

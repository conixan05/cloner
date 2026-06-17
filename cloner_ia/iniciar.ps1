$Root = $PSScriptRoot
$Node = $null

if (Get-Command node -ErrorAction SilentlyContinue) {
  $Node = "node"
} else {
  $CursorNode = "$env:LOCALAPPDATA\Programs\cursor\resources\app\resources\helpers\node.exe"
  if (Test-Path $CursorNode) { $Node = $CursorNode }
}

if (-not $Node) {
  Write-Host "No se encontro Node. Instala Node.js 20+ o abre el proyecto desde Cursor." -ForegroundColor Red
  exit 1
}

Set-Location $Root
Write-Host "Iniciando CLONER..." -ForegroundColor Cyan
Write-Host "Abre en el navegador: http://localhost:5173" -ForegroundColor Green
Write-Host "Para detener: Ctrl+C`n" -ForegroundColor Yellow
& $Node "$Root\scripts\dev.mjs"

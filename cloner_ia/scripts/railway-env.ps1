$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')

if (-not (Get-Command railway -ErrorAction SilentlyContinue)) {
  throw 'Railway CLI no instalado. Ejecuta: npm install -g @railway/cli'
}

$skip = @{ PORT = $true; REPLICATE_API_TOKEN = $true; JWT_SECRET = $true }
$extra = @{
  NODE_ENV = 'production'
  USE_HF_VIDEO = 'false'
  USE_REPLICATE_VIDEO = 'false'
}

# JWT de produccion (no usar el de desarrollo del .env)
Set-RailwayVar 'JWT_SECRET' 'cloner-prod-ugm-2026-secreto-largo-minimo-32'

function Set-RailwayVar($key, $value) {
  if ([string]::IsNullOrWhiteSpace($key) -or [string]::IsNullOrWhiteSpace($value)) { return }
  Write-Host "  + $key"
  & railway variable set "${key}=${value}" --service cloner --skip-deploys 2>&1 | Out-Null
  if ($LASTEXITCODE -ne 0) {
    throw "Fallo al definir $key"
  }
}

Get-Content '.env' | ForEach-Object {
  $line = $_.Trim()
  if (-not $line -or $line.StartsWith('#')) { return }
  $idx = $line.IndexOf('=')
  if ($idx -lt 1) { return }
  $key = $line.Substring(0, $idx).Trim()
  $val = $line.Substring($idx + 1).Trim().Trim('"').Trim("'")
  if ($skip.ContainsKey($key)) { return }
  Set-RailwayVar $key $val
}

foreach ($pair in $extra.GetEnumerator()) {
  Set-RailwayVar $pair.Key $pair.Value
}

Write-Host ''
Write-Host 'Variables aplicadas.'
& railway redeploy --service cloner --yes 2>&1 | Out-Null

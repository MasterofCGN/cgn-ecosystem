# CGN Ecosystem Windows installer (PowerShell 5.1+)
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root

function New-Secret([int]$Bytes = 36) {
  $buffer = New-Object byte[] $Bytes
  $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
  try { $rng.GetBytes($buffer) } finally { $rng.Dispose() }
  return [Convert]::ToBase64String($buffer).TrimEnd('=').Replace('+','-').Replace('/','_')
}

function Set-EnvValue([string]$Text, [string]$Key, [string]$Value) {
  $pattern = "(?m)^" + [regex]::Escape($Key) + "=.*$"
  $line = $Key + "=" + $Value
  if ([regex]::IsMatch($Text, $pattern)) {
    return [regex]::Replace($Text, $pattern, [System.Text.RegularExpressions.MatchEvaluator]{ param($m) $line })
  }
  return $Text.TrimEnd() + "`r`n" + $line + "`r`n"
}

if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
  throw "Docker CLI was not found. Install Docker Desktop first: https://www.docker.com/products/docker-desktop/"
}
docker info *> $null
if ($LASTEXITCODE -ne 0) {
  throw "Docker Desktop is installed but its engine is not running. Start Docker Desktop and run this script again."
}

$EnvPath = Join-Path $Root ".env"
$ExamplePath = Join-Path $Root ".env.example"
if (-not (Test-Path $EnvPath)) {
  Copy-Item $ExamplePath $EnvPath
  Write-Host "Created .env from .env.example"
}
$Text = Get-Content $EnvPath -Raw

$Generated = @{}
$Generated["ARTIFACT_DB_PASSWORD"] = New-Secret 24
$Generated["ARTIFACT_JWT_SECRET"] = New-Secret 48
$Generated["ARTIFACT_ADMIN_PASSWORD"] = New-Secret 18
$Generated["N8N_WEBHOOK_SECRET"] = New-Secret 48
$Generated["N8N_ENCRYPTION_KEY"] = New-Secret 48
$Generated["N8N_BASIC_AUTH_PASSWORD"] = New-Secret 24
$Generated["CGN_WEBHOOK_SECRET"] = New-Secret 48

foreach ($key in $Generated.Keys) {
  $current = [regex]::Match($Text, "(?m)^" + [regex]::Escape($key) + "=(.*)$")
  if (-not $current.Success -or $current.Groups[1].Value -match "^CHANGE_ME") {
    $Text = Set-EnvValue $Text $key $Generated[$key]
  }
}
[System.IO.File]::WriteAllText($EnvPath, $Text, (New-Object System.Text.UTF8Encoding($false)))

Write-Host ""
Write-Host "Starting CGN Ecosystem services. First build may take several minutes..."
docker compose up -d --build
if ($LASTEXITCODE -ne 0) { throw "Docker Compose failed. Check: docker compose logs" }

$FinalEnv = Get-Content $EnvPath
$AdminEmail = (($FinalEnv | Where-Object { $_ -match '^ARTIFACT_ADMIN_EMAIL=' }) -replace '^ARTIFACT_ADMIN_EMAIL=', '')
$AdminPassword = (($FinalEnv | Where-Object { $_ -match '^ARTIFACT_ADMIN_PASSWORD=' }) -replace '^ARTIFACT_ADMIN_PASSWORD=', '')

Write-Host ""
Write-Host "CGN Ecosystem containers have been started."
Write-Host "Artifact Hub:  http://localhost:3001"
Write-Host "AI Center:     http://localhost:3000"
Write-Host "n8n:           http://localhost:5678"
Write-Host "Artifact Hub owner email: $AdminEmail"
Write-Host "Artifact Hub initial password: $AdminPassword"
Write-Host ""
Write-Host "IMPORTANT: Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env, then run: docker compose up -d --force-recreate cgn-ai-center"
Write-Host "Keep .env private. Store the generated owner password securely."

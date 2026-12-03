# Enciende RutasVenezuela: comprueba PostgreSQL, abre la API y la web en ventanas propias
# y, cuando responden, abre el navegador. Se puede ejecutar varias veces sin problema.
# Uso: doble clic en INICIAR.bat   (o:  powershell -ExecutionPolicy Bypass -File iniciar_todo.ps1)
$ErrorActionPreference = 'Continue'
$raiz = Split-Path -Parent $MyInvocation.MyCommand.Path

function Responde($url) {
    try { Invoke-WebRequest $url -UseBasicParsing -TimeoutSec 2 | Out-Null; return $true } catch { return $false }
}

Write-Host ''
Write-Host '=== RutasVenezuela ===' -ForegroundColor Cyan

# 1) PostgreSQL (servicio de Windows; normalmente ya esta encendido)
$srv = Get-Service -Name 'postgresql*' -ErrorAction SilentlyContinue | Select-Object -First 1
if (-not $srv) {
    Write-Host 'X No se encontro PostgreSQL instalado.' -ForegroundColor Red
    exit 1
}
if ($srv.Status -ne 'Running') {
    Write-Host "Encendiendo PostgreSQL ($($srv.Name))..."
    try { Start-Service $srv.Name -ErrorAction Stop } catch {
        Write-Host 'X No pude encender PostgreSQL. Abre PowerShell como administrador y ejecuta:' -ForegroundColor Red
        Write-Host "    Start-Service $($srv.Name)" -ForegroundColor Yellow
        exit 1
    }
}
Write-Host '1) PostgreSQL: encendido' -ForegroundColor Green

# 2) API (puerto 3000)
if (Responde 'http://localhost:3000/api/salud') {
    Write-Host '2) API: ya estaba encendida' -ForegroundColor Green
} else {
    Write-Host '2) Encendiendo la API...'
    $cmd = "`$Host.UI.RawUI.WindowTitle = 'API RutasVenezuela (no cierres esta ventana)'; Set-Location '$raiz\backend'; npm start"
    Start-Process powershell -ArgumentList '-NoExit', '-NoProfile', '-Command', $cmd
}

# 3) Web (puerto 4200)
if (Responde 'http://localhost:4200') {
    Write-Host '3) Web: ya estaba encendida' -ForegroundColor Green
} else {
    Write-Host '3) Encendiendo la web (tarda un poco)...'
    # NG_CLI_ANALYTICS=false evita que Angular pregunte si quieres compartir datos de uso (dejaria la web esperando)
    $cmd = "`$Host.UI.RawUI.WindowTitle = 'Web RutasVenezuela (no cierres esta ventana)'; `$env:NG_CLI_ANALYTICS = 'false'; Set-Location '$raiz\frontend'; npm start"
    Start-Process powershell -ArgumentList '-NoExit', '-NoProfile', '-Command', $cmd
}

# 4) Esperar a que respondan (hasta 3 minutos)
Write-Host 'Esperando a que todo responda...'
$limite = (Get-Date).AddMinutes(3)
$api = $false; $web = $false
while ((Get-Date) -lt $limite -and -not ($api -and $web)) {
    $api = Responde 'http://localhost:3000/api/salud'
    $web = Responde 'http://localhost:4200'
    if (-not ($api -and $web)) { Start-Sleep -Seconds 3 }
}

if ($api -and $web) {
    Write-Host ''
    Write-Host 'LISTO. Abriendo http://localhost:4200 ...' -ForegroundColor Green
    Start-Process 'http://localhost:4200'
} else {
    Write-Host ''
    if (-not $api) { Write-Host 'X La API no respondio. Mira la ventana "API RutasVenezuela" para ver el error.' -ForegroundColor Red }
    if (-not $web) { Write-Host 'X La web no respondio. Mira la ventana "Web RutasVenezuela" para ver el error.' -ForegroundColor Red }
    exit 1
}

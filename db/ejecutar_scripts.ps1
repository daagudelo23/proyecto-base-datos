# Ejecuta en orden todos los scripts db\NN_*.sql contra la base rutasvenezuela.
# Lee la conexion de ..\.env (copiar .env.example como .env y poner la contrasena).
# Uso:  powershell -File db\ejecutar_scripts.ps1
$ErrorActionPreference = 'Stop'
$raiz = Split-Path -Parent $PSScriptRoot
$envFile = Join-Path $raiz '.env'
if (-not (Test-Path $envFile)) { throw "Falta el archivo .env (copia .env.example como .env y ajusta la contrasena)" }

$cfg = @{}
Get-Content $envFile | Where-Object { $_ -match '^\s*([A-Z_]+)\s*=\s*(.*)$' } | ForEach-Object {
    $cfg[$Matches[1]] = $Matches[2].Trim()
}
$psql = (Get-ChildItem 'C:\Program Files\PostgreSQL\*\bin\psql.exe' | Sort-Object FullName -Descending | Select-Object -First 1).FullName
if (-not $psql) { throw "No se encontro psql.exe (instala PostgreSQL)" }

$env:PGPASSWORD = $cfg['PGPASSWORD']
$env:PGCLIENTENCODING = 'UTF8'
$conn = @('-h', $cfg['PGHOST'], '-p', $cfg['PGPORT'], '-U', $cfg['PGUSER'], '-d', $cfg['PGDATABASE'])

$scripts = Get-ChildItem (Join-Path $raiz 'db') -Filter '*.sql' | Where-Object { $_.Name -match '^\d\d_' } | Sort-Object Name
foreach ($s in $scripts) {
    Write-Host ">> $($s.Name)" -ForegroundColor Cyan
    $ErrorActionPreference = 'Continue'   # psql escribe avisos en stderr; no son errores
    & $psql @conn -v ON_ERROR_STOP=1 -q -f $s.FullName 2>&1 | ForEach-Object { "$_" } | Where-Object { $_ -notmatch 'NOTICE|omitiendo' }
    $codigo = $LASTEXITCODE
    $ErrorActionPreference = 'Stop'
    if ($codigo -ne 0) { throw "Fallo $($s.Name)" }
}
Write-Host "Listo: $($scripts.Count) scripts ejecutados." -ForegroundColor Green

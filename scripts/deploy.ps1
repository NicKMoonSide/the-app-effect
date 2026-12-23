# Compila la app y publica dist/ en la rama gh-pages (GitHub Pages).
# Uso:  powershell -ExecutionPolicy Bypass -File scripts\deploy.ps1
$ErrorActionPreference = 'Stop'
$raiz = Split-Path $PSScriptRoot -Parent
Set-Location $raiz

cmd /c "npm.cmd run build"
if ($LASTEXITCODE -ne 0) { throw 'Falló la compilación' }

$remoto = git remote get-url origin
$tmp = Join-Path $env:TEMP ("gh-pages-" + [guid]::NewGuid())
Copy-Item dist $tmp -Recurse
New-Item -ItemType File (Join-Path $tmp '.nojekyll') | Out-Null

Push-Location $tmp
try {
  git init -q -b gh-pages
  git add -A
  git commit -q -m "Deploy $(Get-Date -Format 'yyyy-MM-dd HH:mm')"
  git push -f $remoto gh-pages
} finally {
  Pop-Location
  Remove-Item $tmp -Recurse -Force
}
Write-Host 'Publicado. GitHub Pages tarda ~1 minuto en actualizar.'

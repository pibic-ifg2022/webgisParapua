@echo off
chcp 65001 >nul
cd /d "%~dp0"

echo ========================================
echo  Geoportal - Parapua/SP
echo ========================================
echo.
echo Pasta do projeto:
echo %CD%
echo.

REM Encerra qualquer processo na porta 8080
echo Encerrando servidor anterior na porta 8080 (se houver)...
powershell -NoProfile -Command ^
  "Get-NetTCPConnection -LocalPort 8080 -State Listen -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }" >nul 2>&1

for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":8080" ^| findstr "LISTENING"') do (
  taskkill /PID %%a /F >nul 2>&1
)

timeout /t 1 /nobreak >nul

REM Confere se o GeoJSON da saude existe
if not exist "data\Parapua_saude.geojson" (
  echo [ERRO] Arquivo data\Parapua_saude.geojson nao encontrado.
  echo Converta o shapefile ou verifique a pasta data.
  pause
  exit /b 1
)

echo Iniciando servidor HTTP em http://localhost:8080 ...
start "Geoportal Server" /min cmd /c "cd /d ""%~dp0"" && python -m http.server 8080"

REM Aguarda o servidor responder
echo Aguardando servidor...
powershell -NoProfile -Command ^
  "$ok=$false; for($i=0;$i -lt 20;$i++){ try { $r=Invoke-WebRequest -Uri 'http://127.0.0.1:8080/data/Parapua_saude.geojson' -UseBasicParsing -TimeoutSec 2; if($r.StatusCode -eq 200){ $ok=$true; break } } catch {} Start-Sleep -Milliseconds 400 }; if(-not $ok){ exit 1 }"

if errorlevel 1 (
  echo [ERRO] Nao foi possivel iniciar o servidor na porta 8080.
  echo Verifique se o Python esta instalado e no PATH.
  pause
  exit /b 1
)

echo Servidor OK. Abrindo o navegador...
start "" "http://127.0.0.1:8080/index.html?v=%RANDOM%"

echo.
echo Deixe esta janela aberta enquanto usa o mapa.
echo Para encerrar, feche esta janela ou pressione CTRL+C.
echo.
pause

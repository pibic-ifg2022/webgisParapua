@echo off
chcp 65001 >nul
cd /d "%~dp0"

echo ========================================
echo  Atualizar repositorio no GitHub
echo  webgisParapua
echo ========================================
echo.

where git >nul 2>&1
if errorlevel 1 (
  echo [ERRO] Git nao encontrado. Instale o Git ou abra o GitHub Desktop.
  pause
  exit /b 1
)

git remote get-url origin >nul 2>&1
if errorlevel 1 (
  git remote add origin https://github.com/pibic-ifg2022/webgisParapua.git
)

echo Remote atual:
git remote -v
echo.

echo Status local:
git status -sb
echo.

set /p MSG=Mensagem do commit (Enter = "Atualiza Geoportal Parapua"): 
if "%MSG%"=="" set MSG=Atualiza Geoportal Parapua

git add .
git diff --cached --quiet
if errorlevel 1 (
  git commit -m "%MSG%"
  if errorlevel 1 (
    echo.
    echo [AVISO] Commit nao criado. Se pediu nome/email do Git, configure no GitHub Desktop
    echo em File ^> Options ^> Git, ou rode:
    echo   git config --global user.name "Seu Nome"
    echo   git config --global user.email "seu@email.com"
    pause
    exit /b 1
  )
) else (
  echo Nenhuma alteracao nova para commit.
)

echo.
echo Enviando para o GitHub...
git push -u origin main
if errorlevel 1 (
  echo.
  echo [ERRO] Falha no push. Abra o GitHub Desktop, faca login e use Push origin.
  pause
  exit /b 1
)

echo.
echo OK! Repositorio atualizado:
echo https://github.com/pibic-ifg2022/webgisParapua
echo.
echo Site publico (GitHub Pages):
echo https://pibic-ifg2022.github.io/webgisParapua/
echo.
pause

@echo off
rem Abre Rockify en esta PC, con los temas propios. Lo hace tools\abrir.js
title Rockify
chcp 65001 >nul
cd /d "%~dp0"
where /q node || (
    echo.
    echo   Falta instalar Node.js, que es gratis: https://nodejs.org
    echo.
    pause
    exit /b 1
)
node tools\abrir.js %* || pause

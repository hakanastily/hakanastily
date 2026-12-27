@echo off
title Flixtopia Lokal Sunucu
cd /d "%~dp0"
set MODS=admin1
echo Flixtopia sunucusu baslatiliyor... (http://localhost:8080)
start "" "http://localhost:8080"
node server/server.js
pause

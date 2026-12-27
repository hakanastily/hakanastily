@echo off
title Flixtopia Test Modu
cd /d "%~dp0"
start "" "http://localhost:8090/?test=1"
node testsunucu.js
pause

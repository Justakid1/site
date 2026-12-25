@echo off
title AppVault (LAN Mode)
cd /d "%~dp0"
echo Starting AppVault with LAN access enabled...
start "" http://localhost:3000
node server.js --lan
pause

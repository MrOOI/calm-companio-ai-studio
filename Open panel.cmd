@echo off
title Dota Mythos panel
cd /d "%~dp0"
call npm run -s admin
if errorlevel 1 pause

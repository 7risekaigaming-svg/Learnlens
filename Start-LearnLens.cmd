@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Install Node.js 22.23.4 with npm first. & pause & exit /b 1)
if not exist node_modules\.bin\vinext.cmd (
 call npm.cmd run install:ci
 if errorlevel 1 goto failed
)
call npm.cmd run dev
:failed
pause

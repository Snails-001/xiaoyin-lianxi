@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"
set "PS_EXE=powershell.exe"
where powershell.exe >nul 2>nul
if not errorlevel 1 goto found_ps
if exist "%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" set "PS_EXE=%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe"
if exist "%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" goto found_ps
where pwsh.exe >nul 2>nul
if errorlevel 1 goto no_ps
set "PS_EXE=pwsh.exe"
:found_ps
if /i "%NO_OPEN%"=="1" goto run
start "" "%PS_EXE%" -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Seconds 1; Start-Process 'http://127.0.0.1:8080'"
:run
"%PS_EXE%" -NoProfile -ExecutionPolicy Bypass -File "%~dp0server.ps1"
if errorlevel 1 goto failed
goto end
:no_ps
echo Windows PowerShell is required to run the local server.
pause
exit /b 1
:failed
echo Failed to start the local server. Port 8080 may already be in use.
pause
exit /b 1
:end
pause

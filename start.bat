@echo off
rem MN KOTH start script for Windows (not needed if you use txAdmin).
rem After every match the server closes itself to load the next map;
rem this loop starts it again. Put this file next to server.cfg.

rem Path to FXServer.exe (change this to your own folder)
set FXSERVER=C:\FXServer\artifact\FXServer.exe

:loop
"%FXSERVER%" +set onesync on +exec server.cfg
echo.
echo Server stopped. Restarting in 5 seconds (close this window to stop)...
timeout /t 5 /nobreak >nul
goto loop

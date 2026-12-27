@echo off
rem MN Network KOTH - tasarsan gazraasaa urgeljluuleh tatagch
rem Ene failiig davhar darna. Internet tasarval dahin ooroo oroldono.
setlocal
set "DIR=C:\FXServer\koth"
set "BR=claude/determined-bohr-do1my9"
set "URL=https://github.com/itzmess/koth-eu.git"
set "G=git -c http.version=HTTP/1.1 -c http.lowSpeedLimit=500 -c http.lowSpeedTime=60 -c core.longpaths=true"

where git >nul 2>&1 || (echo Git suulgaagui baina. https://git-scm.com -oos tataj suulgana uu. & pause & exit /b 1)

if exist "%DIR%\.git\shallow" goto have
if exist "%DIR%" (
  echo %DIR% havtas ali hediin baina. Ustgaad ^(esvel nerii n solood^) dahin ajilluulna uu.
  pause & exit /b 1
)

:clone
echo [0] Failuudyn jagsaaltyg tatj baina...
%G% clone --depth 1 --filter=blob:none --no-checkout -b %BR% %URL% "%DIR%"
if errorlevel 1 (
  rmdir /s /q "%DIR%" 2>nul
  echo Tasarlaa, 10 sekundiin daraa dahin oroldono...
  timeout /t 10 >nul
  goto clone
)

:have
cd /d "%DIR%"
:list
%G% show HEAD:download-parts.txt > "%TEMP%\koth-parts.txt"
if errorlevel 1 (timeout /t 10 >nul & goto list)
set N=0
for /f "usebackq delims=" %%L in ("%TEMP%\koth-parts.txt") do call :part %%L

:final
echo Etssiin shalgalt...
%G% reset --hard -q
if errorlevel 1 (timeout /t 10 >nul & goto final)
echo.
echo ===============================================
echo  BOLLOO! Failuud: %DIR%
echo  Daraagiin alham: SETUP.md (3-r alham, database)
echo ===============================================
pause
exit /b 0

:part
set /a N+=1
:retry
echo.
echo [%N%/68] tatj baina...
%G% checkout HEAD -- %*
if errorlevel 1 (
  echo Tasarlaa, 10 sekundiin daraa ene heseg dahin tatagdana...
  timeout /t 10 >nul
  goto retry
)
exit /b 0

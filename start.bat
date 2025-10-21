@echo off
REM SecMouse - Quick Start Script for Windows
REM This script will start the application

echo ========================================
echo  SecMouse - Camera Virtual Mouse
echo  Starting Application...
echo ========================================
echo.

REM Check if node_modules exists
if not exist "node_modules\" (
    echo [WARNING] Dependencies not installed!
    echo.
    echo Please run 'install.bat' first to install dependencies.
    echo.
    pause
    exit /b 1
)

REM Check if dist folder exists
if not exist "dist\" (
    echo [WARNING] Project not built!
    echo.
    echo Please run 'npm run build' first to compile TypeScript.
    echo.
    pause
    exit /b 1
)

echo [INFO] Starting Electron application...
echo.

npm start

if %ERRORLEVEL% NEQ 0 (
    echo.
    echo [ERROR] Failed to start application!
    echo Please check the error messages above.
    pause
    exit /b 1
)

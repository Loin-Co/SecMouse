@echo off
REM SecMouse - Automated Installation Script for Windows
REM This script will install dependencies and build the project

echo ========================================
echo  SecMouse - Camera Virtual Mouse
echo  Automated Installation Script
echo ========================================
echo.

REM Check if Node.js is installed
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Node.js is not installed!
    echo.
    echo Please download and install Node.js from:
    echo https://nodejs.org/
    echo.
    echo After installing Node.js, run this script again.
    pause
    exit /b 1
)

REM Display Node.js version
echo [INFO] Node.js is installed
node --version
echo.

REM Check if npm is available
where npm >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] npm is not found!
    echo Please reinstall Node.js.
    pause
    exit /b 1
)

REM Display npm version
echo [INFO] npm is available
npm --version
echo.

echo ========================================
echo  Step 1/3: Installing Dependencies
echo ========================================
echo.
echo This may take 2-3 minutes...
echo.

npm install
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo [ERROR] Failed to install dependencies!
    echo Please check your internet connection and try again.
    pause
    exit /b 1
)

echo.
echo [SUCCESS] Dependencies installed successfully!
echo.

echo ========================================
echo  Step 2/3: Building TypeScript
echo ========================================
echo.

npm run build
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo [ERROR] Failed to build TypeScript!
    echo Please check the error messages above.
    pause
    exit /b 1
)

echo.
echo [SUCCESS] Build completed successfully!
echo.

echo ========================================
echo  Step 3/3: Installation Complete!
echo ========================================
echo.
echo SecMouse is now ready to use!
echo.
echo To start the application, run:
echo   npm start
echo.
echo Or double-click 'start.bat' in the project folder.
echo.
echo ========================================
echo  Quick Tips:
echo ========================================
echo.
echo 1. Allow camera access when prompted
echo 2. Click the green START button
echo 3. Wave your hand in front of the camera
echo 4. Pinch (thumb + index) to left-click
echo 5. Two-finger gesture for right-click
echo.
echo For more information, see README.md
echo.

pause

@echo off
chcp 65001 >nul
title Aemeath Desktop Pet - Build

echo ============================================
echo   Aemeath Desktop Pet - Release Build
echo ============================================
echo.

where npm >nul 2>&1
if errorlevel 1 (
    echo [Error] npm not found, please install Node.js first
    pause
    exit /b 1
)

where cargo >nul 2>&1
if errorlevel 1 (
    echo [Error] cargo not found, please install Rust toolchain
    echo         https://rustup.rs
    pause
    exit /b 1
)

if not exist node_modules (
    echo [1/3] Installing frontend dependencies...
    npm install
    if errorlevel 1 (
        echo [Error] npm install failed
        pause
        exit /b 1
    )
    echo.
) else (
    echo [1/3] Dependencies already installed, skipping.
)

echo [2/3] Building release...
echo        This may take a few minutes on first build.
echo.
npm run tauri:build

if errorlevel 1 (
    echo.
    echo [Error] Build failed, check logs above
    pause
    exit /b 1
)

echo.
echo ============================================
echo   Build complete!
echo ============================================
echo.
echo   Output:
echo     src-tauri\target\release\
echo.
echo   Installer:
echo     src-tauri\target\release\bundle\
echo.

:: Open the bundle folder
explorer "src-tauri\target\release\bundle"

pause

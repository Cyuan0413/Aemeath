@echo off
chcp 65001 >nul
title Aemeath Desktop Pet - Dev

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
    echo [Info] First run, installing frontend dependencies...
    npm install
    if errorlevel 1 (
        echo [Error] npm install failed
        pause
        exit /b 1
    )
    echo.
)

echo ============================================
echo   Aemeath Desktop Pet - Dev Mode
echo   First Rust compile may take 1-2 min
echo   Press Ctrl+C to stop
echo ============================================
echo.

npm run tauri:dev

if errorlevel 1 (
    echo.
    echo [Error] Start failed, check logs above
    pause
)

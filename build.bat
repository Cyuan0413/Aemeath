@echo off
chcp 65001 >nul
title 爱弥斯桌宠 - 打包

where npm >nul 2>&1
if errorlevel 1 (
    echo [错误] 未找到 npm，请先安装 Node.js
    pause
    exit /b 1
)

where cargo >nul 2>&1
if errorlevel 1 (
    echo [错误] 未找到 cargo，请先安装 Rust 工具链
    echo        https://rustup.rs
    pause
    exit /b 1
)

if not exist node_modules (
    echo [信息] 正在安装前端依赖...
    npm install
    if errorlevel 1 (
        echo [错误] npm install 失败
        pause
        exit /b 1
    )
    echo.
)

echo ============================================
echo   爱弥斯桌宠 - 开始打包
echo   首次打包约需数分钟，请耐心等待
echo ============================================
echo.

npm run tauri:build

if errorlevel 1 (
    echo.
    echo [错误] 打包失败，请检查上方日志
    pause
    exit /b 1
)

echo.
echo [完成] 打包成功
set "BUNDLE=src-tauri\target\release\bundle"
if exist "%BUNDLE%" (
    echo 正在打开输出目录: %BUNDLE%
    explorer "%BUNDLE%"
)
pause

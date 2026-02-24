@echo off
chcp 65001 >nul
title 爱弥斯桌宠 - Dev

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
    echo [信息] 首次运行，正在安装前端依赖...
    npm install
    if errorlevel 1 (
        echo [错误] npm install 失败
        pause
        exit /b 1
    )
    echo.
)

echo ============================================
echo   爱弥斯桌宠 - 开发模式启动中
echo   首次编译 Rust 约需 1-2 分钟，请耐心等待
echo   按 Ctrl+C 停止
echo ============================================
echo.

npm run tauri:dev

if errorlevel 1 (
    echo.
    echo [错误] 启动失败，请检查上方日志
    pause
)

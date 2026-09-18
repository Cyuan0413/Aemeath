@echo off
setlocal
chcp 65001 >nul

cd /d "%~dp0"

if not exist "node_modules" (
  echo [Aemeath] 正在安装依赖...
  call npm install
  if errorlevel 1 goto :error
)

if not exist "dist\main\index.js" (
  echo [Aemeath] 首次运行，正在构建...
  call npm run build
  if errorlevel 1 goto :error
)

if not exist "dist\renderer\index.html" (
  echo [Aemeath] 检测到渲染构建缺失，正在补全...
  call npm run build
  if errorlevel 1 goto :error
)

echo [Aemeath] 启动中...
call npm run start
goto :eof

:error
echo.
echo [Aemeath] 启动失败，请检查报错信息。
pause
exit /b 1

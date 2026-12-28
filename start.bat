@echo off
chcp 65001 >nul
title 灭鼠行动 本地启动
cd /d %~dp0
where node >nul 2>nul
if errorlevel 1 (
  echo 未检测到 Node.js，请先安装 Node 18+ ：https://nodejs.org/
  pause
  exit /b 1
)
echo 正在启动后端(8893) + 前端(8892)...
start "" http://localhost:8892
node start.js
pause

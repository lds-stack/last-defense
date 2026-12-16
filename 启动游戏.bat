@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo 正在启动「最后防线」本地服务器...
start "" "http://localhost:8090/index.html"
node tools\server.js
pause

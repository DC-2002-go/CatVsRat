#!/bin/bash
# Altare deng-ubuntu 一键部署（在服务器控制台终端执行）
set -e
cd ~
if ! command -v node >/dev/null; then
  curl -fsSL https://deb.nodesource.com/setup_20.x | bash - && apt-get install -y nodejs
fi
if [ -d CatVsRat/.git ]; then cd CatVsRat && git pull; else
  git clone https://github.com/DC-2002-go/CatVsRat.git && cd CatVsRat; fi
cd server
pkill -f "node server.js" || true
nohup node server.js > server.log 2>&1 &
sleep 2
curl -s http://localhost:8893/api/health; echo
# Altare 公网端口 28665 -> 后端 8893 转发（可重复执行，重启后重跑本脚本即恢复）
if command -v socat >/dev/null && ! pgrep -f "socat.*28665" >/dev/null; then
  nohup socat TCP-LISTEN:28665,fork,reuseaddr TCP:127.0.0.1:8893 > socat.log 2>&1 &
  echo "已恢复转发 28665 -> 8893（https://catvsrat.go.altare.global）"
fi
echo "后端已启动 :8893。Altare 控制台 Network/Ports 里把 8893 映射为公网端口后，把对外地址填到前端 CloudStore.baseUrl。"

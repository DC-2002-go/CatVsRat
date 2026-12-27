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
echo "后端已启动 :8893。Altare 控制台 Network/Ports 里把 8893 映射为公网端口后，把对外地址填到前端 CloudStore.baseUrl。"

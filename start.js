// 《灭鼠行动》本地一键启动：一个命令同时起后端(8893) + 前端静态服务(8892)
// 用法：node start.js   （Windows 也可双击 start.bat）
// 数据库：server/data.json（本地 JSON 文件，备份=复制该文件，重置=停服后删除该文件）
const http = require('http'), fs = require('fs'), path = require('path');
const { spawn } = require('child_process');
const ROOT = __dirname, CLIENT = path.join(ROOT, 'client');
const FRONT_PORT = process.env.FRONT_PORT || 8892, BACK_PORT = process.env.PORT || 8893, ADMIN_PORT = process.env.ADMIN_PORT || 8894;

// 后端子进程（server/server.js，数据文件 server/data.json）
const back = spawn(process.execPath, [path.join(ROOT, 'server', 'server.js')],
  { cwd: path.join(ROOT, 'server'), env: { ...process.env, PORT: String(BACK_PORT) }, stdio: 'inherit' });
back.on('exit', c => { console.log('[后端] 已退出 code=' + c); });

// 前端静态服务（零依赖，替代 python -m http.server）
const MIME = { '.html': 'text/html;charset=utf-8', '.js': 'text/javascript;charset=utf-8',
  '.css': 'text/css;charset=utf-8', '.json': 'application/json', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };
const front = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/index.html';
  const file = path.normalize(path.join(CLIENT, p));
  if (!file.startsWith(CLIENT)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (e, data) => {
    if (e) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream',
      'Cache-Control': 'no-cache' });
    res.end(data);
  });
});
const ADMIN = path.join(ROOT, 'admin');
const adminFront = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/index.html';
  const file = path.normalize(path.join(ADMIN, p));
  if (!file.startsWith(ADMIN)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (e, data) => {
    if (e) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream',
      'Cache-Control': 'no-cache' });
    res.end(data);
  });
});
adminFront.listen(ADMIN_PORT, () => console.log(' 管理端:   http://localhost:' + ADMIN_PORT + '（管理员账号登录）'));
adminFront.on('error', e => console.log('[管理端] 启动失败（端口 ' + ADMIN_PORT + ' 可能被占用）: ' + e.message));
front.listen(FRONT_PORT, () => {
  console.log('========================================');
  console.log(' 灭鼠行动 本地运行中');
  console.log(' 游戏地址: http://localhost:' + FRONT_PORT);
  console.log(' 后端接口: http://localhost:' + BACK_PORT + '/api/health');
  console.log(' 数据库:   server/data.json（备份复制它，重置停服后删除它）');
  console.log(' 停止:     Ctrl+C');
  console.log('========================================');
});
front.on('error', e => console.log('[前端] 启动失败（端口 ' + FRONT_PORT + ' 可能被占用）: ' + e.message));
process.on('SIGINT', () => { back.kill(); process.exit(0); });

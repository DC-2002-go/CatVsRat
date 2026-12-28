# 灭鼠行动 CatVsRat

H5 竖版塔防射击肉鸽（750×1334），后续迁移微信/抖音小游戏（Cocos Creator）。
开发前先读项目 skill：`~/workspace/custom-skills/cat_vs_rat_game/SKILL.md`

## 仓库结构

```
CatVsRat/
├── client/                  # 前端（H5，未来小游戏工程根目录）
│   ├── index.html           # 入口
│   ├── src/
│   │   ├── data/            # 数据表（猫/鼠/关卡/技能/装备数值）
│   │   ├── core/            # 存档、账号、战力、音效、数据层(Local/Cloud)
│   │   ├── battle/          # Canvas 战斗引擎（特效/走动/攻击动画）
│   │   └── ui/              # 8 屏 + 登录界面（DOM + CSS）
│   └── assets/
│       ├── model/           # 已验收素材 89 项（猫/鼠/立绘/头像/UI/图标/背景）
│       └── runtime/         # 运行时裁切副本（9-slice 控件等）
├── server/                  # 自建后端（零依赖 Node API，端口 8893）
│   ├── server.js            # 注册/登录/存档/排行榜，scrypt 加盐哈希 + token
│   └── deploy.sh            # 服务器一键部署（云端备用）
├── start.js / start.bat     # 本地一键启动（前端8892+后端8893）
├── assets-src/              # 素材源文件（不入仓，见 .gitignore）
│   ├── raw/                 # 生图原始图
│   ├── model-raw/           # 生图素材表（可复切）
│   └── legacy/              # 旧版切图（已被 model 取代，仅留档）
├── docs/                    # 素材规范与清单 / 账号与数据存储
├── prototype/               # 8 屏原型图（视觉唯一标准）
├── tools/                   # 开发工具脚本（素材引用校验等）
└── screenshots/             # 验收截图（不入仓）
```

## 本地运行（前端+后端+数据库全本地，推荐）

前提：装好 Node.js 18+（https://nodejs.org/）和 Git。

```bash
git clone https://github.com/DC-2002-go/CatVsRat.git
cd CatVsRat
# 以后更新：git pull
```

启动（二选一，一个命令同时起前端+后端）：
- Windows：双击根目录 `start.bat`（自动打开浏览器）
- 命令行：`node start.js`

然后浏览器打开 **http://localhost:8892**，登录页用管理员 `admin` 登录（初始密码见交付汇报），或注册新账号/游客进入。
后端接口 http://localhost:8893/api/health 可验证后端在跑。停止服务在启动窗口按 Ctrl+C。

- 前端默认后端地址 `http://localhost:8893`，注册/登录/存档自动同步到本地后端。
- 本地后端未启动时游戏照常玩，自动降级浏览器本地存档并提示启动方式。
- 数据库是本地文件 `server/data.json`（不入 git）：**备份**=复制该文件；**重置**=停服后删除该文件再启动。
- 只想跑前端：`cd client && python -m http.server 8892`。
- 切回云端后端：浏览器 console 执行 `CloudStore.setBase('https://catvsrat.go.altare.global')`（Altare 关联故障，暂不可用）；切回本地 `CloudStore.setBase('http://localhost:8893')`。

## 说明

- 账号：注册/登录/游客，每用户独立存档，见 `docs/账号与数据存储.md`。
- 素材规范：`docs/素材规范与清单.md`；9-slice 边距：`client/assets/model/ui/nine-slice.json`。
- 小程序迁移：`client/src` 逻辑层与数据表可迁移 Cocos，素材进图集，后端 API 不变。

## 数据库与管理员
- 后端当前 JSON 文件存储（`server/data.json`），选型理由与 SQLite 升级路径见 `docs/账号与数据存储.md`。
- 本地只启动前端即可完整体验（本地存档）；首次进入是登录页，可注册、登录或游客进入。
- 预置管理员账号 `admin`（初始密码见交付汇报，不在仓库明文），账号页可重置存档从头开始、发放资源。

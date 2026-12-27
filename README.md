# 灭鼠行动 CatVsRat
H5 竖版塔防射击肉鸽。开发前先读项目 skill：~/workspace/custom-skills/cat_vs_rat_game/SKILL.md
运行：本目录 `python -m http.server 8892`，浏览器打开 http://localhost:8892
结构：src/data 数据表 / src/core 存档账号战力音效 / src/battle Canvas战斗（技能特效/走动/攻击动画） / src/ui 8屏+登录界面
账号：注册/登录/游客，每用户独立存档，见 docs/账号与数据存储.md
素材：assets/model 89项（规范 docs/素材规范与清单.md），运行时裁切副本 assets/runtime

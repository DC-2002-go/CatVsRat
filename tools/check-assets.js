// 全面校验资源引用是否存在：node tools/check-assets.js
// 覆盖：槽位注册表 builtin+变体、代码字面量路径、CSS url()、
// A/U 完整文件名、动态拼接（角色/鼠/技能/地图/装备/品质/宝石/节点/宝箱等按数据表展开）。
// 背景：2027-01-02 战斗倍速按钮按下态破图——文件都在，是 CSS 变量相对路径解析问题，
// 旧版只查 22 条字面量查不出来；本脚本把动态引用全部展开核对，防同类缺失。
const fs=require('fs'),path=require('path'),vm=require('vm');
const ROOT=path.join(__dirname,'..'),CLIENT=path.join(ROOT,'client');
let miss=0,total=0;const seen=new Set();
function check(p,from){if(!p||/^(https?:|data:|blob:|#)/.test(p))return;
  const rel=p.replace(/^\.\//,'');const key=rel+'|'+from;if(seen.has(key))return;seen.add(key);total++;
  if(!fs.existsSync(path.join(CLIENT,rel))){console.log('MISSING',rel,'in',from);miss++;}}
const read=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
// 1) 数据表展开动态引用
const ctx={console};vm.createContext(ctx);
for(const f of ['registry','cats','rats','skills','levels','items','drops','config','endless','skins','activities'])
  vm.runInContext(read(`client/src/data/${f}.js`),ctx,{filename:f});
vm.runInContext('this.__exp={REG,MAPS,SLOTS,QUALITY}',ctx);const {REG,MAPS,SLOTS,QUALITY}=ctx.__exp;
for(const c of REG.cats)for(const p of [`cats/cat-${c.id}.png`,`cats-back/cat-back-${c.id}.png`,
  `portraits/portrait-${c.id}.png`,`avatars/avatar-${c.id}.png`,`skins/skin-${c.id}.png`,`skins-back/skin-back-${c.id}.png`,
  `icons/icon-elem-${c.elem}.png`])check('assets/model/'+p,'data:cats/'+c.id);
for(const r of Object.values(REG.rats))check(`assets/model/rats/${r.img}.png`,'data:rats/'+r.id);
for(const s of REG.skills){check(`assets/model/icons/${s.icon}.png`,'data:skills/'+s.id);
  check(`assets/model/ui2/skills/${s.id}.png`,'data:skills/'+s.id);check(`assets/model/icons/icon-elem-${s.elem}.png`,'data:skills/'+s.id);}
check('assets/model/ui2/skills/ult.png','data:skills/limit');
for(const it of Object.values(REG.items))check('assets/model/'+it.icon,'data:items/'+it.id);
for(const m of MAPS)for(const p of [`bg/bg-map-${m.season}.webp`,`bg/bg-gate-${m.season}.webp`])check('assets/model/'+p,'data:maps/'+m.name);
for(const s of SLOTS)check(`assets/model/equip/equip-${s.id}.png`,'data:equip/'+s.id);
for(const q of QUALITY)check(`assets/runtime/ui/ui-quality-${q.q}.png`,'data:quality/'+q.q);
for(const t of ['atk','crit','hp','heal'])for(let lv=1;lv<=6;lv++)check(`assets/model/gems/gem-${t}-${lv}.webp`,'data:gems');
for(const st of ['boss','current','done','locked','threshold'])check(`assets/runtime/ui/ui-node-${st}.png`,'data:nodes');
for(const c of ['blue','purple','red'])check(`assets/model/items/item-chest-${c}.png`,'data:chests');
// 2) 槽位注册表 builtin + 变体
const sctx={};vm.createContext(sctx);vm.runInContext(read('client/src/data/asset-slots.js'),sctx);
vm.runInContext('this.__slots=ASSET_SLOTS',sctx);for(const s of sctx.__slots){check(s.builtin,'slot:'+s.slot);for(const v of s.variants||[])check(v.path,'slot-variant:'+s.slot);}
// 3) 代码字面量 + A/U 完整文件名 + CSS url()
function walk(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>
  e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name)]);}
for(const file of [...walk(path.join(CLIENT,'src')),path.join(CLIENT,'index.html')]){
  if(file.endsWith('asset-slots.js'))continue;
  const rel=path.relative(ROOT,file),s=fs.readFileSync(file,'utf8');
  for(const m of s.matchAll(/(?:assets|src)\/[A-Za-z0-9_./-]+\.(?:png|webp|jpg|jpeg|svg|js|css)/g))check(m[0],rel);
  for(const m of s.matchAll(/\bA\+'([A-Za-z0-9_./-]+\.(?:png|webp|jpg|svg))'/g))check('assets/model/'+m[1],rel);
  for(const m of s.matchAll(/\bU\+'([A-Za-z0-9_./-]+\.(?:png|webp|jpg|svg))'/g))check('assets/runtime/ui/'+m[1],rel);
  for(const m of file.endsWith('.css')?s.matchAll(/url\((?!var\()'?([^')]+)'?\)/g):[]){
    const p=path.normalize(path.join(path.dirname(file),m[1]));
    check(path.relative(CLIENT,p),rel+' css-url');}
  for(const m of s.matchAll(/icon:'([A-Za-z0-9_./-]+)'/g))
    check('assets/model/'+(m[1].includes('.')?m[1]:'icons/'+m[1]+'.png'),rel);
}
console.log(`checked ${total} refs, missing ${miss}`);
process.exit(miss?1:0);

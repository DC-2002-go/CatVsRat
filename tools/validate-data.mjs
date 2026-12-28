// 数据校验：node tools/validate-data.mjs —— 检查注册表完整性与素材文件存在（加新角色后先跑这个）
import fs from 'node:fs';import vm from 'node:vm';import path from 'node:path';
const root=path.join(path.dirname(new URL(import.meta.url).pathname),'..');
const ctx={console};vm.createContext(ctx);
for(const f of ['registry','cats','rats','skills','levels','items','drops','config'])
  vm.runInContext(fs.readFileSync(path.join(root,'client/src/data',f+'.js'),'utf8'),ctx,{filename:f});
vm.runInContext('globalThis.__D={CATS,RATS,SKILLS,LEVELS,ITEMS,BONDS,CLS,DROP_TABLES}',ctx);const {CATS,RATS,SKILLS,LEVELS,ITEMS,BONDS,CLS,DROP_TABLES}=ctx.__D;let err=0;
const need=p=>{if(!fs.existsSync(path.join(root,'client',p))){console.log('缺素材',p);err++}};
CATS.forEach(c=>{['cats/cat-','portraits/portrait-','avatars/avatar-'].forEach(d=>need('assets/model/'+d+c.id+'.png'));
  if(!CLS[c.cls]){console.log(c.id,'职业不存在',c.cls);err++}});
Object.values(RATS).forEach(r=>need('assets/model/rats/'+r.img+'.png'));
SKILLS.forEach(s=>need('assets/model/icons/'+s.icon+'.png'));
Object.values(ITEMS).forEach(i=>need('assets/model/'+i.icon));
BONDS.forEach(b=>b.ids.forEach(id=>{if(!CATS.find(c=>c.id===id)){console.log('羁绊猫不存在',id);err++}}));
LEVELS.forEach((l,i)=>{if(l.n!==i+1){console.log('关卡号不连续',l.n);err++}});
for(let n=1;n<=10;n++){const t=DROP_TABLES[n];if(!t){console.log('缺掉落表',n);err++;continue}
 const tot=Object.values(t.quality).reduce((a,b)=>a+b,0);
 if(tot!==1000){console.log('掉落表总权重!=1000',n,tot);err++}
 if(n<10&&t.quality.red){console.log('非BOSS关含red专属',n);err++}
 if(t.equipLv[0]>t.equipLv[1]){console.log('装备等级区间倒置',n);err++}}
console.log(`猫${CATS.length} 鼠${Object.keys(RATS).length} 技能${SKILLS.length} 关卡${LEVELS.length} 道具${Object.keys(ITEMS).length} 羁绊${BONDS.length}，错误${err}`);
process.exit(err?1:0);

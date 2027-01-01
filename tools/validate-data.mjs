// 数据校验：node tools/validate-data.mjs —— 检查注册表完整性与素材文件存在（加新角色后先跑这个）
import fs from 'node:fs';import vm from 'node:vm';import path from 'node:path';
const root=path.join(path.dirname(new URL(import.meta.url).pathname),'..');
const ctx={console};vm.createContext(ctx);
for(const f of ['registry','cats','rats','skills','levels','items','drops','config','endless','skins','activities'])
  vm.runInContext(fs.readFileSync(path.join(root,'client/src/data',f+'.js'),'utf8'),ctx,{filename:f});
vm.runInContext('globalThis.__D={CATS,RATS,SKILLS,LEVELS,ITEMS,BONDS,CLS,DROP_TABLES,MAX_LEVEL,CHAPTERS,SKINS,ACTIVITIES}',ctx);const {CATS,RATS,SKILLS,LEVELS,ITEMS,BONDS,CLS,DROP_TABLES,MAX_LEVEL,CHAPTERS,SKINS,ACTIVITIES}=ctx.__D;let err=0;
const need=p=>{if(!fs.existsSync(path.join(root,'client',p))){console.log('缺素材',p);err++}};
CATS.forEach(c=>{['cats/cat-','portraits/portrait-','avatars/avatar-'].forEach(d=>need('assets/model/'+d+c.id+'.png'));
  if(!CLS[c.cls]){console.log(c.id,'职业不存在',c.cls);err++}});
Object.values(RATS).forEach(r=>need('assets/model/rats/'+r.img+'.png'));
SKILLS.forEach(s=>need('assets/model/icons/'+s.icon+'.png'));
Object.values(ITEMS).forEach(i=>need('assets/model/'+i.icon));
BONDS.forEach(b=>b.ids.forEach(id=>{if(!CATS.find(c=>c.id===id)){console.log('羁绊猫不存在',id);err++}}));
if(LEVELS.length!==MAX_LEVEL){console.log('关卡数!=150',LEVELS.length);err++}
if(CHAPTERS.length!==15){console.log('章节数!=15',CHAPTERS.length);err++}
LEVELS.forEach((l,i)=>{if(l.n!==i+1){console.log('关卡号不连续',l.n);err++}
 const s=((l.n-1)%10)+1;
 if(s===5&&l.gate!=='elite'){console.log('第5关应为精英关',l.n);err++}
 if(s===10&&l.gate!=='BOSS'){console.log('第10关应为BOSS关',l.n);err++}
 if(s===6&&!l.valley){console.log('第6关应为谷底关',l.n);err++}
 if(!(l.rec>0&&l.hp>0&&l.total>0&&l.dur>0)){console.log('关卡数值异常',l.n);err++}});
for(let n=1;n<=MAX_LEVEL;n++){const t=DROP_TABLES[n];if(!t){console.log('缺掉落表',n);err++;continue}
 const tot=Object.values(t.quality).reduce((a,b)=>a+b,0);
 if(tot!==1000){console.log('掉落表总权重!=1000',n,tot);err++}
 if(((n-1)%10)+1!==10&&t.quality.red){console.log('非BOSS关含red专属',n);err++}
 if(t.equipLv[0]>t.equipLv[1]){console.log('装备等级区间倒置',n);err++}
 const tier=Math.ceil(n/10); // 阶数：装等须落在该阶区间 [(阶-1)*10+1,(阶-1)*10+12]
 if(t.equipLv[0]<(tier-1)*10+1||t.equipLv[1]>(tier-1)*10+13){console.log('装等超出阶数区间',n,tier,t.equipLv);err++}
 if(n>10&&t.quality.grey){console.log('2阶起不应掉白色',n);err++}}
let skinN=0;CATS.forEach(c=>{const list=SKINS[c.id]||[];skinN+=list.length;
 if(list.length<2){console.log(c.id,'皮肤少于2套',list.length);err++}
 if(!list[0]||list[0].source!=='default'){console.log(c.id,'首套皮肤应为默认');err++}
 list.forEach(sk=>{for(const k of['atk','hp','crit','power','spd','heal'])if(k in sk||k in sk.fx){console.log('皮肤禁止数值字段',sk.id,k);err++}
  for(const k of['aura','shot','core','muzzle','ult','entry'])if(!/^#[0-9a-f]{6}$/i.test(sk.fx[k]||'')){console.log('皮肤特效色异常',sk.id,k);err++}
  if(sk.source==='gem'&&!(sk.price>0)){console.log('钻石皮肤缺价格',sk.id);err++}
  if(sk.source==='milestone'&&!(sk.wave>0)){console.log('里程碑皮肤缺波次',sk.id);err++}
  if(sk.img){need('assets/model/'+sk.img);for(const k of['proj','boom','kill','ultShape'])if(!sk.fx[k]){console.log('炫酷皮肤缺形态字段',sk.id,k);err++}}})});
ACTIVITIES.forEach(a=>{need('assets/model/'+a.icon);
 if(a.type==='claim'&&!a.reward){console.log('活动claim缺reward',a.id);err++}
 if(a.type==='page'&&!a.open){console.log('活动page缺open',a.id);err++}
 if(a.startAt&&a.endAt&&a.startAt>a.endAt){console.log('活动日期倒置',a.id);err++}});
console.log(`猫${CATS.length} 活动${ACTIVITIES.length} 皮肤${skinN} 鼠${Object.keys(RATS).length} 技能${SKILLS.length} 关卡${LEVELS.length} 道具${Object.keys(ITEMS).length} 羁绊${BONDS.length}，错误${err}`);
process.exit(err?1:0);

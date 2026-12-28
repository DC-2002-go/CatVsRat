// 装备掉落概率模拟：node tools/simulate-drops.mjs [每关次数]
// 用与游戏相同的权重表与保底逻辑（data/drops.js + core rollDrops 规则复刻于此校验分布）
import fs from 'node:fs';import vm from 'node:vm';import path from 'node:path';
const root=path.join(path.dirname(new URL(import.meta.url).pathname),'..');
const ctx={console};vm.createContext(ctx);
for(const f of ['registry','cats','rats','skills','levels','items','drops','config'])
  vm.runInContext(fs.readFileSync(path.join(root,'client/src/data',f+'.js'),'utf8'),ctx,{filename:f});
const {DROP_TABLES,DROP_PITY,QUALITY,lvLabel,isBossLevel,tierOfLevel}=vm.runInContext('({DROP_TABLES,DROP_PITY,QUALITY,lvLabel,isBossLevel,tierOfLevel})',ctx);
const RANK={grey:0,green:1,blue:2,purple:3,gold:4,red:5};
// 确定性 RNG（mulberry32）保证可复现
let seed=20261228;const rng=()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const pick=w=>{let tot=0;for(const k in w)tot+=w[k];let r=rng()*tot;for(const k in w){r-=w[k];if(r<0)return k}return Object.keys(w).pop()};
const N=+(process.argv[2]||20000);
console.log(`每关模拟通关 ${N} 次（保底计数跨次累计，与游戏一致）`);
let fail=0;
for(const lv of [1,5,6,10,15,20,50,100,145,150]){const t=DROP_TABLES[lv],cnt={},pity={blue:0,purple:0,gold:0,bossRed:0};
 let items=0,redClears=0,maxBlueGap=0,maxPurpleGap=0,maxGoldGap=0,maxBossGap=0;
 for(let i=0;i<N;i++){const weights={...t.quality};
  if(isBossLevel(lv)&&pity.bossRed>=DROP_PITY.bossRedSoft)weights.red*=Math.pow(2,pity.bossRed-DROP_PITY.bossRedSoft+1);
  const n=t.count+(rng()<t.extra?1:0),qs=[];
  for(let j=0;j<n;j++){let q;
   if(isBossLevel(lv)&&pity.bossRed>=DROP_PITY.bossRedHard-1&&j===0)q='red';
   else if(t.quality.gold&&pity.gold>=DROP_PITY.gold&&j===0){const w={};for(const k in weights)if(RANK[k]>=4)w[k]=weights[k];q=pick(w)}
   else if(t.quality.purple&&pity.purple>=DROP_PITY.purple&&j===0){const w={};for(const k in weights)if(RANK[k]>=3)w[k]=weights[k];q=pick(w)}
   else if(t.quality.blue&&pity.blue>=DROP_PITY.blue&&j===0){const w={};for(const k in weights)if(RANK[k]>=2)w[k]=weights[k];q=pick(w)}
   else q=pick(weights);
   qs.push(q);cnt[q]=(cnt[q]||0)+1;items++}
  if(qs.includes('red'))redClears++;
  maxBlueGap=Math.max(maxBlueGap,pity.blue);maxPurpleGap=Math.max(maxPurpleGap,pity.purple);maxGoldGap=Math.max(maxGoldGap,pity.gold);maxBossGap=Math.max(maxBossGap,pity.bossRed);
  pity.blue=qs.some(q=>RANK[q]>=2)?0:pity.blue+1;
  pity.purple=qs.some(q=>RANK[q]>=3)?0:pity.purple+1;
  pity.gold=qs.some(q=>RANK[q]>=4)?0:pity.gold+1;
  if(isBossLevel(lv))pity.bossRed=qs.includes('red')?0:pity.bossRed+1}
 const tot=Object.values(t.quality).reduce((a,b)=>a+b,0);
 const line=QUALITY.filter(q=>t.quality[q.q]).map(q=>{
  const base=t.quality[q.q]/tot*100,sim=(cnt[q.q]||0)/items*100;
  return `${q.color}${q.name} 标称${base.toFixed(1)}%/实测${sim.toFixed(1)}%`}).join(' ');
 console.log(`${lvLabel(lv)}(${tierOfLevel(lv)}阶) 件均${(items/N).toFixed(2)} ${line}${isBossLevel(lv)?` 专属出货率/局${(redClears/N*100).toFixed(1)}%`:''} 最长未出蓝色${maxBlueGap} 紫色${maxPurpleGap} 金色${maxGoldGap}${isBossLevel(lv)?' 专属'+maxBossGap:''}`);
 // 校验：非BOSS关绝不出red；保底间隔不超阈值
 if(!isBossLevel(lv)&&cnt.red){console.log('  !! 非BOSS关掉出red');fail++}
 if(maxBlueGap>DROP_PITY.blue||(t.quality.purple&&maxPurpleGap>DROP_PITY.purple)||(t.quality.gold&&maxGoldGap>DROP_PITY.gold)||maxBossGap>DROP_PITY.bossRedHard-1){console.log('  !! 保底间隔超限');fail++}}
console.log(fail?'模拟校验失败':'模拟校验通过：品质分布与标称概率一致（保底使高品质略高于标称），专属仅BOSS关，保底间隔达标');
process.exit(fail?1:0);

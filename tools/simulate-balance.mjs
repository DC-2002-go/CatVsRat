// 天赋流派平衡模拟（2027-01-02 数值+难度同批）：node tools/simulate-balance.mjs
// 直接加载真实 battle.js tick/hitRat 跑固定流派选法，验证多流派通关带宽与无尽到达波次。
// 边界：固定选法是流派上限；未模拟猫爪拍击/集火/开局补给（实际只会更好）；大招满自动释放。
import fs from 'node:fs';import vm from 'node:vm';import path from 'node:path';
const root=path.join(path.dirname(new URL(import.meta.url).pathname),'..');
let seed=1;const rng=()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const ctx={console,performance,requestAnimationFrame:()=>0,cancelAnimationFrame:()=>{},setTimeout:(f)=>0,
 Image:class{},document:{createElement:()=>({getContext:()=>({})})},
 VIEW_H:1334,A:'assets/',assetUrl:s=>s,toast:()=>{},$:()=>null,
 AudioSys:{setScene:()=>{}},SFX:new Proxy({},{get:()=>()=>{}}),
 clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),rnd:(a,b)=>a+rng()*(b-a),ri:(a,b)=>Math.floor(a+rng()*(b-a+1)),
 S:{lineup:['daju','yeying','tuantuan'],cats:{},items:{},stars:{},progress:151,selLevel:150,wins:0,fish:0,coin:0,ticket:0,gem:0,expBooks:0,bag:[],endless:null,stats:{}},
 equipStatsFor:()=>({atk:ctx.__equipAtk||0,crit:0,hp:0,heal:0,power:0}),
 teamPower:()=>ctx.__power||1750,activeBonds:()=>[],
 equippedSkin:()=>({fx:{shot:'#fff',core:'#fff',muzzle:'#fff',proj:'flame',boom:'#fff',kill:'',ult:'#fff',entry:'#fff',aura:'#fff'}}),
 isPremiumSkin:()=>false,
 // 结算层桩（只记录结果，不发奖）
 clearRewards:()=>({fish:0,coin:0,ticket:0,gem:0}),rollDrops:()=>({drops:[],notes:[]}),rollGemDrops:()=>[],
 trackStat:()=>{},catExpReward:()=>0,playerExpForLevel:()=>0,gainPlayerExp:()=>({gain:0,ups:0}),
 gainCatExp:()=>({gain:0,ups:0}),expBookReward:()=>0,firstClearReward:()=>({fish:0,coin:0,ticket:0,gem:0,expBooks:0}),
 save:()=>{},checkMilestoneSkins:()=>[],addGem:()=>{},weightedPick:o=>Object.keys(o)[0],mkEquip:()=>({}),
 playerLv:()=>150,chapterOf:n=>Math.ceil(n/10),tierOfLevel:n=>Math.ceil(n/10),dropTableOf:()=>({quality:{},equipLv:[1,1]}),
 SLOTS:[{id:'claw'}],GEM_W:{atk:1}};
ctx.globalThis=ctx;ctx.Math=Object.assign(Object.create(Math),{random:rng});vm.createContext(ctx);
for(const f of ['registry','cats','rats','skills','levels','items','drops','config','endless','skins'])
 vm.runInContext(fs.readFileSync(path.join(root,'client/src/data',f+'.js'),'utf8'),ctx,{filename:f});
vm.runInContext(fs.readFileSync(path.join(root,'client/src/battle/battle.js'),'utf8'),ctx,{filename:'battle'});
vm.runInContext('globalThis.catById=id=>CATS.find(c=>c.id===id);globalThis.__B=()=>B;globalThis.__start=startBattle;globalThis.__tick=tick;globalThis.__apply=applySkill;globalThis.__cast=castUlt;globalThis.__retreat=retreatEndless',ctx);
const LEVELS=vm.runInContext('LEVELS',ctx),SKILLS=vm.runInContext('SKILLS',ctx);
const BUILDS={
 '纯多目标':['multi','pierce','chain','splash','multi','pierce','bolt','splash','pierce','chain','splash','atk','speed','crit'],
 '穿透':['pierce','atk','pierce','speed','pierce','crit','dmg','atk','speed','crit','dmg','atk','speed','crit'],
 '溅射':['splash','atk','splash','speed','splash','crit','dmg','atk','speed','crit','dmg','atk','speed','crit'],
 '分裂连锁':['multi','chain','multi','bolt','chain','atk','speed','crit','dmg','atk','speed','crit','dmg','atk'],
 '单体':['atk','speed','crit','dmg','atk','speed','crit','dmg','atk','speed','crit','dmg','ult','hp'],
 '无多目标':['atk','speed','crit','dmg','burn','poison','ice','atk','speed','crit','burn','poison','ice','dmg'],
 '元素':['burn','poison','burn','poison','atk','burn','poison','speed','crit','dmg','atk','speed','crit','dmg'],
 '冰控':['atk','ice','freeze','ice','ice','speed','crit','dmg','atk','speed','crit','dmg','atk','speed'],
 '混合':['multi','pierce','splash','chain','atk','speed','crit','burn','atk','speed','crit','dmg','atk','speed']};
function expected(n){ // 与 simulate-levels 同口径预期养成
 const lv=Math.min(60,1+9*(1-Math.exp(-(n-1)/8))+Math.max(0,n-10)*0.36);
 const star=1+Math.min(4,(n-1)/42),tier=Math.ceil(n/10),stage=((n-1)%10)+1;
 const F=(1.25+0.35*Math.sqrt(Math.max(0,tier-1))+0.33*Math.max(0,tier-1))*(0.94+0.012*stage);
 const u=Math.min(1,Math.max(0,(n-10)/140));
 const mul=n<=10?1.3+0.29*n:3.3+2.2*u+(stage===10?0.55:stage===5?0.35:stage===6?0.15:0);
 const fill=Math.min(1,Math.max(0,(n-1)/9)*0.85+(n>10?0.15:0));
 const equipAtk=(6*24*mul*F*0.45+6*2.6*F*Math.sqrt(mul)*Math.min(1,0.35+u))*fill;
 return{lv:Math.round(lv),star:Math.max(1,Math.round(star)),equipAtk};}
function run(levelN,buildName,sd,endlessWave,low){
 seed=sd;const picks=[...BUILDS[buildName]];let result=null;
 const exp=low?{lv:9,star:1,equipAtk:60}:expected(endlessWave?25:levelN);
 ctx.__equipAtk=exp.equipAtk;ctx.__power=1750;
 for(const id of ctx.S.lineup)ctx.S.cats[id]={lv:exp.lv,star:exp.star,owned:true};
 ctx.S.endless=null;
 const ui={buildBattle:()=>{},banner:()=>{},updateHud:()=>{},
  showRevive:b=>{b.paused=false;vm.runInContext('endBattle(false)',ctx)},
  showChoice:b=>{b.paused=false;let id=null;
   while(picks.length){const c=picks.shift();const sk=SKILLS.find(s=>s.id===c);
    if((b.stacks[c]||0)<(sk.max||3)){id=c;break}}
   if(!id)id=['atk','speed','crit','dmg'].find(c=>(b.stacks[c]||0)<3)||'exp';
   ctx.__apply(SKILLS.find(s=>s.id===id))},
  showResult:r=>{result=r},showEndlessResult:r=>{result=r}};
 const level=endlessWave?{n:0,chapter:1,rec:1750,total:999999,dur:999999,hp:3200,dmg:2.3,spd:1.18,name:'鼠潮无尽'}
  :{...LEVELS[levelN-1]};
 ctx.__start(level,ui,endlessWave?{endless:{tier:1,scored:false,startWave:1,seed:12345,affix:vm.runInContext('ENDLESS_AFFIXES[3]',ctx)}}:{});
 const B=ctx.__B();let steps=0;
 while(!B.over&&steps<60*900){ctx.__tick(1/30);steps++;
  B.cats.forEach((c,i)=>{if(c.ult>=100)ctx.__cast(i)});
  if(B.paused&&!B.over)B.paused=false; // 三选一已在 showChoice 同步处理
  if(endlessWave&&B.endless&&B.endless.wave>endlessWave){result={reached:B.endless.wave,defRatio:B.def/B.defMax,kills:B.kills,time:B.t};break}}
 if(!result)result={win:false,tier:0,defRatio:B.def/B.defMax,kills:B.kills,time:B.t,reached:B.endless?B.endless.wave:0};
 result.defRatio=result.defRatio??(B.def/B.defMax);result.time=result.time??B.t;result.kills=result.kills??B.kills;
 result.reached=result.reached??(B.endless?B.endless.wave:0);
 return result;}
let err=0;
console.log('主线固定流派（预期养成，5种子/格，通关/平均星/防线%）');
for(const n of[10,25,50,100,150]){
 const cells=[];
 for(const name of Object.keys(BUILDS)){
  let wins=0,stars=0,def=0;for(let s=0;s<5;s++){const r=run(n,name,1000+n*17+s*131);
   if(r.win)wins++;stars+=r.tier||0;def+=r.defRatio}
  cells.push(`${name} ${wins}/5 ★${(stars/5).toFixed(1)} 防${Math.round(def/5*100)}%`);
  if(n<=25&&wins<3){console.log(`⚠ ${n}关 ${name} 通关 ${wins}/5`);err++}}
 console.log(n+'关',cells.join(' | '));}
console.log('无尽固定流派（25关预期养成阵容，跑到防线攻破或40波）');
for(const name of Object.keys(BUILDS)){
 let reach=0;for(let s=0;s<3;s++){const r=run(0,name,5000+s*977,40);reach+=r.reached}
 console.log(name,'平均到达波次',(reach/3).toFixed(1));}
console.log('无尽低战力（Lv9/1星/低装备，约用户16波截图阵容）');
for(const name of Object.keys(BUILDS)){
 let reach=0;for(let s=0;s<3;s++){const r=run(0,name,7000+s*613,40,true);reach+=r.reached}
 console.log(name,'平均到达波次',(reach/3).toFixed(1));}
console.log(err?`平衡模拟发现 ${err} 处超标`:'平衡模拟通过：25关内各流派可通关');
process.exit(err?1:0);

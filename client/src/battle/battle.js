// 战斗引擎：Canvas 渲染（素材图）+ DOM HUD
// 技能特效：灼烧火焰粒子/冰冻冰晶/电链闪电/毒泡/溅射爆炸，选了什么看得见什么
// 动画：鼠走动（起伏+摇摆+挤压+脚步尘土）、猫攻击动作（后坐/前扑/武器闪光）
// 差异化：每名角色弹道形态/颜色/效果不同（见 CAT_SHOT）
const IMG={};
function loadImg(key,src){return new Promise(r=>{const i=new Image();i.onload=()=>{IMG[key]=i;r()};i.onerror=()=>{if(i.src!==new URL(src,location.href).href){i.onerror=()=>r();i.src=src}else r()};i.src=assetUrl(src)})}
async function preload(){const jobs=[];
 CATS.forEach(c=>{jobs.push(loadImg('cat-'+c.id,A+'cats/cat-'+c.id+'.png'));jobs.push(loadImg('skin-'+c.id,A+'skins/skin-'+c.id+'.png'));jobs.push(loadImg('cat-back-'+c.id,A+'cats-back/cat-back-'+c.id+'.png'));jobs.push(loadImg('skin-back-'+c.id,A+'skins-back/skin-back-'+c.id+'.png'))});
 Object.keys(RATS).forEach(k=>jobs.push(loadImg('rat-'+k,A+'rats/'+RATS[k].img+'.png')));
 ['fire','ice','bolt','poison'].forEach(e=>jobs.push(loadImg('icon-'+e,A+'icons/icon-elem-'+e+'.png')));
 jobs.push(loadImg('bg',A+'bg/bg-battle-2x.webp'));
 MAP_SEASONS.forEach(sn=>jobs.push(loadImg('bg-'+sn,A+'bg/bg-map-'+sn+'.webp')));['spring','autumn','winter','night','canyon','castle'].forEach(sn=>jobs.push(loadImg('gate-'+sn,A+'bg/bg-gate-'+sn+'.webp')));
 await Promise.all(jobs)}
// 攻击形态/动作由猫配置派生（data/cats.js 的 shot/atkStyle），加新角色不改这里
const CAT_SHOT=Object.fromEntries(CATS.map(c=>[c.id,c.shot]));
const ATK_STYLE=Object.fromEntries(CATS.map(c=>[c.id,c.atkStyle]));
let B=null;
/* 性能P0：辉光预渲染贴图替代 shadowBlur；静态背景离屏缓存；帧率自适应粒子上限 */
const GLOW={};
function glowSprite(color){if(GLOW[color])return GLOW[color];const c=document.createElement('canvas');c.width=c.height=128;
 const g=c.getContext('2d'),gr=g.createRadialGradient(64,64,2,64,64,64);
 gr.addColorStop(0,'rgba(255,255,255,.95)');gr.addColorStop(.35,color);gr.addColorStop(1,'rgba(0,0,0,0)');
 g.fillStyle=gr;g.fillRect(0,0,128,128);return GLOW[color]=c}
function drawGlow(ctx,x,y,r,color,alpha){ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=alpha==null?1:alpha;
 ctx.drawImage(glowSprite(color),x-r,y-r,r*2,r*2);ctx.restore()}
let STATIC_LAYER=null,STATIC_KEY='';
/* 怪物入口合理性：鼠从远处地面沿土路走出、由远到近透视放大，无鼠洞、不从天空凭空出现 */
const spawnY=()=>70; // 平直路面到顶，鼠从顶部走进来
const defY=()=>Math.round(VIEW_H*.855); // 防线=底部薄城墙上沿，怪物区占约86%
const roadCX=prog=>375; // 平直路面，中心线笔直
function assignSpawn(r,rand){const rnd01=rand||Math.random;
 r.lane=(rnd01()*2-1)*300; // 车道占满平直路面全宽
 r.x=roadCX(0)+r.lane*.95;r.y=spawnY()+(rnd01()-.5)*14;
 r.emerge=.35;r.emergeMax=.35; // 远处淡入，避免凭空弹出
 return r}
function drawWideRoad(g,season){ // 沿原土路柔和扩宽：多层羽化半透明带，保留地图原样式（已通过预览58）
 const top=spawnY()-64,bot=VIEW_H-336; // 平台上沿
 const layers=[ // [扩宽倍率, alpha] 外层最淡做羽化
  [1.34,.10],[1.20,.13],[1.07,.16],[.95,.19]];
 const tint=season==='winter'?'232,238,244':season==='night'?'196,178,150':'238,214,164';
 for(const [mul,alpha] of layers){
  const hwTop=64*mul,hwBot=196*mul;
  g.beginPath();
  g.moveTo(roadCX(0)-hwTop,top);
  g.bezierCurveTo(roadCX(.3)-hwTop*1.55,top+(bot-top)*.32,roadCX(.62)-hwBot*.82,top+(bot-top)*.62,roadCX(1)-hwBot,bot);
  g.lineTo(roadCX(1)+hwBot,bot);
  g.bezierCurveTo(roadCX(.62)+hwBot*.82,top+(bot-top)*.62,roadCX(.3)+hwTop*1.55,top+(bot-top)*.32,roadCX(0)+hwTop,top);
  g.closePath();
  const gr=g.createLinearGradient(0,top,0,bot);
  gr.addColorStop(0,`rgba(${tint},${alpha*.55})`);gr.addColorStop(.45,`rgba(${tint},${alpha})`);gr.addColorStop(1,`rgba(${tint},${alpha*1.12})`);
  g.fillStyle=gr;g.fill()}
 // 路面碎石/车辙细节（静态预合成，确定性伪随机避免每帧变化）
 let seed=12345;const sr=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648};
 for(let i=0;i<130;i++){const prog=Math.pow(sr(),.8),y=top+prog*(bot-top);
  const hw=(64+(196-64)*prog)*.92,x=roadCX(prog)+(sr()*2-1)*hw;
  g.fillStyle=sr()<.5?'rgba(176,138,84,.20)':'rgba(255,240,205,.22)';
  g.beginPath();g.ellipse(x,y,3+prog*8,2+prog*4.5,0,0,7);g.fill()}
 g.strokeStyle='rgba(166,126,70,.16)';g.lineCap='round';
 [-.42,.42].forEach(off=>{g.lineWidth=7;g.beginPath();
  for(let i=0;i<=20;i++){const prog=i/20,y=top+prog*(bot-top),hw=64+(196-64)*prog;
   const x=roadCX(prog)+off*hw;i?g.lineTo(x,y):g.moveTo(x,y)}g.stroke()});
}
function staticLayer(){const season=(B.level.n?MAPS[mapOf(B.level.n)-1].season:MAP_SEASONS[((B.level.chapter||1)-1)%4]),key=season+'|'+(B.level.n?mapOf(B.level.n):0)+'|'+VIEW_H+'|'+(IMG['bg-'+season]?'1':'0');
 if(STATIC_LAYER&&STATIC_KEY===key)return STATIC_LAYER;
 const c=document.createElement('canvas');c.width=750;c.height=VIEW_H;const g=c.getContext('2d');
 const gateKey=B.level.n?['spring','autumn','winter','night','canyon','castle'][mapOf(B.level.n)-1]:season;const gate=IMG['gate-'+gateKey];
 if(gate){g.drawImage(gate,0,0,750,VIEW_H);STATIC_LAYER=c;STATIC_KEY=key;return c} // 平直路面+底部薄城墙整图
 const im=IMG['bg-'+season]||IMG.bg;
 if(im){const sc=Math.max(750/im.width,VIEW_H/im.height)*1.06,dw=im.width*sc,dh=im.height*sc;
  g.drawImage(im,(750-dw)/2,(VIEW_H-dh)/2-46,dw,dh)} // 背景上移压天空，地面占画面主体
 const py=VIEW_H-336;
 /* 战斗场景用地图原景，沿原土路柔和扩宽（预览58已通过）；鼠从远处沿路走出 */
 drawWideRoad(g,season);
 const gr=g.createRadialGradient(375,300,80,375,560,820);
 gr.addColorStop(0,'rgba(255,205,110,.14)');gr.addColorStop(.55,'rgba(255,180,80,0)');gr.addColorStop(1,'rgba(50,25,0,.26)');
 g.fillStyle=gr;g.fillRect(0,0,750,VIEW_H);
 /* 木质战斗平台：横向木板+板缝+钉子+前沿高光（去掉棋盘格） */
 g.beginPath();g.moveTo(30,py);g.lineTo(720,py);g.lineTo(750,VIEW_H);g.lineTo(0,VIEW_H);g.closePath();
 const wg=g.createLinearGradient(0,py,0,VIEW_H);wg.addColorStop(0,'#e0aa62');wg.addColorStop(.3,'#c1843c');wg.addColorStop(1,'#8a551e');
 g.fillStyle=wg;g.fill();g.save();g.clip();
 for(let i=0;i<6;i++){const y=py+i*(VIEW_H-py)/6,h=(VIEW_H-py)/6;
  g.fillStyle=i%2?'rgba(255,220,160,.10)':'rgba(90,50,12,.08)';g.fillRect(0,y,750,h);
  g.fillStyle='rgba(80,44,10,.55)';g.fillRect(0,y+h-4,750,4);
  g.fillStyle='rgba(255,232,185,.5)';g.fillRect(0,y,750,3);
  for(let k=0;k<5;k++){const x=70+k*155+(i%2)*46; // 木纹
   g.strokeStyle='rgba(120,70,25,.28)';g.lineWidth=3;g.beginPath();
   g.moveTo(x,y+h*.55);g.bezierCurveTo(x+34,y+h*.35,x+66,y+h*.72,x+104,y+h*.5);g.stroke()}
  g.fillStyle='rgba(70,40,14,.8)';
  [44,706].forEach(x=>{g.beginPath();g.arc(x,y+h/2,6,0,7);g.fill()})} // 钉子
 g.restore();
 g.fillStyle='rgba(255,226,160,.75)';g.fillRect(24,py-5,702,8);
 g.fillStyle='rgba(70,38,8,.4)';g.fillRect(0,py-18,750,13);
 STATIC_LAYER=c;STATIC_KEY=key;return c}
const qMul=()=>!B?1:B.quality===2?.38:B.quality===1?.65:1;
const hexRgb=h=>{const n=parseInt(h.slice(1),16);return((n>>16)&255)+','+((n>>8)&255)+','+(n&255)};
const knockResist=r=>r.d.special==='boss'?0.08:r.d.special==='elite'?0.35:(r.type==='tank'||r.type==='shield')?0.6:1;
const applyKnock=(r,base)=>{r.knockV=Math.max(r.knockV||0,base*knockResist(r))};
const bossMechOf=n=>['summon','armor','enrage'][(Math.ceil(n/10)-1)%3]; // 每章BOSS轮换机制
function startBattle(level,ui,opts){
 AudioSys.setScene(opts&&opts.endless?'endless':'battle');
 opts=opts||{};
 const power=teamPower(), ratio=power/level.rec;
 const total=level.total, dur=level.dur; // 难度表见 config LEVELS：随玩家成长提升
 const defBase=Math.round(8500*(level.n>25?1+0.012*(level.n-25):1)); // 防线耐久25关后每关+1.2%（装备生命口径）
 B={level,ui,t:0,spawned:0,total,dur,kills:0,defMax:defBase,def:defBase,exp:0,expNeed:8,lv:1,
  rats:[],bullets:[],texts:[],parts:[],rings:[],zaps:[],flashes:[],booms:[],corpses:[],speed:1,paused:false,over:false,refresh:2,stacks:{},
  mods:{atk:1,spd:1,crit:0,critDmg:1.8,multi:0,pierce:0,splashLv:0,burn:0,ice:0,chain:0,poison:0,ultRate:1,expMul:1,eliteMul:1,fullHpMul:1,freezeT:0,defAtk:0},supply:opts.supply||null,
  lineup:S.lineup.slice(),cats:S.lineup.map((id,i)=>{const c=catById(id),st=S.cats[id];
   const xs=S.lineup.length===1?[375]:S.lineup.length===2?[290,460]:[205,375,545]; // 站位收紧
   const skin=equippedSkin(id);return{id,c,skin,x:xs[i],y:Math.round(VIEW_H*.905)-96, // 脚踏城墙平台，y=身体中心，脚底=VIEW_H*.905
   cd:rnd(0,.4),ult:rnd(20,35),ultRateMul:st.star>=3?1.15:1,star:st.star,atkAnim:0,ultAnim:0,phase:rnd(0,6.28),
    atk:(c.atk*(1+(st.lv-1)*.055)+equipStatsFor(id).atk*.9)*0.68, // 基础攻击系数0.68（2027-01-02数值+难度同批）
    spd:c.spd,crit:c.crit+equipStatsFor(id).crit,healBonus:equipStatsFor(id).heal}}),
  bannerShown:{},quality:0,frameEma:16,hudT:0,shake:0,hitStop:0,skinFxCount:0,focus:null,focusT:0,pawCd:0,pawFx:null,last:performance.now(),raf:0,freezeCd:20};
 B.defMax+=Math.round(S.lineup.reduce((a,id)=>a+equipStatsFor(id).hp,0)*1.6);
 if(B.supply==='def')B.defMax=Math.round(B.defMax*1.15);
 if(B.supply==='atk')B.mods.atk*=1.08;
 if(B.supply==='exp')B.mods.expMul*=1.20;
 if(!opts.endless){const af=affixOf(level.n);if(af.expMul)B.mods.expMul*=af.expMul}
 B.def=B.defMax;
 if(opts.endless){const e=opts.endless;
  B.endless={tier:e.tier,scored:!!e.scored,runId:e.runId||null,seed:e.seed||1,
   affix:e.affix||endlessWeek().affix,power:power,startWave:e.startWave,wave:e.startWave,
   waveSpawned:0,waveTotal:0,waveKills:0,waveStartT:0,clearedWaves:[],speedWaves:[],
   killScoreByWave:{},pendingChoices:0,limitCount:0,healedWave:0,specials:[],retreat:false,
   rng:endlessRng(e.seed||1)};
  B.refresh=e.scored?1:2; // 排名挑战免费刷新1次且禁用钻石刷新；练习2次
  B.total=999999;B.dur=999999;
  setupEndlessWave(B.endless.wave,true);
 }
 if(activeBonds().length)B.mods.atk*=1.08;
 ui.buildBattle(B);
 // 皮肤入场特效：光环扩散+粒子（纯表现，不影响数值）
 B.cats.forEach((cat,i)=>{const fx=cat.skin.fx;
  B.rings.push({x:cat.x,y:cat.y-30,r:18,life:.8,color:hexRgb(fx.entry),grow:360});
  for(let k=0;k<22;k++){const aa=k/22*6.283;B.parts.push({x:cat.x,y:cat.y-30,vx:Math.cos(aa)*rnd(90,240),vy:Math.sin(aa)*rnd(90,240)-70,life:rnd(.4,.8),color:fx.entry,r:rnd(3,7),grav:60})}
  if(isPremiumSkin(cat.skin)){B.skinFxCount++;for(let k=0;k<46;k++)B.parts.push({x:cat.x+rnd(-52,52),y:cat.y+70,vx:rnd(-24,24),vy:rnd(-560,-260),life:rnd(.45,.9),color:k%3?fx.entry:fx.core,r:rnd(3,8),grav:160,shape:fx.proj})}});
 if(B.endless){B.ui.banner('第 '+B.endless.wave+' 波 · '+B.endless.affix.name)}
 else{const initN=level.n<=2?10:12;for(let i=0;i<initN;i++){spawnRat();const r=B.rats[i];
   // 初始鼠群只分布在远处路段（prog≤0.36），禁止一开局就贴到防线/角色脸上
   const prog=(i%5)/5*.30+Math.floor(i/5)*.06;r.y=spawnY()+18+prog*(defY()-spawnY()-190);
   const pp=clamp((r.y-spawnY())/(defY()-spawnY()),0,1);r.x=roadCX(pp)+r.lane*(.95+.05*pp)+rnd(-16,16);r.emerge=0}}
 B.raf=requestAnimationFrame(loop);
}
function spawnRat(){
 const n=B.level.n,p=B.spawned/B.total;let type='normal';
 const boss=Object.values(RATS).find(r=>r.special==='boss'),elite=Object.values(RATS).find(r=>r.special==='elite');
 if(boss&&B.level.gate==='BOSS'&&B.spawned===B.total-1)type=boss.id;
 else if(elite&&((B.level.gate==='elite'&&p>.55&&B.spawned%41===0)||(B.level.gate==='BOSS'&&p>.8&&B.spawned%53===0)||(n>=7&&p>.93&&B.spawned%37===0)))type=elite.id;
 else{const pool=Object.values(RATS).filter(r=>!r.special&&n>=(r.unlock||1));
  const af=affixOf(n);
  const wOf=r=>{let w=(r.weight||10)*Math.pow(r.wCh||1,B.level.chapter-1);
   if(r.id==='baby'&&af.babyMul)w*=af.babyMul;
   if(r.id==='bomber'&&af.bomberMul)w*=af.bomberMul;
   if((r.id==='tank'||r.id==='shield')&&af.tankMul)w*=af.tankMul;return w};
  let tw=pool.reduce((a,r)=>a+wOf(r),0),roll=Math.random()*tw;
  for(const r of pool){roll-=wOf(r);if(roll<=0){type=r.id;break}}}
 const d=RATS[type],af=affixOf(n);
 // 统一口径：hp=关卡基础血×鼠倍率（鼠王18）；BOSS不吃gate/波次放大，精英保留波次
 const hp=B.level.hp*d.hp*(af.hpMul||1)*(d.special==='boss'?(1+(B.level.chapter-1)*0.45):(0.85+p*.5)); // BOSS章节缩放: 后期装备成长快于关卡血
 const rat=assignSpawn({type,d,x:375,y:spawnY(),hp,maxHp:hp,spd:d.spd*1.22*B.level.spd*(af.spdMul||1)*rnd(.85,1.15),
  slow:0,slowT:0,burnT:0,burnDps:0,poisonT:0,poisonDps:0,frozen:0,wob:rnd(0,6.28),flash:0,
  phase:rnd(0,6.28),fxAcc:0,dotAcc:0,dotShow:0,knockV:0});
 if(type==='boss'){rat.bossMech=bossMechOf(n);rat.summoned70=false;rat.summoned40=false;rat.bossT=0;rat.enrageT=0;
  B.bossSpawnT=B.t;B.ui.banner('BOSS 来袭 · '+({summon:'召唤机制',armor:'护甲阶段',enrage:'狂暴机制'}[rat.bossMech]))}
 B.rats.push(rat);
 B.spawned++;
}
function spawnSummonRat(boss){ // BOSS召唤幼鼠（不计入关卡总量）
 const d=RATS.baby,hp=B.level.hp*d.hp;
 B.rats.push(assignSpawn({type:'baby',d,x:boss.x+rnd(-90,90),y:Math.max(spawnY()+30,boss.y-70),hp,maxHp:hp,
  spd:d.spd*1.22*B.level.spd*rnd(.9,1.1),slow:0,slowT:0,burnT:0,burnDps:0,poisonT:0,poisonDps:0,frozen:0,
  wob:rnd(0,6.28),flash:0,phase:rnd(0,6.28),fxAcc:0,dotAcc:0,dotShow:0,knockV:0,summoned:true}));}
/* ---------- 无限模式：波次结构（公式见 data/endless.js） ---------- */
function setupEndlessWave(w,first){
 const e=B.endless,kind=endlessWaveKind(w);
 e.wave=w;e.waveSpawned=0;e.waveKills=0;e.waveStartT=B.t;e.healedWave=0;
 e.waveTotal=Math.round(endlessCnt(w)*(kind==='breather'?0.6:1));
 e.specials=[];
 for(let i=0;i<endlessBossCount(w);i++)e.specials.push('boss');
 for(let i=0;i<endlessEliteCount(w);i++)e.specials.push('elite');
 e.waveTotal+=e.specials.length;
 B.level.hp=endlessHp(w);B.level.dmg=endlessDmg(w);B.level.spd=endlessSpd(w);
 B.level.rec=endlessRec(w);B.level.name='鼠潮无尽';
 if(!first){
  if(kind==='boss')B.ui.banner('第 '+w+' 波 · BOSS 鼠王来袭！');
  else if(kind==='elite')B.ui.banner('第 '+w+' 波 · 精英波！');
  else if(kind==='breather'){B.def=clamp(B.def+B.defMax*.10,0,B.defMax);
   B.ui.banner('第 '+w+' 波 · 喘息波，防线修复10%')}
  else B.ui.banner('第 '+w+' 波');
  SFX.hurt();
 }
}
function spawnRatEndless(){
 const e=B.endless,w=e.wave,rng=e.rng;
 let type=null;
 // 精英/BOSS 在本波前段穿插出现
 if(e.specials.length&&e.waveSpawned>=Math.floor(e.waveTotal*0.25))type=e.specials.shift();
 if(!type){
  const unlockWave={normal:1,baby:1,fast:3,shield:5,tank:5,bomber:8};
  const pool=Object.values(RATS).filter(r=>!r.special&&w>=(unlockWave[r.id]||1));
  const wOf=r=>{let wt=(r.weight||10)*Math.pow(r.wCh||1,w/5);
   if(e.affix.id==='tank'&&(r.id==='tank'||r.id==='shield'))wt*=2;
   if(e.affix.id==='bomb'&&r.id==='bomber')wt*=2;return wt};
  let tw=pool.reduce((a,r)=>a+wOf(r),0),roll=rng()*tw;type='normal';
  for(const r of pool){roll-=wOf(r);if(roll<=0){type=r.id;break}}
 }
 const d=RATS[type];
 const hp=B.level.hp*d.hp*(0.85+rng()*0.3);
 const spdMul=e.affix.id==='wind'?1.10:1;
 B.rats.push(assignSpawn({type,d,wave:w,x:375,y:spawnY(),hp,maxHp:hp,
  spd:d.spd*1.22*B.level.spd*spdMul*(0.85+rng()*0.3),
  slow:0,slowT:0,burnT:0,burnDps:0,poisonT:0,poisonDps:0,frozen:0,wob:rng()*6.28,flash:0,
  phase:rng()*6.28,fxAcc:0,dotAcc:0,dotShow:0,knockV:0},rng));
 e.waveSpawned++;B.spawned++;
}
function endlessDetail(){
 const e=B.endless;
 return{tier:e.tier,startWave:e.startWave,clearedWaves:[...e.clearedWaves],
  currentWave:e.wave,currentKills:e.waveKills,currentTotal:e.waveTotal,
  killScoreByWave:{...e.killScoreByWave},speedWaves:[...e.speedWaves],
  defRatio:Math.max(0,B.def/B.defMax),retreat:!!e.retreat,affixCoef:e.affix.coef,
  affixId:e.affix.id,duration:Math.round(B.t),kills:B.kills,power:e.power,scored:e.scored};
}
function endlessLiveScore(){return B&&B.endless?endlessScore(endlessDetail()).total:0}
function loop(now){
 if(!B||B.over)return;
 let dt=clamp((now-B.last)/1000,0,.05);B.last=now;
 B.frameEma=B.frameEma*.92+dt*1000*.08; // 帧率自适应：慢则降粒子
 B.quality=B.frameEma>27?2:B.frameEma>20?1:0;
 const cap=B.quality===2?180:B.quality===1?300:420; // 粒子上限下调：760粒子+x4绘制是手机卡死主因B.partCap=cap;
 if(B.parts.length>cap)B.parts.splice(0,B.parts.length-cap);
 if(!B.paused){const hs=B.hitStop>0;if(hs)B.hitStop-=dt;const d2=hs?dt*.07:dt;
  // 卡死修复：x4 每帧连跑4个tick且命中全场扫描，帧时间失控会死亡螺旋。
  // 给单帧逻辑设预算，超时跳过剩余倍速tick（倍速自动降档），三选一暂停立即停。
  const t0=performance.now();
  for(let s=0;s<B.speed;s++){tick(d2);if(B.paused||B.over)break;
   if(s+1<B.speed&&performance.now()-t0>20)break}}
 draw();if(now-B.hudT>90){B.hudT=now;B.ui.updateHud(B)}
 B.raf=requestAnimationFrame(loop);
}
function tick(dt){
 B.t+=dt;
 if(B.endless){const e=B.endless;
  const waveDur=endlessWaveKind(e.wave)==='boss'?40:24;
  const interval=waveDur/Math.max(1,e.waveTotal);
  B.spawnAcc=(B.spawnAcc||0)+dt;
  while(B.spawnAcc>interval&&e.waveSpawned<e.waveTotal&&B.rats.length<120){
   B.spawnAcc-=interval;spawnRatEndless()}
  if(B.spawnAcc>interval)B.spawnAcc=interval; // 同屏上限时不积压爆发
 }else{
 const interval=B.dur/B.total;
 B.spawnAcc=(B.spawnAcc||0)+dt;
 const tide=(B.t/B.dur>.42&&B.t/B.dur<.58)||(B.t/B.dur>.72&&B.t/B.dur<.86);
 if(tide&&!B.bannerShown[Math.floor(B.t/B.dur*10)]){B.bannerShown[Math.floor(B.t/B.dur*10)]=1;B.ui.banner('鼠潮来袭！！！');SFX.warn()}
 // P0：前30秒加密出怪（前18%怪量以0.5倍间隔涌入），中后段略放缓，总怪量不变、屏幕先热闹起来
 const prog=B.spawned/B.total,pace=prog<.18?.5:prog<.35?.72:tide?.55:1.08;
 while(B.spawnAcc>interval*pace&&B.spawned<B.total){B.spawnAcc-=interval*pace;spawnRat()}
 }
 if(B.ultFlash>0)B.ultFlash-=dt;
 if(B.focusT>0){B.focusT-=dt;if(B.focusT<=0||!B.focus||B.focus.hp<=0)B.focus=null}
 if(B.pawCd>0)B.pawCd-=dt;if(B.focusCd>0)B.focusCd-=dt;if(B.pawFx){B.pawFx.life-=dt;if(B.pawFx.life<=0)B.pawFx=null}
 if(B.mods.freezeT>0){B.freezeCd-=dt;if(B.freezeCd<=0){B.freezeCd=16;
  B.rats.forEach(r=>{r.frozen=Math.max(r.frozen,1.5);iceBurst(r)});B.ui.banner('极寒领域！');
  B.rings.push({x:375,y:520,r:60,life:.7,color:'140,220,255',grow:900})}}
 // 猫攻击：动作动画 + 差异化弹道
 for(const cat of B.cats){if(isPremiumSkin(cat.skin)&&Math.random()<dt*22)B.parts.push({x:cat.x+rnd(-78,78),y:cat.y+96,vx:rnd(-14,14),vy:rnd(-120,-55),life:rnd(.5,1),color:cat.skin.fx.aura,r:rnd(2.5,5.5),grav:-30,shape:cat.skin.fx.proj});
  cat.cd-=dt;cat.ult=clamp(cat.ult+dt*1.2*B.mods.ultRate*(cat.ultRateMul||1),0,100);
  if(cat.atkAnim>0)cat.atkAnim=Math.max(0,cat.atkAnim-dt*5.2);
  if(cat.ultAnim>0)cat.ultAnim=Math.max(0,cat.ultAnim-dt*2.2);
  if(cat.cd<=0&&B.rats.length){
   const baseShot=CAT_SHOT[cat.id]||CATS[0].shot,fx=cat.skin.fx;
   const shot={...baseShot,color:fx.shot,core:fx.core,muzzle:fx.muzzle,proj:fx.proj,boom:fx.boom,kill:fx.kill,premium:isPremiumSkin(cat.skin)};
   cat.cd=1/(cat.spd*B.mods.spd);
   cat.atkAnim=1; // 触发后坐/前扑动作
   const sorted=[...B.rats].filter(r=>r.hp>0).sort((a,b)=>(b.y-Math.min(b.hp,3200)*.12)-(a.y-Math.min(a.hp,3200)*.12));
   if(B.focus&&B.focus.hp>0){const fi=sorted.indexOf(B.focus);if(fi>0){sorted.splice(fi,1);sorted.unshift(B.focus)}} // 点击集火：全队优先打标记鼠
   // 三猫分散索敌：无集火时各猫主目标错开，避免全队溢出伤害浪费在同一只鼠
   const catIdx=B.cats.indexOf(cat),off=(B.focus&&B.focus.hp>0)?0:Math.min(catIdx===2?1:0,Math.max(0,sorted.length-1)); // 前两猫集火前排、第三猫分散
   const targets=B.bullets.length>240?[]:sorted.slice(off,off+1+B.mods.multi); // 同屏子弹上限，防分裂叠满后弹幕失控卡死
   const shots=shot.shots||1;
   targets.forEach((t,ti)=>{for(let k=0;k<shots;k++)
    B.bullets.push({x:cat.x+(k-(shots-1)/2)*34,y:cat.y-62,tgt:t,spd:shot.spd,cat,shot,sub:ti>0,hitIdx:0,
     dmg:cat.atk*B.mods.atk*rnd(.9,1.1)/shots*(ti>0?0.35:1),pierce:B.mods.pierce+(shot.pierce||0),hit:new Set(),delay:k*.07,spin:rnd(0,6.28)})}); // 副弹35%伤害、不触发连锁/溅射/状态
   B.flashes.push({x:cat.x,y:cat.y-70,r:shot.size*2.6,life:.11,color:shot.muzzle});
   SFX.shoot(cat.id);
  }
 }
 // 子弹
 for(const b of B.bullets){
  if(b.delay>0){b.delay-=dt;continue}
  b.age=(b.age||0)+dt;if(b.age>6){b.dead=1;continue} // 子弹寿命上限，防穿透改索后永生追逐
  if(!b.tgt||b.tgt.hp<=0||!isFinite(b.tgt.x)||!isFinite(b.tgt.y)){ // 目标死亡子弹改索最近存活鼠，不直接作废
   let nx=null,nd=1e18;for(const r of B.rats){if(r.hp<=0||b.hit.has(r))continue;
    const dd=(r.x-b.x)*(r.x-b.x)+(r.y-b.y)*(r.y-b.y);if(dd<nd){nd=dd;nx=r}}
   if(nx)b.tgt=nx;else{b.dead=1;continue}}
  const dx=b.tgt.x-b.x,dy=(b.tgt.y-10)-b.y,dist=Math.hypot(dx,dy),step=b.spd*dt;
  b.spin+=dt*14;
  // 弹道拖尾粒子（按弹种配色）
  if(B.parts.length<(B.partCap||420)&&Math.random()<(B.bullets.length>90?.18:.75))B.parts.push({x:b.x+rnd(-3,3),y:b.y+rnd(-3,3),vx:rnd(-26,26),vy:rnd(10,70),
   life:rnd(.16,.34),color:b.shot.color,r:rnd(2.5,b.shot.size*.42),grav:-60});
  if(dist<step+26){hitRat(b.tgt,b);
   if(b.pierce>0){b.pierce--;b.hitIdx++;let nx=null,nd=1e18; // 线性找最近，禁止每次命中全场filter+sort
    for(const r of B.rats){if(r.hp<=0||r===b.tgt||b.hit.has(r))continue;
     const dd=(r.x-b.x)*(r.x-b.x)+(r.y-b.y)*(r.y-b.y);if(dd<nd){nd=dd;nx=r}}
    if(nx){b.hit.add(b.tgt);b.tgt=nx}else b.dead=1}
   else b.dead=1}
  else{b.px=b.x;b.py=b.y;b.x+=dx/dist*step;b.y+=dy/dist*step}
 }
 B.bullets=B.bullets.filter(b=>!b.dead);
 // 鼠移动与状态（走动动画 + 状态特效）
 for(const r of B.rats){
  if(r.flash>0)r.flash-=dt;
  // 持续伤害：灼烧 / 中毒，带跳字
  let dot=0,dotColor=null;
  if(r.burnT>0){r.burnT-=dt;dot+=r.burnDps*dt;dotColor='#ff8a2a'}
  if(r.poisonT>0){r.poisonT-=dt;dot+=r.poisonDps*dt;dotColor='#7ee83a'}
  if(dot>0){r.dotAcc+=dot;r.dotShow+=dt;
   damage(r,dot,null,true);
   if(r.dotShow>=.5&&r.hp>0){addText(r.x+rnd(-18,18),r.y-r.d.scale-16,'-'+Math.round(r.dotAcc),dotColor,22);r.dotAcc=0;r.dotShow=0}}
  statusFx(r,dt);
  if(r.hp<=0)continue;
  if(r.frozen>0){r.frozen-=dt;continue}
  const slow=r.slowT>0?(r.slowT-=dt,1-r.slow):1;
  if(r.emerge>0)r.emerge=Math.max(0,r.emerge-dt); // 远处淡入阶段
  const emergeK=r.emerge>0?1-r.emerge/(r.emergeMax||.55):1;
  let vy=r.spd*slow*(.55+.45*emergeK);
  // 无尽软卡死看门狗：本波刷完120秒仍有残鼠（被击退/冻结钉在顶部），残鼠加速推进保证收束
  if(B.endless&&B.endless.waveSpawned>=B.endless.waveTotal){const age=B.t-B.endless.waveStartT;
   if(age>120)vy*=1+Math.min(2,(age-120)/15)}
  if(r.type==='boss'){r.bossT=(r.bossT||0)+dt;
   const frac=r.hp/r.maxHp;
   if(r.bossMech==='summon'){
    if(!r.summoned70&&frac<=.7){r.summoned70=true;for(let i=0;i<6;i++)spawnSummonRat(r);B.ui.banner('鼠王召唤幼鼠！')}
    if(!r.summoned40&&frac<=.4){r.summoned40=true;for(let i=0;i<8;i++)spawnSummonRat(r);B.ui.banner('鼠王再次召唤！')}}
   // 狂暴机制/残局狂暴：刷完只剩精英BOSS 30秒未杀，或狂暴型BOSS血<30%
   const residual=!B.endless&&B.spawned>=B.total&&B.rats.every(o=>o.d.special);
   if(residual)r.enrageT=(r.enrageT||0)+dt;else if(r.bossMech!=='enrage')r.enrageT=0;
   let enrage=0;
   if(r.bossMech==='enrage'&&frac<=.3)enrage=.5;
   if((r.enrageT||0)>30)enrage=Math.max(enrage,Math.min(1.5,.5+Math.floor(((r.enrageT||0)-30)/10)*.25));
   if(enrage>0){vy*=1+enrage;if(!r.enragedShown){r.enragedShown=true;B.ui.banner('鼠王狂暴！移速提升')}}}
  r.y+=vy*dt;
  const prog=clamp((r.y-spawnY())/Math.max(1,defY()-spawnY()),0,1);
  const laneX=roadCX(prog)+(r.lane||0)*(.95+.05*prog); // 平直路面推进，车道基本平行
  r.x+=(laneX-r.x)*Math.min(1,dt*2.4)+Math.sin(B.t*2.2+r.wob)*10*dt;
  if(r.knockV){r.y-=r.knockV*dt;r.knockV*=Math.pow(.02,dt);if(r.knockV<4)r.knockV=0}
  r.y=Math.max(spawnY()-40,r.y); // y钳制：不许被推回出怪线以上
  // 走动：步频随速度，冻结/减速时变慢
  r.phase+=dt*(4.2+vy*.055);
  if(Math.sin(r.phase)>0.96&&Math.random()<.5) // 落脚尘土
   B.parts.push({x:r.x+rnd(-22,22),y:r.y+10,vx:rnd(-30,30),vy:rnd(-16,6),life:rnd(.25,.45),color:'rgba(196,160,105,.8)',r:rnd(3,6),grav:30});
  if(r.y>defY()){r.hp=0;r.escaped=1;B.def-=r.d.dmg*B.level.dmg*B.lineup.reduce((a,id)=>a*((catById(id).passive||{}).defReduce||1),1);B.shake=8;SFX.hurt();
   addText(r.x,1010,'-'+Math.round(r.d.dmg*B.level.dmg),'#ff5040',40);
   if(B.def<=0){B.def=0;if(B.endless&&B.endless.scored)endBattle(false);else if(!B.revived&&!B.reviveOffered){B.reviveOffered=true;B.paused=true;B.ui.showRevive(B)}else endBattle(false)}}
 }
 B.rats=B.rats.filter(r=>r.hp>0&&isFinite(r.hp)&&isFinite(r.x)&&isFinite(r.y)); // 异常鼠清理，防波次永不清完软卡死
 for(const t of B.texts){t.y-=62*dt;t.life-=dt}B.texts=B.texts.filter(t=>t.life>0);
 for(const p of B.parts){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=(p.grav==null?420:p.grav)*dt;p.life-=dt}
 B.parts=B.parts.filter(p=>p.life>0);
 if(B.parts.length>(B.partCap||420))B.parts.splice(0,B.parts.length-(B.partCap||420));
 for(const g of B.rings){g.r+=(g.grow||260)*dt;g.life-=dt}B.rings=B.rings.filter(g=>g.life>0);
 for(const z of B.zaps)z.life-=dt;B.zaps=B.zaps.filter(z=>z.life>0);
 for(const f of B.flashes)f.life-=dt;B.flashes=B.flashes.filter(f=>f.life>0);
 for(const bm of B.booms)bm.life-=dt;B.booms=B.booms.filter(bm=>bm.life>0);
 for(const cp of B.corpses)cp.life-=dt;B.corpses=B.corpses.filter(cp=>cp.life>0);
 if(B.endless){const e=B.endless;
  if(e.waveSpawned>=e.waveTotal&&!B.rats.length&&!B.over){
   e.clearedWaves.push(e.wave);
   if(B.t-e.waveStartT<=30)e.speedWaves.push(e.wave);
   const cleared=e.clearedWaves.length;
   setupEndlessWave(e.wave+1);
   // 三选一保底：每清2波一次，BOSS波清完额外一次（与经验升级三选一排队不重叠）
   if(cleared%2===0||endlessWaveKind(e.wave-1)==='boss')queueEndlessChoice();
  }
 }else if(B.spawned>=B.total&&!B.rats.length&&!B.over)endBattle(true);
 else if(!B.endless&&!B.over&&B.t>B.dur+150){ // 单局硬上限：险胜/判负保底收束
  const remain=B.rats.length+(B.total-B.spawned);
  if(B.def>0&&remain<=B.total*.15){B.timeoutWin=true;endBattle(true)}else endBattle(false)}
}
// 状态特效粒子：灼烧火焰 / 中毒绿泡 / 冰冻冰晶
function statusFx(r,dt){
 r.fxAcc+=dt;const s=r.d.scale,cx=r.x,cy=r.y-s*.45;
 while(r.fxAcc>.032){r.fxAcc-=.032;
  if(r.burnT>0)B.parts.push({x:cx+rnd(-s*.3,s*.3),y:cy+rnd(-s*.2,s*.25),vx:rnd(-24,24),vy:rnd(-150,-70),
   life:rnd(.35,.7),color:['#ff6a1a','#ffa02a','#ffd23e'][ri(0,2)],r:rnd(6,12),grav:-300,flame:1});
  if(r.poisonT>0)B.parts.push({x:cx+rnd(-s*.3,s*.3),y:cy+rnd(0,s*.3),vx:rnd(-14,14),vy:rnd(-64,-30),
   life:rnd(.4,.8),color:'rgba(110,230,70,.85)',r:rnd(3,7),grav:-40,bubble:1});
  if(r.frozen>0||r.slowT>0)B.parts.push({x:cx+rnd(-s*.36,s*.36),y:cy+rnd(-s*.35,s*.3),vx:rnd(-10,10),vy:rnd(16,52),
   life:rnd(.35,.7),color:'rgba(170,230,255,.95)',r:rnd(2.5,5.5),grav:60,crystal:1});
 }
}
function iceBurst(r){for(let i=0;i<9;i++)B.parts.push({x:r.x+rnd(-30,30),y:r.y-r.d.scale*.5+rnd(-30,30),
 vx:rnd(-90,90),vy:rnd(-60,90),life:rnd(.3,.6),color:'rgba(170,230,255,.95)',r:rnd(3,6),grav:160,crystal:1});
 B.rings.push({x:r.x,y:r.y-r.d.scale*.45,r:10,life:.32,color:'140,220,255'})}
function zapFx(x1,y1,x2,y2){ // 闪电连线：锯齿折线
 const pts=[{x:x1,y:y1}],seg=6;
 for(let i=1;i<seg;i++){const t=i/seg;
  pts.push({x:x1+(x2-x1)*t+rnd(-26,26),y:y1+(y2-y1)*t+rnd(-26,26)})}
 pts.push({x:x2,y:y2});B.zaps.push({pts,life:.38})}
let lastHitSkin=null;
function hitRat(r,b){lastHitSkin=b.cat.skin;
 const shot=b.shot,crit=Math.random()*100<(b.cat.crit+B.mods.crit);
 const PIERCE_DECAY=[1,.55,.32,.20],CHAIN_DECAY=[.50,.32,.20];
 const decay=PIERCE_DECAY[Math.min(b.hitIdx||0,3)]; // 穿透次目标衰减100/55/32/20
 const proc=!b.sub&&(b.hitIdx||0)===0; // 只有主弹首命中触发溅射/连锁；副弹不触发状态，穿透次级可上状态
 let dmg=b.dmg*decay*(crit?B.mods.critDmg:1)*(1+Math.min(.12,(B.mods.defAtk||0)*Math.floor((B.def/B.defMax)*10)*.015));
 if(r.d.armor)dmg*=1-r.d.armor;
 if(r.type==='elite'||r.type==='boss')dmg*=B.mods.eliteMul;
 if(r.hp>=r.maxHp*.999)dmg*=(B.mods.fullHpMul||1); // 弱点洞悉：满血+15%/层
 if(B.focus===r&&B.focusT>0)dmg*=1.25; // 集火标记受伤+25%
 damage(r,dmg,crit?'#ffd23e':'#ffffff',false,crit);applyKnock(r,crit?95:42);
 // —— 技能与猫固有效果（看得见）；副弹不触发状态 ——
 const burnLv=B.mods.burn+(shot.burn||0);
 if(!b.sub&&burnLv>0){r.burnT=3;r.burnStacks=Math.min(3,(r.burnStacks||0)+1);
  r.burnDps=Math.max(r.burnDps,b.dmg*decay*(.34*Math.min(3,r.burnStacks)*(B.mods.burn?.6+.2*B.mods.burn:0)+.16*(shot.burn||0))); // 叠层封顶：层数与天赋层不双重乘算
  for(let i=0;i<6;i++)B.parts.push({x:r.x+rnd(-24,24),y:r.y-r.d.scale*.45,vx:rnd(-30,30),vy:rnd(-170,-80),
   life:rnd(.3,.55),color:'#ff8a2a',r:rnd(4,8),grav:-260,flame:1})}
 if(!b.sub&&B.mods.poison>0){r.poisonT=3.2;r.poisonStacks=Math.min(3,(r.poisonStacks||0)+1);
  r.poisonDps=Math.max(r.poisonDps,b.dmg*decay*.30*Math.min(3,r.poisonStacks)*(.6+.2*B.mods.poison))} // 叠层封顶同灼烧
 const slowLv=B.mods.ice+(shot.slow?1:0);
 if(!b.sub&&slowLv>0){r.slow=clamp((.22*B.mods.ice+(shot.slow||0))*(B.endless&&B.endless.affix.id==='winter'?.7:1),0,.65);r.slowT=1.8;
  if(B.mods.ice>0&&Math.random()<.06*B.mods.ice){r.frozen=Math.max(r.frozen,.8);iceBurst(r)}}
 if(shot.knock)applyKnock(r,shot.knock*3.2);
 if(proc&&shot.heal&&B.def<B.defMax){let h=B.defMax*.0016*shot.heal*10*(1+(b.cat.healBonus||0)*.04);
  if(B.endless){h=Math.min(h,Math.max(0,B.defMax*.15-B.endless.healedWave));B.endless.healedWave+=h}
  B.def=clamp(B.def+h,0,B.defMax);
  B.parts.push({x:b.cat.x+rnd(-40,40),y:b.cat.y-70,vx:rnd(-16,16),vy:rnd(-90,-50),life:.7,color:'#7dff8a',r:5,grav:-60})}
 // 溅射：默认0；天赋半径70/95/120伤害32/38/44%（实机模拟校准，批准表40/48/56%溅射独大），固有溅射保留35%（内圈45/外圈22距离衰减）
 const splashLv=Math.min(3,B.mods.splashLv||0);
 const talentR=[0,70,95,120][splashLv],talentPct=[0,.32,.38,.44][splashLv];
 const splashR=proc?Math.max(talentR,shot.splash||0):0;
 if(splashR>0){
  if(splashR>52)explosion(r.x,r.y-18,(b.cat.skin&&b.cat.skin.fx.ult)||shot.color,Math.min(1.5,splashR/95));
  for(const o of B.rats){if(o.hp<=0||o===r)continue;const dx=o.x-r.x,dy=o.y-r.y,dd=dx*dx+dy*dy;
   if(dd>=splashR*splashR)continue;
   if(splashR>52)applyKnock(o,150); // 爆炸推怪
   const pct=splashLv?talentPct*(Math.sqrt(dd)<splashR*.5?1:.55):(Math.sqrt(dd)<splashR*.5?.45:.22); // 溅射距离衰减：外圈55%
   damage(o,dmg*pct,null,true);
   if(burnLv>0){o.burnT=Math.max(o.burnT,1.6);o.burnStacks=Math.min(3,(o.burnStacks||0)+1);
    o.burnDps=Math.max(o.burnDps,b.dmg*.17*B.mods.burn)}}}
 // 电链：衰减50/32/20、防回跳、按主弹伤害不吃暴击；只有主弹首命中触发
 if(proc&&B.mods.chain>0){let from=r;const seen=new Set([r]);
  for(let i=0;i<Math.min(3,B.mods.chain);i++){
   let nx=null,nd=200*200;
   for(const o of B.rats){if(o.hp<=0||seen.has(o))continue;
    const dd=(o.x-from.x)*(o.x-from.x)+(o.y-from.y)*(o.y-from.y);if(dd<nd){nd=dd;nx=o}}
   if(!nx)break;seen.add(nx);
   zapFx(from.x,from.y-from.d.scale*.45,nx.x,nx.y-nx.d.scale*.45);
   damage(nx,b.dmg*CHAIN_DECAY[i]*((nx.type==='elite'||nx.type==='boss')?B.mods.eliteMul:1),'#7ee7ff',true);
   burst(nx.x,nx.y-20,'#7ee7ff',6);from=nx}}
 burst(r.x,r.y-16,crit?'#ffd23e':shot.color,crit?10:5);
 if(shot.premium){B.skinFxCount++;skinBoomFx(r.x,r.y-18,shot,crit);if(crit)B.hitStop=Math.max(B.hitStop,.045)}
 B.rings.push({x:r.x,y:r.y-18,r:8,life:.28,color:crit?'255,210,62':'255,160,60'});
 crit?SFX.crit():SFX.hit();
}
function explosion(x,y,color,scale){ // P0爆炸光团:中心高亮+火焰环+烟尘+冲击环,颜色读皮肤
 if(B.t-(B.lastBoomT||-9)<.04)return;B.lastBoomT=B.t; // 纯表现节流：分裂穿透每发都爆时不刷23粒子/发（伤害不变）
 if(B.booms.length>=6)B.booms.shift();
 B.booms.push({x,y,color,scale:scale||1,life:.42,max:.42});
 B.rings.push({x,y,r:14,life:.34,color:hexRgb(color),grow:520*(scale||1)});
 for(let i=0;i<16;i++){const aa=i/16*6.283+rnd(-.2,.2);B.parts.push({x,y,vx:Math.cos(aa)*rnd(120,300)*(scale||1),vy:Math.sin(aa)*rnd(120,300)-60,life:rnd(.25,.5),color:i%3?color:'#ffd23e',r:rnd(5,11),grav:180,flame:1})}
 for(let i=0;i<7;i++)B.parts.push({x:x+rnd(-30,30),y:y+rnd(-16,16),vx:rnd(-40,40),vy:rnd(-90,-30),life:rnd(.4,.7),color:'rgba(120,100,85,.55)',r:rnd(8,16),grav:-40});
 B.shake=Math.max(B.shake,3)}
function damage(r,dmg,color,silent,crit){
 if(r.hp<=0)return;
 if(r.type==='boss'&&r.bossMech==='armor'&&r.hp>r.maxHp*.5)dmg*=0.7; // 护甲阶段减伤30%
 if(r.poisonT>0&&B.mods.poison>0)dmg*=1+.10*B.mods.poison; // 中毒易伤+10%/层
 r.hp-=dmg;r.flash=.09;
 if(!silent){const now=B.t; // 数字分层:普通白小26/暴击红大40,同怪0.15s合并小数字,同屏上限40保暴击
  if(crit||now-(r.lastTextT||-9)>=.15){if(B.texts.length<40||crit){addText(r.x+rnd(-24,24),r.y-58,Math.round(dmg)+(crit?'!':''),crit?'#ff4030':(color||'#fff'),crit?40:26);r.lastTextT=now}}}
 if(r.hp<=0&&!r.escaped){B.kills++;
  if(r.burnT>0&&B.mods.burn>0){let spread=0;for(const o of B.rats){if(o===r||o.hp<=0||spread>=2)continue;
   const dx=o.x-r.x,dy=o.y-r.y;if(dx*dx+dy*dy<90*90){o.burnT=Math.max(o.burnT,2);o.burnStacks=Math.min(3,(o.burnStacks||0)+1);
    o.burnDps=Math.max(o.burnDps,r.burnDps*.5);spread++}}} // 灼烧传染：死亡向90范围2只传染50%强度if(r.type==='boss')B.bossKillT=B.t;SFX.die();burst(r.x,r.y-10,'#ffe9a8',12);
  if(lastHitSkin&&isPremiumSkin(lastHitSkin)){B.skinFxCount++;for(let i=0;i<16;i++)B.parts.push({x:r.x+rnd(-34,34),y:r.y-r.d.scale*.45+rnd(-30,30),vx:rnd(-130,130),vy:rnd(-190,-30),life:rnd(.45,.9),color:i%3?lastHitSkin.fx.shot:lastHitSkin.fx.core,r:rnd(3,8),grav:lastHitSkin.fx.kill==='launched'?520:-70,shape:lastHitSkin.fx.proj})}
  B.corpses.push({x:r.x,y:r.y,type:r.type,scale:r.d.scale,life:.45,rot:rnd(.9,1.4)*(Math.random()<.5?-1:1)}); // 死亡倒地淡出
  if(r.type==='elite'||r.type==='boss')explosion(r.x,r.y-r.d.scale*.45,r.type==='boss'?'#ff5040':'#ffb02a',r.type==='boss'?1.7:1.25);
  if(B.endless){const e=B.endless,w=r.wave||e.wave;
   if(w===e.wave)e.waveKills++;
   e.killScoreByWave[w]=(e.killScoreByWave[w]||0)+(ENDLESS_KILL_BASE[r.type]||2)*Math.pow(1.12,w-1)}
  gainExp(r.d.exp);B.cats.forEach(c=>c.ult=clamp(c.ult+0.35*B.mods.ultRate*(c.ultRateMul||1),0,100))}
}
function gainExp(n){B.exp+=n*B.mods.expMul;
 if(B.exp>=B.expNeed&&!B.over){B.exp-=B.expNeed;B.lv++;B.expNeed=Math.round(B.expNeed*1.15+2);SFX.level();
  if(B.endless)queueEndlessChoice();else B.ui.showChoice(B)}}
function queueEndlessChoice(){if(!B||B.over)return;B.endless.pendingChoices++;
 if(!B.paused){B.endless.pendingChoices--;B.ui.showChoice(B)}}
function addText(x,y,txt,color,size){B.texts.push({x,y,txt,color,size,life:.85})}
function burst(x,y,color,n){for(let i=0;i<n;i++)B.parts.push({x,y,vx:rnd(-190,190),vy:rnd(-260,40),life:rnd(.3,.65),color,r:rnd(3,7)})}
function tapBattle(x,y){ // P0给手指事干：点鼠=全队集火标记；同时猫爪拍击小范围伤害（5秒冷却）
 if(!B||B.paused||B.over)return;
 let best=null,bd=1e9;
 for(const r of B.rats){const d=Math.hypot(r.x-x,(r.y-r.d.scale*.45)-y);if(d<bd){bd=d;best=r}}
 if(best&&bd<150){if((B.focusCd||0)<=0){B.focus=best;B.focusT=6;B.focusCd=8;
   addText(best.x,best.y-best.d.scale-52,'集火！','#ffd23e',36);SFX.click()}
  else toast('集火冷却 '+Math.ceil(B.focusCd)+' 秒')}
 if(B.pawCd<=0){B.pawCd=5;B.pawFx={x,y,life:.45};
  const teamAtk=B.cats.reduce((a,c)=>a+c.atk,0);
  let hit=0,killed=0;for(const r of[...B.rats])if(Math.hypot(r.x-x,(r.y-r.d.scale*.45)-y)<125){
   const wasAlive=r.hp>0;damage(r,teamAtk*1.5*B.mods.atk,'#ffd23e',false,true);hit++;
   if(wasAlive&&r.hp<=0)killed++}
  if(killed)B.pawCd=Math.max(0,B.pawCd-2); // 拍击击杀返还2秒冷却
  burst(x,y,'#ffd23e',hit?16:8);B.rings.push({x,y,r:16,life:.4,color:'255,210,62',grow:300});SFX.crit();
  if(hit)addText(x,y-70,'猫爪拍击 ×'+hit,'#ffd23e',34)}
 else if(!best||bd>=150)toast('猫爪拍击冷却 '+Math.ceil(B.pawCd)+' 秒，点击敌人可集火')}
function castUlt(i){const cat=B.cats[i];if(!cat||cat.ult<100||B.paused||B.over)return;cat.ult=0;cat.ultAnim=1;SFX.ult(cat.id);
 const ufx=cat.skin.fx;B.ui.banner(cat.c.ult+'！');if(isPremiumSkin(cat.skin))skinUltFx(cat);B.rings.push({x:cat.x,y:cat.y-40,r:30,life:.6,color:hexRgb(ufx.ult)});B.ultFlash=.35;B.ultColor=ufx.ult;
 const shot0={...(CAT_SHOT[cat.id]||CATS[0].shot),color:ufx.ult};
 for(let k=0;k<34;k++){const aa=k/34*6.283;B.parts.push({x:cat.x,y:cat.y-30,vx:Math.cos(aa)*rnd(160,380),vy:Math.sin(aa)*rnd(160,380)-90,life:rnd(.45,.85),color:shot0.color,r:rnd(4,9),grav:120})}
 B.rings.push({x:cat.x,y:cat.y-30,r:16,life:.55,color:hexRgb(ufx.ult),grow:640});
 if(cat.c.ultType==='heal'){let healAmt=B.defMax*.22;
  if(B.endless){healAmt=Math.min(healAmt,Math.max(0,B.defMax*.15-B.endless.healedWave));B.endless.healedWave+=healAmt}
  B.def=clamp(B.def+healAmt,0,B.defMax);addText(375,VIEW_H-384,'防线修复','#7dff8a',44);
  for(let k=0;k<26;k++)B.parts.push({x:rnd(60,690),y:rnd(760,1020),vx:rnd(-20,20),vy:rnd(-120,-60),life:rnd(.5,1),color:'#7dff8a',r:rnd(3,7),grav:-80})}
 else if(cat.c.ultType==='freeze'){B.rats.forEach(r=>{r.frozen=Math.max(r.frozen,cat.star>=5?3.4:2.6);iceBurst(r);damage(r,cat.atk*2.2*B.mods.atk,'#aee9ff')})}
 else if(cat.c.ultType==='shield'){B.def=clamp(B.def+B.defMax*.15,0,B.defMax);
  B.rings.push({x:375,y:1010,r:40,life:.55,color:'255,210,90',grow:900});
  B.rats.forEach(r=>{applyKnock(r,320);damage(r,cat.atk*1.6*B.mods.atk,'#ffe9a8')})}
 else if(cat.c.ultType==='volley'){
  [...B.rats].sort((a,b)=>b.y-a.y).slice(0,cat.star>=5?36:26).forEach((r,k)=>{
   setTimeout(()=>{if(!B||B.over)return;zapFx(cat.x,cat.y-64,r.x,r.y-r.d.scale*.45);
    damage(r,cat.atk*2.6*B.mods.atk,'#c98aff',false,true);burst(r.x,r.y-14,'#b45aff',7)},k*36)});
  B.shake=7}
 else{const mul=cat.c.ultMul||3.1;
  [...B.rats].forEach(r=>{r.burnT=Math.max(r.burnT,3);r.burnDps=Math.max(r.burnDps,cat.atk*.3);
   damage(r,cat.atk*mul*B.mods.atk,'#ffd23e',false,true);burst(r.x,r.y-14,'#ff9040',9)});B.shake=10}
}
function applySkill(s){const before={...B.mods};B.stacks[s.id]=(B.stacks[s.id]||0)+1;
 if(s.apply)s.apply(B.mods,B);
 if(B.stacks[s.id]>=3){ // 同词条第3层起乘算效果×0.7，鼓励混搭；离散计数（多重/穿透/溅射层/极寒）不缩放
  for(const k in B.mods){if(['multi','pierce','splashLv','freezeT'].includes(k))continue;
   if(typeof B.mods[k]==='number'&&typeof before[k]==='number')
   B.mods[k]=before[k]+(B.mods[k]-before[k])*.7}}}
function endBattle(win){if(B.over)return;
 if(B.endless)return endEndless(win);
 B.over=true;cancelAnimationFrame(B.raf);
 const ratio=B.def/B.defMax,tier=!win?0:B.timeoutWin?1:ratio>.92?3:ratio>.5?2:1;
 const lv=B.level.n;
 const rewards=clearRewards(lv,win,tier);
 if(B.timeoutWin){rewards.fish=Math.round(rewards.fish*.7);rewards.coin=Math.round(rewards.coin*.7)}
 const afx=affixOf(lv);if(win&&afx.rewardMul){rewards.fish=Math.round(rewards.fish*afx.rewardMul);rewards.coin=Math.round(rewards.coin*afx.rewardMul)}
 let drops=[],dropNotes=[];
 let gemDrops=[];if(win){const rd=rollDrops(lv);drops=rd.drops;dropNotes=rd.notes;gemDrops=rollGemDrops(lv)} // 装备掉落与关卡绑定：权重表+保底，见 data/drops.js
 S.fish+=rewards.fish;S.coin+=rewards.coin;S.ticket+=rewards.ticket;S.gem+=rewards.gem;
 const prevBest=S.stars[lv]||0;
 if(win){S.wins++;S.stars[lv]=Math.max(prevBest,tier);S.progress=Math.max(S.progress,Math.min(MAX_LEVEL+1,lv+1));S.selLevel=Math.min(MAX_LEVEL,lv+1)}
 const bestStar=S.stars[lv]||0;
 trackStat('battles');trackStat('kills',B.kills);
 const catExp=catExpReward(lv,win);
 const playerExp=gainPlayerExp(playerExpForLevel(lv,win,!prevBest,B.kills,B.total)); // 人物经验：首通90%/回刷35%/失败10%(击退>=30%)
 const ups=S.lineup.map(id=>({id,...gainCatExp(id,catExp)}));
 const books=expBookReward(lv,win);S.expBooks=(S.expBooks||0)+books;
 let gift=null;if(win&&tier===3){gift=B.level.chapter>=3?'gift_mix':B.level.chapter>=2||lv>=4?'gift_ticket':'gift_fish';
  if(!S.items)S.items={};S.items[gift]=(S.items[gift]||0)+1}
 let firstClear=null;
 if(win&&!prevBest){firstClear=firstClearReward(lv);
  S.fish+=firstClear.fish;S.coin+=firstClear.coin;S.ticket+=firstClear.ticket;S.gem+=firstClear.gem;S.expBooks+=firstClear.expBooks}
 save();win?SFX.win():SFX.lose();
 B.ui.showResult({win,tier,rewards,drop:drops[0]||null,drops,dropNotes,gemDrops,firstClear,kills:B.kills,total:B.total,defRatio:ratio,level:B.level,time:B.t,choices:Object.values(B.stacks).reduce((a,b)=>a+b,0),catExp,playerExp,ups,books,gift,prevBest,bestStar,isNewBest:win&&tier>prevBest,timeoutWin:!!B.timeoutWin,bossKillSec:(B.bossSpawnT!=null&&B.bossKillT!=null)?Math.round(B.bossKillT-B.bossSpawnT):null});
}
function retreatEndless(){if(!B||!B.endless||B.over)return;
 if(B.endless.wave-B.endless.startWave<4&&B.endless.wave<5){toast('打到第 5 波后才能撤退结算');return}
 B.endless.retreat=true;endEndless(true)}
function endEndless(win){ // win=true 仅表示主动撤退；防线攻破 win=false
 B.over=true;cancelAnimationFrame(B.raf);
 const e=B.endless,detail=endlessDetail(),score=endlessScore(detail);
 const reached=e.wave,today=new Date().toDateString();
 if(!S.endless)S.endless={bestScore:0,bestWave:0,milestones:[],titles:[],
  daily:{date:'',scored:0,fish:0,coin:0,expBooks:0,expRuns:0},weeklyRed:{week:'',used:0}};
 const en=S.endless;
 if(en.daily.date!==today)en.daily={date:today,scored:0,fish:0,coin:0,expBooks:0,expRuns:0};
 // 单局产出 + 每日封顶（超限只给10%）；丰收词缀奖励+30%
 let rew=endlessRunReward(reached,e.tier);
 if(e.affix.id==='harvest')for(const k in rew)rew[k]=Math.round(rew[k]*1.3);
 const capped={};
 for(const k of['fish','coin','expBooks']){
  const room=Math.max(0,ENDLESS_DAILY_CAP[k]-(en.daily[k]||0));
  capped[k]=Math.min(rew[k],room)+Math.round(Math.max(0,rew[k]-room)*0.1);
  en.daily[k]=(en.daily[k]||0)+capped[k];S[k]=(S[k]||0)+capped[k]}
 // 猫经验：约1局主线，每日计2局全额
 const expFactor=en.daily.expRuns<2?1:0.3;
 const catExp=Math.round((40+reached*25)*expFactor);en.daily.expRuns++;
 const playerExp=gainPlayerExp(Math.round(e.clearedWaves.reduce((a,w)=>a+Math.round((6+w)*(1+playerLv()/50)),0)*expFactor)); // 每清一波人物经验，每日前2局全额后30%
 const ups=S.lineup.map(id=>({id,...gainCatExp(id,catExp)}));
 // 装备掉落：精英波25%/BOSS波60%，等阶=min(层级阶,已通关章节)，红色半概率+每周上限1
 const drops=[];const week=endlessWeek();
 if(en.weeklyRed.week!==week.key)en.weeklyRed={week:week.key,used:0};
 const clearedChapter=chapterOf(Math.min(S.progress-1,MAX_LEVEL));
 const dropTier=Math.max(1,Math.min(e.tier,clearedChapter));
 for(const w of e.clearedWaves){
  const kind=endlessWaveKind(w);
  if(kind!=='elite'&&kind!=='boss')continue;
  if(Math.random()>=(kind==='boss'?0.6:0.25))continue;
  if(drops.length>=2)break;
  const table=dropTableOf(dropTier*10),weights={...table.quality};
  if(kind!=='boss')delete weights.red;
  else if(weights.red)weights.red=Math.round(weights.red/2); // 红色半概率
  let q=weightedPick(weights);
  if(q==='red'&&en.weeklyRed.used>=1)q='gold';
  if(q==='red')en.weeklyRed.used++;
  const slot=SLOTS[Math.floor(Math.random()*SLOTS.length)].id;
  const elv=table.equipLv[0]+Math.floor(Math.random()*(table.equipLv[1]-table.equipLv[0]+1));
  const it=mkEquip(slot,q,elv,null,{tier:dropTier,...(q==='red'?{special:'boss'}:{})});
  S.bag.push(it);drops.push(it);
 }
 const gemDrops=[];for(const w of e.clearedWaves){const k=endlessWaveKind(w);
  if(k==='elite'&&Math.random()<.5||k==='boss'){const t=weightedPick(GEM_W);addGem(t,1,1);gemDrops.push({type:t,lv:1})}}
 // 里程碑首次到达
 const milestones=[];
 for(const m of ENDLESS_MILESTONES){
  if(reached>=m.wave&&!en.milestones.includes(m.wave)){
   en.milestones.push(m.wave);milestones.push(m);
   for(const k in m.reward)S[k]=(S[k]||0)+m.reward[k];
   if(m.item){if(!S.items)S.items={};S.items[m.item]=(S.items[m.item]||0)+1}
   if(m.title&&!en.titles.includes(m.title))en.titles.push(m.title);
  }}
 const isNewBest=score.total>(en.bestScore||0);
 en.bestScore=Math.max(en.bestScore||0,score.total);
 en.bestWave=Math.max(en.bestWave||0,reached);
 trackStat('battles');trackStat('kills',B.kills);trackStat('endlessRuns');
 S.stats.endlessBestWave=Math.max(S.stats.endlessBestWave||0,reached);
 const skinsGot=checkMilestoneSkins();save();e.retreat?SFX.win():SFX.lose();
 B.ui.showEndlessResult({detail,score,reached,tier:e.tier,scored:e.scored,runId:e.runId,
  rewards:capped,rawRewards:rew,drops,gemDrops,milestones,catExp,playerExp,ups,isNewBest,
  kills:B.kills,time:B.t,choices:Object.values(B.stacks).reduce((a,b)=>a+b,0),
  power:e.power,affix:e.affix,retreat:e.retreat,skinsGot});
}

/* ---- 炫酷皮肤形态特效（game-feel: 分层反馈/顿帧/创伤屏震；只表现不改数值） ---- */
function skinBoomFx(x,y,shot,crit){const n=crit?22:13;
 for(let i=0;i<n;i++){const aa=i/n*6.283+rnd(-.2,.2),sp=rnd(130,crit?420:300);
  B.parts.push({x,y,vx:Math.cos(aa)*sp,vy:Math.sin(aa)*sp-50,life:rnd(.35,.7),color:i%3?shot.color:shot.core,r:rnd(4,9),grav:120,shape:shot.proj})}
 B.rings.push({x,y,r:12,life:.4,color:hexRgb(shot.color),grow:crit?760:520})}
function skinUltFx(cat){const fx=cat.skin.fx;B.skinFxCount++;B.hitStop=Math.max(B.hitStop,.09);B.shake=Math.max(B.shake,9);
 // 全屏粒子雨（形态粒子）+ 中心巨型法阵环 + 光柱
 for(let i=0;i<150*qMul();i++)B.parts.push({x:rnd(0,750),y:rnd(-80,VIEW_H*.75),vx:rnd(-70,70),vy:rnd(120,430),life:rnd(.7,1.5),color:i%4?fx.ult:fx.core,r:rnd(4,10),grav:60,shape:fx.proj});
 for(let i=0;i<60*qMul();i++){const aa=i/(60*qMul())*6.283;B.parts.push({x:375+Math.cos(aa)*60,y:VIEW_H*.42+Math.sin(aa)*60,vx:Math.cos(aa)*rnd(240,520),vy:Math.sin(aa)*rnd(240,520),life:rnd(.6,1.1),color:i%3?fx.ult:fx.core,r:rnd(4,9),grav:0,shape:fx.proj})}
 B.rings.push({x:375,y:VIEW_H*.42,r:40,life:.8,color:hexRgb(fx.ult),grow:1100});
 B.rings.push({x:cat.x,y:cat.y-40,r:24,life:.7,color:hexRgb(fx.ult),grow:760});
 for(let i=0;i<40;i++)B.parts.push({x:cat.x+rnd(-60,60),y:cat.y+96,vx:rnd(-30,30),vy:rnd(-680,-340),life:rnd(.5,1),color:i%3?fx.ult:fx.core,r:rnd(3,8),grav:200,shape:fx.proj})}
function drawShapeParticle(ctx,p){const r=p.r;ctx.save();ctx.translate(p.x,p.y);ctx.rotate((p.x+p.y)*.02);ctx.fillStyle=p.color;
 const sh=p.shape;
 if(sh==='crescent'){ctx.beginPath();ctx.arc(0,0,r,0,7);ctx.fill();ctx.globalCompositeOperation='destination-out';ctx.beginPath();ctx.arc(r*.55,-r*.2,r*.8,0,7);ctx.fill()}
 else if(sh==='petal'||sh==='peony'){for(let i=0;i<5;i++){ctx.rotate(1.257);ctx.beginPath();ctx.ellipse(0,-r,r*.55,r,0,0,7);ctx.fill()}}
 else if(sh==='bolt'){ctx.beginPath();ctx.moveTo(r*.4,-r*1.7);ctx.lineTo(-r*.7,r*.2);ctx.lineTo(-r*.05,r*.2);ctx.lineTo(-r*.4,r*1.7);ctx.lineTo(r*.8,-r*.3);ctx.lineTo(r*.1,-r*.3);ctx.closePath();ctx.fill()}
 else if(sh==='icecluster'){for(let i=0;i<6;i++){ctx.rotate(1.047);ctx.beginPath();ctx.moveTo(0,-r*1.8);ctx.lineTo(r*.42,0);ctx.lineTo(-r*.42,0);ctx.closePath();ctx.fill()}}
 else if(sh==='shockring'){ctx.strokeStyle=p.color;ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,r*1.3,0,7);ctx.stroke()}
 else{ctx.beginPath();ctx.moveTo(0,-r*1.9);ctx.quadraticCurveTo(r*1.15,r*.3,0,r*1.15);ctx.quadraticCurveTo(-r*1.15,r*.3,0,-r*1.9);ctx.fill();
  ctx.fillStyle='rgba(255,255,255,.85)';ctx.beginPath();ctx.arc(0,-r*.35,r*.42,0,7);ctx.fill()}
 ctx.restore()}
function draw(){
 const cv=$('#battleCanvas');if(!cv)return;const ctx=cv.getContext('2d');
 ctx.save();if(B.shake>0){ctx.translate(rnd(-B.shake,B.shake),rnd(-B.shake,B.shake));B.shake*=.82;if(B.shake<.4)B.shake=0}
 ctx.drawImage(staticLayer(),0,0);
 if(B.ultFlash>0){ctx.fillStyle=`rgba(${hexRgb(B.ultColor||'#ffdc82')},${B.ultFlash*.55})`;ctx.fillRect(0,0,750,VIEW_H)}
 for(const cp of B.corpses){const im=IMG['rat-'+cp.type],k=1-cp.life/.45;ctx.save();ctx.globalAlpha=1-k;ctx.translate(cp.x,cp.y+14+k*16);ctx.rotate(cp.rot*k);if(im)ctx.drawImage(im,-cp.scale/2,-cp.scale,cp.scale,cp.scale);ctx.restore()}
 const sorted=[...B.rats].sort((a,b)=>a.y-b.y);
 for(const r of sorted){const img=IMG['rat-'+r.type];
  const emergeK=r.emerge>0?1-r.emerge/(r.emergeMax||.55):1;
  const s=r.d.scale*(.92+.20*clamp((r.y-spawnY())/Math.max(1,defY()-spawnY()),0,1)); // 平直路面弱透视
  // 走动动画：起伏 + 左右摇摆倾斜 + 挤压拉伸（冻结时静止）
  const walking=r.frozen<=0, ph=r.phase;
  const bob=walking?-Math.abs(Math.sin(ph))*s*.075:0;
  const tilt=walking?Math.sin(ph)*.085:0;
  const sqX=walking?1+Math.sin(ph*2)*.045:1, sqY=walking?1-Math.sin(ph*2)*.04:1;
  const swayX=walking?Math.sin(ph)*s*.03:0;
  ctx.fillStyle='rgba(60,35,0,.3)';ctx.beginPath();
  ctx.ellipse(r.x,r.y+8,s*.34*(1+bob*.004),s*.11,0,0,7);ctx.fill();
  ctx.save();ctx.globalAlpha=.35+.65*emergeK;ctx.translate(r.x+swayX,r.y+14+bob);ctx.rotate(tilt);ctx.scale(sqX,sqY);
  if(img)ctx.drawImage(img,-s/2,-s,s,s);
  if(r.flash>0){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.55;
   if(img)ctx.drawImage(img,-s/2,-s,s,s);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'}
  if(r.burnT>0)drawGlow(ctx,0,-s*.45,s*.62,'rgba(255,120,20,.55)',.8);
  if(r.poisonT>0){ctx.fillStyle='rgba(90,220,60,.22)';
   ctx.beginPath();ctx.ellipse(0,-s*.45,s*.4,s*.46,0,0,7);ctx.fill()}
  if(r.frozen>0||r.slowT>0){ctx.fillStyle=r.frozen>0?'rgba(150,220,255,.45)':'rgba(150,220,255,.24)';
   ctx.beginPath();ctx.ellipse(0,-s*.45,s*.43,s*.5,0,0,7);ctx.fill();
   if(r.frozen>0){ctx.strokeStyle='rgba(220,245,255,.9)';ctx.lineWidth=3;
    ctx.beginPath();ctx.ellipse(0,-s*.45,s*.43,s*.5,0,0,7);ctx.stroke()}}
  ctx.restore();
  // 状态图标（头顶小图标，一眼看出中了什么）
  let ix=r.x-((r.burnT>0)+(r.poisonT>0)+((r.frozen>0||r.slowT>0)?1:0)-1)*17;
  const statusIcon=(key)=>{const im=IMG['icon-'+key];if(im)ctx.drawImage(im,ix-15,r.y-s-38,30,30);ix+=34};
  if(r.burnT>0)statusIcon('fire');
  if(r.frozen>0||r.slowT>0)statusIcon('ice');
  if(r.poisonT>0)statusIcon('poison');
  if(r.hp<r.maxHp){const w=Math.max(56,s*.72);ctx.fillStyle='rgba(40,20,0,.65)';ctx.fillRect(r.x-w/2,r.y-s-4,w,10);
   ctx.fillStyle=r.type==='boss'?'#ff4030':'#7ee83a';ctx.fillRect(r.x-w/2+1,r.y-s-3,(w-2)*clamp(r.hp/r.maxHp,0,1),8)}
 }
 // 电链闪电
 ctx.lineCap='round';ctx.lineJoin='round';
 for(const z of B.zaps){const a=clamp(z.life*4.5,0,1);
  for(const [w,col] of [[9,`rgba(90,180,255,${a*.45})`],[4,`rgba(160,230,255,${a})`],[1.8,`rgba(255,255,255,${a})`]]){
   ctx.strokeStyle=col;ctx.lineWidth=w;
   ctx.beginPath();z.pts.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.stroke()}}
 if(B.focus&&B.focus.hp>0){const r=B.focus,pr=r.d.scale*.62+Math.sin(B.t*8)*5;
  drawGlow(ctx,r.x,r.y-r.d.scale*.45,pr+22,'rgba(255,210,62,.5)',.7);
  ctx.strokeStyle='rgba(255,210,62,.95)';ctx.lineWidth=6;
  ctx.beginPath();ctx.arc(r.x,r.y-r.d.scale*.45,pr,0,7);ctx.stroke();
  ctx.fillStyle='#ffd23e';ctx.beginPath();ctx.moveTo(r.x,r.y-r.d.scale-58);ctx.lineTo(r.x-16,r.y-r.d.scale-86);ctx.lineTo(r.x+16,r.y-r.d.scale-86);ctx.closePath();ctx.fill()}
 if(B.pawFx){const f=B.pawFx,a=clamp(f.life*2.4,0,1);ctx.globalAlpha=a;ctx.fillStyle='#ffd23e';
  ctx.beginPath();ctx.ellipse(f.x,f.y+18,44,34,0,0,7);ctx.fill();
  [[-52,-16],[-18,-38],[18,-38],[52,-16]].forEach(o=>{ctx.beginPath();ctx.ellipse(f.x+o[0],f.y+o[1],17,23,0,0,7);ctx.fill()});ctx.globalAlpha=1}
 // 弹道（按猫差异化形态）
 for(const b of B.bullets){if(b.delay>0)continue;
  const shot=b.shot,tx=b.tgt?b.tgt.x:b.x,ty=b.tgt?b.tgt.y-10:b.y,dx=tx-b.x,dy=ty-b.y,d=Math.hypot(dx,dy)||1;
  const ux=dx/d,uy=dy/d,ang=Math.atan2(dy,dx);
  ctx.lineCap='round';ctx.strokeStyle=shot.color;
  ctx.globalAlpha=.28;ctx.lineWidth=shot.size*.85;
  ctx.beginPath();ctx.moveTo(b.x-ux*130,b.y-uy*130);ctx.lineTo(b.x,b.y);ctx.stroke();
  ctx.globalAlpha=.75;ctx.lineWidth=shot.size*.45;
  ctx.beginPath();ctx.moveTo(b.x-ux*82,b.y-uy*82);ctx.lineTo(b.x,b.y);ctx.stroke();ctx.globalAlpha=1;
  drawGlow(ctx,b.x,b.y,shot.size*(shot.premium?2.6:1.9),shot.color,.85);
  ctx.save();ctx.translate(b.x,b.y);
  if(shot.premium){const S2=shot.size*1.55;ctx.rotate(ang+Math.PI/2);
   drawShapeParticle(ctx,{x:0,y:0,r:S2,color:shot.color,shape:shot.proj});
   ctx.rotate(-(ang+Math.PI/2));ctx.fillStyle=shot.core;ctx.beginPath();ctx.arc(0,0,S2*.34,0,7);ctx.fill()}
  else
  if(shot.kind==='boltArrow'){ctx.rotate(ang);ctx.fillStyle=shot.color;
   ctx.beginPath();ctx.moveTo(20,0);ctx.lineTo(-14,-6);ctx.lineTo(-8,0);ctx.lineTo(-14,6);ctx.closePath();ctx.fill();
   ctx.fillStyle=shot.core;ctx.beginPath();ctx.moveTo(20,0);ctx.lineTo(-4,-2.6);ctx.lineTo(-4,2.6);ctx.closePath();ctx.fill()}
  else if(shot.kind==='shard'){ctx.rotate(ang);
   ctx.fillStyle=shot.color;ctx.beginPath();ctx.moveTo(17,0);ctx.lineTo(-6,-8);ctx.lineTo(-13,0);ctx.lineTo(-6,8);ctx.closePath();ctx.fill();
   ctx.fillStyle=shot.core;ctx.beginPath();ctx.moveTo(17,0);ctx.lineTo(-2,-3);ctx.lineTo(-2,3);ctx.closePath();ctx.fill()}
  else if(shot.kind==='star'){ctx.rotate(b.spin);ctx.fillStyle=shot.color;
   ctx.beginPath();for(let i=0;i<10;i++){const rr=i%2?shot.size*.45:shot.size,aa=i*Math.PI/5-Math.PI/2;
    i?ctx.lineTo(Math.cos(aa)*rr,Math.sin(aa)*rr):ctx.moveTo(Math.cos(aa)*rr,Math.sin(aa)*rr)}
   ctx.closePath();ctx.fill();ctx.fillStyle=shot.core;ctx.beginPath();ctx.arc(0,0,shot.size*.34,0,7);ctx.fill()}
  else if(shot.kind==='disc'){ctx.rotate(b.spin);ctx.fillStyle=shot.color;
   ctx.beginPath();ctx.ellipse(0,0,shot.size,shot.size*.42,0,0,7);ctx.fill();
   ctx.fillStyle=shot.core;ctx.beginPath();ctx.ellipse(0,0,shot.size*.5,shot.size*.2,0,0,7);ctx.fill()}
  else{ // shell / fireball / cannon / tracer：发光弹丸
   ctx.fillStyle=shot.color;ctx.beginPath();ctx.arc(0,0,shot.size*.72,0,7);ctx.fill();
   ctx.fillStyle=shot.core;ctx.beginPath();ctx.arc(0,0,shot.size*.4,0,7);ctx.fill();
   if(shot.kind==='fireball'){ctx.rotate(b.spin);ctx.strokeStyle='rgba(255,160,60,.8)';ctx.lineWidth=3;
    ctx.beginPath();ctx.arc(0,0,shot.size*.72,.4,2.4);ctx.stroke();ctx.beginPath();ctx.arc(0,0,shot.size*.72,3.6,5.6);ctx.stroke()}}
  ctx.restore()}
 // 猫：2D 攻击起手式（蓄力下蹲→前扑/后坐+倾斜旋转+伪3D缩放→回位），每名角色动作不同
 for(const cat of B.cats){const prem=isPremiumSkin(cat.skin),img=(prem?IMG['skin-back-'+cat.id]:null)||IMG['cat-back-'+cat.id]||IMG['cat-'+cat.id],s=prem?192:176,st=ATK_STYLE[cat.id]||CATS[0].atkStyle;
  const idle=0; // 脚踏实地不悬浮，无上下浮动
  const a=cat.atkAnim; // 1=刚出手 → 0=回位
  // 三段式：a>0.78 蓄力下蹲；0.78~0.35 出手前扑/后坐；<0.35 回位
  let dy=0,dx=0,rot=0,scX=1,scY=1;
  if(a>0){const t=1-a;
   if(t<.22){const k=t/.22;dy=14*k;scY=1-.13*k;scX=1+.09*k;rot=st.tilt*.5*k}
   else if(t<.65){const k=(t-.22)/.43,e=Math.sin(k*Math.PI);
    dy=14*(1-k)-st.lunge*e-st.hop*e+st.recoil*k*k;
    dx=Math.sin(k*Math.PI)*(st.sway?(Math.sin(B.t*30)>0?12:-12):st.tilt*46);
    rot=st.tilt*e+st.spin*Math.sin(k*Math.PI);
    scX=1+.1*e;scY=1+.13*e} // 伪3D：出手瞬间放大逼近
   else{const k=(t-.65)/.35;dy=st.recoil*(1-k)*(1-k);rot=st.tilt*(1-k);scX=scY=1+.05*(1-k)}}
  const u=cat.ultAnim,ultJump=u>0?Math.sin(u*Math.PI)*92:0; // 大招跃起
  const ultScale=u>0?1+Math.sin(u*Math.PI)*.38:1;           // 大招放大
  const ultSpin=u>0&&st.ultSpin?Math.sin(u*Math.PI)*.9:0;
  const cy=cat.y+idle+dy-ultJump;
  const sq=1+Math.sin(B.t*2.6+cat.phase)*.012;
  // 皮肤光环：脚下脉冲光圈（纯特效）
  {const fx=cat.skin.fx,pr=46+Math.sin(B.t*4+cat.phase)*4;
   ctx.save();ctx.translate(cat.x,cat.y+96);ctx.scale(1,.34);drawGlow(ctx,0,0,pr+34,fx.aura,.5);ctx.restore();
   ctx.strokeStyle=`rgba(${hexRgb(fx.aura)},.75)`;ctx.lineWidth=4;
   ctx.beginPath();ctx.ellipse(cat.x,cat.y+96,pr,pr*.34,0,0,7);ctx.stroke();
   if(isPremiumSkin(cat.skin)){ctx.save();ctx.translate(cat.x,cat.y+96);ctx.scale(1,.34);ctx.rotate(B.t*1.6+cat.phase);
    ctx.strokeStyle=`rgba(${hexRgb(fx.aura)},.95)`;ctx.lineWidth=5;ctx.setLineDash([16,11]);
    ctx.beginPath();ctx.arc(0,0,pr+16,0,7);ctx.stroke();ctx.setLineDash([]);
    ctx.fillStyle=fx.core;for(let i=0;i<8;i++){const aa=i/8*6.283;ctx.beginPath();ctx.arc(Math.cos(aa)*(pr+16),Math.sin(aa)*(pr+16),5,0,7);ctx.fill()}
    ctx.restore()}}
  ctx.fillStyle='rgba(60,35,0,.35)';ctx.beginPath();
  ctx.ellipse(cat.x,cat.y+98,46*(1-ultJump*.003),11,0,0,7);ctx.fill(); // 阴影随跃起缩小
  if(cat.ult>=100||u>0){const pr=(50+Math.sin(B.t*7)*5)*(u>0?1.5:1);
   drawGlow(ctx,cat.x,cat.y,pr+40,'rgba(255,210,80,.65)',.8);
   ctx.strokeStyle='rgba(255,215,90,.9)';ctx.lineWidth=5;ctx.beginPath();ctx.arc(cat.x,cat.y,pr,0,7);ctx.stroke()}
  ctx.save();ctx.translate(cat.x+dx,cy+96);ctx.rotate(rot*.6+ultSpin*.5);
  ctx.scale(scX*ultScale*(2-sq),scY*ultScale*sq);
  if(img)ctx.drawImage(img,-s/2,-s*500/512,s,s) // 脚底锚点：切图脚在500/512处，踩城墙平台
  ctx.restore()}
 // 枪口闪光
 for(const f of B.flashes){const a=clamp(f.life*9,0,1);
  drawGlow(ctx,f.x,f.y,f.r,f.color,a);
  ctx.strokeStyle=f.color;ctx.lineWidth=3;ctx.globalAlpha=a*.8;
  for(let i=0;i<4;i++){const aa=i*Math.PI/2+B.t*9;
   ctx.beginPath();ctx.moveTo(f.x+Math.cos(aa)*6,f.y+Math.sin(aa)*6);
   ctx.lineTo(f.x+Math.cos(aa)*f.r*1.15,f.y+Math.sin(aa)*f.r*1.15);ctx.stroke()}
  ctx.globalAlpha=1}
 for(const g of B.rings){ctx.strokeStyle=`rgba(${g.color},${clamp(g.life*2.4,0,1)})`;ctx.lineWidth=5;ctx.beginPath();ctx.arc(g.x,g.y,Math.max(0,g.r),0,7);ctx.stroke()}
 for(const p of B.parts){ctx.globalAlpha=clamp(p.life*2,0,1);ctx.fillStyle=p.color;if(p.shape){drawShapeParticle(ctx,p);continue}
  if(p.flame){ctx.save();ctx.translate(p.x,p.y);
   ctx.beginPath();ctx.moveTo(0,-p.r*1.7);ctx.quadraticCurveTo(p.r,p.r*.4,0,p.r);
   ctx.quadraticCurveTo(-p.r,p.r*.4,0,-p.r*1.7);ctx.fill();ctx.restore()}
  else if(p.crystal){ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.x*.05);
   ctx.beginPath();ctx.moveTo(0,-p.r*1.5);ctx.lineTo(p.r*.7,0);ctx.lineTo(0,p.r*1.5);ctx.lineTo(-p.r*.7,0);
   ctx.closePath();ctx.fill();ctx.restore()}
  else if(p.bubble){ctx.beginPath();ctx.arc(p.x,p.y,Math.max(0,p.r),0,7);ctx.strokeStyle=p.color;ctx.lineWidth=2;ctx.stroke();
   ctx.fillStyle='rgba(255,255,255,.65)';ctx.beginPath();ctx.arc(p.x-p.r*.3,p.y-p.r*.3,p.r*.28,0,7);ctx.fill()}
  else{ctx.beginPath();ctx.arc(p.x,p.y,Math.max(0,p.r),0,7);ctx.fill()}}
 for(const bm of B.booms){const k=1-bm.life/bm.max,R=(34+k*105)*bm.scale;
  drawGlow(ctx,bm.x,bm.y,R,bm.color,.95*(1-k));drawGlow(ctx,bm.x,bm.y,R*.45,'rgba(255,255,240,.9)',.9*(1-k))}
 ctx.globalAlpha=1;ctx.textAlign='center';
 for(const t of B.texts){ctx.font=`900 ${t.size}px "PingFang SC","Microsoft YaHei",sans-serif`;
  ctx.lineWidth=7;ctx.strokeStyle='rgba(90,40,0,.9)';ctx.strokeText(t.txt,t.x,t.y);ctx.fillStyle=t.color;ctx.fillText(t.txt,t.x,t.y)}
 ctx.restore();
}

// 战斗引擎：Canvas 渲染（素材图）+ DOM HUD
// 技能特效：灼烧火焰粒子/冰冻冰晶/电链闪电/毒泡/溅射爆炸，选了什么看得见什么
// 动画：鼠走动（起伏+摇摆+挤压+脚步尘土）、猫攻击动作（后坐/前扑/武器闪光）
// 差异化：每只猫弹道形态/颜色/效果不同（见 CAT_SHOT）
const IMG={};
function loadImg(key,src){return new Promise(r=>{const i=new Image();i.onload=()=>{IMG[key]=i;r()};i.onerror=()=>r();i.src=src})}
async function preload(){const jobs=[];
 CATS.forEach(c=>jobs.push(loadImg('cat-'+c.id,A+'cats/cat-'+c.id+'.png')));
 Object.keys(RATS).forEach(k=>jobs.push(loadImg('rat-'+k,A+'rats/'+RATS[k].img+'.png')));
 ['fire','ice','bolt','poison'].forEach(e=>jobs.push(loadImg('icon-'+e,A+'icons/icon-elem-'+e+'.png')));
 jobs.push(loadImg('bg',A+'bg/bg-battle-2x.webp'));
 await Promise.all(jobs)}
// 每只猫的攻击形态：弹道种类/颜色/速度/固有效果
const CAT_SHOT={
 daju:{kind:'shell',color:'#ff8a2a',core:'#fff3c8',spd:760,size:15,splash:86,muzzle:'#ffb03a'},      // 重炮榴弹溅射
 yeying:{kind:'boltArrow',color:'#b45aff',core:'#f3e2ff',spd:1280,size:8,pierce:1,muzzle:'#c98aff'}, // 穿透弩箭
 tuantuan:{kind:'star',color:'#ffd23e',core:'#fffbe8',spd:880,size:11,heal:.35,muzzle:'#ffe98a'},    // 星光弹回防线
 shandian:{kind:'tracer',color:'#ffe23e',core:'#ffffff',spd:1420,size:6,shots:2,muzzle:'#fff06a'},   // 双枪连射
 xueqiu:{kind:'shard',color:'#5ac8ff',core:'#eaf9ff',spd:920,size:10,slow:.32,muzzle:'#aee9ff'},     // 冰晶减速
 ahui:{kind:'disc',color:'#ffb03a',core:'#fff3c8',spd:820,size:14,knock:46,muzzle:'#ffd23e'},        // 锅盖盾击退
 huahua:{kind:'fireball',color:'#ff5a3a',core:'#ffe9a8',spd:840,size:14,burn:1.2,splash:64,muzzle:'#ff8a5a'}, // 花火法球点燃
 chuanzhang:{kind:'cannon',color:'#3a9aff',core:'#e2f2ff',spd:900,size:13,splash:58,muzzle:'#7ec2ff'}, // 舰炮水花溅射
};
let B=null;
function startBattle(level,ui){
 const power=teamPower(), ratio=power/level.rec;
 const total=level.total, dur=level.dur; // 难度表见 config LEVELS：随玩家成长提升
 B={level,ui,t:0,spawned:0,total,dur,kills:0,defMax:8500,def:8500,exp:0,expNeed:8,lv:1,
  rats:[],bullets:[],texts:[],parts:[],rings:[],zaps:[],flashes:[],speed:1,paused:false,over:false,refresh:2,stacks:{},
  mods:{atk:1,spd:1,crit:0,critDmg:1.8,multi:0,pierce:0,splash:48,burn:0,ice:0,chain:0,poison:0,ultRate:1,expMul:1,eliteMul:1,freezeT:0},
  cats:S.lineup.map((id,i)=>{const c=catById(id),st=S.cats[id];
   const xs=S.lineup.length===1?[375]:S.lineup.length===2?[260,490]:[150,375,600];
   return{id,c,x:xs[i],y:VIEW_H-222,cd:rnd(0,.4),ult:rnd(15,35),atkAnim:0,ultAnim:0,phase:rnd(0,6.28),
    atk:(c.atk*(1+(st.lv-1)*.055)+equipStatsFor(id).atk*.9)*(.36+Math.min(ratio,1.7)*.24),
    spd:c.spd,crit:c.crit+equipStatsFor(id).crit,healBonus:equipStatsFor(id).heal}}),
  bannerShown:{},shake:0,last:performance.now(),raf:0,freezeCd:20};
 B.defMax+=Math.round(S.lineup.reduce((a,id)=>a+equipStatsFor(id).hp,0)*1.6);B.def=B.defMax;
 if(activeBonds().length)B.mods.atk*=1.08;
 ui.buildBattle(B);const initN=level.n<=2?6:12;for(let i=0;i<initN;i++){spawnRat();B.rats[i].y=96+i*36;B.rats[i].x=130+(i*97)%490}
 B.raf=requestAnimationFrame(loop);
}
function spawnRat(){
 const n=B.level.n,p=B.spawned/B.total;let type='normal';const r=Math.random();
 // 敌人随关卡逐步解锁：1 幼/普通 → 2 疾风 → 3 盾牌 → 4 自爆 → 5 铁桶 → 7 精英 → 10 鼠王
 if(B.spawned===B.total-1&&n===10)type='boss';
 else if(p>.93&&n>=7&&B.spawned%37===0)type='elite';
 else if(n>=5&&r<.08+n*.005)type='tank';
 else if(n>=4&&r<.15+n*.005)type='bomber';
 else if(n>=3&&r<.22+n*.005)type='shield';
 else if(n>=2&&r<.34)type='fast';
 else if(r<.62)type='baby';
 const d=RATS[type],hpMul=B.level.gate?1.18:1;
 const hp=(type==='boss'?B.level.hp*46:B.level.hp)*d.hp*hpMul*(0.85+p*.5);
 B.rats.push({type,d,x:rnd(115,635),y:rnd(80,290),hp,maxHp:hp,spd:d.spd*1.22*B.level.spd*rnd(.85,1.15),
  slow:0,slowT:0,burnT:0,burnDps:0,poisonT:0,poisonDps:0,frozen:0,wob:rnd(0,6.28),flash:0,
  phase:rnd(0,6.28),fxAcc:0,dotAcc:0,dotShow:0,knockV:0});
 B.spawned++;
}
function loop(now){
 if(!B||B.over)return;
 let dt=clamp((now-B.last)/1000,0,.05);B.last=now;
 if(!B.paused){for(let s=0;s<B.speed;s++)tick(dt)}
 draw();B.ui.updateHud(B);
 B.raf=requestAnimationFrame(loop);
}
function tick(dt){
 B.t+=dt;
 const interval=B.dur/B.total;
 B.spawnAcc=(B.spawnAcc||0)+dt;
 const tide=(B.t/B.dur>.42&&B.t/B.dur<.58)||(B.t/B.dur>.72&&B.t/B.dur<.86);
 if(tide&&!B.bannerShown[Math.floor(B.t/B.dur*10)]){B.bannerShown[Math.floor(B.t/B.dur*10)]=1;B.ui.banner('鼠潮来袭！！！');SFX.hurt()}
 while(B.spawnAcc>interval*(tide?.5:.95)&&B.spawned<B.total){B.spawnAcc-=interval*(tide?.5:.95);spawnRat()}
 if(B.ultFlash>0)B.ultFlash-=dt;
 if(B.mods.freezeT>0){B.freezeCd-=dt;if(B.freezeCd<=0){B.freezeCd=22;
  B.rats.forEach(r=>{r.frozen=Math.max(r.frozen,1.5);iceBurst(r)});B.ui.banner('极寒领域！');
  B.rings.push({x:375,y:520,r:60,life:.7,color:'140,220,255',grow:900})}}
 // 猫攻击：动作动画 + 差异化弹道
 for(const cat of B.cats){
  cat.cd-=dt;cat.ult=clamp(cat.ult+dt*2.6*B.mods.ultRate,0,100);
  if(cat.atkAnim>0)cat.atkAnim=Math.max(0,cat.atkAnim-dt*5.2);
  if(cat.ultAnim>0)cat.ultAnim=Math.max(0,cat.ultAnim-dt*2.2);
  if(cat.cd<=0&&B.rats.length){
   const shot=CAT_SHOT[cat.id]||CAT_SHOT.daju;
   cat.cd=1/(cat.spd*B.mods.spd);
   cat.atkAnim=1; // 触发后坐/前扑动作
   const targets=[...B.rats].sort((a,b)=>(b.y-Math.min(b.hp,3200)*.12)-(a.y-Math.min(a.hp,3200)*.12)).slice(0,1+B.mods.multi); // 优先打靠前且能打死的，避免被铁桶鼠堵枪
   const shots=shot.shots||1;
   targets.forEach((t,ti)=>{for(let k=0;k<shots;k++)
    B.bullets.push({x:cat.x+(k-(shots-1)/2)*34,y:cat.y-105,tgt:t,spd:shot.spd,cat,shot,
     dmg:cat.atk*B.mods.atk*rnd(.9,1.1)/shots,pierce:B.mods.pierce+(shot.pierce||0),hit:new Set(),delay:k*.07,spin:rnd(0,6.28)})});
   B.flashes.push({x:cat.x,y:cat.y-118,r:shot.size*2.6,life:.11,color:shot.muzzle});
   SFX.shoot();
  }
 }
 // 子弹
 for(const b of B.bullets){
  if(b.delay>0){b.delay-=dt;continue}
  if(!b.tgt||b.tgt.hp<=0){b.dead=1;continue}
  const dx=b.tgt.x-b.x,dy=(b.tgt.y-10)-b.y,dist=Math.hypot(dx,dy),step=b.spd*dt;
  b.spin+=dt*14;
  // 弹道拖尾粒子（按弹种配色）
  if(Math.random()<.75)B.parts.push({x:b.x+rnd(-3,3),y:b.y+rnd(-3,3),vx:rnd(-26,26),vy:rnd(10,70),
   life:rnd(.16,.34),color:b.shot.color,r:rnd(2.5,b.shot.size*.42),grav:-60});
  if(dist<step+26){hitRat(b.tgt,b);
   if(b.pierce>0){b.pierce--;const nx=B.rats.filter(r=>r.hp>0&&r!==b.tgt&&!b.hit.has(r))
     .sort((a,c)=>Math.hypot(a.x-b.x,a.y-b.y)-Math.hypot(c.x-b.x,c.y-b.y))[0];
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
   if(r.dotShow>=.5&&r.hp>0){addText(r.x+rnd(-18,18),r.y-r.d.scale-16,'-'+Math.round(r.dotAcc),dotColor,30);r.dotAcc=0;r.dotShow=0}}
  statusFx(r,dt);
  if(r.hp<=0)continue;
  if(r.frozen>0){r.frozen-=dt;continue}
  const slow=r.slowT>0?(r.slowT-=dt,1-r.slow):1;
  const vy=r.spd*slow;
  r.y+=vy*dt;r.x+=Math.sin(B.t*2.2+r.wob)*14*dt;
  if(r.knockV){r.y-=r.knockV*dt;r.knockV*=Math.pow(.02,dt);if(r.knockV<4)r.knockV=0}
  // 走动：步频随速度，冻结/减速时变慢
  r.phase+=dt*(4.2+vy*.055);
  if(Math.sin(r.phase)>0.96&&Math.random()<.5) // 落脚尘土
   B.parts.push({x:r.x+rnd(-22,22),y:r.y+10,vx:rnd(-30,30),vy:rnd(-16,6),life:rnd(.25,.45),color:'rgba(196,160,105,.8)',r:rnd(3,6),grav:30});
  if(r.y>VIEW_H-299){r.hp=0;r.escaped=1;B.def-=r.d.dmg*B.level.dmg*(S.lineup.includes('ahui')?.82:1);B.shake=8;SFX.hurt();
   addText(r.x,1010,'-'+Math.round(r.d.dmg*B.level.dmg),'#ff5040',40);
   if(B.def<=0){B.def=0;endBattle(false)}}
 }
 B.rats=B.rats.filter(r=>r.hp>0);
 for(const t of B.texts){t.y-=62*dt;t.life-=dt}B.texts=B.texts.filter(t=>t.life>0);
 for(const p of B.parts){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=(p.grav==null?420:p.grav)*dt;p.life-=dt}
 B.parts=B.parts.filter(p=>p.life>0);
 if(B.parts.length>900)B.parts.splice(0,B.parts.length-900);
 for(const g of B.rings){g.r+=(g.grow||260)*dt;g.life-=dt}B.rings=B.rings.filter(g=>g.life>0);
 for(const z of B.zaps)z.life-=dt;B.zaps=B.zaps.filter(z=>z.life>0);
 for(const f of B.flashes)f.life-=dt;B.flashes=B.flashes.filter(f=>f.life>0);
 if(B.spawned>=B.total&&!B.rats.length&&!B.over)endBattle(true);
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
function hitRat(r,b){
 const shot=b.shot,crit=Math.random()*100<(b.cat.crit+B.mods.crit);
 let dmg=b.dmg*(crit?B.mods.critDmg:1);
 if(r.d.armor)dmg*=1-r.d.armor;
 if(r.type==='elite'||r.type==='boss')dmg*=B.mods.eliteMul;
 damage(r,dmg,crit?'#ffd23e':'#ffffff',false,crit);
 // —— 技能与猫固有效果（看得见） ——
 const burnLv=B.mods.burn+(shot.burn||0);
 if(burnLv>0){r.burnT=2.6;r.burnDps=Math.max(r.burnDps,b.dmg*.16*burnLv);
  for(let i=0;i<6;i++)B.parts.push({x:r.x+rnd(-24,24),y:r.y-r.d.scale*.45,vx:rnd(-30,30),vy:rnd(-170,-80),
   life:rnd(.3,.55),color:'#ff8a2a',r:rnd(4,8),grav:-260,flame:1})}
 if(B.mods.poison>0){r.poisonT=3.2;r.poisonDps=Math.max(r.poisonDps,b.dmg*.13*B.mods.poison)}
 const slowLv=B.mods.ice+(shot.slow?1:0);
 if(slowLv>0){r.slow=clamp(.16*slowLv+(shot.slow||0),0,.68);r.slowT=1.8;
  if(B.mods.ice>=3&&Math.random()<.12){r.frozen=Math.max(r.frozen,1);iceBurst(r)}}
 if(shot.knock)r.knockV=Math.max(r.knockV,shot.knock*3.2);
 if(shot.heal&&B.def<B.defMax){const h=B.defMax*.0016*shot.heal*10*(1+(b.cat.healBonus||0)*.04);
  B.def=clamp(B.def+h,0,B.defMax);
  B.parts.push({x:b.cat.x+rnd(-40,40),y:b.cat.y-70,vx:rnd(-16,16),vy:rnd(-90,-50),life:.7,color:'#7dff8a',r:5,grav:-60})}
 // 溅射（技能爆裂弹头 + 大橘/花花/船长固有）
 const splashR=Math.max(B.mods.splash,shot.splash||0);
 if(splashR>52||shot.splash){B.rings.push({x:r.x,y:r.y-18,r:12,life:.3,color:'255,150,50',grow:splashR*3.4});
  burst(r.x,r.y-16,'#ff9040',10)}
 B.rats.forEach(o=>{if(o!==r&&o.hp>0&&Math.hypot(o.x-r.x,o.y-r.y)<splashR){
  damage(o,dmg*.38,null,true);
  if(burnLv>0){o.burnT=Math.max(o.burnT,1.6);o.burnDps=Math.max(o.burnDps,b.dmg*.1*burnLv)}}});
 // 电链：闪电连线跳跃
 if(B.mods.chain>0){let from=r;
  for(let i=0;i<B.mods.chain;i++){
   const nx=B.rats.filter(o=>o.hp>0&&o!==from&&Math.hypot(o.x-from.x,o.y-from.y)<200)
    .sort((a,c)=>Math.hypot(a.x-from.x,a.y-from.y)-Math.hypot(c.x-from.x,c.y-from.y))[0];
   if(!nx)break;
   zapFx(from.x,from.y-from.d.scale*.45,nx.x,nx.y-nx.d.scale*.45);
   damage(nx,dmg*.55,'#7ee7ff',true);burst(nx.x,nx.y-20,'#7ee7ff',6);from=nx}}
 burst(r.x,r.y-16,crit?'#ffd23e':shot.color,crit?10:5);
 B.rings.push({x:r.x,y:r.y-18,r:8,life:.28,color:crit?'255,210,62':'255,160,60'});
 crit?SFX.crit():SFX.hit();
}
function damage(r,dmg,color,silent,crit){
 if(r.hp<=0)return;r.hp-=dmg;r.flash=.09;
 if(!silent&&B.texts.length<52)addText(r.x+rnd(-24,24),r.y-58,Math.round(dmg)+(crit?'!':''),color||'#fff',crit?46:33);
 if(r.hp<=0&&!r.escaped){B.kills++;SFX.die();burst(r.x,r.y-10,'#ffe9a8',12);
  gainExp(r.d.exp);B.cats.forEach(c=>c.ult=clamp(c.ult+1.1*B.mods.ultRate,0,100))}
}
function gainExp(n){B.exp+=n*B.mods.expMul;
 if(B.exp>=B.expNeed&&!B.over){B.exp-=B.expNeed;B.lv++;B.expNeed=Math.round(B.expNeed*1.22+2);SFX.level();B.ui.showChoice(B)}}
function addText(x,y,txt,color,size){B.texts.push({x,y,txt,color,size,life:.85})}
function burst(x,y,color,n){for(let i=0;i<n;i++)B.parts.push({x,y,vx:rnd(-190,190),vy:rnd(-260,40),life:rnd(.3,.65),color,r:rnd(3,7)})}
function castUlt(i){const cat=B.cats[i];if(!cat||cat.ult<100||B.paused||B.over)return;cat.ult=0;cat.ultAnim=1;SFX.ult();
 B.ui.banner(cat.c.ult+'！');B.rings.push({x:cat.x,y:cat.y-40,r:30,life:.6,color:'255,220,100'});B.ultFlash=.35;
 const shot0=CAT_SHOT[cat.id]||CAT_SHOT.daju;
 for(let k=0;k<34;k++){const aa=k/34*6.283;B.parts.push({x:cat.x,y:cat.y-30,vx:Math.cos(aa)*rnd(160,380),vy:Math.sin(aa)*rnd(160,380)-90,life:rnd(.45,.85),color:shot0.color,r:rnd(4,9),grav:120})}
 B.rings.push({x:cat.x,y:cat.y-30,r:16,life:.55,color:'255,220,100',grow:640});
 if(cat.id==='tuantuan'){B.def=clamp(B.def+B.defMax*.22,0,B.defMax);addText(375,VIEW_H-384,'防线修复','#7dff8a',44);
  for(let k=0;k<26;k++)B.parts.push({x:rnd(60,690),y:rnd(760,1020),vx:rnd(-20,20),vy:rnd(-120,-60),life:rnd(.5,1),color:'#7dff8a',r:rnd(3,7),grav:-80})}
 else if(cat.id==='xueqiu'){B.rats.forEach(r=>{r.frozen=Math.max(r.frozen,2.6);iceBurst(r);damage(r,cat.atk*2.2*B.mods.atk,'#aee9ff')})}
 else if(cat.id==='ahui'){B.def=clamp(B.def+B.defMax*.15,0,B.defMax);
  B.rings.push({x:375,y:1010,r:40,life:.55,color:'255,210,90',grow:900});
  B.rats.forEach(r=>{r.knockV=Math.max(r.knockV,320);damage(r,cat.atk*1.6*B.mods.atk,'#ffe9a8')})}
 else if(cat.id==='yeying'||cat.id==='shandian'||cat.id==='chuanzhang'){
  [...B.rats].sort((a,b)=>b.y-a.y).slice(0,26).forEach((r,k)=>{
   setTimeout(()=>{if(!B||B.over)return;zapFx(cat.x,cat.y-110,r.x,r.y-r.d.scale*.45);
    damage(r,cat.atk*2.6*B.mods.atk,'#c98aff',false,true);burst(r.x,r.y-14,'#b45aff',7)},k*36)});
  B.shake=7}
 else{const mul=cat.id==='daju'||cat.id==='huahua'?4.2:3.1;
  [...B.rats].forEach(r=>{r.burnT=Math.max(r.burnT,3);r.burnDps=Math.max(r.burnDps,cat.atk*.3);
   damage(r,cat.atk*mul*B.mods.atk,'#ffd23e',false,true);burst(r.x,r.y-14,'#ff9040',9)});B.shake=10}
}
function applySkill(s){B.stacks[s.id]=(B.stacks[s.id]||0)+1;const m=B.mods;
 if(s.id==='atk')m.atk*=1.18;else if(s.id==='burn')m.burn++;else if(s.id==='splash')m.splash*=1.4;
 else if(s.id==='ice')m.ice++;else if(s.id==='freeze')m.freezeT=1;else if(s.id==='chain')m.chain++;
 else if(s.id==='bolt'){m.chain++;m.atk*=1.06}else if(s.id==='speed')m.spd*=1.15;
 else if(s.id==='multi')m.multi++;else if(s.id==='pierce')m.pierce+=2;
 else if(s.id==='crit'){m.crit+=12;m.critDmg+=.4}else if(s.id==='poison')m.poison++;
 else if(s.id==='hp'){B.defMax=Math.round(B.defMax*1.18);B.def=clamp(B.def+B.defMax*.15,0,B.defMax)}
 else if(s.id==='ult')m.ultRate*=1.35;else if(s.id==='exp')m.expMul*=1.3;else if(s.id==='dmg')m.eliteMul*=1.35;
}
function endBattle(win){if(B.over)return;B.over=true;cancelAnimationFrame(B.raf);
 const ratio=B.def/B.defMax,tier=!win?0:ratio>.92?3:ratio>.5?2:1;
 const mul=win?1:.7,lv=B.level.n;
 const rewards={fish:Math.round((260+lv*90)*mul),coin:Math.round((420+lv*130)*mul),
  ticket:win&&lv%2===0?2:1,gem:tier===3?3:tier===2?1:0};
 let drop=null;
 if(win){const q=lv>=10?'purple':lv>=5?'blue':'green',up=lv>=10?'gold':lv>=5?'purple':'blue';
  drop=mkEquip(SLOTS[ri(0,5)].id,Math.random()<.25?up:q,1+lv*2);S.bag.push(drop)}
 S.fish+=rewards.fish;S.coin+=rewards.coin;S.ticket+=rewards.ticket;S.gem+=rewards.gem;
 if(win){S.wins++;S.stars[lv]=Math.max(S.stars[lv]||0,tier);S.progress=Math.max(S.progress,Math.min(10,lv+1));S.selLevel=Math.min(10,lv+1)}
 trackStat('battles');trackStat('kills',B.kills);
 const catExp=Math.round((40+lv*35)*(win?1:.6));
 const ups=S.lineup.map(id=>({id,ups:gainCatExp(id,catExp)}));
 const books=win?2+Math.ceil(lv/2):1;S.expBooks=(S.expBooks||0)+books;
 let gift=null;if(win&&tier===3){gift=lv>=8?'gift_mix':lv>=4?'gift_ticket':'gift_fish';
  if(!S.items)S.items={};S.items[gift]=(S.items[gift]||0)+1}
 save();win?SFX.win():SFX.lose();
 B.ui.showResult({win,tier,rewards,drop,kills:B.kills,total:B.total,defRatio:ratio,level:B.level,time:B.t,choices:Object.values(B.stacks).reduce((a,b)=>a+b,0),catExp,ups,books,gift});
}
function draw(){
 const cv=$('#battleCanvas');if(!cv)return;const ctx=cv.getContext('2d');
 ctx.save();if(B.shake>0){ctx.translate(rnd(-B.shake,B.shake),rnd(-B.shake,B.shake));B.shake*=.82;if(B.shake<.4)B.shake=0}
 ctx.filter='saturate(1.18) brightness(1.06) contrast(1.04)';if(IMG.bg){const iw=IMG.bg.width,ih=IMG.bg.height,sc=Math.max(750/iw,VIEW_H/ih),dw=iw*sc,dh=ih*sc;ctx.drawImage(IMG.bg,(750-dw)/2,(VIEW_H-dh)/2,dw,dh)}ctx.filter='none';
 {const g=ctx.createRadialGradient(375,300,80,375,560,780);g.addColorStop(0,'rgba(255,205,110,.20)');g.addColorStop(.55,'rgba(255,180,80,0)');g.addColorStop(1,'rgba(50,25,0,.30)');ctx.fillStyle=g;ctx.fillRect(0,0,750,VIEW_H)}
 if(B.ultFlash>0){ctx.fillStyle=`rgba(255,220,130,${B.ultFlash*.55})`;ctx.fillRect(0,0,750,VIEW_H)}
 ctx.fillStyle='rgba(70,38,8,.28)';ctx.fillRect(0,VIEW_H-306,750,14);
 const sorted=[...B.rats].sort((a,b)=>a.y-b.y);
 for(const r of sorted){const img=IMG['rat-'+r.type],s=r.d.scale;
  // 走动动画：起伏 + 左右摇摆倾斜 + 挤压拉伸（冻结时静止）
  const walking=r.frozen<=0, ph=r.phase;
  const bob=walking?-Math.abs(Math.sin(ph))*s*.075:0;
  const tilt=walking?Math.sin(ph)*.085:0;
  const sqX=walking?1+Math.sin(ph*2)*.045:1, sqY=walking?1-Math.sin(ph*2)*.04:1;
  const swayX=walking?Math.sin(ph)*s*.03:0;
  ctx.fillStyle='rgba(60,35,0,.3)';ctx.beginPath();
  ctx.ellipse(r.x,r.y+8,s*.34*(1+bob*.004),s*.11,0,0,7);ctx.fill();
  ctx.save();ctx.translate(r.x+swayX,r.y+14+bob);ctx.rotate(tilt);ctx.scale(sqX,sqY);
  if(img)ctx.drawImage(img,-s/2,-s,s,s);
  if(r.flash>0){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.55;
   if(img)ctx.drawImage(img,-s/2,-s,s,s);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'}
  if(r.burnT>0){ctx.globalCompositeOperation='lighter';
   const fg=ctx.createRadialGradient(0,-s*.45,4,0,-s*.45,s*.55);
   fg.addColorStop(0,'rgba(255,150,40,.68)');fg.addColorStop(.6,'rgba(255,110,20,.34)');fg.addColorStop(1,'rgba(255,90,10,0)');
   ctx.fillStyle=fg;ctx.beginPath();ctx.arc(0,-s*.45,s*.55,0,7);ctx.fill();ctx.globalCompositeOperation='source-over'}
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
   ctx.strokeStyle=col;ctx.lineWidth=w;ctx.shadowColor='#5ac8ff';ctx.shadowBlur=12;
   ctx.beginPath();z.pts.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.stroke()}
  ctx.shadowBlur=0}
 // 弹道（按猫差异化形态）
 for(const b of B.bullets){if(b.delay>0)continue;
  const shot=b.shot,tx=b.tgt?b.tgt.x:b.x,ty=b.tgt?b.tgt.y-10:b.y,dx=tx-b.x,dy=ty-b.y,d=Math.hypot(dx,dy)||1;
  const ux=dx/d,uy=dy/d,ang=Math.atan2(dy,dx);
  const grd=ctx.createLinearGradient(b.x-ux*70,b.y-uy*70,b.x,b.y);
  grd.addColorStop(0,'rgba(0,0,0,0)');grd.addColorStop(1,shot.color);
  ctx.globalAlpha=.75;ctx.strokeStyle=grd;ctx.lineWidth=shot.size*.62;
  ctx.beginPath();ctx.moveTo(b.x-ux*70,b.y-uy*70);ctx.lineTo(b.x,b.y);ctx.stroke();ctx.globalAlpha=1;
  ctx.save();ctx.translate(b.x,b.y);ctx.shadowColor=shot.color;ctx.shadowBlur=16;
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
   const rg=ctx.createRadialGradient(0,0,1,0,0,shot.size);
   rg.addColorStop(0,shot.core);rg.addColorStop(.55,shot.color);rg.addColorStop(1,'rgba(0,0,0,0)');
   ctx.fillStyle=rg;ctx.beginPath();ctx.arc(0,0,shot.size,0,7);ctx.fill();
   if(shot.kind==='fireball'){ctx.rotate(b.spin);ctx.strokeStyle='rgba(255,160,60,.8)';ctx.lineWidth=3;
    ctx.beginPath();ctx.arc(0,0,shot.size*.72,.4,2.4);ctx.stroke();ctx.beginPath();ctx.arc(0,0,shot.size*.72,3.6,5.6);ctx.stroke()}}
  ctx.restore();ctx.shadowBlur=0}
 // 猫：2D 攻击起手式（蓄力下蹲→前扑/后坐+倾斜旋转+伪3D缩放→回位），每只猫动作不同
 const ATK_STYLE={ // lunge前扑量 recoil后坐量 tilt倾斜 spin旋转 hop跳跃
  daju:{lunge:6,recoil:30,tilt:-.14,spin:0,hop:0},      // 重炮：蓄力后强后坐
  yeying:{lunge:34,recoil:8,tilt:.2,spin:.5,hop:10},     // 刺客：前扑旋身
  tuantuan:{lunge:10,recoil:6,tilt:-.1,spin:0,hop:30},   // 治疗：小跳挥杖
  shandian:{lunge:16,recoil:14,tilt:.24,spin:0,hop:6},   // 速射：左右摇摆双枪
  xueqiu:{lunge:12,recoil:10,tilt:-.18,spin:-.3,hop:8},  // 冰控：摆身挥杖
  ahui:{lunge:38,recoil:4,tilt:.08,spin:0,hop:0},        // 坦克：举盾前顶放大
  huahua:{lunge:14,recoil:10,tilt:.16,spin:.8,hop:18},   // 元素：旋转跳跃
  chuanzhang:{lunge:8,recoil:24,tilt:-.2,spin:0,hop:4},  // 船长：舰炮后坐侧倾
 };
 for(const cat of B.cats){const img=IMG['cat-'+cat.id],s=196,st=ATK_STYLE[cat.id]||ATK_STYLE.daju;
  const idle=Math.sin(B.t*2.6+cat.phase)*3.5;
  const a=cat.atkAnim; // 1=刚出手 → 0=回位
  // 三段式：a>0.78 蓄力下蹲；0.78~0.35 出手前扑/后坐；<0.35 回位
  let dy=0,dx=0,rot=0,scX=1,scY=1;
  if(a>0){const t=1-a;
   if(t<.22){const k=t/.22;dy=14*k;scY=1-.13*k;scX=1+.09*k;rot=st.tilt*.5*k}
   else if(t<.65){const k=(t-.22)/.43,e=Math.sin(k*Math.PI);
    dy=14*(1-k)-st.lunge*e-st.hop*e+st.recoil*k*k;
    dx=Math.sin(k*Math.PI)*(cat.id==='shandian'?(Math.sin(B.t*30)>0?12:-12):st.tilt*46);
    rot=st.tilt*e+st.spin*Math.sin(k*Math.PI);
    scX=1+.1*e;scY=1+.13*e} // 伪3D：出手瞬间放大逼近
   else{const k=(t-.65)/.35;dy=st.recoil*(1-k)*(1-k);rot=st.tilt*(1-k);scX=scY=1+.05*(1-k)}}
  const u=cat.ultAnim,ultJump=u>0?Math.sin(u*Math.PI)*92:0; // 大招跃起
  const ultScale=u>0?1+Math.sin(u*Math.PI)*.38:1;           // 大招放大
  const ultSpin=u>0&&(cat.id==='huahua'||cat.id==='yeying'||cat.id==='tuantuan')?Math.sin(u*Math.PI)*.9:0;
  const cy=cat.y+idle+dy-ultJump;
  const sq=1+Math.sin(B.t*2.6+cat.phase)*.012;
  ctx.fillStyle='rgba(60,35,0,.35)';ctx.beginPath();
  ctx.ellipse(cat.x,cat.y+86,74*(1-ultJump*.003),17,0,0,7);ctx.fill(); // 阴影随跃起缩小
  if(cat.ult>=100||u>0){const pr=(86+Math.sin(B.t*7)*7)*(u>0?1.5:1);
   const hg=ctx.createRadialGradient(cat.x,cat.y,10,cat.x,cat.y,pr+34);
   hg.addColorStop(0,'rgba(255,220,110,.5)');hg.addColorStop(1,'rgba(255,220,110,0)');ctx.fillStyle=hg;
   ctx.beginPath();ctx.arc(cat.x,cat.y,pr+34,0,7);ctx.fill();
   ctx.strokeStyle='rgba(255,215,90,.9)';ctx.lineWidth=5;ctx.beginPath();ctx.arc(cat.x,cat.y,pr,0,7);ctx.stroke()}
  ctx.save();ctx.translate(cat.x+dx,cy+70);ctx.rotate(rot+ultSpin);
  ctx.scale(scX*ultScale*(2-sq),scY*ultScale*sq);
  if(img)ctx.drawImage(img,-s/2,-s/2-70,s,s);
  ctx.restore()}
 // 枪口闪光
 for(const f of B.flashes){const a=clamp(f.life*9,0,1);
  const fg=ctx.createRadialGradient(f.x,f.y,1,f.x,f.y,f.r);
  fg.addColorStop(0,`rgba(255,255,240,${a})`);fg.addColorStop(.4,f.color);fg.addColorStop(1,'rgba(0,0,0,0)');
  ctx.globalAlpha=a;ctx.fillStyle=fg;ctx.beginPath();ctx.arc(f.x,f.y,f.r,0,7);ctx.fill();ctx.globalAlpha=1;
  ctx.strokeStyle=f.color;ctx.lineWidth=3;ctx.globalAlpha=a*.8;
  for(let i=0;i<4;i++){const aa=i*Math.PI/2+B.t*9;
   ctx.beginPath();ctx.moveTo(f.x+Math.cos(aa)*6,f.y+Math.sin(aa)*6);
   ctx.lineTo(f.x+Math.cos(aa)*f.r*1.15,f.y+Math.sin(aa)*f.r*1.15);ctx.stroke()}
  ctx.globalAlpha=1}
 for(const g of B.rings){ctx.strokeStyle=`rgba(${g.color},${clamp(g.life*2.4,0,1)})`;ctx.lineWidth=5;ctx.beginPath();ctx.arc(g.x,g.y,Math.max(0,g.r),0,7);ctx.stroke()}
 for(const p of B.parts){ctx.globalAlpha=clamp(p.life*2,0,1);ctx.fillStyle=p.color;
  if(p.flame){ctx.save();ctx.translate(p.x,p.y);
   ctx.beginPath();ctx.moveTo(0,-p.r*1.7);ctx.quadraticCurveTo(p.r,p.r*.4,0,p.r);
   ctx.quadraticCurveTo(-p.r,p.r*.4,0,-p.r*1.7);ctx.fill();ctx.restore()}
  else if(p.crystal){ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.x*.05);
   ctx.beginPath();ctx.moveTo(0,-p.r*1.5);ctx.lineTo(p.r*.7,0);ctx.lineTo(0,p.r*1.5);ctx.lineTo(-p.r*.7,0);
   ctx.closePath();ctx.fill();ctx.restore()}
  else if(p.bubble){ctx.beginPath();ctx.arc(p.x,p.y,Math.max(0,p.r),0,7);ctx.strokeStyle=p.color;ctx.lineWidth=2;ctx.stroke();
   ctx.fillStyle='rgba(255,255,255,.65)';ctx.beginPath();ctx.arc(p.x-p.r*.3,p.y-p.r*.3,p.r*.28,0,7);ctx.fill()}
  else{ctx.beginPath();ctx.arc(p.x,p.y,Math.max(0,p.r),0,7);ctx.fill()}}
 ctx.globalAlpha=1;ctx.textAlign='center';
 for(const t of B.texts){ctx.font=`900 ${t.size}px "PingFang SC","Microsoft YaHei",sans-serif`;
  ctx.lineWidth=7;ctx.strokeStyle='rgba(90,40,0,.9)';ctx.shadowColor=t.color;ctx.shadowBlur=12;ctx.strokeText(t.txt,t.x,t.y);ctx.fillStyle=t.color;ctx.fillText(t.txt,t.x,t.y);ctx.shadowBlur=0}
 ctx.restore();
}

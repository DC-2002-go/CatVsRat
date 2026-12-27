// 战斗引擎：Canvas 渲染（素材图）+ DOM HUD
const IMG={};
function loadImg(key,src){return new Promise(r=>{const i=new Image();i.onload=()=>{IMG[key]=i;r()};i.onerror=()=>r();i.src=src})}
async function preload(){const jobs=[];
 CATS.forEach(c=>jobs.push(loadImg('cat-'+c.id,A+'cats/cat-'+c.id+'.png')));
 Object.keys(RATS).forEach(k=>jobs.push(loadImg('rat-'+k,A+'rats/'+RATS[k].img+'.png')));
 jobs.push(loadImg('bg',A+'bg/bg-battle-2x.webp'));
 await Promise.all(jobs)}
let B=null;
function startBattle(level,ui){
 const power=teamPower(), ratio=power/level.rec;
 const total=Math.round(330+level.n*30), dur=185+level.n*9; // 单局约3-4分钟
 const hpMul=(90*Math.pow(1.20,level.n-1))/90 * (level.gate?1.35:1) * (level.valley?.82:1);
 const baseHp=520*hpMul*(level.n<=3?.62:1);
 B={level,ui,t:0,spawned:0,total,dur,kills:0,defMax:8500,def:8500,exp:0,expNeed:20,lv:1,
  rats:[],bullets:[],texts:[],parts:[],rings:[],speed:1,paused:false,over:false,refresh:2,stacks:{},
  mods:{atk:1,spd:1,crit:0,critDmg:1.8,multi:0,pierce:0,splash:48,burn:0,ice:0,chain:0,poison:0,ultRate:1,expMul:1,eliteMul:1,freezeT:0},
  cats:S.lineup.map((id,i)=>{const c=catById(id),st=S.cats[id];
   return{id,c,x:150+i*225,y:1112,cd:rnd(0,.4),ult:rnd(15,35),
    atk:c.atk*(1+(st.lv-1)*.055)*(.36+Math.min(ratio,1.7)*.24),spd:c.spd,crit:c.crit}}),
  bannerShown:{},shake:0,last:performance.now(),raf:0,freezeCd:20};
 if(activeBonds().length)B.mods.atk*=1.08;
 ui.buildBattle(B);for(let i=0;i<12;i++){spawnRat();B.rats[i].y=96+i*36;B.rats[i].x=130+(i*97)%490}
 B.raf=requestAnimationFrame(loop);
}
function spawnRat(){
 const n=B.level.n,p=B.spawned/B.total;let type='normal';const r=Math.random();
 if(B.spawned===B.total-1&&n===10)type='boss';
 else if(p>.93&&n>=5&&B.spawned%37===0)type='elite';
 else if(r<.10+n*.006)type='fast';else if(r<.16+n*.008)type='tank';
 else if(r<.22+n*.006)type='shield';else if(r<.27+n*.005)type='bomber';else if(r<.42)type='baby';
 const d=RATS[type],hpMul=(type==='boss'?1:1)*(B.level.gate?1.3:1);
 const hp=(type==='boss'?1750*Math.pow(1.2,9)*16:1750*Math.pow(1.20,n-1)*(n<=3?.7:1)*1.0)*d.hp*(type==='boss'?1:hpMul)*(0.85+p*.5);
 B.rats.push({type,d,x:rnd(115,635),y:rnd(80,290),hp,maxHp:hp,spd:d.spd*1.22*rnd(.85,1.15)*(1+n*.03),
  slow:0,slowT:0,burn:0,poison:0,frozen:0,wob:rnd(0,6.28),flash:0});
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
 if(B.mods.freezeT>0){B.freezeCd-=dt;if(B.freezeCd<=0){B.freezeCd=22;B.rats.forEach(r=>r.frozen=Math.max(r.frozen,1.5));B.ui.banner('极寒领域！')}}
 // 猫攻击
 for(const cat of B.cats){
  cat.cd-=dt;cat.ult=clamp(cat.ult+dt*2.6*B.mods.ultRate,0,100);
  if(cat.cd<=0&&B.rats.length){
   cat.cd=1/(cat.spd*B.mods.spd);
   const targets=[...B.rats].sort((a,b)=>b.y-a.y).slice(0,1+B.mods.multi);
   targets.forEach(t=>B.bullets.push({x:cat.x,y:cat.y-105,tgt:t,spd:980,cat,
    dmg:cat.atk*B.mods.atk*rnd(.9,1.1),pierce:B.mods.pierce,hit:new Set()}));
   SFX.shoot();
  }
 }
 // 子弹
 for(const b of B.bullets){
  if(!b.tgt||b.tgt.hp<=0){b.dead=1;continue}
  const dx=b.tgt.x-b.x,dy=(b.tgt.y-10)-b.y,dist=Math.hypot(dx,dy),step=b.spd*dt;
  if(dist<step+26){hitRat(b.tgt,b);if(b.pierce>0){b.pierce--;const nx=B.rats.filter(r=>r.hp>0&&r!==b.tgt&&!b.hit.has(r)).sort((a,c)=>Math.hypot(a.x-b.x,a.y-b.y)-Math.hypot(c.x-b.x,c.y-b.y))[0];if(nx){b.hit.add(b.tgt);b.tgt=nx}else b.dead=1}else b.dead=1}
  else{b.px=b.x;b.py=b.y;b.x+=dx/dist*step;b.y+=dy/dist*step}
 }
 B.bullets=B.bullets.filter(b=>!b.dead);
 // 鼠移动与状态
 for(const r of B.rats){
  if(r.flash>0)r.flash-=dt;
  if(r.burn>0){r.burn-=dt;damage(r,r.maxHp*.012*dt*8,null,true)}
  if(r.poison>0){r.poison-=dt;damage(r,r.maxHp*.01*dt*8,null,true)}
  if(r.frozen>0){r.frozen-=dt;continue}
  const slow=r.slowT>0?(r.slowT-=dt,1-r.slow):1;
  r.y+=r.spd*slow*dt;r.x+=Math.sin(B.t*2.2+r.wob)*14*dt;
  if(r.y>1035){r.hp=0;r.escaped=1;B.def-=r.d.dmg*(S.lineup.includes('ahui')?.82:1);B.shake=8;SFX.hurt();
   addText(r.x,1010,'-'+r.d.dmg,'#ff5040',40);
   if(B.def<=0){B.def=0;endBattle(false)}}
 }
 B.rats=B.rats.filter(r=>r.hp>0);
 for(const t of B.texts){t.y-=62*dt;t.life-=dt}B.texts=B.texts.filter(t=>t.life>0);
 for(const p of B.parts){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=420*dt;p.life-=dt}B.parts=B.parts.filter(p=>p.life>0);
 for(const g of B.rings){g.r+=260*dt;g.life-=dt}B.rings=B.rings.filter(g=>g.life>0);
 if(B.spawned>=B.total&&!B.rats.length&&!B.over)endBattle(true);
}
function hitRat(r,b){
 const crit=Math.random()*100<(b.cat.crit+B.mods.crit);
 let dmg=b.dmg*(crit?B.mods.critDmg:1);
 if(r.d.armor)dmg*=1-r.d.armor;
 if(r.type==='elite'||r.type==='boss')dmg*=B.mods.eliteMul;
 damage(r,dmg,crit?'#ffd23e':'#ffffff',false,crit);
 if(B.mods.burn>0)r.burn=2.5;
 if(B.mods.poison>0)r.poison=3;
 if(B.mods.ice>0){r.slow=clamp(.18*B.mods.ice,0,.65);r.slowT=1.6;if(B.mods.ice>=3&&Math.random()<.12)r.frozen=Math.max(r.frozen,1)}
 // 溅射
 B.rats.forEach(o=>{if(o!==r&&o.hp>0&&Math.hypot(o.x-r.x,o.y-r.y)<B.mods.splash)damage(o,dmg*.38,null,true)});
 // 连锁
 if(B.mods.chain>0){let from=r;for(let i=0;i<B.mods.chain;i++){const nx=B.rats.filter(o=>o.hp>0&&o!==from&&Math.hypot(o.x-from.x,o.y-from.y)<190)[0];if(!nx)break;damage(nx,dmg*.55,'#7ee7ff',true);burst(nx.x,nx.y-20,'#7ee7ff',5);from=nx}}
 burst(r.x,r.y-16,crit?'#ffd23e':'#ffb03a',crit?10:5);B.rings.push({x:r.x,y:r.y-18,r:8,life:.28,color:crit?'255,210,62':'255,160,60'});
 crit?SFX.crit():SFX.hit();
}
function damage(r,dmg,color,silent,crit){
 if(r.hp<=0)return;r.hp-=dmg;r.flash=.09;
 if(!silent&&B.texts.length<52)addText(r.x+rnd(-24,24),r.y-58,Math.round(dmg)+(crit?'!':''),color||'#fff',crit?46:33);
 if(r.hp<=0&&!r.escaped){B.kills++;SFX.die();burst(r.x,r.y-10,'#ffe9a8',12);
  gainExp(r.d.exp);B.cats.forEach(c=>c.ult=clamp(c.ult+1.1*B.mods.ultRate,0,100))}
}
function gainExp(n){B.exp+=n*B.mods.expMul;
 if(B.exp>=B.expNeed&&!B.over){B.exp-=B.expNeed;B.lv++;B.expNeed=Math.round(B.expNeed*1.16+2);SFX.level();B.ui.showChoice(B)}}
function addText(x,y,txt,color,size){B.texts.push({x,y,txt,color,size,life:.85})}
function burst(x,y,color,n){for(let i=0;i<n;i++)B.parts.push({x,y,vx:rnd(-190,190),vy:rnd(-260,40),life:rnd(.3,.65),color,r:rnd(3,7)})}
function castUlt(i){const cat=B.cats[i];if(!cat||cat.ult<100||B.paused||B.over)return;cat.ult=0;SFX.ult();
 B.ui.banner(cat.c.ult+'！');B.rings.push({x:cat.x,y:cat.y-40,r:30,life:.6,color:'255,220,100'});B.ultFlash=.35;
 if(cat.id==='tuantuan'){B.def=clamp(B.def+B.defMax*.22,0,B.defMax);addText(375,950,'防线修复','#7dff8a',44)}
 else if(cat.id==='xueqiu'){B.rats.forEach(r=>{r.frozen=Math.max(r.frozen,2.6);damage(r,cat.atk*2.2*B.mods.atk,'#aee9ff')})}
 else if(cat.id==='ahui'){B.def=clamp(B.def+B.defMax*.15,0,B.defMax);B.rats.forEach(r=>{r.y-=130;damage(r,cat.atk*1.6*B.mods.atk,'#ffe9a8')})}
 else{const mul=cat.id==='daju'||cat.id==='huahua'?4.2:3.1;
  [...B.rats].forEach(r=>{damage(r,cat.atk*mul*B.mods.atk,'#ffd23e',false,true);burst(r.x,r.y-14,'#ff9040',8)});B.shake=10}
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
 if(win){const q=lv>=10?'purple':lv>=9?'blue':lv>=5?'green':'green';
  drop=mkEquip(SLOTS[ri(0,5)].id,Math.random()<.25?'purple':q,10+lv);S.bag.push(drop)}
 S.fish+=rewards.fish;S.coin+=rewards.coin;S.ticket+=rewards.ticket;S.gem+=rewards.gem;
 if(win){S.wins++;S.stars[lv]=Math.max(S.stars[lv]||0,tier);S.progress=Math.max(S.progress,Math.min(10,lv+1));S.selLevel=Math.min(10,lv+1)}
 save();win?SFX.win():SFX.lose();
 B.ui.showResult({win,tier,rewards,drop,kills:B.kills,total:B.total,defRatio:ratio,level:B.level,time:B.t,choices:Object.values(B.stacks).reduce((a,b)=>a+b,0)});
}
function draw(){
 const cv=$('#battleCanvas');if(!cv)return;const ctx=cv.getContext('2d');
 ctx.save();if(B.shake>0){ctx.translate(rnd(-B.shake,B.shake),rnd(-B.shake,B.shake));B.shake*=.82;if(B.shake<.4)B.shake=0}
 ctx.filter='saturate(1.18) brightness(1.06) contrast(1.04)';if(IMG.bg)ctx.drawImage(IMG.bg,0,0,750,1334);ctx.filter='none';
 {const g=ctx.createRadialGradient(375,300,80,375,560,780);g.addColorStop(0,'rgba(255,205,110,.20)');g.addColorStop(.55,'rgba(255,180,80,0)');g.addColorStop(1,'rgba(50,25,0,.30)');ctx.fillStyle=g;ctx.fillRect(0,0,750,1334)}
 if(B.ultFlash>0){ctx.fillStyle=`rgba(255,220,130,${B.ultFlash*.55})`;ctx.fillRect(0,0,750,1334)}
 // 防线栏杆阴影带
 ctx.fillStyle='rgba(70,38,8,.28)';ctx.fillRect(0,1028,750,14);
 const sorted=[...B.rats].sort((a,b)=>a.y-b.y);
 for(const r of sorted){const img=IMG['rat-'+r.type],s=r.d.scale;
  ctx.fillStyle='rgba(60,35,0,.3)';ctx.beginPath();ctx.ellipse(r.x,r.y+8,s*.34,s*.11,0,0,7);ctx.fill();
  if(img)ctx.drawImage(img,r.x-s/2,r.y-s+14,s,s);
  if(r.flash>0){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.55;if(img)ctx.drawImage(img,r.x-s/2,r.y-s+14,s,s);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'}
  if(r.frozen>0){ctx.fillStyle='rgba(150,220,255,.4)';ctx.beginPath();ctx.ellipse(r.x,r.y-s/2,s*.42,s*.48,0,0,7);ctx.fill()}
  if(r.hp<r.maxHp){const w=Math.max(56,s*.72);ctx.fillStyle='rgba(40,20,0,.65)';ctx.fillRect(r.x-w/2,r.y-s-4,w,10);
   ctx.fillStyle=r.type==='boss'?'#ff4030':'#7ee83a';ctx.fillRect(r.x-w/2+1,r.y-s-3,(w-2)*clamp(r.hp/r.maxHp,0,1),8)}
 }
 ctx.lineCap='round';
 for(const b of B.bullets){const tx=b.tgt?b.tgt.x:b.x,ty=b.tgt?b.tgt.y-10:b.y,dx=tx-b.x,dy=ty-b.y,d=Math.hypot(dx,dy)||1;
  const grd=ctx.createLinearGradient(b.x-dx/d*64,b.y-dy/d*64,b.x,b.y);
  grd.addColorStop(0,'rgba(255,140,30,0)');grd.addColorStop(1,'rgba(255,190,70,.9)');
  ctx.strokeStyle=grd;ctx.lineWidth=9;ctx.beginPath();ctx.moveTo(b.x-dx/d*64,b.y-dy/d*64);ctx.lineTo(b.x,b.y);ctx.stroke();
  ctx.fillStyle='#fff6c8';ctx.shadowColor='#ff9a20';ctx.shadowBlur=16;
  ctx.beginPath();ctx.ellipse(b.x,b.y,7,13,Math.atan2(dy,dx)+1.57,0,7);ctx.fill();ctx.shadowBlur=0}
 for(const cat of B.cats){const img=IMG['cat-'+cat.id],s=196,bobY=Math.sin(B.t*3+cat.x)*4;
  ctx.fillStyle='rgba(60,35,0,.35)';ctx.beginPath();ctx.ellipse(cat.x,cat.y+86,74,17,0,0,7);ctx.fill();
  if(cat.ult>=100){const pr=86+Math.sin(B.t*7)*7;const hg=ctx.createRadialGradient(cat.x,cat.y,10,cat.x,cat.y,pr+34);
   hg.addColorStop(0,'rgba(255,220,110,.5)');hg.addColorStop(1,'rgba(255,220,110,0)');ctx.fillStyle=hg;
   ctx.beginPath();ctx.arc(cat.x,cat.y,pr+34,0,7);ctx.fill();
   ctx.strokeStyle='rgba(255,215,90,.9)';ctx.lineWidth=5;ctx.beginPath();ctx.arc(cat.x,cat.y,pr,0,7);ctx.stroke()}
  if(img)ctx.drawImage(img,cat.x-s/2,cat.y-s/2+bobY,s,s)}
 for(const g of B.rings){ctx.strokeStyle=`rgba(${g.color},${clamp(g.life*2.4,0,1)})`;ctx.lineWidth=5;ctx.beginPath();ctx.arc(g.x,g.y,Math.max(0,g.r),0,7);ctx.stroke()}
 for(const p of B.parts){ctx.globalAlpha=clamp(p.life*2,0,1);ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,Math.max(0,p.r),0,7);ctx.fill()}
 ctx.globalAlpha=1;ctx.textAlign='center';
 for(const t of B.texts){ctx.font=`900 ${t.size}px "PingFang SC","Microsoft YaHei",sans-serif`;
  ctx.lineWidth=7;ctx.strokeStyle='rgba(90,40,0,.9)';ctx.shadowColor=t.color;ctx.shadowBlur=12;ctx.strokeText(t.txt,t.x,t.y);ctx.fillStyle=t.color;ctx.fillText(t.txt,t.x,t.y);ctx.shadowBlur=0}
 ctx.restore();
}

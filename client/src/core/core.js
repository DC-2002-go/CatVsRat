// 核心：存档 / 战力 / 音效合成
const $=s=>document.querySelector(s), el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), rnd=(a,b)=>a+Math.random()*(b-a), ri=(a,b)=>Math.floor(rnd(a,b+1));
const catById=id=>CATS.find(c=>c.id===id);
const PLAYER_MAX_LV=150,playerNeed=lv=>100+50*lv; // 人物等级上限/升级所需（迁移在文件前段执行，须先定义）
function defaultSave(fresh){return{
 // 新号开局：只有 1 只大橘 Lv.1、无装备无背包、基础资源；其余猫靠招募、装备靠关卡掉落
 fish:300,coin:800,ticket:1,gem:0,progress:1,stars:{},selLevel:1,player:{lv:1,exp:0},
 cats:Object.fromEntries(CATS.map(c=>[c.id,{owned:c.id==='daju',lv:1,exp:0,star:1,shard:0,dupe:0}])),frag:0,
 lineup:['daju'],selCat:'daju',pity:0,sinceSSR:0,sound:true,audio:{music:true,sfx:true,musicVol:.7,sfxVol:.9},
 equip:{},catEquip:{},enhance:{},gems:{atk:[0,0,0,0,0,0],crit:[0,0,0,0,0,0],hp:[0,0,0,0,0,0],heal:[0,0,0,0,0,0]},gemSock:{},bag:[],items:{gift_small:1},uid:1,claimed:{},sign:{start:null,signed:[]},wins:0,ver:9,
 stats:{kills:0,battles:0,gacha:0,upgrades:0,equips:0,signs:0,starups:0,decomposed:0,endlessRuns:0,endlessBestWave:0},daily:null,tasksClaimed:{},expBooks:3,dropPity:{blue:0,purple:0,bossRed:0},
 skins:{owned:{},equipped:{}},mail:[],mailDeleted:[],shop:{dailyGift:''},activity:{date:'',week:'',daily:0,weekly:0,claimedDaily:[],claimedWeekly:[]},
 seen:{bag:{}},endless:{bestScore:0,bestWave:0,milestones:[],titles:[],daily:{date:'',scored:0,fish:0,coin:0,expBooks:0,expRuns:0},weeklyRed:{week:'',used:0}},fishDaily:{date:'',books:0},
}}
/* ============ 用户数据层（账号 + 每用户独立存档） ============
   接口抽象 SaveStore：本地实现 LocalStore（localStorage）与云端实现 CloudStore（预留）。
   植入微信/抖音小程序时二选一（详见 docs/账号与数据存储.md）：
   A. 微信云开发：云函数 login 拿 openid 建 users 集合，存档存 saves 集合（_openid 隔离）；
   B. 自建后端：CloudStore.baseUrl 指向自己的 API（注册/登录/拉存档/推存档），
      小程序端 wx.login code 换 openid 绑定账号，进度以服务器为准。
   密码只存加盐 SHA-256 哈希，绝不明文。 */
const DB_KEY='catvsrat-db-v1';
const LocalStore={
 load(){try{return JSON.parse(localStorage.getItem(DB_KEY))||null}catch(e){return null}},
 write(db){try{localStorage.setItem(DB_KEY,JSON.stringify(db))}catch(e){}},
};
const CloudStore={ // 自建后端（server/server.js）：默认本地运行 http://localhost:8893（根目录 start.bat / node start.js 一键启动前后端）
 // 云端地址保留可配置：CloudStore.setBase('https://catvsrat.go.altare.global') 切回云端，setBase('http://localhost:8893') 切本地
 // 旧版默认存下的 Altare 地址视为旧默认，自动切本地；后端未启动时降级本地存档并提示启动方式
 baseUrl:(()=>{const DEF='http://localhost:8893';try{const v=localStorage.getItem('catvsrat-api');
  return(!v||v==='https://catvsrat.go.altare.global')?DEF:v}catch(e){return DEF}})(),
 token:(()=>{try{return localStorage.getItem('catvsrat-token')||''}catch(e){return ''}})(),
 online:false,
 async req(path,body,method){const ctl=new AbortController();const tm=setTimeout(()=>ctl.abort(),6000);
  try{const r=await fetch(this.baseUrl+path,{method:method||'POST',signal:ctl.signal,
   headers:{'Content-Type':'application/json',...(this.token?{Authorization:'Bearer '+this.token}:{})},
   ...(method==='GET'?{}:{body:JSON.stringify(body)})});const j=await r.json().catch(()=>({}));
   if(!r.ok){const e=new Error(j.error||('cloud '+r.status));e.status=r.status;throw e}this.online=true;return j}
  catch(e){this.online=false;throw e}finally{clearTimeout(tm)}},
 setBase(u){this.baseUrl=(u||'').replace(/\/$/,'');
  try{localStorage.setItem('catvsrat-api',this.baseUrl)}catch(e){}},
 setToken(t){this.token=t||'';try{localStorage.setItem('catvsrat-token',this.token)}catch(e){}},
 health:()=>CloudStore.req('/api/health',{}),
 register:(name,hash)=>CloudStore.req('/api/register',{name,hash}),
 login:(name,hash)=>CloudStore.req('/api/login',{name,hash}),
 loginPw:(name,password)=>CloudStore.req('/api/login',{name,password}),
 wxLogin:code=>CloudStore.req('/api/wx-login',{code}),
 pullSave:()=>CloudStore.req('/api/save/pull',{}),
 pushSave:data=>CloudStore.req('/api/save/push',{data,ver:data.ver||4}),
 endlessStart:(tier,scored)=>CloudStore.req('/api/endless/start',{tier,scored}),
 endlessSubmit:(runId,detail)=>CloudStore.req('/api/endless/submit',{runId,detail}),
 endlessBoard:type=>CloudStore.req('/api/endless/board?type='+type,{},'GET'),
 endlessMe:()=>CloudStore.req('/api/endless/me',{},'GET'),
 mailList:()=>CloudStore.req('/api/mail',{},'GET'),
 mailClaim:id=>CloudStore.req('/api/mail/claim',{id}),
 mailRead:id=>CloudStore.req('/api/mail/read',{id}),
 mailDeleteRead:()=>CloudStore.req('/api/mail/delete-read',{}),
 mailSend:m=>CloudStore.req('/api/mail/send',m),
};
let DB=LocalStore.load()||{accounts:{},saves:{},session:null};
if(!DB.accounts)DB={accounts:{},saves:{},session:null};
// 预置管理员账号 admin（只存加盐哈希，明文不在仓库；初始密码由交付汇报告知，改密见 docs/账号与数据存储.md）
if(!DB.accounts.admin)DB.accounts.admin={salt:'e3a50fbbc9aa',hash:'056bbc86eb23261e7dd6fb7d2a85b095cf5ec94272d9dcc00468c5e84e6db5d0',created:Date.now(),openid:null,role:'admin'};
const isAdmin=()=>CUR.uid==='admin'||(DB.accounts[CUR.uid]&&DB.accounts[CUR.uid].role==='admin');
function resetSave(){S=defaultSave(true);DB.saves[CUR.uid]=S;save()}
function adminResetSave(){if(!isAdmin())return;resetSave()}
// 管理员发放走后台管理端 pendingGrants/邮件，禁止客户端自发
// 旧版单存档迁移为游客存档
if(!DB.saves.guest){let old=null;try{old=JSON.parse(localStorage.getItem('catvsrat-v3'))}catch(e){}
 DB.saves.guest=(old&&old.cats)?old:defaultSave(true);}
let CUR={uid:DB.session&&DB.accounts[DB.session]?DB.session:'guest',
 name:DB.session&&DB.accounts[DB.session]?DB.session:'游客'};
let S=migrateSave(DB.saves[CUR.uid]||defaultSave(true));
if(!S.cats)S=defaultSave(true);
DB.saves[CUR.uid]=S;
let _pushTimer=0;
function save(){DB.saves[CUR.uid]=S;LocalStore.write(DB);
 /* 云端推送防抖800ms：连点操作不再每次发请求堵主线程/网络 */
 if(CloudStore.baseUrl&&CUR.uid!=='guest'&&CloudStore.token){clearTimeout(_pushTimer);
  _pushTimer=setTimeout(()=>CloudStore.pushSave(S).catch(e=>{
   if(e.status===401)cloudSessionExpired();else cloudOfflineHint()}),800)}}
let _offlineHinted=false;
function cloudOfflineHint(){ // 本地后端未启动：降级本地存档（游戏照常玩），提示启动方式，只提示一次
 if(_offlineHinted)return;_offlineHinted=true;
 console.warn('后端未连接（'+CloudStore.baseUrl+'），已降级本地存档。启动后端：项目根目录双击 start.bat 或运行 node start.js');
 if(typeof toast==='function')toast('本地后端未启动，已用本地存档（双击 start.bat 启动）')}
let _expiredHinted=false;
function cloudSessionExpired(msg){ // token 过期/被撤销：清 token 并提示重新登录，不假装云端已登录；
 // 不强制跳登录页打断当前页面/玩法（无尽曾因此玩不了），本地存档照常，重新登录后恢复同步/上榜
 CloudStore.setToken('');CUR.cloudExpired=true;
 if(_expiredHinted&&!msg)return;_expiredHinted=true;
 if(typeof toast==='function')toast(msg||'登录已过期，云端同步暂停，请重新登录')}
async function hashPw(pw,salt){
 const txt=salt+':'+pw;
 if(window.crypto&&crypto.subtle){const buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(txt));
  return [...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join('')}
 let h1=0x811c9dc5;for(let i=0;i<txt.length;i++){h1^=txt.charCodeAt(i);h1=Math.imul(h1,0x01000193)}
 return 'fnv'+(h1>>>0).toString(16)}
function switchUser(uid){save();CUR={uid,name:uid==='guest'?'游客':uid};_expiredHinted=false;
 DB.session=uid==='guest'?null:uid;
 S=migrateSave(DB.saves[uid]||defaultSave(true));if(!S.cats)S=defaultSave(true);
 DB.saves[uid]=S;save()}
async function registerAccount(name,pw){
 name=(name||'').trim();
 if(!/^[\w\u4e00-\u9fa5]{2,16}$/.test(name))throw new Error('账号需 2-16 位中文/字母/数字');
 if(!pw||pw.length<6)throw new Error('密码至少 6 位');
 if(DB.accounts[name])throw new Error('账号已存在，请直接登录');
 const salt=Math.random().toString(36).slice(2,10)+Date.now().toString(36);
 const hash=await hashPw(pw,salt);
 DB.accounts[name]={salt,hash,created:Date.now(),openid:null};
 DB.saves[name]=defaultSave(true);
 if(CloudStore.baseUrl){try{const r=await CloudStore.register(name,hash);
   CloudStore.setToken(r.token)}catch(e){console.warn('后端注册失败，降级本地',e.message);cloudOfflineHint()}}
 switchUser(name);return name}
async function loginAccount(name,pw){
 name=(name||'').trim();let acc=DB.accounts[name];
 if(CloudStore.baseUrl){ // 云端登录 + 拉存档（服务器为准），后端不可达才降级本地
  try{let r=null;
   // 游戏注册账号服务端存的是客户端预哈希；管理端种子 admin/后台重置密码存的是明文口径，
   // 两种口径都试（先预哈希、401 再明文），否则 admin 在游戏里永远登录失败、无尽计分 401 玩不了
   if(acc){try{r=await CloudStore.login(name,await hashPw(pw||'',acc.salt))}
    catch(e){if(e.status!==401)throw e}}
   if(!r)r=await CloudStore.loginPw(name,pw||'');
   CloudStore.setToken(r.token);
   if(!acc){const salt=Math.random().toString(36).slice(2,10)+Date.now().toString(36);
    acc=DB.accounts[name]={salt,hash:await hashPw(pw||'',salt),created:Date.now(),openid:null,
     ...(name==='admin'?{role:'admin'}:{})}}
   else acc.hash=await hashPw(pw||'',acc.salt); // 同步本地校验口径（后台重置密码后本地也能登录）
   const pulled=await CloudStore.pullSave();
   if(pulled.data&&pulled.data.cats)DB.saves[name]=migrateSave(pulled.data);
   switchUser(name);return name}
  catch(e){if(e.status===401)throw new Error('密码错误');
   if(e.status===404&&!acc)throw new Error('账号不存在，请先注册');
   if(e.status===403)throw new Error(e.message||'账号已被封禁');
   console.warn('后端不可达，降级本地登录',e.message);cloudOfflineHint()}}
 if(!acc)throw new Error('账号不存在，请先注册');
 if(await hashPw(pw||'',acc.salt)!==acc.hash)throw new Error('密码错误');
 switchUser(name);return name}
function logoutAccount(){if(CloudStore.baseUrl&&CloudStore.token)
  CloudStore.req('/api/logout',{}).catch(()=>{});
 CloudStore.setToken('');switchUser('guest')}
function mkEquip(slot,q,lv,cls,opts){opts=opts||{};const base={collar:22,claw:38,vest:30,goggles:18,boots:16,tail:20}[slot];
 const qd=QUALITY.find(x=>x.q===q),m=qd.mul;
 if(!cls)cls=weightedPick(DROP_CLS_WEIGHTS,opts.rng);
 // 等阶：掉落关卡定阶（opts.tier），旧调用/旧存档按装等推导；属性=部位基础×品质倍率×等阶因子
 const tier=opts.tier||Math.max(1,Math.ceil(lv/10)),stage=5; // 去装备Lv：stage取中值，同阶同品质同职业基础一致
 const it={uid:S.uid++,slot,q,lv,tier,cls,atk:0,crit:0,hp:0,heal:0,affixes:[]};
 if(opts.special){it.special=opts.special;it.name='鼠王专属·'+SLOTS.find(x=>x.id===slot).name}
 const F=tierFactor(tier,stage);
 const atkBase=Math.round(base*m*F*0.45);
 if(cls==='phys'){it.atk=atkBase;it.crit=Math.round(3*m)}
 else if(cls==='mage'){it.atk=Math.round(atkBase*1.25)}
 else if(cls==='heal'){it.atk=Math.round(atkBase*.55);it.heal=Math.round(3*m*F)}
 else if(cls==='tank'){it.atk=Math.round(atkBase*.6);it.hp=Math.round(90*m*F)}
 else if(cls==='ctrl'){it.atk=Math.round(atkBase*.9);it.crit=Math.round(2*m)}
 else{it.atk=atkBase;it.crit=slot==='claw'||slot==='goggles'?Math.round(3*m):0}
 // 副词条：条数由品质定（白0绿蓝1紫2金红3），数值随等阶×√品质倍率，小幅随机
 const rng=opts.rng||Math.random,affPool=['atk','crit','hp','heal'];
 for(let i=0;i<(qd.affix||0);i++){const k=affPool[Math.floor(rng()*affPool.length)],r=0.85+rng()*0.3;
  const v=k==='atk'?Math.round(4*F*Math.sqrt(m)*r):k==='crit'?1:k==='hp'?Math.round(35*F*Math.sqrt(m)*r):Math.max(1,Math.round(1.2*F*Math.sqrt(m)*r));
  it[k]+=v;it.affixes.push({k,v})}
 if(opts.special){it.atk=Math.round(it.atk*1.35);it.crit=Math.round((it.crit||0)*1.35);it.hp=Math.round((it.hp||0)*1.35);it.heal=Math.round((it.heal||0)*1.35)}
 return it}
const equipTierLabel=it=>(it.tier||Math.max(1,Math.ceil((it.lv||1)/10)))+'阶';
const equipQualityLabel=it=>{const q=QUALITY.find(x=>x.q===it.q);return q?q.color+q.name:it.q};
const equipName=it=>it.name||(CLS[it.cls||'any'].name.replace('系','')+SLOTS.find(x=>x.id===it.slot).name);
/* 装备掉落：权重抽取（概率=权重/总权重），保底计数 S.dropPity，出货清零；表见 data/drops.js */
function weightedPick(weights,rng){rng=rng||Math.random;let tot=0;for(const k in weights)tot+=weights[k];
 let r=rng()*tot;for(const k in weights){r-=weights[k];if(r<0)return k}return Object.keys(weights).pop()}
const Q_RANK={grey:0,green:1,blue:2,purple:3,gold:4,red:5};
function dropTableOf(lv){return DROP_TABLES[Math.max(1,Math.min(MAX_LEVEL,lv))]}
function rollDrops(lv,rng){rng=rng||Math.random;const t=dropTableOf(lv);
 if(!S.dropPity)S.dropPity={blue:0,purple:0,gold:0,bossRed:0};if(S.dropPity.gold==null)S.dropPity.gold=0;const pity=S.dropPity,notes=[];
 let n=t.count+(rng()<t.extra?1:0);
 const weights={...t.quality};
 // BOSS专属软保底：第4次起red权重翻倍递增
 if(isBossLevel(lv)&&pity.bossRed>=DROP_PITY.bossRedSoft)weights.red=(weights.red||0)*Math.pow(2,pity.bossRed-DROP_PITY.bossRedSoft+1);
 const pickQ=minRank=>{const w={};for(const q in weights)if(Q_RANK[q]>=minRank)w[q]=weights[q];
  return Object.keys(w).length?weightedPick(w,rng):weightedPick(weights,rng)};
 const drops=[];
 for(let i=0;i<n;i++){let q;
  if(isBossLevel(lv)&&pity.bossRed>=DROP_PITY.bossRedHard-1&&i===0){q='red';notes.push('鼠王专属保底触发！')}
  else if(t.quality.gold&&pity.gold>=DROP_PITY.gold&&i===0){q=pickQ(4);notes.push('传说保底触发！')}
  else if(t.quality.purple&&pity.purple>=DROP_PITY.purple&&i===0){q=pickQ(3);notes.push('史诗保底触发！')}
  else if(t.quality.blue&&pity.blue>=DROP_PITY.blue&&i===0){q=pickQ(2);notes.push('稀有保底触发！')}
  else q=weightedPick(weights,rng);
  const slot=SLOTS[Math.floor(rng()*SLOTS.length)].id;
  const elv=t.equipLv[0]+Math.floor(rng()*(t.equipLv[1]-t.equipLv[0]+1));
  drops.push(mkEquip(slot,q,elv,null,{tier:tierOfLevel(lv),stage:stageOf(lv),rng,...(q==='red'?{special:'boss'}:{})}))}
 // 保底计数更新（按本次通关整体判定）
 pity.blue=drops.some(d=>Q_RANK[d.q]>=2)?0:pity.blue+1;
 pity.purple=drops.some(d=>Q_RANK[d.q]>=3)?0:pity.purple+1;
 pity.gold=drops.some(d=>Q_RANK[d.q]>=4)?0:(pity.gold||0)+1;
 if(isBossLevel(lv))pity.bossRed=drops.some(d=>d.q==='red')?0:pity.bossRed+1;
 drops.forEach(d=>S.bag.push(d));
 return{drops,notes}}
const fitMul=(catId,it)=>{const c=catById(catId);if(!it.cls||it.cls==='any')return 1;
 return it.cls===c.cls?1.25:0.6};
const fitLabel=(catId,it)=>{const f=fitMul(catId,it);
 return f>1?'适配+25%':f<1?'不适配60%':'通用'};
function catEquipOf(id){if(!S.catEquip)S.catEquip={};if(!S.catEquip[id])S.catEquip[id]={};return S.catEquip[id]}
function equipOwner(uid){for(const cid in (S.catEquip||{}))
 for(const slot in S.catEquip[cid])if(S.catEquip[cid][slot]===uid)return cid;return null}
function equipStatsFor(id){const eq=catEquipOf(id),out={atk:0,crit:0,hp:0,heal:0,power:0};
 for(const s of SLOTS){const slot=s.id,it=S.bag.find(b=>b.uid===eq[slot]);
  if(it){const f=fitMul(id,it)*(1+enhanceLv(id,slot)*0.02);
   out.atk+=it.atk*f;out.crit+=(it.crit||0)*f;out.hp+=(it.hp||0)*f;out.heal+=(it.heal||0)*f}
  const g=gemSockOf(id)[slot];if(g)out[g.type]+=gemValue(g.type,g.lv)}
 out.power=Math.round(out.atk*1.1+out.crit*8+out.hp*.06+out.heal*2);return out}
function equipPower(){return S.lineup.reduce((a,id)=>a+equipStatsFor(id).power,0)}
function catPower(id){const c=catById(id),st=S.cats[id];
 return Math.round((c.atk*(1+(st.lv-1)*.055)*.5+c.hp*.02)*(1+(st.star-1)*.12))+equipStatsFor(id).power}
function teamPower(){return Math.round(S.lineup.reduce((a,id)=>a+catPower(id),0))}
function activeBonds(){return BONDS.filter(b=>b.ids.every(id=>S.lineup.includes(id)))}
// 音效/BGM 见 core/audio.js（AudioSys/SFX）
// 任务统计：累计 + 每日（跨天重置）
function trackStat(key,n=1){if(!S.stats)S.stats={kills:0,battles:0,gacha:0,upgrades:0,equips:0,signs:0};
 S.stats[key]=(S.stats[key]||0)+n;
 const today=new Date().toDateString();
 if(!S.daily||S.daily.date!==today)S.daily={date:today,prog:{},claimed:[]};
 S.daily.prog[key]=(S.daily.prog[key]||0)+n;save()}

// 角色等级：经验来源=上阵挑战关卡 + 经验书道具；上限随星级与章节解锁
const expNeedLv=lv=>80+lv*40;                       // 升到下一级所需经验
/* 人物等级（2027-01-02用户批准温和版）：只靠关卡/无尽经验，控通关速度；
   进第n关需人物等级>=n（回刷已通关不受限），角色等级<=人物等级 */
function playerState(){if(!S.player||typeof S.player!=='object')S.player={lv:Math.min(PLAYER_MAX_LV,Math.max(1,S.progress||1)),exp:0};
 S.player.lv=Math.max(1,Math.min(PLAYER_MAX_LV,S.player.lv|0||1));
 S.player.exp=Math.max(0,S.player.exp|0||0);
 while(S.player.lv<PLAYER_MAX_LV&&S.player.exp>=playerNeed(S.player.lv)){S.player.exp-=playerNeed(S.player.lv);S.player.lv++}
 if(S.player.lv>=PLAYER_MAX_LV)S.player.exp=0;
 return S.player}
const playerLv=()=>playerState().lv;
const playerExpPct=()=>{const p=playerState();return p.lv>=PLAYER_MAX_LV?100:Math.min(100,p.exp/playerNeed(p.lv)*100)};
const levelPlayerLocked=n=>n>=S.progress&&playerLv()<n; // 前沿关闸门；n<progress回刷不受限
function gainPlayerExp(amount){const p=playerState();amount=Math.max(0,Math.round(amount||0));
 const before=p.lv,beforeExp=p.exp;p.exp+=amount;
 while(p.lv<PLAYER_MAX_LV&&p.exp>=playerNeed(p.lv)){p.exp-=playerNeed(p.lv);p.lv++}
 if(p.lv>=PLAYER_MAX_LV)p.exp=0;
 return{gain:amount,ups:p.lv-before,beforeLv:before,beforeExp,lv:p.lv,exp:p.exp,need:p.lv>=PLAYER_MAX_LV?0:playerNeed(p.lv)}}
const playerExpForLevel=(n,win,first,kills,total)=>win?Math.round(playerNeed(n)*(first?.9:.35))
 :(total>0&&kills>=total*.3?Math.round(playerNeed(n)*.1):0);
const catLvCap=id=>{const st=S.cats[id];            // 星级上限与人物等级取小（替换原章节上限）
 return Math.min(10+st.star*10,playerLv())};
function gainCatExp(id,amount){const st=S.cats[id];amount=Math.max(0,Math.round(amount||0));
 if(!st||!st.owned)return{gain:0,ups:0,beforeLv:1,beforeExp:0,lv:1,exp:0,need:expNeedLv(1)};
 if(st.exp==null)st.exp=0;let ups=0;const cap=catLvCap(id),beforeLv=st.lv,beforeExp=st.exp;
 if(st.lv<cap){st.exp+=amount;
  while(st.lv<cap&&st.exp>=expNeedLv(st.lv)){st.exp-=expNeedLv(st.lv);st.lv++;ups++}}
 if(st.lv>=cap)st.exp=Math.min(st.exp,expNeedLv(st.lv)-1);
 if(ups)trackStat('upgrades',ups);
 return{gain:amount,ups,beforeLv,beforeExp,lv:st.lv,exp:st.exp,need:expNeedLv(st.lv),cap}}

/* ============ 升星 / 分解（用户反馈7） ============
   重复角色不再自动转碎片自动升星：抽到重复 = 本体 dupe+1，玩家二选一：
   A. 升星：消耗本体（或通用角色碎片 frag）提升星级，属性与等级上限提升；
   B. 分解：本体分解为通用角色碎片 frag，可给任意猫升星或兑换经验书/招募券。
   旧存档迁移：旧 shard（每重复+10）按 10=1本体折算，余数转 frag。 */
const STAR_COST={1:{dupe:1,frag:30},2:{dupe:2,frag:50},3:{dupe:3,frag:80},4:{dupe:4,frag:120}}; // 2026-12-29上调：全收集/满星推迟到中后期 // 当前星->下一星
const DECOMPOSE_FRAG={R:10,SR:20,SSR:40};   // 分解1个重复本体得通用碎片
const STAR_ATK_MUL=star=>1+(star-1)*.12;      // 与 catPower 一致
function migrateSave(sv){if(!sv||!sv.cats)return sv;
 if(sv.frag==null)sv.frag=0;
 for(const c of CATS){const st=sv.cats[c.id]||(sv.cats[c.id]={owned:false,lv:1,exp:0,star:1,shard:0,dupe:0});
  if(st.dupe==null){st.dupe=Math.floor((st.shard||0)/10);sv.frag+=(st.shard||0)%10;st.shard=0}
  if(st.star==null)st.star=1;if(st.exp==null)st.exp=0}
 if(!sv.stats)sv.stats={kills:0,battles:0,gacha:0,upgrades:0,equips:0,signs:0,starups:0,decomposed:0};
 if(sv.stats.starups==null)sv.stats.starups=0;
 if(sv.stats.decomposed==null)sv.stats.decomposed=0;
 if(!sv.catEquip){sv.catEquip={};
  const owner=(sv.lineup&&sv.lineup[0])||'daju';
  if(sv.equip&&Object.keys(sv.equip).length)sv.catEquip[owner]={...sv.equip}}
 (sv.bag||[]).forEach(it=>{if(!it.cls)it.cls='any';if(it.hp==null)it.hp=0;if(it.heal==null)it.heal=0;
  if(!it.tier)it.tier=Math.max(1,Math.ceil((it.lv||1)/10));if(!it.affixes)it.affixes=[]}); // 旧装备按装等补等阶，属性不重算不贬值
 if(!sv.items)sv.items={gift_small:1};
 if(!sv.audio||typeof sv.audio!=='object')sv.audio={music:sv.sound!==false,sfx:sv.sound!==false,musicVol:.7,sfxVol:.9};
 sv.audio.musicVol=Math.max(0,Math.min(1,sv.audio.musicVol??.7));sv.audio.sfxVol=Math.max(0,Math.min(1,sv.audio.sfxVol??.9));
 // 关卡最佳星级：已推进过（progress 之后）的关卡必已通关，旧存档缺记录时至少回填 1 星；星级钳制 0-3
 if(!sv.stars||typeof sv.stars!=='object')sv.stars={};
 for(let n=1;n<=MAX_LEVEL;n++){const v=Math.max(0,Math.min(3,sv.stars[n]|0));
  sv.stars[n]=v||(n<(sv.progress||1)?1:0);if(!sv.stars[n])delete sv.stars[n]}
 if(!sv.dropPity||typeof sv.dropPity!=='object')sv.dropPity={blue:0,purple:0,gold:0,bossRed:0};
 ['blue','purple','gold','bossRed'].forEach(k=>{if(!(sv.dropPity[k]>=0))sv.dropPity[k]=0});
 if(!sv.endless||typeof sv.endless!=='object')sv.endless={};
 const en=sv.endless;
 if(!(en.bestScore>=0))en.bestScore=0;if(!(en.bestWave>=0))en.bestWave=0;
 if(!Array.isArray(en.milestones))en.milestones=[];if(!Array.isArray(en.titles))en.titles=[];
 if(!en.daily||typeof en.daily!=='object')en.daily={date:'',scored:0,fish:0,coin:0,expBooks:0,expRuns:0};
 if(!en.weeklyRed||typeof en.weeklyRed!=='object')en.weeklyRed={week:'',used:0};
 if(sv.stats.endlessRuns==null)sv.stats.endlessRuns=0;
 if(sv.stats.endlessBestWave==null)sv.stats.endlessBestWave=en.bestWave||0;
 sv.progress=Math.max(1,Math.min(MAX_LEVEL+1,sv.progress||1));
 sv.selLevel=Math.max(1,Math.min(MAX_LEVEL,sv.selLevel||1));
 if(!sv.skins||typeof sv.skins!=='object')sv.skins={owned:{},equipped:{}};
 if(!sv.skins.owned||typeof sv.skins.owned!=='object')sv.skins.owned={};
 if(!sv.skins.equipped||typeof sv.skins.equipped!=='object')sv.skins.equipped={};
 for(const c of CATS){const list=skinsOf(c.id);if(!list.length)continue;
  if(!Array.isArray(sv.skins.owned[c.id]))sv.skins.owned[c.id]=[];
  if(!sv.skins.owned[c.id].includes(list[0].id))sv.skins.owned[c.id].push(list[0].id);
  // 里程碑皮肤按历史最佳波次补发（只补发特效皮肤，不影响数值）
  list.forEach(sk=>{if(sk.source==='milestone'&&(en.bestWave||0)>=(sk.wave||999)&&!sv.skins.owned[c.id].includes(sk.id))sv.skins.owned[c.id].push(sk.id)});
  if(!sv.skins.owned[c.id].includes(sv.skins.equipped[c.id]))sv.skins.equipped[c.id]=list[0].id}
 if(!Array.isArray(sv.mail))sv.mail=[];
 if(!Array.isArray(sv.mailDeleted))sv.mailDeleted=[]; // 已删除本地邮件墓碑：防欢迎邮件删后被 ensureWelcomeMail 重新生成重置状态
 if(!sv.shop||typeof sv.shop!=='object')sv.shop={dailyGift:''}; // 商城每日礼包领取日期，老存档补默认值零迁移
 if(!sv.activity||typeof sv.activity!=='object')sv.activity={date:'',week:'',daily:0,weekly:0,claimedDaily:[],claimedWeekly:[]};
 if(!sv.fishDaily||typeof sv.fishDaily!=='object')sv.fishDaily={date:'',books:0};
 (sv.bag||[]).forEach(it=>{if(it.forge==null)it.forge=0});
 if(!sv.enhance||typeof sv.enhance!=='object'){sv.enhance={};
  for(const cid in (sv.catEquip||{}))for(const slot in sv.catEquip[cid]){
   const it=(sv.bag||[]).find(b=>b.uid===sv.catEquip[cid][slot]);
   if(it&&(it.forge||0)>0)(sv.enhance[cid]=sv.enhance[cid]||{})[slot]={lv:Math.min(15,it.forge),luck:0}}}
 if(!sv.gems||typeof sv.gems!=='object')sv.gems={};
 ['atk','crit','hp','heal'].forEach(t=>{if(!Array.isArray(sv.gems[t]))sv.gems[t]=[0,0,0,0,0,0];
  sv.gems[t]=sv.gems[t].slice(0,6);while(sv.gems[t].length<6)sv.gems[t].push(0)});
 if(!sv.gemSock||typeof sv.gemSock!=='object')sv.gemSock={};
 if(sv.shop&&!sv.shop.gemDaily)sv.shop.gemDaily={date:'',bag:0,pick:0};
 if(!sv.player||typeof sv.player!=='object'||!(sv.player.lv>=1))
  sv.player={lv:Math.min(PLAYER_MAX_LV,Math.max(1,sv.progress||1)),exp:0}; // 老存档：已解锁到哪给到哪，不回退
 sv.player.lv=Math.max(1,Math.min(PLAYER_MAX_LV,sv.player.lv|0||1));
 sv.player.exp=Math.max(0,sv.player.exp|0||0);
 while(sv.player.lv<PLAYER_MAX_LV&&sv.player.exp>=playerNeed(sv.player.lv)){sv.player.exp-=playerNeed(sv.player.lv);sv.player.lv++}
 if(sv.player.lv>=PLAYER_MAX_LV)sv.player.exp=0;
 // 红点已读基线（§85）：老存档无 seen 时以当前背包为基线，存量物品不全标NEW；之后新增才亮红点，查看后消失
 if(!sv.seen||typeof sv.seen!=='object'||!sv.seen.bag||typeof sv.seen.bag!=='object'){
  const bag={expBooks:sv.expBooks||0,frag:sv.frag||0};
  for(const id in (sv.items||{}))if(sv.items[id]>0)bag['gift:'+id]=sv.items[id];
  (sv.bag||[]).forEach(it=>bag['equip:'+it.uid]=1);
  ['atk','crit','hp','heal'].forEach(t=>(sv.gems[t]||[]).forEach((n,i)=>{if(n>0)bag['gem:'+t+':'+(i+1)]=n}));
  sv.seen={bag}}
 sv.ver=18;return sv}
function catStatsAt(id,star,lv){const c=catById(id),st=S.cats[id];
 star=star||st.star;lv=lv||st.lv;
 return{atk:Math.round(c.atk*(1+(lv-1)*.055)*STAR_ATK_MUL(star)),
  hp:Math.round(c.hp*(1+(lv-1)*.05)*STAR_ATK_MUL(star)),
  cap:Math.min(10+star*10,playerLv()),starCap:10+star*10,
  power:Math.round((c.atk*(1+(lv-1)*.055)*.5+c.hp*.02)*STAR_ATK_MUL(star))}}
function starUpCat(id,pay){const st=S.cats[id];
 if(!st.owned)return{err:'还没招募到这只猫'};
 if(st.star>=5)return{err:'已满星（5星）'};
 const cost=STAR_COST[st.star];
 if(pay==='dupe'){if((st.dupe||0)<cost.dupe)return{err:`重复本体不足：需要 ${cost.dupe} 个，当前 ${st.dupe||0} 个（抽到重复角色获得）`};
  st.dupe-=cost.dupe}
 else{if((S.frag||0)<cost.frag)return{err:`角色碎片不足：需要 ${cost.frag}，当前 ${S.frag||0}（分解重复角色获得）`};
  S.frag-=cost.frag}
 st.star++;trackStat('starups');save();
 return{ok:true,star:st.star}}
function decomposeDupes(id,n){const st=S.cats[id],c=catById(id);
 n=Math.min(n||1,st.dupe||0);
 if(n<=0)return{err:'没有可分解的重复本体'};
 st.dupe-=n;const gain=n*DECOMPOSE_FRAG[c.rarity];S.frag=(S.frag||0)+gain;
 trackStat('decomposed',n);save();return{ok:true,n,gain}}
function exchangeFrag(kind){ // 碎片兑换：经验书 / 招募券
 const table={expBooks:{cost:10,gain:1,label:'经验书'},ticket:{cost:50,gain:1,label:'招募券'}};
 const t=table[kind];if(!t)return{err:'未知兑换'};
 if((S.frag||0)<t.cost)return{err:`角色碎片不足：需要 ${t.cost}，当前 ${S.frag||0}`};
 S.frag-=t.cost;S[kind]=(S[kind]||0)+t.gain;save();
 return{ok:true,msg:`${t.label} +${t.gain}`}}

/* ============ 每猫独立装备 / 背包道具（用户反馈8） ============ */
function wearEquipTo(catId,uid){const it=S.bag.find(b=>b.uid===uid);if(!it)return{err:'装备不存在'};
 const prevOwner=equipOwner(uid);
 if(prevOwner&&prevOwner!==catId)delete catEquipOf(prevOwner)[it.slot]; // 从原猫身上卸下转移
 catEquipOf(catId)[it.slot]=uid;trackStat('equips');save();
 return{ok:true,from:prevOwner}}
function unequipFrom(catId,slot){delete catEquipOf(catId)[slot];save();return{ok:true}}
const equipScore=(catId,it)=>fitMul(catId,it)*(it.atk*1.1+(it.crit||0)*8+(it.hp||0)*.06+(it.heal||0)*2);
function autoEquipCat(catId){ // 只穿未被其他猫占用的最适配装备，不抢别人的
 const before=catPower(catId);
 SLOTS.forEach(s=>{const best=[...S.bag].filter(b=>b.slot===s.id&&(!equipOwner(b.uid)||equipOwner(b.uid)===catId))
   .sort((a,b)=>equipScore(catId,b)-equipScore(catId,a))[0];
  if(best)catEquipOf(catId)[s.id]=best.uid});
 trackStat('equips');save();return{before,after:catPower(catId)}}
function sortBag(){const qo={red:0,gold:1,purple:2,blue:3,green:4,grey:5};
 S.bag.sort((a,b)=>((b.tier||1)-(a.tier||1))||(qo[a.q]-qo[b.q])||(b.atk-a.atk));save()} // 等阶优先，其次品质
function useItem(id){const def=ITEMS[id];
 if(!def)return{err:'道具不存在'};
 if(!(S.items&&S.items[id]>0))return{err:'背包里没有这个道具'};
 S.items[id]--;const r=def.reward||{};
 S.fish+=r.fish||0;S.coin+=r.coin||0;S.ticket+=r.ticket||0;S.gem+=r.gem||0;
 S.expBooks=(S.expBooks||0)+(r.expBooks||0);save();
 return{ok:true,reward:r}}

/* ============ 资源消耗口（2026-12-29数值优化 §4/§5） ============
   金币：角色升级费用 + 部位强化(+15，每级+2%，只耗金币)；鱼干：开局补给增益 + 换经验书(每日上限5) */
const upgradeCoinCost=lv=>Math.round(90*Math.pow(lv,1.3));
/* ============ 强化（绑角色×部位，最高+15，只耗金币，失败不掉级）+ 宝石（4合1最高6级）2027-01-02 ============ */
const ENHANCE_RATE=[0,100,100,100,95,90,85,80,75,70,65,60,55,50,45,40]; // 目标等级->基础成功率%
const enhanceCost=lv=>Math.round(80*Math.pow(lv+1,1.15)); // lv=当前等级，+0->80 +7->约874 +14->约1800（方案预期量级）
function enhanceOf(id,slot){if(!S.enhance)S.enhance={};if(!S.enhance[id])S.enhance[id]={};
 if(!S.enhance[id][slot])S.enhance[id][slot]={lv:0,luck:0};return S.enhance[id][slot]}
const enhanceLv=(id,slot)=>enhanceOf(id,slot).lv||0;
const enhanceRate=(id,slot)=>{const e=enhanceOf(id,slot);
 return e.lv>=15?0:Math.min(100,ENHANCE_RATE[e.lv+1]+(e.luck||0))};
function tryEnhance(id,slot,rng){const e=enhanceOf(id,slot);
 if(e.lv>=15)return{err:'已强化满级 +15'};
 const cost=enhanceCost(e.lv);if(S.coin<cost)return{err:`金币不足：强化需要 ${cost}，当前 ${S.coin}`};
 S.coin-=cost;const rate=enhanceRate(id,slot),ok=(rng||Math.random)()*100<rate;
 if(ok){e.lv++;e.luck=0}else e.luck=(e.luck||0)+5; // 失败扣金币不掉级，幸运+5百分点
 save();return{ok,lv:e.lv,cost,rate,luck:e.luck}}
const GEM_DEFS={atk:{name:'攻击宝石',stat:'攻击',vals:[6,15,38,95,240,600],color:'#e83a2a'},
 crit:{name:'暴击宝石',stat:'暴击',vals:[1,2,4,7,11,16],color:'#e8a00c',unit:'%'},
 hp:{name:'生命宝石',stat:'生命',vals:[60,150,380,950,2400,6000],color:'#3d9b1f'},
 heal:{name:'治疗宝石',stat:'治疗',vals:[2,5,12,30,75,190],color:'#2f80ed'}};
const GEM_TYPES=Object.keys(GEM_DEFS),GEM_W={atk:40,crit:25,hp:20,heal:15};
const gemValue=(t,lv)=>GEM_DEFS[t].vals[lv-1]||0;
function gemBag(){if(!S.gems)S.gems={};GEM_TYPES.forEach(t=>{if(!Array.isArray(S.gems[t]))S.gems[t]=[0,0,0,0,0,0]});return S.gems}
function gemSockOf(id){if(!S.gemSock)S.gemSock={};if(!S.gemSock[id])S.gemSock[id]={};return S.gemSock[id]}
function addGem(t,lv,n){gemBag()[t][lv-1]=(gemBag()[t][lv-1]||0)+(n||1)}
function synthGems(){let made=0;const g=gemBag(); // 同类同级每满4合1，循环到不能合
 for(const t of GEM_TYPES)for(let lv=1;lv<6;lv++){const n=Math.floor((g[t][lv-1]||0)/4);
  if(n){g[t][lv-1]-=n*4;g[t][lv]+=n;made+=n}}
 if(made)save();return made}
function socketGem(id,slot,t,lv){const g=gemBag();
 if(!(g[t][lv-1]>0))return{err:'没有这颗宝石'};
 const sock=gemSockOf(id),old=sock[slot];
 g[t][lv-1]--;if(old)addGem(old.type,old.lv,1); // 换下旧宝石回背包，镶嵌卸下免费
 sock[slot]={type:t,lv};save();return{ok:true,old}}
function unsocketGem(id,slot){const sock=gemSockOf(id),old=sock[slot];
 if(!old)return{err:'该部位没有宝石'};
 addGem(old.type,old.lv,1);delete sock[slot];save();return{ok:true,old}}
function rollGemDrops(lv,rng){rng=rng||Math.random;const out=[]; // 普通30%1颗/精英奖励必掉/BOSS2~3颗+20%出2级
 const boss=isBossLevel(lv),elite=!!(LEVELS.find(l=>l.n===lv)||{}).gate||!!(LEVELS.find(l=>l.n===lv)||{}).valley;
 let n=boss?2+(rng()<.5?1:0):elite?1:(rng()<.3?1:0);
 for(let i=0;i<n;i++){const t=weightedPick(GEM_W,rng),glv=boss&&i===0&&rng()<.2?2:1;
  addGem(t,glv,1);out.push({type:t,lv:glv})}
 if(out.length)save();return out}
const supplyCost=n=>300+n*50; // 实机校准: 鱼干产出高, 补给价上调 // 鱼干开局补给：每局可选1项
const SUPPLY_DEFS=[
 {id:'atk',name:'攻击补给',desc:'全队攻击 +8%'},
 {id:'def',name:'防线补给',desc:'粮仓耐久 +15%'},
 {id:'exp',name:'经验补给',desc:'经验获取 +20%'}];
function fishExchangeBook(){const today=new Date().toDateString();
 if(!S.fishDaily||S.fishDaily.date!==today)S.fishDaily={date:today,books:0};
 if(S.fishDaily.books>=5)return{err:'今日鱼干换经验书已达上限 5 本'};
 if(S.fish<400)return{err:`鱼干不足：需要 400，当前 ${S.fish}`};
 S.fish-=400;S.expBooks=(S.expBooks||0)+1;S.fishDaily.books++;save();
 return{ok:true,left:5-S.fishDaily.books}}
/* ============ 皮肤系统（只增加特效，不增加数值） ============
   皮肤只改光环/弹道/大招/入场特效与立绘色相；catPower/teamPower/战斗伤害均不读皮肤。 */
function skinState(){if(!S.skins)S.skins={owned:{},equipped:{}};
 if(!S.skins.owned)S.skins.owned={};if(!S.skins.equipped)S.skins.equipped={};return S.skins}
function ownedSkins(catId){const st=skinState();if(!Array.isArray(st.owned[catId]))st.owned[catId]=[];
 const def=skinsOf(catId)[0];if(def&&!st.owned[catId].includes(def.id))st.owned[catId].push(def.id);
 return st.owned[catId]}
function equippedSkin(catId){const id=skinState().equipped[catId];return ownedSkins(catId).includes(id)?skinById(catId,id):skinsOf(catId)[0]}
function skinUnlocked(catId,skin){ // 里程碑皮肤按无尽历史最佳波次判定
 return skin.source==='milestone'&&((S.endless&&S.endless.bestWave)||0)>=(skin.wave||999)}
function grantSkin(catId,skinId){const list=ownedSkins(catId);
 if(list.includes(skinId))return false;list.push(skinId);save();return true}
function checkMilestoneSkins(){let got=[]; // 无尽结算后调用：新解锁里程碑皮肤补发
 for(const c of CATS)for(const sk of skinsOf(c.id))
  if(skinUnlocked(c.id,sk)&&grantSkin(c.id,sk.id))got.push(c.name+'·'+sk.name);
 return got}
function buySkin(catId,skinId){const sk=skinById(catId,skinId);
 if(!sk||sk.id!==skinId)return{err:'皮肤不存在'};
 if(ownedSkins(catId).includes(skinId))return{err:'已拥有该皮肤'};
 if(sk.source==='milestone'){if(!skinUnlocked(catId,sk))return{err:`无尽到达第 ${sk.wave} 波解锁（历史最佳 ${S.endless.bestWave||0} 波）`};
  grantSkin(catId,skinId);return{ok:true,skin:sk}}
 if(sk.source!=='gem')return{err:'该皮肤暂未开放获取（活动预留）'};
 if((S.gem||0)<sk.price)return{err:`钻石不足：需要 ${sk.price}，当前 ${S.gem||0}（签到/任务/完美通关获得）`};
 S.gem-=sk.price;grantSkin(catId,skinId);save();return{ok:true,skin:sk}}
function equipSkin(catId,skinId){if(!ownedSkins(catId).includes(skinId))return{err:'未拥有该皮肤'};
 skinState().equipped[catId]=skinId;save();return{ok:true,skin:skinById(catId,skinId)}}

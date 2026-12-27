// 核心：存档 / 战力 / 音效合成
const $=s=>document.querySelector(s), el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), rnd=(a,b)=>a+Math.random()*(b-a), ri=(a,b)=>Math.floor(rnd(a,b+1));
const catById=id=>CATS.find(c=>c.id===id);
function defaultSave(fresh){return{
 // 新号开局：只有 1 只大橘 Lv.1、无装备无背包、基础资源；其余猫靠抽猫、装备靠关卡掉落
 fish:300,coin:800,ticket:1,gem:0,progress:1,stars:{},selLevel:1,
 cats:Object.fromEntries(CATS.map(c=>[c.id,{owned:c.id==='daju',lv:1,exp:0,star:1,shard:0}])),
 lineup:['daju'],selCat:'daju',pity:0,sinceSSR:0,sound:true,
 equip:{},bag:[],uid:1,claimed:{},sign:{start:null,signed:[]},wins:0,ver:5,
 stats:{kills:0,battles:0,gacha:0,upgrades:0,equips:0,signs:0},daily:null,tasksClaimed:{},expBooks:3,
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
const CloudStore={ // 自建后端（server/server.js，部署在 Altare）：地址可配置，云端不可达降级本地
 baseUrl:(()=>{try{return localStorage.getItem('catvsrat-api')||'https://catvsrat.go.altare.global'}catch(e){return 'https://catvsrat.go.altare.global'}})(),
 token:(()=>{try{return localStorage.getItem('catvsrat-token')||''}catch(e){return ''}})(),
 online:false,
 async req(path,body){const ctl=new AbortController();const tm=setTimeout(()=>ctl.abort(),6000);
  try{const r=await fetch(this.baseUrl+path,{method:'POST',signal:ctl.signal,
   headers:{'Content-Type':'application/json',...(this.token?{Authorization:'Bearer '+this.token}:{})},
   body:JSON.stringify(body)});const j=await r.json().catch(()=>({}));
   if(!r.ok){const e=new Error(j.error||('cloud '+r.status));e.status=r.status;throw e}this.online=true;return j}
  catch(e){this.online=false;throw e}finally{clearTimeout(tm)}},
 setBase(u){this.baseUrl=(u||'').replace(/\/$/,'');
  try{localStorage.setItem('catvsrat-api',this.baseUrl)}catch(e){}},
 setToken(t){this.token=t||'';try{localStorage.setItem('catvsrat-token',this.token)}catch(e){}},
 health:()=>CloudStore.req('/api/health',{}),
 register:(name,hash)=>CloudStore.req('/api/register',{name,hash}),
 login:(name,hash)=>CloudStore.req('/api/login',{name,hash}),
 wxLogin:code=>CloudStore.req('/api/wx-login',{code}),
 pullSave:()=>CloudStore.req('/api/save/pull',{}),
 pushSave:data=>CloudStore.req('/api/save/push',{data,ver:data.ver||4}),
};
let DB=LocalStore.load()||{accounts:{},saves:{},session:null};
if(!DB.accounts)DB={accounts:{},saves:{},session:null};
// 预置管理员账号 admin（只存加盐哈希，明文不在仓库；初始密码由交付汇报告知，改密见 docs/账号与数据存储.md）
if(!DB.accounts.admin)DB.accounts.admin={salt:'e3a50fbbc9aa',hash:'056bbc86eb23261e7dd6fb7d2a85b095cf5ec94272d9dcc00468c5e84e6db5d0',created:Date.now(),openid:null,role:'admin'};
const isAdmin=()=>CUR.uid==='admin'||(DB.accounts[CUR.uid]&&DB.accounts[CUR.uid].role==='admin');
function resetSave(){S=defaultSave(true);DB.saves[CUR.uid]=S;save()}
function adminResetSave(){if(!isAdmin())return;resetSave()}
function adminGrant(){if(!isAdmin())return;S.fish+=10000;S.coin+=10000;S.ticket+=100;S.gem+=100;save()}
// 旧版单存档迁移为游客存档
if(!DB.saves.guest){let old=null;try{old=JSON.parse(localStorage.getItem('catvsrat-v3'))}catch(e){}
 DB.saves.guest=(old&&old.cats)?old:defaultSave(true);}
let CUR={uid:DB.session&&DB.accounts[DB.session]?DB.session:'guest',
 name:DB.session&&DB.accounts[DB.session]?DB.session:'游客'};
let S=DB.saves[CUR.uid]||defaultSave(true);
if(!S.cats)S=defaultSave(true);
DB.saves[CUR.uid]=S;
function save(){DB.saves[CUR.uid]=S;LocalStore.write(DB);
 if(CloudStore.baseUrl&&CUR.uid!=='guest'&&CloudStore.token)CloudStore.pushSave(S).catch(e=>{
  if(e.status===401)cloudSessionExpired()})}
function cloudSessionExpired(){ // token 过期/被撤销：清 token 并提示重新登录，不假装云端已登录
 CloudStore.setToken('');CUR.cloudExpired=true;
 if(typeof toast==='function')toast('登录已过期，云端同步暂停，请重新登录');
 if(typeof showLogin==='function'&&!B)showLogin('login')}
async function hashPw(pw,salt){
 const txt=salt+':'+pw;
 if(window.crypto&&crypto.subtle){const buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(txt));
  return [...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join('')}
 let h1=0x811c9dc5;for(let i=0;i<txt.length;i++){h1^=txt.charCodeAt(i);h1=Math.imul(h1,0x01000193)}
 return 'fnv'+(h1>>>0).toString(16)}
function switchUser(uid){save();CUR={uid,name:uid==='guest'?'游客':uid};
 DB.session=uid==='guest'?null:uid;
 S=DB.saves[uid]||defaultSave(true);if(!S.cats)S=defaultSave(true);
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
   CloudStore.setToken(r.token)}catch(e){console.warn('云端注册失败，降级本地',e.message)}}
 switchUser(name);return name}
async function loginAccount(name,pw){
 name=(name||'').trim();const acc=DB.accounts[name];
 if(CloudStore.baseUrl&&acc){ // 云端登录 + 拉存档（服务器为准），失败降级本地
  try{const hash=await hashPw(pw||'',acc.salt);
   const r=await CloudStore.login(name,hash);CloudStore.setToken(r.token);
   const pulled=await CloudStore.pullSave();
   if(pulled.data&&pulled.data.cats)DB.saves[name]=pulled.data;
   switchUser(name);return name}catch(e){if(e.status===401)throw new Error('密码错误');console.warn('云端不可达，降级本地登录',e.message)}}
 if(!acc)throw new Error('账号不存在，请先注册');
 if(await hashPw(pw||'',acc.salt)!==acc.hash)throw new Error('密码错误');
 switchUser(name);return name}
function logoutAccount(){if(CloudStore.baseUrl&&CloudStore.token)
  CloudStore.req('/api/logout',{}).catch(()=>{});
 CloudStore.setToken('');switchUser('guest')}
function mkEquip(slot,q,lv){const base={collar:22,claw:38,vest:30,goggles:18,boots:16,tail:20}[slot];
 const m=QUALITY.find(x=>x.q===q).mul;return{uid:S.uid++,slot,q,lv,atk:Math.round(base*m*(0.7+lv*0.045)*0.45),crit:slot==='claw'||slot==='goggles'?Math.round(3*m):0}}
function equipPower(){let p=0;for(const slot in S.equip){const it=S.bag.find(b=>b.uid===S.equip[slot]);if(it)p+=it.atk*1.1+it.crit*8}return p}
function catPower(id){const c=catById(id),st=S.cats[id];return Math.round((c.atk*(1+(st.lv-1)*.055)*.5+c.hp*.02)*(1+(st.star-1)*.12))}
function teamPower(){return Math.round( S.lineup.reduce((a,id)=>a+catPower(id),0)+equipPower())}
function activeBonds(){return BONDS.filter(b=>b.ids.every(id=>S.lineup.includes(id)))}
// 音效：WebAudio 合成，无外部素材
let AC=null;
function audio(){if(!S.sound)return null;if(!AC)AC=new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();return AC}
function tone(f,d=.12,type='sine',v=.12,slide=0){const ac=audio();if(!ac)return;const o=ac.createOscillator(),g=ac.createGain();
 o.type=type;o.frequency.value=f;if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(40,f+slide),ac.currentTime+d);
 g.gain.setValueAtTime(v,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+d);
 o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+d)}
const SFX={click:()=>tone(660,.07,'triangle',.08),shoot:()=>tone(rnd(880,1100),.06,'square',.025,-500),
 hit:()=>tone(rnd(200,300),.05,'triangle',.04,-100),crit:()=>tone(1320,.12,'triangle',.1,600),
 die:()=>tone(520,.14,'sine',.07,-320),hurt:()=>tone(140,.2,'sawtooth',.12,-60),
 level:()=>[523,659,784,1046].forEach((f,i)=>setTimeout(()=>tone(f,.16,'triangle',.11),i*80)),
 win:()=>[523,659,784,1046,1318].forEach((f,i)=>setTimeout(()=>tone(f,.24,'triangle',.12),i*110)),
 lose:()=>[392,330,262].forEach((f,i)=>setTimeout(()=>tone(f,.3,'sine',.11),i*160)),
 gacha:()=>[784,988,1175,1568].forEach((f,i)=>setTimeout(()=>tone(f,.18,'sine',.1),i*90)),
 ult:()=>tone(300,.4,'sawtooth',.1,900)};
let bgmTimer=null;
function bgm(){if(bgmTimer||!S.sound)return;const notes=[523,587,659,784,659,587,523,440];let i=0;
 bgmTimer=setInterval(()=>{if(S.sound)tone(notes[i++%notes.length],.32,'triangle',.028)},420)}
document.addEventListener('pointerdown',()=>{audio();bgm()},{once:true});

// 任务统计：累计 + 每日（跨天重置）
function trackStat(key,n=1){if(!S.stats)S.stats={kills:0,battles:0,gacha:0,upgrades:0,equips:0,signs:0};
 S.stats[key]=(S.stats[key]||0)+n;
 const today=new Date().toDateString();
 if(!S.daily||S.daily.date!==today)S.daily={date:today,prog:{},claimed:[]};
 S.daily.prog[key]=(S.daily.prog[key]||0)+n;save()}

// 小猫等级：经验来源=上阵打关 + 经验书道具；上限随星级与章节解锁
const expNeedLv=lv=>80+lv*40;                       // 升到下一级所需经验
const catLvCap=id=>{const st=S.cats[id];            // 星级上限与章节上限取小
 return Math.min(10+st.star*10,10+((S.progress||1)-1)*5)};
function gainCatExp(id,amount){const st=S.cats[id];if(!st||!st.owned)return 0;
 if(st.exp==null)st.exp=0;let ups=0;const cap=catLvCap(id);
 if(st.lv>=cap){st.exp=Math.min(st.exp,expNeedLv(st.lv)-1);return 0}
 st.exp+=amount;
 while(st.lv<cap&&st.exp>=expNeedLv(st.lv)){st.exp-=expNeedLv(st.lv);st.lv++;ups++}
 if(st.lv>=cap)st.exp=Math.min(st.exp,expNeedLv(st.lv)-1);
 if(ups)trackStat('upgrades',ups);
 return ups}

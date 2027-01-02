// 《灭鼠行动》自建后端：零依赖 Node.js API
// 注册/登录/存档读写/排行榜，密码 scrypt 加盐哈希，Bearer token 鉴权，JSON 文件存储
const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const PORT=process.env.PORT||8893;
const DB_FILE=process.env.DB_FILE||path.join(__dirname,'data.json');
let db={users:{},saves:{},tokens:{},endless:{runs:{},best:{},daily:{},seasonPower:{}},mail:{users:{},broadcasts:[]}};
try{db=JSON.parse(fs.readFileSync(DB_FILE,'utf8'))}catch(e){}
if(!db.users)db.users={};if(!db.saves)db.saves={};if(!db.tokens)db.tokens={};
if(!db.endless)db.endless={runs:{},best:{},daily:{},seasonPower:{}};
if(!db.mail)db.mail={users:{},broadcasts:[]};
let saveTimer=null;
function persist(){clearTimeout(saveTimer);saveTimer=setTimeout(()=>{
  fs.writeFileSync(DB_FILE+'.tmp',JSON.stringify(db));fs.renameSync(DB_FILE+'.tmp',DB_FILE)},200)}
const hashPw=(pw,salt)=>crypto.scryptSync(pw,salt,32).toString('hex');
// 预置管理员：admin 不存在时自动种子创建（默认密码的加盐哈希，明文不入仓），已有账号不重置密码；
// 启动时设环境变量 ADMIN_PASSWORD=<密码> 则创建/重置密码（改密方式）。
const SEED_ADMIN={salt:'1fa33900ffb085d5',
  hash:'4752be253a07aadd1845f739db2660edfa22feb547db7e5efd5d167e9998d0cf'};
if(process.env.ADMIN_PASSWORD){const s=crypto.randomBytes(8).toString('hex');
  db.users.admin={salt:s,hash:hashPw(process.env.ADMIN_PASSWORD,s),
    created:(db.users.admin&&db.users.admin.created)||Date.now(),openid:null,role:'admin'};
  for(const[t,v]of Object.entries(db.tokens))if((typeof v==='string'?v:v.name)==='admin')delete db.tokens[t];persist()}
else if(!db.users.admin){
  db.users.admin={...SEED_ADMIN,created:Date.now(),openid:null,role:'admin'};persist();
  console.log('[admin] 管理员账号 admin 不存在，已自动创建（默认密码登录管理端）')}
else if(db.users.admin.role!=='admin'||db.users.admin.banned){
  db.users.admin.role='admin';delete db.users.admin.banned;persist()}
function send(res,code,obj){const b=JSON.stringify(obj);
  res.writeHead(code,{'Content-Type':'application/json','Access-Control-Allow-Origin':'*',
  'Access-Control-Allow-Headers':'Content-Type,Authorization','Access-Control-Allow-Methods':'GET,POST,OPTIONS'});
  res.end(b)}
function body(req){return new Promise(r=>{let s='';req.on('data',c=>{s+=c;if(s.length>2e6)req.destroy()});
  req.on('end',()=>{try{r(JSON.parse(s||'{}'))}catch(e){r({})}})})}
const TOKEN_TTL=30*24*3600*1000; // token 有效期 30 天，过期需重新登录
// 旧版 token（纯字符串）迁移为带过期时间，重启服务不失效、到期才失效
for(const[t,v]of Object.entries(db.tokens))if(typeof v==='string')db.tokens[t]={name:v,exp:Date.now()+TOKEN_TTL};
function auth(req){const t=(req.headers.authorization||'').replace('Bearer ','');
  const tk=db.tokens[t];
  if(!tk||!db.users[tk.name]||db.users[tk.name].banned)return null;
  if(tk.exp<Date.now()){delete db.tokens[t];persist();return null}
  return tk.name}
function issueToken(name){const t=crypto.randomBytes(24).toString('hex');
  db.tokens[t]={name,exp:Date.now()+TOKEN_TTL};persist();return t}
function revokeTokens(name){for(const[t,v]of Object.entries(db.tokens))if(v.name===name)delete db.tokens[t];persist()}

/* ===== 无限模式「鼠潮无尽」排行榜（本地后端=本地排行榜，接口按公网部署设计） =====
   服务端算分：客户端只报局内事件摘要，积分按与 client/src/data/endless.js 相同公式重算；
   开局令牌 runId 一次性绑定种子/词缀/战力快照；每日3次计分服务端计数。 */
const CAT_BASE={daju:{atk:328,hp:2560,cls:'phys'},yeying:{atk:356,hp:1980,cls:'phys'},
 tuantuan:{atk:210,hp:2240,cls:'heal'},shandian:{atk:246,hp:1860,cls:'phys'},
 xueqiu:{atk:264,hp:2050,cls:'ctrl'},ahui:{atk:198,hp:3400,cls:'tank'},
 huahua:{atk:402,hp:2180,cls:'mage'},chuanzhang:{atk:318,hp:2320,cls:'phys'}};
function serverTeamPower(save){
 if(!save||!save.cats||!Array.isArray(save.lineup))return 0;
 let total=0;
 for(const id of save.lineup){const c=CAT_BASE[id],st=save.cats[id];if(!c||!st)continue;
  let eqPower=0;const eq=(save.catEquip||{})[id]||{};
  for(const slot in eq){const it=(save.bag||[]).find(b=>b.uid===eq[slot]);if(!it)continue;
   const f=!it.cls||it.cls==='any'?1:(it.cls===c.cls?1.25:0.6);
   eqPower+=((it.atk||0)*1.1+(it.crit||0)*8+(it.hp||0)*0.06+(it.heal||0)*2)*f}
  total+=Math.round((c.atk*(1+(st.lv-1)*0.055)*0.5+c.hp*0.02)*(1+(st.star-1)*0.12))+Math.round(eqPower)}
 return Math.round(total)}
const DIVISIONS=[{id:'rookie',name:'新锐组',min:0},{id:'elite',name:'精英组',min:2500},
 {id:'king',name:'王者组',min:5000},{id:'legend',name:'传说组',min:9000}];
const divisionOf=power=>[...DIVISIONS].reverse().find(d=>power>=d.min)||DIVISIONS[0];
const AFFIXES=[{id:'wind',name:'疾风鼠潮',desc:'鼠速 +10%',coef:1.10},
 {id:'tank',name:'铁桶军团',desc:'铁桶/盾甲鼠权重翻倍',coef:1.10},
 {id:'bomb',name:'爆爆之夜',desc:'自爆鼠权重翻倍',coef:1.15},
 {id:'harvest',name:'丰收之周',desc:'单局奖励 +30%（难度不变）',coef:1.00},
 {id:'winter',name:'寒冬将至',desc:'冰系减速效果 -30%',coef:1.10}];
function weekInfo(date){const d=new Date(date||Date.now());d.setHours(0,0,0,0);
 const dow=(d.getDay()+6)%7;d.setDate(d.getDate()-dow);
 const key=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
 const index=Math.floor(d.getTime()/6048e5);
 return{key,index,season:Math.floor(index/4),
  affix:AFFIXES[((index%AFFIXES.length)+AFFIXES.length)%AFFIXES.length],
  seed:(index*2654435761)>>>0}}
const TIERS={1:{startWave:1,unlockChapter:1},2:{startWave:5,unlockChapter:3},
 3:{startWave:9,unlockChapter:5},4:{startWave:13,unlockChapter:8},
 5:{startWave:17,unlockChapter:11},6:{startWave:21,unlockChapter:14}};
const waveValue=w=>1000*Math.pow(1.12,w-1);
const waveCnt=w=>Math.min(118,46+4*(w-1));
const waveRec=w=>1750*(1+0.14*(w-1)+0.008*(w-1)*(w-1))*Math.pow(1.05,Math.max(0,w-20));
function scoreEndless(d){ // 与 client endlessScore 同公式
 let waveScore=0;
 for(let w=1;w<d.startWave;w++)waveScore+=waveValue(w)*0.7;
 (d.clearedWaves||[]).forEach(w=>{waveScore+=waveValue(w)});
 const cur=d.currentWave||d.startWave;
 const progressScore=(d.clearedWaves||[]).includes(cur)?0
  :waveValue(cur)*Math.min(1,(d.currentKills||0)/Math.max(1,d.currentTotal||1))*0.8;
 let killScore=0;
 for(const w in (d.killScoreByWave||{}))
  killScore+=Math.min(d.killScoreByWave[w]||0,waveValue(+w)*0.15);
 const speedScore=(d.speedWaves||[]).reduce((a,w)=>a+waveValue(w)*0.05,0);
 const defScore=d.retreat?Math.max(0,Math.min(1,d.defRatio||0))*waveScore*0.05:0;
 return Math.round((waveScore+progressScore+killScore+speedScore+defScore)*(d.affixCoef||1))}
function boardList(weekKey,type,divisionId){
 return Object.values(db.endless.best)
  .filter(b=>b.week===weekKey&&(type==='total'||b.division===divisionId))
  .sort((a,b)=>b.score-a.score||a.ts-b.ts)}

const adminApi=require('./routes/admin')({db,persist,send,body,auth,hashPw,revokeTokens,serverTeamPower,serverDir:__dirname});
const server=http.createServer(async(req,res)=>{
  if(req.method==='OPTIONS')return send(res,204,{});
  const url=req.url.split('?')[0];
  try{
    if(url==='/api/health')return send(res,200,{ok:true,service:'catvsrat',users:Object.keys(db.users).length,time:Date.now()});
    if(await adminApi.handle(req,res,url,new URL(req.url,'http://x').searchParams))return;
    if(url==='/api/register'&&req.method==='POST'){const{name,password,hash,salt}=await body(req);
      if(!/^[\w\u4e00-\u9fa5]{2,16}$/.test(name||''))return send(res,400,{error:'账号需 2-16 位中文/字母/数字'});
      if(db.users[name])return send(res,409,{error:'账号已存在，请直接登录'});
      // 兼容两种入参：明文 password（服务端哈希）或客户端预哈希 hash+salt（再加盐哈希一层）
      const pw=password||hash;if(!pw||String(pw).length<6)return send(res,400,{error:'密码至少 6 位'});
      const s=crypto.randomBytes(8).toString('hex');
      db.users[name]={salt:s,hash:hashPw(String(pw),s),created:Date.now(),openid:null};
      persist();return send(res,200,{token:issueToken(name),name})}
    if(url==='/api/login'&&req.method==='POST'){const{name,password,hash}=await body(req);
      const u=db.users[name];if(!u)return send(res,404,{error:'账号不存在，请先注册'});if(u.banned)return send(res,403,{error:'账号已被封禁'});
      const pw=password||hash;
      if(!pw||hashPw(String(pw),u.salt)!==u.hash)return send(res,401,{error:'密码错误'});
      return send(res,200,{token:issueToken(name),name})}
    if(url==='/api/logout'&&req.method==='POST'){const n=auth(req);
      if(n)revokeTokens(n);return send(res,200,{ok:true})}
    if(url==='/api/wx-login'&&req.method==='POST')return send(res,501,{error:'wx-login 需配置微信 appid/secret 后启用'});
    const name=auth(req);
    if(url==='/api/save/pull'&&req.method==='POST'){if(!name)return send(res,401,{error:'未登录'});
      const sv=db.saves[name];const granted=sv?adminApi.applyPending(name,sv.data):null;
      if(granted){sv.updated=Date.now();persist()}
      return send(res,200,sv?{data:sv.data,ver:sv.ver,updated:sv.updated,granted}:{data:null,ver:0})}
    if(url==='/api/save/push'&&req.method==='POST'){if(!name)return send(res,401,{error:'未登录'});
      const{data,ver}=await body(req);if(!data||typeof data!=='object')return send(res,400,{error:'存档数据无效'});
      db.saves[name]={data,ver:ver||data.ver||4,updated:Date.now()};persist();
      return send(res,200,{ok:true,updated:db.saves[name].updated})}
    if(url==='/api/rank'&&req.method==='GET'){
      const list=Object.entries(db.saves).map(([n,sv])=>({name:n,progress:sv.data.progress||1,
        wins:sv.data.wins||0,updated:sv.updated}))
        .sort((a,b)=>b.progress-a.progress||b.wins-a.wins).slice(0,50);
      return send(res,200,{list})}

    /* ----- 无限模式接口 ----- */
    if(url==='/api/endless/start'&&req.method==='POST'){
      if(!name)return send(res,401,{error:'未登录，计分上榜需要账号'});
      const{tier,scored}=await body(req);
      const t=TIERS[tier];if(!t)return send(res,400,{error:'层级不存在'});
      const sv=db.saves[name]&&db.saves[name].data;
      if(!sv||!(sv.progress>10))return send(res,403,{error:'通关 1-10 后解锁鼠潮无尽'});
      const clearedChapter=Math.min(15,Math.ceil(Math.min(Math.max(1,sv.progress-1),150)/10));
      if(clearedChapter<t.unlockChapter)return send(res,403,{error:'层级未解锁，先通关前面章节'});
      const week=weekInfo(),power=serverTeamPower(sv);
      // 分段按赛季内历史最高战力定组（防脱装备降组）
      const spKey=name+'|'+week.season;
      db.endless.seasonPower[spKey]=Math.max(db.endless.seasonPower[spKey]||0,power);
      const division=divisionOf(db.endless.seasonPower[spKey]);
      let remaining=null;
      if(scored){
        const dayKey=name+'|'+new Date().toDateString();
        const used=db.endless.daily[dayKey]||0;
        if(used>=3)return send(res,429,{error:'今日3次计分挑战已用完，可练习模式继续玩'});
        db.endless.daily[dayKey]=used+1;remaining=3-(used+1);
      }
      const runId=crypto.randomBytes(16).toString('hex');
      db.endless.runs[runId]={user:name,tier,startWave:t.startWave,scored:!!scored,
        week:week.key,season:week.season,seed:week.seed,affixId:week.affix.id,
        affixCoef:week.affix.coef,power,division:division.id,
        lineup:(sv.lineup||[]).slice(),ts:Date.now(),status:'open'};
      persist();
      return send(res,200,{runId,seed:week.seed,affix:week.affix,week:week.key,
        power,division:division.id,divisionName:division.name,remaining})}
    if(url==='/api/endless/submit'&&req.method==='POST'){
      if(!name)return send(res,401,{error:'未登录'});
      const{runId,detail}=await body(req);
      const run=db.endless.runs[runId];
      if(!run||run.user!==name)return send(res,404,{error:'开局令牌无效'});
      if(run.status!=='open')return send(res,409,{error:'本局成绩已提交'});
      if(Date.now()-run.ts>2*3600*1000){run.status='expired';persist();
        return send(res,410,{error:'开局令牌已过期，成绩未上榜'})}
      const d=detail||{};
      // 合理性边界校验：波次连续、击退不超怪量、用时与战力匹配
      const cleared=Array.isArray(d.clearedWaves)?d.clearedWaves:[];
      const contiguous=cleared.every((w,i)=>w===run.startWave+i);
      const reached=d.currentWave||run.startWave;
      const maxKills=cleared.reduce((a,w)=>a+waveCnt(w)+4,0)+waveCnt(reached)+4;
      const bad=!contiguous||d.startWave!==run.startWave||reached>45
        ||reached<run.startWave||(d.kills||0)>maxKills
        ||(d.duration||0)<cleared.length*8
        ||waveRec(reached)>run.power*4+6000;
      run.status=bad?'flagged':'submitted';persist();
      if(bad)return send(res,422,{error:'成绩校验未通过，未上榜（波次/击退/用时与战力不匹配）'});
      const score=scoreEndless({...d,affixCoef:run.affixCoef}); // 服务端算分，不信客户端报数
      const isAdminUser=db.users[name]&&db.users[name].role==='admin';
      if(!run.scored)return send(res,200,{score,rank:null,note:'练习模式不上榜'});
      if(isAdminUser)return send(res,200,{score,rank:null,note:'管理员成绩不进正式榜'});
      const key=name+'|'+run.week,prev=db.endless.best[key];
      if(!prev||score>prev.score)
        db.endless.best[key]={user:name,week:run.week,season:run.season,score,
          wave:reached,tier:run.tier,power:run.power,division:run.division,
          lineup:run.lineup,ts:Date.now()};
      persist();
      const list=boardList(run.week,'division',run.division);
      const idx=list.findIndex(b=>b.user===name);
      const div=DIVISIONS.find(x=>x.id===run.division);
      return send(res,200,{score,rank:idx>=0?idx+1:null,
        percentile:list.length>1&&idx>=0?Math.round((1-idx/(list.length-1))*100):100,
        divisionName:div?div.name:run.division,week:run.week})}
    if(url==='/api/endless/board'&&req.method==='GET'){
      const type=new URL(req.url,'http://x').searchParams.get('type')||'division';
      const week=weekInfo();
      let myDivision=null;
      if(name){const sp=db.endless.seasonPower[name+'|'+week.season];
        const sv=db.saves[name]&&db.saves[name].data;
        myDivision=divisionOf(Math.max(sp||0,serverTeamPower(sv))).id}
      if(type==='division'&&!myDivision)myDivision='rookie'; // 游客默认看新锐组
      const list=boardList(week.key,type,myDivision);
      const out=list.slice(0,100).map(b=>({name:b.user,score:b.score,wave:b.wave,
        tier:b.tier,power:b.power,division:b.division,
        divisionName:(DIVISIONS.find(x=>x.id===b.division)||{}).name||b.division,
        lineup:b.lineup,ts:b.ts}));
      let me=null;
      if(name){const idx=list.findIndex(b=>b.user===name);
        if(idx>=0)me={rank:idx+1,score:list[idx].score,wave:list[idx].wave,
          percentile:list.length>1?Math.round((1-idx/(list.length-1))*100):100}}
      return send(res,200,{list:out,me,week:week.key,affix:week.affix,
        division:myDivision,local:true})}
    if(url==='/api/endless/me'&&req.method==='GET'){
      if(!name)return send(res,401,{error:'未登录'});
      const week=weekInfo();
      const used=db.endless.daily[name+'|'+new Date().toDateString()]||0;
      const best=db.endless.best[name+'|'+week.key]||null;
      return send(res,200,{remaining:Math.max(0,3-used),week:week.key,
        affix:week.affix,best})}

    /* ----- 邮件系统：发奖/公告（管理员发，broadcasts 全服、users 定向） ----- */
    if(url==='/api/mail'&&req.method==='GET'){
      if(!name)return send(res,401,{error:'未登录'});
      const mine=(db.mail.users[name]||[]).filter(m=>!m.revoked&&!(m.expiresAt&&m.expiresAt<Date.now())).map(m=>({...m,src:'user'}));
      const bc=db.mail.broadcasts.filter(m=>!m.revoked&&!(m.expiresAt&&m.expiresAt<Date.now())).map(m=>{const st=(m.state||{})[name]||{};
        return{id:m.id,title:m.title,body:m.body,reward:m.reward,ts:m.ts,src:'broadcast',
          read:!!st.read,claimed:!!st.claimed,deleted:!!st.deleted}});
      const list=[...mine,...bc].filter(m=>!m.deleted).sort((a,b)=>b.ts-a.ts);
      return send(res,200,{list,unread:list.filter(m=>!m.read).length})}
    if(url==='/api/mail/send'&&req.method==='POST'){
      if(!name||!(db.users[name]&&db.users[name].role==='admin'))
        return send(res,403,{error:'只有管理员可以发邮件'});
      const{to,title,body:mb,reward}=await body(req);
      if(!title)return send(res,400,{error:'标题不能为空'});
      const clean=adminApi.cleanReward(reward);
      const m={id:crypto.randomBytes(8).toString('hex'),title:String(title).slice(0,60),
        body:String(mb||'').slice(0,500),reward:clean,ts:Date.now(),read:false,claimed:false};
      if(!to||to==='all'){m.state={};db.mail.broadcasts.push(m)}
      else{if(!db.users[to])return send(res,404,{error:'收件账号不存在'});
        (db.mail.users[to]=db.mail.users[to]||[]).push(m)}
      persist();adminApi.audit(name,'mail.send',to||'all',{id:m.id,title:m.title});return send(res,200,{ok:true,id:m.id})}
    if(url.startsWith('/api/mail/')&&req.method==='POST'){
      if(!name)return send(res,401,{error:'未登录'});
      const{id}=await body(req);
      const find=()=>{
        const u=(db.mail.users[name]||[]).find(m=>m.id===id);
        if(u)return{get:()=>u,set:(k,val)=>{u[k]=val}};
        const b=db.mail.broadcasts.find(m=>m.id===id);
        if(b){b.state=b.state||{};b.state[name]=b.state[name]||{};
          return{get:()=>({...b,...b.state[name]}),
            set:(k,val)=>{b.state[name][k]=val}}}
        return null};
      if(url==='/api/mail/delete-read'){
        db.mail.users[name]=(db.mail.users[name]||[]).filter(m=>!m.read||(m.reward&&Object.keys(m.reward).length&&!m.claimed));
        db.mail.broadcasts.forEach(m=>{const st=(m.state||{})[name];
          if(st&&st.read&&(!m.reward||!Object.keys(m.reward).length||st.claimed))st.deleted=true});
        persist();return send(res,200,{ok:true})}
      const f=find();if(!f)return send(res,404,{error:'邮件不存在'});
      if(url==='/api/mail/read'){f.set('read',true);persist();return send(res,200,{ok:true})}
      if(url==='/api/mail/claim'){const m=f.get();
        if(!m.reward||!Object.keys(m.reward).length)return send(res,400,{error:'这封邮件没有附件奖励'});
        if(m.claimed)return send(res,409,{error:'附件已经领取过了'});
        f.set('claimed',true);f.set('read',true);persist();
        return send(res,200,{ok:true,reward:m.reward})}
      return send(res,404,{error:'not found'})}
    send(res,404,{error:'not found'});
  }catch(e){send(res,500,{error:String(e.message||e)})}
});
server.listen(PORT,()=>console.log('catvsrat server on :'+PORT));

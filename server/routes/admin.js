// 管理端接口 /api/admin/* + 资源清单/文件服务。与游戏同一后端、同一 data.json、同一 admin 鉴权。
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const SLOTS=require('../../client/src/data/asset-slots.js');
const SLOT_MAP=Object.fromEntries(SLOTS.map(s=>[s.slot,s]));
const SLOT_ALIASES=SLOTS.aliases||{};
const canonSlot=slot=>SLOT_ALIASES[slot]||slot; // 变体合并前旧槽位 -> 逻辑资源卡
const RES=[['fish','鱼干'],['coin','金币'],['ticket','招募券'],['gem','钻石'],['expBooks','经验书'],['frag','角色碎片']];
const ITEMS=[['gift_small','新手礼包'],['gift_fish','鱼干礼包'],['gift_ticket','招募礼包'],['gift_mix','豪华礼包']];
const CATS=[['daju','大橘'],['yeying','夜影'],['tuantuan','团团'],['shandian','闪电'],['xueqiu','雪球'],['ahui','阿灰'],['huahua','花花'],['chuanzhang','船长']];
const SKINS=[['daju-ronghuo','大橘·熔火灶神'],['yeying-anyue','夜影·暗月影刃'],['tuantuan-senluo','团团·森罗花灵'],['shandian-leiting','闪电·雷霆信使'],['xueqiu-jihan','雪球·极寒冰皇'],['ahui-budong','阿灰·不动城门'],['huahua-baihua','花花·百花天女'],['chuanzhang-canghai','船长·沧海龙舰长']];
const EQUIP_SLOTS=[['collar','项圈',22],['claw','爪套',38],['vest','马甲',30],['goggles','护目镜',18],['boots','靴子',16],['tail','尾巴挂件',20]];
const QUALITY={grey:1,green:1.6,blue:2.4,purple:3.6,gold:5.2,red:7.5};
const tierFactor=tier=>(1.25+0.35*Math.sqrt(Math.max(0,tier-1))+0.33*(tier-1))*(0.94+0.012*5);
function cleanReward(r){
 const out={};
 for(const[k]of RES)if(r&&r[k]>0)out[k]=Math.min(10000000,Math.floor(r[k]));
 if(r&&r.items){out.items={};
  for(const[id]of ITEMS)if(r.items[id]>0)out.items[id]=Math.min(9999,Math.floor(r.items[id]));
  if(!Object.keys(out.items).length)delete out.items}
 if(r&&r.gems){out.gems={};
  for(const t of['atk','crit','hp','heal']){for(let lv=1;lv<=6;lv++){
   const v=r.gems[t+'_'+lv];if(v>0)out.gems[t+'_'+lv]=Math.min(9999,Math.floor(v))}}
  if(!Object.keys(out.gems).length)delete out.gems}
 return out}
const hasReward=r=>r&&Object.keys(r).length>0;
function mkEquip(slot,q,tier,cls,uid){
 const base=(EQUIP_SLOTS.find(s=>s[0]===slot)||[])[2]||20,m=QUALITY[q]||1,F=tierFactor(tier);
 const it={uid,slot,q,lv:(tier-1)*10+5,tier,cls:cls||'any',atk:0,crit:0,hp:0,heal:0,affixes:[]};
 const atkBase=Math.round(base*m*F*0.45);
 if(cls==='mage')it.atk=Math.round(atkBase*1.25);
 else if(cls==='heal'){it.atk=Math.round(atkBase*.55);it.heal=Math.round(3*m*F)}
 else if(cls==='tank'){it.atk=Math.round(atkBase*.6);it.hp=Math.round(90*m*F)}
 else if(cls==='ctrl'){it.atk=Math.round(atkBase*.9);it.crit=Math.round(2*m)}
 else{it.atk=atkBase;it.crit=(slot==='claw'||slot==='goggles')?Math.round(3*m):0}
 if(q==='red'){it.special='boss';it.name='鼠王专属·'+(EQUIP_SLOTS.find(s=>s[0]===slot)||[])[1];
  it.atk=Math.round(it.atk*1.35);it.hp=Math.round(it.hp*1.35);it.heal=Math.round(it.heal*1.35)}
 return it}
function sniff(buf){
 if(buf.length>8&&buf[0]===0x89&&buf[1]===0x50&&buf[2]===0x4e&&buf[3]===0x47)
  return{ext:'png',type:'image/png',w:buf.readUInt32BE(16),h:buf.readUInt32BE(20)};
 if(buf.length>12&&buf.toString('ascii',0,4)==='RIFF'&&buf.toString('ascii',8,12)==='WEBP'){
  let w=0,h=0;const fmt=buf.toString('ascii',12,16);
  if(fmt==='VP8X'&&buf.length>30){w=1+buf.readUIntLE(24,3);h=1+buf.readUIntLE(27,3)}
  else if(fmt==='VP8L'&&buf.length>25){const b=buf.readUInt32LE(21);w=1+(b&0x3fff);h=1+((b>>14)&0x3fff)}
  else if(fmt==='VP8 '&&buf.length>30){w=buf.readUInt16LE(26)&0x3fff;h=buf.readUInt16LE(28)&0x3fff}
  return{ext:'webp',type:'image/webp',w,h}}
 if(buf.length>3&&buf[0]===0xff&&buf[1]===0xd8){
  let i=2;while(i+9<buf.length){if(buf[i]!==0xff)break;const mk=buf[i+1],len=buf.readUInt16BE(i+2);
   if(mk>=0xc0&&mk<=0xcf&&mk!==0xc4&&mk!==0xc8&&mk!==0xcc)
    return{ext:'jpg',type:'image/jpeg',h:buf.readUInt16BE(i+5),w:buf.readUInt16BE(i+7)};
   i+=2+len}
  return{ext:'jpg',type:'image/jpeg',w:0,h:0}}
 return null}

module.exports=function createAdmin(ctx){
 const{db,persist,send,body,auth,hashPw,revokeTokens,serverTeamPower,serverDir}=ctx;
 db.audit=db.audit||[];db.pendingGrants=db.pendingGrants||{};
 db.mailTemplates=db.mailTemplates||[];db.saveBackups=db.saveBackups||{};
 const libDir=path.join(serverDir,'assets-lib');
 const manifestFile=path.join(serverDir,'assets-manifest.json');
 let manifest={version:0,published:{},draft:{},history:[]};
 try{manifest={...manifest,...JSON.parse(fs.readFileSync(manifestFile,'utf8'))}}catch(e){}
 // 变体合并迁移：旧清单按变体槽位存的已发布/草稿归到逻辑资源卡（卡本身优先）
 for(const k of['published','draft']){const src=manifest[k]||{},dst={};
  for(const[slot,v]of Object.entries(src))if(canonSlot(slot)===slot)dst[slot]=v;
  for(const[slot,v]of Object.entries(src)){const c=canonSlot(slot);
   if(c!==slot&&SLOT_MAP[c]&&!dst[c])dst[c]=v}
  manifest[k]=dst}
 const saveManifest=()=>{fs.mkdirSync(libDir,{recursive:true});
  fs.writeFileSync(manifestFile+'.tmp',JSON.stringify(manifest,null,1));
  fs.renameSync(manifestFile+'.tmp',manifestFile)};
 const audit=(admin,action,target,detail)=>{db.audit.push({id:crypto.randomBytes(6).toString('hex'),
  ts:Date.now(),admin,action,target:String(target||''),detail:detail||{}});
  if(db.audit.length>5000)db.audit=db.audit.slice(-5000);persist()};
 const isAdminName=n=>!!(n&&db.users[n]&&db.users[n].role==='admin'&&!db.users[n].banned);
 function rawBody(req,limit){return new Promise((resolve,reject)=>{const chunks=[];let n=0;
  req.on('data',c=>{n+=c.length;if(n>limit){reject(new Error('文件过大'));req.destroy()}else chunks.push(c)});
  req.on('end',()=>resolve(Buffer.concat(chunks)));req.on('error',reject)})}
 function userSummary(name){const u=db.users[name],sv=db.saves[name],d=sv&&sv.data;
  return{name,role:u.role||'player',banned:!!u.banned,created:u.created||null,
   progress:d?d.progress||1:null,playerLv:d&&d.player?d.player.lv:null,
   power:d?serverTeamPower(d):0,wins:d?d.wins||0:0,updated:sv?sv.updated:null,
   pending:(db.pendingGrants[name]||[]).length}}
 function sendMail(admin,to,title,bodyText,reward,expiresAt){
  const m={id:crypto.randomBytes(8).toString('hex'),title:String(title).slice(0,60),
   body:String(bodyText||'').slice(0,500),reward:cleanReward(reward),ts:Date.now(),
   read:false,claimed:false,from:admin,...(expiresAt?{expiresAt}:{})};
  if(!to||to==='all'){m.state={};db.mail.broadcasts.push(m)}
  else{(db.mail.users[to]=db.mail.users[to]||[]).push(m)}
  persist();return m}

 async function handle(req,res,url,query){
  // 公开：资源清单 + 哈希文件（immutable 长缓存）
  if(url==='/api/assets/manifest'&&req.method==='GET'){
   const payload=JSON.stringify({version:manifest.version,slots:manifest.published});
   const etag='"'+crypto.createHash('sha256').update(payload).digest('hex').slice(0,16)+'"';
   if(req.headers['if-none-match']===etag){res.writeHead(304,{'Access-Control-Allow-Origin':'*',ETag:etag});return res.end()}
   res.writeHead(200,{'Content-Type':'application/json','Access-Control-Allow-Origin':'*',
    'Cache-Control':'no-cache',ETag:etag});return res.end(payload)}
  if(url.startsWith('/assets-lib/')&&req.method==='GET'){
   const file=path.basename(url);
   if(!/^[a-f0-9]{64}\.(png|webp|jpg)$/.test(file))return send(res,404,{error:'not found'});
   const fp=path.join(libDir,file);
   if(!fs.existsSync(fp))return send(res,404,{error:'not found'});
   const type=file.endsWith('.png')?'image/png':file.endsWith('.webp')?'image/webp':'image/jpeg';
   res.writeHead(200,{'Content-Type':type,'Access-Control-Allow-Origin':'*',
    'Cache-Control':'public,max-age=31536000,immutable'});
   return fs.createReadStream(fp).pipe(res)}
  if(!url.startsWith('/api/admin/'))return false;
  const admin=auth(req);
  if(!admin)return send(res,401,{error:'未登录'}),true;
  if(!isAdminName(admin))return send(res,403,{error:'只有管理员可以访问管理端'}),true;
  const seg=url.split('/').filter(Boolean); // api,admin,...

  if(url==='/api/admin/overview'&&req.method==='GET'){
   const today=new Date();today.setHours(0,0,0,0);
   const users=Object.values(db.users);
   let mailPending=0;
   Object.values(db.mail.users).forEach(list=>list.forEach(m=>{if(!m.claimed&&hasReward(m.reward)&&!m.revoked)mailPending++}));
   db.mail.broadcasts.forEach(m=>{if(!m.revoked)mailPending+=Math.max(0,users.length-
    Object.values(m.state||{}).filter(s=>s.claimed).length)});
   return send(res,200,{users:users.length,todayNew:users.filter(u=>(u.created||0)>=today.getTime()).length,
    saves:Object.keys(db.saves).length,banned:users.filter(u=>u.banned).length,mailPending,
    manifestVersion:manifest.version,slots:SLOTS.length,
    overridden:Object.keys(manifest.published).length,draft:Object.keys(manifest.draft).length,
    recentAudit:db.audit.slice(-10).reverse()}),true}
  if(url==='/api/admin/meta'&&req.method==='GET')
   return send(res,200,{resources:RES.map(([id,name])=>({id,name})),
    items:ITEMS.map(([id,name])=>({id,name})),
    gems:['atk','crit','hp','heal'].flatMap(t=>[1,2,3,4,5,6].map(lv=>({id:t+'_'+lv,name:t+' '+lv+'级'}))),
    cats:CATS.map(([id,name])=>({id,name})),skins:SKINS.map(([id,name])=>({id,name})),
    equipSlots:EQUIP_SLOTS.map(([id,name])=>({id,name})),
    qualities:Object.keys(QUALITY),classes:['any','phys','mage','heal','tank','ctrl'],
    categories:[...new Set(SLOTS.map(s=>s.category))]}),true;

  if(url==='/api/admin/users'&&req.method==='GET'){
   const q=(query.get('q')||'').toLowerCase(),page=Math.max(1,+query.get('page')||1),size=50;
   let list=Object.keys(db.users).filter(n=>!q||n.toLowerCase().includes(q)).map(userSummary)
    .sort((a,b)=>(b.updated||0)-(a.updated||0));
   return send(res,200,{total:list.length,page,list:list.slice((page-1)*size,page*size)}),true}
  if(seg[2]==='users'&&seg[3]){
   const name=decodeURIComponent(seg[3]),u=db.users[name];
   if(!u)return send(res,404,{error:'账号不存在'}),true;
   if(req.method==='GET'&&seg.length===4){
    const d=db.saves[name]&&db.saves[name].data;
    return send(res,200,{...userSummary(name),save:d?{
     resources:Object.fromEntries(RES.map(([k])=>[k,d[k]||0])),
     cats:Object.entries(d.cats||{}).filter(([,v])=>v.owned).map(([id,v])=>({id,lv:v.lv,star:v.star,dupe:v.dupe||0})),
     lineup:d.lineup||[],bagCount:(d.bag||[]).length,items:d.items||{},gems:d.gems||{},
     skins:Object.keys((d.skins||{}).owned||{}),ver:d.ver}:null,
     backups:(db.saveBackups[name]||[]).map(b=>({ts:b.ts,by:b.by}))}),true}
   if(req.method==='POST'&&seg[4]){
    const act=seg[4];
    if(u.role==='admin'&&['ban','reset-save','reset-pw'].includes(act))
     return send(res,400,{error:'管理员账号不可封禁/重置'}),true;
    if(act==='ban'){u.banned=true;revokeTokens(name);audit(admin,'user.ban',name);return send(res,200,{ok:true}),true}
    if(act==='unban'){delete u.banned;audit(admin,'user.unban',name);persist();return send(res,200,{ok:true}),true}
    if(act==='kick'){revokeTokens(name);audit(admin,'user.kick',name);return send(res,200,{ok:true}),true}
    if(act==='reset-pw'){const pw=crypto.randomBytes(6).toString('base64').replace(/[^a-zA-Z0-9]/g,'').slice(0,10);
     u.salt=crypto.randomBytes(8).toString('hex');u.hash=hashPw(pw,u.salt);revokeTokens(name);
     audit(admin,'user.reset-pw',name);persist();return send(res,200,{ok:true,tempPassword:pw}),true}
    if(act==='reset-save'){
     if(db.saves[name]){(db.saveBackups[name]=db.saveBackups[name]||[]).push(
       {ts:Date.now(),by:admin,save:db.saves[name]});delete db.saves[name]}
     audit(admin,'user.reset-save',name);persist();return send(res,200,{ok:true,note:'旧存档已备份，可恢复'}),true}
    if(act==='restore-save'){const list=db.saveBackups[name]||[];const b=list[list.length-1];
     if(!b)return send(res,404,{error:'没有可恢复的备份'}),true;
     db.saves[name]=b.save;audit(admin,'user.restore-save',name,{backupTs:b.ts});persist();
     return send(res,200,{ok:true}),true}
   }
   return send(res,404,{error:'not found'}),true}

  if(url==='/api/admin/mail'&&req.method==='GET'){
   const all=[];
   db.mail.broadcasts.forEach(m=>{const st=Object.values(m.state||{});
    all.push({id:m.id,to:'all',title:m.title,body:m.body,reward:m.reward,ts:m.ts,
     expiresAt:m.expiresAt||null,revoked:!!m.revoked,
     claimed:st.filter(s=>s.claimed).length,read:st.filter(s=>s.read).length})});
   Object.entries(db.mail.users).forEach(([to,list])=>list.forEach(m=>
    all.push({id:m.id,to,title:m.title,body:m.body,reward:m.reward,ts:m.ts,
     expiresAt:m.expiresAt||null,revoked:!!m.revoked,claimed:m.claimed?1:0,read:m.read?1:0})));
   return send(res,200,{list:all.sort((a,b)=>b.ts-a.ts).slice(0,200),templates:db.mailTemplates}),true}
  if(url==='/api/admin/mail/send'&&req.method==='POST'){
   const{to,title,body:mb,reward,expiresDays}=await body(req);
   if(!title)return send(res,400,{error:'标题不能为空'}),true;
   if(to&&to!=='all'&&!db.users[to])return send(res,404,{error:'收件账号不存在'}),true;
   const m=sendMail(admin,to||'all',title,mb,reward,
    expiresDays>0?Date.now()+expiresDays*86400000:null);
   audit(admin,'mail.send',to||'all',{id:m.id,title:m.title,reward:m.reward});
   return send(res,200,{ok:true,id:m.id}),true}
  if(seg[2]==='mail'&&seg[4]==='revoke'&&req.method==='POST'){
   const id=seg[3];let found=null;
   const b=db.mail.broadcasts.find(m=>m.id===id);if(b)found=b;
   if(!found)for(const list of Object.values(db.mail.users)){const m=list.find(x=>x.id===id);if(m){found=m;break}}
   if(!found)return send(res,404,{error:'邮件不存在'}),true;
   found.revoked=true;audit(admin,'mail.revoke',id);persist();
   return send(res,200,{ok:true,note:'未领的已撤回，已领的不追回'}),true}
  if(url==='/api/admin/mail/templates'&&req.method==='POST'){
   const{name,title,body:mb,reward}=await body(req);
   if(!name||!title)return send(res,400,{error:'模板名和标题不能为空'}),true;
   const t={id:crypto.randomBytes(6).toString('hex'),name:String(name).slice(0,40),
    title:String(title).slice(0,60),body:String(mb||'').slice(0,500),reward:cleanReward(reward)};
   db.mailTemplates.push(t);audit(admin,'mail.template',t.name);persist();
   return send(res,200,{ok:true,template:t}),true}
  if(seg[2]==='mail'&&seg[3]==='templates'&&seg[5]==='delete'&&req.method==='POST'){
   db.mailTemplates=db.mailTemplates.filter(t=>t.id!==seg[4]);persist();
   return send(res,200,{ok:true}),true}

  if(url==='/api/admin/grant'&&req.method==='POST'){
   const g=await body(req),to=g.to,mode=g.mode||'mail';
   if(!to||!db.users[to])return send(res,404,{error:'收件账号不存在（全服发放请走邮件）'}),true;
   const reward=cleanReward(g.reward);
   if(mode==='mail'){
    if(!hasReward(reward))return send(res,400,{error:'没有可发放的资源/礼包/宝石'}),true;
    const m=sendMail(admin,to,g.title||'系统发放',g.body||'管理员发放的奖励，附件领取。',reward,
     g.expiresDays>0?Date.now()+g.expiresDays*86400000:null);
    audit(admin,'grant.mail',to,{id:m.id,reward});
    return send(res,200,{ok:true,mode,id:m.id}),true}
   // 直达：pendingGrants 队列，玩家下次拉存档时服务端合并，防在线推送覆盖
   if(!db.saves[to])return send(res,400,{error:'该账号还没有存档，请改走邮件发放'}),true;
   const grant={id:crypto.randomBytes(6).toString('hex'),ts:Date.now(),by:admin,reward,
    equip:g.equip&&EQUIP_SLOTS.some(s=>s[0]===g.equip.slot)&&QUALITY[g.equip.q]
     ?{slot:g.equip.slot,q:g.equip.q,tier:Math.max(1,Math.min(15,g.equip.tier|0||1)),
       cls:['any','phys','mage','heal','tank','ctrl'].includes(g.equip.cls)?g.equip.cls:'any'}:null,
    cat:CATS.some(c=>c[0]===g.cat)?g.cat:null,
    skin:SKINS.some(s=>s[0]===g.skin)?g.skin:null};
   if(!hasReward(reward)&&!grant.equip&&!grant.cat&&!grant.skin)
    return send(res,400,{error:'没有可发放内容'}),true;
   (db.pendingGrants[to]=db.pendingGrants[to]||[]).push(grant);
   audit(admin,'grant.direct',to,grant);persist();
   return send(res,200,{ok:true,mode,note:'已入队列，玩家下次登录/拉存档时到账'}),true}

  if(url==='/api/admin/assets'&&req.method==='GET'){
   const q=(query.get('q')||'').toLowerCase(),cat=query.get('cat')||'';
   const list=SLOTS.filter(s=>(!cat||s.category===cat)&&
     (!q||s.slot.includes(q)||s.name.includes(q)||(s.desc||'').includes(q)||s.builtin.includes(q)||(s.variants||[]).some(v=>v.path.includes(q)||v.slot.includes(q))))
    .map(s=>({...s,published:manifest.published[s.slot]||null,draft:manifest.draft[s.slot]||null}));
   return send(res,200,{version:manifest.version,total:SLOTS.length,list,
    history:manifest.history.slice(-20).reverse()}),true}
  if(url==='/api/admin/assets/upload'&&req.method==='POST'){
   const slot=canonSlot(query.get('slot')),def=SLOT_MAP[slot];
   if(!def)return send(res,400,{error:'槽位不存在'}),true;
   if(def.sourceOnly)return send(res,400,{error:'源文件不参与游戏换图，请换对应的运行时资源卡'}),true;
   let buf;try{buf=await rawBody(req,def.maxBytes||2097152)}
   catch(e){return send(res,413,{error:'文件超过槽位上限 '+(def.maxBytes/1048576)+'MB'}),true}
   const info=sniff(buf);
   if(!info)return send(res,400,{error:'只支持 PNG/WebP/JPG（按文件头校验，SVG 禁止）'}),true;
   if(def.category==='背景'&&info.w&&info.h&&info.h<=info.w)
    return send(res,400,{error:'背景需竖版图片（高>宽），当前 '+info.w+'×'+info.h}),true;
   const hash=crypto.createHash('sha256').update(buf).digest('hex');
   const file=hash+'.'+info.ext;fs.mkdirSync(libDir,{recursive:true});
   if(!fs.existsSync(path.join(libDir,file)))fs.writeFileSync(path.join(libDir,file),buf);
   manifest.draft[slot]={url:'/assets-lib/'+file,hash,w:info.w,h:info.h,bytes:buf.length,ts:Date.now(),by:admin};
   saveManifest();audit(admin,'assets.upload-draft',slot,{hash,w:info.w,h:info.h});
   return send(res,200,{ok:true,slot,draft:manifest.draft[slot],
    note:'已存草稿，发布后玩家下次启动生效'}),true}
  if(url==='/api/admin/assets/publish'&&req.method==='POST'){
   const{slot:rawSlot}=await body(req);const slot=rawSlot?canonSlot(rawSlot):null;
   const targets=slot?[slot]:Object.keys(manifest.draft);
   if(!targets.length)return send(res,400,{error:'没有草稿可发布'}),true;
   const changed={};
   for(const s of targets){if(!manifest.draft[s])continue;
    changed[s]={from:manifest.published[s]||null,to:manifest.draft[s]};
    manifest.published[s]=manifest.draft[s];delete manifest.draft[s]}
   if(!Object.keys(changed).length)return send(res,400,{error:'该槽位没有草稿'}),true;
   manifest.version++;
   manifest.history.push({version:manifest.version,ts:Date.now(),by:admin,action:'publish',changed});
   saveManifest();audit(admin,'assets.publish',Object.keys(changed).join(','),{version:manifest.version});
   return send(res,200,{ok:true,version:manifest.version,changed:Object.keys(changed)}),true}
  if(url==='/api/admin/assets/draft/discard'&&req.method==='POST'){
   const{slot:rawSlot}=await body(req);delete manifest.draft[canonSlot(rawSlot)];saveManifest();
   return send(res,200,{ok:true}),true}
  if(url==='/api/admin/assets/rollback'&&req.method==='POST'){
   const{slot:rawSlot,version}=await body(req);const slot=rawSlot?canonSlot(rawSlot):null;
   if(slot){ // 单槽位回退到内置
    const from=manifest.published[slot]||null;delete manifest.published[slot];
    manifest.version++;manifest.history.push({version:manifest.version,ts:Date.now(),by:admin,
     action:'rollback-slot',changed:{[slot]:{from,to:null}}});
    saveManifest();audit(admin,'assets.rollback-slot',slot,{version:manifest.version});
    return send(res,200,{ok:true,version:manifest.version,note:'已回退内置图'}),true}
   // 整版回滚：按历史逆向恢复到目标版本发布后的状态
   const target=manifest.history.find(h=>h.version===version);
   if(!target)return send(res,404,{error:'历史版本不存在'}),true;
   const published={};
   for(const h of manifest.history){if(h.version>version)break;
    for(const[raw,c]of Object.entries(h.changed||{})){const s=canonSlot(raw);if(c.to)published[s]=c.to;else delete published[s]}}
   manifest.published=published;manifest.version++;
   manifest.history.push({version:manifest.version,ts:Date.now(),by:admin,
    action:'rollback-to-'+version,changed:{}});
   saveManifest();audit(admin,'assets.rollback','v'+version,{version:manifest.version});
   return send(res,200,{ok:true,version:manifest.version}),true}

  if(url==='/api/admin/audit'&&req.method==='GET'){
   const type=query.get('type')||'',page=Math.max(1,+query.get('page')||1),size=50;
   const list=db.audit.filter(a=>!type||a.action.startsWith(type)).slice().reverse();
   return send(res,200,{total:list.length,page,list:list.slice((page-1)*size,page*size)}),true}
  return send(res,404,{error:'not found'}),true;
 }
 // 直达发放合并：拉存档时调用
 function applyPending(name,saveData){
  const list=db.pendingGrants[name]||[];if(!list.length||!saveData)return null;
  const summary=[];
  for(const g of list){
   for(const[k]of RES)if(g.reward&&g.reward[k])saveData[k]=(saveData[k]||0)+g.reward[k];
   if(g.reward&&g.reward.items){saveData.items=saveData.items||{};
    for(const[id,n]of Object.entries(g.reward.items))saveData.items[id]=(saveData.items[id]||0)+n}
   if(g.reward&&g.reward.gems){saveData.gems=saveData.gems||{};
    for(const[key,n]of Object.entries(g.reward.gems)){const[t,lv]=key.split('_');
     saveData.gems[t]=saveData.gems[t]||[0,0,0,0,0,0];saveData.gems[t][+lv-1]+=n}}
   if(g.equip){saveData.bag=saveData.bag||[];saveData.uid=saveData.uid||1;
    saveData.bag.push(mkEquip(g.equip.slot,g.equip.q,g.equip.tier,g.equip.cls,saveData.uid++))}
   saveData.cats=saveData.cats||{};if(g.cat&&!(saveData.cats[g.cat]&&saveData.cats[g.cat].owned))
    saveData.cats[g.cat]={owned:true,lv:1,exp:0,star:1,shard:0,dupe:0};
   if(g.skin){saveData.skins=saveData.skins||{owned:{},equipped:{}};
    saveData.skins.owned=saveData.skins.owned||{};saveData.skins.owned[g.skin]=true}
   summary.push(g)}
  delete db.pendingGrants[name];persist();
  return summary}
 return{handle,applyPending,cleanReward,hasReward,audit};
};

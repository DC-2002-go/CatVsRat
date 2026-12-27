// 《灭鼠行动》自建后端：零依赖 Node.js API
// 注册/登录/存档读写/排行榜，密码 scrypt 加盐哈希，Bearer token 鉴权，JSON 文件存储
const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const PORT=process.env.PORT||8893;
const DB_FILE=process.env.DB_FILE||path.join(__dirname,'data.json');
let db={users:{},saves:{},tokens:{}};
try{db=JSON.parse(fs.readFileSync(DB_FILE,'utf8'))}catch(e){}
let saveTimer=null;
function persist(){clearTimeout(saveTimer);saveTimer=setTimeout(()=>{
  fs.writeFileSync(DB_FILE+'.tmp',JSON.stringify(db));fs.renameSync(DB_FILE+'.tmp',DB_FILE)},200)}
const hashPw=(pw,salt)=>crypto.scryptSync(pw,salt,32).toString('hex');
// 预置管理员：启动时设环境变量 ADMIN_PASSWORD=<密码>，不存在则创建、已存在则重置密码（改密方式）；明文不入仓
if(process.env.ADMIN_PASSWORD){const s=crypto.randomBytes(8).toString('hex');
  db.users.admin={salt:s,hash:hashPw(process.env.ADMIN_PASSWORD,s),
    created:(db.users.admin&&db.users.admin.created)||Date.now(),openid:null,role:'admin'};
  for(const[t,v]of Object.entries(db.tokens))if((typeof v==='string'?v:v.name)==='admin')delete db.tokens[t];persist()}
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
  if(!tk||!db.users[tk.name])return null;
  if(tk.exp<Date.now()){delete db.tokens[t];persist();return null}
  return tk.name}
function issueToken(name){const t=crypto.randomBytes(24).toString('hex');
  db.tokens[t]={name,exp:Date.now()+TOKEN_TTL};persist();return t}
function revokeTokens(name){for(const[t,v]of Object.entries(db.tokens))if(v.name===name)delete db.tokens[t];persist()}
const server=http.createServer(async(req,res)=>{
  if(req.method==='OPTIONS')return send(res,204,{});
  const url=req.url.split('?')[0];
  try{
    if(url==='/api/health')return send(res,200,{ok:true,service:'catvsrat',users:Object.keys(db.users).length,time:Date.now()});
    if(url==='/api/register'&&req.method==='POST'){const{name,password,hash,salt}=await body(req);
      if(!/^[\w\u4e00-\u9fa5]{2,16}$/.test(name||''))return send(res,400,{error:'账号需 2-16 位中文/字母/数字'});
      if(db.users[name])return send(res,409,{error:'账号已存在，请直接登录'});
      // 兼容两种入参：明文 password（服务端哈希）或客户端预哈希 hash+salt（再加盐哈希一层）
      const pw=password||hash;if(!pw||String(pw).length<6)return send(res,400,{error:'密码至少 6 位'});
      const s=crypto.randomBytes(8).toString('hex');
      db.users[name]={salt:s,hash:hashPw(String(pw),s),created:Date.now(),openid:null};
      persist();return send(res,200,{token:issueToken(name),name})}
    if(url==='/api/login'&&req.method==='POST'){const{name,password,hash}=await body(req);
      const u=db.users[name];if(!u)return send(res,404,{error:'账号不存在，请先注册'});
      const pw=password||hash;
      if(!pw||hashPw(String(pw),u.salt)!==u.hash)return send(res,401,{error:'密码错误'});
      return send(res,200,{token:issueToken(name),name})}
    if(url==='/api/logout'&&req.method==='POST'){const n=auth(req);
      if(n)revokeTokens(n);return send(res,200,{ok:true})}
    if(url==='/api/wx-login'&&req.method==='POST')return send(res,501,{error:'wx-login 需配置微信 appid/secret 后启用'});
    const name=auth(req);
    if(url==='/api/save/pull'&&req.method==='POST'){if(!name)return send(res,401,{error:'未登录'});
      const sv=db.saves[name];return send(res,200,sv?{data:sv.data,ver:sv.ver,updated:sv.updated}:{data:null,ver:0})}
    if(url==='/api/save/push'&&req.method==='POST'){if(!name)return send(res,401,{error:'未登录'});
      const{data,ver}=await body(req);if(!data||typeof data!=='object')return send(res,400,{error:'存档数据无效'});
      db.saves[name]={data,ver:ver||data.ver||4,updated:Date.now()};persist();
      return send(res,200,{ok:true,updated:db.saves[name].updated})}
    if(url==='/api/rank'&&req.method==='GET'){
      const list=Object.entries(db.saves).map(([n,sv])=>({name:n,progress:sv.data.progress||1,
        wins:sv.data.wins||0,updated:sv.updated}))
        .sort((a,b)=>b.progress-a.progress||b.wins-a.wins).slice(0,50);
      return send(res,200,{list})}
    send(res,404,{error:'not found'});
  }catch(e){send(res,500,{error:String(e.message||e)})}
});
server.listen(PORT,()=>console.log('catvsrat server on :'+PORT));

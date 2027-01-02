// 管理端：同后端 8893 /api/admin/*，独立前端 8894。token 存 sessionStorage（关页失效）。
const API=(location.hostname?`http://${location.hostname}:8893`:'http://localhost:8893');
const GAME=(location.hostname?`http://${location.hostname}:8892`:'http://localhost:8892');
let token=sessionStorage.getItem('catvsrat-admin-token')||'',meta=null,view='overview';
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmtTs=t=>t?new Date(t).toLocaleString('zh-CN',{hour12:false}):'—';
function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2600)}
async function api(path,opts={}){
 const r=await fetch(API+path,{method:opts.method||'GET',
  headers:{...(opts.raw?{}:{'Content-Type':'application/json'}),Authorization:'Bearer '+token},
  body:opts.raw?opts.body:opts.body?JSON.stringify(opts.body):undefined});
 const j=await r.json().catch(()=>({}));
 if(!r.ok)throw new Error(j.error||('请求失败 '+r.status));return j}
const NAV=[['overview','总览'],['users','用户管理'],['mail','邮件发送'],['grant','道具发放'],['assets','资源管理'],['audit','审计日志']];
function renderNav(){$('#sideNav').innerHTML=NAV.map(([id,n])=>
 `<button class="${view===id?'on':''}" onclick="go('${id}')">${n}</button>`).join('')}
async function go(v){view=v;renderNav();
 try{await({overview:vOverview,users:vUsers,mail:vMail,grant:vGrant,assets:vAssets,audit:vAudit})[v]()}
 catch(e){$('#main').innerHTML=`<h1>出错了</h1><p class="sub">${esc(e.message)}</p>`}}
$('#loginBtn').onclick=async()=>{
 try{const r=await fetch(API+'/api/login',{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({name:$('#loginName').value.trim(),password:$('#loginPw').value})});
  const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||'登录失败');
  token=j.token;sessionStorage.setItem('catvsrat-admin-token',token);
  meta=await api('/api/admin/meta');enter(j.name)}
 catch(e){$('#loginErr').textContent=e.message+'（确认后端已启动：双击 start.bat）'}};
$('#loginPw').addEventListener('keydown',e=>{if(e.key==='Enter')$('#loginBtn').click()});
function enter(name){$('#loginView').hidden=true;$('#appView').hidden=false;
 $('#logoutBtn').hidden=false;$('#who').textContent=name||'admin';go('overview')}
$('#logoutBtn').onclick=()=>{sessionStorage.removeItem('catvsrat-admin-token');location.reload()};
if(token)api('/api/admin/meta').then(m=>{meta=m;enter('admin')}).catch(()=>{token=''});

async function vOverview(){const o=await api('/api/admin/overview');
 $('#main').innerHTML=`<h1>总览</h1><p class="sub">游戏与管理端共用同一后端、同一数据库。</p>
 <div class="cards">
  ${[['注册用户',o.users],['今日新增',o.todayNew],['存档数',o.saves],['封禁中',o.banned],
     ['邮件待领',o.mailPending],['资源槽位',o.slots],['已换图槽位',o.overridden],['清单版本','v'+o.manifestVersion]]
    .map(([l,n])=>`<div class="card"><div class="num">${n}</div><div class="lab">${l}</div></div>`).join('')}
 </div>
 <div class="panel"><h2>最近操作</h2>${auditTable(o.recentAudit)}</div>`}
const auditTable=list=>list&&list.length?`<table><tr><th>时间</th><th>管理员</th><th>动作</th><th>对象</th><th>详情</th></tr>
 ${list.map(a=>`<tr><td>${fmtTs(a.ts)}</td><td>${esc(a.admin)}</td><td><span class="badge blue">${esc(a.action)}</span></td>
 <td>${esc(a.target)}</td><td class="small">${esc(JSON.stringify(a.detail||{}))}</td></tr>`).join('')}</table>`
 :'<p class="muted">暂无记录</p>';

async function vUsers(){const q=$('#uq')?$('#uq').value:'';
 const r=await api('/api/admin/users?q='+encodeURIComponent(q));
 $('#main').innerHTML=`<h1>用户管理</h1><p class="sub">共 ${r.total} 个账号。封禁/重置存档需二次确认，重置前自动备份。</p>
 <div class="row"><div><input id="uq" placeholder="搜索账号" value="${esc(q)}"></div>
 <div class="narrow"><button class="pill primary" onclick="vUsers()">搜索</button></div></div>
 <div class="panel"><table><tr><th>账号</th><th>进度</th><th>人物等级</th><th>战力</th><th>最后存档</th><th>状态</th><th></th></tr>
 ${r.list.map(u=>`<tr><td><b>${esc(u.name)}</b>${u.role==='admin'?' <span class="badge">管理员</span>':''}</td>
  <td>${u.progress??'—'}</td><td>${u.playerLv??'—'}</td><td>${u.power}</td><td>${fmtTs(u.updated)}</td>
  <td>${u.banned?'<span class="badge red">已封禁</span>':'<span class="badge green">正常</span>'}
  ${u.pending?' <span class="badge blue">待到账'+u.pending+'</span>':''}</td>
  <td><button class="pill" onclick="userDetail('${esc(u.name)}')">详情</button></td></tr>`).join('')}
 </table></div><div id="userDetail"></div>`}
async function userDetail(name){const u=await api('/api/admin/users/'+encodeURIComponent(name));
 const s=u.save;
 $('#userDetail').innerHTML=`<div class="panel"><h2>${esc(name)}</h2>
 ${s?`<p>资源：${Object.entries(s.resources).map(([k,v])=>k+' '+v).join(' · ')}</p>
 <p>角色：${s.cats.map(c=>esc(c.id)+' Lv.'+c.lv+' '+c.star+'星').join('、')||'无'}；阵容 ${s.lineup.join(',')}</p>
 <p>装备 ${s.bagCount} 件 · 道具 ${esc(JSON.stringify(s.items))} · 皮肤 ${s.skins.join(',')||'无'}</p>`
 :'<p class="muted">暂无存档</p>'}
 <p class="muted">存档备份：${u.backups.length?u.backups.map(b=>fmtTs(b.ts)).join('、'):'无'}</p>
 <div class="row">
  <div class="narrow"><button class="pill" onclick="userAct('${esc(name)}','kick')">踢下线</button></div>
  <div class="narrow"><button class="pill" onclick="userAct('${esc(name)}','reset-pw')">重置密码</button></div>
  ${u.banned?`<div class="narrow"><button class="pill primary" onclick="userAct('${esc(name)}','unban')">解封</button></div>`
   :`<div class="narrow"><button class="pill danger" onclick="userAct('${esc(name)}','ban')">封禁</button></div>`}
  <div class="narrow"><button class="pill danger" onclick="userAct('${esc(name)}','reset-save')">重置存档</button></div>
  <div class="narrow"><button class="pill" onclick="userAct('${esc(name)}','restore-save')">恢复备份</button></div>
 </div></div>`;
 $('#userDetail').scrollIntoView({behavior:'smooth'})}
async function userAct(name,act){
 if(['ban','reset-save','reset-pw'].includes(act)&&
   !confirm(`确认对「${name}」执行 ${act}？此操作会写入审计日志。`))return;
 try{const r=await api(`/api/admin/users/${encodeURIComponent(name)}/${act}`,{method:'POST',body:{}});
  toast(r.tempPassword?`临时密码：${r.tempPassword}（请当面告知玩家）`:(r.note||'已完成'));
  if(r.tempPassword)alert('临时密码：'+r.tempPassword+'\n请当面告知玩家，关闭后不再显示。');
  vUsers()}catch(e){toast(e.message)}}

function rewardInputs(prefix){return `<div class="grid3">
 ${meta.resources.map(r=>`<label>${r.name}<input type="number" min="0" value="0" id="${prefix}-${r.id}"></label>`).join('')}
 ${meta.items.map(r=>`<label>${r.name}<input type="number" min="0" value="0" id="${prefix}-item-${r.id}"></label>`).join('')}
 <label>宝石（类型_等级，如 atk_3）<input id="${prefix}-gem" placeholder="atk_3:2, hp_1:4"></label></div>`}
function readReward(prefix){const out={};
 meta.resources.forEach(r=>{const v=+document.getElementById(prefix+'-'+r.id).value;if(v>0)out[r.id]=v});
 meta.items.forEach(r=>{const v=+document.getElementById(prefix+'-item-'+r.id).value;
  if(v>0){out.items=out.items||{};out.items[r.id]=v}});
 const g=document.getElementById(prefix+'-gem').value.trim();
 if(g){out.gems={};g.split(',').forEach(p=>{const[k,v]=p.split(':').map(x=>x.trim());
  if(k&&+v>0)out.gems[k]=+v})}
 return out}
async function vMail(){const r=await api('/api/admin/mail');
 $('#main').innerHTML=`<h1>邮件发送</h1><p class="sub">全服或定向发送，附件领取才入账、防重复领取。</p>
 <div class="panel"><h2>写邮件</h2>
  <div class="grid2"><label>收件人（all=全服）<input id="m-to" value="all"></label>
  <label>有效期天数（0=不过期）<input id="m-days" type="number" value="0" min="0"></label></div>
  <label>标题<input id="m-title" placeholder="如：维护补偿"></label>
  <label>正文<textarea id="m-body"></textarea></label>
  ${rewardInputs('m')}
  <div class="row" style="margin-top:18px"><div class="narrow">
   <button class="pill primary" onclick="sendMail()">发送</button></div>
   <div class="narrow"><button class="pill" onclick="saveTemplate()">存为模板</button></div>
   <div><select id="m-template" onchange="applyTemplate()"><option value="">套用模板…</option>
   ${r.templates.map((t,i)=>`<option value="${i}">${esc(t.name)}</option>`).join('')}</select></div></div>
 </div>
 <div class="panel"><h2>已发邮件</h2><table><tr><th>时间</th><th>收件人</th><th>标题</th><th>附件</th><th>已读/已领</th><th></th></tr>
 ${r.list.map(m=>`<tr><td>${fmtTs(m.ts)}</td><td>${esc(m.to)}</td><td>${esc(m.title)}
  ${m.revoked?' <span class="badge red">已撤回</span>':''}</td>
  <td class="small">${esc(JSON.stringify(m.reward||{}))}</td><td>${m.read}/${m.claimed}</td>
  <td>${m.revoked?'':`<button class="pill danger" onclick="revokeMail('${m.id}')">撤回未领</button>`}</td></tr>`).join('')}
 </table></div>`;
 window._templates=r.templates}
async function sendMail(){const to=$('#m-to').value.trim()||'all';
 if(to==='all'&&!confirm('确认发送全服邮件？'))return;
 try{await api('/api/admin/mail/send',{method:'POST',body:{to,title:$('#m-title').value,
  body:$('#m-body').value,reward:readReward('m'),expiresDays:+$('#m-days').value}});
  toast('已发送');vMail()}catch(e){toast(e.message)}}
async function revokeMail(id){if(!confirm('撤回这封邮件？已领取的不追回。'))return;
 try{await api('/api/admin/mail/'+id+'/revoke',{method:'POST',body:{}});toast('已撤回');vMail()}
 catch(e){toast(e.message)}}
async function saveTemplate(){const name=prompt('模板名');if(!name)return;
 try{await api('/api/admin/mail/templates',{method:'POST',body:{name,title:$('#m-title').value,
  body:$('#m-body').value,reward:readReward('m')}});toast('模板已保存');vMail()}catch(e){toast(e.message)}}
function applyTemplate(){const t=window._templates[+$('#m-template').value];if(!t)return;
 $('#m-title').value=t.title;$('#m-body').value=t.body;
 meta.resources.forEach(r=>document.getElementById('m-'+r.id).value=(t.reward||{})[r.id]||0);
 meta.items.forEach(r=>document.getElementById('m-item-'+r.id).value=((t.reward||{}).items||{})[r.id]||0)}

async function vGrant(){
 $('#main').innerHTML=`<h1>道具发放</h1>
 <p class="sub">默认走邮件（玩家领取入账）；装备/角色/皮肤走直达队列，玩家下次登录到账，不会被在线存档覆盖。</p>
 <div class="panel"><div class="grid2">
  <label>收件账号<input id="g-to" placeholder="玩家账号"></label>
  <label>方式<select id="g-mode"><option value="mail">邮件附件（资源/礼包/宝石）</option>
   <option value="direct">直达存档（装备/角色/皮肤/资源）</option></select></label></div>
  <label>邮件标题<input id="g-title" value="系统发放"></label>
  ${rewardInputs('g')}
  <h2 style="margin-top:26px">直达内容（仅直达方式）</h2>
  <div class="grid3">
   <label>装备部位<select id="g-eq-slot"><option value="">不发装备</option>
    ${meta.equipSlots.map(s=>`<option value="${s.id}">${s.name}</option>`).join('')}</select></label>
   <label>品质<select id="g-eq-q">${meta.qualities.map(q=>`<option>${q}</option>`).join('')}</select></label>
   <label>阶数 1-15<input id="g-eq-tier" type="number" value="1" min="1" max="15"></label>
   <label>职业<select id="g-eq-cls">${meta.classes.map(c=>`<option>${c}</option>`).join('')}</select></label>
   <label>解锁角色<select id="g-cat"><option value="">不发角色</option>
    ${meta.cats.map(c=>`<option value="${c.id}">${c.name}</option>`).join('')}</select></label>
   <label>解锁皮肤<select id="g-skin"><option value="">不发皮肤</option>
    ${meta.skins.map(s=>`<option value="${s.id}">${s.name}</option>`).join('')}</select></label>
  </div>
  <div style="margin-top:20px"><button class="pill primary" onclick="doGrant()">发放</button></div>
 </div>`}
async function doGrant(){const reward=readReward('g');
 if((reward.gem>500||reward.ticket>500)&&!confirm('本次发放数量较大，确认发放？'))return;
 const slot=$('#g-eq-slot').value;
 try{const r=await api('/api/admin/grant',{method:'POST',body:{to:$('#g-to').value.trim(),
   mode:$('#g-mode').value,title:$('#g-title').value,reward,
   equip:slot?{slot,q:$('#g-eq-q').value,tier:+$('#g-eq-tier').value,cls:$('#g-eq-cls').value}:null,
   cat:$('#g-cat').value||null,skin:$('#g-skin').value||null}});
  toast(r.note||'已发放')}catch(e){toast(e.message)}}

let assetCat='',assetQ='';
async function vAssets(){const r=await api('/api/admin/assets?cat='+encodeURIComponent(assetCat)+
   '&q='+encodeURIComponent(assetQ));
 $('#main').innerHTML=`<h1>资源管理</h1>
 <p class="sub">共 ${r.total} 个逻辑资源（一资源一张卡，ui2/旧版/SVG源等变体收在卡内），清单 v${r.version}。换图只换卡本身→草稿预览→发布，玩家下次启动生效；源文件区只查看不换图。</p>
 <div class="row"><div><select id="a-cat" onchange="assetCat=this.value;vAssets()">
   <option value="">全部分类</option>${meta.categories.map(c=>
   `<option ${c===assetCat?'selected':''}>${c}</option>`).join('')}</select></div>
  <div><input id="a-q" placeholder="搜索名称/描述/槽位" value="${esc(assetQ)}"></div>
  <div class="narrow"><button class="pill primary" onclick="assetQ=document.getElementById('a-q').value;vAssets()">搜索</button></div>
  <div class="narrow"><button class="pill" onclick="publishAll()">发布全部草稿</button></div></div>
 <p class="muted" style="margin-top:16px">显示 ${r.list.length} 个资源${r.list.length>120?'（只渲染前120个，请搜索/选分类缩小）':''}</p>
 <div class="assetGrid" style="margin-top:14px">
 ${r.list.slice(0,120).map(s=>{const cur=s.draft||s.published;
   const src=cur?API+cur.url:GAME+'/'+s.builtin;
   return `<div class="assetCard"><img src="${src}" loading="lazy" alt="">
   <div><b>${esc(s.name)}</b></div><div class="small">${esc(s.desc||'')}</div><div class="slot">${esc(s.slot)} · ${esc(s.builtin)}</div>
   <div class="small">${esc(s.spec)} · 上限 ${(s.maxBytes/1048576)}MB</div>
   ${(s.variants&&s.variants.length)?`<details class="variants"><summary>变体 ${s.variants.length} 个（不单独换图）</summary>
    ${s.variants.map(v=>`<div class="slot">${esc(v.kind)} · ${esc(v.path)}</div>`).join('')}</details>`:''}
   <div style="margin:8px 0">${s.draft?'<span class="badge blue">草稿待发布</span>'
     :s.published?'<span class="badge green">已换图</span>':'<span class="badge">内置图</span>'}</div>
   ${s.sourceOnly?'<div class="small">源文件 · 游戏内不直接使用</div>':`<input type="file" accept="image/png,image/webp,image/jpeg" id="up-${CSS.escape(s.slot)}">`}
   <div class="row" style="margin-top:10px">
    ${s.sourceOnly?'':`<div class="narrow"><button class="pill" onclick="uploadAsset('${s.slot}')">上传草稿</button></div>`}
    ${s.draft?`<div class="narrow"><button class="pill primary" onclick="publishAsset('${s.slot}')">发布</button></div>
    <div class="narrow"><button class="pill" onclick="discardDraft('${s.slot}')">弃草稿</button></div>`:''}
    ${s.published?`<div class="narrow"><button class="pill danger" onclick="rollbackSlot('${s.slot}')">回退内置</button></div>`:''}
   </div></div>`}).join('')}
 </div>
 <div class="panel"><h2>发布历史</h2>
 ${r.history.length?`<table><tr><th>版本</th><th>时间</th><th>操作</th><th>槽位</th><th></th></tr>
  ${r.history.map(h=>`<tr><td>v${h.version}</td><td>${fmtTs(h.ts)}</td><td>${esc(h.action)}</td>
   <td class="small">${esc(Object.keys(h.changed||{}).join(', '))}</td>
   <td><button class="pill" onclick="rollbackVersion(${h.version})">回滚到此版</button></td></tr>`).join('')}</table>`
  :'<p class="muted">暂无发布记录</p>'}</div>`}
async function uploadAsset(slot){const inp=document.getElementById('up-'+CSS.escape(slot));
 const f=inp.files[0];if(!f)return toast('先选择图片文件');
 try{const r=await api('/api/admin/assets/upload?slot='+encodeURIComponent(slot),
   {method:'POST',raw:true,body:f});
  toast(`草稿已存（${r.draft.w}×${r.draft.h}），确认预览后点发布`);vAssets()}
 catch(e){toast(e.message)}}
async function publishAsset(slot){if(!confirm('发布槽位 '+slot+' 的新图？玩家下次启动生效。'))return;
 try{const r=await api('/api/admin/assets/publish',{method:'POST',body:{slot}});
  toast('已发布 v'+r.version);vAssets()}catch(e){toast(e.message)}}
async function publishAll(){if(!confirm('发布全部草稿？'))return;
 try{const r=await api('/api/admin/assets/publish',{method:'POST',body:{}});
  toast('已发布 v'+r.version+'（'+r.changed.length+'个槽位）');vAssets()}catch(e){toast(e.message)}}
async function discardDraft(slot){try{await api('/api/admin/assets/draft/discard',
 {method:'POST',body:{slot}});vAssets()}catch(e){toast(e.message)}}
async function rollbackSlot(slot){if(!confirm('回退 '+slot+' 到内置图？'))return;
 try{await api('/api/admin/assets/rollback',{method:'POST',body:{slot}});toast('已回退');vAssets()}
 catch(e){toast(e.message)}}
async function rollbackVersion(v){if(!confirm('整版回滚到 v'+v+'？'))return;
 try{const r=await api('/api/admin/assets/rollback',{method:'POST',body:{version:v}});
  toast('已回滚，现 v'+r.version);vAssets()}catch(e){toast(e.message)}}

async function vAudit(){const r=await api('/api/admin/audit');
 $('#main').innerHTML=`<h1>审计日志</h1><p class="sub">全部管理写操作，只追加不可删改。共 ${r.total} 条。</p>
 <div class="panel">${auditTable(r.list)}</div>`}

// UI：8 屏（主界面/战斗/三选一/结算/招募/详情/装备/阵容）
const stage=$('#stage');
/* 全屏自适应（反馈9）：设计画布 750×1334，舞台随屏幕比例伸缩无黑边
   高屏(19.5:9/20:9)：按宽缩放，舞台变高，背景cover铺满，底部元素贴底、中间元素按--extra分布
   宽屏(16:9/平板)：按高缩放，舞台变宽，背景cover铺满两侧
   安全区：env(safe-area-inset) 换算为设计像素 --sat/--sab，顶栏/底栏避开刘海与手势条 */
let VIEW_W=750,VIEW_H=1334;
function fit(){const w=innerWidth,h=innerHeight;let s;
 if(w/h<750/1334){s=w/750;VIEW_W=750;VIEW_H=Math.round(h/s)}
 else{s=h/1334;VIEW_H=1334;VIEW_W=Math.round(w/s)}
 stage.style.width=VIEW_W+'px';stage.style.height=VIEW_H+'px';
 stage.style.transform=`translate(-50%,-50%) scale(${s})`;
 const cs=getComputedStyle(document.documentElement);
 const sat=(parseFloat(cs.getPropertyValue('--sat-px'))||0)/s;
 const sab=(parseFloat(cs.getPropertyValue('--sab-px'))||0)/s;
 stage.style.setProperty('--sat',Math.round(sat)+'px');
 stage.style.setProperty('--sab',Math.round(sab)+'px');
 stage.style.setProperty('--extra',Math.max(0,VIEW_H-1334)+'px');
 stage.style.setProperty('--extraw',Math.max(0,VIEW_W-750)+'px')}
addEventListener('resize',()=>{fit();if(window.__scr==='map')showMapLevels(viewMap||1);else if(window.__scr==='world')showHome()});
addEventListener('orientationchange',()=>setTimeout(()=>{fit();if(window.__scr==='map')showMapLevels(viewMap||1);else if(window.__scr==='world')showHome()},80));fit();
/* 空闲预加载常用素材并预解码，避免首次切屏图片解码卡顿（实测172-242ms） */
(function(){const pre=['bg/bg-world.webp','bg/bg-map-spring.webp','avatars/avatar-daju.png','icons2/icon-sign.webp','icons2/icon-tasks.webp','icons2/icon-gacha.webp','icons2/icon-bag.webp','icons2/icon-shop.webp','icons2/icon-rank.webp','icons2/icon-mail.webp','icons2/icon-settings.webp'];
 const run=()=>pre.forEach(u=>{const i=new Image();i.decoding='async';i.src=assetUrl('assets/model/'+u);i.decode&&i.decode().catch(()=>{})});
 if(window.requestIdleCallback)requestIdleCallback(run,{timeout:2500});else setTimeout(run,1200)})();
const img=(src,cls,style)=>`<img ${cls?`class="${cls}"`:''} src="${assetUrl(src)}" data-builtin="${src}" onerror="assetFallbackImg(this)" ${style?`style="${style}"`:''} draggable="false" decoding="async">`;
const fmtRes=n=>n>=100000?Math.floor(n/10000)+'万':n>=10000?(n/10000).toFixed(1).replace('.0','')+'万':''+n;
const MAP_SEASONS=['spring','autumn','winter','night'];
const mapBg=chapter=>A+'bg/bg-map-'+MAP_SEASONS[(chapter-1)%4]+'.webp';
/* 顶部C版无底条极简（2027-01-02用户选定v5）：头像76+橙色等级徽章30，资源图标28/加号徽14在图标右下角，
   资源行在名称上方，名字20在经验条上方（长名省略），经验条底边与头像框底边持平(92)；全页面共用此单一组件 */
function resBar(){const pl=playerState(),need=pl.lv>=PLAYER_MAX_LV?0:playerNeed(pl.lv);
 const item=(icon,val,onclick)=>`<div class="topResItem" onclick="${onclick}"><span class="topResIcon">${img(A+'icons/'+icon+'.png')}<span class="topPlus">+</span></span><b>${fmtRes(val)}</b></div>`;
 return `<div class="topBar">
  <div class="topAvatar" onclick="showAccount()">${img(A+'avatars/avatar-daju.png')}<span class="playerLvBadge">${pl.lv}</span></div>
  <div class="topRes">
   ${item('icon-res-fish',S.fish,"toast('鱼干：开局补给增益 / 400换经验书')")}
   ${item('icon-res-coin',S.coin,"toast('金币：角色升级 / 部位强化')")}
   ${item('icon-res-ticket',S.ticket,sysUnlocked('gacha')?'showGacha()':"lockedToast('gacha')")}
   ${item('icon-res-gem',S.gem,sysUnlocked('shop')?'showShop()':"lockedToast('shop')")}
  </div>
  <div class="topName" onclick="showAccount()">${CUR.uid==='guest'?'游客':CUR.name}</div>
  <div class="playerExp"><div class="playerExpTrack"><i style="width:${playerExpPct()}%"></i></div><span>${need?pl.exp+'/'+need:'MAX'}</span></div>
 </div>`}
/* 箭头统一几何SVG（2027-01-01用户选D极简半透明圆）：禁止文字字符‹›»↑⬆当图标，基线粗细不齐 */
const ARR_PATH={left:'M15.5 4.5 L8 12 L15.5 19.5',right:'M8.5 4.5 L16 12 L8.5 19.5',up:'M4.5 15.5 L12 8 L19.5 15.5',down:'M4.5 8.5 L12 16 L19.5 8.5'};
const arrowSvg=(dir,size=24,color='currentColor')=>`<svg class="arr" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true"><path d="${ARR_PATH[dir]}" fill="none" stroke="${color}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
function btn(label,cls,onclick,extra=''){return `<button class="btn ${cls}" onclick="${onclick}" ${extra}>${img(U+(cls.includes('primary')?'ui-btn-primary.png':'ui-btn-secondary.png'),'bg')}<span>${label}</span></button>`}
/* 返回按钮统一组件（2027-01-02用户全页面审计）：D胶囊小字体§44，全游戏只此一处实现；
   底部导航页（商城/角色/战斗/无尽/背包）与根页不放返回，只有二级页面需要返回（结算三出口除外），禁止各页面内联复制 backBtn div */
const backBtn=onclick=>`<div class="backBtn" onclick="${onclick}">${arrowSvg('left',26,'#FFD76A')}<span>返回</span></div>`;
function toast(msg){const t=el('div','toast',msg);stage.appendChild(t);setTimeout(()=>t.remove(),1900)}
/* 战力提示统一（2027-01-02用户）：无描述行，只 🔥现战力 + 绿色实心上箭头/红色实心下箭头+差值；不变只显示战力 */
const powerArrowSvg=(up,size=30)=>`<svg viewBox="0 0 24 24" width="${size}" height="${size}" style="vertical-align:-5px" aria-hidden="true"><path d="${up?'M12 2 L21 13 H15.5 V22 H8.5 V13 H3 Z':'M12 22 L3 11 H8.5 V2 H15.5 V11 H21 Z'}" fill="${up?'#3DDC5A':'#FF4D4D'}" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/></svg>`;
const powerDiffHtml=(before,after,size=30)=>{const d=after-before;return d?`<span style="color:${d>0?'#3DDC5A':'#FF4D4D'};font-weight:900">${powerArrowSvg(d>0,size)}${d>0?'+':''}${d}</span>`:''};
/* 战力徽章统一（2027-01-02全页面审计）：🔥+战力红橙突出，禁止各页面自写徽章样式 */
const powerBadgeHtml=(power,label='战力',size=40)=>`<span class="powerBadge" style="font-size:${size}px">🔥 ${label?label+' ':''}${power}</span>`;
function powerToast(before,after){const t=el('div','toast powerToast',`🔥 ${after}${after!==before?' '+powerDiffHtml(before,after,34):''}`);stage.appendChild(t);setTimeout(()=>t.remove(),1900)}
/* 资源奖励统一映射：禁止各页面自写小表（曾漏 expBooks 显示 undefined）；图标用素材图不用 emoji（部分系统显示方框） */
const RES_META={fish:['鱼干','icon-res-fish'],coin:['金币','icon-res-coin'],ticket:['招募券','icon-res-ticket'],gem:['钻石','icon-res-gem'],expBooks:['经验书','icon-ui-star'],frag:['角色碎片','icon-elem-paw']};
function rewardText(r,sign='+'){return Object.entries(r||{}).filter(([,v])=>v).map(([k,v])=>((RES_META[k]||[k])[0])+sign+v).join(' ')}
function rewardIcons(r){let h=Object.entries(r||{}).filter(([k,v])=>v&&RES_META[k]).map(([k,v])=>{const m=RES_META[k];
 return `<span class="rewItem" title="${m[0]}">${img(A+'icons/'+m[1]+'.png')}${v}</span>`}).join('');
 if(r&&r.items)for(const[id,n]of Object.entries(r.items)){const it=ITEMS[id];if(it)h+=`<span class="rewItem" title="${it.name}">${img(A+it.icon)}${n}</span>`}
 if(r&&r.gems)for(const[key,n]of Object.entries(r.gems)){const[t,lv]=key.split('_');h+=`<span class="rewItem">${img(gemIcon(t,+lv))}${n}</span>`}
 return h}
/* 领取提示统一图标化（2027-01-02用户）：只 +图标 数量，禁止领取成功/物品名长描述；多来源先合并同类 */
const mergeReward=(acc,r)=>{Object.entries(r||{}).forEach(([k,v])=>{if(!v)return;
 if(k==='items'||k==='gems'){acc[k]=acc[k]||{};for(const[id,n]of Object.entries(v))acc[k][id]=(acc[k][id]||0)+n}
 else acc[k]=(acc[k]||0)+v});return acc};
const rewardGainHtml=r=>rewardIcons(r).replaceAll('rewItem','rewGain');
function rewardToast(r,extra=''){const t=el('div','toast rewardToast',rewardGainHtml(r)+(extra?`<span class="rewExtra">${extra}</span>`:''));
 stage.appendChild(t);setTimeout(()=>t.remove(),1900)}
/* 资源消耗统一：图标 + 持有/所需，禁止 × 与文字描述；持有不足数字红色（2027-01-02用户反馈） */
const spendIcon=(icon,spend,have,size=40)=>`<span style="display:inline-flex;align-items:center;gap:8px">${img(A+'icons/'+icon+'.png','','width:'+size+'px;height:'+size+'px;object-fit:contain')}<span style="${spend>have||spend<=0?'color:#ff4d4d':''}">${spend}</span><span style="font-size:22px;opacity:.75">/${have}</span></span>`;
const priceIcon=(icon,cost,have,size=34)=>`<span style="display:inline-flex;align-items:center;gap:6px;vertical-align:-8px">${img(A+'icons/'+icon+'.png','','width:'+size+'px;height:'+size+'px;object-fit:contain')}<span style="${have<cost?'color:#ff4d4d':''}">${cost}</span></span>`;
const costIcon=(icon,have,need,size=40)=>`<span style="display:inline-flex;align-items:center;gap:8px">${img(A+'icons/'+icon+'.png','','width:'+size+'px;height:'+size+'px;object-fit:contain')}<span style="${have<need?'color:#ff4d4d':''}">${have}</span>${need>0?`<span style="font-size:22px;opacity:.75">/${need}</span>`:''}</span>`;

/* ---------- 钻石用途（用户反馈：钻石干啥的要看得见） ----------
   钻石是高级货币，只在顶部货币栏显示、不进背包。用途：补签5 / 三选一刷新3（免费次数用完后）/
   防线失守复活继续10（每局1次）/ 兑换招募券·经验书·鱼干。获取：签到/任务/完美通关/礼包 */
const GEM_USES=[
 {icon:'icon-res-ticket',name:'招募券 3',cost:10,desc:'',act:"gemExchange('ticket',3,10)"},
 {icon:'icon-ui-star',name:'经验书 5',cost:5,desc:'',act:"gemExchange('expBooks',5,5)"},
 {icon:'icon-res-fish',name:'鱼干 1000',cost:5,desc:'',act:"gemExchange('fish',1000,5)"},
 {icon:'icon-res-gem',name:'漏签补签',cost:5,desc:'',act:"closeGemShop();showSign()"},
 {icon:'icon-elem-paw',name:'三选一刷新',cost:3,desc:'',act:"toast('战斗中选择强化时，免费刷新用完会出现钻石刷新')"},
 {icon:'icon-elem-fire',name:'角色皮肤',cost:90,desc:'',act:"closeGemShop();showSkins(S.selCat||S.lineup[0])"},
 {icon:'icon-res-heart',name:'复活继续',cost:10,desc:'♥ 50%',act:"toast('防线失守时会自动弹出复活继续')"},
];
function showGemShop(){
 let box=document.querySelector('#gemBox');
 if(!box){box=el('div','');box.id='gemBox';stage.appendChild(box)}
 box.innerHTML=`<div class="modal" style="z-index:80"><div class="creamPanel" style="padding:30px 34px;width:640px;max-height:calc(1080px + var(--extra,0px)*.4);overflow-y:auto;overflow-x:hidden;touch-action:pan-y;overscroll-behavior:contain;box-sizing:border-box">
  <div style="text-align:center">${img(A+'icons/icon-res-gem.png','','width:110px;height:110px;object-fit:contain;filter:drop-shadow(0 0 22px rgba(90,200,255,.9))')}
   <div class="title" style="font-size:44px;color:#ffd76a;text-shadow:none">${costIcon('icon-res-gem',S.gem,0,52)}</div>
</div>
  <div style="display:grid;gap:12px;margin-top:20px">
  ${GEM_USES.map(u=>`<div class="taskRow" style="padding:10px 6px">
    ${img(A+'icons/'+u.icon+'.png','','width:72px;height:72px;object-fit:contain;flex:0 0 auto')}
    <div style="flex:1"><div style="font-weight:900;color:#fff3dc;font-size:27px">${u.name}</div>
     ${u.desc?`<div style="font-weight:800;color:#ffd76a;font-size:22px">${u.desc}</div>`:''}</div>
    <div class="miniBtn gold" style="white-space:nowrap;display:inline-flex;align-items:center;gap:6px" onclick="${u.act}">${img(A+'icons/icon-res-gem.png','','width:30px;height:30px;object-fit:contain')}<span style="${S.gem<u.cost?'color:#ff4d4d':''}">${u.cost}</span></div></div>`).join('')}
  </div>
  <div style="display:flex;justify-content:center;margin-top:22px">${btn('知道了','btn-primary','closeGemShop()')}</div>
 </div></div>`}
function closeGemShop(){const b=document.querySelector('#gemBox');if(b)b.innerHTML=''}
function gemExchange(key,amount,cost){
 if(S.gem<cost){toast(`钻石不足，需要 ${cost} 钻石`);return}
 S.gem-=cost;S[key]=(S[key]||0)+amount;save();SFX.gacha();showGemShop();
 rewardToast({[key]:amount})}
function catCard(id,w,h,opts={}){const c=catById(id),st=S.cats[id];
 return `<div class="catcard q-${c.q} ${st.owned?'':'locked'} ${opts.sel?'selCard':''}" style="width:${w}px;height:${h}px" ${opts.onclick?`onclick="${opts.onclick}"`:''}>
  ${(st.dupe||0)>0&&opts.dupe!==false?`<span class="dupeBadge">本体 ${st.dupe}</span>`:''}
  ${img(A+(isPremiumSkin(equippedSkin(id))?equippedSkin(id).img:'cats/cat-'+id+'.png'),'cat')}${img(U+'ui-quality-'+c.q+'.png','frame')}
  ${opts.role?`<span class="role">${c.role}</span>`:''}${opts.check?'<span class="check">✓</span>':''}
  <span class="cardStars">${'★'.repeat(st.star||1)}</span><span class="rarityTag">${c.rarity}</span>
  ${img(A+'icons/icon-elem-paw.png','cardPaw')}
  <div class="nm">${st.owned?c.name:'???'}</div><div class="lv">${st.owned?'Lv.'+st.lv:c.rarity}</div></div>`}
function screen(html){stage.innerHTML=`<div class="screen">${html}</div>`}
/* 返回上下文（2026-12-29 用户反馈角色页点击到处乱跳）：子页返回必须回来源页，
   穿戴页曾固定回背包、详情固定回首页、皮肤固定回详情，从角色页进去全跳错 */
let backCtx=null;
function goBack(def){const c=backCtx;backCtx=null;
 if(c==='char')return showChar();
 if(c==='detail')return showDetail(S.selCat);
 if(c==='bag')return showBag();
 if(c==='shop')return showShop('skin');
 if(def==='bag')return showBag();
 if(def==='detail')return showDetail(S.selCat);
 return showHome()}
const backBtnTo=def=>backBtn(`goBack('${def}')`);
/* ---------- 主界面 ---------- */

let viewMap=null; // 世界地图当前滑动到的地图（默认选中关所在图）
let viewChapter=null; // 兼容旧引用（角色/邮件页背景），随选中关更新
let ch=CHAPTERS[0];
const mapUnlocked=i=>S.progress>MAPS[i-1].from-1; // 通关上一图末关解锁下一图
const mapStars=i=>{let t=0;for(let n=MAPS[i-1].from;n<=MAPS[i-1].to;n++)t+=S.stars[n]||0;return t};
const totalStars=()=>Object.values(S.stars).reduce((a,b)=>a+(b||0),0);
function switchMap(i){if(i<1||i>MAPS.length)return;viewMap=i;SFX.click();showHome()}
function enterMap(i){if(!mapUnlocked(i)){toast('通关第 '+(MAPS[i-1].from-1)+' 关解锁'+MAPS[i-1].name);return}
 viewMap=i;SFX.click();showMapLevels(i)}
/* 世界地图选图页（预览v3通过）：滑动地图卡+侧边图标（底部导航已有不重复）+三档宝箱+开始战斗 */
function showHome(){AudioSys.setScene('home');window.__scr='world';
 const lv=LEVELS.find(l=>l.n===S.selLevel),power=teamPower(),ok=power>=lv.rec;
 if(!viewMap)viewMap=mapOf(S.selLevel);
 viewChapter=chapterOf(S.selLevel);ch=CHAPTERS[viewChapter-1];
 const cardW=520,gap=36,trackX=(VIEW_W-cardW)/2-(viewMap-1)*(cardW+gap);
 const cards=MAPS.map((m,i)=>{const idx=i+1,un=mapUnlocked(idx),st=mapStars(idx);
  const state=!un?'未解锁':S.progress>m.to?'已通关':'进行中';
  const cur=S.progress>=m.from&&S.progress<=m.to?S.progress:Math.min(m.to,Math.max(m.from,S.selLevel));
  return `<div class="mapCard ${un?'':'locked'}" style="width:${cardW}px">
   <div class="mapCardImg">${img(A+'bg/bg-map-'+m.season+'.webp')}
    <span class="mapRange">${m.from}-${m.to} 关</span>
    ${un?'':'<span class="mapLock">🔒 通关第 '+(m.from-1)+' 关解锁</span>'}
    ${idx>1?`<span class="mapArrow left" onclick="event.stopPropagation();switchMap(${idx-1})">${arrowSvg('left',26,'#FFFFFF')}</span>`:''}
    ${idx<MAPS.length?`<span class="mapArrow right" onclick="event.stopPropagation();switchMap(${idx+1})">${arrowSvg('right',26,'#FFFFFF')}</span>`:''}
   </div>
   <div class="mapCardBody">
    <div class="mapCardName">${m.name}<span class="mapState ${un?'':'grey'}">${state}</span></div>
    <div class="mapCardDesc">${m.desc}</div>
    <div class="mapStarRow"><div class="mapStarBar"><i style="width:${st/75*100}%"></i></div><b>★ ${st}/75</b></div>
    <div class="mapCardFoot"><span>${un?'当前进度：第 '+cur+' 关':'尚未解锁'}</span>
     <button class="mapEnterBtn ${un?'':'grey'}" onclick="enterMap(${idx})">${un?'进入 '+arrowSvg('right',24):'未解锁'}</button></div>
   </div></div>`}).join('');
 const chest=(icon,label,tier)=>`<div class="homeChest" onclick="showChestInfo(${tier})">${img(A+'items/'+icon)}<span class="chestStars">${'★'.repeat(tier)}${'☆'.repeat(3-tier)}</span><label>${label}</label></div>`;
 const pill=levelPlayerLocked(lv.n)?`第 ${lv.n} 关 · <span style="color:#ff5a4d">🔒 等级不足 Lv.${playerLv()}/${lv.n}</span>`
  :ok?`第 ${lv.n} 关 · <span style="color:#7ee787">🔥 ${power}/${lv.rec}</span>`
  :`第 ${lv.n} 关 · <span style="color:#ff5a4d">战力不足 🔥 ${power}/${lv.rec}</span>`;
 screen(`${img(A+'bg/bg-map-'+MAPS[viewMap-1].season+'.webp','bgimg')}${resBar()}
  <div class="homeTopIcons">
   <div class="miniEntry" onclick="showEndlessBoard()">${img(A+'icons2/icon-rank.webp')}<label>排行</label></div>
   <div class="miniEntry" onclick="showMail()">${img(A+'icons2/icon-mail.webp')}${mailDot()?'<span class="dot"></span>':''}<label>邮件</label></div>
   <div class="miniEntry" onclick="showSettings()">${img(A+'icons2/icon-settings.webp')}<label>设置</label></div>
  </div>
  <div style="position:absolute;top:112px;left:0;right:0;text-align:center;z-index:15;pointer-events:none">
   <div class="title" style="font-size:52px">世界地图</div>
   <div class="worldSub">★ ${totalStars()}/450</div>
  </div>
  ${sideBtnHtml(300,A+'icons2/icon-sign.webp','签到','showSign()',canSignToday()?'1':'','sign')}
  ${sideBtnHtml(404,A+'icons2/icon-tasks.webp','任务','openTasks()',taskClaimable()||'','tasks')}
  ${sideBtnHtml(508,A+'icons2/icon-gacha.webp','招募','showGacha()','','gacha')}
  <div class="sideBtn rightSide" style="top:300px" onclick="toast('好友系统筹备中，先用排行榜比一比')">${img(A+'icons2/icon-friends.webp')}<label>好友</label></div>
  <div class="sideBtn rightSide" style="top:404px" onclick="showActivityCenter()">${img(A+'icons2/icon-chest.webp')}${activityCenterBadge()?`<span class="dot">${activityCenterBadge()}</span>`:''}<label>活动</label></div>
  <div class="mapSwipe" id="mapSwipe"><div class="mapTrack" style="transform:translateX(${trackX}px);gap:${gap}px">${cards}</div></div>
  <div class="mapDots">${MAPS.map((m,i)=>`<span class="${i+1===viewMap?'on':''}" onclick="switchMap(${i+1})"></span>`).join('')}</div>
  <div class="homeBottom">
   <div><span class="homePill">${pill}</span></div>
   <div class="homeChests">${chest('item-chest-blue.png','成功通关',1)}${chest('item-chest-purple.png','半血通关',2)}${chest('item-chest-red.png','完美通关',3)}</div>
   <button class="startBattleBtn" onclick="enterBattle()">${levelPlayerLocked(lv.n)?'🔒 Lv.'+lv.n+' 解锁':'开始战斗'}
    <small>${lv.n} · ${levelPlayerLocked(lv.n)?'🔒 Lv.'+playerLv()+'/'+lv.n:'🔥 '+power+'/'+lv.rec}</small></button>
   <div class="homeSubLinks"><span onclick="showLevelIntro(${lv.n})">关卡简介</span><span onclick="showLineup()">阵容搭配</span><span onclick="showChar()">角色装备</span></div>
  </div>
  ${bottomNav('battle')}`);
 bindMapSwipe();
}
/* 宝箱内容弹窗（2027-01-02用户选A版）：点三档宝箱看达成条件+本关实际奖励，三档页签切换；
   数值读 clearRewards/礼包真实规则（成功/半血鱼干金币相同，完美多钻石1+礼包），禁止编造 */
const CHEST_TIERS=[null,
 {name:'成功通关',cond:'防线耐久 ≤ 50% 通关'},
 {name:'半血通关',cond:'防线耐久 > 50% 通关'},
 {name:'完美通关',cond:'防线耐久 > 92% 通关'}];
function closeChestInfo(){const b=document.querySelector('#chestBox');if(b)b.innerHTML=''}
function showChestInfo(tier){SFX.click();const n=S.selLevel,lv=LEVELS.find(l=>l.n===n),t=CHEST_TIERS[tier];
 const cr=clearRewards(n,true,tier);
 const gift=tier===3?(lv.chapter>=3?['豪华礼包','items/item-chest-red.png']:lv.chapter>=2||n>=4?['招募礼包','items/item-gift-box.png']:['鱼干礼包','items/item-gift-box.png']):null;
 const items=[['icons/icon-res-fish.png',cr.fish],['icons/icon-res-coin.png',cr.coin],
  ...(cr.ticket?[['icons/icon-res-ticket.png',cr.ticket]]:[]),
  ...(cr.gem?[['icons/icon-res-gem.png',cr.gem]]:[]),
  ...(gift?[[gift[1],gift[0]]]:[])];
 let box=document.querySelector('#chestBox');
 if(!box){box=el('div','');box.id='chestBox';stage.appendChild(box)}
 box.innerHTML=`<div class="modal" style="z-index:85" onclick="if(event.target===this)closeChestInfo()">
  <div class="creamPanel chestPop">
   <span class="chestPopX" onclick="closeChestInfo()">✕</span>
   <div class="chestPopTitle">${t.name} <span class="chestPopStars">${'★'.repeat(tier)}${'☆'.repeat(3-tier)}</span></div>
   <div class="chestPopCond">${t.cond} · 第 ${n} 关奖励</div>
   <div class="chestPopItems">${items.map(([icon,num])=>`<div class="chestPopItem">${img(A+icon)}<b>${num}</b></div>`).join('')}</div>
   <div class="chestPopTabs">${[1,2,3].map(i=>`<span class="${i===tier?'on':''}" onclick="showChestInfo(${i})">${CHEST_TIERS[i].name.replace('通关','')} ${'★'.repeat(i)}</span>`).join('')}</div>
  </div></div>`}
function bindMapSwipe(){const elx=document.querySelector('#mapSwipe');if(!elx)return;
 let x0=null;
 elx.addEventListener('pointerdown',e=>{x0=e.clientX});
 elx.addEventListener('pointerup',e=>{if(x0==null)return;const dx=e.clientX-x0;x0=null;
  if(dx<-40)switchMap(Math.min(MAPS.length,viewMap+1));
  else if(dx>40)switchMap(Math.max(1,viewMap-1))});
 elx.addEventListener('pointercancel',()=>x0=null)}
/* 地图内选关页（预览v2通过）：25节点蛇形、数字垂直居中、守关怪命名、底部选中关面板 */
function showMapLevels(idx){AudioSys.setScene('home');window.__scr='map';viewMap=idx;
 const m=MAPS[idx-1],power=teamPower();
 const sel=(S.selLevel>=m.from&&S.selLevel<=m.to)?S.selLevel:Math.min(m.to,Math.max(m.from,S.progress));
 const lv=LEVELS.find(l=>l.n===sel),stSel=S.stars[sel]||0;
 const top=308,bottom=VIEW_H-330,xOff=(VIEW_W-750)/2;
 const starRow=st=>`<div class="stars">${[1,2,3].map(i=>`<span class="${i<=st?'on':'off'}">★</span>`).join('')}</div>`;
 let nodes='';
 for(let pos=1;pos<=25;pos++){const n=m.from+pos-1,l=LEVELS[n-1];
  const row=Math.floor((pos-1)/5),col=(pos-1)%5;
  const c=row%2?4-col:col; // 蛇形
  const x=105+c*135+xOff,y=top+row*(bottom-top)/4;
  const state=n<S.progress||S.stars[n]?'done':n===S.progress?'current':pos%10===0||pos===25?'boss':pos%5===0?'threshold':'locked';
  const st=Math.max(0,Math.min(3,S.stars[n]||0)),gl=guardLabel(n),pLock=n===S.progress&&levelPlayerLocked(n); // 只前沿关标人物锁，未来关保留守关标签
  nodes+=`<div class="node mapNode st-${state} ${pLock?'playerLocked':''} ${n===sel?'sel':''} ${state==='current'?'cur':''}" style="left:${Math.round(x)}px;top:${Math.round(y)}px" onclick="mapSelLevel(${n})">
   ${st?starRow(st):''}${img(U+'ui-node-'+state+'.png')}<b>${state==='locked'?'':n}</b>
   ${pLock?`<span class="tag">🔒 Lv.${n}</span>`:gl?`<span class="tag">${gl}</span>`:n===sel?'<span class="tag" style="background:#58b62e">当前</span>':''}</div>`}
 screen(`${img(A+'bg/bg-map-'+m.season+'.webp','bgimg')}${resBar()}
  ${backBtn('showHome()')}
  <div style="position:absolute;top:112px;left:0;right:0;text-align:center;z-index:15;pointer-events:none">
   <div class="title" style="font-size:54px">${m.name}</div>
   <div class="worldSub">${m.from}-${m.to} 关 · ★ ${mapStars(idx)}/75</div>
  </div>
  ${nodes}
  <div class="mapSelPanel">
   <div class="mapSelInfo"><b>第 ${sel} 关 · ${guardLabel(sel)||lv.name}</b>
    <span>🔥 ${power}/${lv.rec}${stSel?' · 最佳 '+'★'.repeat(stSel):''}${levelPlayerLocked(sel)?' · <span style="color:#ff4d4d">🔒 Lv.'+playerLv()+'/'+sel+'</span>':''}</span></div>
   <button class="mapStartBtn" onclick="S.selLevel=${sel};save();enterBattle()">${levelPlayerLocked(sel)?'🔒 Lv.'+sel+' 解锁':'开始战斗'}</button>
  </div>
  ${bottomNav('battle')}`);
}
function mapSelLevel(n){if(n<=S.progress){S.selLevel=n;viewChapter=chapterOf(n);save()}
 SFX.click();showMapLevels(mapOf(n));showLevelIntro(n)}
/* P0新手渐进解锁：首日只开战斗+招募+阵容，签到/背包通关1-1解锁、任务通关1-2解锁、无尽通关1-10解锁 */
const SYS_UNLOCK={sign:{at:2,label:'签到',cond:'通关 1-1'},bag:{at:2,label:'背包',cond:'通关 1-1'},tasks:{at:3,label:'任务',cond:'通关 1-2'},gacha:{at:3,label:'招募',cond:'通关 1-2'},shop:{at:6,label:'商城',cond:'通关 1-5'}};
const sysUnlocked=k=>!SYS_UNLOCK[k]||S.progress>=SYS_UNLOCK[k].at;
function lockedToast(k){toast(SYS_UNLOCK[k].label+'将在'+SYS_UNLOCK[k].cond+'后解锁，先挑战关卡吧🐾')}
function sideBtnHtml(top,icon,label,onclick,dot,lockKey){
 const locked=lockKey&&!sysUnlocked(lockKey);
 return `<div class="sideBtn" style="top:${top}px;${locked?'filter:grayscale(.85);opacity:.62':''}" onclick="${locked?`lockedToast('${lockKey}')`:onclick}">${img(icon)}${!locked&&dot?`<span class="dot">${dot}</span>`:''}<label ${locked?'style="font-size:19px"':''}>${locked?label+'🔒':label}</label></div>`}
/* 卡关只提示等级不足/战力不足+数值（2027-01-02用户：回刷等设计者用词不写，用户自己会去打） */
function stuckGuideHtml(lv,compact){
 const box=t=>`<div style="position:relative;z-index:6;background:rgba(16,52,74,.96);border:3px solid #c97b2e;border-radius:16px;padding:${compact?'6px 12px':'10px 16px'};margin:${compact?'0 6px 10px':'12px 0 0'};font-weight:900;color:#ff4d4d;font-size:${compact?24:26}px;line-height:1.4;text-align:center">${t}</div>`;
 if(levelPlayerLocked(lv.n))return box(`🔒 等级不足 Lv.${playerLv()}/${lv.n}`);
 const power=teamPower();if(power>=lv.rec)return'';
 return box(`战力不足 🔥 ${power}/${lv.rec}`)}
/* 设置页：音乐/音效开关与音量（存档保存，立即生效） */
function showSettings(){SFX.click();const a=AudioSys.settings();
 let box=document.querySelector('#settingsBox');
 if(!box){box=el('div','');box.id='settingsBox';stage.appendChild(box)}
 const row=(label,key,volKey)=>`<div style="display:flex;align-items:center;gap:18px;margin-top:22px">
  <span style="width:170px;text-align:left;font-weight:900;font-size:28px;color:#fff3dc">${label}</span>
  <span onclick="toggleAudio('${key}')" style="cursor:pointer;width:130px;padding:8px 0;border-radius:20px;border:2.5px solid rgba(245,185,63,.65);font-weight:900;font-size:26px;color:${a[key]?'#fff':'#8a6a3a'};background:${a[key]?'linear-gradient(#8fd45a,#58b62e)':'rgba(16,52,74,.9)'}">${a[key]?'开启':'关闭'}</span>
  <input type="range" min="0" max="100" value="${Math.round(a[volKey]*100)}" ${a[key]?'':'disabled'}
   oninput="setAudioVol('${volKey}',this.value)" style="flex:1;height:36px;accent-color:#f5a623">
  <span id="vol_${volKey}" style="width:76px;font-weight:900;font-size:25px;color:#fff3dc">${Math.round(a[volKey]*100)}%</span></div>`;
 box.innerHTML=`<div class="modal" style="z-index:90"><div class="creamPanel" style="padding:34px 42px;width:660px;text-align:center">
  <div class="title" style="font-size:48px;color:#ffd76a;text-shadow:none">设置</div>
  ${row('背景音乐','music','musicVol')}
  ${row('游戏音效','sfx','sfxVol')}
  <div style="display:flex;gap:16px;justify-content:center;margin-top:24px">
   ${btn('试听音效','btn-secondary',"SFX.shoot('daju');setTimeout(()=>SFX.gacha(),260)",'style="width:220px;font-size:28px"')}
   ${btn('关闭','btn-primary',"document.querySelector('#settingsBox').innerHTML=''",'style="width:220px;font-size:28px"')}
  </div></div></div>`}
function toggleAudio(key){const a=AudioSys.settings();AudioSys.setAudio({[key]:!a[key]});showSettings()}
function setAudioVol(key,v){AudioSys.setAudio({[key]:v/100});
 const el=document.querySelector('#vol_'+key);if(el)el.textContent=v+'%'}
/* 全局按钮点击音（SFX.click 内 70ms 节流防与显式调用叠加） */
document.addEventListener('pointerdown',e=>{
 if(e.target.closest&&e.target.closest('button,.btn,.sideBtn,.backBtn,.iconRound,.taskTab,.loginTab'))SFX.click()});
function selLevel(n){mapSelLevel(n)}
/* 关卡简介 B极简式（2027-01-02用户选定）：标题+星级/战力/人物等级数值行、怪物切图一排、
   掉落5列图标格（首通/★★★角标、装备?格、宝石概率格、EXP格）、品质色点一行；禁止文字长描述，数值/掉落公式不变 */
const Q_COLOR={grey:'#8a8a8a',green:'#3d9b1f',blue:'#2f80ed',purple:'#9b51e0',gold:'#e8a00c',red:'#e83a2a'};
function closeLevelIntro(){const b=document.querySelector('#lvIntroBox');if(b)b.innerHTML=''}
function showLevelIntro(n){const lv=LEVELS.find(l=>l.n===n),t=dropTableOf(n),power=teamPower(),ok=power>=lv.rec,locked=n>S.progress;
 const tot=Object.values(t.quality).reduce((a,b)=>a+b,0);
 const qLine=QUALITY.filter(q=>t.quality[q.q]).map(q=>{const pct=t.quality[q.q]/tot*100;
  return `<span style="color:${Q_COLOR[q.q]}">● ${pct%1?pct.toFixed(1):pct}%</span>`}).join('')
  +`<span style="color:#ffd76a">${tierOfLevel(n)}阶装备</span>`;
 const rats=Object.values(RATS).filter(r=>(r.unlock||1)<=n&&!r.special);
 const fc=firstClearReward(n),fcDone=!!S.stars[n],cr=clearRewards(n,true,1);
 const cell=(icon,num,opts={})=>`<div class="lvCell${opts.dim?' dim':''}" style="${opts.color?'border-color:'+opts.color:''}" title="${opts.title||''}">
   ${opts.badge?`<i>${opts.badge}</i>`:''}${icon?img(icon):'<span class="lvExp">EXP</span>'}<b>${num}</b></div>`;
 const resCell=(k,v,opts={})=>v?cell(A+(resItemIcon[k]||'icons/icon-ui-star.png'),v,{title:(RES_META[k]||[k])[0],...opts}):'';
 const drops=[
  resCell('fish',cr.fish),resCell('coin',cr.coin),resCell('ticket',cr.ticket),resCell('expBooks',expBookReward(n,true)),
  cell('', '+'+playerExpForLevel(n,true,!fcDone,1,1),{color:'#2f80ed',title:'人物经验'}),
  cell(A+'equip/equip-vest.png','?',{color:'#9b51e0',title:tierOfLevel(n)+'阶装备 '+t.count+'件'+(t.extra?' +'+Math.round(t.extra*100)+'%多1件':'')}),
  cell(gemIcon('atk',1),isBossLevel(n)?'2~3':(lv.gate||lv.valley)?'1':'30%',{title:'宝石'}),
  resCell('fish',fc.fish,{color:'#f5b93f',badge:fcDone?'首通✓':'首通',dim:fcDone}),
  resCell('coin',fc.coin,{color:'#f5b93f',badge:fcDone?'首通✓':'首通',dim:fcDone}),
  resCell('ticket',fc.ticket,{color:'#f5b93f',badge:fcDone?'首通✓':'首通',dim:fcDone}),
  resCell('expBooks',fc.expBooks,{color:'#f5b93f',badge:fcDone?'首通✓':'首通',dim:fcDone}),
  resCell('gem',fc.gem,{color:'#f5b93f',badge:fcDone?'首通✓':'首通',dim:fcDone}),
  resCell('gem',1,{color:'#f5b93f',badge:'★★★'}),
  cell(A+'items/item-gift-box.png',1,{color:'#f5b93f',badge:'★★★',title:lv.chapter>=3?'豪华礼包':lv.chapter>=2||n>=4?'招募礼包':'鱼干礼包'}),
 ].join('');
 const best=S.stars[n]||0;
 const guard=lv.gate?`<div class="lvGuard">${img(A+'rats/'+(lv.gate==='BOSS'?'rat-boss':'rat-elite')+'.png')}
   <span class="lvGuardName">${lv.elite}</span><span class="lvGuardBadge">${lv.gate==='BOSS'?'BOSS':'精英'}</span></div>`:'';
 let box=document.querySelector('#lvIntroBox');
 if(!box){box=el('div','');box.id='lvIntroBox';stage.appendChild(box)}
 box.innerHTML=`<div class="modal" style="z-index:80"><div class="creamPanel lvIntro">
  <div class="lvTitle">${lvLabel(n)} · ${lv.name}</div>
  <div class="lvMeta"><span class="lvStars">${'★'.repeat(best)}<span class="off">${'★'.repeat(3-best)}</span></span>
   <span>🔥 <span style="color:${ok?'#7ee787':'#ff5b4d'}">${power}/${lv.rec}</span>${ok?'':' '+powerDiffHtml(lv.rec,power,24)}</span>
   <span style="color:${playerLv()<n&&n>=S.progress?'#ff5b4d':'#7ee787'}">Lv.${playerLv()}/${n}${playerLv()<n&&n>=S.progress?' 🔒':' ✓'}</span></div>
  <div class="lvSec">怪物</div>
  ${guard}
  <div class="lvMons">${rats.map(r=>`<div class="lvMon">${img(A+'rats/'+r.img+'.png')}<div>${r.name}</div></div>`).join('')}</div>
  <div class="lvSec">掉落</div>
  <div class="lvDrops">${drops}</div>
  <div class="lvQ">${qLine}</div>
  <div class="lvBtns">
   ${btn('关闭','btn-secondary','closeLevelIntro()','style="width:200px;font-size:28px"')}
   ${locked?btn('未解锁','btn-secondary',"toast('先通关前面的关卡解锁')",'style="width:240px;font-size:28px"')
     :levelPlayerLocked(n)?btn('🔒 Lv.'+n+' 解锁','btn-secondary',`toast('🔒 等级不足 Lv.${playerLv()}/${n}')`,'style="width:280px;font-size:28px"')
     :btn('🐾 开始战斗','btn-primary',`closeLevelIntro();S.selLevel=${n};save();enterBattle()`,'style="width:280px;font-size:30px"')}
  </div>
 </div></div>`}
/* ---------- 任务：每日 / 主线 / 成就，目标随进度与难度提升 ---------- */
function dailyState(){const today=new Date().toDateString();
 if(!S.daily||S.daily.date!==today)S.daily={date:today,prog:{},claimed:[]};return S.daily}
function taskDefs(){
 const p=S.progress||1, st=S.stats||{};
 const daily=[
  {id:'d_battle',name:'完成 1 场战斗',cur:(dailyState().prog.battles||0),goal:1,reward:{fish:150+Math.min(p,60)*30,expBooks:2}},
  {id:'d_kills',name:`击退 ${120+Math.round(380*(1-Math.exp(-p/25)))} 只敌人`,cur:(dailyState().prog.kills||0),goal:120+Math.round(380*(1-Math.exp(-p/25))),reward:{coin:300+Math.min(p,60)*80}},
  {id:'d_gacha',name:'招募 1 次角色',cur:(dailyState().prog.gacha||0),goal:1,reward:{ticket:1}},
  {id:'d_sign',name:'完成今日签到',cur:(dailyState().prog.signs||0),goal:1,reward:{fish:100}},
  {id:'d_upgrade',name:'升级 1 次角色',cur:(dailyState().prog.upgrades||0),goal:1,reward:{coin:200+Math.min(p,60)*50}},
  ...(p>10?[{id:'d_endless',name:'完成 1 次鼠潮无尽挑战',cur:(dailyState().prog.endlessRuns||0),goal:1,reward:{fish:400,gem:2}}]:[]),
 ];
 const main=[
  ...[2,3,5,7,10,15,20,30,40,50,65,80,100,120,150].map(n=>({id:'m_lv'+n,name:`通关第 ${lvLabel(n-1)} 关，推进到第 ${lvLabel(n)} 关`,cur:Math.min(p,n),goal:n,reward:{ticket:n%10===0?2:0,fish:60*n}})),
  ...[2,3,5,8].map(n=>({id:'m_cat'+n,name:`拥有 ${n} 只角色`,cur:Object.values(S.cats).filter(c=>c.owned).length,goal:n,reward:{gem:2*n,ticket:1}})),
  ...[300,600,1000,1500,2500,4000,6000,8500,11000].map(n=>({id:'m_pow'+n,name:`阵容战力达到 ${n}`,cur:teamPower(),goal:n,reward:{fish:n,gem:5}})),
 ];
 const achieve=[
  ...[500,2000,5000,12000,30000,80000].map(n=>({id:'a_kill'+n,name:`累计击退 ${n} 只敌人`,cur:st.kills||0,goal:n,reward:{coin:n/2,gem:5}})),
  ...[5,15,30,80,200].map(n=>({id:'a_win'+n,name:`累计通关 ${n} 次`,cur:S.wins||0,goal:n,reward:{ticket:1,gem:3}})),
  ...[10,30,80].map(n=>({id:'a_gacha'+n,name:`累计招募 ${n} 次`,cur:st.gacha||0,goal:n,reward:{ticket:2}})),
  ...[10,30].map(n=>({id:'a_up'+n,name:`累计升级角色 ${n} 次`,cur:st.upgrades||0,goal:n,reward:{fish:800,expBooks:5}})),
  ...[10,15,20].map(n=>({id:'a_endless'+n,name:`鼠潮无尽到达第 ${n} 波`,cur:st.endlessBestWave||0,goal:n,reward:{gem:10,ticket:2}})),
 ];
 return{daily,main,achieve}}
function taskClaimableByTab(){const t=taskDefs(),c={daily:0,main:0,achieve:0};
 for(const tab of['daily','main','achieve'])t[tab].forEach(x=>{if(x.cur>=x.goal&&!taskClaimed(tab,x.id))c[tab]++});
 return c}
function activityChestClaimable(){const a=activityState();let n=0;ACT_DAILY.forEach((d,i)=>{if(a.daily>=d.at&&!a.claimedDaily.includes(i))n++});ACT_WEEKLY.forEach((d,i)=>{if(a.weekly>=d.at&&!a.claimedWeekly.includes(i))n++});return n}
function taskClaimable(){const c=taskClaimableByTab();return c.daily+c.main+c.achieve+activityChestClaimable()}
/* 从首页进任务：完成的是哪类就直接定位哪类页签，减少用户疑问（主线完成、每日无可领取→主线页签） */
function openTasks(){const c=taskClaimableByTab();
 const tab=c.daily||activityChestClaimable()?'daily':c.main?'main':c.achieve?'achieve':'daily';
 showTasks(tab)}
let taskTab='daily';
function taskClaimed(tab,id){return tab==='daily'?dailyState().claimed.includes(id):!!(S.tasksClaimed||{})[id]}
function showTasks(tab){taskTab=tab||taskTab;const t=taskDefs();
 // 任务排序（用户追加）：可领取（完成未领）最前、进行中其次、已领取自动沉底；三页签一致，组内保持原顺序
 const rank=x=>taskClaimed(taskTab,x.id)?2:x.cur>=x.goal?0:1;
 const list=[...t[taskTab]].sort((a,b)=>rank(a)-rank(b));
 const tabs=[['daily','每日任务'],['main','主线任务'],['achieve','成就任务']];
 screen(`${img(A+'bg/bg-home-2x.webp','bgimg')}${resBar()}
 ${backBtn('showHome()')}
 <div style="position:relative;text-align:center;padding-top:104px">
  ${img(A+'decor/decor-wheat.png','','position:absolute;left:20%;top:96px;width:80px;transform:scaleX(-1)')}
  ${img(A+'decor/decor-wheat.png','','position:absolute;right:20%;top:96px;width:80px')}
  <div class="title" style="font-size:56px">任务</div>
  <div style="display:inline-block;max-width:92%;white-space:nowrap;background:rgba(16,52,74,.94);border:2.5px solid rgba(245,185,63,.65);border-radius:16px;padding:2px 24px;font-weight:900;color:#ffd76a;font-size:25px">
   ${S.progress>MAX_LEVEL?'全通关':'第 '+lvLabel(S.progress)+' 关'}</div>
 </div>
 <div style="display:flex;gap:12px;justify-content:center;margin:22px 30px 0;position:relative;z-index:6">
  ${tabs.map(([k,label])=>{const cn=taskClaimableByTab()[k];return `<div class="taskTab ${taskTab===k?'on':''}" style="position:relative" onclick="showTasks('${k}')">${label}${cn?`<span class="taskTabDot">${cn}</span>`:''}</div>`}).join('')}
 </div>
 ${activityHtml()}
 <div class="creamPanel" style="margin:14px 30px 0;padding:12px 18px;max-height:calc(560px + var(--extra,0px)*.5);overflow-y:auto;overflow-x:hidden;touch-action:pan-y;overscroll-behavior:contain;box-sizing:border-box">
  ${list.map(x=>{const claimed=taskClaimed(taskTab,x.id);
   const done=x.cur>=x.goal,pct=Math.min(100,x.cur/x.goal*100);
   return `<div class="taskRow ${done&&!claimed?'ready':''}">
    ${img(A+'icons/icon-ui-star.png','','width:62px;height:62px;object-fit:contain')}
    <div style="flex:1;min-width:0">
     <div style="font-weight:900;color:#fff3dc;font-size:26px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${x.name}</div>
     <div class="barWrap" style="height:30px;margin-top:6px">${img(U+'ui-bar-exp.png','frame')}
      <div class="fill" style="background:linear-gradient(#9dff6a,#3d9b1f);width:${pct}%"></div>
      <div class="txt" style="font-size:20px">${Math.min(x.cur,x.goal)}/${x.goal}</div></div>
     <div class="taskReward">${rewardIcons(x.reward)}</div>
    </div>
    ${claimed?'<div class="taskBtn done">已领取</div>'
      :done?`<div class="taskBtn claim" onclick="claimTask('${x.id}')">领取</div>`
      :'<div class="taskBtn todo">进行中</div>'}
   </div>`}).join('')}
 </div>
 <div style="display:flex;justify-content:center;margin-top:16px">${btn('一键领取','btn-primary','claimAllTasks()','style="width:320px"')}</div>
 ${bottomNav('battle')}`)}
function claimTask(id){const t=taskDefs(),x=[...t.daily,...t.main,...t.achieve].find(v=>v.id===id);
 if(!x||x.cur<x.goal){toast('任务还没完成');return}
 if(taskTab==='daily'){if(dailyState().claimed.includes(id)){toast('已经领过了');return}dailyState().claimed.push(id)}
 else{if(!S.tasksClaimed)S.tasksClaimed={};if(S.tasksClaimed[id]){toast('已经领过了');return}S.tasksClaimed[id]=1}
 grantReward(x.reward);addActivity(25);save();SFX.reward();showTasks();rewardToast(x.reward,'活跃+25')}
/* ---------- 7日签到 ---------- */
const SIGN_REWARDS=[
 {fish:200,expBooks:2},{ticket:1},{coin:800,expBooks:3},{fish:300,ticket:1},{gem:5},{ticket:3},{ticket:5,gem:10,fish:500}];
const todayStr=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
function signInfo(now=new Date()){
 if(!S.sign)S.sign={start:null,signed:[]};
 if(S.claimed&&S.claimed.sign&&!S.sign.start){S.sign={start:todayStr(now),signed:[1]};delete S.claimed.sign}
 if(!S.sign.start)return{day:1,signed:[],canSign:true,streak:0};
 const diff=Math.floor((new Date(todayStr(now))-new Date(S.sign.start))/864e5);
 if(diff>=7){ // 一轮结束（签满或过期）开新轮
   if(S.sign.signed.length>=7||diff>=7){S.sign={start:null,signed:[]};return{day:1,signed:[],canSign:true,streak:0}}}
 const day=diff+1;
 let streak=0;for(let i=day;i>=1;i--){if(S.sign.signed.includes(i)||i===day)streak++;else break}
 return{day,signed:S.sign.signed,canSign:!S.sign.signed.includes(day),streak}}
function canSignToday(){return signInfo().canSign}
function grantReward(r){r=r||{};S.fish+=r.fish||0;S.coin+=r.coin||0;S.ticket+=r.ticket||0;S.gem+=r.gem||0;S.frag=(S.frag||0)+(r.frag||0);S.expBooks=(S.expBooks||0)+(r.expBooks||0);
 if(r.items){S.items=S.items||{};for(const[id,n]of Object.entries(r.items))S.items[id]=(S.items[id]||0)+n}
 if(r.gems)for(const[key,n]of Object.entries(r.gems)){const[t,lv]=key.split('_');addGem(t,+lv,n)}
 return {...r}}
function doSignDay(day,makeup){
 const info=signInfo();
 if(!S.sign.start)S.sign.start=todayStr();
 if(S.sign.signed.includes(day)){toast('这一天已经签过了');return}
 if(makeup){if(S.gem<5){toast('补签需要 5 钻石');return}S.gem-=5}
 S.sign.signed.push(day);S.sign.signed.sort();trackStat('signs');
 const reward={...SIGN_REWARDS[day-1]};
 if(day===3)reward.ticket=(reward.ticket||0)+1;
 if(day===7)reward.gem=(reward.gem||0)+20;
 grantReward(reward);
 save();SFX.sign();showSign(day);rewardToast(reward)}
function showSign(justSigned){
 const info=signInfo();
 const cells=SIGN_REWARDS.map((r,i)=>{const d=i+1,done=info.signed.includes(d),
   today=d===info.day,missed=d<info.day&&!done,future=d>info.day;
  const icons=Object.entries(r).map(([k,v])=>`<div>${img(A+'icons/'+((RES_META[k]||[])[1]||'icon-ui-star')+'.png','','width:54px;height:54px;object-fit:contain')}<div style="font-weight:900;color:#fff3dc;font-size:22px">${v}</div></div>`).join('');
  return `<div class="signCell ${done?'done':today?'today':missed?'missed':''} ${justSigned===d?'pop':''}"
    style="${d===7?'grid-column:span 2':''}" ${missed?`onclick="doSignDay(${d},true)"`:''}>
   <div style="font-weight:900;font-size:24px;color:${today?'#d43a2a':'#8a4b12'}">第${d}天${d===7?' · 大奖':''}</div>
   <div style="display:flex;gap:6px;justify-content:center;align-items:center;min-height:84px">${icons}</div>
   <div style="font-weight:900;font-size:23px;color:${done?'#2e8b1f':missed?'#d48800':'#b98d55'}">
    ${done?'✓ 已签':today?'今日可签':missed?'补签 '+priceIcon('icon-res-gem',5,S.gem,26):'未到'}</div></div>`}).join('');
 screen(`${img(A+'bg/bg-home-2x.webp','bgimg')}${resBar()}
 ${backBtn('showHome()')}
 <div style="position:relative;text-align:center;padding-top:104px">
  ${img(A+'decor/decor-wheat.png','','position:absolute;left:130px;top:96px;width:80px;transform:scaleX(-1)')}
  ${img(A+'decor/decor-wheat.png','','position:absolute;right:130px;top:96px;width:80px')}
  <div class="title" style="font-size:56px">每日签到</div>
  <div style="display:inline-block;background:rgba(16,52,74,.94);border:2.5px solid rgba(245,185,63,.65);border-radius:16px;padding:2px 28px;font-weight:900;color:#ffd76a;font-size:25px">
   连签 ${info.streak} 天</div>
 </div>
 <div class="creamPanel" style="margin:calc(26px + var(--extra,0px)*.16) 34px 0;padding:24px 22px">
  <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:14px">${cells}</div>
 </div>
 <div style="display:flex;gap:20px;justify-content:center;margin-top:calc(26px + var(--extra,0px)*.1)">
  ${info.canSign?btn('🐾 今日签到','btn-primary',`doSignDay(${info.day},false)`,'style="width:420px"')
    :btn('今日已签到 ✓','btn-secondary',"toast('今日已签到，明天再来')",'style="width:420px"')}
 </div>
 `)}
function claimSign(){showSign()}
/* ---------- 活动中心（配置化注册表 data/activities.js；签到独立不计活动红点） ---------- */
function activityVisible(a){const t=todayStr();
 return a.enabled!==false&&(!a.startAt||t>=a.startAt)&&(!a.endAt||t<=a.endAt)&&(!a.unlockAt||S.progress>=a.unlockAt)}
function activityPeriodKey(a){return a.period==='weekly'?weekKeyStr():a.period==='once'?'once':todayStr()}
function activityClaimable(a){return activityVisible(a)&&a.type==='claim'&&(S.eventClaims||{})[a.id]!==activityPeriodKey(a)}
function activityCenterBadge(){return ACTIVITIES.reduce((n,a)=>{if(activityClaimable(a))return n+1;
 if(activityVisible(a)&&a.type==='page'&&a.badge&&typeof window[a.badge]==='function'){const v=window[a.badge]();return n+(typeof v==='number'?v:v?1:0)}return n},0)}
function claimActivityReward(id){const a=ACTIVITIES.find(x=>x.id===id);
 if(!a||!activityClaimable(a)){toast('奖励已领取');return}
 if(!S.eventClaims)S.eventClaims={};S.eventClaims[id]=activityPeriodKey(a);
 grantReward(a.reward);save();SFX.reward();showActivityCenter();rewardToast(a.reward)}
function openActivity(id){const a=ACTIVITIES.find(x=>x.id===id);if(!a)return;
 if(a.type==='claim')return claimActivityReward(id);
 if(typeof window[a.open]==='function'){SFX.click();window[a.open]()}else toast('活动筹备中')}
function showActivityCenter(){SFX.click();window.__scr='activity';
 const list=ACTIVITIES.filter(activityVisible).sort((x,y)=>(x.order||100)-(y.order||100));
 const cards=list.map(a=>{const claimable=activityClaimable(a),claimed=a.type==='claim'&&!claimable;
  const time=a.startAt||a.endAt?`${a.startAt||''} ~ ${a.endAt||''}`:'';
  return `<div class="actCard">
   ${img(A+a.icon,'actIcon')}
   <div style="flex:1;min-width:0">
    <div class="actName">${a.name}${a.tag?`<span class="actTag">${a.tag}</span>`:''}</div>
    ${a.desc?`<div class="actDesc">${a.desc}</div>`:''}
    ${time?`<div class="actTime">${time}</div>`:''}
    ${a.type==='claim'?`<div class="taskReward">${rewardIcons(a.reward)}</div>`:''}
   </div>
   <div class="taskBtn ${claimable?'claim':claimed?'done':'todo'}" onclick="openActivity('${a.id}')">${a.type==='claim'?(claimable?'领取':'已领取'):'前往'}</div>
  </div>`}).join('');
 screen(`${img(A+'bg/bg-home-2x.webp','bgimg')}${resBar()}
 ${backBtn('showHome()')}
 <div style="position:relative;text-align:center;padding-top:104px">
  ${img(A+'decor/decor-wheat.png','','position:absolute;left:130px;top:96px;width:80px;transform:scaleX(-1)')}
  ${img(A+'decor/decor-wheat.png','','position:absolute;right:130px;top:96px;width:80px')}
  <div class="title" style="font-size:56px">活动</div>
 </div>
 <div class="creamPanel" style="margin:calc(26px + var(--extra,0px)*.16) 30px 0;padding:18px 22px;min-height:calc(680px + var(--extra,0px)*.55);max-height:calc(900px + var(--extra,0px)*.6);overflow-y:auto;overflow-x:hidden;touch-action:pan-y;overscroll-behavior:contain;box-sizing:border-box">
  ${cards||`<div class="actEmpty">${img(A+'icons2/icon-chest.webp')}<div>暂无活动</div></div>`}
 </div>
 ${bottomNav('battle')}`)}
/* ---------- 战斗屏 ---------- */
let pendingSupply=null;
function chooseSupply(id){pendingSupply=id;document.querySelector('#supplyBox').innerHTML='';enterBattle(true)}
async function enterBattle(skipSupply){SFX.click();const lv=LEVELS.find(l=>l.n===S.selLevel);
 if(lv.n>S.progress){toast('先通关前面的关卡解锁');return}
 if(levelPlayerLocked(lv.n)){toast('🔒 等级不足 Lv.'+playerLv()+'/'+lv.n);return}
 if(!skipSupply){ // 鱼干开局补给三选一（每局可选1项，也可不用）
  let box=document.querySelector('#supplyBox');if(!box){box=el('div','');box.id='supplyBox';stage.appendChild(box)}
  const cost=supplyCost(lv.n);
  box.innerHTML=`<div class="modal" style="z-index:85"><div class="creamPanel" style="padding:30px 34px;width:640px;text-align:center">
   <div class="title" style="font-size:44px;color:#ffd76a;text-shadow:none">开局补给</div>
   <div style="font-weight:800;color:#ffd76a;font-size:25px;margin:8px 0 18px">${spendIcon('icon-res-fish',cost,S.fish,36)}</div>
   <div style="display:grid;gap:12px">${SUPPLY_DEFS.map(d=>`
    <div class="taskRow" style="padding:12px 10px;cursor:pointer;${S.fish<cost?'opacity:.5':''}" onclick="${S.fish>=cost?`buySupply('${d.id}')`:"toast('鱼干不足')" }">
     ${img(A+'icons/icon-res-fish.png','','width:64px;height:64px;object-fit:contain')}
     <div style="flex:1;text-align:left"><div style="font-weight:900;color:#fff3dc;font-size:28px">${d.name}</div>
     <div style="font-weight:800;color:#ffd76a;font-size:23px">${d.desc}</div></div>
     <div class="miniBtn gold">${priceIcon('icon-res-fish',cost,S.fish,28)}</div></div>`).join('')}</div>
   <div style="display:flex;gap:16px;justify-content:center;margin-top:22px">
    ${btn('直接开战','btn-primary',"chooseSupply(null)",'style="width:300px"')}
    ${btn('取消','btn-secondary',"document.querySelector('#supplyBox').innerHTML=''",'style="width:180px"')}
   </div></div></div>`;return}
 const supply=pendingSupply;pendingSupply=null;
 await showLoading('第 '+lvLabel(lv.n)+' 关 · '+lv.name);startBattle(lv,BattleUI,{supply})}
function buySupply(id){const lv=LEVELS.find(l=>l.n===S.selLevel),cost=supplyCost(lv.n);
 if(S.fish<cost){toast('鱼干不足');return}S.fish-=cost;save();SFX.gacha();chooseSupply(id)}
const BattleUI={
 buildBattle(b){
  screen(`<canvas id="battleCanvas" width="750" height="${VIEW_H}"></canvas>
   <div class="hudTop"><div class="hudPill" style="display:flex;align-items:center;gap:6px">${img(A+'decor/decor-shield-paw.png','','width:36px;height:36px;object-fit:contain')}${b.endless?'鼠潮无尽 '+'ⅠⅡⅢⅣⅤⅥ'[b.endless.tier-1]:lvLabel(b.level.n)+' '+b.level.name}</div>
    <div class="barWrap" style="flex:1;height:44px">${img(U+'ui-bar-wave.png','frame')}<div class="fill" id="waveFill" style="background:linear-gradient(#ffe27a,#f5a623);width:0%"></div><div class="txt" id="waveTxt">波次 0/${b.total}</div></div>
    <div class="iconRound" onclick="toggleSpeed()">${img(U+'ui-btn-icon.png')}<b id="speedTxt">×1</b></div>
    <div class="iconRound" onclick="pauseBattle()">${img(U+'ui-btn-icon.png')}<b>❚❚</b></div></div>
   <div id="bannerBox"></div>
   <div class="expTop"><span class="expLv" id="expLv">Lv.1</span><div class="expTrack"><div class="expFill" id="expFill"></div><span class="expTxt" id="expTxt">经验 0%</span></div></div>
   <div class="defBottom">
    <div class="defMeta"><span class="defName">粮仓耐久</span><span class="defVal" id="defTxt">♥ 8500</span></div>
    <div class="defTrack"><div class="defFill" id="defFill"></div></div>
   </div>
   ${b.cats.map((c,i)=>`<div class="ultBtn ultMini" id="ult${i}" style="left:${c.x+66}px;top:${c.y-98}px" onclick="castUlt(${i})">
     <div class="ring" style="--rc:${{fire:'#ff8a2a',ice:'#5ac8ff',bolt:'#b45aff',paw:'#ffd23e'}[c.c.elem]||'#ffd23e'}"></div>${img(A+'avatars/avatar-'+c.id+'.png')}<span class="ultPct" id="ultPct${i}">0%</span><b>${c.c.ult}!</b></div>`).join('')}
   <div id="tapHint" style="position:absolute;left:50%;transform:translateX(-50%);bottom:440px;z-index:19;background:rgba(11,34,51,.85);border:2px solid rgba(255,220,130,.9);border-radius:16px;padding:3px 22px;font-weight:900;color:#fff3dc;font-size:23px;white-space:nowrap">👆 点击敌人集火 · 猫爪拍击就绪</div>
   <div id="choiceBox"></div><div id="pauseBox"></div>`);
  const cv=$('#battleCanvas');
  cv.addEventListener('pointerdown',e=>{const r=cv.getBoundingClientRect();
   tapBattle((e.clientX-r.left)/r.width*750,(e.clientY-r.top)/r.height*VIEW_H)});
 },
 updateHud(b){const wf=$('#waveFill');if(!wf)return;
  if(b.endless){const e=b.endless;
   wf.style.width=Math.min(100,e.waveKills/Math.max(1,e.waveTotal)*100)+'%';
   $('#waveTxt').textContent=`第${e.wave}波 积分${endlessLiveScore().toLocaleString()}${e.scored?'':'·练习'}`;
  }else{
  wf.style.width=(b.kills/b.total*100)+'%';$('#waveTxt').textContent=`已击退 ${b.kills}/${b.total}`;}
  $('#defFill').style.width=(b.def/b.defMax*100)+'%';
  $('#defTxt').textContent='♥ '+Math.ceil(b.def).toLocaleString();
  $('#expFill').style.width=(b.exp/b.expNeed*100)+'%';$('#expLv').textContent='Lv.'+b.lv;$('#expTxt').textContent='经验 '+Math.floor(b.exp/b.expNeed*100)+'%';
  const th=$('#tapHint');const boss=b.rats.find(r=>r.type==='boss');
  if(th)th.textContent=boss&&boss.y<spawnY()+10?'⚠ 鼠王接近中':b.focus&&b.focus.hp>0?'🎯 集火中：标记鼠受伤+25%':b.pawCd>0?'👆 点击敌人集火 · 猫爪拍击冷却 '+Math.ceil(b.pawCd)+'秒':'👆 点击敌人集火 · 猫爪拍击就绪';
  b.cats.forEach((c,i)=>{const u=$('#ult'+i);if(!u)return;u.style.setProperty('--p',c.ult);
   u.classList.toggle('ready',c.ult>=100);const up=$('#ultPct'+i);if(up)up.textContent=c.ult>=100?'⚡':Math.min(100,Math.floor(c.ult))+'%';u.querySelector('b').textContent=c.c.ult+'!'})},
 banner(txt){const box=$('#bannerBox');if(!box)return;
  box.innerHTML=`<div class="banner">${img(U+'ui-ribbon-banner.png')}<span>${txt}</span></div>`;
  setTimeout(()=>{if(box)box.innerHTML=''},1500)},
 showChoice(b){b.paused=true;SFX.choice();const pool=SKILLS.filter(s=>(b.stacks[s.id]||0)<(s.max||3)); // 层数上限（多重2/极寒1/其余3），禁止分裂穿透无限叠加卡死
  const rng=b.endless?b.endless.rng:Math.random;
  const pickFrom=arr=>arr[Math.floor(rng()*arr.length)];
  const topTag=Object.entries(b.stacks).sort((x,y)=>y[1]-x[1])[0];
  let picks=[];const related=topTag?pool.filter(s=>s.tag===SKILLS.find(k=>k.id===topTag[0])?.tag):[];
  if(related.length)picks.push(pickFrom(related));
  while(picks.length<3){const s=pickFrom(pool);if(!picks.includes(s))picks.push(s)}
  // 无尽后期技能池叠满后进入极限强化（递减攻击加成，追不上鼠血增长）
  if(b.endless&&Object.values(b.stacks).reduce((a,v)=>a+v,0)>=24)
   picks[2]={id:'limit',name:'极限强化',elem:'fire',icon:'icon-elem-fire',tag:'极限',
    desc:'全队攻击 +'+Math.max(2,6-(b.endless.limitCount||0)*0.5)+'%',apply:m=>{}};
  $('#choiceBox').innerHTML=`<div class="modal" style="background:rgba(6,22,34,.62)"><div style="text-align:center;width:724px;margin:0 auto">
   <div class="title" style="font-size:48px">选择强化</div>
   <div class="creamPanel" style="display:inline-block;padding:8px 30px;font-weight:900;color:#fff3dc;font-size:24px;margin:8px 0 18px">当前流派 ${Object.entries(b.stacks).map(([k,v])=>SKILLS.find(s=>s.id===k).tag+' '+v).join(' · ')||'尚未成型'}</div>
   <div style="display:flex;gap:14px;justify-content:center">${picks.map((s,i)=>`
    <div class="skillCard"  onclick="pickSkill('${s.id}')">
     ${img(U+'ui-card-frame.png','frame')}<span class="tag">${s.tag}</span>
     ${img(A+'ui2/skills/'+(s.id==='limit'?'ult':s.id)+'.png','icon')}<h3>${s.name}</h3><p>${s.desc}</p>
     <div class="stack">已持有 ${Array.from({length:s.max||3},(_,i)=>`<span class="dot ${(b.stacks[s.id]||0)>i?'on':''}"></span>`).join('')}<span>${b.stacks[s.id]||0}/${s.max||3}</span></div></div>`).join('')}</div>
   <div style="margin-top:24px">${b.refresh>0?btn('↻ 免费刷新 '+b.refresh,'btn-secondary','refreshChoice()','style="width:400px;height:84px;font-size:30px"')
    :b.endless&&b.endless.scored?btn('排名挑战不可钻石刷新','btn-secondary',"toast('排名挑战禁用钻石刷新')",'style="width:440px;height:84px;font-size:30px"')
    :btn('↻ 刷新 '+priceIcon('icon-res-gem',3,S.gem,30),'btn-secondary','refreshChoiceGem()','style="width:360px;height:84px;font-size:30px"')}</div>
  </div></div>`},
 showRevive(b){$('#pauseBox').innerHTML=`<div class="modal" style="background:rgba(6,22,34,.62)"><div class="creamPanel" style="padding:38px 48px;width:600px;text-align:center">
   ${img(A+'icons/icon-res-heart.png','','width:130px;height:130px;object-fit:contain;filter:drop-shadow(0 0 24px rgba(255,90,90,.8))')}
   <div class="title" style="font-size:46px;color:#ffd76a;text-shadow:none">防线失守！</div>
   <div style="font-weight:800;color:#ffd76a;font-size:26px;margin:10px 0 22px">击退 ${b.kills}/${b.total} · ♥ 50%</div>
   <div style="display:grid;gap:16px">${btn('复活继续 '+priceIcon('icon-res-gem',10,S.gem,32),'btn-primary','reviveBattle()')}
   ${btn('放弃本局','btn-secondary','giveUpBattle()')}</div></div></div>`},
 showResult(r){showResult(r)},
 showEndlessResult(r){showEndlessResult(r)},
};
function pickSkill(id){SFX.pick();
 if(id==='limit'){B.stacks.limit=(B.stacks.limit||0)+1;
  B.mods.atk*=1+Math.max(.02,.06-(B.endless.limitCount||0)*.005);B.endless.limitCount=(B.endless.limitCount||0)+1}
 else applySkill(SKILLS.find(s=>s.id===id));
 $('#choiceBox').innerHTML='';
 if(B.endless&&B.endless.pendingChoices>0){B.endless.pendingChoices--;BattleUI.showChoice(B);return}
 B.paused=false;B.last=performance.now()}
function refreshChoice(){if(B.refresh<=0){toast('免费刷新用完了，可用 3 钻石刷新');return}B.refresh--;SFX.click();BattleUI.showChoice(B)}
function refreshChoiceGem(){if(B.endless&&B.endless.scored){toast('排名挑战禁用钻石刷新');return}if(S.gem<3){toast('钻石不足，刷新需要 3 钻石');return}S.gem-=3;save();SFX.click();BattleUI.showChoice(B);toast('钻石 -3，强化已刷新')}
function toggleSpeed(){B.speed=B.speed>=4?1:B.speed*2;$('#speedTxt').textContent='×'+B.speed;SFX.click()}
function pauseBattle(){B.paused=true;$('#pauseBox').innerHTML=`<div class="modal"><div class="creamPanel" style="padding:44px 54px;text-align:center">
 <div class="title" style="font-size:40px;color:#ffd76a;text-shadow:none">暂停</div>
 <div style="display:grid;gap:18px;margin-top:26px">${btn('继续战斗','btn-primary','resumeBattle()')}
 ${B.endless?btn('撤退结算（保留防线加分）','btn-secondary','retreatEndless()'):''}
 ${btn(B.endless?'放弃本局回主界面':'撤退回主界面','btn-secondary','quitBattle()')}</div></div></div>`}
function resumeBattle(){$('#pauseBox').innerHTML='';B.paused=false;B.last=performance.now()}
function quitBattle(){B.over=true;cancelAnimationFrame(B.raf);showHome()}
function reviveBattle(){if(S.gem<10){toast('钻石不足，复活继续需要 10 钻石');return}
 S.gem-=10;save();B.revived=true;B.def=Math.round(B.defMax*.5);B.paused=false;B.last=performance.now();
 $('#pauseBox').innerHTML='';SFX.level();B.ui.banner('复活继续！粮仓耐久恢复50%');toast('钻石 -10，继续守仓！')}
function giveUpBattle(){$('#pauseBox').innerHTML='';B.paused=false;endBattle(false)}
/* ---------- 结算共享组件（C极简条内爆发，2027-01-02用户选定） ----------
   经验灌注0.9s→升级条变金/绿环脉冲/徽章翻牌/Lv印章+角色绿箭头徽章依次弹→物资逐格弹出；
   人物/物品图标紧凑，物资7列小格固定高度滑动只显示实际获得，点面板跳过，按钮全程可点。
   关卡与无尽共用（§58同类统一），数值/掉落不变 */
let __resAnim=null;
const resEffGain=(d,needFn)=>{let g=-d.beforeExp;for(let lv=d.beforeLv;lv<d.lv;lv++)g+=needFn(lv);return Math.max(0,g+d.exp)};
function resExpData(d,needFn,maxLv){d=d||{gain:0,ups:0,beforeLv:1,beforeExp:0,lv:1,exp:0};
 const o={gain:d.gain||0,ups:d.ups||0,beforeLv:d.beforeLv??d.lv,beforeExp:d.beforeExp??d.exp,lv:d.lv,exp:d.exp,needFn,maxLv:!!maxLv};
 o.eff=resEffGain(o,needFn);return o}
function resExpAt(d,frac){let lv=d.beforeLv,e=d.beforeExp+d.eff*Math.min(1,Math.max(0,frac));
 while(lv<d.lv&&e>=d.needFn(lv)){e-=d.needFn(lv);lv++}
 if(lv>=d.lv){lv=d.lv;e=Math.min(e,d.exp);if(d.maxLv&&d.exp===0)e=0}
 const need=(d.maxLv&&lv>=PLAYER_MAX_LV)?0:d.needFn(lv);
 return{lv,exp:e,need,pct:need?Math.min(100,e/need*100):100}}
const resItemIcon={fish:'icons/icon-res-fish.png',coin:'icons/icon-res-coin.png',ticket:'icons/icon-res-ticket.png',gem:'icons/icon-res-gem.png',expBooks:'ui2/items/exp-book.png',frag:'icons/icon-elem-paw.png'};
function resRewardItems(obj){return Object.entries(obj||{}).filter(([,v])=>v>0).map(([k,v])=>({icon:A+(resItemIcon[k]||'icons/icon-ui-star.png'),num:v,title:(RES_META[k]||[k])[0]}))}
function resDropItems(drops,gemDrops){const items=[];
 (drops||[]).forEach(d=>items.push({icon:A+'equip/equip-'+d.slot+'.png',tier:equipTierLabel(d),color:Q_COLOR[d.q],title:equipTierLabel(d)+equipQualityLabel(d)+'·'+equipName(d)}));
 (gemDrops||[]).forEach(g=>items.push({icon:gemIcon(g.type,g.lv),num:g.lv,color:GEM_DEFS[g.type].color,title:GEM_DEFS[g.type].stat+g.lv+'级'}));
 return items}
function resBandHtml(label,obj){const its=resRewardItems(obj);if(!its.length)return'';
 return `<div class="resBand"><span>${label}</span>${its.map(i=>`<span class="bi" title="${i.title}">${img(i.icon)}${i.num}</span>`).join('')}</div>`}
function resultPanelHtml(o){
 const p=resExpData(o.playerExp,playerNeed,true);
 const cats=(o.ups||[]).map(u=>({id:u.id,...resExpData(u,expNeedLv,false)}));
 __resAnim={player:p,cats,done:false,sfxDone:false};
 const p0=resExpAt(p,0);
 const catCells=cats.map((c,i)=>{const s0=resExpAt(c,0);return `<div class="resCatCell" data-rescat="${i}">
   <div class="lab"><span class="lv" data-lv>Lv.${s0.lv}</span><span class="g">+${c.gain}</span></div>
   <div class="pill">${img(A+'avatars/avatar-'+c.id+'.png','ava')}
   <div class="resBar" data-bar><i data-fill style="width:${s0.pct}%"></i></div>
   ${c.ups?`<span class="resUpBadge">${powerArrowSvg(true,15)}</span>`:''}</div></div>`}).join('');
 const cells=(o.items||[]).map((it,i)=>`<div class="resCell" style="--d:${900+i*80}ms;${it.color?'border-color:'+it.color:''}" title="${it.title||''}">
   ${it.tier?`<span class="tier">${it.tier}</span>`:''}${img(it.icon,'it')}${it.num!=null?`<b>${it.num}</b>`:''}</div>`).join('');
 return `<div class="resPanel" id="resPanel">
  <div class="resMeta">${o.metaHtml||''}</div>
  <div class="resPexp" data-resplayer style="${p.ups?'margin-top:52px':''}">
   ${p.ups?`<span class="resStamp" data-stamp>Lv.${p.beforeLv} ${powerArrowSvg(true,24)} Lv.${p.lv}</span>`:''}
   <div class="resPava"><span class="resPulseRing2"></span><span class="resPulseRing"></span>${img(A+'avatars/avatar-daju.png')}<div class="resLvBadge" data-badge>${p0.lv}</div></div>
   <div class="resBarBox"><div class="resBarLabel"><span data-lv>Lv.${p0.lv}</span><span class="gain">+${p.gain}</span><span data-expnum>${p0.need?Math.floor(p0.exp)+'/'+p0.need:'MAX'}</span></div>
   <div class="resBar" data-bar><i data-fill style="width:${p0.pct}%"></i></div></div></div>
  <div class="resCatExp">${catCells}</div>
  <div class="resDivider"></div>
  <div class="resScrollWrap" id="resScrollWrap"><div class="resScroll" id="resScroll"><div class="resGrid">${cells}</div></div>
   <div class="resFadeBot"></div><div class="resScrollHint" id="resScrollHint">${(o.items||[]).length}件 · 上滑</div></div>
  <div class="resFoot">${o.footerHtml||''}</div></div>`}
function animateResultPanel(){const panel=document.querySelector('#resPanel');if(!panel||!__resAnim)return;
 const A2=__resAnim,sc=document.querySelector('#resScroll'),wrap=document.querySelector('#resScrollWrap');
 const checkMore=()=>{if(sc&&wrap)wrap.classList.toggle('more',sc.scrollHeight>sc.clientHeight+4&&sc.scrollTop+sc.clientHeight<sc.scrollHeight-4)};
 if(sc)sc.addEventListener('scroll',checkMore);requestAnimationFrame(checkMore);
 const apply=(root,d,frac)=>{if(!root)return;const s=resExpAt(d,frac);
  const fill=root.querySelector('[data-fill]');if(fill)fill.style.width=s.pct+'%';
  const badge=root.querySelector('[data-badge]');if(badge)badge.textContent=s.lv;
  const lv=root.querySelector('[data-lv]');if(lv)lv.textContent='Lv.'+s.lv;
  const num=root.querySelector('[data-expnum]');if(num)num.textContent=s.need?Math.floor(s.exp)+'/'+s.need:'MAX';
  if(d.ups&&frac>=1){root.classList.add('upped');const bar=root.querySelector('[data-bar]');if(bar)bar.classList.add('gold')}};
 const proot=panel.querySelector('[data-resplayer]');
 const croots=[...panel.querySelectorAll('[data-rescat]')];
 const finish=()=>{if(A2.done)return;A2.done=true;panel.classList.add('done');
  apply(proot,A2.player,1);croots.forEach((r,i)=>apply(r,A2.cats[i],1));
  const st=panel.querySelector('[data-stamp]');if(st)st.classList.add('show');
  panel.querySelectorAll('.resUpBadge').forEach(b=>b.classList.add('show'))};
 panel.addEventListener('pointerdown',e=>{if(!e.target.closest('.resScroll'))finish()});
 const t0=performance.now(),DUR=900;
 const step=now=>{if(A2.done||!document.body.contains(panel))return;
  const t=Math.min(1,(now-t0)/DUR),ease=1-Math.pow(1-t,3);
  apply(proot,A2.player,ease);croots.forEach((r,i)=>apply(r,A2.cats[i],ease));
  if(t<1)requestAnimationFrame(step);
  else{ // C极简：印章先弹，角色绿箭头徽章依次弹，物资CSS逐格弹出
   const st=panel.querySelector('[data-stamp]');if(st)st.classList.add('show');
   if((A2.player.ups||A2.cats.some(c=>c.ups))&&!A2.sfxDone){A2.sfxDone=true;try{SFX.level()}catch(e){}}
   panel.querySelectorAll('.resUpBadge').forEach((b,i)=>setTimeout(()=>{if(document.body.contains(b))b.classList.add('show')},150+i*160));
   const n=panel.querySelectorAll('.resCell').length;
   setTimeout(()=>{if(document.body.contains(panel))panel.classList.add('done')},120+n*80+450)}};
 requestAnimationFrame(step)}
/* ---------- 结算 ---------- */
function showResult(r){const chests=['item-chest-blue','item-chest-purple','item-chest-red'];
 const labels=['成功通关','半血通关','完美通关'];
 const items=[...resRewardItems(r.rewards),
  ...(r.books?[{icon:A+'ui2/items/exp-book.png',num:r.books,title:'经验书'}]:[]),
  ...resDropItems(r.drops,r.gemDrops),
  ...(r.gift?[{icon:A+ITEMS[r.gift].icon,num:1,color:'#e8a00c',title:ITEMS[r.gift].name}]:[])];
 let foot=resBandHtml('首通',r.firstClear);
 if(r.dropNotes&&r.dropNotes.length)foot+=`<div class="resBand" style="color:#ff9a8a">${r.dropNotes.join(' ')}</div>`;
 if(r.win&&r.level.n===1&&r.firstClear)foot+=`<div class="resBand">新解锁 签到 · 背包</div>`;
 if(r.win&&r.level.n===2&&r.firstClear)foot+=`<div class="resBand">新解锁 任务</div>`;
 if(!r.win)foot+=stuckGuideHtml(r.level);
 else if(r.level.n<MAX_LEVEL){const nx=LEVELS.find(l=>l.n===r.level.n+1);
  if(nx)foot+=(levelPlayerLocked(nx.n)||teamPower()<nx.rec)?stuckGuideHtml(nx)
   :`<div class="resPower ok">${lvLabel(nx.n)} 🔥 ${teamPower()}/${nx.rec} ✓</div>`}
 screen(`${img(A+'bg/bg-home-2x.webp','bgimg')}
  <div style="position:absolute;inset:0;background:linear-gradient(rgba(10,30,48,.28),rgba(6,22,36,.58))"></div>
  <div class="resWrap">
   <div class="title" style="font-size:56px;position:relative">${r.timeoutWin?'超时险胜':r.win?labels[r.tier-1]:'防线失守'}</div>
   <div class="resCats">${S.lineup.map(id=>img(A+'cats/cat-'+id+'.png')).join('')}</div>
   ${r.win?`<div class="resChests">${chests.map((c,i)=>`
     <div style="opacity:${i<r.tier?1:.45}">${img(A+'items/'+c+'.png')}${labels[i]}${i<r.tier?' ✓':''}</div>`).join('')}</div>
   <div class="resStars">本局 <b>${'★'.repeat(r.tier)}</b><span class="dim">${'★'.repeat(3-r.tier)}</span> · 最佳 <b>${'★'.repeat(r.bestStar||r.tier)}</b><span class="dim">${'★'.repeat(3-(r.bestStar||r.tier))}</span>${r.isNewBest?' <span style="background:#e83a2a;border:2px solid #fff;border-radius:12px;padding:1px 14px;font-size:21px">新纪录！</span>':''}</div>`:''}
   ${resultPanelHtml({playerExp:r.playerExp,ups:r.ups,items,footerHtml:foot,
    metaHtml:`<span>${img(A+'icons/icon-elem-paw.png')}${r.kills}${r.win?'':'/'+r.total}</span><span>⏱ ${Math.floor(r.time/60)}:${String(Math.floor(r.time%60)).padStart(2,'0')}</span>${r.timeoutWin?'<span>70%</span>':''}`})}
   <div class="resBtns">
    ${btn(arrowSvg('left',22)+' 返回','btn-secondary','showHome()','style="width:170px;font-size:22px"')}
    ${btn('再来一局','btn-secondary',`replayLevel(${r.level.n})`,'style="width:220px;font-size:28px"')}
    ${r.win&&r.level.n<MAX_LEVEL?btn('下一关 '+arrowSvg('right',26),'btn-primary',`nextLevel(${r.level.n})`,'style="width:252px;font-size:32px"')
      :r.win?btn('已通关全部','btn-primary','showHome()','style="width:252px;font-size:32px"')
      :btn('去穿装备','btn-primary',"showChar(S.lineup[0])",'style="width:252px;font-size:32px"')}
   </div>
  </div>`);
 animateResultPanel();
}
function replayLevel(n){S.selLevel=n;save();enterBattle()}
function nextLevel(n){S.selLevel=Math.min(MAX_LEVEL,n+1);viewChapter=chapterOf(S.selLevel);viewMap=mapOf(S.selLevel);save();
 if(levelPlayerLocked(S.selLevel)){toast('🔒 等级不足 Lv.'+playerLv()+'/'+S.selLevel);showHome();return}
 enterBattle()}
/* ---------- 招募 ---------- */
function showGacha(){if(!sysUnlocked('gacha')){lockedToast('gacha');return}screen(`${img(A+'bg/bg2-gacha.webp','bgimg')}${resBar()}${backBtn('showHome()')}
 <div style="position:relative;text-align:center;padding-top:104px">
  <div class="title" style="font-size:56px">角色招募</div>
  <div style="position:relative;height:calc(486px + var(--extra,0px)*.38);margin-top:0">
   ${img(A+'ui2/items/portal.png','','position:absolute;left:50%;bottom:0;transform:translateX(-50%);width:520px;height:520px;object-fit:contain')}
   ${img(A+'cats/cat-daju.png','','position:absolute;left:36px;bottom:150px;width:230px;height:230px;object-fit:contain')}
   ${img(A+'cats/cat-tuantuan.png','','position:absolute;left:260px;bottom:230px;width:230px;height:230px;object-fit:contain')}
   ${img(A+'cats/cat-yeying.png','','position:absolute;right:36px;bottom:150px;width:230px;height:230px;object-fit:contain')}
  </div>
  <div class="creamPanel" style="margin:0 60px;padding:16px;font-weight:800;color:#fff3dc;font-size:26px;line-height:1.6">
   <span style="color:#d48800">SSR 3%</span> · <span style="color:#8a3ffc">SR 18%</span> · <span style="color:#2f80ed">R 79%</span><br>
   <span style="font-size:23px;color:#ffd76a">十连 SR+ · SSR ${Math.max(0,30-S.sinceSSR)}</span>
   <div class="barWrap" style="height:30px;margin-top:8px">${img(U+'ui-bar-wave.png','frame')}<div class="fill" style="background:linear-gradient(#ff9ad8,#e83a9a);width:${S.sinceSSR/30*100}%"></div><div class="txt" style="font-size:20px">保底 ${S.sinceSSR}/30</div></div>
  </div>
  <div style="display:flex;gap:24px;justify-content:center;margin-top:22px">
   ${btn('招募 '+priceIcon('icon-res-ticket',1,S.ticket,32),'btn-secondary','doGacha(1)','style="width:260px"')}
   ${btn('招募10次 '+priceIcon('icon-res-ticket',10,S.ticket,32),'btn-primary','doGacha(10)','style="width:400px"')}
  </div>
  <div style="display:flex;gap:24px;justify-content:center;margin-top:12px">${btn('📖 角色图鉴','btn-secondary','showAtlas()','style="width:300px"')}</div>
 </div><div id="gachaBox"></div>`)}

/* 角色图鉴（招募页入口）：全部角色，未拥有剪影；阵容页只显示已拥有 */
function showAtlas(sel){const owned=CATS.filter(c=>S.cats[c.id].owned).length;const id=sel||CATS[0].id,c=catById(id),st=S.cats[id];
 screen(`${img(A+'bg/bg2-gacha.webp','bgimg')}${resBar()}
 ${backBtn('showGacha()')}
 <div style="position:relative;text-align:center;padding-top:104px"><div class="title" style="font-size:56px">角色图鉴</div>
 <div style="font-weight:900;color:#ffd76a;font-size:26px">已收集 ${owned}/${CATS.length}</div></div>
 <div class="creamPanel" style="margin:16px 30px 0;padding:16px 22px;display:flex;gap:18px;align-items:center">
  ${img(A+'portraits/portrait-'+id+'.png','','width:170px;height:220px;object-fit:contain;'+(st.owned?'':'filter:brightness(0) opacity(.55)'))}
  <div style="flex:1;font-weight:900;color:#fff3dc;font-size:27px;line-height:1.55">
   ${st.owned?c.name:'???'} <span style="color:#ffb400">${c.rarity} · ${c.role}</span><br>
   <span style="font-size:24px;color:#ffd76a">${c.desc}</span><br>
   <span style="font-size:24px">大招：${c.ult}</span><br>
   <span style="font-size:24px;color:${st.owned?'#7ee787':'#ff9a8a'}">${st.owned?('Lv.'+st.lv+' '+'★'.repeat(st.star)):'未拥有'}</span>
  </div></div>
 <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin:18px 30px 0;justify-items:center">
  ${CATS.map(x=>catCard(x.id,158,150,{role:1,sel:x.id===id,onclick:`showAtlas('${x.id}')`})).join('')}</div>
 <div style="position:absolute;bottom:calc(14px + var(--sab,0px));left:0;right:0;text-align:center">${btn('回招募','btn-primary','showGacha()')}</div>`)}
/* 招募抽卡特效（定版分镜）：传送门蓄能→光柱(颜色=最高品质)→卡牌翻转揭晓→结果；点击跳过。纯表现，概率/保底/结果计算不变 */
function gachaFx(n,got,done){
 const rank={R:1,SR:2,SSR:3},best=got.reduce((a,g)=>rank[g.c.rarity]>rank[a]?g.c.rarity:a,'R');
 const col={R:'#3AA0FF',SR:'#B45CFF',SSR:'#FFC233'}[best];
 const box=$('#gachaBox');let finished=false;
 const finish=()=>{if(finished)return;finished=true;done()};
 box.innerHTML=`<div class="modal gachaFx" onclick="this.dataset.skip=1" style="background:rgba(6,22,34,.88)">
  <div class="fxStage">
   <div class="fxPillar" style="background:linear-gradient(180deg,transparent,${col},#fff,${col},transparent);box-shadow:0 0 90px 34px ${col}"></div>
   ${img(A+'ui2/items/portal.png','fxPortal')}
   <div class="fxCards">${got.map((g,i)=>`<div class="fxCard" style="animation-delay:${.55+i*.16}s;border-color:${{R:'#3AA0FF',SR:'#B45CFF',SSR:'#FFC233'}[g.c.rarity]};box-shadow:0 0 26px ${{R:'#3AA0FF',SR:'#B45CFF',SSR:'#FFC233'}[g.c.rarity]}">${img(A+'avatars/avatar-'+g.c.id+'.png')}<b>${g.c.rarity}</b></div>`).join('')}</div>
   <div class="fxTip">${best==='SSR'?'✨ SSR 降临！':best==='SR'?'SR 出现！':'招募中…'} · 点击跳过</div>
  </div></div>`;
 const t0=Date.now();const iv=setInterval(()=>{const m=box.querySelector('.gachaFx');
  if(!m||m.dataset.skip||Date.now()-t0>(n===1?1900:2600)){clearInterval(iv);finish()}},90);
}
function doGacha(n){const cost=n;if(S.ticket<cost){toast('招募券不足，通关关卡可获得');return}
 S.ticket-=cost;trackStat('gacha',n);const got=[],powerBefore=teamPower();let joined=[];
 for(let i=0;i<n;i++){let r=Math.random()*100,rarity;
  if(S.sinceSSR>=29)rarity='SSR';else if(n===10&&i===9&&!got.some(g=>g.c.rarity!=='R'))rarity='SR';
  else rarity=r<3?'SSR':r<21?'SR':'R';
  const pool=CATS.filter(c=>c.rarity===rarity),c=pool[ri(0,pool.length-1)];
  S.sinceSSR=rarity==='SSR'?0:S.sinceSSR+1;
  const st=S.cats[c.id];let dup=false,join=false;
  if(st.owned){st.dupe=(st.dupe||0)+1;dup=true}
  else{st.owned=true;st.lv=1;st.exp=0;st.star=1;st.dupe=0;
   if(S.lineup.length<3&&!S.lineup.includes(c.id)){S.lineup.push(c.id);join=true;joined.push(c)}} // P0：新角色自动上阵空位，爽点不断裂
  got.push({c,dup,join})}
 save();SFX.gacha();
 const powerAfter=teamPower();
 gachaFx(n,got,()=>{
 $('#gachaBox').innerHTML=`<div class="modal"><div class="creamPanel" style="padding:44px 40px;width:680px;text-align:center">
  <div class="title" style="font-size:44px">招募结果</div>
  ${joined.length?`<div style="display:inline-block;background:linear-gradient(#8fd45a,#58b62e);border:3px solid #fff;border-radius:18px;padding:4px 26px;font-weight:900;color:#fff;font-size:26px;margin-top:10px;box-shadow:0 0 18px rgba(120,230,90,.8)">🔥 ${powerAfter} ${powerDiffHtml(powerBefore,powerAfter,28)}</div>`:''}
  <div style="display:grid;grid-template-columns:repeat(${n===1?1:5},1fr);gap:12px;margin:24px 0;justify-items:center">
  ${got.map(({c,dup,join})=>`<div style="text-align:center;width:${n===1?210:104}px">${catCard(c.id,n===1?210:104,n===1?232:118,{role:1,dupe:false})}
   <div style="font-weight:900;font-size:${n===1?22:19}px;white-space:nowrap;color:${dup?'#d48800':'#2e8b1f'}">${dup?(n===1?'重复 · 本体+1':'重复<br>本体+1'):join?(n===1?'✨ 新角色 Lv.1 · 已上阵':'✨ 新角色<br>已上阵'):(n===1?'✨ 新角色 Lv.1':'✨ 新角色<br>Lv.1')}</div></div>`).join('')}</div>
  
  ${btn(joined.length?'打下一关':'完成','btn-primary',joined.length?"document.querySelector('#gachaBox').innerHTML='';showHome()":"document.querySelector('#gachaBox').innerHTML='';showGacha()")}
 </div></div>`})}
/* ---------- 角色详情 ---------- */
function showDetail(id){S.selCat=id;const c=catById(id),st=S.cats[id],cost=120+st.lv*22,plan=upgradePlan(id);
 const atk=Math.round(c.atk*(1+(st.lv-1)*.055)),hp=Math.round(c.hp*(1+(st.lv-1)*.05));
 screen(`${img(A+'bg/bg-home-2x.webp','bgimg')}${resBar()}
 ${backBtnTo('home')}
 <div style="position:relative;text-align:center;padding-top:104px">
  ${img(A+'decor/decor-wheat.png','','position:absolute;left:150px;top:92px;width:80px;transform:scaleX(-1)')}
  ${img(A+'decor/decor-wheat.png','','position:absolute;right:150px;top:92px;width:80px')}
  <div class="title" style="font-size:60px">${c.name} <span style="font-size:30px;background:#2f80ed;border-radius:14px;padding:4px 18px;vertical-align:middle">${c.rarity} · ${c.role}</span></div>
 </div>
 <div style="position:absolute;left:8px;bottom:352px;width:380px;text-align:center">
  ${img(A+'decor/decor-node-stump.png','','position:absolute;left:50%;bottom:-58px;transform:translateX(-50%);width:300px;z-index:-1')}${img(A+(isPremiumSkin(equippedSkin(id))?equippedSkin(id).img:'portraits/portrait-'+id+'.png'),'','width:420px;height:506px;object-fit:contain;position:relative;filter:drop-shadow(0 0 26px '+equippedSkin(id).fx.aura+')')}
  <div style="display:inline-block;background:rgba(107,61,16,.9);color:#fff3dc;font-weight:900;font-size:27px;border-radius:16px;padding:4px 30px;margin-top:-16px">${c.name} <span style="background:#2f80ed;border-radius:10px;padding:1px 14px">Lv.${st.lv}</span></div>
 </div>
 <div class="creamPanel" style="position:absolute;right:26px;top:calc(252px + var(--extra,0px)*.1);width:356px;padding:26px 30px">
  <div style="font-size:36px;color:#ffb400;text-shadow:1px 1px 0 #8a4b12;letter-spacing:6px">${'★'.repeat(st.star)}<span style="color:#d8c49a">${'★'.repeat(5-st.star)}</span></div>
  <div class="barWrap" style="height:32px;margin:10px 0 6px">${img(U+'ui-bar-exp.png','frame')}<div class="fill" style="background:linear-gradient(#9dff6a,#3d9b1f);width:${Math.min(100,(st.exp||0)/expNeedLv(st.lv)*100)}%"></div><div class="txt" style="font-size:20px">Lv.${st.lv}/${catLvCap(id)} · 经验 ${st.exp||0}/${expNeedLv(st.lv)}</div></div>
  <div class="statRow">${img(A+'icons/icon-elem-fire.png')}攻击<span class="v">${atk}</span><span class="up">+${Math.round(atk*.055)}${powerArrowSvg(true,20)}</span></div>
  <div class="statRow">${img(A+'icons/icon-res-heart.png')}生命<span class="v">${hp}</span><span class="up">+${Math.round(hp*.05)}${powerArrowSvg(true,20)}</span></div>
  <div class="statRow">${img(A+'icons/icon-elem-bolt.png')}攻速<span class="v">${c.spd.toFixed(1)}</span><span class="up">+0.1${powerArrowSvg(true,20)}</span></div>
  <div class="statRow" style="border:none">${img(A+'icons/icon-elem-poison.png')}暴击<span class="v">${c.crit}%</span><span class="up">+2%${powerArrowSvg(true,20)}</span></div>
  <div style="font-weight:800;color:#ffd76a;font-size:24px;line-height:1.5">大招【${c.ult}】${c.desc}<br><span style="display:inline-flex;align-items:center;gap:18px">${img(A+'avatars/avatar-'+id+'.png','','width:38px;height:38px;border-radius:50%;object-fit:cover')} ${st.dupe||0} ${img(A+'icons/icon-elem-paw.png','','width:38px;height:38px;object-fit:contain')} ${S.frag||0}</span></div>
  <div style="display:flex;gap:12px;margin-top:12px">
   <div class="miniBtn gold" style="flex:1;text-align:center;box-sizing:border-box;position:relative" onclick="showStarUp('${id}')">⭐ 升星${actDotHtml(charAction(id).star)}</div>
   <div class="miniBtn" style="flex:1;text-align:center;box-sizing:border-box" onclick="showDecompose()">♻ 分解</div>
  </div>
 </div>
 <div class="woodPanel" style="bottom:14px;padding:18px 26px;text-align:center">
  <div style="margin-bottom:10px">${powerBadgeHtml(teamPower())}</div>
  <div style="display:flex;gap:18px;justify-content:center;margin-bottom:12px">
   ${btn('属性','btn-secondary',"toast('属性面板')",'style="width:150px"')}${btn('技能','btn-secondary',`toast('大招：${c.ult}')`,'style="width:150px"')}${btn('装备','btn-secondary',`backCtx='detail';showChar('${id}')`,'style="width:150px"')}${btn('✨ 皮肤','btn-primary',`backCtx='detail';showSkins('${id}')`,'style="width:170px;height:76px;font-size:28px;letter-spacing:0;white-space:nowrap"')}</div>
  <div style="display:flex;align-items:center;justify-content:center;gap:26px;color:#fff3dc;font-weight:900;font-size:27px;margin-bottom:12px">
   ${plan.cap?`<span style="color:#ffd76a">已达上限 Lv.${st.lv}</span>`:spendIcon('icon-ui-star',plan.books,S.expBooks||0)+spendIcon('icon-res-coin',plan.fee,S.coin)}
   ${plan.noBook?`<span class="miniBtn gold" style="white-space:nowrap" onclick="backCtx='detail';showShop('item')">去商城购买</span>`:''}
  </div>
  <div style="display:flex;justify-content:center">
   ${btn('一键升级','btn-primary','oneClickUpgrade()')}
  </div>
 </div>`)}
/* 一键升级计划：用完所需资源——经验书用到等级上限/书用完为止，
   金币不够支付下一级升级费时停在该级之前，不浪费经验书 */
function upgradePlan(id){const st=S.cats[id],cap=catLvCap(id),avail=S.expBooks||0;
 if(!st||!st.owned||st.lv>=cap)return{books:0,fee:0,needBooks:0,needFee:0,lv:st?st.lv:1,cap:true,noBook:false};
 let needBooks=0,needFee=0;{let lv=st.lv,exp=st.exp||0;
  while(lv<cap){needBooks++;exp+=50;
   while(lv<cap&&exp>=expNeedLv(lv)){needFee+=upgradeCoinCost(lv);exp-=expNeedLv(lv);lv++}}}
 let lv=st.lv,exp=st.exp||0,fee=0,books=0;
 while(books<avail&&lv<cap){
  let lv2=lv,exp2=exp+50,fee2=fee;
  while(lv2<cap&&exp2>=expNeedLv(lv2)){fee2+=upgradeCoinCost(lv2);exp2-=expNeedLv(lv2);lv2++}
  if(fee2>S.coin)break;
  books++;lv=lv2;exp=exp2;fee=fee2}
 return{books,fee,needBooks,needFee,lv,cap:false,noBook:avail<=0}}
function oneClickUpgrade(){const id=S.selCat,st=S.cats[id];
 if(!st.owned){toast('尚未招募该角色');return}
 if(st.lv>=catLvCap(id)){toast(playerLv()<=st.lv&&10+st.star*10>playerLv()?'人物 Lv.'+playerLv()+'，角色等级不能超过人物等级':'已达等级上限，升星解锁更高上限');return}
 if(!(S.expBooks>0)){toast('经验书不足，可去商城购买');backCtx='detail';showShop('item');return}
 const plan=upgradePlan(id);
 if(plan.books<=0){toast('金币不足，通关/任务可获得金币');return}
 const before=catPower(id);S.coin-=plan.fee;S.expBooks-=plan.books;gainCatExp(id,plan.books*50);save();SFX.level();showDetail(id);
 if(ups)powerToast(before,catPower(id));else toast(`经验 +${plan.books*50}（${st.exp}/${expNeedLv(st.lv)}）`)}
function doFishBook(){const r=fishExchangeBook();if(r.err){toast(r.err);return}
 SFX.gacha();showDetail(S.selCat);rewardToast({expBooks:1})}
function useExpBook(n){const st=S.cats[S.selCat];
 if(!st.owned){toast('尚未招募该角色');return}
 if(st.lv>=catLvCap(S.selCat)){toast(playerLv()<=st.lv&&10+st.star*10>playerLv()?'人物 Lv.'+playerLv()+'，角色等级不能超过人物等级':'已达等级上限，升星解锁更高上限');return}
 const use=Math.min(n,S.expBooks||0);
 if(use<=0){toast('经验书不足，挑战关卡/签到/任务可获得');return}
 // 金币升级费用：按将升到的每一级收费，先估算拦截
 let simLv=st.lv,simExp=(st.exp||0)+use*50,fee=0;const cap=catLvCap(S.selCat);
 while(simLv<cap&&simExp>=expNeedLv(simLv)){fee+=upgradeCoinCost(simLv);simExp-=expNeedLv(simLv);simLv++}
 if(S.coin<fee){toast(`金币不足：本次升级需 ${fee} 金币，当前 ${S.coin}（通关/任务获得）`);return}
 const before=catPower(S.selCat);S.coin-=fee;S.expBooks-=use;gainCatExp(S.selCat,use*50);save();SFX.level();showDetail(S.selCat);
 if(ups)powerToast(before,catPower(S.selCat));else toast(`经验 +${use*50}（${st.exp}/${expNeedLv(st.lv)}）`)}
function upgradeCat(){useExpBook(1)}
/* ---------- 背包（道具/礼包/整理） + 穿戴装备单独页（用户反馈8） ---------- */
let bagTab='all';
const BAG_TABS=[['all','全部'],['item','道具'],['gift','礼包'],['mat','材料'],['equip','装备'],['gem','宝石']];
function bagCells(){
 const cells=[];
 // 道具/材料（货币只在顶部货币栏显示，不进背包：鱼干/金币/招募券/钻石）
 cells.push({key:'expBooks',cat:'item',icon:A+'icons/icon-ui-star.png',name:'经验书',num:S.expBooks||0,
  desc:'+50经验',act:`showDetail(S.selCat)`,actLabel:'去使用'});
 cells.push({key:'frag',cat:'mat',icon:A+'icons/icon-elem-paw.png',name:'角色碎片',num:S.frag||0,
  desc:'',act:`showDecompose()`,actLabel:'去使用'});
 for(const id in ITEMS){const n=(S.items||{})[id]||0;if(n>0)
  cells.push({key:'gift:'+id,cat:'gift',icon:A+ITEMS[id].icon,name:ITEMS[id].name,num:n,desc:ITEMS[id].desc,
   act:`openGift('${id}')`,actLabel:'开启'})}
 // 装备（已穿戴到角色身上的不在背包显示，卸下后才回背包显示；穿戴跳单独页）
 [...S.bag].filter(it=>!equipOwner(it.uid)).forEach(it=>{
  cells.push({key:'equip:'+it.uid,uid:it.uid,slot:it.slot,cat:'equip',icon:A+'equip/equip-'+it.slot+'.png',q:it.q,
   name:equipName(it),num:equipTierLabel(it),
   desc:'<span style="color:'+Q_COLOR[it.q]+'">'+equipQualityLabel(it)+'</span>',
   act:`showChar('${S.selCat}')`,actLabel:'去装备'})});
 GEM_TYPES.forEach(t=>gemBag()[t].forEach((n,i)=>{if(n>0)
  cells.push({key:'gem:'+t+':'+(i+1),cat:'gem',icon:gemIcon(t,i+1),q:null,name:GEM_DEFS[t].stat+(i+1)+'级',num:n,desc:'',
   act:`showEnhance('${S.selCat}','claw','gem')`,actLabel:'镶嵌'})}));
 return cells}
/* 红点机制（§85）：两类——①新物品：数量超过已读基线亮NEW+入口红点，查看该分类后记基线消失（礼包未开本身不再常亮）；
   ②可提升：战力可提升装备绿箭头/可升级升星/可镶嵌合成宝石，处理完才消失。常态额度禁止红点（§84） */
function seenBag(){if(!S.seen||typeof S.seen!=='object')S.seen={bag:{}};if(!S.seen.bag)S.seen.bag={};return S.seen.bag}
function cellIsNew(c){const seen=seenBag(),n=c.cat==='equip'?1:(+c.num||0);
 if((seen[c.key]||0)>n)seen[c.key]=n; // 数量减少（使用/开启）同步基线，之后再获得仍算新
 return n>(seen[c.key]||0)}
function markCellsSeen(cells){const seen=seenBag();cells.forEach(c=>{seen[c.key]=Math.max(seen[c.key]||0,c.cat==='equip'?1:(+c.num||0))});save()}
function equipCellBetter(c){if(c.cat!=='equip')return false;const it=S.bag.find(b=>b.uid===c.uid);if(!it)return false;
 return S.lineup.some(cid=>{const cur=S.bag.find(b=>b.uid===catEquipOf(cid)[it.slot]);
  return equipScore(cid,it)>(cur?equipScore(cid,cur):0)})}
function gemSynthable(){return GEM_TYPES.some(t=>gemBag()[t].slice(0,5).some(n=>n>=4))}
function charAction(id){const st=S.cats[id];if(!st||!st.owned)return{any:false};
 const level=upgradePlan(id).lv>st.lv; // 经验书+金币真能升至少1级才算可升级
 const cost=st.star<5?STAR_COST[st.star]:null;
 const star=!!cost&&((st.dupe||0)>=cost.dupe||(S.frag||0)>=cost.frag);
 const equip=SLOTS.some(sl=>betterEquipExists(id,sl.id,S.bag.find(b=>b.uid===catEquipOf(id)[sl.id])));
 const sock=gemSockOf(id),gb=gemBag();
 const gem=SLOTS.some(sl=>{const g=sock[sl.id];
  return g?gb[g.type].some((n,i)=>n>0&&i+1>g.lv):GEM_TYPES.some(t=>gb[t].some(n=>n>0))});
 return{level,star,equip,gem,any:level||star||equip||gem}}
function bagDotAny(){return bagCells().some(c=>cellIsNew(c)||equipCellBetter(c))||gemSynthable()}
function charDotAny(){return CATS.some(c=>charAction(c.id).any)}
const actDotHtml=on=>on?'<span class="actDot"></span>':'';
function bagCellHtml(c,ctx){const qc=c.q?Q_COLOR[c.q]:'rgba(245,185,63,.45)';
 const isNew=c.isNew!=null?c.isNew:cellIsNew(c),better=equipCellBetter(c);
 return `<div class="bagCellS" style="border-color:${qc}" title="${c.name}" onclick="backCtx='${ctx}';${c.act}">
  ${c.cat==='equip'?`<span class="tier">${c.num}</span>`:''}
  ${isNew?'<span class="newBadge">NEW</span>':''}${better?`<span class="greenUp" style="top:${isNew?34:2}px">${powerArrowSvg(true,30)}</span>`:''}
  ${img(c.icon,'ic')}
  ${c.cat!=='equip'?`<span class="num">${c.num}</span>`:''}
  <div class="nm">${c.name}</div></div>`}
function bagTabDot(k,all){const cells=k==='all'?all:all.filter(c=>c.cat===k);
 return cells.some(c=>(c.isNew!=null&&k!=='all'?false:cellIsNew(c))||equipCellBetter(c))||(k==='gem'&&gemSynthable())||(k==='all'&&gemSynthable())}
function bagBigTabsHtml(cur,fn,all){return `<div class="bagBigTabs">${BAG_TABS.map(([k,label])=>`<div class="bt ${cur===k?'on':''}" style="position:relative" onclick="${fn(k)}">${label}${k==='all'?all.length:all.filter(c=>c.cat===k).length}${actDotHtml(bagTabDot(k,all))}</div>`).join('')}</div>`}
function showBag(tab){bagTab=tab||bagTab;
 const all=bagCells(),cells=bagTab==='all'?all:all.filter(c=>c.cat===bagTab);
 cells.forEach(c=>c.isNew=cellIsNew(c));markCellsSeen(cells); // 查看即已读：NEW保留本次展示，入口/页签红点随之消失（可提升绿箭头不消失）
 const owned=CATS.filter(c=>S.cats[c.id].owned);
 screen(`${img(A+'bg/bg-home-2x.webp','bgimg')}${resBar()}
 <div style="position:relative;text-align:center;padding-top:104px">
  ${img(A+'decor/decor-wheat.png','','position:absolute;left:170px;top:86px;width:76px;transform:scaleX(-1)')}
  ${img(A+'decor/decor-wheat.png','','position:absolute;right:170px;top:86px;width:76px')}
  <div class="title" style="font-size:56px">背包</div>
  <div style="display:inline-block;background:rgba(16,52,74,.94);border:2.5px solid rgba(245,185,63,.65);border-radius:16px;padding:2px 26px;font-weight:900;color:#ffd76a;font-size:25px">
   ${all.filter(c=>c.cat!=='equip').length} · 装备 ${all.filter(c=>c.cat==='equip').length}</div>
 </div>
 <div class="creamPanel" style="margin:16px 30px 0;padding:12px 18px">
  <div style="font-weight:900;color:#fff3dc;font-size:26px;margin-bottom:8px">🐾 装备栏</div>
  <div style="display:flex;gap:12px;overflow-x:auto;padding-bottom:4px">
   ${owned.map(c=>{const eq=catEquipOf(c.id),n=Object.keys(eq).length;
    return `<div style="text-align:center;flex:0 0 auto;cursor:pointer" onclick="backCtx='bag';showChar('${c.id}')">
     ${img(A+'avatars/avatar-'+c.id+'.png','','width:86px;height:86px;border-radius:50%;border:4px solid '+CLS[c.cls].color+';object-fit:cover')}
     <div style="font-weight:900;color:#fff3dc;font-size:22px">${c.name}</div>
     <div style="font-weight:800;color:${CLS[c.cls].color};font-size:20px">${CLS[c.cls].name} · 装备${n}/6</div></div>`}).join('')}
  </div>
 </div>
 <div style="display:flex;align-items:center;gap:14px;margin:16px 30px 0;position:relative;z-index:6">
  <span style="font-weight:900;color:#ffd76a;font-size:28px;flex:1">◆ 我的背包</span>
  ${bagTab==='gem'?'<span class="miniBtn gold" style="font-size:25px;padding:8px 22px;position:relative" onclick="doSynthGems()">一键合成${actDotHtml(gemSynthable())}</span>':''}
  <span class="miniBtn gold" style="font-size:25px;padding:8px 22px" onclick="doSortBag()">一键整理</span>
 </div>
 <div class="creamPanel" style="margin:14px 30px 0;padding:16px;max-height:calc(560px + var(--extra,0px)*.5);overflow-y:auto;overflow-x:hidden;touch-action:pan-y;overscroll-behavior:contain;box-sizing:border-box">
  ${cells.length?`<div class="bagGrid6">${cells.map(c=>bagCellHtml(c,'bag')).join('')}</div>`
  :`<div style="text-align:center;padding:50px 0;font-weight:900;color:#ffd76a;font-size:26px">暂无</div>`}
 </div>
 ${bagBigTabsHtml(bagTab,k=>`showBag('${k}')`,all)}
 <div id="giftBox"></div>${bottomNav('bag')}`)}
function doSortBag(stay){sortBag();SFX.click();if(!stay){showBag();toast('背包已整理')}}
function openGift(id){const r=useItem(id);
 if(r.err){toast(r.err);return}
 const msg=rewardGainHtml(r.reward);
 SFX.gacha();if(window.__scr==='char')showChar();else showBag();
 $('#giftBox').innerHTML=`<div class="modal"><div class="creamPanel" style="padding:40px 48px;width:600px;text-align:center">
  ${img(A+ITEMS[id].icon,'','width:190px;height:190px;object-fit:contain;filter:drop-shadow(0 0 30px rgba(255,210,62,.9))')}
  <div style="font-size:34px;font-weight:900;color:#ffd76a">${ITEMS[id].name} 开启！</div>
  <div class="rewardToast" style="font-size:32px;font-weight:900;color:#2e8b1f;margin:16px 0 26px">${msg}</div>
  ${btn('完成','btn-primary',"document.querySelector('#giftBox').innerHTML=''")}
 </div></div>`}
let wearSlot='claw';
function showWear(catId,slot){if(catId)S.selCat=catId;showChar(S.selCat)} // 穿戴页已删，角色页直接穿戴
/* ---------- 阵容 ---------- */
function showLineup(){if(!S.cats[S.selCat]||!S.cats[S.selCat].owned)S.selCat=S.lineup[0];const bonds=activeBonds(),lv=LEVELS.find(l=>l.n===S.selLevel),power=teamPower(),ownedCats=CATS.filter(c=>S.cats[c.id].owned);
 screen(`${img(A+'bg/bg-home-2x.webp','bgimg')}${resBar()}
 ${backBtnTo('home')}
 <div style="position:relative;text-align:center;padding-top:104px"><div class="title" style="font-size:56px">阵容搭配</div></div>
 <div style="position:relative;margin:14px 30px 0;height:calc(196px + var(--extra,0px)*.22);border-radius:24px;overflow:hidden;border:4px solid #8a4b12">
  ${img(A+'bg/bg-home-2x.webp','','width:100%;height:100%;object-fit:cover;object-position:bottom')}
  <div style="position:absolute;inset:0;z-index:6;display:flex;justify-content:space-around;align-items:flex-end;padding-bottom:18px">
   ${S.lineup.map(id=>`<div style="text-align:center">${img(A+(isPremiumSkin(equippedSkin(id))?equippedSkin(id).img:'cats/cat-'+id+'.png'),'','width:158px;height:158px;object-fit:contain;filter:drop-shadow(0 0 18px '+equippedSkin(id).fx.aura+')')}
    <div style="font-weight:900;color:#fff;text-shadow:2px 2px 0 #8a4b12;font-size:25px">${catById(id).name} · ${catById(id).role}</div></div>`).join('')}
  </div></div>
 <div class="creamPanel" style="margin:12px 30px 0;padding:12px 22px;font-weight:900;color:#fff3dc;font-size:26px;line-height:1.55">
  ${img(A+'decor/decor-ribbon-red.png','','width:64px;vertical-align:middle')} 羁绊：${bonds.length?bonds.map(b=>b.name).join('、'):'暂无'}
  <div style="color:#ffd76a;font-size:24px">上阵 ${S.lineup.length}/3</div></div>
 <div style="position:relative;z-index:6;margin:12px 30px 0;display:flex;align-items:center;gap:16px;font-weight:900;font-size:28px;color:#fff3dc">
  ${powerBadgeHtml(power)}
  <span style="font-size:25px;color:${power>=lv.rec?'#2e8b1f':'#ff4d4d'}">🔥 ${power}/${lv.rec}${power>=lv.rec?' ✓':' '+powerDiffHtml(lv.rec,power,24)}</span></div>
 ${lineupActionBar()}
 <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin:calc(12px + var(--extra,0px)*.12) 30px 0;justify-items:center">
  ${ownedCats.map(c=>catCard(c.id,158,150,{role:1,check:S.lineup.includes(c.id),sel:S.selCat===c.id,onclick:`selectLineupCat('${c.id}')`})).join('')}</div>
 ${ownedCats.length<3?`<div style="position:relative;text-align:center;font-weight:900;color:#ffd76a;font-size:25px;margin-top:14px">${ownedCats.length}/3 · <span style="text-decoration:underline;cursor:pointer" onclick="showGacha()">去招募</span></div>`:''}
 <div style="position:absolute;bottom:calc(14px + var(--sab,0px));left:0;right:0;text-align:center">${btn('确认阵容 '+arrowSvg('right',24),'btn-primary',"SFX.click();showHome()")}</div>`)}
function selectLineupCat(id){S.selCat=id;SFX.click();showLineup()} // 点卡只选中，不误触上/下阵
function joinLineup(id){if(S.lineup.includes(id))return;
 if(S.lineup.length>=3){askReplaceLineup(id);return}
 const before=teamPower();S.lineup.push(id);save();SFX.level();showLineup();powerToast(before,teamPower())}
function leaveLineup(id){if(S.lineup.length<=1){toast('至少上阵 1 名角色');return}
 const before=teamPower();S.lineup=S.lineup.filter(x=>x!==id);save();SFX.click();showLineup();powerToast(before,teamPower())}
function askReplaceLineup(id){const box=document.createElement('div');box.className='modal';box.id='replaceBox';
 box.innerHTML=`<div class="creamPanel" style="padding:36px 40px;width:640px;text-align:center">
  <div class="title" style="font-size:42px">阵容已满</div>
  <div style="font-weight:900;color:#fff3dc;font-size:27px;margin:16px 0">让 ${catById(id).name} 替换哪名角色？</div>
  <div style="display:flex;gap:14px;justify-content:center">${S.lineup.map(x=>`<div style="text-align:center;cursor:pointer" onclick="doReplaceLineup('${id}','${x}')">${catCard(x,150,142,{role:1})}<div class="miniBtn gold" style="margin-top:8px">替换${catById(x).name}</div></div>`).join('')}</div>
  <div style="margin-top:22px">${btn('取消','btn-secondary',"document.querySelector('#replaceBox').remove()")}</div></div>`;
 stage.appendChild(box)}
function doReplaceLineup(id,out){const before=teamPower();S.lineup=S.lineup.map(x=>x===out?id:x);save();SFX.level();showLineup();powerToast(before,teamPower())}

/* ---------- 阵容操作条 / 升星 / 分解（用户反馈7） ---------- */
function lineupActionBar(){const id=S.selCat,c=catById(id),st=S.cats[id];
 if(!st.owned)return `<div class="creamPanel" style="margin:12px 30px 0;padding:12px 22px;font-weight:900;color:#ffd76a;font-size:26px;text-align:center">
  ${c.name} 尚未招募 · 去招募获得（新角色 Lv.1）</div>`;
 const cost=st.star<5?STAR_COST[st.star]:null;
 const canStar=cost&&((st.dupe||0)>=cost.dupe||(S.frag||0)>=cost.frag);
 return `<div class="creamPanel" style="margin:12px 30px 0;padding:10px 16px;display:flex;align-items:center;gap:8px;flex-wrap:wrap">
  ${img(A+'avatars/avatar-'+id+'.png','','width:64px;height:64px;border-radius:50%;border:4px solid #f5a623;object-fit:cover')}
  <div style="flex:1 1 220px;min-width:200px;font-weight:900;color:#fff3dc;font-size:26px;line-height:1.35;white-space:nowrap">
   ${c.name} <span style="color:#ffb400">${'★'.repeat(st.star)}</span> Lv.${st.lv}/${catLvCap(id)}<br>
   <span style="font-size:21px;color:#ffd76a;display:inline-flex;align-items:center;gap:6px">${img(A+'avatars/avatar-'+id+'.png','','width:30px;height:30px;border-radius:50%;object-fit:cover')} ${st.dupe||0} ${img(A+'icons/icon-elem-paw.png','','width:30px;height:30px;object-fit:contain')} ${S.frag||0}</span></div>
  ${S.lineup.includes(id)?`<div class="miniBtn" style="background:linear-gradient(#ff9a7a,#e85a3a);color:#fff" onclick="leaveLineup('${id}')">${arrowSvg('down',22)} 下阵</div>`:`<div class="miniBtn gold pulseBtn" onclick="joinLineup('${id}')">${arrowSvg('up',22)} 上阵</div>`}
  <div class="miniBtn" onclick="showDetail('${id}')">升级</div>
  <div class="miniBtn gold ${canStar?'pulseBtn':''}" onclick="showStarUp('${id}')">⭐ 升星</div>
  <div class="miniBtn" onclick="showDecompose()">♻ 分解</div>
  <div class="miniBtn gold" onclick="showSkins('${id}')">✨ 皮肤</div>
 </div>`}
function showStarUp(id,justUp){S.selCat=id;const c=catById(id),st=S.cats[id];
 const cur=catStatsAt(id),next=st.star<5?catStatsAt(id,st.star+1):null,cost=st.star<5?STAR_COST[st.star]:null;
 screen(`${img(A+'bg/bg-home-2x.webp','bgimg')}${resBar()}
 ${backBtn('showLineup()')}
 <div style="position:relative;text-align:center;padding-top:104px">
  ${img(A+'decor/decor-wheat.png','','position:absolute;left:150px;top:80px;width:80px;transform:scaleX(-1)')}
  ${img(A+'decor/decor-wheat.png','','position:absolute;right:150px;top:80px;width:80px')}
  <div class="title" style="font-size:54px">角色升星</div></div>
 <div style="position:relative;text-align:center;margin-top:calc(6px + var(--extra,0px)*.12)">
  ${img(A+'decor/decor-wheat-wreath.png','','position:absolute;left:50%;top:-30px;transform:translateX(-50%);width:380px;opacity:.45')}
  ${img(A+'portraits/portrait-'+id+'.png','',`width:296px;height:395px;object-fit:contain;position:relative;filter:drop-shadow(0 8px 8px rgba(60,35,0,.45)) drop-shadow(0 0 30px rgba(255,210,62,.75))`)}
  ${justUp?`<div class="starBurst">⭐ ${st.star} 星达成！</div>`:''}
  <div style="font-size:40px;color:#ffb400;text-shadow:2px 2px 0 #8a4b12;letter-spacing:8px;position:relative">${'★'.repeat(st.star)}<span style="color:#d8c49a">${'★'.repeat(5-st.star)}</span></div>
  <div style="font-weight:900;color:#fff3dc;font-size:30px">${c.name} · ${c.rarity} ${c.role} · Lv.${st.lv}</div>
 </div>
 <div class="creamPanel" style="margin:calc(10px + var(--extra,0px)*.08) 44px 0;padding:12px 32px">
  ${next?`<div class="statRow">${img(A+'icons/icon-elem-fire.png')}攻击<span class="v">${cur.atk} ${arrowSvg('right',20)} ${next.atk}</span><span class="up">+${next.atk-cur.atk}${powerArrowSvg(true,20)}</span></div>
  <div class="statRow">${img(A+'icons/icon-res-heart.png')}生命<span class="v">${cur.hp} ${arrowSvg('right',20)} ${next.hp}</span><span class="up">+${next.hp-cur.hp}${powerArrowSvg(true,20)}</span></div>
  <div class="statRow">${img(A+'icons/icon-ui-star.png')}上限<span class="v">${st.lv}/${cur.cap}</span>${next.cap>cur.cap?`<span class="up">${powerArrowSvg(true,20)}${st.lv}/${next.cap}</span>`:''}</div>
  <div class="statRow" style="border:none">${img(A+'icons/icon-elem-bolt.png')}战力<span class="v">${cur.power} ${arrowSvg('right',20)} ${next.power}</span><span class="up">+${next.power-cur.power}${powerArrowSvg(true,20)}</span></div>`
  :`<div style="text-align:center;font-weight:900;color:#d48800;font-size:30px;padding:14px 0">⭐ 已满星，属性拉满！</div>`}
 </div>
 ${cost?`<div style="display:flex;gap:20px;justify-content:center;margin-top:calc(24px + var(--extra,0px)*.08)">
   ${btn(`本体升星 ${img(A+'avatars/avatar-'+id+'.png','','width:44px;height:44px;border-radius:50%;object-fit:cover;vertical-align:-10px')} <span style="${(st.dupe||0)<cost.dupe?'color:#ff4d4d':''}">${st.dupe||0}/${cost.dupe}</span>`,'btn-primary',`doStarUp('${id}','dupe')`,'style="width:330px;font-size:34px;letter-spacing:1px;white-space:nowrap"')}
   ${btn(`碎片升星 ${img(A+'icons/icon-elem-paw.png','','width:44px;height:44px;object-fit:contain;vertical-align:-10px')} <span style="${(S.frag||0)<cost.frag?'color:#ff4d4d':''}">${S.frag||0}/${cost.frag}</span>`,'btn-secondary',`doStarUp('${id}','frag')`,'style="width:330px;font-size:34px;white-space:nowrap"')}
  </div>
  <div style="position:relative;z-index:6;display:flex;gap:16px;justify-content:center;margin-top:16px">
   <span class="miniBtn" style="display:inline-flex;align-items:center;gap:8px" onclick="showDecompose()">${img(A+'icons/icon-elem-paw.png','','width:34px;height:34px;object-fit:contain')}分解</span>
   <span class="miniBtn" style="display:inline-flex;align-items:center;gap:8px" onclick="showGacha()">${img(A+'icons/icon-res-ticket.png','','width:34px;height:34px;object-fit:contain')}招募</span>
   <span class="miniBtn" style="display:inline-flex;align-items:center;gap:8px" onclick="showDetail('${id}')">${img(A+'icons/icon-ui-star.png','','width:34px;height:34px;object-fit:contain')}升级</span>
  </div>`
 :`<div style="display:flex;justify-content:center;margin-top:24px">${btn('回阵容','btn-primary','showLineup()')}</div>`}`)}
function doStarUp(id,pay){const before=catPower(id),r=starUpCat(id,pay);
 if(r.err){toast(r.err);return}
 SFX.gacha();showStarUp(id,true);powerToast(before,catPower(id))}
function showDecompose(confirmId){const dupes=CATS.filter(c=>(S.cats[c.id].dupe||0)>0);
 const totalFrag=dupes.reduce((a,c)=>a+S.cats[c.id].dupe*DECOMPOSE_FRAG[c.rarity],0);
 screen(`${img(A+'bg/bg-home-2x.webp','bgimg')}${resBar()}
 ${backBtn('showLineup()')}
 <div style="position:relative;text-align:center;padding-top:104px">
  ${img(A+'decor/decor-wheat.png','','position:absolute;left:130px;top:92px;width:80px;transform:scaleX(-1)')}
  ${img(A+'decor/decor-wheat.png','','position:absolute;right:130px;top:92px;width:80px')}
  <div class="title" style="font-size:56px">分解重复角色</div>
  <div style="display:inline-block;background:rgba(16,52,74,.94);border:2.5px solid rgba(245,185,63,.65);border-radius:16px;padding:2px 28px;font-weight:900;color:#ffd76a;font-size:25px">
   ${costIcon('icon-elem-paw',S.frag||0,0,36)}</div>
 </div>
 <div class="creamPanel" style="margin:22px 34px 0;padding:18px 22px;max-height:calc(620px + var(--extra,0px)*.45);overflow-y:auto;overflow-x:hidden;touch-action:pan-y;overscroll-behavior:contain;box-sizing:border-box">
  ${dupes.length?dupes.map(c=>{const st=S.cats[c.id],inLine=S.lineup.includes(c.id);
   return `<div class="taskRow">
    ${img(A+'avatars/avatar-'+c.id+'.png','','width:84px;height:84px;border-radius:50%;border:4px solid #f5a623;object-fit:cover')}
    <div style="flex:1">
     <div style="font-weight:900;color:#fff3dc;font-size:26px">${c.name} <span style="color:#ffb400">${'★'.repeat(st.star)}</span> Lv.${st.lv}
      ${inLine?'<span style="background:#58b62e;color:#fff;border-radius:10px;padding:1px 12px;font-size:21px;white-space:nowrap">上阵中</span>':''}</div>
     <div style="font-weight:800;color:#ffd76a;font-size:24px;display:flex;align-items:center;gap:8px">${img(A+'avatars/avatar-'+c.id+'.png','','width:36px;height:36px;border-radius:50%;object-fit:cover')} ${st.dupe} ${arrowSvg('right',20)} ${img(A+'icons/icon-elem-paw.png','','width:36px;height:36px;object-fit:contain')} ${DECOMPOSE_FRAG[c.rarity]}</div>
    </div>
    <div class="miniBtn" onclick="askDecompose('${c.id}',1)">分解1个</div>
    ${st.dupe>1?`<div class="miniBtn gold" onclick="askDecompose('${c.id}',${st.dupe})">全部(${st.dupe})</div>`:''}
   </div>`}).join('')
  :`<div style="text-align:center;padding:44px 0;font-weight:900;color:#ffd76a;font-size:27px;line-height:1.7">
     暂无重复角色</div>`}
 </div>
 ${dupes.length?`<div style="display:flex;justify-content:center;margin-top:20px">
   ${btn(`批量分解 ${img(A+'icons/icon-elem-paw.png','','width:38px;height:38px;object-fit:contain;vertical-align:-8px')} ${totalFrag}`,'btn-primary','askDecomposeAll()','style="width:520px"')}</div>`:''}
 <div class="creamPanel" style="margin:18px 34px 0;padding:16px 24px;display:flex;align-items:center;gap:16px">
  <div style="flex:1;font-weight:900;color:#fff3dc;font-size:25px;display:flex;align-items:center;gap:14px">${costIcon('icon-ui-star',S.expBooks||0,0,36)}${costIcon('icon-res-ticket',S.ticket,0,36)}</div>
  <div class="miniBtn" style="display:inline-flex;align-items:center;gap:6px" onclick="doExchange('expBooks')">${img(A+'icons/icon-elem-paw.png','','width:32px;height:32px;object-fit:contain')}<span style="${(S.frag||0)<10?'color:#ff4d4d':''}">10</span>${arrowSvg('right',20)}${img(A+'icons/icon-ui-star.png','','width:32px;height:32px;object-fit:contain')}</div>
  <div class="miniBtn gold" style="display:inline-flex;align-items:center;gap:6px" onclick="doExchange('ticket')">${img(A+'icons/icon-elem-paw.png','','width:32px;height:32px;object-fit:contain')}<span style="${(S.frag||0)<50?'color:#ff4d4d':''}">50</span>${arrowSvg('right',20)}${img(A+'icons/icon-res-ticket.png','','width:32px;height:32px;object-fit:contain')}</div>
 </div>
 <div style="display:flex;justify-content:center;margin-top:16px">${btn('回阵容','btn-secondary','showLineup()')}</div>
 <div id="confirmBox"></div>`)}
function askDecompose(id,n){const c=catById(id),st=S.cats[id],gain=n*DECOMPOSE_FRAG[c.rarity];
 const warn=S.lineup.includes(id)||st.star>=3;
 if(!warn){doDecompose(id,n);return}
 $('#confirmBox').innerHTML=`<div class="modal"><div class="creamPanel" style="padding:40px 48px;width:600px;text-align:center">
  <div style="font-size:34px;font-weight:900;color:#ffd76a">确认分解？</div>
  <div style="font-size:26px;font-weight:800;color:#fff3dc;line-height:1.6;margin:18px 0">
   ${c.name} ${'★'.repeat(st.star)}${S.lineup.includes(id)?'（上阵中）':''}<br>
   ${img(A+'avatars/avatar-'+id+'.png','','width:40px;height:40px;border-radius:50%;object-fit:cover;vertical-align:-10px')} ${n} ${arrowSvg('right',20)} ${img(A+'icons/icon-elem-paw.png','','width:40px;height:40px;object-fit:contain;vertical-align:-10px')} ${gain}</div>
  <div style="display:flex;gap:20px;justify-content:center">
   ${btn('取消','btn-secondary',"document.querySelector('#confirmBox').innerHTML=''")}
   ${btn('确认分解','btn-primary',`doDecompose('${id}',${n})`)}
  </div></div></div>`}
function askDecomposeAll(){const dupes=CATS.filter(c=>(S.cats[c.id].dupe||0)>0);
 const total=dupes.reduce((a,c)=>a+S.cats[c.id].dupe*DECOMPOSE_FRAG[c.rarity],0);
 $('#confirmBox').innerHTML=`<div class="modal"><div class="creamPanel" style="padding:40px 48px;width:600px;text-align:center">
  <div style="font-size:34px;font-weight:900;color:#ffd76a">批量分解全部重复本体？</div>
  <div style="font-size:26px;font-weight:800;color:#fff3dc;line-height:1.6;margin:18px 0">
   ${dupes.map(c=>c.name+' '+S.cats[c.id].dupe).join('、')}<br>${img(A+'icons/icon-elem-paw.png','','width:40px;height:40px;object-fit:contain;vertical-align:-10px')} ${total}</div>
  <div style="display:flex;gap:20px;justify-content:center">
   ${btn('取消','btn-secondary',"document.querySelector('#confirmBox').innerHTML=''")}
   ${btn('确认分解','btn-primary','doDecomposeAll()')}
  </div></div></div>`}
function doDecompose(id,n){const r=decomposeDupes(id,n);
 if(r.err){toast(r.err);return}
 SFX.gacha();showDecompose();rewardToast({frag:r.gain})}
function doDecomposeAll(){let gain=0,n=0;
 CATS.forEach(c=>{const r=decomposeDupes(c.id,S.cats[c.id].dupe||0);if(r.ok){gain+=r.gain;n+=r.n}});
 SFX.gacha();showDecompose();rewardToast({frag:gain})}
function doExchange(kind){const r=exchangeFrag(kind);
 if(r.err){toast(r.err);return}
 SFX.level();showDecompose();rewardToast({[kind]:1})}
/* ---------- 登录 / 注册 / 账号（每用户独立存档） ---------- */
let loginMode='login';
function showLogin(mode){loginMode=mode||loginMode;
 screen(`${img(A+'bg/bg-home-2x.webp','bgimg')}
 <div style="position:absolute;inset:0;background:linear-gradient(rgba(60,32,4,.18),rgba(60,32,4,.5))"></div>
 <div style="position:relative;text-align:center;padding-top:120px">
  ${img(A+'decor/decor-wheat.png','','position:absolute;left:118px;top:126px;width:86px;transform:scaleX(-1)')}
  ${img(A+'decor/decor-wheat.png','','position:absolute;right:118px;top:126px;width:86px')}
  <div class="title" style="font-size:72px">灭鼠行动</div>
  <div style="display:inline-block;background:rgba(16,52,74,.92);border:2.5px solid rgba(245,185,63,.65);border-radius:18px;padding:2px 26px;font-weight:900;color:#ffd76a;font-size:26px">守粮仓 · 挡鼠潮</div>
  <div style="display:flex;justify-content:center;align-items:flex-end;margin-top:6px">
   ${['daju','tuantuan','yeying'].map(id=>img(A+'cats/cat-'+id+'.png','','width:190px;height:190px;object-fit:contain;filter:drop-shadow(0 6px 6px rgba(60,35,0,.45))')).join('')}
  </div>
 </div>
 <div class="creamPanel" style="position:absolute;left:70px;right:70px;bottom:56px;padding:0 40px 36px;overflow:hidden">
  <div style="display:flex;margin:0 -40px 26px">
   <div class="loginTab ${loginMode==='login'?'on':''}" onclick="showLogin('login')">登录</div>
   <div class="loginTab ${loginMode==='register'?'on':''}" onclick="showLogin('register')">注册新账号</div>
  </div>
  <input id="accName" class="loginInput" placeholder="账号（2-16位中文/字母/数字）" maxlength="16" autocomplete="username">
  <input id="accPw" class="loginInput" type="password" placeholder="密码（至少6位）" style="margin-top:18px" autocomplete="current-password">
  <div style="display:flex;justify-content:center;margin-top:28px">
   ${btn(loginMode==='login'?'🐾 登录进入':'🐾 注册并进入','btn-primary','submitLogin()','style="width:460px"')}
  </div>
  <div style="text-align:center;margin-top:18px;color:#ffd76a;font-weight:800;font-size:26px">
   <span style="text-decoration:underline;cursor:pointer" onclick="guestEnter()">游客进入（进度单独保存）</span>
  </div>
 </div>`)}
async function submitLogin(){const name=$('#accName').value,pw=$('#accPw').value;
 try{if(loginMode==='register'){await registerAccount(name,pw);toast('注册成功，欢迎 '+CUR.name)}
  else{await loginAccount(name,pw);toast('欢迎回来，'+CUR.name)}
  SFX.gacha();showHome()}
 catch(e){toast(e.message)}}
function guestEnter(){if(CUR.uid!=='guest')logoutAccount();SFX.click();showHome()}
function showAccount(){const names=Object.keys(DB.accounts);
 screen(`${img(A+'bg/bg-home-2x.webp','bgimg')}${resBar()}
 ${backBtn('showHome()')}
 <div style="position:relative;text-align:center;padding-top:104px">
  <div class="title" style="font-size:56px">我的账号</div>
 </div>
 <div class="creamPanel" style="margin:36px 60px 0;padding:36px 44px;text-align:center">
  ${img(A+'avatars/avatar-daju.png','','width:150px;height:150px;border-radius:50%;border:5px solid #f5a623;object-fit:cover;box-shadow:0 0 24px rgba(245,166,35,.6)')}
  <div style="font-size:34px;font-weight:900;color:#fff3dc;margin-top:14px">${CUR.name}</div>
  <div style="font-size:25px;font-weight:800;color:#ffd76a;line-height:1.7">
   ${CUR.uid==='guest'?'游客模式 · 进度保存在本机游客存档':'正式账号 · 进度独立保存'}<br>
   关卡进度 ${S.progress>MAX_LEVEL?'全通关（150关）':'第'+lvLabel(S.progress)+'关'} · 战力 ${teamPower()} · 通关 ${S.wins} 次</div>
  <div style="display:grid;gap:18px;margin-top:30px;justify-items:center">
   ${CUR.uid==='guest'?btn('登录 / 注册账号','btn-primary',"showLogin('login')",'style="width:440px"')
    :btn('退出登录（切回游客）','btn-secondary','doLogout()','style="width:440px"')}
   ${btn('切换账号','btn-secondary',"showLogin('login')",'style="width:440px"')}
   ${btn('回主界面','btn-secondary','showHome()','style="width:440px"')}
   ${btn('重置存档（从头开始：1只猫）','btn-secondary','doReset()','style="width:440px"')}
  </div>
  ${names.length?`<div style="margin-top:26px;font-size:24px;font-weight:800;color:#b98d55">本机已注册账号：${names.join('、')}</div>`:''}
 </div>`)}
function doLogout(){logoutAccount();toast('已退出，当前为游客存档');showHome()}
function doReset(){if(confirm('重置存档，从第1关重新开始？（回到1只大橘、无装备）')){resetSave();toast('存档已重置，从头开始');showHome()}}
// 管理员发放已收回后台管理端（8894），游戏内不再写死发放

/* ---------- 无限模式「鼠潮无尽」+ 本地排行榜（设计见 docs/无限模式与排行榜设计.md） ----------
   通关1-10解锁；每日3次计分（服务端计数，离线本地计数不上榜）+练习不限；
   战力四分段周榜+总榜，服务端算分校验。当前后端本地运行，UI 如实标注「本地排行榜」。 */
const endlessUnlocked=()=>S.progress>10;
function endlessDaily(){const today=new Date().toDateString();
 if(!S.endless)S.endless={bestScore:0,bestWave:0,milestones:[],titles:[],
  daily:{date:today,scored:0,fish:0,coin:0,expBooks:0,expRuns:0},weeklyRed:{week:'',used:0}};
 if(S.endless.daily.date!==today)S.endless.daily={date:today,scored:0,fish:0,coin:0,expBooks:0,expRuns:0};
 return S.endless.daily}
const endlessScoredLeft=()=>Math.max(0,ENDLESS_DAILY_SCORED-endlessDaily().scored);
const endlessMaxTier=()=>{const clearedChapter=chapterOf(Math.min(Math.max(1,S.progress-1),MAX_LEVEL));
 let t=1;ENDLESS_TIERS.forEach(x=>{if(clearedChapter>=x.unlockChapter)t=x.tier});return t};
let endlessTierSel=null,boardTab='division';
function backBtnHtml(){return backBtn('showHome()')}
function showEndless(){AudioSys.setScene('endless');
 if(!endlessTierSel||endlessTierSel>endlessMaxTier())endlessTierSel=endlessMaxTier();
 const week=endlessWeek(),en=S.endless||{bestScore:0,bestWave:0,milestones:[]};
 const power=teamPower(),div=endlessDivision(power),left=endlessScoredLeft();
 const nextMs=ENDLESS_MILESTONES.find(m=>!(en.milestones||[]).includes(m.wave));
 const tierBtns=ENDLESS_TIERS.map(t=>{const locked=t.tier>endlessMaxTier(),on=t.tier===endlessTierSel;
  return `<div onclick="${locked?`toast('通关 ${t.unlockChapter}-10 解锁层级 ${t.name}')`:`endlessTierSel=${t.tier};SFX.click();showEndless()`}"
   style="flex:1;text-align:center;cursor:pointer;border-radius:16px;padding:10px 2px;border:3px solid ${on?'#e83a2a':'#a86a24'};
   background:${on?'linear-gradient(#ffe27a,#f5a623)':locked?'rgba(200,180,150,.75)':'rgba(16,52,74,.95)'};
   font-weight:900;color:${locked?'#8a7a5a':'#6b3d10'}">
   <div style="font-size:27px">${'ⅠⅡⅢⅣⅤⅥ'[t.tier-1]}${locked?' 🔒':''}</div>
   <div style="font-size:20px;white-space:nowrap">${t.name.split(' ')[1]}</div>
   <div style="font-size:20px;color:#ffd76a">第${t.startWave}波起</div></div>`}).join('');
 screen(`${img(A+'bg/bg-battle-2x.webp','bgimg',`filter:hue-rotate(${ch.hue}deg) saturate(1.1)`)}${resBar()}
 <div style="position:relative;text-align:center;padding-top:104px">
  ${img(A+'decor/decor-wheat.png','','position:absolute;left:110px;top:96px;width:80px;transform:scaleX(-1)')}
  ${img(A+'decor/decor-wheat.png','','position:absolute;right:110px;top:96px;width:80px')}
  <div class="title" style="font-size:56px">鼠潮无尽</div>
  <div style="display:inline-block;background:rgba(16,52,74,.94);border:2.5px solid rgba(245,185,63,.65);border-radius:16px;padding:2px 26px;font-weight:900;color:#ffd76a;font-size:25px">
   本周词缀：${week.affix.name} · ${week.affix.desc}${week.affix.coef!==1?' · 积分×'+week.affix.coef.toFixed(2):''}</div>
 </div>
 ${endlessUnlocked()?`
 <div class="creamPanel" style="margin:calc(20px + var(--extra,0px)*.12) 30px 0;padding:20px 26px">
  <div style="display:flex;justify-content:space-between;align-items:center">
   <div><div style="font-weight:900;color:#fff3dc;font-size:30px">我的最佳 ${Number(en.bestScore||0).toLocaleString()} 分</div>
   <div style="font-weight:800;color:#ffd76a;font-size:24px">到达第 ${en.bestWave||0} 波 · ${div.name}（战力 ${power}）${(en.titles||[]).length?' · 称号「'+en.titles[en.titles.length-1]+'」':''}</div></div>
   ${img(A+'items/item-chest-red.png','','width:104px;height:104px;object-fit:contain;filter:drop-shadow(0 0 18px rgba(255,120,60,.8))')}
  </div>
  <div style="font-weight:900;color:#fff3dc;font-size:26px;margin-top:14px">起始层级</div>
  <div style="display:flex;gap:10px;margin-top:10px">${tierBtns}</div>
  <div style="display:flex;gap:14px;justify-content:center;align-items:center;margin-top:18px">
   ${S.lineup.map(id=>catCard(id,150,164,{onclick:"showLineup()"})) .join('')}
   <div style="font-weight:900;color:#ffd76a;font-size:25px;line-height:1.6">阵容战力 ${power}<br><span style="text-decoration:underline;cursor:pointer" onclick="showLineup()">调整阵容</span></div>
  </div>
  <div style="text-align:center;font-weight:900;color:#fff3dc;font-size:26px;margin-top:16px">
   今日计分次数 ${'●'.repeat(left)}${'○'.repeat(ENDLESS_DAILY_SCORED-left)} ${left}/${ENDLESS_DAILY_SCORED}
   <span style="color:#ffd76a;font-size:22px"></span></div>
  <div style="text-align:center;font-weight:800;color:#ffd76a;font-size:23px;margin-top:8px">
   ${nextMs?`里程碑：首次到达第 ${nextMs.wave} 波得 ${rewardText(nextMs.reward)}${nextMs.title?' + 称号「'+nextMs.title+'」':''}`:'里程碑已全部达成 🎉'}
   · 每5波精英 · 每10波BOSS鼠王</div>
 </div>
 <div style="display:grid;gap:16px;justify-items:center;margin-top:calc(22px + var(--extra,0px)*.08)">
  ${btn(left>0?'开始挑战':'今日次数已用完','btn-primary',left>0?'enterEndless(true)':"toast('今日3次计分已用完，可练习模式继续玩')",'style="width:500px"')}
  <div style="display:flex;gap:18px">
   ${btn('练习模式','btn-secondary','enterEndless(false)','style="width:280px"')}
   ${btn('本地排行榜','btn-secondary',"showEndlessBoard('division')",'style="width:280px"')}
  </div>
  <div style="font-weight:800;color:#ffe0ae;font-size:22px;text-shadow:1px 1px 0 #8a4b12">本地排行榜</div>
 </div>`
 :`<div class="creamPanel" style="margin:60px 40px 0;padding:44px 40px;text-align:center">
   ${img(A+'items/item-chest-red.png','','width:190px;height:190px;object-fit:contain;filter:grayscale(.5) drop-shadow(0 6px 8px rgba(60,35,0,.4))')}
   <div class="title" style="font-size:42px;color:#ffd76a;text-shadow:none;margin-top:12px">尚未解锁</div>
   <div style="font-weight:800;color:#ffd76a;font-size:26px;line-height:1.65;margin-top:10px">
    通关第 1-10 关 BOSS·鼠王后解锁鼠潮无尽<br>每日3次计分挑战</div>
   <div style="margin-top:26px">${btn('去打第 '+lvLabel(Math.min(S.progress,10))+' 关','btn-primary',`S.selLevel=${Math.min(S.progress,10)};save();showHome()`,'style="width:420px"')}</div>
  </div>`}${bottomNav('endless')}`);
}
async function enterEndless(scored){
 if(!endlessUnlocked()){toast('通关 1-10 后解锁鼠潮无尽');return}
 const tier=ENDLESS_TIERS[endlessTierSel-1]||ENDLESS_TIERS[0];
 let runId=null,seed=endlessWeek().seed,affix=endlessWeek().affix,serverScored=false;
 if(scored){
  if(CUR.uid==='guest'){toast('计分上榜需要登录账号，游客可先练习');showLogin('login');return}
  if(endlessScoredLeft()<=0){toast('今日3次计分已用完，可练习模式继续玩');return}
  // 先推存档（服务端从存档重算战力定组），再开局拿 runId/种子/词缀
  try{
   if(CloudStore.token)await CloudStore.pushSave(S);
   const r=await CloudStore.endlessStart(tier.tier,true);
   runId=r.runId;seed=r.seed;affix=r.affix;serverScored=true;
   endlessDaily().scored=ENDLESS_DAILY_SCORED-(r.remaining!=null?r.remaining:endlessScoredLeft()-1);
  }catch(e){
   if(e.status===429){toast(e.message);return}
   if(e.status===401){ // 登录过期不拦玩法：降级本地计分不上榜，重新登录后恢复上榜（禁止直接 return 玩不了）
    endlessDaily().scored++;
    cloudSessionExpired('登录已过期，本局本地计分不上榜，重新登录后可上榜')}
   else{ // 后端未启动：本地计分不上榜，如实提示
    endlessDaily().scored++;toast('本地后端未启动，本局本地计分不上榜（双击 start.bat 启动）')}
  }
  save();
 }
 SFX.click();await showLoading('鼠潮无尽 · 层级'+tier.tier);
 const level={n:10,chapter:1,name:'鼠潮无尽',rec:endlessRec(tier.startWave),
  hp:endlessHp(tier.startWave),dmg:endlessDmg(tier.startWave),spd:endlessSpd(tier.startWave),
  total:999999,dur:999999,hue:0,gate:null};
 startBattle(level,BattleUI,{endless:{tier:tier.tier,startWave:tier.startWave,
  scored:!!scored,runId,seed,affix}});
 if(scored&&!serverScored&&runId==null)B.endless.localOnly=true;
}
async function showEndlessBoard(tab){
 boardTab=tab||boardTab;
 const tabs=[['division','分段周榜'],['total','总榜']];
 screen(`${img(A+'bg/bg-home-2x.webp','bgimg')}${resBar()}${backBtnHtml()}
 <div style="position:relative;text-align:center;padding-top:104px">
  ${img(A+'decor/decor-wheat.png','','position:absolute;left:130px;top:96px;width:80px;transform:scaleX(-1)')}
  ${img(A+'decor/decor-wheat.png','','position:absolute;right:130px;top:96px;width:80px')}
  <div class="title" style="font-size:56px">本地排行榜</div>
  <div style="display:inline-block;background:rgba(16,52,74,.94);border:2.5px solid rgba(245,185,63,.65);border-radius:16px;padding:2px 26px;font-weight:900;color:#ffd76a;font-size:25px">
   本周 ${endlessWeek().key} · 词缀 ${endlessWeek().affix.name} · 后端本地运行</div>
 </div>
 <div style="display:flex;gap:12px;justify-content:center;margin:22px 30px 0;position:relative;z-index:6">
  ${tabs.map(([k,label])=>`<div class="taskTab ${boardTab===k?'on':''}" onclick="showEndlessBoard('${k}')">${label}</div>`).join('')}
 </div>
 <div class="creamPanel" id="boardPanel" style="margin:18px 30px 0;padding:18px 22px;max-height:calc(780px + var(--extra,0px)*.5);overflow-y:auto;overflow-x:hidden;touch-action:pan-y;overscroll-behavior:contain;box-sizing:border-box">
  <div style="text-align:center;font-weight:800;color:#ffd76a;font-size:25px;padding:30px 0">加载中…</div>
 </div>
 <div style="display:flex;gap:18px;justify-content:center;margin-top:20px">
  ${btn('回无尽主页','btn-secondary','showEndless()','style="width:280px"')}
  ${btn('回主界面','btn-secondary','showHome()','style="width:280px"')}
 </div>`);
 const panel=document.querySelector('#boardPanel');
 try{
  const r=await CloudStore.endlessBoard(boardTab);
  const medal=['#e8a00c','#9aa5b1','#c97b2e'];
  const rows=(r.list||[]).map((x,i)=>`<div class="taskRow" style="${x.name===CUR.name?'background:linear-gradient(90deg,rgba(255,215,106,.5),transparent);border-radius:14px':''}">
   <div style="width:64px;text-align:center;font-weight:900;font-size:34px;color:${medal[i]||'#8a4b12'}">${i+1}</div>
   <div style="display:flex;gap:4px">${(x.lineup||[]).map(id=>img(A+'avatars/avatar-'+id+'.png','','width:52px;height:52px;border-radius:50%;border:3px solid #f5a623;object-fit:cover')).join('')}</div>
   <div style="flex:1;min-width:0">
    <div style="font-weight:900;color:#fff3dc;font-size:27px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${x.name}${x.name===CUR.name?'（我）':''}</div>
    <div style="font-weight:800;color:#ffd76a;font-size:22px">第${x.wave}波·战力${x.power}·${x.divisionName||''}·层级${'ⅠⅡⅢⅣⅤⅥ'[x.tier-1]||x.tier}</div>
   </div>
   <div style="font-weight:900;color:#d43a2a;font-size:32px;white-space:nowrap">${Number(x.score).toLocaleString()}</div>
  </div>`).join('');
  const me=r.me?`<div style="position:sticky;bottom:0;background:linear-gradient(#fff3d6,#fff3dc);border-top:3px solid #c98a3a;padding:14px 6px;font-weight:900;color:#fff3dc;font-size:26px;text-align:center">
   我的排名：第 ${r.me.rank} 名 · ${Number(r.me.score).toLocaleString()} 分 · 超过本地 ${r.me.percentile}% 玩家</div>`
   :`<div style="padding:14px 6px;font-weight:800;color:#ffd76a;font-size:24px;text-align:center">暂无成绩</div>`;
  panel.innerHTML=(rows||'<div style="text-align:center;font-weight:800;color:#ffd76a;font-size:25px;padding:30px 0">暂无成绩</div>')+me;
 }catch(e){
  panel.innerHTML=`<div style="text-align:center;font-weight:800;color:#ffd76a;font-size:25px;line-height:1.7;padding:30px 10px">
   本地后端未启动，排行榜暂时不可用<br>项目根目录双击 start.bat 启动前后端后重试<br>
   <span style="color:#fff3dc">我的本地最佳：${Number((S.endless||{}).bestScore||0).toLocaleString()} 分 · 第 ${(S.endless||{}).bestWave||0} 波</span></div>`;
 }
}
function showEndlessResult(r){
 const sc=r.score;
 const items=[...resRewardItems(r.rewards),...resDropItems(r.drops,r.gemDrops)];
 let foot=`<div id="endlessRankLine" class="resBand" style="color:#ffd76a">${r.scored?(r.runId?'正在提交成绩到本地排行榜…':'本地计分（后端未启动，不上榜）'):'练习模式不上榜'}</div>`;
 if(r.skinsGot&&r.skinsGot.length)foot+=`<div class="resBand">皮肤解锁 ${r.skinsGot.join('、')}</div>`;
 (r.milestones||[]).forEach(m=>{foot+=resBandHtml('里程碑 '+m.wave+'波',m.reward);
  if(m.title)foot+=`<div class="resBand">称号「${m.title}」</div>`});
 screen(`${img(A+'bg/bg-home-2x.webp','bgimg')}
  <div style="position:absolute;inset:0;background:linear-gradient(rgba(10,30,48,.28),rgba(6,22,36,.58))"></div>
  <div class="resWrap">
   <div class="title" style="font-size:56px">${r.retreat?'撤退结算':'鼠潮结算'}</div>
   <div style="display:inline-block;margin:6px auto 0;background:rgba(16,52,74,.94);border:2.5px solid rgba(245,185,63,.65);border-radius:16px;padding:2px 28px;font-weight:900;color:#ffd76a;font-size:24px">
    鼠潮无尽 · 层级${'ⅠⅡⅢⅣⅤⅥ'[r.tier-1]} · ${r.scored?'计分挑战':'练习模式'} · 词缀 ${r.affix.name}</div>
   <div style="font-weight:900;color:#ffd23e;font-size:76px;line-height:1.08;text-shadow:3px 3px 0 #8a4b12,0 0 30px rgba(255,210,62,.8)">${sc.total.toLocaleString()}${r.isNewBest?' <span style="background:#e83a2a;border:2px solid #fff;border-radius:14px;padding:2px 18px;font-weight:900;color:#fff;font-size:25px;vertical-align:18px">新纪录！</span>':''}</div>
   <div style="font-weight:800;color:#cfe6f2;font-size:21px">波次 ${sc.waveScore.toLocaleString()} · 进度 ${sc.progressScore.toLocaleString()} · 击退 ${sc.killScore.toLocaleString()} · 速度 ${sc.speedScore.toLocaleString()} · 防线 ${sc.defScore.toLocaleString()} · ×${sc.coef.toFixed(2)}</div>
   ${resultPanelHtml({playerExp:r.playerExp,ups:r.ups,items,footerHtml:foot,
    metaHtml:`<span>${img(A+'icons/icon-elem-paw.png')}${r.kills}</span><span>第 ${r.reached} 波</span><span>⏱ ${Math.floor(r.time/60)}:${String(Math.floor(r.time%60)).padStart(2,'0')}</span><span>三选一 ${r.choices}</span>`})}
   <div class="resBtns">
    ${btn(arrowSvg('left',22)+' 返回','btn-secondary','showEndless()','style="width:196px;font-size:28px"')}
    ${btn('再来一局','btn-secondary',`enterEndless(${r.scored&&endlessScoredLeft()>0})`,'style="width:220px;font-size:28px"')}
    ${btn('本地排行榜 '+arrowSvg('right',24),'btn-primary',"showEndlessBoard('division')",'style="width:280px;font-size:30px"')}
   </div>
  </div>`);
 animateResultPanel();
 // 排名挑战提交服务端算分上榜（服务端重算，改分无效）
 if(r.scored&&r.runId){
  CloudStore.endlessSubmit(r.runId,r.detail).then(res=>{
   const line=document.querySelector('#endlessRankLine');if(!line)return;
   line.textContent=res.rank?`本地排行榜：${res.divisionName} 第 ${res.rank} 名 · 超过本地 ${res.percentile}% 玩家（服务端核分 ${Number(res.score).toLocaleString()}）`
    :(res.note||'成绩已提交');
  }).catch(e=>{const line=document.querySelector('#endlessRankLine');
   if(line)line.textContent='成绩提交失败：'+e.message+'（本地最佳已保存）'});
 }
}


/* ---------- 皮肤页：预览演示（弹道+大招）先看后买 ---------- */
let skinPreviewToken=0;
function skinImgOf(id,sk){return A+(sk&&sk.img?sk.img:'cats/cat-'+id+'.png')}
function showSkins(id,previewId){S.selCat=id;const c=catById(id),list=skinsOf(id);
 const owned=ownedSkins(id),eq=equippedSkin(id).id;
 const prev=list.find(x=>x.id===previewId)||list[1]||list[0];
 screen(`${img(A+'bg/bg-home-2x.webp','bgimg')}${resBar()}
 ${backBtnTo('detail')}
 <div style="position:relative;text-align:center;padding-top:104px"><div class="title" style="font-size:54px">皮肤 · ${c.name}</div></div>
 <div style="position:relative;z-index:6;display:flex;justify-content:center;gap:10px;margin-top:12px">
  ${CATS.map(x=>`<div style="text-align:center;cursor:pointer;opacity:${S.cats[x.id].owned?1:.45}" onclick="showSkins('${x.id}')">
   ${img(A+(isPremiumSkin(equippedSkin(x.id))?equippedSkin(x.id).img:'avatars/avatar-'+x.id+'.png'),'','width:74px;height:74px;border-radius:50%;object-fit:cover;border:4px solid '+(x.id===id?'#ffd23e':'rgba(255,255,255,.7)')+';background:rgba(16,52,74,.8)')}
   <div style="font-weight:900;font-size:20px;color:#fff;text-shadow:1px 1px 0 #8a4b12">${x.name}</div></div>`).join('')}
 </div>
 <div style="position:relative;height:calc(560px + var(--extra,0px)*.3);margin:6px 30px 0">
  <canvas id="skinPreview" width="690" height="560" style="position:absolute;inset:0;width:100%;height:100%"></canvas>
  ${img(skinImgOf(id,prev),'','position:absolute;left:50%;bottom:34px;transform:translateX(-50%);width:430px;height:430px;object-fit:contain;filter:drop-shadow(0 0 34px '+prev.fx.aura+')')}
  <div style="position:absolute;left:50%;bottom:0;transform:translateX(-50%);background:rgba(60,30,5,.82);color:#fff3dc;font-weight:900;font-size:27px;border-radius:16px;padding:4px 30px;white-space:nowrap">${prev.name} <span style="color:#ffd23e;font-size:23px">${prev.desc}</span></div>
 </div>
 <div style="position:relative;z-index:6;display:flex;gap:16px;margin:16px 30px 0">
  ${list.map(sk=>{const has=owned.includes(sk.id),on=eq===sk.id;
   const act=on?'穿戴中':has?'穿戴':sk.source==='gem'?sk.price+' 钻石兑换':'无尽 '+sk.wave+' 波解锁';
   return `<div class="creamPanel" style="flex:1;padding:14px 12px;text-align:center;cursor:pointer;${prev.id===sk.id?'outline:5px solid #ffd23e;':''}" onclick="showSkins('${id}','${sk.id}')">
    ${img(skinImgOf(id,sk),'','width:104px;height:104px;object-fit:contain;filter:drop-shadow(0 0 18px '+sk.fx.aura+')')}
    <div style="font-weight:900;color:#fff3dc;font-size:29px">${sk.name}</div>
    <div style="font-weight:800;color:#ffd76a;font-size:22px;min-height:58px">${sk.desc}</div>
    <div class="miniBtn ${on?'':'gold'}" style="display:block;text-align:center" onclick="event.stopPropagation();skinAction('${id}','${sk.id}')">${act}</div></div>`}).join('')}
 </div>`);
 startSkinPreview(prev);
}
function skinAction(id,skinId){const sk=skinById(id,skinId);
 if(ownedSkins(id).includes(skinId)){const r=equipSkin(id,skinId);if(r.err){toast(r.err);return}
  SFX.gacha();toast('已穿戴 '+sk.name);showSkins(id,skinId);return}
 const r=buySkin(id,skinId);if(r.err){toast(r.err);return}
 equipSkin(id,skinId);SFX.gacha();toast('✨ 获得并穿戴 '+sk.name);showSkins(id,skinId)}
function startSkinPreview(sk){const cv=document.querySelector('#skinPreview');if(!cv)return;
 const token=++skinPreviewToken,ctx=cv.getContext('2d');let t=0,last=performance.now();
 const parts=[];
 function frame(now){if(token!==skinPreviewToken||!document.body.contains(cv))return;
  const dt=Math.min(.05,(now-last)/1000);last=now;t+=dt;
  ctx.clearRect(0,0,690,560);
  // 脚下法阵光环（旋转虚线环）
  ctx.save();ctx.translate(345,492);ctx.scale(1,.32);ctx.rotate(t*1.7);
  ctx.strokeStyle=sk.fx.aura;ctx.lineWidth=7;ctx.setLineDash([22,14]);ctx.shadowColor=sk.fx.aura;ctx.shadowBlur=18;
  ctx.beginPath();ctx.arc(0,0,168,0,7);ctx.stroke();ctx.setLineDash([]);ctx.restore();
  // 弹道演示：每0.55s一发形态弹向上飞，顶部爆炸
  if(Math.floor(t/.55)!==Math.floor((t-dt)/.55))
   parts.push({x:345,y:250,vx:(Math.random()-.5)*160,vy:-520,life:.62,r:22,color:sk.fx.shot,shape:sk.fx.proj,boom:1});
  // 大招演示：每2.8s全屏粒子雨
  if(Math.floor(t/2.8)!==Math.floor((t-dt)/2.8)&&isPremiumSkin(sk))
   for(let i=0;i<90;i++)parts.push({x:Math.random()*690,y:-20-Math.random()*160,vx:(Math.random()-.5)*90,vy:260+Math.random()*300,life:1.2,r:7+Math.random()*7,color:i%4?sk.fx.ult:sk.fx.core,shape:sk.fx.proj});
  for(const p of parts){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=240*dt;p.life-=dt;
   if(p.boom&&p.life<.18&&!p.boomed){p.boomed=1;
    for(let i=0;i<16;i++){const aa=i/16*6.283;parts.push({x:p.x,y:p.y,vx:Math.cos(aa)*230,vy:Math.sin(aa)*230,life:.45,r:6,color:i%3?sk.fx.shot:sk.fx.core,shape:sk.fx.proj})}}}
  for(let i=parts.length-1;i>=0;i--)if(parts[i].life<=0)parts.splice(i,1);
  for(const p of parts){ctx.globalAlpha=Math.min(1,p.life*2.4);ctx.shadowColor=sk.fx.aura;ctx.shadowBlur=14;
   if(p.shape&&typeof drawShapeParticle==='function')drawShapeParticle(ctx,p);
   else{ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,7);ctx.fill()}}
  ctx.globalAlpha=1;ctx.shadowBlur=0;
  requestAnimationFrame(frame)}
 requestAnimationFrame(frame)}

/* ---------- 商城（预览通过）：推荐/礼包/皮肤/道具，全部虚拟钻石，无真实货币 ---------- */
let shopTab='rec';
const SHOP_ITEMS=[
 {id:'ticket10',tab:'gift',icon:'icons/icon-res-ticket.png',name:'招募券 10',desc:'',cost:80,give:{ticket:10},tag:'热卖'},
 {id:'harvest',tab:'gift',icon:'items/item-chest-red.png',name:'丰收礼包',desc:'REW:ticket5exp10',cost:60,give:{ticket:5,expBooks:10}},
 {id:'exp20',tab:'item',icon:'icons/icon-ui-star.png',name:'经验书 20',desc:'+50/本',cost:20,give:{expBooks:20}},
 {id:'frag30',tab:'item',icon:'icons/icon-elem-paw.png',name:'角色碎片 30',desc:'',cost:15,give:{frag:30}},
 {id:'exp5',tab:'item',icon:'icons/icon-ui-star.png',name:'经验书 5',desc:'+50/本',cost:5,give:{expBooks:5}},
 {id:'ticket3',tab:'item',icon:'icons/icon-res-ticket.png',name:'招募券 3',desc:'',cost:10,give:{ticket:3}},
];
function shopSkinCards(){return CATS.map(c=>{const sk=skinsOf(c.id)[1];
 if(!sk||sk.source!=='gem')return'';
 const owned=ownedSkins(c.id).includes(sk.id);
 return `<div class="shopCard"><span class="shopTag">皮肤</span>
  ${img(A+sk.img,'shopImg')}
  <div class="shopName">${c.name} · ${sk.name}</div><div class="shopDesc">${sk.desc}</div>
  <button class="shopBuy ${owned?'owned':''}" onclick="shopBuySkin('${c.id}')">${owned?'已拥有':img(A+'icons/icon-res-gem.png')+' '+sk.price}</button></div>`}).join('')}
function shopGemCards(){const d=(S.shop&&S.shop.gemDaily&&S.shop.gemDaily.date===todayStr())?S.shop.gemDaily:{bag:0,pick:0};
 const card=(name,icon,cost,act,left)=>`<div class="shopCard"><span class="shopTag">宝石</span>${img(icon,'shopImg')}
  <div class="shopName">${name}</div><div class="shopDesc">今日剩 ${left}/3</div>
  <button class="shopBuy ${left<=0?'owned':''}" onclick="${act}">${img(A+'icons/icon-res-gem.png')} <span style="${S.gem<cost?'color:#ff4d4d':''}">${cost}</span></button></div>`;
 return card('宝石袋 随机1级×4',gemIcon('atk',1),15,"shopBuyGem('bag')",3-(d.bag||0))
  +GEM_TYPES.map(t=>card(GEM_DEFS[t].name+' 1级×4',gemIcon(t,1),25,`shopBuyGem('pick','${t}')`,3-(d.pick||0))).join('')}
function shopBuyGem(kind,type){if(!S.shop)S.shop={dailyGift:''};
 if(!S.shop.gemDaily||S.shop.gemDaily.date!==todayStr())S.shop.gemDaily={date:todayStr(),bag:0,pick:0};
 const d=S.shop.gemDaily,cost=kind==='bag'?15:25;
 if((d[kind]||0)>=3){toast('今日已达限购 3 次');return}
 if(S.gem<cost){toast('钻石不足，需要 '+cost+' 钻石');return}
 S.gem-=cost;d[kind]=(d[kind]||0)+1;const got=[];
 for(let i=0;i<4;i++){const t=kind==='pick'?type:weightedPick(GEM_W);addGem(t,1,1);got.push(t)}
 save();SFX.gacha();showShop();{const t=el('div','toast rewardToast',got.map(x=>`<span class="rewGain">+${img(gemIcon(x,1))} 1</span>`).join(''));stage.appendChild(t);setTimeout(()=>t.remove(),1900)}}
function showShop(tab){if(!sysUnlocked('shop')){lockedToast('shop');return}if(tab)shopTab=tab;window.__scr='shop';SFX.click();
 const dailyDone=S.shop&&S.shop.dailyGift===todayStr();
 const itemCard=it=>`<div class="shopCard">${it.tag?`<span class="shopTag">${it.tag}</span>`:''}
  ${img(A+it.icon,'shopImg')}
  <div class="shopName">${it.name}</div><div class="shopDesc">${it.desc==='REW:ticket5exp10'?rewardIcons({ticket:5,expBooks:10}):it.desc}</div>
  <button class="shopBuy" onclick="shopBuy('${it.id}')">${img(A+'icons/icon-res-gem.png')} <span style="${S.gem<it.cost?'color:#ff4d4d':''}">${it.cost}</span></button></div>`;
 const dailyCard=`<div class="shopCard"><span class="shopTag">每日</span>
  ${img(A+'items/item-gift-box.png','shopImg')}
  <div class="shopName">每日礼包</div><div class="shopDesc">${rewardIcons({fish:500,coin:300})}</div>
  <button class="shopBuy ${dailyDone?'owned':'free'}" onclick="claimDailyGift()">${dailyDone?'明日再来':'免费领取'}</button></div>`;
 const banner=`<div class="shopBanner" onclick="shopBuySkin('daju')">${img(A+'bg/bg-map-autumn.webp','shopBannerBg')}
  <div class="shopBannerTxt"><span class="shopTag">皮肤上新</span>
   <div class="shopBannerName">大橘 · 熔火灶神</div>
   <span class="shopBannerBtn">${img(A+'icons/icon-res-gem.png')} 90</span></div>
  ${img(A+'skins/skin-daju.png','shopBannerImg')}</div>`;
 let body='';
 if(shopTab==='rec')body=banner+`<div class="shopSec">每日精选</div><div class="shopGrid">${dailyCard}${itemCard(SHOP_ITEMS[0])}${itemCard(SHOP_ITEMS[1])}</div>
  <div class="shopSec">皮肤</div><div class="shopGrid">${shopSkinCards()}</div>
  <div class="shopSec">道具</div><div class="shopGrid">${SHOP_ITEMS.filter(i=>i.tab==='item').slice(0,3).map(itemCard).join('')}</div>`;
 else if(shopTab==='gift')body=`<div class="shopSec">礼包</div><div class="shopGrid">${dailyCard}${SHOP_ITEMS.filter(i=>i.tab==='gift').map(itemCard).join('')}</div>`;
 else if(shopTab==='skin')body=banner+`<div class="shopSec">钻石皮肤</div><div class="shopGrid">${shopSkinCards()}</div>
  <div class="shopNote">无尽：阿灰10 · 夜影15 · 雪球20 · 船长25</div>`;
 else body=`<div class="shopSec">宝石</div><div class="shopGrid">${shopGemCards()}</div><div class="shopSec">道具</div><div class="shopGrid">${SHOP_ITEMS.filter(i=>i.tab==='item').map(itemCard).join('')}</div>
  `;
 screen(`${img(A+'bg/bg-map-spring.webp','bgimg')}${resBar()}
  <div style="position:relative;text-align:center;padding-top:104px;z-index:5"><div class="title" style="font-size:56px">商城</div></div>
  <div class="shopTabs">${[['rec','推荐'],['gift','礼包'],['skin','皮肤'],['item','道具']].map(([k,l])=>
   `<span class="${shopTab===k?'on':''}" onclick="showShop('${k}')">${l}</span>`).join('')}</div>
  <div class="shopBody">${body}</div>
  ${bottomNav('shop')}`);
}
function shopBuy(id){const it=SHOP_ITEMS.find(x=>x.id===id);if(!it)return;
 if(S.gem<it.cost){toast('钻石不足，需要 '+it.cost+' 钻石');return}
 S.gem-=it.cost;Object.entries(it.give).forEach(([k,v])=>S[k]=(S[k]||0)+v);
 save();SFX.gacha();toast('购买成功：'+it.name);showShop()}
function claimDailyGift(){if(!S.shop)S.shop={dailyGift:''};
 if(S.shop.dailyGift===todayStr()){toast('今日已领取，明日再来');return}
 S.shop.dailyGift=todayStr();S.fish+=500;S.coin+=300;const gt=weightedPick(GEM_W);addGem(gt,1,1);save();SFX.gacha();
 showShop();{const t=el('div','toast rewardToast',rewardGainHtml({fish:500,coin:300})+`<span class="rewGain">+${img(gemIcon(gt,1))} 1</span>`);stage.appendChild(t);setTimeout(()=>t.remove(),1900)}}
function shopBuySkin(catId){const sk=skinsOf(catId)[1];
 if(ownedSkins(catId).includes(sk.id)){backCtx='shop';showSkins(catId,sk.id);return}
 const r=buySkin(catId,sk.id);if(r.err){toast(r.err);return}
 equipSkin(catId,sk.id);save();SFX.gacha();toast('✨ 获得并穿戴 '+sk.name);showShop('skin')}
/* ===== 对标布局落地：底部导航 / 活跃度 / 邮件 / 角色装备页 / 加载条 ===== */
function bottomNav(active){
 /* 红点铁律：只给可立即领取/处理的事（每日礼包未领、背包礼包未开）；无尽计分次数是常态额度，禁止常亮红点 */
 const shopDot=sysUnlocked('shop')&&!(S.shop&&S.shop.dailyGift===todayStr())?'1':'';
 const bagDot=sysUnlocked('bag')&&bagDotAny()?'1':''; // 新物品未查看/可提升装备/可合成宝石，未开礼包本身不常亮
 const charDot=charDotAny()?'1':''; // 可升级/升星/换装提升战力/镶嵌宝石，处理完消失
 const items=[['shop','icon-shop.webp','商城',sysUnlocked('shop')?'showShop()':"lockedToast('shop')",shopDot],
  ['char','icon-gacha.webp','角色','showChar()',charDot],
  ['battle','icon-chest.webp','战斗','showHome()',''],
  ['endless','icon-rank.webp','无尽','showEndless()',''],
  ['bag','icon-bag.webp','背包',sysUnlocked('bag')?'showBag()':"lockedToast('bag')",bagDot]];
 return `<div class="bottomNav">${items.map(([k,icon,label,act,dot])=>
  `<div class="navItem ${active===k?'on':''}" onclick="${act}">${img(A+'icons2/'+icon)}${dot?'<span class="dot"></span>':''}<label>${label}</label></div>`).join('')}</div>`}
/* 活跃度：领每日任务+25；日活跃宝箱25/50/75/100、周活跃105/210/315/420 */
const ACT_DAILY=[{at:25,reward:{fish:300}},{at:50,reward:{coin:600,expBooks:2}},{at:75,reward:{ticket:1}},{at:100,reward:{gem:5,ticket:1}}];
const ACT_WEEKLY=[{at:105,reward:{fish:1000}},{at:210,reward:{ticket:2,expBooks:5}},{at:315,reward:{gem:10}},{at:420,reward:{gem:20,ticket:3}}];
function weekKeyStr(d=new Date()){const x=new Date(d);x.setHours(0,0,0,0);
 x.setDate(x.getDate()-((x.getDay()+6)%7));return todayStr(x)}
function activityState(){const today=todayStr(),wk=weekKeyStr();
 if(!S.activity)S.activity={date:'',week:'',daily:0,weekly:0,claimedDaily:[],claimedWeekly:[]};
 if(S.activity.date!==today){S.activity.date=today;S.activity.daily=0;S.activity.claimedDaily=[]}
 if(S.activity.week!==wk){S.activity.week=wk;S.activity.weekly=0;S.activity.claimedWeekly=[]}
 return S.activity}
function addActivity(n){const a=activityState();a.daily+=n;a.weekly+=n}
function activityHtml(){const a=activityState();
 const row=(label,val,defs,claimed,kind,color)=>`<div class="actRow">
  <div class="actBadge" style="background:linear-gradient(${color})"><span style="font-size:30px">${val}</span>${label}</div>
  <div style="flex:1;padding-top:40px"><div class="actTrack">
   <div class="actFill" style="width:${Math.min(100,val/defs[defs.length-1].at*100)}%"></div>
   ${defs.map((d,i)=>{const got=claimed.includes(i),ready=!got&&val>=d.at;
     return `<div class="actChest ${got?'got':ready?'ready':''}" style="left:min(${d.at/defs[defs.length-1].at*100}%,calc(100% - 28px))"
      onclick="claimActivity('${kind}',${i})">${img(A+'items/item-chest-'+['blue','purple','red','red'][i]+'.png')}<label>${d.at}</label></div>`}).join('')}
  </div></div></div>`;
 return `<div class="creamPanel actPanel">
  ${row('周活跃',a.weekly,ACT_WEEKLY,a.claimedWeekly,'weekly','#ffb03a,#e83a2a')}
  ${row('日活跃',a.daily,ACT_DAILY,a.claimedDaily,'daily','#8fd45a,#2e8b1f')}
 </div>`}
function claimActivity(kind,i){const a=activityState();
 const defs=kind==='daily'?ACT_DAILY:ACT_WEEKLY,claimed=kind==='daily'?a.claimedDaily:a.claimedWeekly;
 const val=kind==='daily'?a.daily:a.weekly;
 if(claimed.includes(i)){toast('这个活跃宝箱已经领过了');return}
 if(val<defs[i].at){toast(`活跃还差 ${defs[i].at-val}，完成每日任务可增加活跃`);return}
 claimed.push(i);grantReward(defs[i].reward);save();SFX.reward();showTasks();rewardToast(defs[i].reward)}
function claimAllTasks(){let n=0,total={};const keepTab=taskTab;
 for(const tab of['daily','main','achieve']){taskTab=tab;
  for(const x of taskDefs()[tab]){if(x.cur<x.goal||taskClaimed(tab,x.id))continue;
   if(tab==='daily')dailyState().claimed.push(x.id);
   else{if(!S.tasksClaimed)S.tasksClaimed={};S.tasksClaimed[x.id]=1}
   grantReward(x.reward);mergeReward(total,x.reward);addActivity(25);n++}}
 taskTab=keepTab;save();if(n)SFX.reward();showTasks();
 if(n)rewardToast(total,'活跃+'+n*25);else toast('暂无可领取')}
/* 邮件：本地邮件（欢迎/系统）+ 后端邮件（管理员发奖/公告，登录后拉取合并） */
let serverMail=[];
function ensureWelcomeMail(){if(!Array.isArray(S.mail))S.mail=[];
 if(!Array.isArray(S.mailDeleted))S.mailDeleted=[];
 if(S.progress>2&&!S.mailDeleted.includes('welcome')&&!S.mail.some(m=>m.id==='welcome'))
  S.mail.unshift({id:'welcome',title:'欢迎来到灭鼠行动',body:'守住粮仓，挡住鼠潮！这是粮仓镇的一点心意，附件记得领取。通关关卡、完成任务都能获得更多奖励。',
   reward:{fish:500,ticket:2},ts:Date.now(),read:false,claimed:false,src:'local'})}
function allMail(){ensureWelcomeMail();
 const ids=new Set(S.mail.map(m=>m.id)),deleted=new Set(S.mailDeleted||[]);
 return[...S.mail,...serverMail.filter(m=>!ids.has(m.id))].filter(m=>!deleted.has(m.id)).sort((a,b)=>b.ts-a.ts)}
function mailUnread(){return allMail().filter(m=>!m.read).length}
function mailDot(){return allMail().some(m=>!m.read||(m.reward&&Object.keys(m.reward).length&&!m.claimed))} // 未读或附件未领才亮，读完领完消失
async function refreshServerMail(){if(CUR.uid==='guest'||!CloudStore.token)return;
 try{const r=await CloudStore.mailList();serverMail=r.list||[]}
 catch(e){serverMail=[];if(e.status===401)cloudSessionExpired()}}
async function showMail(){SFX.click();await refreshServerMail();
 const list=allMail();
 screen(`${img(mapBg(viewChapter||1),'bgimg')}${resBar()}
 ${backBtn('showHome()')}
 <div style="position:relative;text-align:center;padding-top:104px">
  <div class="title" style="font-size:54px">邮件</div>
  <div style="display:inline-block;background:rgba(16,52,74,.94);border:2.5px solid rgba(245,185,63,.65);border-radius:16px;padding:2px 26px;font-weight:900;color:#ffd76a;font-size:24px">
   ${list.length} 封 · 未读 ${mailUnread()}${CUR.uid==='guest'?' · 登录后可收系统发奖/公告':''}</div>
 </div>
 <div class="creamPanel" style="margin:20px 30px 0;padding:10px 22px;max-height:calc(780px + var(--extra,0px)*.5);overflow-y:auto;overflow-x:hidden;touch-action:pan-y;overscroll-behavior:contain;box-sizing:border-box">
  ${list.length?list.map(m=>`<div class="mailRow ${m.read?'':'unread'}" onclick="openMail('${m.id}')">
   ${m.read?'':'<span class="unreadDot"></span>'}
   ${img(A+'icons2/icon-mail.webp','','width:84px;height:84px;object-fit:contain;flex:0 0 auto')}
   <div style="flex:1;min-width:0">
    <div style="font-weight:900;color:#fff3dc;font-size:27px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${m.title}</div>
    <div style="font-weight:700;color:#ffd76a;font-size:22px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${m.body||''}</div>
    <div style="font-weight:800;color:#b98d55;font-size:20px">${new Date(m.ts).toLocaleDateString()}${m.reward&&Object.keys(m.reward).length?(m.claimed?' · 附件已领取':' · 有附件奖励'):''}</div>
   </div>
   ${m.reward&&Object.keys(m.reward).length&&!m.claimed?'<div class="miniBtn gold">领取</div>':''}
  </div>`).join('')
  :'<div style="text-align:center;padding:60px 0;font-weight:900;color:#ffd76a;font-size:27px">暂无邮件</div>'}
 </div>
 <div style="display:flex;gap:16px;justify-content:center;margin-top:18px">
  ${btn('一键领取','btn-primary','claimAllMail()','style="width:280px"')}
  ${btn('删除已读','btn-secondary','deleteReadMail()','style="width:260px"')}
 </div>
 <div id="mailBox"></div>${bottomNav('battle')}`)}
function openMail(id){const m=allMail().find(x=>x.id===id);if(!m)return;
 if(m.src==='local'||S.mail.some(x=>x.id===id)){const lm=S.mail.find(x=>x.id===id);if(lm)lm.read=true;save()}
 else{const sm=serverMail.find(x=>x.id===id);if(sm)sm.read=true;
  CloudStore.mailRead(id).catch(()=>{})}
 const hasReward=m.reward&&Object.keys(m.reward).length;
 $('#mailBox').innerHTML=`<div class="modal" style="z-index:85"><div class="creamPanel" style="padding:34px 40px;width:640px;text-align:center">
  ${img(A+'icons2/icon-mail.webp','','width:120px;height:120px;object-fit:contain')}
  <div class="title" style="font-size:42px;color:#ffd76a;text-shadow:none">${m.title}</div>
  <div style="font-weight:700;color:#fff3dc;font-size:25px;line-height:1.6;text-align:left;margin-top:14px">${m.body||''}</div>
  ${hasReward?`<div style="margin-top:18px;font-weight:900;color:#fff3dc;font-size:26px">${rewardIcons(m.reward)}</div>`:''}
  <div style="display:flex;gap:16px;justify-content:center;margin-top:24px">
   ${hasReward&&!m.claimed?btn('领取','btn-primary',`claimMail('${m.id}')`,'style="width:280px"'):''}
   ${btn('关闭','btn-secondary',"document.querySelector('#mailBox').innerHTML='';showMail()",'style="width:220px"')}
  </div></div></div>`}
async function claimMail(id){const m=allMail().find(x=>x.id===id);if(!m||m.claimed)return;
 let reward=m.reward;
 if(!(m.src==='local'||S.mail.some(x=>x.id===id))){
  try{const r=await CloudStore.mailClaim(id);reward=r.reward;
   const sm=serverMail.find(x=>x.id===id);if(sm){sm.claimed=true;sm.read=true}}
  catch(e){toast(e.message||'领取失败');return}}
 else{const lm=S.mail.find(x=>x.id===id);lm.claimed=true;lm.read=true}
 grantReward(reward||{});save();SFX.reward();showMail();rewardToast(reward||{})}
async function claimAllMail(){let n=0,total={};
 for(const m of allMail()){if(!m.reward||!Object.keys(m.reward).length||m.claimed)continue;
  if(m.src==='local'||S.mail.some(x=>x.id===m.id)){
   const lm=S.mail.find(x=>x.id===m.id);lm.claimed=true;lm.read=true;grantReward(m.reward);mergeReward(total,m.reward);n++}
  else{try{const r=await CloudStore.mailClaim(m.id);grantReward(r.reward);mergeReward(total,r.reward);
    const sm=serverMail.find(x=>x.id===m.id);if(sm){sm.claimed=true;sm.read=true}n++}catch(e){}}}
 save();if(n)SFX.reward();showMail();
 if(n)rewardToast(total);else toast('暂无可领取')}
async function deleteReadMail(){
 const keep=m=>!m.read||(m.reward&&Object.keys(m.reward).length&&!m.claimed);
 if(!Array.isArray(S.mailDeleted))S.mailDeleted=[];
 // 删掉的本地邮件记墓碑，否则欢迎邮件会被 ensureWelcomeMail 当新邮件重新生成（未读/未领重置）
 S.mail.filter(m=>!keep(m)).forEach(m=>{if(!S.mailDeleted.includes(m.id))S.mailDeleted.push(m.id)});
 S.mail=S.mail.filter(keep);
 serverMail=serverMail.filter(keep);
 // 等服务端删完再刷新列表，避免 showMail 拉取抢跑把已删服务端邮件拉回来
 if(CUR.uid!=='guest'&&CloudStore.token){try{await CloudStore.mailDeleteRead()}catch(e){}}
 save();SFX.click();showMail();toast('已删除已读邮件（未领附件的保留）')}
/* 角色页只放穿戴（2027-01-02）：空位只显示位置、底框占满、小格分页、粗绿箭头、点已穿进强化/宝石二级页 */
let charEquipPage=0,charDrop=null; // 装备小下拉：{uid}候选/{slot}已穿
const greenUpArrow='<span class="greenUp">'+powerArrowSvg(true,30)+'</span>'; // 与战力提升同一粗实心绿箭头
const gemIcon=(t,lv)=>A+'gems/gem-'+t+'-'+lv+'.webp';
function betterEquipExists(cid,slot,cur){return S.bag.some(b=>b.slot===slot&&!equipOwner(b.uid)&&equipScore(cid,b)>(cur?equipScore(cid,cur):0))}
function showChar(id){window.__scr='char';if(id){S.selCat=id;charEquipPage=0;charDrop=null}const cid=S.selCat||S.lineup[0],c=catById(cid),st=S.cats[cid];
 const eq=catEquipOf(cid),owned=CATS.filter(x=>S.cats[x.id].owned);
 const cells=SLOTS.map(s=>{const it=S.bag.find(b=>b.uid===eq[s.id]),g=gemSockOf(cid)[s.id],en=enhanceLv(cid,s.id);
  if(!it)return `<div class="charEquipCell empty" onclick="toast('点下方装备直接穿戴')">
   ${betterEquipExists(cid,s.id,null)?greenUpArrow:''}<div class="slotNameOnly">${s.name}</div>
   ${en?`<span class="enhTag">+${en}</span>`:''}${g?img(gemIcon(g.type,g.lv),'gemMini'):''}</div>`;
  return `<div class="charEquipCell" style="border-color:${Q_COLOR[it.q]}" onclick="charDrop={slot:'${s.id}'};showChar()">
   <span class="tier">${equipTierLabel(it)}</span>${betterEquipExists(cid,s.id,it)?greenUpArrow:''}
   ${img(A+'equip/equip-'+s.id+'.png','eq')}
   <div class="slotName">${s.name}</div>
   ${en?`<span class="enhTag">+${en}</span>`:''}${g?img(gemIcon(g.type,g.lv),'gemMini'):''}</div>`}).join('');
 const cands=[...S.bag].filter(b=>!equipOwner(b.uid))
  .sort((a,b)=>((b.tier||1)-(a.tier||1))||equipScore(cid,b)-equipScore(cid,a));
 const pages=Math.max(1,Math.ceil(cands.length/24));charEquipPage=clamp(charEquipPage,0,pages-1);
 const pageItems=cands.slice(charEquipPage*24,charEquipPage*24+24);
 const pageNew={};pageItems.forEach(it=>pageNew[it.uid]=cellIsNew({key:'equip:'+it.uid,cat:'equip',num:1}));markCellsSeen(pageItems.map(it=>({key:'equip:'+it.uid,cat:'equip',num:1})));
 const grid=pageItems.map(it=>{const cur=S.bag.find(b=>b.uid===eq[it.slot]);
  const better=equipScore(cid,it)>(cur?equipScore(cid,cur):0);
  const isNew=pageNew[it.uid];
  return `<div class="bagCellS" style="border-color:${Q_COLOR[it.q]}" title="${equipName(it)}" onclick="charDrop={uid:${it.uid}};showChar()">
   <span class="tier">${equipTierLabel(it)}</span>${isNew?'<span class="newBadge">NEW</span>':''}${better?`<span class="greenUp" style="top:${isNew?34:2}px">${powerArrowSvg(true,30)}</span>`:''}
   ${img(A+'equip/equip-'+it.slot+'.png','ic')}<div class="nm">${SLOTS.find(x=>x.id===it.slot).name}</div></div>`}).join('');
 let dropHtml='';
 if(charDrop){
  const dit=charDrop.uid?S.bag.find(b=>b.uid===charDrop.uid):S.bag.find(b=>b.uid===eq[charDrop.slot]);
  if(dit){const cur=S.bag.find(b=>b.uid===eq[dit.slot]),isWorn=cur&&cur.uid===dit.uid;
   const diff=Math.round(equipScore(cid,dit)-(cur&&!isWorn?equipScore(cid,cur):0));
   dropHtml=`<div class="equipDropMask" onclick="charDrop=null;showChar()"></div>
   <div class="equipDrop">
    <div style="display:flex;align-items:center;gap:14px">
     <div class="bagCellS" style="width:92px;height:92px;flex:0 0 auto;border-color:${Q_COLOR[dit.q]}"><span class="tier">${equipTierLabel(dit)}</span>${img(A+'equip/equip-'+dit.slot+'.png','ic')}<div class="nm">${SLOTS.find(x=>x.id===dit.slot).name}</div></div>
     <div style="flex:1;text-align:left"><div style="font-weight:900;color:${Q_COLOR[dit.q]};font-size:28px">${equipName(dit)}</div>
     <div style="font-weight:800;color:#fff3dc;font-size:23px;margin-top:4px">${[['atk','攻击'],['crit','暴击'],['hp','生命'],['heal','治疗']].filter(([k])=>dit[k]).map(([k,l])=>l+' '+dit[k]+(k==='crit'?'%':'')).join(' · ')}</div>
     ${!isWorn&&diff?`<div style="font-weight:900;font-size:25px">🔥 ${powerDiffHtml(0,diff,26)}</div>`:''}</div>
    </div>
    <div style="display:flex;gap:12px;margin-top:16px">
     ${isWorn?`<div class="bigGoldBtn sub" style="flex:1;margin:0;padding:14px 0" onclick="doUnequipChar('${cid}','${dit.slot}')">卸下</div>`
       :`<div class="bigGoldBtn" style="flex:1;margin:0;padding:14px 0" onclick="doWearChar('${cid}',${dit.uid})">${cur?'替换':'装备'}</div>`}
     <div class="bigGoldBtn sub" style="flex:1;margin:0;padding:14px 0" onclick="charDrop=null;showChar()">取消</div>
    </div>
   </div>`}
 }
 screen(`${img(mapBg(viewChapter||1),'bgimg')}${resBar()}
 <div style="position:relative;display:flex;gap:16px;margin:calc(var(--sat,0px) + 108px) 26px 0;z-index:6">
  <div style="flex:1;text-align:center">
   <div style="display:flex;gap:10px;justify-content:center;margin-bottom:6px">
    ${owned.map(x=>`<div style="cursor:pointer;position:relative;opacity:${x.id===cid?1:.6}" onclick="showChar('${x.id}')">
     ${img(A+'avatars/avatar-'+x.id+'.png','','width:64px;height:64px;border-radius:50%;border:4px solid '+(x.id===cid?'#ffd23e':CLS[x.cls].color)+';object-fit:cover')}${actDotHtml(charAction(x.id).any)}</div>`).join('')}
   </div>
   ${img(A+(isPremiumSkin(equippedSkin(cid))?equippedSkin(cid).img:'portraits/portrait-'+cid+'.png'),'','width:330px;height:400px;object-fit:contain;filter:drop-shadow(0 0 24px '+equippedSkin(cid).fx.aura+')')}
   <div>${powerBadgeHtml(catPower(cid),'',32)}</div>
   <div style="font-weight:900;color:#fff;text-shadow:2px 2px 0 #8a4b12;font-size:26px;margin-top:8px">${c.name} · ${c.rarity} ${c.role} · Lv.${st.lv} ${'★'.repeat(st.star)}</div>
   <div style="display:flex;gap:12px;justify-content:center;margin-top:10px">
    <div class="miniBtn" style="position:relative" onclick="backCtx='char';showDetail('${cid}')">升级${actDotHtml(charAction(cid).level||charAction(cid).star)}</div>
    <div class="miniBtn gold" onclick="backCtx='char';showSkins('${cid}')">✨ 皮肤</div>
    <div class="miniBtn" onclick="backCtx='char';showLineup()">阵容</div>
   </div>
  </div>
  <div><div class="charEquipGrid">${cells}</div>
   <div class="bigGoldBtn" style="position:relative" onclick="doAutoWearChar('${cid}')">一键穿戴${actDotHtml(charAction(cid).equip)}</div>
   <div style="display:flex;gap:12px">
    <div class="bigGoldBtn sub" style="flex:1;padding:13px 0;font-size:30px" onclick="backCtx='char';showEnhance('${cid}',wearSlot,'enhance')">强化</div>
    <div class="bigGoldBtn sub" style="flex:1;padding:13px 0;font-size:30px;position:relative" onclick="backCtx='char';showEnhance('${cid}',wearSlot,'gem')">宝石${actDotHtml(charAction(cid).gem)}</div>
   </div>
  </div>
 </div>
 <div class="creamPanel charEquipPanel">
  <div style="display:flex;align-items:center;gap:14px">
   <span style="font-weight:900;color:#ffd76a;font-size:28px;flex:1">◆ 装备 ${cands.length}</span>
   <span class="miniBtn gold" style="font-size:25px;padding:8px 22px" onclick="doSortBag(true);showChar('${cid}');toast('已整理')">一键整理</span>
  </div>
  <div class="bagGrid6" style="margin-top:12px">
   ${grid||'<div style="grid-column:span 6;text-align:center;font-weight:900;color:#ffd76a;font-size:25px;padding:60px 0">暂无装备 · 通关掉落</div>'}
  </div>
  ${pages>1?`<div class="equipPager">
   <span class="pageArrow ${charEquipPage===0?'off':''}" onclick="charEquipPage--;showChar()">${arrowSvg('left',24,'#fff')}</span>
   ${Array.from({length:pages},(_,i)=>`<span class="pageDot ${i===charEquipPage?'on':''}"></span>`).join('')}
   <span class="pageArrow ${charEquipPage>=pages-1?'off':''}" onclick="charEquipPage++;showChar()">${arrowSvg('right',24,'#fff')}</span></div>`:''}
 </div>
 <div id="giftBox"></div>${dropHtml}
 ${bottomNav('char')}`)}
function doWearChar(cid,uid){charDrop=null;const before=catPower(cid),r=wearEquipTo(cid,uid);
 if(r.err){toast(r.err);return}SFX.level();showChar(cid);
 powerToast(before,catPower(cid))}
function doUnequipChar(cid,slot){charDrop=null;const before=catPower(cid);unequipFrom(cid,slot);SFX.click();showChar(cid);
 powerToast(before,catPower(cid))}
function doAutoWearChar(cid){const r=autoEquipCat(cid);save();SFX.level();showChar(cid);
 powerToast(r.before,r.after)}

/* 强化/宝石二级页（顶双页签+主面板全宽+下方六部位横排；宝石选格后点镶嵌，无文字描述；强化绑部位+15只耗金币失败不掉级；宝石4合1最高6级） */
let enhTab='enhance',gemTypeSel='atk',gemSelLv=0;
function showEnhance(catId,slot,tab){if(catId)S.selCat=catId;if(slot)wearSlot=slot;if(tab)enhTab=tab;
 const id=S.selCat,c=catById(id),eq=catEquipOf(id),cur=S.bag.find(b=>b.uid===eq[wearSlot]);
 const e=enhanceOf(id,wearSlot),g=gemSockOf(id)[wearSlot];
 const left=SLOTS.map(s=>{const it=S.bag.find(b=>b.uid===eq[s.id]),en=enhanceLv(id,s.id),gg=gemSockOf(id)[s.id];
  return `<div class="enhSlot ${wearSlot===s.id?'on':''} ${it?'':'empty'}" style="${it?'border-color:'+Q_COLOR[it.q]:''}" onclick="showEnhance('${id}','${s.id}')">
   ${it?img(A+'equip/equip-'+s.id+'.png',''):''}<div class="enhSlotName">${s.name}</div>
   <div class="enhSlotLv">+${en}</div>${gg?img(gemIcon(gg.type,gg.lv),'gemMini'):''}</div>`}).join('');
 let right='';
 if(enhTab==='enhance'){
  const mul=1+e.lv*.02,nextMul=1+(e.lv+1)*.02,rate=enhanceRate(id,wearSlot),cost=enhanceCost(e.lv);
  const statRow=(k,label,unit)=>cur&&cur[k]?`<div class="upStatRow"><span>${label}</span><b>${Math.round(cur[k]*fitMul(id,cur)*mul)}${unit}</b>${e.lv<15?`<span class="upArrow">${arrowSvg('right',22,'#3DDC5A')}</span><b class="upNext">${Math.round(cur[k]*fitMul(id,cur)*nextMul)}${unit}</b>`:''}</div>`:'';
  right=`<div class="enhMain">
   ${cur?`<div style="position:relative;width:150px;height:150px;margin:0 auto">
     ${img(U+'ui-quality-'+cur.q+'.png','','position:absolute;inset:0;width:100%;height:100%;object-fit:fill')}
     ${img(A+'equip/equip-'+cur.slot+'.png','','position:absolute;inset:14px;width:122px;height:122px;object-fit:contain')}
     <span class="tier" style="position:absolute;top:2px;left:4px;background:#f5a623;color:#fff;font-weight:900;font-size:20px;border-radius:8px;padding:0 10px">${equipTierLabel(cur)}</span></div>
    <div style="font-weight:900;color:${Q_COLOR[cur.q]};font-size:32px;margin-top:8px">${equipName(cur)}</div>`
   :`<div class="enhEmptyBox">${SLOTS.find(s=>s.id===wearSlot).name}</div>
     <div style="font-weight:900;color:#ffd76a;font-size:26px;margin-top:8px">未穿戴 · 可先强化</div>`}
   <div style="font-weight:900;font-size:44px;color:#ffd76a;margin-top:6px">+${e.lv}${e.lv<15?` <span style="vertical-align:-4px">${arrowSvg('right',30,'#FFF3DC')}</span> <span style="color:#3ddc5a">+${e.lv+1}</span>`:''}</div>
   <div class="forgeDia big">${'◆'.repeat(e.lv)}<i>${'◆'.repeat(15-e.lv)}</i></div>
   <div style="margin-top:10px">${statRow('atk','攻击','')}${statRow('crit','暴击','%')}${statRow('hp','生命','')}${statRow('heal','治疗','')}</div>
   ${e.lv<15?`<div class="rateBar"><div style="width:${rate}%"></div></div>
   <div style="font-weight:900;color:#fff3dc;font-size:26px;margin-top:6px">成功率 ${rate}%${e.luck?` <span style="color:#3ddc5a">幸运+${e.luck}%</span>`:''}</div>
   <div style="font-weight:900;color:#fff3dc;font-size:27px;margin-top:8px">${spendIcon('icon-res-coin',cost,S.coin)}</div>
   <div class="bigGoldBtn" style="margin-top:12px;padding:16px 0" onclick="doEnhance('${id}','${wearSlot}')">强化</div>
   <div style="font-weight:800;color:#9fc3d8;font-size:22px;margin-top:10px">失败不掉级 · 幸运+5%</div>`
   :`<div style="font-weight:900;color:#ffd76a;font-size:30px;margin-top:14px">已满级 +15</div>`}
  </div>`;
 }else{
  const def=GEM_DEFS[gemTypeSel],bag=gemBag()[gemTypeSel];
  if(gemSelLv&&!bag[gemSelLv-1])gemSelLv=0;
  const slotName=SLOTS.find(x=>x.id===wearSlot).name;
  right=`<div class="enhMain">
   <div style="display:flex;align-items:center;justify-content:center;gap:28px">
    <div style="text-align:center">${cur?`<div style="position:relative;width:150px;height:150px">${img(U+'ui-quality-'+cur.q+'.png','','position:absolute;inset:0;width:100%;height:100%;object-fit:fill')}${img(A+'equip/equip-'+cur.slot+'.png','','position:absolute;inset:14px;width:122px;height:122px;object-fit:contain')}<span class="tier" style="position:absolute;top:2px;left:4px;background:#f5a623;color:#fff;font-weight:900;font-size:20px;border-radius:8px;padding:0 10px">${equipTierLabel(cur)}</span></div><div style="font-weight:900;color:${Q_COLOR[cur.q]};font-size:28px;margin-top:6px">${equipName(cur)}</div>`:`<div class="enhEmptyBox">${slotName}</div>`}</div>
    <span>${arrowSvg('right',36,'#3DDC5A')}</span>
    <div style="text-align:center">${g?`${img(gemIcon(g.type,g.lv),'','width:150px;height:150px;object-fit:contain;border-radius:24px')}<div style="font-weight:900;color:${GEM_DEFS[g.type].color};font-size:28px;margin-top:6px">${GEM_DEFS[g.type].stat} ${g.lv}级 <span style="color:#3ddc5a">+${gemValue(g.type,g.lv)}${GEM_DEFS[g.type].unit||''}</span></div>`:`<div class="gemHole"></div>`}</div>
   </div>
   <div style="display:flex;gap:12px;justify-content:center;margin-top:20px">
    ${GEM_TYPES.map(t=>`<div class="gemTypeBtn ${gemTypeSel===t?'on':''}" onclick="gemTypeSel='${t}';gemSelLv=0;showEnhance('${id}','${wearSlot}','gem')">
      ${img(gemIcon(t,3),'')}<span style="color:${GEM_DEFS[t].color}">${GEM_DEFS[t].stat}</span></div>`).join('')}
   </div>
   <div class="gemGrid">
    ${bag.map((n,i)=>`<div class="bagCellS ${n?'':'dim'} ${gemSelLv===i+1?'gemSel':''}" style="border-color:${def.color}" ${n?`onclick="gemSelLv=${i+1};showEnhance('${id}','${wearSlot}','gem')"`:''}>
      ${img(gemIcon(gemTypeSel,i+1),'ic')}<span class="num">${n}</span><div class="nm">${i+1}级</div></div>`).join('')}
   </div>
   <div class="bigGoldBtn ${gemSelLv?'':'gemBtnOff'}" style="margin-top:18px;padding:16px 0" ${gemSelLv?`onclick="doSocketGem('${id}','${wearSlot}','${gemTypeSel}',${gemSelLv})"`:''}>${g?'替换镶嵌':'镶嵌'}</div>
   <div style="display:flex;gap:12px;margin-top:12px">
    ${g?`<div class="bigGoldBtn sub" style="flex:1;padding:13px 0" onclick="doUnsocketGem('${id}','${wearSlot}')">卸下</div>`:''}
    <div class="bigGoldBtn sub" style="flex:1;padding:13px 0" onclick="doSynthGems()">一键合成</div>
   </div>
  </div>`;
 }
 screen(`${img(A+'bg/bg-home-2x.webp','bgimg')}${resBar()}
 ${backBtn(`showChar('${id}')`)}
 <div style="position:relative;text-align:center;padding-top:104px">
  <div class="title" style="font-size:48px">强化 · 宝石</div>
  <div style="font-weight:900;color:#ff7a2a;font-size:28px;text-shadow:2px 2px 0 #5a2400">${c.name} 战力 ${catPower(id)}</div>
 </div>
 <div class="enhTabs">
  <div class="enhTab ${enhTab==='enhance'?'on':''}" onclick="showEnhance('${id}','${wearSlot}','enhance')">强化</div>
  <div class="enhTab ${enhTab==='gem'?'on':''}" onclick="showEnhance('${id}','${wearSlot}','gem')">宝石</div>
 </div>
 <div class="enhLayout"><div class="creamPanel enhRight">${right}</div><div class="enhBottom">${left}</div></div>
 <div id="giftBox"></div>${bottomNav('char')}`)}
function doEnhance(id,slot){const before=catPower(id),r=tryEnhance(id,slot);
 if(r.err){toast(r.err);return}
 if(r.ok){SFX.level();powerToast(before,catPower(id))}
 else{SFX.click();toast(`强化失败，金币-${r.cost}，幸运+5%（下次 ${enhanceRate(id,slot)}%）`)}
 showEnhance(id,slot,'enhance')}
function doSocketGem(id,slot,t,lv){gemSelLv=0;const before=catPower(id),r=socketGem(id,slot,t,lv);
 if(r.err){toast(r.err);return}SFX.level();showEnhance(id,slot,'gem');
 powerToast(before,catPower(id))}
function doUnsocketGem(id,slot){const before=catPower(id),r=unsocketGem(id,slot);
 if(r.err){toast(r.err);return}SFX.click();showEnhance(id,slot,'gem');powerToast(before,catPower(id))}
function doSynthGems(){const n=synthGems();SFX.gacha();
 if(window.__scr==='bag')showBag('gem');else showEnhance(S.selCat,wearSlot,'gem');
 toast(n?`合成 ${n} 颗高级宝石`:'没有满4颗的同级宝石')}
function showEquipUp(catId,slot){showEnhance(catId,slot,'enhance')} // 兼容旧入口
/* 加载进度条：真实预加载资源计数 + 最短展示，头像随进度移动 */
async function showLoading(label){
 screen(`<div class="loadingWrap">
  <div class="title" style="font-size:64px">灭鼠行动</div>
  <div style="font-weight:900;color:#ffd76a;font-size:27px;margin-top:6px">${label||'加载中…'}</div>
  ${img(A+'cats/cat-daju.png','','width:300px;height:300px;object-fit:contain;margin-top:18px')}
  <div class="loadingBar">${img(A+'avatars/avatar-daju.png','loadingCat','left:0%')}
   <div class="loadingFill" id="loadFill"></div></div>
  <div id="loadPct" style="font-weight:900;color:#fff3dc;font-size:28px;margin-top:14px">0%</div>
  <div style="font-weight:800;color:#ffd76a;font-size:23px;margin-top:8px">点敌人集火</div>
 </div>`);
 const t0=Date.now();let done=0;const total=24;
 const tick=setInterval(()=>{done=Math.min(total-2,done+1);paint()},60);
 const paint=()=>{const pct=Math.round(done/total*100);
  const f=$('#loadFill'),p=$('#loadPct'),cat=document.querySelector('.loadingCat');
  if(f)f.style.width=pct+'%';if(p)p.textContent=pct+'%';if(cat)cat.style.left=pct+'%'};
 await preload();clearInterval(tick);done=total;paint();
 const wait=Math.max(0,650-(Date.now()-t0));
 if(wait)await new Promise(r=>setTimeout(r,wait))}


// 启动：有登录会话直接进主界面，否则先登录页（可游客进入）
if(DB.session&&DB.accounts[DB.session]){showHome();
 if(CloudStore.baseUrl&&CloudStore.token)CloudStore.pullSave().then(r=>{
  if(r&&r.granted&&r.granted.length){if(r.data&&r.data.cats){S=migrateSave(r.data);DB.saves[CUR.uid]=S;LocalStore.write(DB)}
   showHome();toast('管理员发放已到账（'+r.granted.length+'笔）')}
 }).catch(e=>{if(e.status===401)cloudSessionExpired()});
}else showLogin('login');
ASSET_MANIFEST_READY.then(changed=>{if(changed&&!B){if(DB.session&&DB.accounts[DB.session])showHome();else showLogin('login')}});

// 资源管理器：全游戏唯一资源入口。槽位→内置文件，远程清单（后台发布）按槽位覆盖；
// 拉不到清单/坏图自动回退内置，绝不白屏。旧代码传 assets/... 路径也会经此解析到槽位，
// 因此后台换任一图标/背景/角色图，全页面一键生效（下次启动/刷新）。
const ASSET_BY_SLOT={},ASSET_BY_PATH={};
const ASSET_ALIASES=(typeof ASSET_SLOT_ALIASES!=='undefined'?ASSET_SLOT_ALIASES:{});
const assetCanon=slot=>ASSET_ALIASES[slot]||slot;
(typeof ASSET_SLOTS!=='undefined'?ASSET_SLOTS:[]).forEach(s=>{ASSET_BY_SLOT[s.slot]=s;ASSET_BY_PATH[s.builtin]=s.slot;
 // 变体路径（ui2/旧版/SVG源）全部映射到同一逻辑资源：旧代码引用任一变体，换图都生效
 (s.variants||[]).forEach(v=>{ASSET_BY_PATH[v.path]=s.slot})});
Object.entries(typeof ASSET_PATH_ALIASES!=='undefined'?ASSET_PATH_ALIASES:{}).forEach(([p,slot])=>{ASSET_BY_PATH[p]=slot});
let ASSET_REMOTE={},ASSET_MANIFEST_VERSION=0;
const ASSET_ICON_SIZES={xs:28,sm:34,md:44,lg:64,xl:96};
function assetApiBase(){try{const v=localStorage.getItem('catvsrat-api');
 return(!v||v==='https://catvsrat.go.altare.global')?'http://localhost:8893':v.replace(/\/$/,'')}
 catch(e){return'http://localhost:8893'}}
function assetUrl(slotOrPath){
 if(!slotOrPath)return slotOrPath;
 const s=String(slotOrPath);
 if(/^(https?:|data:|blob:)/.test(s))return s;
 const slot=assetCanon(ASSET_BY_SLOT[s]||ASSET_ALIASES[s]?s:ASSET_BY_PATH[s.replace(/^\.\//,'')]);
 if(slot&&ASSET_REMOTE[slot])return ASSET_REMOTE[slot];
 if(slot&&ASSET_BY_SLOT[slot])return ASSET_BY_SLOT[slot].builtin;
 return s}
function assetIcon(slot,size='md',style=''){const px=ASSET_ICON_SIZES[size]||size;
 slot=assetCanon(slot);return `<img src="${assetUrl(slot)}" style="width:${px}px;height:${px}px;object-fit:contain;${style}" draggable="false" decoding="async" onerror="this.onerror=null;this.src='${ASSET_BY_SLOT[slot]?ASSET_BY_SLOT[slot].builtin:''}'">`}
function assetFallbackImg(el){const slot=ASSET_BY_PATH[(el.getAttribute('data-builtin')||'')];
 if(slot&&el.src!==new URL(ASSET_BY_SLOT[slot].builtin,location.href).href){el.onerror=null;el.src=ASSET_BY_SLOT[slot].builtin}}
async function loadAssetManifest(){
 try{const ctl=new AbortController();const tm=setTimeout(()=>ctl.abort(),1500);
  const r=await fetch(assetApiBase()+'/api/assets/manifest',{signal:ctl.signal});clearTimeout(tm);
  if(!r.ok)return false;const j=await r.json();
  ASSET_MANIFEST_VERSION=j.version||0;ASSET_REMOTE={};
  Object.entries(j.slots||{}).forEach(([raw,v])=>{const slot=assetCanon(raw);if(ASSET_BY_SLOT[slot]&&v&&v.url)
   ASSET_REMOTE[slot]=/^https?:/.test(v.url)?v.url:assetApiBase()+v.url});
  // CSS 按下态等走变量注入，换图同样生效。必须注入绝对 URL：CSS 变量里的相对
  // url() 会按使用它的样式表目录（src/ui/）解析，assets/... 会变成 src/ui/assets/...
  // 404 破图（2027-01-02 战斗倍速按钮按下时底图消失，文件本身都在）。
  const root=document.documentElement.style;
  [['--asset-ui-btn-primary-pressed','ui.btn.primary.pressed'],
   ['--asset-ui-btn-secondary-pressed','ui.btn.secondary.pressed'],
   ['--asset-ui-btn-icon-pressed','ui.btn.icon.pressed']]
   .forEach(([v,slot])=>root.setProperty(v,`url("${new URL(assetUrl(slot),location.href).href}")`));
  return Object.keys(ASSET_REMOTE).length>0}catch(e){return false}}
const ASSET_MANIFEST_READY=loadAssetManifest();

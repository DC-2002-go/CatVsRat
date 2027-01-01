// 数据注册表（数据驱动）：新增猫/鼠/技能/关卡/道具只需在对应 data/*.js 里 register 一条 + 放素材，不改逻辑代码
// 设计参考网游配置表：静态数据与行为参数分离，行为用 type 枚举组件化（弹道 kind / 大招 ultType / 被动 passive）
const A='assets/model/', U='assets/runtime/ui/';
const REG={cats:[],rats:{},skills:[],levels:[],items:{},bonds:[],activities:[]};
const _ids=new Set();
function _reg(kind,def,required){
  if(!def||!def.id)throw new Error(kind+' 配置缺 id');
  const key=kind+':'+def.id;
  if(_ids.has(key))throw new Error('重复注册 '+key);
  required.forEach(f=>{if(def[f]===undefined)throw new Error(key+' 缺字段 '+f)});
  _ids.add(key);return def;
}
// 猫：素材按 id 约定路径 cats/cat-{id}.png、portraits/portrait-{id}.png、avatars/avatar-{id}.png
function registerCat(def){REG.cats.push(_reg('cat',def,['name','role','cls','rarity','q','atk','hp','spd','crit','elem','ult','shot','atkStyle','ultType']));return def}
// 鼠：img 为 rats/{img}.png；unlock=解锁关卡 weight=刷怪权重 boss/elite 为特殊刷怪标记
function registerRat(def){REG.rats[def.id]=_reg('rat',def,['img','hp','spd','dmg','exp','scale']);return def}
function registerSkill(def){REG.skills.push(_reg('skill',def,['name','elem','icon','desc','tag','apply']));return def}
function registerLevel(def){REG.levels.push(_reg('level',{...def,id:'lv'+def.n},['n','name','rec','total','dur','hp','dmg','spd','x','y']));return def}
function registerItem(def){REG.items[def.id]=_reg('item',def,['name','cat','icon','desc','reward']);return def}
function registerBond(def){REG.bonds.push(def);return def}
// 活动：加活动只在 data/activities.js registerActivity 一条（claim 领取型配 reward+period，page 页面型配 open 函数名）
function registerActivity(def){_reg('activity',def,['name','icon','type']);
  if(def.type==='claim'&&!def.reward)throw new Error('activity:'+def.id+' claim 型缺 reward');
  if(def.type==='page'&&!def.open)throw new Error('activity:'+def.id+' page 型缺 open');
  if(def.type!=='claim'&&def.type!=='page')throw new Error('activity:'+def.id+' type 须为 claim/page');
  REG.activities.push(def);return def}

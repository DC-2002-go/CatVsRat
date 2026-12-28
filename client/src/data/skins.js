// 皮肤系统（用户要求：皮肤只增加特效，不增加数值）
// 每只角色 3 套：默认（初始拥有）/ 钻石兑换 / 无尽里程碑解锁；活动皮肤预留 source:'event' 往表里加即可。
// 皮肤只改表现层：光环色、弹道/拖尾色、枪口闪光、大招光效、入场光效、立绘色相（hue-rotate 换色现有切图，不生图）。
// 严禁往皮肤配置加 atk/hp/crit/power 等数值字段——战力公式不读皮肤，validate-data 会校验。
// fx: aura 光环 / shot 弹道主色 / core 弹芯 / muzzle 枪口 / ult 大招 / entry 入场 / hue 立绘色相偏移(deg) / sat 饱和度
const SKIN_SOURCE_LABEL={default:'初始拥有',gem:'钻石兑换',milestone:'无尽里程碑',event:'活动限定（预留）'};
const SKINS={
 daju:[
  {id:'daju-default',name:'粮仓重炮',source:'default',desc:'原版重炮，橙色炮火',fx:{aura:'#ffb03a',shot:'#ff8a2a',core:'#fff3c8',muzzle:'#ffb03a',ult:'#ff9a2a',entry:'#ffb03a',hue:0,sat:1}},
  {id:'daju-ember',name:'熔火炮手',source:'gem',price:60,desc:'熔岩光环，炮弹拖出火星尾迹',fx:{aura:'#ff4a1a',shot:'#ff3a0a',core:'#ffe9a8',muzzle:'#ff6a2a',ult:'#ff4a1a',entry:'#ff5a2a',hue:-18,sat:1.25}},
  {id:'daju-gold',name:'丰收金炮',source:'milestone',wave:10,desc:'金色丰收光环，大招金光爆发',fx:{aura:'#ffd23e',shot:'#ffc81a',core:'#ffffff',muzzle:'#ffe98a',ult:'#ffd23e',entry:'#ffd23e',hue:22,sat:1.15}},
 ],
 yeying:[
  {id:'yeying-default',name:'暗影刺客',source:'default',desc:'原版紫电弩箭',fx:{aura:'#b45aff',shot:'#b45aff',core:'#f3e2ff',muzzle:'#c98aff',ult:'#b45aff',entry:'#b45aff',hue:0,sat:1}},
  {id:'yeying-neon',name:'霓虹夜行',source:'gem',price:60,desc:'粉紫霓虹光环，弩箭拖尾更亮',fx:{aura:'#ff4ad8',shot:'#ff2ac8',core:'#ffffff',muzzle:'#ff8ae8',ult:'#ff4ad8',entry:'#ff4ad8',hue:38,sat:1.3}},
  {id:'yeying-void',name:'虚空猎手',source:'milestone',wave:15,desc:'深蓝虚空光环，大招暗影扩散',fx:{aura:'#3a6aff',shot:'#2a4aff',core:'#cfe0ff',muzzle:'#7ea2ff',ult:'#3a6aff',entry:'#3a6aff',hue:-52,sat:1.2}},
 ],
 tuantuan:[
  {id:'tuantuan-default',name:'星光治愈',source:'default',desc:'原版金色星光',fx:{aura:'#ffd23e',shot:'#ffd23e',core:'#fffbe8',muzzle:'#ffe98a',ult:'#7dff8a',entry:'#ffd23e',hue:0,sat:1}},
  {id:'tuantuan-sakura',name:'樱花守护',source:'gem',price:60,desc:'粉色樱花光环，星光变樱瓣色',fx:{aura:'#ff8ab8',shot:'#ff6aa8',core:'#ffffff',muzzle:'#ffb8d8',ult:'#ff8ab8',entry:'#ff8ab8',hue:-32,sat:1.2}},
  {id:'tuantuan-aurora',name:'极光圣女',source:'milestone',wave:10,desc:'青绿极光光环，治愈光效更盛',fx:{aura:'#2affc8',shot:'#1ae8b8',core:'#ffffff',muzzle:'#8affee',ult:'#2affc8',entry:'#2affc8',hue:64,sat:1.2}},
 ],
 shandian:[
  {id:'shandian-default',name:'疾风双枪',source:'default',desc:'原版黄色曳光弹',fx:{aura:'#ffe23e',shot:'#ffe23e',core:'#ffffff',muzzle:'#fff06a',ult:'#ffe23e',entry:'#ffe23e',hue:0,sat:1}},
  {id:'shandian-thunder',name:'雷霆特警',source:'gem',price:60,desc:'蓝白电弧光环，曳光带电光',fx:{aura:'#4ac8ff',shot:'#2ab8ff',core:'#ffffff',muzzle:'#aee9ff',ult:'#4ac8ff',entry:'#4ac8ff',hue:96,sat:1.25}},
  {id:'shandian-crimson',name:'赤红闪电',source:'milestone',wave:15,desc:'赤红光环，连射如红色闪电',fx:{aura:'#ff3a3a',shot:'#ff2222',core:'#ffe9e9',muzzle:'#ff8a8a',ult:'#ff3a3a',entry:'#ff3a3a',hue:-64,sat:1.3}},
 ],
 xueqiu:[
  {id:'xueqiu-default',name:'极寒冰控',source:'default',desc:'原版冰蓝冰晶',fx:{aura:'#5ac8ff',shot:'#5ac8ff',core:'#eaf9ff',muzzle:'#aee9ff',ult:'#5ac8ff',entry:'#5ac8ff',hue:0,sat:1}},
  {id:'xueqiu-frost',name:'霜冻女王',source:'gem',price:60,desc:'深蓝霜冻光环，冰晶更透亮',fx:{aura:'#2a7aff',shot:'#1a6aff',core:'#ffffff',muzzle:'#8ac2ff',ult:'#2a7aff',entry:'#2a7aff',hue:-24,sat:1.3}},
  {id:'xueqiu-aurora',name:'极光雪原',source:'milestone',wave:20,desc:'紫青极光光环，大招极光扩散',fx:{aura:'#9a5aff',shot:'#8a3aff',core:'#f3e2ff',muzzle:'#c98aff',ult:'#9a5aff',entry:'#9a5aff',hue:58,sat:1.2}},
 ],
 ahui:[
  {id:'ahui-default',name:'锅盖守护',source:'default',desc:'原版金色盾击',fx:{aura:'#ffb03a',shot:'#ffb03a',core:'#fff3c8',muzzle:'#ffd23e',ult:'#ffb03a',entry:'#ffb03a',hue:0,sat:1}},
  {id:'ahui-steel',name:'钢铁防线',source:'gem',price:60,desc:'钢蓝光环，盾击带金属冷光',fx:{aura:'#7ea2c8',shot:'#5a8ac8',core:'#ffffff',muzzle:'#b8d4f0',ult:'#7ea2c8',entry:'#7ea2c8',hue:118,sat:.85}},
  {id:'ahui-guardian',name:'粮仓守护神',source:'milestone',wave:10,desc:'圣金光环，守护大招金光罩',fx:{aura:'#ffe98a',shot:'#ffd23e',core:'#ffffff',muzzle:'#fff3c8',ult:'#ffe98a',entry:'#ffe98a',hue:16,sat:1.2}},
 ],
 huahua:[
  {id:'huahua-default',name:'花火法师',source:'default',desc:'原版红橙火球',fx:{aura:'#ff5a3a',shot:'#ff5a3a',core:'#ffe9a8',muzzle:'#ff8a5a',ult:'#ff5a3a',entry:'#ff5a3a',hue:0,sat:1}},
  {id:'huahua-rainbow',name:'彩虹花火',source:'gem',price:90,desc:'彩虹光环，火球拖出多彩尾迹',fx:{aura:'#ff4ad8',shot:'#c84aff',core:'#ffffff',muzzle:'#ff8ae8',ult:'#ff4ad8',entry:'#c84aff',hue:72,sat:1.35}},
  {id:'huahua-phoenix',name:'凤凰花火',source:'milestone',wave:20,desc:'金红凤凰光环，大招凤火燎原',fx:{aura:'#ff8a1a',shot:'#ff6a0a',core:'#ffffff',muzzle:'#ffb03a',ult:'#ff8a1a',entry:'#ff8a1a',hue:-14,sat:1.3}},
 ],
 chuanzhang:[
  {id:'chuanzhang-default',name:'舰炮船长',source:'default',desc:'原版蓝色舰炮',fx:{aura:'#3a9aff',shot:'#3a9aff',core:'#e2f2ff',muzzle:'#7ec2ff',ult:'#3a9aff',entry:'#3a9aff',hue:0,sat:1}},
  {id:'chuanzhang-pirate',name:'海盗船长',source:'gem',price:90,desc:'暗金海盗光环，炮火带火光',fx:{aura:'#c88a2a',shot:'#ff8a2a',core:'#fff3c8',muzzle:'#ffb03a',ult:'#c88a2a',entry:'#c88a2a',hue:-96,sat:1.15}},
  {id:'chuanzhang-admiral',name:'无敌舰队',source:'milestone',wave:25,desc:'深海蓝金光环，舰炮齐射金光',fx:{aura:'#ffd23e',shot:'#2a7aff',core:'#ffffff',muzzle:'#ffe98a',ult:'#ffd23e',entry:'#2a7aff',hue:28,sat:1.25}},
 ],
};
const skinsOf=catId=>SKINS[catId]||[];
const skinById=(catId,skinId)=>skinsOf(catId).find(s=>s.id===skinId)||skinsOf(catId)[0];

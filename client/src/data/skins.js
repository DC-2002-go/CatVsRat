// 皮肤：每角色默认+1套炫酷皮肤（2026-12-29 炫酷版上线，只特效不加数值）
// fx 形态字段 proj/boom/kill/ultShape 决定弹道/命中/击杀/大招形状（换形状不是换颜色）；
// img=皮肤切图（assets/model/skins/skin-<id>.png）。严禁数值字段，validate-data 校验。
const SKIN_SOURCE_LABEL={default:'初始拥有',gem:'钻石兑换',milestone:'无尽里程碑',event:'活动限定'};
const SKINS={
 daju:[{id:'daju-default',name:'粮仓重炮',source:'default',desc:'橙色炮火',fx:{aura:'#ffb03a',shot:'#ff8a2a',core:'#fff3c8',muzzle:'#ffb03a',ult:'#ff9a2a',entry:'#ffb03a'}},
  {id:'daju-ronghuo',name:'熔火灶神',source:'gem',price:90,desc:'火龙弹道 · 炎龙升天',img:'skins/skin-daju.png',fx:{aura:'#ff4a1a',shot:'#ff5a1a',core:'#ffe9a8',muzzle:'#ffb03a',ult:'#ff4a1a',entry:'#ff5a2a',proj:'dragon',boom:'firering',kill:'ash',ultShape:'dragon'}}],
 yeying:[{id:'yeying-default',name:'暗影刺客',source:'default',desc:'紫电弩箭',fx:{aura:'#b45aff',shot:'#b45aff',core:'#f3e2ff',muzzle:'#c98aff',ult:'#b45aff',entry:'#b45aff'}},
  {id:'yeying-anyue',name:'暗月影刃',source:'milestone',wave:15,desc:'月牙光刃 · 暗月天幕',img:'skins/skin-yeying.png',fx:{aura:'#9a3aff',shot:'#b45aff',core:'#ffffff',muzzle:'#d8aaff',ult:'#8a2aff',entry:'#9a3aff',proj:'crescent',boom:'moonshard',kill:'moonlight',ultShape:'moon'}}],
 tuantuan:[{id:'tuantuan-default',name:'星光治愈',source:'default',desc:'金色星光',fx:{aura:'#ffd23e',shot:'#ffd23e',core:'#fffbe8',muzzle:'#ffe98a',ult:'#7dff8a',entry:'#ffd23e'}},
  {id:'tuantuan-senluo',name:'森罗花灵',source:'gem',price:90,desc:'花瓣光团 · 森罗花雨',img:'skins/skin-tuantuan.png',fx:{aura:'#3ae88a',shot:'#ff9ac8',core:'#ffffff',muzzle:'#b8ffd8',ult:'#2aff9a',entry:'#ff9ac8',proj:'petal',boom:'petalbloom',kill:'petals',ultShape:'lotus'}}],
 shandian:[{id:'shandian-default',name:'疾风双枪',source:'default',desc:'黄色曳光弹',fx:{aura:'#ffe23e',shot:'#ffe23e',core:'#ffffff',muzzle:'#fff06a',ult:'#ffe23e',entry:'#ffe23e'}},
  {id:'shandian-leiting',name:'雷霆信使',source:'gem',price:90,desc:'闪电弹 · 雷霆万钧',img:'skins/skin-shandian.png',fx:{aura:'#4ac8ff',shot:'#2ab8ff',core:'#ffffff',muzzle:'#aee9ff',ult:'#2a9aff',entry:'#4ac8ff',proj:'bolt',boom:'arcburst',kill:'spark',ultShape:'thunder'}}],
 xueqiu:[{id:'xueqiu-default',name:'极寒冰控',source:'default',desc:'冰蓝冰晶',fx:{aura:'#5ac8ff',shot:'#5ac8ff',core:'#eaf9ff',muzzle:'#aee9ff',ult:'#5ac8ff',entry:'#5ac8ff'}},
  {id:'xueqiu-jihan',name:'极寒冰皇',source:'milestone',wave:20,desc:'冰晶簇 · 极寒领域',img:'skins/skin-xueqiu.png',fx:{aura:'#7ad8ff',shot:'#4ac8ff',core:'#ffffff',muzzle:'#d8f4ff',ult:'#2ab8ff',entry:'#7ad8ff',proj:'icecluster',boom:'iceflower',kill:'iceshard',ultShape:'blizzard'}}],
 ahui:[{id:'ahui-default',name:'锅盖守护',source:'default',desc:'金色盾击',fx:{aura:'#ffb03a',shot:'#ffb03a',core:'#fff3c8',muzzle:'#ffd23e',ult:'#ffb03a',entry:'#ffb03a'}},
  {id:'ahui-budong',name:'不动城门',source:'milestone',wave:10,desc:'气浪环 · 不动金钟',img:'skins/skin-ahui.png',fx:{aura:'#ffd23e',shot:'#ffc81a',core:'#ffffff',muzzle:'#ffe98a',ult:'#ffb400',entry:'#ffd23e',proj:'shockring',boom:'shockwave',kill:'launched',ultShape:'bell'}}],
 huahua:[{id:'huahua-default',name:'花火法师',source:'default',desc:'红橙火球',fx:{aura:'#ff5a3a',shot:'#ff5a3a',core:'#ffe9a8',muzzle:'#ff8a5a',ult:'#ff5a3a',entry:'#ff5a3a'}},
  {id:'huahua-baihua',name:'百花天女',source:'gem',price:90,desc:'花火牡丹 · 天女散花',img:'skins/skin-huahua.png',fx:{aura:'#ff6ab8',shot:'#ff4a8a',core:'#fff0f8',muzzle:'#ffb8d8',ult:'#ff3a7a',entry:'#ff8ac8',proj:'peony',boom:'peonybloom',kill:'burnpetal',ultShape:'peony'}}],
 chuanzhang:[{id:'chuanzhang-default',name:'舰炮船长',source:'default',desc:'蓝色舰炮',fx:{aura:'#3a9aff',shot:'#3a9aff',core:'#e2f2ff',muzzle:'#7ec2ff',ult:'#3a9aff',entry:'#3a9aff'}},
  {id:'chuanzhang-canghai',name:'沧海龙舰长',source:'milestone',wave:25,desc:'水龙弹 · 沧海龙啸',img:'skins/skin-chuanzhang.png',fx:{aura:'#2ab8ff',shot:'#1a9aff',core:'#e8f8ff',muzzle:'#8ae2ff',ult:'#0a8aff',entry:'#2ab8ff',proj:'waterdragon',boom:'waterspout',kill:'foam',ultShape:'tsunami'}}],
};
const skinsOf=catId=>SKINS[catId]||[];
const skinById=(catId,skinId)=>skinsOf(catId).find(s=>s.id===skinId)||skinsOf(catId)[0];
const isPremiumSkin=sk=>!!(sk&&sk.img);

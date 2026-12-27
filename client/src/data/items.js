// 装备/道具/羁绊配置表：加礼包 = registerItem 一条（reward 任意资源字段）；加羁绊 = registerBond 一条
const SLOTS=[{id:'collar',name:'项圈'},{id:'claw',name:'爪套'},{id:'vest',name:'马甲'},{id:'goggles',name:'护目镜'},{id:'boots',name:'靴子'},{id:'tail',name:'尾巴挂件'}];
const QUALITY=[{q:'grey',name:'普通',mul:1},{q:'green',name:'优秀',mul:1.6},{q:'blue',name:'稀有',mul:2.4},{q:'purple',name:'史诗',mul:3.6},{q:'gold',name:'传说',mul:5.2},{q:'red',name:'神话',mul:7.5}];
// 职业系别：物理/法师/治疗/坦克/控制，装备按系别适配（适配+25%，通用100%，不适配60%）
const CLS={
 phys:{name:'物理系',icon:'icon-elem-paw',color:'#f07f13'},
 mage:{name:'法师系',icon:'icon-elem-fire',color:'#e83a3a'},
 heal:{name:'治疗系',icon:'icon-res-heart',color:'#3d9b1f'},
 tank:{name:'坦克系',icon:'icon-res-heart',color:'#2f80ed'},
 ctrl:{name:'控制系',icon:'icon-elem-ice',color:'#5ac8ff'},
 any:{name:'通用',icon:'icon-ui-star',color:'#a86a24'},
};
registerItem({id:'gift_small',name:'新手礼包',cat:'gift',icon:'items/item-gift-box.png',desc:'开启得鱼干300+经验书3',reward:{fish:300,expBooks:3}});
registerItem({id:'gift_fish',name:'鱼干礼包',cat:'gift',icon:'items/item-gift-box.png',desc:'开启得鱼干800',reward:{fish:800}});
registerItem({id:'gift_ticket',name:'招募礼包',cat:'gift',icon:'items/item-gacha-box.png',desc:'开启得抽猫券5',reward:{ticket:5}});
registerItem({id:'gift_mix',name:'豪华礼包',cat:'gift',icon:'items/item-chest-red.png',desc:'开启得鱼干1000+金币1500+钻石10+经验书5',reward:{fish:1000,coin:1500,gem:10,expBooks:5}});
registerBond({ids:['daju','xueqiu'],name:'橘白组合',desc:'爆炸带冻结'});
registerBond({ids:['yeying','chuanzhang'],name:'夜行双枪',desc:'暴击增伤'});
registerBond({ids:['tuantuan','huahua'],name:'花团锦簇',desc:'治疗与元素增益'});
registerBond({ids:['shandian','ahui'],name:'疾风铁壁',desc:'攻速与防线提升'});

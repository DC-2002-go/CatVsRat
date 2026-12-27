// 数据表：猫 / 关卡 / 技能 / 装备 / 羁绊
const A='assets/model/', U='assets/runtime/ui/';
const CATS=[
 {id:'daju',name:'大橘',role:'重炮',cls:'phys',rarity:'R',q:'blue',atk:328,hp:2560,spd:1.2,crit:15,elem:'fire',ult:'重炮齐射',desc:'溅射炮击，鼠群克星'},
 {id:'yeying',name:'夜影',role:'刺客',cls:'phys',rarity:'SR',q:'purple',atk:356,hp:1980,spd:1.5,crit:28,elem:'bolt',ult:'暗影连弩',desc:'高暴击，专打精英鼠'},
 {id:'tuantuan',name:'团团',role:'治疗',cls:'heal',rarity:'SR',q:'purple',atk:210,hp:2240,spd:1.1,crit:10,elem:'paw',ult:'星光治愈',desc:'修复防线，星光增益'},
 {id:'shandian',name:'闪电',role:'速射',cls:'phys',rarity:'R',q:'blue',atk:246,hp:1860,spd:2.2,crit:18,elem:'bolt',ult:'疾风连射',desc:'双枪速射，攻速极快'},
 {id:'xueqiu',name:'雪球',role:'冰控',cls:'ctrl',rarity:'SR',q:'purple',atk:264,hp:2050,spd:1.15,crit:12,elem:'ice',ult:'极寒新星',desc:'减速冻结，控场核心'},
 {id:'ahui',name:'阿灰',role:'坦克',cls:'tank',rarity:'R',q:'blue',atk:198,hp:3400,spd:0.9,crit:8,elem:'paw',ult:'锅盖守护',desc:'防线减伤，坚不可摧'},
 {id:'huahua',name:'花花',role:'元素',cls:'mage',rarity:'SSR',q:'gold',atk:402,hp:2180,spd:1.25,crit:20,elem:'fire',ult:'花火法球',desc:'元素爆发，范围伤害'},
 {id:'chuanzhang',name:'船长',role:'召唤',cls:'phys',rarity:'SSR',q:'gold',atk:318,hp:2320,spd:1.6,crit:22,elem:'bolt',ult:'舰炮支援',desc:'双枪船长，火力支援'},
];
// 关卡难度随玩家成长提升：前期适配 1 猫，后期需 2-3 猫+等级+装备；5 小门槛 / 6 谷底 / 10 BOSS
// rec=推荐战力 total=总怪数 dur=时长秒 hp=普通鼠基础血 dmg=鼠攻倍率 spd=鼠速倍率
const LEVELS=[
 {n:1,name:'粮仓门口',rec:180,total:130,dur:170,hp:380,dmg:.7,spd:.92,x:190,y:798},
 {n:2,name:'麦田小路',rec:260,total:160,dur:180,hp:520,dmg:.85,spd:.96,x:350,y:732},
 {n:3,name:'池塘边',rec:360,total:190,dur:190,hp:700,dmg:1,spd:1,x:228,y:662},
 {n:4,name:'村口防线',rec:480,total:220,dur:200,hp:920,dmg:1.15,spd:1.03,x:412,y:606},
 {n:5,name:'铁桶关口',rec:680,total:260,dur:210,hp:1180,dmg:1.35,spd:1.06,x:240,y:532,gate:'小门槛'},
 {n:6,name:'丰收谷底',rec:620,total:250,dur:205,hp:1100,dmg:1.25,spd:1.05,x:430,y:466,valley:1},
 {n:7,name:'旧磨坊',rec:860,total:290,dur:215,hp:1500,dmg:1.5,spd:1.09,x:282,y:402},
 {n:8,name:'鼠洞外围',rec:1080,total:320,dur:225,hp:1950,dmg:1.7,spd:1.12,x:472,y:344},
 {n:9,name:'巢穴通道',rec:1320,total:350,dur:235,hp:2500,dmg:1.95,spd:1.15,x:348,y:292},
 {n:10,name:'鼠王巢穴',rec:1750,total:380,dur:245,hp:3200,dmg:2.3,spd:1.18,x:566,y:268,gate:'BOSS'},
];
const SKILLS=[
 {id:'atk',name:'火力强化',elem:'fire',icon:'icon-elem-fire',desc:'全队攻击 +18%',tag:'火系'},
 {id:'burn',name:'火焰弹',elem:'fire',icon:'icon-elem-fire',desc:'子弹点燃敌人，持续燃烧',tag:'火系'},
 {id:'splash',name:'爆裂弹头',elem:'fire',icon:'icon-elem-fire',desc:'命中溅射范围 +40%',tag:'火系'},
 {id:'ice',name:'冰霜弹',elem:'ice',icon:'icon-elem-ice',desc:'命中减速 30%，叠加冻结',tag:'冰系'},
 {id:'freeze',name:'极寒领域',elem:'ice',icon:'icon-elem-ice',desc:'周期冻结全屏鼠群 1.5 秒',tag:'冰系'},
 {id:'chain',name:'冰电连锁',elem:'bolt',icon:'icon-elem-bolt',desc:'闪电在鼠群间连锁跳跃',tag:'组合'},
 {id:'bolt',name:'雷电弹',elem:'bolt',icon:'icon-elem-bolt',desc:'攻击附带闪电链伤害',tag:'电系'},
 {id:'speed',name:'连射强化',elem:'paw',icon:'icon-elem-paw',desc:'攻速提升 15%',tag:'连射'},
 {id:'multi',name:'双管齐下',elem:'paw',icon:'icon-elem-paw',desc:'每只猫 +1 发子弹',tag:'连射'},
 {id:'pierce',name:'穿透弹',elem:'paw',icon:'icon-elem-paw',desc:'子弹穿透 +2 个目标',tag:'连射'},
 {id:'crit',name:'致命爪击',elem:'poison',icon:'icon-elem-poison',desc:'暴击率 +12%，暴伤 +40%',tag:'毒系'},
 {id:'poison',name:'剧毒弹',elem:'poison',icon:'icon-elem-poison',desc:'命中中毒，持续掉血',tag:'毒系'},
 {id:'hp',name:'加固粮仓',elem:'paw',icon:'icon-res-heart',desc:'防线耐久 +25% 并修复',tag:'通用'},
 {id:'ult',name:'大招充能',elem:'bolt',icon:'icon-elem-bolt',desc:'大招充能速度 +35%',tag:'通用'},
 {id:'exp',name:'经验铃铛',elem:'paw',icon:'icon-ui-star',desc:'经验获取 +30%',tag:'通用'},
 {id:'dmg',name:'弱点洞悉',elem:'fire',icon:'icon-elem-fire',desc:'对精英/BOSS 伤害 +35%',tag:'火系'},
];
const SLOTS=[{id:'collar',name:'项圈'},{id:'claw',name:'爪套'},{id:'vest',name:'马甲'},{id:'goggles',name:'护目镜'},{id:'boots',name:'靴子'},{id:'tail',name:'尾巴挂件'}];
const QUALITY=[{q:'grey',name:'普通',mul:1},{q:'green',name:'优秀',mul:1.6},{q:'blue',name:'稀有',mul:2.4},{q:'purple',name:'史诗',mul:3.6},{q:'gold',name:'传说',mul:5.2},{q:'red',name:'神话',mul:7.5}];
const BONDS=[
 {ids:['daju','xueqiu'],name:'橘白组合',desc:'爆炸带冻结'},
 {ids:['yeying','chuanzhang'],name:'夜行双枪',desc:'暴击增伤'},
 {ids:['tuantuan','huahua'],name:'花团锦簇',desc:'治疗与元素增益'},
 {ids:['shandian','ahui'],name:'疾风铁壁',desc:'攻速与防线提升'},
];
const RATS={
 normal:{img:'rat-normal',hp:1,spd:46,dmg:60,exp:2,scale:92},
 baby:{img:'rat-baby',hp:.55,spd:62,dmg:35,exp:1,scale:70},
 fast:{img:'rat-fast',hp:.8,spd:88,dmg:55,exp:3,scale:88},
 tank:{img:'rat-tank',hp:6,spd:30,dmg:160,exp:6,scale:128},
 shield:{img:'rat-shield',hp:3.2,spd:38,dmg:110,exp:4,scale:112,armor:.45},
 bomber:{img:'rat-bomber',hp:1.4,spd:58,dmg:260,exp:3,scale:96},
 elite:{img:'rat-elite',hp:14,spd:34,dmg:240,exp:16,scale:150},
 boss:{img:'rat-boss',hp:90,spd:22,dmg:520,exp:60,scale:230},
};

// 职业系别：物理/法师/治疗/坦克/控制，装备按系别适配（适配+25%，通用100%，不适配60%）
const CLS={
 phys:{name:'物理系',icon:'icon-elem-paw',color:'#f07f13'},
 mage:{name:'法师系',icon:'icon-elem-fire',color:'#e83a3a'},
 heal:{name:'治疗系',icon:'icon-res-heart',color:'#3d9b1f'},
 tank:{name:'坦克系',icon:'icon-res-heart',color:'#2f80ed'},
 ctrl:{name:'控制系',icon:'icon-elem-ice',color:'#5ac8ff'},
 any:{name:'通用',icon:'icon-ui-star',color:'#a86a24'},
};
// 背包道具表：礼包在背包中使用开启（后续礼包/材料往这里加）
const ITEMS={
 gift_small:{name:'新手礼包',cat:'gift',icon:'items/item-gift-box.png',desc:'开启得鱼干300+经验书3',reward:{fish:300,expBooks:3}},
 gift_fish:{name:'鱼干礼包',cat:'gift',icon:'items/item-gift-box.png',desc:'开启得鱼干800',reward:{fish:800}},
 gift_ticket:{name:'招募礼包',cat:'gift',icon:'items/item-gacha-box.png',desc:'开启得抽猫券5',reward:{ticket:5}},
 gift_mix:{name:'豪华礼包',cat:'gift',icon:'items/item-chest-red.png',desc:'开启得鱼干1000+金币1500+钻石10+经验书5',reward:{fish:1000,coin:1500,gem:10,expBooks:5}},
};

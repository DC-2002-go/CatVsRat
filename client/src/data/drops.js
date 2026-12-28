// 装备掉落表（数据驱动，设计见 docs/装备掉落设计.md）
// 权重法：单件品质概率 = 该品质权重 / 总权重（总权重固定1000，调概率只改权重不改代码）
// 装备与关卡绑定：低级装备前关掉、品质随关卡提升；red神话=鼠王专属特殊装备，仅BOSS关(10)掉落
// count=保底件数 extra=额外多掉1件概率 equipLv=装备等级区间 quality=品质权重(缺省0=该关不掉)
// clsWeights=系别权重(通用30%+五系各14%)，部位6个等概率；保底见 DROP_PITY
const DROP_CLS_WEIGHTS={any:300,phys:140,mage:140,heal:140,tank:140,ctrl:140};
const DROP_TABLES={
 1:{count:1,extra:0,  equipLv:[3,5],  quality:{grey:450,green:450,blue:100}},
 2:{count:1,extra:0,  equipLv:[4,6],  quality:{grey:300,green:500,blue:200}},
 3:{count:1,extra:.1, equipLv:[5,8],  quality:{grey:150,green:450,blue:350,purple:50}},
 4:{count:1,extra:.1, equipLv:[7,10], quality:{grey:50,green:400,blue:430,purple:120}},
 5:{count:1,extra:.3, equipLv:[9,12], quality:{green:250,blue:450,purple:270,gold:30}},        // 精英关·铁桶鼠：中高品质
 6:{count:1,extra:.2, equipLv:[10,13],quality:{green:300,blue:480,purple:200,gold:20}},        // 谷底关：回刷刷装关，掉率慷慨
 7:{count:1,extra:.15,equipLv:[12,15],quality:{green:150,blue:500,purple:300,gold:50}},
 8:{count:1,extra:.15,equipLv:[14,17],quality:{green:50,blue:450,purple:400,gold:100}},
 9:{count:1,extra:.2, equipLv:[16,19],quality:{blue:400,purple:430,gold:170}},
 10:{count:2,extra:0, equipLv:[18,22],quality:{blue:150,purple:470,gold:320,red:60}},          // BOSS关·鼠王：必掉2件，red鼠王专属仅此关
};
// 保底（防连续空车，计数存档 S.dropPity，出货清零；只在该关掉落表含目标品质时生效，不越级送高品质）
// blue:连续5次通关未出稀有(blue)及以上 -> 第6次必出blue+；purple:连续10次未出史诗+ -> 第11次必出purple+
// bossRed:BOSS关连续3次未出鼠王专属 -> 第4次起red权重逐次翻倍，第5次必出1件鼠王专属
const DROP_PITY={blue:5,purple:10,bossRedSoft:3,bossRedHard:5};
// 首通奖励（每关一次，结算发放；简介面板明示）
const FIRST_CLEAR={fish:200,coin:300,ticket:2,expBooks:3,gem:2};
const FIRST_CLEAR_BOSS={fish:1000,coin:1500,ticket:5,expBooks:10,gem:10};
const firstClearReward=lv=>lv>=10?FIRST_CLEAR_BOSS:{...FIRST_CLEAR,fish:FIRST_CLEAR.fish+lv*50,coin:FIRST_CLEAR.coin+lv*80};

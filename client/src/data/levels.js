// 关卡配置：150 关 = 15 章 × 10 关，公式生成（禁止写死 150 条）
// 每章结构：第5关精英关(gate='elite')、第6关奖励关(valley，回落刷装)、第10关BOSS关(gate='BOSS')
// 难度固定公式（设计与模拟见 docs/关卡难度与成长.md，tools/simulate-levels.mjs）：
//  第一章为实测模板（1猫开局→2猫→精英卡关→BOSS）；11关后以 1-10 为锚点指数增长，
//  增长分两段：前期快（阵容1→2→3猫台阶+装备成型）后饱和、后期靠等级/星级/装备品质线性推进，
//  避免后期数值爆炸或太简单。stageMul：精英 rec×1.35/hp×1.15、谷底 rec×0.90/hp×0.92、BOSS rec×1.40/hp×1.60。
//  rec(n>10)=1750·exp(0.55·(1-e^(-(n-10)/25))+0.0115·(n-10))·stageRec/1.40
//  hp (n>10)=3200·exp(0.50·(1-e^(-(n-10)/25))+0.0042·(n-10))·stageHp/1.60
//  total/dur/dmg/spd 同理饱和增长（怪量130→约490、时长170→282s、鼠攻倍率0.7→约3.4、鼠速0.92→1.30）
const MAX_LEVEL=150, CHAPTER_COUNT=15;
const chapterOf=n=>Math.min(CHAPTER_COUNT,Math.max(1,Math.ceil(n/10)));
const stageOf=n=>((n-1)%10)+1;
const lvLabel=n=>chapterOf(Math.min(n,MAX_LEVEL))+'-'+stageOf(Math.min(n,MAX_LEVEL));
/* 地图系统（2026-12-29 用户审核预览通过）：每图25关，地图只是分组层，
   关号/存档/难度公式/装备阶数全部不动，老存档零迁移。守关怪每图5个（图内5/10/15/20/25）。 */
const MAPS=[
 {name:'春野粮仓',from:1,to:25,season:'spring',desc:'守住新粮 · 鼠潮初起',guards:['铁桶鼠','粮仓鼠王','爆爆队长','春野鼠王','丰收鼠皇']},
 {name:'金秋麦原',from:26,to:50,season:'autumn',desc:'金色麦浪 · 丰收季鼠群抢粮',guards:['盾甲精英','麦原鼠王','疾风精英','金秋鼠王','麦浪鼠皇']},
 {name:'雪原粮道',from:51,to:75,season:'winter',desc:'风雪运粮道 · 冰原鼠群围堵',guards:['疾风精英','雪原鼠王','铁桶鼠','冰原鼠王','极寒鼠皇']},
 {name:'月夜菇林',from:76,to:100,season:'night',desc:'月夜菇林 · 夜袭不断',guards:['爆爆队长','菇林鼠王','盾甲精英','月夜鼠王','暗月鼠皇']},
 {name:'枫火峡谷',from:101,to:125,season:'autumn',desc:'枫火峡谷 · 鼠群据险而守',guards:['爆爆队长','峡谷鼠王','盾甲精英','枫火鼠王','烈焰鼠皇']},
 {name:'鼠王城堡',from:126,to:150,season:'night',desc:'终局决战 · 鼠王城堡',guards:['铁桶鼠','城堡鼠王','疾风精英','暗堡鼠王','终焉鼠皇']},
];
const mapOf=n=>Math.min(MAPS.length,Math.max(1,Math.ceil(Math.min(n,MAX_LEVEL)/25)));
const mapPosOf=n=>((Math.min(n,MAX_LEVEL)-1)%25)+1; // 图内关序1-25
const guardOf=n=>{const pos=mapPosOf(n);return pos%5===0?MAPS[mapOf(n)-1].guards[pos/5-1]:null};
const guardLabel=n=>{const pos=mapPosOf(n),g=guardOf(n);if(!g)return null;
 return (pos===25?'地图BOSS':pos%10===0?'BOSS':'精英')+'·'+g};
const isBossLevel=n=>stageOf(n)===10, isEliteLevel=n=>stageOf(n)===5, isValleyLevel=n=>stageOf(n)===6;
// 章节主题：place=地名（拼关卡名） hue=背景色相轮换（只有2张背景素材，用色相区分章节） elite/boss=镇守怪名
const CHAPTERS=[
 {name:'粮仓保卫战',place:'粮仓',hue:0,  elite:'铁桶鼠',  boss:'鼠王'},
 {name:'果园鼠患',  place:'果园',hue:35, elite:'爆爆队长',boss:'果园鼠王'},
 {name:'菜园防线',  place:'菜园',hue:70, elite:'盾甲精英',boss:'菜园鼠王'},
 {name:'池塘夜袭',  place:'池塘',hue:105,elite:'疾风精英',boss:'池塘鼠王'},
 {name:'磨坊争夺',  place:'磨坊',hue:140,elite:'铁桶鼠',  boss:'磨坊鼠王'},
 {name:'竹林迷阵',  place:'竹林',hue:165,elite:'爆爆队长',boss:'竹林鼠王'},
 {name:'山脚粮道',  place:'山脚',hue:190,elite:'盾甲精英',boss:'山脚鼠王'},
 {name:'矿洞深处',  place:'矿洞',hue:215,elite:'精英鼠',  boss:'矿洞鼠王'},
 {name:'雪原粮仓',  place:'雪原',hue:240,elite:'疾风精英',boss:'雪原鼠王'},
 {name:'绿洲之战',  place:'绿洲',hue:265,elite:'铁桶鼠',  boss:'绿洲鼠王'},
 {name:'渔村守夜',  place:'渔村',hue:285,elite:'爆爆队长',boss:'渔村鼠王'},
 {name:'枫林伏击',  place:'枫林',hue:305,elite:'盾甲精英',boss:'枫林鼠王'},
 {name:'火山脚下',  place:'火山',hue:325,elite:'精英鼠',  boss:'火山鼠王'},
 {name:'古堡地窖',  place:'古堡',hue:345,elite:'疾风精英',boss:'古堡鼠王'},
 {name:'鼠王城堡',  place:'城堡',hue:355,elite:'铁桶鼠',  boss:'终焉鼠王'},
];
const STAGE_SUFFIX=['入口','小径','深处','防线','关口','丰收谷','旧仓','外围','通道','巢穴'];
const NODE_POS=[[190,798],[350,732],[228,662],[412,606],[240,532],[430,466],[282,402],[472,344],[348,292],[566,268]];
// 第一章实测模板：rec/total/dur/hp/dmg/spd（1猫战力215过1-1、精英关未养成卡关、BOSS需满养成）
const CH1=[
 {name:'粮仓门口',rec:180,total:130,dur:170,hp:380,dmg:.7,spd:.92},
 {name:'麦田小路',rec:210,total:160,dur:180,hp:520,dmg:.85,spd:.96},
 {name:'池塘边',rec:300,total:190,dur:190,hp:700,dmg:1,spd:1},
 {name:'村口防线',rec:430,total:220,dur:200,hp:920,dmg:1.15,spd:1.03},
 {name:'铁桶关口',rec:680,total:260,dur:210,hp:1350,dmg:1.35,spd:1.06},
 {name:'丰收谷底',rec:620,total:250,dur:205,hp:1100,dmg:1.25,spd:1.05},
 {name:'旧磨坊',rec:860,total:290,dur:215,hp:1650,dmg:1.5,spd:1.09},
 {name:'鼠洞外围',rec:1080,total:320,dur:225,hp:2145,dmg:1.7,spd:1.12},
 {name:'巢穴通道',rec:1280,total:350,dur:235,hp:2750,dmg:1.95,spd:1.15},
 {name:'鼠王巢穴',rec:1750,total:380,dur:245,hp:3200,dmg:2.3,spd:1.18},
];
const stageRecMul=s=>s===5?1.35:s===6?.90:s===10?1.4:1;
// 难度分段鼠血倍率（2027-01-02数值+难度同批）：普通/精英分段，BOSS按精英段再×1.25
const hpSegMul=n=>{const s=stageOf(n),elite=s===5||s===10;
 const seg=n<=25?(elite?1.00:0.95):n<=50?(elite?0.82:0.72):n<=100?(elite?0.72:0.62):(elite?0.64:0.54);
 return s===10?seg*1.25:seg};
const stageHpMul=s=>s===5?1.15:s===6?.92:s===10?1.6:1;
/* 预期养成模型（与 tools/simulate-levels.mjs 同口径，禁止两处各写一份数值）：
   阵容台阶 1-1~1-2 单角色、1-3~1-5 双角色、1-6 起三角色；等级/星级/装备期望见模拟工具。
   装备期望用解析近似（品质均值随进度迁移），模拟工具用掉落表精确值校验比值带。 */
function expectedPower(n){
 const cats=n<=2?1:n<=5?2:3;
 const lv=Math.min(60,1+9*(1-Math.exp(-(n-1)/8))+Math.max(0,n-10)*0.36);
 const star=1+Math.min(4,(n-1)/42);
 const tier=Math.ceil(n/10),stage=((n-1)%10)+1;
 const F=(1.25+0.35*Math.sqrt(Math.max(0,tier-1))+0.33*Math.max(0,tier-1))*(0.94+0.012*stage);
 const u=Math.min(1,Math.max(0,(n-10)/140));
 const mul=n<=10?1.3+0.29*n:3.3+2.2*u+(stage===10?0.55:stage===5?0.35:stage===6?0.15:0); // 品质倍率期望近似（白1绿1.6蓝2.4紫3.6金5.2红7.5加权）
 const fill=Math.min(1,Math.max(0,(n-1)/9)*0.85+(n>10?0.15:0));
 const affixAtk=2.6*F*Math.sqrt(mul)*Math.min(1,0.35+u);
 const equipAtk=(6*24*mul*F*0.45+6*affixAtk)*fill;
 const basePower=(340*(1+(lv-1)*.055)*.5+46)*(1+(star-1)*.12);
 return cats*(basePower+equipAtk*1.15);
}
const targetRatio=n=>{const s=stageOf(n);return s===10?0.92:s===5?0.95:s===6?1.30:1.15};
const recOf=n=>Math.max(120,Math.round(expectedPower(n)/targetRatio(n)/10)*10);
/* 地图环境词缀（每图一种，关卡简介明示，战斗生效） */
const MAP_AFFIX=[
 {id:'baby',name:'春野幼鼠潮',desc:'幼鼠占比提升',babyMul:2},
 {id:'harvest',name:'金秋丰收',desc:'通关鱼干/金币 +15%',rewardMul:1.15},
 {id:'snow',name:'雪原严寒',desc:'鼠速 -10%，鼠血量 +15%',spdMul:0.9,hpMul:1.15},
 {id:'boom',name:'菇林爆爆鼠',desc:'爆爆鼠占比提升',bomberMul:2.2},
 {id:'ember',name:'枫火余烬',desc:'鼠血量 +10%，经验 +15%',hpMul:1.10,expMul:1.15},
 {id:'castle',name:'城堡重甲',desc:'盾甲/铁桶鼠占比提升，鼠血量 +8%',tankMul:1.8,hpMul:1.08},
];
const affixOf=n=>MAP_AFFIX[mapOf(n)-1];
function levelFormula(n){ // 11..150 关难度公式（锚点 1-10：rec1750/hp3200/total380/dur245/dmg2.3/spd1.18）
 const s=stageOf(n),k=n-10,sat=1-Math.exp(-k/25);
 return{
  rec:recOf(n),
  hp:Math.round(3200*Math.exp(.5*sat+.0042*k)*stageHpMul(s)/1.6*hpSegMul(n)),
  total:Math.round(380+90*(1-Math.exp(-k/45))+(s===10?25:s===5?15:0)),
  dur:Math.round(245+40*(1-Math.exp(-k/50))),
  dmg:Math.round(Math.min(3.6,(2.3+.75*sat+.0035*k)*(s===5?1.08:s===10?1.15:s===6?.95:1))*100)/100,
  spd:Math.round(Math.min(1.3,1.18+.12*(1-Math.exp(-k/60)))*100)/100,
 }}
for(let n=1;n<=MAX_LEVEL;n++){
 const c=chapterOf(n),s=stageOf(n),ch=CHAPTERS[c-1];
 const base=n<=10?CH1[n-1]:levelFormula(n);
 registerLevel({n,chapter:c,stage:s,hue:ch.hue,theme:ch.name,
  name:n<=10?base.name:ch.place+STAGE_SUFFIX[s-1],
  rec:recOf(n),total:base.total,dur:base.dur,hp:n<=10?Math.round(base.hp*hpSegMul(n)):base.hp,dmg:base.dmg,spd:base.spd,
  x:NODE_POS[s-1][0],y:NODE_POS[s-1][1],
  ...(s===5?{gate:'elite',elite:ch.elite}:s===10?{gate:'BOSS',elite:ch.boss}:s===6?{valley:1}:{})});
}

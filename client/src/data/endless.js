// 无限模式「鼠潮无尽」公式层（设计见 docs/无限模式与排行榜设计.md）
// 纯公式无副作用，客户端战斗/结算与 tools/simulate-endless.mjs 共用；
// 服务端 server/server.js 内有同一套积分公式副本（服务端算分校验），改公式必须两处同步。
const ENDLESS_UNLOCK_PROGRESS=11; // 通关 1-10（progress>10）解锁
const ENDLESS_DAILY_SCORED=3;     // 每日计分次数（练习不限，广告+1 预留未接）
// 起始层级：按已通关章节解锁，起始波次越高积分天然越高
const ENDLESS_TIERS=[
 {tier:1,name:'I 粮仓试炼',startWave:1, unlockChapter:1},
 {tier:2,name:'II 果园鼠潮',startWave:5, unlockChapter:3},
 {tier:3,name:'III 磨坊鼠潮',startWave:9, unlockChapter:5},
 {tier:4,name:'IV 矿洞鼠潮',startWave:13,unlockChapter:8},
 {tier:5,name:'V 雪原鼠潮',startWave:17,unlockChapter:11},
 {tier:6,name:'VI 鼠王城堡',startWave:21,unlockChapter:14},
];
// 波次公式（锚点主线 1-10：普通鼠血3200/推荐1750/鼠攻2.30/鼠速1.18）
// HP_MUL 为战斗校准系数：鼠血基数乘它后与猫 DPS/出怪节奏匹配（实玩校准，见 simulate-endless）
const ENDLESS_HP_MUL=0.42; // 2027-01-02数值同批重校：副弹/穿透衰减后构筑约2.5x，固定流派模拟校准（见simulate-balance）
const endlessHpBase=w=>3200*(1+0.16*(w-1)+0.010*(w-1)*(w-1))*Math.pow(1.06,Math.max(0,w-20));
const endlessHp=w=>Math.round(endlessHpBase(w)*ENDLESS_HP_MUL);
const endlessRec=w=>Math.round(1750*(1+0.14*(w-1)+0.008*(w-1)*(w-1))*Math.pow(1.05,Math.max(0,w-20)));
const endlessCnt=w=>Math.min(118,46+4*(w-1));
const endlessDmg=w=>Math.round(2.30*(1+0.055*(w-1))*100)/100;
const endlessSpd=w=>Math.min(1.45,1.18+0.012*(w-1));
const endlessWaveKind=w=>w%10===0?'boss':w%5===0?'elite':(w>1&&w%10===1)?'breather':'normal';
const endlessEliteCount=w=>w%5!==0||w%10===0?0:(w>=25?3:w>=15?2:1);
const endlessBossCount=w=>w%10!==0?0:(w>=20?2:1);
// 战力分段（主榜分组；按赛季内历史最高战力定组，服务端执行）
const ENDLESS_DIVISIONS=[
 {id:'rookie',name:'新锐组',min:0},{id:'elite',name:'精英组',min:2500},
 {id:'king',name:'王者组',min:5000},{id:'legend',name:'传说组',min:9000}];
const endlessDivision=power=>[...ENDLESS_DIVISIONS].reverse().find(d=>power>=d.min)||ENDLESS_DIVISIONS[0];
// 每周词缀（全服相同，积分系数随词缀；按周序号确定性轮换）
const ENDLESS_AFFIXES=[
 {id:'wind', name:'疾风鼠潮',desc:'鼠速 +10%',coef:1.10},
 {id:'tank', name:'铁桶军团',desc:'铁桶/盾甲鼠权重翻倍',coef:1.10},
 {id:'bomb', name:'爆爆之夜',desc:'自爆鼠权重翻倍',coef:1.15},
 {id:'harvest',name:'丰收之周',desc:'单局奖励 +30%（难度不变）',coef:1.00},
 {id:'winter',name:'寒冬将至',desc:'冰系减速效果 -30%',coef:1.10},
];
// 周一为一周开始；weekKey=该周周一日期，weekIndex 用于词缀/种子/赛季轮换
function endlessWeek(date){
 const d=new Date(date||Date.now());d.setHours(0,0,0,0);
 const dow=(d.getDay()+6)%7;d.setDate(d.getDate()-dow);
 const key=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
 const index=Math.floor(d.getTime()/6048e5);
 return{key,index,season:Math.floor(index/4),
  affix:ENDLESS_AFFIXES[((index%ENDLESS_AFFIXES.length)+ENDLESS_AFFIXES.length)%ENDLESS_AFFIXES.length],
  seed:(index*2654435761)>>>0};
}
// 积分公式：波次价值 V(w)=1000×1.12^(w-1) 绝对主导，击退封顶每波15%，防线/速度小头
const endlessWaveValue=w=>1000*Math.pow(1.12,w-1);
const ENDLESS_KILL_BASE={normal:2,baby:2,fast:3,bomber:3,shield:6,tank:6,elite:60,boss:400};
// detail:{startWave,clearedWaves:[w..],currentWave,currentKills,currentTotal,
//         killScoreByWave:{w:raw},speedWaves:[w..],defRatio,retreat,affixCoef}
function endlessScore(d){
 let waveScore=0;
 for(let w=1;w<d.startWave;w++)waveScore+=endlessWaveValue(w)*0.7; // 跳过波次按70%
 (d.clearedWaves||[]).forEach(w=>{waveScore+=endlessWaveValue(w)});
 const cur=d.currentWave||d.startWave;
 const curCleared=(d.clearedWaves||[]).includes(cur);
 const progressScore=curCleared?0:endlessWaveValue(cur)*Math.min(1,(d.currentKills||0)/Math.max(1,d.currentTotal||1))*0.8;
 let killScore=0;
 for(const w in (d.killScoreByWave||{}))
  killScore+=Math.min(d.killScoreByWave[w]||0,endlessWaveValue(+w)*0.15); // 每波击退封顶
 const speedScore=(d.speedWaves||[]).reduce((a,w)=>a+endlessWaveValue(w)*0.05,0);
 const defScore=d.retreat?Math.max(0,Math.min(1,d.defRatio||0))*waveScore*0.05:0;
 const coef=d.affixCoef||1;
 const total=Math.round((waveScore+progressScore+killScore+speedScore+defScore)*coef);
 return{total,waveScore:Math.round(waveScore),progressScore:Math.round(progressScore),
  killScore:Math.round(killScore),speedScore:Math.round(speedScore),defScore:Math.round(defScore),coef};
}
// 里程碑（首次到达一次性奖励）
const ENDLESS_MILESTONES=[
 {wave:5, reward:{fish:800,ticket:1}},
 {wave:10,reward:{gem:10,ticket:2},item:'gift_mix',label:'首杀鼠王'},
 {wave:15,reward:{gem:20,frag:20}},
 {wave:20,reward:{gem:40,ticket:5},title:'鼠潮终结者'},
 {wave:25,reward:{gem:80},title:'粮仓守护神'},
];
// 单局产出（每日封顶在结算层执行）：层级系数 I=1.0 每升一层+0.25
const endlessRunReward=(reachedWave,tier)=>{const m=1+(tier-1)*0.25;return{
 fish:Math.round(300+reachedWave*60*m),coin:Math.round(400+reachedWave*80*m),
 expBooks:Math.min(8,Math.floor(reachedWave/3))}};
const ENDLESS_DAILY_CAP={fish:3000,coin:4000,expBooks:12};
// 确定性随机（同周固定种子：出怪序列/三选一池全服一致）
function endlessRng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;
 let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;
 return((t^t>>>14)>>>0)/4294967296}}

// 装备掉落表（数据驱动，设计见 docs/装备掉落设计.md）
// 等阶：每10关一阶 tier=ceil(关卡/10)（1-10关=1阶，11-20=2阶……141-150=15阶，后续关卡无限按此升阶）
// 品质六色：白色普通→绿色优秀→蓝色稀有→紫色史诗→金色传说→红色神话（见 items.js QUALITY）
// 权重法：单件品质概率 = 该品质权重 / 总权重（总权重固定1000）；品质下限随等阶提升（高阶不再掉白绿）
// red神话=鼠王专属，仅每章BOSS关(第10关)掉落；猫初始无装备，全靠通关掉落慢慢穿满6部位
// 第一章为手调表；11关后公式生成：品质分布随进度 u=(n-10)/140 从蓝紫向紫金红迁移（锚点插值），
// 精英/谷底/BOSS 关分布右移（更好），BOSS 关 red 权重 60→200 随章节提升。
// count=保底件数 extra=额外多掉1件概率 equipLv=装备等级区间 quality=品质权重(缺省0=该关不掉)
const DROP_CLS_WEIGHTS={any:300,phys:140,mage:140,heal:140,tank:140,ctrl:140};
const DROP_CH1={
 1:{count:1,extra:0,  equipLv:[1,3],  quality:{grey:450,green:450,blue:100}},
 2:{count:1,extra:0,  equipLv:[2,4],  quality:{grey:300,green:500,blue:200}},
 3:{count:1,extra:.1, equipLv:[3,5],  quality:{grey:150,green:450,blue:350,purple:50}},
 4:{count:1,extra:.1, equipLv:[4,6], quality:{grey:50,green:400,blue:430,purple:120}},
 5:{count:2,extra:.3, equipLv:[5,7], quality:{green:250,blue:450,purple:270,gold:30}},
 6:{count:2,extra:.2, equipLv:[6,8],quality:{green:300,blue:480,purple:200,gold:20}},
 7:{count:1,extra:.15,equipLv:[7,9],quality:{green:150,blue:500,purple:300,gold:50}},
 8:{count:1,extra:.15,equipLv:[8,10],quality:{green:50,blue:450,purple:400,gold:100}},
 9:{count:1,extra:.2, equipLv:[9,11],quality:{blue:400,purple:430,gold:170}},
 10:{count:3,extra:0, equipLv:[10,12],quality:{blue:150,purple:470,gold:320,red:60}},
};
const DROP_ANCHORS=[ // 品质分布锚点（u=进度）：蓝紫→紫金单调迁移，锚点间线性插值
 [0,  {green:40,blue:360,purple:420,gold:180}],
 [.3, {blue:120,purple:480,gold:400}],
 [.65,{purple:300,gold:700}],
 [1,  {purple:180,gold:820}]];
function dropFormula(n){ // 11..150 关掉落公式
 const s=stageOf(n),u=(n-10)/140;                       // 进度 0→1
 const t=Math.min(1,u+(s===10?.1:s===5?.07:s===6?.035:0)); // 精英/谷底/BOSS 品质右移
 let a=DROP_ANCHORS[0],b=DROP_ANCHORS[DROP_ANCHORS.length-1];
 for(let i=0;i<DROP_ANCHORS.length-1;i++)
  if(t>=DROP_ANCHORS[i][0]&&t<=DROP_ANCHORS[i+1][0]){a=DROP_ANCHORS[i];b=DROP_ANCHORS[i+1];break}
 const f=b[0]===a[0]?0:(t-a[0])/(b[0]-a[0]);
 const redW=s===10?Math.round(60+140*u):0;               // 鼠王专属仅BOSS关，6%→20%
 const quality={};let assigned=redW;
 for(const q of['green','blue','purple','gold']){
  const w=Math.round(((a[1][q]||0)+((b[1][q]||0)-(a[1][q]||0))*f)*(1000-redW)/1000);
  if(w>=5){quality[q]=w;assigned+=w}}
 if(redW)quality.red=redW;
 const top=Object.keys(quality).sort((x,y)=>quality[y]-quality[x])[0];
 quality[top]+=1000-assigned;                            // 凑满总权重1000
 const lo=(chapterOf(n)-1)*10+s; // 装等=(阶-1)*10+章内关序，区间+2（精英/BOSS多+1）
 return{count:s===10?3:(s===5||s===6)?2:1,
  extra:s===10?0:s===5?.3:s===6?.25:Math.round((.12+.13*u)*100)/100,
  equipLv:[lo,lo+2+(s===5||s===10?1:0)],quality};
}
const DROP_TABLES={};
for(let n=1;n<=MAX_LEVEL;n++)DROP_TABLES[n]=n<=10?DROP_CH1[n]:dropFormula(n);
// 保底（防连续空车，计数存档 S.dropPity，出货清零；只在该关掉落表含目标品质时生效，不越级送高品质）
// blue:连续5次通关未出稀有+ -> 必出blue+；purple:连续10次未出史诗+ -> 必出purple+
// gold:连续20次未出金+ -> 必出金+（仅该关含金）；bossRed:BOSS关连续3次未出鼠王专属 -> 权重翻倍递增，第5次必出1件
const DROP_PITY={blue:5,purple:10,gold:20,bossRedSoft:3,bossRedHard:5};
// 装备等阶与属性公式（等阶×品质，core.mkEquip 与模拟工具共用，禁止各写一份）
// tierOfLevel: 每10关一阶，无限升阶；tierFactor: 同品质升一阶前期约+25%、后期约+6%（防数值爆炸，
// 高品质跨阶保值：上一阶红装仍强于下一阶紫装，下一阶金装才追平）；章内关序再±5%
const tierOfLevel=n=>Math.ceil(Math.max(1,n)/10);
const tierFactor=(tier,stage)=> (1.25+0.35*Math.sqrt(Math.max(0,tier-1))+0.33*Math.max(0,tier-1))*(0.94+0.012*(stage||5));
// 通关奖励公式（结算与关卡简介共用，禁止两处各写一份）：前期线性、后期放缓防货币爆炸
function clearRewards(n,win,tier){
 const fish=n<=10?260+n*90:1160+(n-10)*55;
 const coin=n<=10?420+n*130:1720+(n-10)*80;
 const mul=win?1:.7;
 const s=stageOf(n);
 return{fish:Math.round(fish*mul),coin:Math.round(coin*mul),
  ticket:win?(s===10?3:(s===5||s===6)?1:0):0,gem:tier===3?1:0}; // 券只精英/奖励/BOSS，钻石三星1（2026-12-29收紧）
}
const catExpReward=(n,win)=>Math.round((n<=10?40+n*35:390+(n-10)*22)*(win?1:.6));
const expBookReward=(n,win)=>win?2+Math.ceil(Math.min(n,30)/2)+Math.floor(Math.max(0,n-30)/15):1;
// 首通奖励（每关一次，结算发放；简介面板明示，随章节提升，BOSS关三倍档）
function firstClearReward(n){
 const c=chapterOf(n);
 const s=stageOf(n);
 const base={fish:200+n*30,coin:300+n*45,ticket:s===5?2:s===6?1:0,
  expBooks:3+Math.floor(n/20),gem:1+Math.floor(n/50)};
 if(isBossLevel(n))return{fish:base.fish*2,coin:base.coin*2,ticket:5,
  expBooks:base.expBooks+7,gem:base.gem+5};
 return base;
}

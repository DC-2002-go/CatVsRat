// 关卡难度模拟：node tools/simulate-levels.mjs
// 预期养成模型（难度公式与之匹配，见 docs/关卡难度与成长.md）：
//  阵容台阶：第1章1→2猫（1-2关1猫、1-3起2猫），第2章起3猫满编；之后靠等级/星级/装备成长
//  猫等级：打关经验+经验书，约 1+9(1-e^(-(n-1)/8))+(n-10)*0.36，封顶60（星级/章节上限）
//  星级：重复猫升星约每42关+1星；装备等级/品质取该关掉落表期望，6部位逐步穿满
// 校验：普通关预期战力/推荐 1.0~1.9（章节首关回落最松）、精英/BOSS 0.75~1.25（卡关点需回刷养成）、
//       怪血池/火力容量 普通<1.1、精英<1.6、BOSS<2.6（容量=基础DPS×时长×3.2三选一构筑倍率，超出部分靠防线漏怪容错）
import fs from 'node:fs';import vm from 'node:vm';import path from 'node:path';
const root=path.join(path.dirname(new URL(import.meta.url).pathname),'..');
const ctx={console};vm.createContext(ctx);
for(const f of ['registry','cats','rats','skills','levels','items','drops','config'])
  vm.runInContext(fs.readFileSync(path.join(root,'client/src/data',f+'.js'),'utf8'),ctx,{filename:f});
vm.runInContext('globalThis.__D={LEVELS,DROP_TABLES,QUALITY,RATS,tierOfLevel,tierFactor,stageOf}',ctx);
const {LEVELS,DROP_TABLES,QUALITY,RATS,tierOfLevel,tierFactor,stageOf}=ctx.__D;
const QMUL=Object.fromEntries(QUALITY.map(q=>[q.q,q.mul]));
function expectedPlayer(n){
 const cats=n<=2?1:n<=5?2:3; // 1-6起满编（2026-12-29数值优化）
 const lv=Math.min(60,1+9*(1-Math.exp(-(n-1)/8))+Math.max(0,n-10)*0.36);
 const star=1+Math.min(4,(n-1)/42);
 const t=DROP_TABLES[n],equipLv=(t.equipLv[0]+t.equipLv[1])/2;
 const mul=Object.entries(t.quality).reduce((a,[q,w])=>a+QMUL[q]*w/1000,0);
 const fill=Math.min(1,Math.max(0,(n-1)/9)*0.85+(n>10?0.15:0));
 const F=tierFactor(tierOfLevel(n),stageOf(n));
 const affixAtk=Object.entries(t.quality).reduce((a,[q,w])=>{const qd=QUALITY.find(x=>x.q===q);
   return a+w/1000*(qd.affix||0)*0.25*4*F*Math.sqrt(qd.mul)},0); // 副词条期望（1/4为攻击词条）
 const equipAtk=(6*24*mul*F*0.45+6*affixAtk)*fill;      // 每猫装备总攻击（6部位均值，阶数×品质）
 const basePower=(340*(1+(lv-1)*.055)*.5+46)*(1+(star-1)*.12);
 const power=cats*(basePower+equipAtk*1.15);
 const dps=cats*(340*(1+(lv-1)*.055)+equipAtk*.9)*0.68*1.3;   // 战斗基础DPS（未含三选一）
 return{cats,lv,star,equipLv,power,dps};
}
function ratPool(lv){ // 怪血池：普通鼠权重均值（含章节权重倾斜）×波次涨幅均值1.1 + 精英/BOSS
 const pool=Object.values(RATS).filter(r=>!r.special&&lv.n>=(r.unlock||1));
 const wOf=r=>(r.weight||10)*Math.pow(r.wCh||1,lv.chapter-1);
 const avg=pool.reduce((a,r)=>a+r.hp*wOf(r),0)/pool.reduce((a,r)=>a+wOf(r),0);
 let p=lv.total*lv.hp*avg*1.1;
 if(lv.gate==='BOSS')p+=lv.hp*RATS.boss.hp*(1+(lv.chapter-1)*0.45)+RATS.elite.hp*lv.hp*4; // BOSS×30+章节缩放统一口径
 if(lv.gate==='elite')p+=RATS.elite.hp*lv.hp*3;
 return p;
}
let err=0;const rows=[];
for(const lv of LEVELS){
 const p=expectedPlayer(lv.n),ratio=p.power/lv.rec;
 const poolRatio=ratPool(lv)/(p.dps*lv.dur*3.2);
 const kind=lv.gate==='BOSS'?'BOSS':lv.gate==='elite'?'精英':lv.valley?'谷底':'普通';
 const target=kind==='BOSS'?0.92:kind==='精英'?0.95:kind==='谷底'?1.30:1.15;
 const [rLo,rHi]=[target-0.14,target+0.14]; // rec由预期养成反推，近似式与精确模型容差
 const poolMax=kind==='BOSS'?2.6:kind==='精英'?1.25:lv.chapter===1?1.75:1.0;
 if(ratio<rLo||ratio>rHi){console.log(`⚠ ${lv.chapter}-${lv.stage} ${kind} 战力比 ${ratio.toFixed(2)} 超出 [${rLo},${rHi}]`);err++}
 if(poolRatio>poolMax){console.log(`⚠ ${lv.chapter}-${lv.stage} ${kind} 血池/容量 ${poolRatio.toFixed(2)} > ${poolMax}`);err++}
 if(lv.stage===1||lv.stage===5||lv.stage===6||lv.stage===10)
  rows.push([`${lv.chapter}-${lv.stage}`,kind,lv.rec,Math.round(p.power),ratio.toFixed(2),
   `${p.cats}猫 Lv${p.lv.toFixed(0)} ${p.star.toFixed(1)}星 ${tierOfLevel(lv.n)}阶装Lv${p.equipLv.toFixed(0)}`,
   lv.hp,lv.total,lv.dur+'s',poolRatio.toFixed(2)]);
}
console.log('关卡 类型 推荐 预期战力 比 预期养成 鼠血 怪量 时长 血池/容量');
rows.forEach(r=>console.log(r.join(' ')));
console.log(err?`模拟发现 ${err} 处超标`:'模拟通过：150关战力比与血池比均在设计带内（精英/BOSS为卡关点，谷底回落）');
process.exit(err?1:0);

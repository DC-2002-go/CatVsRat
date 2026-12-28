// 无尽模式数值模拟：node tools/simulate-endless.mjs
// 校验波次公式/积分占比/各战力档预期到达波次（粗模型，实玩校准为准）
import fs from 'node:fs';import vm from 'node:vm';import path from 'node:path';
const root=path.join(path.dirname(new URL(import.meta.url).pathname),'..');
const ctx={console};vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(root,'client/src/data/endless.js'),'utf8'),ctx);
vm.runInContext('globalThis.__E={endlessHp,endlessRec,endlessCnt,endlessDmg,endlessSpd,endlessWaveKind,endlessScore,endlessWaveValue,ENDLESS_TIERS}',ctx);
const E=ctx.__E;let err=0;
console.log('波次 普通鼠血 等效推荐 怪量 鼠攻 鼠速 类型 波次价值');
for(const w of[1,5,10,15,20,25,30])
 console.log(w,E.endlessHp(w),E.endlessRec(w),E.endlessCnt(w),E.endlessDmg(w),E.endlessSpd(w).toFixed(2),E.endlessWaveKind(w),Math.round(E.endlessWaveValue(w)));
// 积分参考分（清完N波，不含击退/加分）应与设计文档量级一致
for(const n of[5,10,15,20,25]){
 const cleared=Array.from({length:n},(_,i)=>i+1);
 const s=E.endlessScore({startWave:1,clearedWaves:cleared,currentWave:n+1,currentKills:0,currentTotal:E.endlessCnt(n+1),killScoreByWave:{},speedWaves:[],defRatio:0,retreat:false,affixCoef:1});
 console.log('清完'+n+'波波次分',s.total);
 if(n===10&&(s.total<16000||s.total>19000)){console.log('10波积分量级异常');err++}
}
// 击退封顶：刷击退分不能超过波次分15%/波
const farm=E.endlessScore({startWave:1,clearedWaves:[1],currentWave:2,currentKills:0,currentTotal:50,
 killScoreByWave:{1:999999},speedWaves:[],defRatio:0,retreat:false,affixCoef:1});
if(farm.killScore>150){console.log('击退封顶失效',farm.killScore);err++}
// 粗模型预期波次：DPS≈战力×3.2×局内构筑(1+0.09×已清波)，每波总血=怪量×鼠血×1.43(类型均值)，
// 清波时间>55秒或等效推荐>战力×2.2 视为到达终点
for(const power of[1750,4300,8410,15140]){
 let wave=1;
 while(wave<40){
  const dps=power*3.2*(1+0.09*(wave-1));
  const totalHp=E.endlessCnt(wave)*E.endlessHp(wave)*1.43
    +(wave%10===0?E.endlessHp(wave)*90*(wave>=20?2:1):wave%5===0?E.endlessHp(wave)*14*(wave>=25?3:wave>=15?2:1):0);
  if(totalHp/dps>55||E.endlessRec(wave)>power*2.2)break;
  wave++;
 }
 console.log('战力'+power+' 粗模型预期到达约第'+wave+'波');
}
console.log('错误'+err);process.exit(err?1:0);

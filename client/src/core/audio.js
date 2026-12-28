/* 音频引擎：WebAudio 全合成（无版权素材）
   设计依据同类休闲塔防/肉鸽：BGM 按场景自适应切换+交叉淡化（主页舒缓田园/战斗推进/无尽紧张），
   音效三层（低频主体+中频质感+高频点缀）分频段避免互相遮盖；每次播放随机音高±6%/音量±15% 防重复疲劳；
   混音总线 Master→压缩器→输出，音乐/音效分总线，大招/受击时音乐自动压低(ducking)；
   高频触发音效设最小间隔与并发上限，防叠加爆音。首次用户手势解锁 AudioContext。 */
const AudioSys=(()=>{
 let AC=null,master,musicBus,sfxBus,noiseBuf,unlocked=false;
 let scene='home',sceneGain=null,schedTimer=null,nextStepTime=0,step=0;
 const stats={bgmNotes:0,bgmScene:'',sfx:{},sfxTotal:0,ducked:0};
 const lastPlay={},active={n:0};
 const settings=()=>{ // 存档设置，兼容旧 sound 开关
   if(!S.audio)S.audio={music:S.sound!==false,sfx:S.sound!==false,musicVol:.7,sfxVol:.9};
   return S.audio};
 function ensure(){ if(AC)return AC;
   const Ctx=window.AudioContext||window.webkitAudioContext; if(!Ctx)return null;
   AC=new Ctx();
   const comp=AC.createDynamicsCompressor();
   comp.threshold.value=-14;comp.ratio.value=5;comp.attack.value=.004;comp.release.value=.18;
   master=AC.createGain();master.gain.value=.9;
   master.connect(comp);comp.connect(AC.destination);
   musicBus=AC.createGain();musicBus.connect(master);
   sfxBus=AC.createGain();sfxBus.connect(master);
   noiseBuf=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate);
   const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
   applyVolumes(); return AC}
 function applyVolumes(){if(!AC)return;const a=settings(),t=AC.currentTime;
   musicBus.gain.setTargetAtTime(a.music?a.musicVol*.5:0,t,.05);
   sfxBus.gain.setTargetAtTime(a.sfx?a.sfxVol:0,t,.03)}
 function unlock(){const ac=ensure();if(!ac)return;
   if(ac.state==='suspended')ac.resume();
   if(!unlocked){unlocked=true;startScheduler()}}
 document.addEventListener('pointerdown',unlock);
 document.addEventListener('keydown',unlock);
 /* ---------- 基础合成件 ---------- */
 function tone(o){ // {type,f,f2,t,dur,vol,bus,attack}
   const ac=AC,t=o.t||ac.currentTime,osc=ac.createOscillator(),g=ac.createGain();
   osc.type=o.type||'sine';osc.frequency.setValueAtTime(Math.max(20,o.f),t);
   if(o.f2)osc.frequency.exponentialRampToValueAtTime(Math.max(20,o.f2),t+o.dur);
   const atk=o.attack||.004;
   g.gain.setValueAtTime(.0001,t);
   g.gain.exponentialRampToValueAtTime(Math.max(.0002,o.vol),t+atk);
   g.gain.exponentialRampToValueAtTime(.0001,t+o.dur);
   osc.connect(g);g.connect(o.bus||sfxBus);osc.start(t);osc.stop(t+o.dur+.03)}
 function noise(o){ // {t,dur,vol,filter,freq,freq2,q,bus}
   const ac=AC,t=o.t||ac.currentTime,src=ac.createBufferSource();src.buffer=noiseBuf;src.loop=true;
   src.playbackRate.value=.85+Math.random()*.3;
   const fl=ac.createBiquadFilter();fl.type=o.filter||'bandpass';
   fl.frequency.setValueAtTime(o.freq||1200,t);
   if(o.freq2)fl.frequency.exponentialRampToValueAtTime(Math.max(40,o.freq2),t+o.dur);
   fl.Q.value=o.q||.9;
   const g=ac.createGain();g.gain.setValueAtTime(.0001,t);
   g.gain.exponentialRampToValueAtTime(Math.max(.0002,o.vol),t+(o.attack||.003));
   g.gain.exponentialRampToValueAtTime(.0001,t+o.dur);
   src.connect(fl);fl.connect(g);g.connect(o.bus||sfxBus);
   src.start(t,Math.random()*1.5);src.stop(t+o.dur+.03)}
 function duck(amount=.45,dur=.35){if(!AC||!settings().music)return;stats.ducked++;
   const t=AC.currentTime,base=settings().musicVol*.5;
   musicBus.gain.cancelScheduledValues(t);
   musicBus.gain.setTargetAtTime(base*amount,t,.02);
   musicBus.gain.setTargetAtTime(base,t+dur,.18)}
 /* ---------- BGM：五声音阶场景循环 ---------- */
 const N={C3:130.8,D3:146.8,E3:164.8,G3:196,A3:220,C4:261.6,D4:293.7,E4:329.6,G4:392,A4:440,
          C5:523.3,D5:587.3,E5:659.3,G5:784,A5:880,C6:1046.5,D6:1174.7,E6:1318.5,G6:1568,A6:1760,F3:174.6,F4:349.2};
 const SCENES={
  home:{bpm:92, // 田园舒缓：C大调五声，旋律+低音+轻拨弦和声
    mel:['E5',0,'G5',0,'A5',0,'G5','E5','D5',0,'E5',0,'C5',0,0,0,
         'E5',0,'G5',0,'A5',0,'C6',0,'A5','G5','E5','D5','C5',0,0,0],
    bass:['C3',0,0,0,'G3',0,0,0,'A3',0,0,0,'G3',0,0,0,'F3',0,0,0,'G3',0,0,0,'C3',0,0,0,'G3',0,0,0],
    harm:[0,0,'C5',0,0,0,'E5',0,0,0,'D5',0,0,0,'C5',0,0,0,'A4',0,0,0,'G4',0,0,0,'E4',0,0,0,'D4',0],drum:0},
  battle:{bpm:132, // 战斗推进：A小调五声，八分低音+鼓点
    mel:['A4',0,'C5',0,'E5',0,'D5','C5','A4',0,'G4',0,'A4',0,0,0,
         'A4',0,'C5',0,'E5',0,'G5','E5','D5','C5','D5',0,'A4',0,0,0],
    bass:['A3','A3',0,'A3','C4',0,'A3',0,'G3','G3',0,'G3','A3',0,'E3',0,
          'A3','A3',0,'A3','C4',0,'D4',0,'E3','E3',0,'E3','A3',0,'A3',0],
    harm:[0,0,0,0,'E5',0,0,0,0,0,0,0,'D5',0,0,0,0,0,0,0,'G5',0,0,0,0,0,'E5',0,0,0,0,0],drum:1},
  endless:{bpm:146, // 无尽紧张：D小调五声，更密低音+战鼓
    mel:['D5',0,'F4','A4',0,'D5',0,'C5','A4',0,'G4','A4','D5',0,0,0,
         'D5',0,'F4','A4',0,'C6',0,'A5','G5','E5','D5','C5','A4',0,0,0],
    bass:['D3','D3','D3',0,'D3',0,'F3','D3','C4','C4',0,'C4','A3',0,'G3','A3',
          'D3','D3','D3',0,'D3',0,'F3','A3','G3','G3',0,'E3','D3',0,'D3',0],
    harm:[0,0,'A4',0,0,0,0,0,0,0,'G4',0,0,0,0,0,0,0,'A4',0,0,0,'C5',0,0,0,0,0,0,0,0,0],drum:2}};
 function scheduleStep(s,t){const sc=SCENES[scene],i=s%32,bus=sceneGain;
   const mel=sc.mel[i];if(mel){tone({type:'triangle',f:N[mel],t,dur:.42,vol:.16,bus});
     tone({type:'sine',f:N[mel]*2,t,dur:.2,vol:.035,bus});stats.bgmNotes++}
   const bas=sc.bass[i];if(bas){tone({type:'sine',f:N[bas],t,dur:.3,vol:.20,bus});
     tone({type:'triangle',f:N[bas],t,dur:.18,vol:.06,bus});stats.bgmNotes++}
   const har=sc.harm[i];if(har){tone({type:'sine',f:N[har],t,dur:.5,vol:.055,bus});stats.bgmNotes++}
   if(sc.drum){const beat=i%4;
     if(beat===0)tone({type:'sine',f:120,f2:48,t,dur:.16,vol:.30,bus});           // 底鼓
     if(beat===2)noise({t,dur:.09,vol:.10,filter:'bandpass',freq:1900,q:.7,bus}); // 军鼓
     if(i%2===1)noise({t,dur:.04,vol:.035,filter:'highpass',freq:6500,bus});     // 踩镲
     if(sc.drum===2&&i%8===6)tone({type:'sine',f:190,f2:90,t,dur:.22,vol:.16,bus}); // 战鼓
     stats.bgmNotes++}}
 function startScheduler(){if(schedTimer||!AC)return;
   if(!sceneGain){sceneGain=AC.createGain();sceneGain.gain.value=0;sceneGain.connect(musicBus);
     sceneGain.gain.setTargetAtTime(1,AC.currentTime,.6)}
   nextStepTime=AC.currentTime+.06;step=0;
   schedTimer=setInterval(()=>{if(!AC||AC.state!=='running')return;
     const stepDur=60/SCENES[scene].bpm/2; // 八分音符
     while(nextStepTime<AC.currentTime+.14){scheduleStep(step,nextStepTime);step++;nextStepTime+=stepDur}},27)}
 function setScene(name){if(!SCENES[name]||name===scene&&sceneGain)return;
   scene=name;stats.bgmScene=name;
   if(!AC||!unlocked)return; // 未解锁先记场景，解锁后按此播放
   const old=sceneGain,t=AC.currentTime;
   sceneGain=AC.createGain();sceneGain.gain.value=0;sceneGain.connect(musicBus);
   sceneGain.gain.setTargetAtTime(1,t,.55);                    // 新场景淡入
   if(old){old.gain.setTargetAtTime(0,t,.45);                   // 旧场景淡出
     setTimeout(()=>{try{old.disconnect()}catch(e){}},2200)}
   step=0;nextStepTime=Math.max(nextStepTime,t+.05);startScheduler()}
 /* ---------- SFX：分层配方 ---------- */
 const jit=()=> .94+Math.random()*.12, vjit=()=> .85+Math.random()*.3;
 function play(name,minGap,fn){const a=settings();if(!a.sfx)return;
   const ac=ensure();if(!ac||ac.state!=='running')return;
   const now=performance.now();
   if(minGap&&lastPlay[name]&&now-lastPlay[name]<minGap)return;
   if(active.n>26)return;
   lastPlay[name]=now;active.n++;setTimeout(()=>active.n--,350);
   stats.sfx[name]=(stats.sfx[name]||0)+1;stats.sfxTotal++;fn(ac.currentTime)}
 const arp=(notes,dur,type,vol,gap)=>t=>notes.forEach((f,i)=>
   tone({type:type||'triangle',f:f*jit(),t:t+i*(gap||.09),dur,vol:vol*vjit()}));
 /* 8只猫攻击：音色与角色一一对应 */
 const CAT_SFX={
  daju:t=>{const p=jit(); // 大橘重炮：低沉炮声+轰鸣尾
    tone({type:'sine',f:150*p,f2:42,t,dur:.34,vol:.5*vjit()});
    noise({t,dur:.3,vol:.30,filter:'lowpass',freq:900,freq2:180});
    tone({type:'triangle',f:320*p,f2:90,t:t+.01,dur:.18,vol:.14})},
  yeying:t=>{const p=jit(); // 夜影弩箭：破空嗖声+弦响
    noise({t,dur:.16,vol:.16,filter:'bandpass',freq:2600*p,freq2:5200,q:2.2});
    tone({type:'triangle',f:1180*p,f2:640,t,dur:.1,vol:.10})},
  tuantuan:t=>{const p=jit(); // 团团治疗星光：柔和铃音上行
    tone({type:'sine',f:1046*p,t,dur:.28,vol:.16*vjit()});
    tone({type:'sine',f:1568*p,t:t+.06,dur:.32,vol:.12});
    tone({type:'sine',f:2093*p,t:t+.12,dur:.3,vol:.07})},
  shandian:t=>{const p=jit(); // 闪电双枪：清脆双连发
    [0,.055].forEach(d=>{noise({t:t+d,dur:.05,vol:.20,filter:'highpass',freq:2800});
      tone({type:'square',f:1500*p,f2:700,t:t+d,dur:.05,vol:.07})})},
  xueqiu:t=>{const p=jit(); // 雪球冰晶：清亮冰裂
    tone({type:'sine',f:2349*p,f2:1760,t,dur:.22,vol:.13*vjit()});
    noise({t,dur:.14,vol:.10,filter:'bandpass',freq:6200,q:3});
    tone({type:'sine',f:3136*p,t:t+.04,dur:.16,vol:.06})},
  ahui:t=>{const p=jit(); // 阿灰锅盖：金属盾击
    tone({type:'triangle',f:520*p,f2:310,t,dur:.2,vol:.24*vjit()});
    tone({type:'sine',f:1244*p,t,dur:.26,vol:.09});
    noise({t,dur:.08,vol:.13,filter:'bandpass',freq:1500,q:1.4})},
  huahua:t=>{const p=jit(); // 花花火球：火焰呼啸
    noise({t,dur:.3,vol:.22,filter:'bandpass',freq:700,freq2:2400,q:1.1});
    tone({type:'sawtooth',f:440*p,f2:880,t,dur:.24,vol:.05})},
  chuanzhang:t=>{const p=jit(); // 船长舰炮：中低炮+水花
    tone({type:'sine',f:190*p,f2:58,t,dur:.3,vol:.42*vjit()});
    noise({t,dur:.24,vol:.22,filter:'lowpass',freq:1300,freq2:320});
    noise({t:t+.05,dur:.18,vol:.07,filter:'bandpass',freq:3400,q:1})}};
 const CAT_ULT={ // 大招：各自主题动机
  daju:[196,262,392,523],yeying:[880,1175,1568,2093],tuantuan:[784,988,1175,1568],
  shandian:[988,1319,1568,1976],xueqiu:[1175,1568,2093,2637],ahui:[330,415,494,659],
  huahua:[523,659,784,1046],chuanzhang:[262,392,523,784]};
 const SFX={
  click:()=>play('click',70,t=>{tone({type:'triangle',f:720*jit(),f2:540,t,dur:.07,vol:.14});
    noise({t,dur:.03,vol:.05,filter:'bandpass',freq:2400})}),
  shoot:catId=>play('shoot:'+(catId||'daju'),45,CAT_SFX[catId]||CAT_SFX.daju),
  hit:()=>play('hit',55,t=>{const p=jit();
    noise({t,dur:.06,vol:.13*vjit(),filter:'bandpass',freq:900*p,freq2:420,q:1});
    tone({type:'triangle',f:260*p,f2:150,t,dur:.06,vol:.10})}),
  crit:()=>play('crit',90,t=>{const p=jit();
    tone({type:'triangle',f:1568*p,f2:2349,t,dur:.16,vol:.20});
    noise({t,dur:.1,vol:.14,filter:'bandpass',freq:4200,q:2});
    tone({type:'sine',f:3136*p,t:t+.03,dur:.14,vol:.08})}),
  die:()=>play('die',110,t=>{const p=jit(); // 鼠叫：短促吱声下滑
    tone({type:'sine',f:2400*p,f2:1500,t,dur:.13,vol:.10*vjit()});
    tone({type:'sine',f:2900*p,f2:1900,t:t+.05,dur:.1,vol:.06})}),
  hurt:()=>play('hurt',160,t=>{duck(.5,.3); // 防线受击：闷响+警示
    tone({type:'sine',f:130,f2:55,t,dur:.3,vol:.42});
    noise({t,dur:.22,vol:.2,filter:'lowpass',freq:700,freq2:200});
    tone({type:'square',f:220,f2:174,t:t+.02,dur:.18,vol:.07})}),
  warn:()=>play('warn',400,t=>{duck(.55,.4);
    [0,.16].forEach(d=>tone({type:'square',f:587,t:t+d,dur:.13,vol:.11}))}),
  choice:()=>play('choice',200,t=>arp([659,880,1046],.22,'sine',.14,.08)(t)),
  pick:()=>play('pick',120,t=>arp([784,1046,1318],.26,'triangle',.17,.07)(t)),
  level:()=>play('level',200,t=>arp([523,659,784,1046],.3,'triangle',.18,.09)(t)),
  reward:()=>play('reward',150,t=>{arp([988,1318,1568],.3,'sine',.16,.08)(t);
    noise({t,dur:.2,vol:.05,filter:'bandpass',freq:5200,q:2})}),
  sign:()=>play('sign',200,t=>arp([659,784,1046,1318],.34,'sine',.16,.1)(t)),
  gacha:()=>play('gacha',200,t=>{arp([784,988,1175,1568,2093],.36,'sine',.16,.09)(t);
    noise({t:t+.1,dur:.35,vol:.06,filter:'bandpass',freq:6000,q:2})}),
  ult:catId=>play('ult:'+(catId||'daju'),250,t=>{duck(.4,.6);
    arp(CAT_ULT[catId]||CAT_ULT.daju,.42,'triangle',.22,.1)(t);
    tone({type:'sine',f:110,f2:220,t,dur:.5,vol:.26});
    noise({t,dur:.4,vol:.1,filter:'bandpass',freq:900,freq2:3600,q:1.2})}),
  win:()=>play('win',400,t=>{duck(.6,.8);arp([523,659,784,1046,1318,1568],.5,'triangle',.2,.13)(t)}),
  lose:()=>play('lose',400,t=>{duck(.6,.8);arp([392,349,311,262],.55,'sine',.18,.2)(t)}),
 };
 function setAudio(patch){Object.assign(settings(),patch);S.sound=settings().music||settings().sfx;
   save();ensure();applyVolumes();if(unlocked)startScheduler()}
 return{SFX,setScene,setAudio,settings,unlock,
   stats:()=>({ctx:AC?AC.state:'none',unlocked,scene,...stats,sfx:{...stats.sfx}})};
})();
const SFX=AudioSys.SFX;
window.__audioStats=()=>AudioSys.stats();

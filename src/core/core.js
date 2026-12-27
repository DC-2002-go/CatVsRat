// 核心：存档 / 战力 / 音效合成
const $=s=>document.querySelector(s), el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), rnd=(a,b)=>a+Math.random()*(b-a), ri=(a,b)=>Math.floor(rnd(a,b+1));
const catById=id=>CATS.find(c=>c.id===id);
function defaultSave(){return{
 fish:1280,coin:3560,ticket:13,gem:8,progress:4,stars:{1:3,2:3,3:2},selLevel:4,
 cats:Object.fromEntries(CATS.map((c,i)=>[c.id,{owned:i<6,lv:[20,18,22,16,15,14,1,1][i],star:[3,3,3,2,2,2,1,1][i],shard:0}])),
 lineup:['daju','yeying','tuantuan'],selCat:'daju',pity:18,sinceSSR:12,sound:true,
 equip:{},bag:[],uid:1,claimed:{},wins:0,
}}
let S;
try{S=JSON.parse(localStorage.getItem('catvsrat-v3'))||defaultSave()}catch(e){S=defaultSave()}
if(!S.cats)S=defaultSave();
function save(){try{localStorage.setItem('catvsrat-v3',JSON.stringify(S))}catch(e){}}
function seedBag(){if(S.bag.length)return;
 const qs=['purple','blue','gold','blue','green','purple','blue','green','gold','blue'];
 SLOTS.forEach((s,i)=>{const q=qs[i%qs.length];S.bag.push(mkEquip(s.id,q,14+((i*3)%9)))});
 S.bag.push(mkEquip('claw','gold',20),mkEquip('vest','purple',18),mkEquip('boots','blue',17),mkEquip('goggles','purple',15));
 // 初始穿戴一部分，留一键穿戴提升空间
 ['collar','vest','boots'].forEach(slot=>{const it=S.bag.find(b=>b.slot===slot);if(it){S.equip[slot]=it.uid}});
 save();}
function mkEquip(slot,q,lv){const base={collar:22,claw:38,vest:30,goggles:18,boots:16,tail:20}[slot];
 const m=QUALITY.find(x=>x.q===q).mul;return{uid:S.uid++,slot,q,lv,atk:Math.round(base*m*(0.7+lv*0.045)*0.45),crit:slot==='claw'||slot==='goggles'?Math.round(3*m):0}}
function equipPower(){let p=0;for(const slot in S.equip){const it=S.bag.find(b=>b.uid===S.equip[slot]);if(it)p+=it.atk*1.1+it.crit*8}return p}
function catPower(id){const c=catById(id),st=S.cats[id];return Math.round((c.atk*(1+(st.lv-1)*.055)*.5+c.hp*.02)*(1+(st.star-1)*.12))}
function teamPower(){return Math.round( S.lineup.reduce((a,id)=>a+catPower(id),0)+equipPower())}
function activeBonds(){return BONDS.filter(b=>b.ids.every(id=>S.lineup.includes(id)))}
// 音效：WebAudio 合成，无外部素材
let AC=null;
function audio(){if(!S.sound)return null;if(!AC)AC=new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();return AC}
function tone(f,d=.12,type='sine',v=.12,slide=0){const ac=audio();if(!ac)return;const o=ac.createOscillator(),g=ac.createGain();
 o.type=type;o.frequency.value=f;if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(40,f+slide),ac.currentTime+d);
 g.gain.setValueAtTime(v,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+d);
 o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+d)}
const SFX={click:()=>tone(660,.07,'triangle',.08),shoot:()=>tone(rnd(880,1100),.06,'square',.025,-500),
 hit:()=>tone(rnd(200,300),.05,'triangle',.04,-100),crit:()=>tone(1320,.12,'triangle',.1,600),
 die:()=>tone(520,.14,'sine',.07,-320),hurt:()=>tone(140,.2,'sawtooth',.12,-60),
 level:()=>[523,659,784,1046].forEach((f,i)=>setTimeout(()=>tone(f,.16,'triangle',.11),i*80)),
 win:()=>[523,659,784,1046,1318].forEach((f,i)=>setTimeout(()=>tone(f,.24,'triangle',.12),i*110)),
 lose:()=>[392,330,262].forEach((f,i)=>setTimeout(()=>tone(f,.3,'sine',.11),i*160)),
 gacha:()=>[784,988,1175,1568].forEach((f,i)=>setTimeout(()=>tone(f,.18,'sine',.1),i*90)),
 ult:()=>tone(300,.4,'sawtooth',.1,900)};
let bgmTimer=null;
function bgm(){if(bgmTimer||!S.sound)return;const notes=[523,587,659,784,659,587,523,440];let i=0;
 bgmTimer=setInterval(()=>{if(S.sound)tone(notes[i++%notes.length],.32,'triangle',.028)},420)}
document.addEventListener('pointerdown',()=>{audio();bgm()},{once:true});
seedBag();

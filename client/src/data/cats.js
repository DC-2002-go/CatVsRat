// 猫配置表：加新角色 = 复制一条改数值/行为 + 放 3 张素材（全身/立绘/头像），其余全自动（抽卡/阵容/装备/战斗/图鉴）
// shot=弹道组件(kind/color/spd/size + splash溅射/pierce穿透/heal回防/slow减速/knock击退/burn点燃/shots连发)
// atkStyle=攻击动作组件(lunge前扑/recoil后坐/tilt倾斜/spin旋身/hop跳跃/sway摇摆) ultType=大招组件(heal/freeze/shield/volley/nuke)
// passive.defReduce=防线减伤(0.82=只受82%)，无被动不写
registerCat({id:'daju',name:'大橘',role:'重炮',cls:'phys',rarity:'R',q:'blue',atk:328,hp:2560,spd:1.2,crit:15,elem:'fire',ult:'重炮齐射',desc:'溅射炮击，鼠群克星',ultType:'nuke',ultMul:4.2,
 shot:{kind:'shell',color:'#ff8a2a',core:'#fff3c8',spd:760,size:15,splash:86,muzzle:'#ffb03a'},
 atkStyle:{lunge:6,recoil:30,tilt:-.14,spin:0,hop:0}});
registerCat({id:'yeying',name:'夜影',role:'刺客',cls:'phys',rarity:'SR',q:'purple',atk:356,hp:1980,spd:1.5,crit:28,elem:'bolt',ult:'暗影连弩',desc:'高暴击，专打精英鼠',ultType:'volley',
 shot:{kind:'boltArrow',color:'#b45aff',core:'#f3e2ff',spd:1280,size:8,pierce:1,muzzle:'#c98aff'},
 atkStyle:{lunge:34,recoil:8,tilt:.2,spin:.5,hop:10,ultSpin:1}});
registerCat({id:'tuantuan',name:'团团',role:'治疗',cls:'heal',rarity:'SR',q:'purple',atk:210,hp:2240,spd:1.1,crit:10,elem:'paw',ult:'星光治愈',desc:'修复防线，星光增益',ultType:'heal',
 shot:{kind:'star',color:'#ffd23e',core:'#fffbe8',spd:880,size:11,heal:.35,muzzle:'#ffe98a'},
 atkStyle:{lunge:10,recoil:6,tilt:-.1,spin:0,hop:30,ultSpin:1}});
registerCat({id:'shandian',name:'闪电',role:'速射',cls:'phys',rarity:'R',q:'blue',atk:246,hp:1860,spd:2.2,crit:18,elem:'bolt',ult:'疾风连射',desc:'双枪速射，攻速极快',ultType:'volley',
 shot:{kind:'tracer',color:'#ffe23e',core:'#ffffff',spd:1420,size:6,shots:2,muzzle:'#fff06a'},
 atkStyle:{lunge:16,recoil:14,tilt:.24,spin:0,hop:6,sway:1}});
registerCat({id:'xueqiu',name:'雪球',role:'冰控',cls:'ctrl',rarity:'SR',q:'purple',atk:264,hp:2050,spd:1.15,crit:12,elem:'ice',ult:'极寒新星',desc:'减速冻结，控场核心',ultType:'freeze',
 shot:{kind:'shard',color:'#5ac8ff',core:'#eaf9ff',spd:920,size:10,slow:.32,muzzle:'#aee9ff'},
 atkStyle:{lunge:12,recoil:10,tilt:-.18,spin:-.3,hop:8}});
registerCat({id:'ahui',name:'阿灰',role:'坦克',cls:'tank',rarity:'R',q:'blue',atk:198,hp:3400,spd:0.9,crit:8,elem:'paw',ult:'锅盖守护',desc:'防线减伤，坚不可摧',ultType:'shield',passive:{defReduce:.82},
 shot:{kind:'disc',color:'#ffb03a',core:'#fff3c8',spd:820,size:14,knock:46,muzzle:'#ffd23e'},
 atkStyle:{lunge:38,recoil:4,tilt:.08,spin:0,hop:0}});
registerCat({id:'huahua',name:'花花',role:'元素',cls:'mage',rarity:'SSR',q:'gold',atk:402,hp:2180,spd:1.25,crit:20,elem:'fire',ult:'花火法球',desc:'元素爆发，范围伤害',ultType:'nuke',ultMul:4.2,
 shot:{kind:'fireball',color:'#ff5a3a',core:'#ffe9a8',spd:840,size:14,burn:1.2,splash:64,muzzle:'#ff8a5a'},
 atkStyle:{lunge:14,recoil:10,tilt:.16,spin:.8,hop:18,ultSpin:1}});
registerCat({id:'chuanzhang',name:'船长',role:'召唤',cls:'phys',rarity:'SSR',q:'gold',atk:318,hp:2320,spd:1.6,crit:22,elem:'bolt',ult:'舰炮支援',desc:'双枪船长，火力支援',ultType:'volley',
 shot:{kind:'cannon',color:'#3a9aff',core:'#e2f2ff',spd:900,size:13,splash:58,muzzle:'#7ec2ff'},
 atkStyle:{lunge:8,recoil:24,tilt:-.2,spin:0,hop:4}});

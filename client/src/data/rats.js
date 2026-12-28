// 鼠配置表：加新怪 = registerRat 一条 + 放 rats/{img}.png；unlock=第几关开始出现，weight=刷怪权重（越大越常见）
// armor=减伤比例(0.45=只受55%伤害)；special:'elite'/'boss' 为特殊刷怪（不进普通权重池）；wCh=每章权重倍率（强力鼠随章节占比上升）
registerRat({id:'normal',name:'田鼠',img:'rat-normal',hp:1,spd:46,dmg:60,exp:2,scale:92,unlock:1,weight:38,wCh:0.94});
registerRat({id:'baby',name:'幼鼠',img:'rat-baby',hp:.55,spd:62,dmg:35,exp:1,scale:70,unlock:1,weight:62,wCh:0.86});
registerRat({id:'fast',name:'疾风鼠',img:'rat-fast',hp:.8,spd:88,dmg:55,exp:3,scale:88,unlock:2,weight:20,wCh:1.03});
registerRat({id:'shield',name:'盾甲鼠',img:'rat-shield',hp:3.2,spd:38,dmg:110,exp:4,scale:112,armor:.45,unlock:3,weight:13,wCh:1.07});
registerRat({id:'bomber',name:'爆爆鼠',img:'rat-bomber',hp:1.4,spd:58,dmg:260,exp:3,scale:96,unlock:4,weight:9,wCh:1.05});
registerRat({id:'tank',name:'铁桶鼠',img:'rat-tank',hp:6,spd:30,dmg:160,exp:6,scale:128,unlock:5,weight:7,wCh:1.09});
registerRat({id:'elite',name:'精英鼠',img:'rat-elite',hp:14,spd:34,dmg:240,exp:16,scale:150,special:'elite',unlock:7});
registerRat({id:'boss',name:'鼠王',img:'rat-boss',hp:90,spd:22,dmg:520,exp:60,scale:230,special:'boss',unlock:10});

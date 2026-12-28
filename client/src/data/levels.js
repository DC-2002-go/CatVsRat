// 关卡配置表：加新关/新章 = registerLevel 一条（n 递增，x/y 为主界面地图节点坐标，gate='elite'精英关/'BOSS'首领关，elite=镇守精英怪名，valley=谷底关）
// rec=推荐战力 total=总怪数 dur=时长秒 hp=普通鼠基础血 dmg=鼠攻倍率 spd=鼠速倍率
registerLevel({n:1,name:'粮仓门口',rec:180,total:130,dur:170,hp:380,dmg:.7,spd:.92,x:190,y:798});
registerLevel({n:2,name:'麦田小路',rec:260,total:160,dur:180,hp:520,dmg:.85,spd:.96,x:350,y:732});
registerLevel({n:3,name:'池塘边',rec:360,total:190,dur:190,hp:700,dmg:1,spd:1,x:228,y:662});
registerLevel({n:4,name:'村口防线',rec:480,total:220,dur:200,hp:920,dmg:1.15,spd:1.03,x:412,y:606});
registerLevel({n:5,name:'铁桶关口',rec:680,total:260,dur:210,hp:1180,dmg:1.35,spd:1.06,x:240,y:532,gate:'elite',elite:'铁桶鼠'});
registerLevel({n:6,name:'丰收谷底',rec:620,total:250,dur:205,hp:1100,dmg:1.25,spd:1.05,x:430,y:466,valley:1});
registerLevel({n:7,name:'旧磨坊',rec:860,total:290,dur:215,hp:1500,dmg:1.5,spd:1.09,x:282,y:402});
registerLevel({n:8,name:'鼠洞外围',rec:1080,total:320,dur:225,hp:1950,dmg:1.7,spd:1.12,x:472,y:344});
registerLevel({n:9,name:'巢穴通道',rec:1320,total:350,dur:235,hp:2500,dmg:1.95,spd:1.15,x:348,y:292});
registerLevel({n:10,name:'鼠王巢穴',rec:1750,total:380,dur:245,hp:3200,dmg:2.3,spd:1.18,x:566,y:268,gate:'BOSS',elite:'鼠王'});

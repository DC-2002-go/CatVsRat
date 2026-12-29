// 技能配置表：加新技能 = registerSkill 一条，apply(m) 修改战斗 mods（atk/spd/crit/critDmg/multi/pierce/splash/burn/ice/chain/poison/ultRate/expMul/eliteMul/freezeT）
registerSkill({id:'atk',name:'火力强化',elem:'fire',icon:'icon-elem-fire',desc:'全队攻击 +18%',tag:'火系',apply:m=>m.atk*=1.18});
registerSkill({id:'burn',name:'火焰弹',elem:'fire',icon:'icon-elem-fire',desc:'子弹点燃敌人，持续燃烧',tag:'火系',apply:m=>m.burn++});
registerSkill({id:'splash',name:'爆裂弹头',elem:'fire',icon:'icon-elem-fire',desc:'命中溅射范围 +40%',tag:'火系',apply:m=>m.splash*=1.4});
registerSkill({id:'ice',name:'冰霜弹',elem:'ice',icon:'icon-elem-ice',desc:'命中减速 30%，叠加冻结',tag:'冰系',apply:m=>m.ice++});
registerSkill({id:'freeze',name:'极寒领域',elem:'ice',icon:'icon-elem-ice',desc:'周期冻结全屏鼠群 1.5 秒',tag:'冰系',apply:m=>m.freezeT=1});
registerSkill({id:'chain',name:'冰电连锁',elem:'bolt',icon:'icon-elem-bolt',desc:'闪电在鼠群间连锁跳跃',tag:'组合',apply:m=>m.chain++});
registerSkill({id:'bolt',name:'雷电弹',elem:'bolt',icon:'icon-elem-bolt',desc:'攻击附带闪电链伤害',tag:'电系',apply:m=>{m.chain++;m.atk*=1.06}});
registerSkill({id:'speed',name:'连射强化',elem:'paw',icon:'icon-elem-paw',desc:'攻速提升 15%',tag:'连射',apply:m=>m.spd*=1.15});
registerSkill({id:'multi',name:'双管齐下',elem:'paw',icon:'icon-elem-paw',desc:'每名角色 +1 发子弹',tag:'连射',apply:m=>m.multi++});
registerSkill({id:'pierce',name:'穿透弹',elem:'paw',icon:'icon-elem-paw',desc:'子弹穿透 +2 个目标',tag:'连射',apply:m=>m.pierce+=2});
registerSkill({id:'crit',name:'致命爪击',elem:'poison',icon:'icon-elem-poison',desc:'暴击率 +12%，暴伤 +40%',tag:'毒系',apply:m=>{m.crit+=12;m.critDmg+=.4}});
registerSkill({id:'poison',name:'剧毒弹',elem:'poison',icon:'icon-elem-poison',desc:'命中中毒，持续掉血',tag:'毒系',apply:m=>m.poison++});
registerSkill({id:'hp',name:'加固粮仓',elem:'paw',icon:'icon-res-heart',desc:'防线耐久+18%并修复；耐久越高攻击越高(上限+12%)',tag:'通用',apply:(m,B)=>{B.defMax=Math.round(B.defMax*1.18);B.def=Math.min(B.defMax,B.def+B.defMax*.15);m.defAtk=(m.defAtk||0)+1}});
registerSkill({id:'ult',name:'大招充能',elem:'bolt',icon:'icon-elem-bolt',desc:'大招充能速度 +35%',tag:'通用',apply:m=>m.ultRate*=1.35});
registerSkill({id:'exp',name:'经验铃铛',elem:'paw',icon:'icon-ui-star',desc:'经验获取 +30%，并立即免费刷新1次',tag:'通用',apply:(m,B)=>{m.expMul*=1.3;if(B)B.refresh=(B.refresh||0)+1}});
registerSkill({id:'dmg',name:'弱点洞悉',elem:'fire',icon:'icon-elem-fire',desc:'对精英/BOSS 伤害 +35%',tag:'火系',apply:m=>m.eliteMul*=1.35});

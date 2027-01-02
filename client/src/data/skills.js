// 技能配置表：加新技能 = registerSkill 一条，apply(m) 修改战斗 mods（atk/spd/crit/critDmg/multi/pierce/splashLv/burn/ice/chain/poison/ultRate/expMul/eliteMul/fullHpMul/freezeT）
// 数值口径（2027-01-02 天赋再平衡：多目标太强/单体太弱，用户反馈后模拟迭代）：
// 多目标一律衰减且不连环触发：副弹22%不穿透/不触发；穿透衰减100/32/20/12；溅射半径60/78/95伤害21/24/27%；
// 连锁衰减28/17/10防回跳；多目标每层附带攻击+12~14%保BOSS战，单体攻击+34/攻速+27/暴击+22%暴伤+85%。
registerSkill({id:'atk',name:'火力强化',elem:'fire',icon:'icon-elem-fire',desc:'全队攻击 +34%',tag:'火系',apply:m=>m.atk*=1.34});
registerSkill({id:'burn',name:'火焰弹',elem:'fire',icon:'icon-elem-fire',desc:'点燃：燃烧 28%/层叠3层·传染，攻击 +12%',tag:'火系',apply:m=>{m.burn++;m.atk*=1.12}});
registerSkill({id:'splash',name:'爆裂弹头',elem:'fire',icon:'icon-elem-fire',desc:'溅射半径60/78/95·伤害21/24/27%，攻击 +14%',tag:'火系',apply:m=>{m.splashLv=(m.splashLv||0)+1;m.atk*=1.14}});
registerSkill({id:'ice',name:'冰霜弹',elem:'ice',icon:'icon-elem-ice',desc:'减速 22%/层·冻结 6%/层，攻击 +16%',tag:'冰系',apply:m=>{m.ice++;m.atk*=1.16}});
registerSkill({id:'freeze',name:'极寒领域',elem:'ice',icon:'icon-elem-ice',desc:'每16秒冻结全屏 1.5 秒，攻击 +16%',tag:'冰系',max:1,apply:m=>{m.freezeT=1;m.atk*=1.16}});
registerSkill({id:'chain',name:'冰电连锁',elem:'bolt',icon:'icon-elem-bolt',desc:'闪电连锁 +1 跳，衰减 28/17/10%，攻击 +12%',tag:'组合',apply:m=>{m.chain++;m.atk*=1.12}});
registerSkill({id:'bolt',name:'雷电弹',elem:'bolt',icon:'icon-elem-bolt',desc:'连锁 +1 跳（衰减28/17/10%），攻击 +14%',tag:'电系',apply:m=>{m.chain++;m.atk*=1.14}});
registerSkill({id:'speed',name:'连射强化',elem:'paw',icon:'icon-elem-paw',desc:'攻速提升 27%',tag:'连射',apply:m=>m.spd*=1.27});
registerSkill({id:'multi',name:'双管齐下',elem:'paw',icon:'icon-elem-paw',desc:'+1 发副弹（22%伤害，不穿透/不触发），攻击 +12%',tag:'连射',max:2,apply:m=>{m.multi++;m.atk*=1.12}});
registerSkill({id:'pierce',name:'穿透弹',elem:'paw',icon:'icon-elem-paw',desc:'穿透 +1 个目标，次目标衰减 32/20/12%，攻击 +12%',tag:'连射',apply:m=>{m.pierce+=1;m.atk*=1.12}});
registerSkill({id:'crit',name:'致命爪击',elem:'poison',icon:'icon-elem-poison',desc:'暴击率 +22%，暴伤 +85%',tag:'毒系',apply:m=>{m.crit+=22;m.critDmg+=.85}});
registerSkill({id:'poison',name:'剧毒弹',elem:'poison',icon:'icon-elem-poison',desc:'中毒 25%/层叠3层·易伤+10%/层，攻击 +12%',tag:'毒系',apply:m=>{m.poison++;m.atk*=1.12}});
registerSkill({id:'hp',name:'加固粮仓',elem:'paw',icon:'icon-res-heart',desc:'防线耐久+18%并修复；耐久越高攻击越高(上限+20%)',tag:'通用',apply:(m,B)=>{B.defMax=Math.round(B.defMax*1.18);B.def=Math.min(B.defMax,B.def+B.defMax*.15);m.defAtk=(m.defAtk||0)+1}});
registerSkill({id:'ult',name:'大招充能',elem:'bolt',icon:'icon-elem-bolt',desc:'大招充能速度 +55%',tag:'通用',apply:m=>m.ultRate*=1.55});
registerSkill({id:'exp',name:'经验铃铛',elem:'paw',icon:'icon-ui-star',desc:'经验获取 +30%，并立即免费刷新1次',tag:'通用',apply:(m,B)=>{m.expMul*=1.3;if(B)B.refresh=(B.refresh||0)+1}});
registerSkill({id:'dmg',name:'弱点洞悉',elem:'fire',icon:'icon-elem-fire',desc:'对精英/BOSS +75%，对满血目标 +30%',tag:'火系',apply:m=>{m.eliteMul*=1.75;m.fullHpMul=(m.fullHpMul||1)*1.30}});

// 技能配置表：加新技能 = registerSkill 一条，apply(m) 修改战斗 mods（atk/spd/crit/critDmg/multi/pierce/splashLv/burn/ice/chain/poison/ultRate/expMul/eliteMul/fullHpMul/freezeT）
// 数值口径（2027-01-02 用户批准数值+难度同批，沿用 2026-12-31 模拟最终表）：
// 多目标一律衰减且不连环触发：副弹35%不触发连锁/溅射/状态；穿透+1/层衰减100/55/32/20、次级不触发溅射/连锁；
// 溅射默认0、天赋半径70/95/120伤害40/48/56%+每层攻击+16%；连锁衰减50/32/20防回跳；弱流派补直伤。
registerSkill({id:'atk',name:'火力强化',elem:'fire',icon:'icon-elem-fire',desc:'全队攻击 +24%',tag:'火系',apply:m=>m.atk*=1.24});
registerSkill({id:'burn',name:'火焰弹',elem:'fire',icon:'icon-elem-fire',desc:'点燃：燃烧 34%/层叠3层·传染，攻击 +6%',tag:'火系',apply:m=>{m.burn++;m.atk*=1.06}});
registerSkill({id:'splash',name:'爆裂弹头',elem:'fire',icon:'icon-elem-fire',desc:'溅射半径70/95/120·伤害32/38/44%，攻击 +16%',tag:'火系',apply:m=>{m.splashLv=(m.splashLv||0)+1;m.atk*=1.16}});
registerSkill({id:'ice',name:'冰霜弹',elem:'ice',icon:'icon-elem-ice',desc:'减速 22%/层·冻结 6%/层，攻击 +16%',tag:'冰系',apply:m=>{m.ice++;m.atk*=1.16}});
registerSkill({id:'freeze',name:'极寒领域',elem:'ice',icon:'icon-elem-ice',desc:'每16秒冻结全屏 1.5 秒，攻击 +10%',tag:'冰系',max:1,apply:m=>{m.freezeT=1;m.atk*=1.10}});
registerSkill({id:'chain',name:'冰电连锁',elem:'bolt',icon:'icon-elem-bolt',desc:'闪电连锁 +1 跳，衰减 50/32/20%',tag:'组合',apply:m=>m.chain++});
registerSkill({id:'bolt',name:'雷电弹',elem:'bolt',icon:'icon-elem-bolt',desc:'连锁 +1 跳（衰减50/32/20%），攻击 +6%',tag:'电系',apply:m=>{m.chain++;m.atk*=1.06}});
registerSkill({id:'speed',name:'连射强化',elem:'paw',icon:'icon-elem-paw',desc:'攻速提升 18%',tag:'连射',apply:m=>m.spd*=1.18});
registerSkill({id:'multi',name:'双管齐下',elem:'paw',icon:'icon-elem-paw',desc:'+1 发副弹（35%伤害，不触发连锁/溅射/状态）',tag:'连射',max:2,apply:m=>m.multi++});
registerSkill({id:'pierce',name:'穿透弹',elem:'paw',icon:'icon-elem-paw',desc:'穿透 +1 个目标，次目标衰减 55/32/20%',tag:'连射',apply:m=>m.pierce+=1});
registerSkill({id:'crit',name:'致命爪击',elem:'poison',icon:'icon-elem-poison',desc:'暴击率 +18%，暴伤 +60%',tag:'毒系',apply:m=>{m.crit+=18;m.critDmg+=.6}});
registerSkill({id:'poison',name:'剧毒弹',elem:'poison',icon:'icon-elem-poison',desc:'中毒 30%/层叠3层·易伤+10%/层，攻击 +6%',tag:'毒系',apply:m=>{m.poison++;m.atk*=1.06}});
registerSkill({id:'hp',name:'加固粮仓',elem:'paw',icon:'icon-res-heart',desc:'防线耐久+18%并修复；耐久越高攻击越高(上限+12%)',tag:'通用',apply:(m,B)=>{B.defMax=Math.round(B.defMax*1.18);B.def=Math.min(B.defMax,B.def+B.defMax*.15);m.defAtk=(m.defAtk||0)+1}});
registerSkill({id:'ult',name:'大招充能',elem:'bolt',icon:'icon-elem-bolt',desc:'大招充能速度 +35%',tag:'通用',apply:m=>m.ultRate*=1.35});
registerSkill({id:'exp',name:'经验铃铛',elem:'paw',icon:'icon-ui-star',desc:'经验获取 +30%，并立即免费刷新1次',tag:'通用',apply:(m,B)=>{m.expMul*=1.3;if(B)B.refresh=(B.refresh||0)+1}});
registerSkill({id:'dmg',name:'弱点洞悉',elem:'fire',icon:'icon-elem-fire',desc:'对精英/BOSS +45%，对满血目标 +15%',tag:'火系',apply:m=>{m.eliteMul*=1.45;m.fullHpMul=(m.fullHpMul||1)*1.15}});

// 活动中心注册表：新增活动只在这里 registerActivity 一条，不改逻辑代码。
// 签到是独立系统（左侧「签到」入口），不注册到这里、不计活动红点。
//
// 字段：
//   id          唯一 id（领取记录按 id 存，勿改已上线活动的 id）
//   name        活动名；icon 图标（相对 assets/model/）；tag 角标如「限时」，可省
//   desc        一句话说明，可省（保持简短，奖励用图标展示）
//   order       排序，越小越靠前，默认 100
//   enabled     false 时不展示（下线/预告开关），默认 true
//   startAt/endAt 'YYYY-MM-DD' 活动起止（含当天），可省=长期
//   unlockAt    解锁进度（S.progress 达到才展示），可省
//   type        'claim' 领取型：配 reward + period('daily'|'weekly'|'once')，到周期可领、红点自动计算
//               'page'  页面型：配 open（全局函数名，如 'showEndless'），点击前往；
//                       可选 badge（全局函数名，返回真值/数字时计入红点）
//
// 示例（领取型，每日礼包）：
// registerActivity({id:'daily_gift',name:'每日礼包',icon:'icons2/icon-chest.webp',tag:'每日',
//   type:'claim',period:'daily',reward:{fish:300,expBooks:2},order:10});
// 示例（页面型，限时玩法）：
// registerActivity({id:'spring_event',name:'春野大作战',icon:'icons2/icon-chest.webp',tag:'限时',
//   desc:'限时挑战',type:'page',open:'showSpringEvent',startAt:'2027-02-01',endAt:'2027-02-14',order:20});
//
// 当前无在架活动：活动中心显示「暂无活动」，首页活动入口无红点。

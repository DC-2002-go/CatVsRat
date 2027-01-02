import os,json,re
root=os.path.expanduser('~/workspace/projects/CatVsRat/client/assets')
files=[]
for dp,_,fns in os.walk(root):
 for fn in fns:
  rel=os.path.relpath(os.path.join(dp,fn),root).replace(os.sep,'/')
  if rel.endswith(('.png','.webp','.jpg','.svg')): files.append(rel)
files.sort()
catmap={'bg':'背景','cats':'角色','portraits':'角色立绘','avatars':'角色头像','cats-back':'角色背面','skins':'皮肤','skins-back':'皮肤背面','rats':'怪物','icons':'图标','icons2':'入口图标','equip':'装备','gems':'宝石','items':'物品','decor':'装饰','ui':'UI组件','runtime':'UI组件','svg':'SVG源'}
def slot(rel):
 p=rel.split('/'); name=re.sub(r'\.[^.]+$','',p[-1])
 # semantic special
 if rel.startswith('model/bg/bg-map-'): return 'bg.map.'+name[7:]
 if rel.startswith('model/bg/bg-gate-'): return 'bg.battle.'+name[8:]
 if rel.startswith('model/bg/'): return 'bg.'+re.sub(r'^bg2?-','',name).replace('-','.')
 if rel.startswith('model/icons/icon-res-'): return 'icon.res.'+name[9:]
 if rel.startswith('model/icons/icon-elem-'): return 'icon.elem.'+name[10:]
 if rel.startswith('model/icons/icon-ui-'): return 'icon.ui.'+name[8:]
 if rel.startswith('model/icons2/icon-'): return 'icon.entry.'+name[5:]
 if rel.startswith('model/ui2/icons/'): return 'icon.ui2.'+name
 if rel.startswith('model/ui2/skills/'): return 'icon.skill.'+name
 if rel.startswith('model/ui2/items/'): return 'item.ui2.'+name.replace('-','.')
 if rel.startswith('model/cats/cat-'): return 'char.'+name[4:]+'.front'
 if rel.startswith('model/portraits/portrait-'): return 'char.'+name[9:]+'.portrait'
 if rel.startswith('model/avatars/avatar-'): return 'char.'+name[7:]+'.avatar'
 if rel.startswith('model/cats-back/cat-back-'): return 'char.'+name[9:]+'.back'
 if rel.startswith('model/skins/skin-'): return 'skin.'+name[5:]+'.front'
 if rel.startswith('model/skins-back/skin-back-'): return 'skin.'+name[10:]+'.back'
 if rel.startswith('model/rats/'): return 'rat.'+name.replace('rat-','')
 if rel.startswith('model/equip/equip-'): return 'equip.'+name[6:]
 if rel.startswith('model/gems/gem-'):
  a=name[4:].rsplit('-',1); return f'gem.{a[0]}.{a[1]}'
 if rel.startswith('model/items/item-'): return 'item.'+name[5:].replace('-','.')
 if rel.startswith('model/decor/decor-'): return 'decor.'+name[6:]
 if rel.startswith('runtime/ui/ui-'): return 'ui.'+name[3:].replace('-','.')
 if rel.startswith('model/ui/'): return 'ui.src.'+name.replace('-','.')
 parts=[x for x in p[:-1] if x not in ('model',)]+[name]
 return '.'.join(re.sub(r'[^a-zA-Z0-9]+','.',x).strip('.') for x in parts)

CATS={'daju':'大橘','yeying':'夜影','tuantuan':'团团','shandian':'闪电','xueqiu':'雪球','ahui':'阿灰','huahua':'花花','chuanzhang':'船长'}
SKINS={'daju':'熔火灶神','yeying':'暗月影刃','tuantuan':'森罗花灵','shandian':'雷霆信使','xueqiu':'极寒冰皇','ahui':'不动城门','huahua':'百花天女','chuanzhang':'沧海龙舰长'}
RATS={'normal':'田鼠','baby':'幼鼠','fast':'疾风鼠','shield':'盾甲鼠','bomber':'爆爆鼠','tank':'铁桶鼠','elite':'精英鼠','boss':'鼠王'}
SEASON={'spring':'春野粮仓','autumn':'金秋麦原','winter':'雪原粮道','night':'月夜菇林','canyon':'枫火峡谷','castle':'鼠王城堡'}
WORDS={'fish':'鱼干','coin':'金币','gem':'钻石','ticket':'招募券','heart':'防线耐久','star':'星级','fire':'火系','ice':'冰系','bolt':'电系','paw':'爪击','poison':'毒系','bag':'背包','chest':'宝箱','equip':'装备','friends':'好友','gacha':'招募','mail':'邮件','rank':'排行榜','settings':'设置','shop':'商城','sign':'签到','skin':'皮肤','tasks':'任务','task':'任务','activity':'活动','battle':'战斗','cat':'角色','endless':'无尽','home':'首页','lock':'锁定','blue':'蓝色','purple':'紫色','red':'红色','gold':'金色','green':'绿色','grey':'灰色','boots':'战靴','claw':'利爪','collar':'项圈','goggles':'护目镜','tail':'尾饰','vest':'护甲','portal':'传送门','wheat':'麦穗','ribbon':'缎带','signboard':'告示牌','shield':'盾牌','stump':'木桩','wreath':'花环','node':'关卡节点','panel':'面板','card':'卡牌','frame':'边框','bar':'进度条','exp':'经验','hp':'生命','wave':'波次','btn':'按钮','primary':'主','secondary':'次','icon':'图标','pressed':'按下态','current':'当前关','done':'已通关','locked':'未解锁','threshold':'精英关','boss':'BOSS关','quality':'品质','side':'侧边','backpack':'背包','banner':'横幅','ornate':'华丽','badge':'徽章','cell':'格子','button':'按钮','atk':'攻击','crit':'暴击','heal':'治疗','ult':'大招','splash':'溅射','burn':'燃烧','freeze':'冻结','chain':'连锁','speed':'攻速','multi':'多重弹道','pierce':'穿透','dmg':'精英伤害','preview':'预览图','sheet':'素材表','office':'办公室','stage':'舞台','hall':'大厅','world':'世界地图','map':'地图','battle':'战斗','home':'首页','gacha':'招募','shop':'商城','sign':'签到','endless':'无尽'}
def cn_name(slot,rel,cat):
 base=os.path.basename(rel)
 # strip svg/ui.src prefixes for naming
 core=slot
 for pre in ('svg.','ui.src.'):
  if core.startswith(pre): core=core[len(pre):]
 parts=core.split('.')
 # characters / skins / rats
 if parts[0]=='char' and len(parts)>=3:
  kind={'avatar':'头像','front':'正面形象','back':'背面形象（战斗）','portrait':'立绘'}.get(parts[2],parts[2])
  return f"{CATS.get(parts[1],parts[1])}·{kind}",f"角色{CATS.get(parts[1],'')}的{kind}，用于{'顶栏/大招按钮' if parts[2]=='avatar' else '战斗城墙站位' if parts[2]=='back' else '详情/阵容/图鉴'}"
 if parts[0]=='skin' and len(parts)>=3:
  kind='背面形象（战斗）' if parts[2]=='back' else '正面形象'
  return f"{SKINS.get(parts[1],parts[1])}皮肤·{kind}",f"{CATS.get(parts[1],'')}炫酷皮肤{SKINS.get(parts[1],'')}的{kind}，穿戴后替换角色形象"
 if parts[0]=='rat':
  return RATS.get(parts[1],parts[1]),f"怪物{RATS.get(parts[1],'')}战斗形象，关卡出没"
 if parts[0]=='bg':
  if 'battle' in parts and parts[-1] in SEASON: return f"{SEASON[parts[-1]]}·战斗背景",f"{SEASON[parts[-1]]}地图战斗全宽路面背景"
  if 'map' in parts and parts[-1] in SEASON: return f"{SEASON[parts[-1]]}·选关背景",f"{SEASON[parts[-1]]}地图选关页背景"
  m={'world':'世界地图背景','hall':'大厅背景','gacha':'招募背景','shop':'商城背景','sign':'签到背景','stage':'舞台背景','endless':'无尽模式背景','office':'办公室背景','home':'首页背景','battle':'战斗背景'}
  for k,v in m.items():
   if k in parts: return v,f"{v}，全屏铺底"
 if parts[0]=='gem' and len(parts)>=3:
  return f"{WORDS.get(parts[1],parts[1])}宝石·{parts[2]}级",f"{parts[2]}级{WORDS.get(parts[1],'')}宝石，镶嵌提升对应属性，4颗合成升一级"
 if parts[0]=='equip' or (parts[:2]==['item','ui2'] and len(parts)>=4 and parts[2]=='equip'):
  w=parts[-1]; return f"装备·{WORDS.get(w,w)}",f"{WORDS.get(w,w)}部位装备图标，背包/穿戴/掉落展示"
 if 'chest' in parts:
  c=WORDS.get(parts[-1],''); suf='（新版）' if 'ui2' in parts else ''; return (f"{c}宝箱{suf}" if c!='宝箱' else '宝箱入口图标'),f"{c}宝箱图标，通关档位/礼包奖励展示"
 if 'gift' in parts: return "礼包礼盒"+('（新版）' if 'ui2' in parts else ''),"礼包图标，新手/鱼干/招募礼包统一使用"
 if 'gacha' in parts and parts[0]=='item': return "招募纸箱（旧）","旧招募礼包纸箱图，已由礼包礼盒统一替代"
 if 'exp' in parts and 'book' in parts: return "经验书","经验书图标，使用给角色加经验"
 if parts[0]=='icon':
  if 'res' in parts: w=parts[-1]; return f"{WORDS.get(w,w)}图标",f"资源{WORDS.get(w,w)}图标，顶栏/奖励/消耗统一使用"
  if 'elem' in parts: w=parts[-1]; return f"{WORDS.get(w,w)}元素图标",f"{WORDS.get(w,w)}技能/元素标识"
  if 'skill' in parts: w=parts[-1]; return f"技能图标·{WORDS.get(w,w)}",f"三选一技能{WORDS.get(w,w)}图标"
  w=parts[-1]; return f"{WORDS.get(w,w)}入口图标",f"{WORDS.get(w,w)}功能入口图标"
 if parts[:2]==['item','ui2']:
  if 'res' in parts: w=parts[-1]; return f"{WORDS.get(w,w)}图标（新版）",f"资源{WORDS.get(w,w)}新版图标，奖励/背包展示"
  w=parts[-1]; return f"{WORDS.get(w,w)}图标（新版）",f"{WORDS.get(w,w)}新版物品图标"
 if parts[0]=='decor':
  name=''.join(WORDS.get(x,x) for x in '-'.join(parts[1:]).split('-')); return f"装饰·{name}",f"{name}装饰素材，标题/节点点缀"
 if parts[0] in ('ui','ui2') or core.startswith('ui.'):
  name=''.join(WORDS.get(x,x) for x in parts if x not in ('ui','ui2','components','src'))
  return f"UI组件·{name}",f"{name}界面组件，按钮/面板/节点/品质框等"
 if parts[0]=='preview': return "素材预览表","素材总览预览图，非游戏内使用"
 name=''.join(WORDS.get(x,x) for x in parts)
 return f"{cat}·{name}",f"{cat}素材：{name}"

seen={}; raw=[]
for rel in files:
 s=slot(rel)
 if s in seen:
  i=2
  while f'{s}.{i}' in seen:i+=1
  s=f'{s}.{i}'
 seen[s]=rel
 seg=rel.split('/')
 cat='其他'
 for x in seg:
  if x in catmap:cat=catmap[x];break
 if '/bg/' in rel:cat='背景'
 if rel.startswith('model/ui2/skills/'):cat='技能图标'
 raw.append({'slot':s,'name':cn_name(s,rel,cat)[0],'desc':cn_name(s,rel,cat)[1],'category':cat,'builtin':'assets/'+rel,'rel':rel,
  'spec':('竖版背景，建议900×1600以上' if cat=='背景' else '透明PNG/WebP，建议256×256以上'),'maxBytes':8388608 if cat=='背景' else 2097152})

# ---- A 变体合并：一个逻辑资源一张卡 ----
# canonical=游戏运行时生效槽位（换图只换它）；ui2新版/旧版/源文件/SVG源收进卡内 variants，
# 不再单独成卡，避免管理端换错同名卡不生效。源文件单独分区（category=源文件，sourceOnly 不可上传）。
SEASONS=('spring','autumn','winter','night','canyon','castle')
def logical(e):
 s,rel=e['slot'],e['rel']
 if s.startswith('svg.'):
  core=s[4:]
  # svg.avatar/cat/portrait.<id> -> char.<id>.avatar/front/portrait
  m=re.match(r'^(avatar|cat|portrait)\.([a-z]+)$',core)
  if m: core='char.'+m.group(2)+'.'+{'avatar':'avatar','cat':'front','portrait':'portrait'}[m.group(1)]
  core=core.replace('decor.node.stump','decor.node-stump').replace('decor.ribbon.red','decor.ribbon-red').replace('decor.shield.paw','decor.shield-paw').replace('decor.wheat.wreath','decor.wheat-wreath')
  if core=='bg.battle.2x': core='bg.battle'
  if core=='bg.home.2x': core='bg.home'
  if core=='item.gacha.box': core='item.gift.box'
  return core,'SVG源'
 if s.startswith('ui.src.'): return s[7:],'源文件'
 if s.startswith('ui2.components.'):
  rest=s[len('ui2.components.'):]
  m={'button.primary':'ui.btn.primary','node.current':'ui.node.current','node.locked':'ui.node.locked'}
  if rest in m: return m[rest],'ui2新版（SVG源）'
  return 'ui.'+rest,'SVG源'  # 无运行时对应：源文件卡
 if s.startswith('icon.ui2.'):
  w=s[len('icon.ui2.'):]
  if w=='star': return 'icon.ui.star','ui2新版'
  if w=='task': w='tasks'
  return 'icon.entry.'+w,'ui2新版'
 if s.startswith('item.ui2.'):
  rest=s[len('item.ui2.'):]
  if rest.startswith('equip.'): return rest,'ui2新版'
  if rest.startswith('res.'): return 'icon.'+rest,'ui2新版'
  if rest.startswith('chest.'): return 'item.'+rest,'ui2新版'
  return 'item.'+rest,'ui2新版'
 if s=='item.gacha.box': return 'item.gift.box','旧版（已停用）'
 # 背景变体
 if rel.startswith('model/bg/bg2-battle-'):
  return 'bg.battle.'+rel.rsplit('-',1)[1].split('.')[0],'ui2新版'
 if rel.startswith('model/bg/bg2-map-'):
  return 'bg.map.'+rel.rsplit('-',1)[1].split('.')[0],'ui2新版'
 if s=='bg.world.2': return 'bg.world','ui2新版'
 if s in ('bg.battle.2x','bg.battle.2x.2','bg.battle'):
  return 'bg.battle',('运行时图' if rel.endswith('bg-battle-2x.webp') else '旧版')
 if s in ('bg.home.2x','bg.home.2x.2','bg.home'):
  return 'bg.home',('运行时图' if rel.endswith('bg-home-2x.webp') else '旧版')
 if s.startswith('preview.sheet'): return 'preview.sheet','源文件'
 return s,'运行时图'

groups={}
for e in raw:
 canon,kind=logical(e); e['canon']=canon; e['kind']=kind
 groups.setdefault(canon,[]).append(e)
KIND_ORDER={'运行时图':0,'ui2新版':1,'ui2新版（SVG源）':2,'旧版':3,'旧版（已停用）':3,'源文件':4,'SVG源':5}
NAME_FIX={'bg.battle':('通用战斗背景','通用战斗背景（无地图专属图时铺底）'),
 'bg.home':('首页背景','首页/大厅全屏背景'),
 'bg.map.canyon':('枫火峡谷·选关背景','枫火峡谷地图选关页背景'),
 'bg.map.castle':('鼠王城堡·选关背景','鼠王城堡地图选关页背景'),
 'item.exp.book':('经验书','经验书图标，使用给角色加经验'),
 'item.portal':('招募传送门','招募页传送门形象')}
slots=[]; aliases={}
for canon,es in groups.items():
 es.sort(key=lambda e:(KIND_ORDER.get(e['kind'],9),e['builtin']))
 main=next((e for e in es if e['kind']=='运行时图'),es[0])
 source_only=all(e['kind'] in ('SVG源','源文件','ui2新版（SVG源）') for e in es)
 name,desc=(NAME_FIX.get(canon,(main['name'],main['desc'])))
 name=name.replace('（新版）','')
 cat='源文件' if source_only else main['category']
 if canon.startswith('icon.entry.'): cat='入口图标'
 if canon.startswith('icon.skill.'): cat='技能图标'
 if cat=='其他': cat='UI组件'
 variants=[{'kind':e['kind'],'path':e['builtin'],'slot':e['slot']} for e in es if e is not main]
 entry={'slot':canon,'name':name,'desc':desc,'category':cat,'builtin':main['builtin'],
  'spec':main['spec'],'maxBytes':main['maxBytes'],'variants':variants}
 if source_only: entry['sourceOnly']=True
 slots.append(entry)
 for e in es:
  if e['slot']!=canon: aliases[e['slot']]=canon
# 代码动态拼出的路径别名（文件不存在但逻辑资源存在）：选关背景 canyon/castle
extra_alias_paths={'assets/model/bg/bg-map-canyon.webp':'bg.map.canyon',
 'assets/model/bg/bg-map-castle.webp':'bg.map.castle'}
slots.sort(key=lambda x:(x['category'],x['slot']))
# 自检：无重名（源文件区除外也应无）、变体全覆盖
names={}
for x in slots:
 assert x['name'] not in names, ('重名',x['name'],names.get(x['name']),x['slot'])
 names[x['name']]=x['slot']
assert sum(1+len(x['variants']) for x in slots)==len(raw), '变体覆盖不全'
out=os.path.expanduser('~/workspace/projects/CatVsRat/client/src/data/asset-slots.js')
with open(out,'w') as f:
 f.write('// 资源槽位注册表（自动生成：tools/gen-asset-slots.py；一个逻辑资源一张卡，variants=ui2/旧版/SVG源等变体，换图只换卡本身）\n')
 f.write('const ASSET_SLOTS='+json.dumps(slots,ensure_ascii=False,separators=(',',':'))+';\n')
 f.write('const ASSET_SLOT_ALIASES='+json.dumps(aliases,ensure_ascii=False,separators=(',',':'))+';\n')
 f.write('const ASSET_PATH_ALIASES='+json.dumps(extra_alias_paths,ensure_ascii=False,separators=(',',':'))+';\n')
 f.write("if(typeof module!=='undefined'&&module.exports){module.exports=ASSET_SLOTS;module.exports.aliases=ASSET_SLOT_ALIASES;module.exports.pathAliases=ASSET_PATH_ALIASES}\n")
print('raw',len(raw),'logical cards',len(slots),'aliases',len(aliases))
import collections; print(collections.Counter(x['category'] for x in slots))
print('with variants',sum(1 for x in slots if x['variants']))

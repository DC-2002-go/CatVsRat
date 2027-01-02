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
seen={}; slots=[]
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
 size=os.path.getsize(os.path.join(root,rel))
 slots.append({'slot':s,'name':cat+' · '+os.path.basename(rel),'category':cat,'builtin':'assets/'+rel,'spec':('竖版背景，建议900×1600以上' if cat=='背景' else '透明PNG/WebP，建议256×256以上'),'maxBytes':8388608 if cat=='背景' else 2097152})
out=os.path.expanduser('~/workspace/projects/CatVsRat/client/src/data/asset-slots.js')
with open(out,'w') as f:
 f.write('// 资源槽位注册表（自动生成：tools/gen-asset-slots.mjs；槽位≠文件，后台换图只切清单指针）\n')
 f.write('const ASSET_SLOTS='+json.dumps(slots,ensure_ascii=False,separators=(',',':'))+';\n')
 f.write("if(typeof module!=='undefined'&&module.exports)module.exports=ASSET_SLOTS;\n")
print(len(slots),slots[:3])

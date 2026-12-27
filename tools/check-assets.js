// 校验 client 代码引用的素材文件是否存在：node tools/check-assets.js
const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..','client');
let miss=0,total=0;
for(const f of ['index.html','src/data/config.js','src/core/core.js','src/battle/battle.js','src/ui/app.js','src/ui/style.css']){
  const s=fs.readFileSync(path.join(root,f),'utf8');
  for(const m of s.matchAll(/(?:assets|src)\/[A-Za-z0-9_./-]+\.(?:png|webp|jpg|svg|js|css)/g)){
    total++;const p=path.join(root,m[0]);
    if(!fs.existsSync(p)){console.log('MISSING',m[0],'in',f);miss++;}
  }
}
console.log(`checked ${total} refs, missing ${miss}`);
process.exit(miss?1:0);

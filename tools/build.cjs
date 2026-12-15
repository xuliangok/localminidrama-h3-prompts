'use strict'
const fs=require('node:fs')
const path=require('node:path')
const {Script}=require('node:vm')
const root=path.join(__dirname,'..')
const skill='skills/localminidrama-writer'
const read=file=>fs.readFileSync(path.join(root,file),'utf8').replace(/\r\n/g,'\n')
const write=(file,value)=>{
  const dest=path.join(root,file)
  const bytes=Buffer.from(value)
  if(process.argv.includes('--check')){
    if(!fs.existsSync(dest)||!fs.readFileSync(dest).equals(bytes))throw new Error('生成文件需要更新 '+file)
  }else{
    fs.mkdirSync(path.dirname(dest),{recursive:true})
    fs.writeFileSync(dest,bytes)
  }
}
const {zipFiles,ratios}=require('../skills/localminidrama-writer/scripts/pack.cjs')
const createDeskModel=require('./desk-model.cjs')
const model=createDeskModel(ratios)
const catalog=JSON.parse(read('library.json'))
const ids=new Set()
for(const item of catalog.items) {
  model.validateItem(item,false)
  if(ids.has(item.id))throw new Error('条目编号重复 '+item.id)
  ids.add(item.id)
}
const refs=[]
for(const [i,kind] of model.kinds.entries()) {
  const name=['writing','screenwriting','prompts'][i]
  const cards=catalog.items.filter(x=>x.kind===kind)
  const parts=['# '+kind+' · '+cards.length+' 条',
    '按问题选一条使用。把双花括号中的参数换成自己的材料，只处理当前阶段。不要代填未知设定。']
  for(const stage of model.stages){
    const subset=cards.filter(x=>x.stage===stage)
    if(!subset.length)continue
    parts.push('## '+stage)
    for(const item of subset) {
      parts.push('### '+item.id+' · '+item.title,'**适用情况**　'+item.use)
      if(item.method)parts.push('**做法**　'+item.method)
      parts.push('**'+(i===2?'验收标准':'常见误区')+'**　'+item.check,
        '```text\n'+item.prompt+'\n```')
    }
  }
  const file='references/'+name+'.md'
  refs.push(file)
  write(skill+'/'+file,parts.join('\n\n')+'\n')
}
const stamp='2026-12-15T00:00:00.000Z'
const skillFiles=['SKILL.md','references/draft.md',...refs,'scripts/pack.cjs']
const packageFiles=skillFiles.map(f=>['localminidrama-writer/'+f,read(skill+'/'+f)])
const handbook=['# 我的编剧手册','作为个人创作参考，仅选用当前阶段需要的写法。把双花括号中的内容换成自己的材料。除非作者明确提出，不代写整剧或自行进入下个阶段。',...refs.map(f=>read(skill+'/'+f))].join('\n\n')
write('downloads/handbook.md',handbook)
const base=read(skill+'/scripts/pack.cjs')
const core=base.match(/\/\/ BEGIN BROWSER CORE\n([\s\S]*?)\/\/ END BROWSER CORE/)[1]
const contents={
  STYLE:read('tools/style.css'),CORE:core,MODEL:createDeskModel.toString(),
  DATA:JSON.stringify(catalog).replace(/</g,'\\u003c')+';\nconst skillPackage='+JSON.stringify(packageFiles).replace(/</g,'\\u003c')+';',
  APP:read('tools/app.js')
}
const html=read('tools/shell.html').replace(/\/\*__([A-Z]+)__\*\//g,(_,key)=>contents[key])
const script=html.match(/<script>([\s\S]*)<\/script>/)[1]
new Script(script,{filename:'index.html'})
if((html.match(/<\/script>/gi)||[]).length!==1)throw new Error('页面脚本标签异常')
write('index.html',html)
write('downloads/localminidrama-writer.zip',zipFiles(packageFiles,stamp))
write('downloads/writing-desk.zip',zipFiles([['index.html',html]],stamp))
console.log(`${ids.size} 条手册内容 · 独立 HTML · 离线版 ZIP · Skill ZIP`)

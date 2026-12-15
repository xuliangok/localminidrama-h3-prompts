'use strict'
const fs=require('node:fs')
const path=require('node:path')
const {Script}=require('node:vm')
const {createHash}=require('node:crypto')
const devDir=path.join(__dirname,'..')
const editorName='剧本创作台.html'
const editor=path.join(devDir,'..',editorName)
const skill='skills/localminidrama-writer'
const read=file=>fs.readFileSync(path.join(devDir,file),'utf8').replace(/\r\n/g,'\n')
const write=(file,value)=>{
  const dest=file===editorName?editor:path.join(devDir,file)
  const bytes=Buffer.from(value)
  if(process.argv.includes('--check')){
    // Windows checkouts may use CRLF for the root HTML, outside dev/.gitattributes.
    const current=fs.existsSync(dest)&&(dest===editor
      ?fs.readFileSync(dest,'utf8').replace(/\r\n/g,'\n')===value
      :fs.readFileSync(dest).equals(bytes))
    if(!current)throw new Error('生成文件需要更新 '+file)
  }else{
    fs.mkdirSync(path.dirname(dest),{recursive:true})
    fs.writeFileSync(dest,bytes)
  }
}
const {zipFiles,ratios}=require('../skills/localminidrama-writer/scripts/pack.cjs')
const createDeskModel=require('./desk-model.cjs')
const createTextGateway=require('./onetoken.cjs')
const createConnectionPolicy=require('./connect-policy.cjs')
const createEpisodeBooks=require('./episodes.cjs')
const createSeries=require('./series.cjs')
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
  POLICY:createConnectionPolicy.toString(),
  STYLE:read('tools/style.css')+'\n'+read('tools/onetoken.css')+'\n'+read('tools/series.css'),CORE:core,
  MODEL:[createDeskModel,createTextGateway,createEpisodeBooks,createSeries].map(f=>f.toString()).join('\n'),
  DATA:JSON.stringify(catalog).replace(/</g,'\\u003c')+';\nconst skillPackage='+JSON.stringify(packageFiles).replace(/</g,'\\u003c')+';',
  APP:['onetoken-ui','episode-ai','editor','library','series-ui','app'].map(name=>read('tools/'+name+'.js')).join('\n')
}
const document=read('tools/shell.html').replace(/\/\*__([A-Z]+)__\*\//g,(_,key)=>contents[key]).replace(/\r\n/g,'\n')
const scripts=[...document.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1])
if(scripts.length!==2||(document.match(/<\/script>/gi)||[]).length!==2)throw new Error('页面脚本标签异常')
const hash=value=>createHash('sha256').update(value).digest('base64')
const [bootstrap,script]=scripts
new Script(script,{filename:editorName})
const digest=hash(script)
const header=bootstrap.replace('SCRIPT_SHA256',()=>digest)
new Script(header,{filename:'connect-policy.js'})
const html=document.replaceAll('SCRIPT_SHA256',()=>digest).replace('BOOT_SHA256',()=>hash(header))
write(editorName,html)
write('downloads/localminidrama-writer.zip',zipFiles(packageFiles,stamp))
write('downloads/writing-desk.zip',zipFiles([[editorName,html]],stamp))
console.log(`${ids.size} 条手册内容 · 独立 HTML · 离线版 ZIP · Skill ZIP`)

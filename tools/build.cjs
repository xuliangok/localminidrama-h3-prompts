
'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const root=path.join(__dirname,'..')
const skill='skills/localminidrama-writer'
const {parseDraft,convert,projectZip,zipFiles}=require('../skills/localminidrama-writer/scripts/pack.cjs')
const check=process.argv.includes('--check')
// Pinned to the edition date so that two builds from the same tree match.
const edition='2026-12-15T00:00:00.000Z'
const read=p=>fs.readFileSync(path.join(root,p),'utf8').replace(/\r\n/g,'\n')
const safeJson=obj=>JSON.stringify(obj).replace(/</g,'\\u003c')
const ids=new Set()
function emit(file,body){
 const dest=path.join(root,file)
 if(check){
   assert.ok(fs.readFileSync(dest).equals(Buffer.from(body)),file+' drifted. Run node tools/build.cjs')
 }else{
   fs.mkdirSync(path.dirname(dest),{recursive:true})
   fs.writeFileSync(dest,body)
 }
}
const gallery=[]
const toc=['# 分镜索引','','每部短剧都可以单独导入。点片名查看可复制的静帧和视频提示词，点 ZIP 获取项目包。所有案例均为文字分镜，未附生成视频。','','| 片名 | 题材 | 画幅 | 时长 | 重点 | 文件 |','| --- | --- | --- | --- | --- | --- |']
const table=new Map()
let total=0,episodes=0
for(const entry of JSON.parse(read('library.json'))){
 const {id,genre,method,tip,teaser,tags}=entry
 assert.match(id,/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
 assert(!ids.has(id))
 ids.add(id)
 const story=parseDraft(read('drafts/'+id+'.json'))
 const {data,warnings,total:count}=convert(story)
 assert.deepEqual(warnings,[])
 data.exported_at=edition
 emit('projects/'+id+'.zip',projectZip(data))
 const rows=data.episodes.flatMap(e=>e.storyboards)
 const seconds=rows.reduce((s,x)=>s+x.duration,0)
 total+=count
 episodes+=data.episodes.length
 gallery.push({...entry,story})
 toc.push(`| [${story.剧名}](${id}.md) | ${genre} | ${story.画幅} | ${seconds} 秒 | ${method} | [ZIP](../projects/${id}.zip?raw=true) · [稿件](../drafts/${id}.json) |`)
 const lines=[
  '# '+story.剧名,'',`${genre} · ${story.画幅} · ${data.episodes.length} 集 · ${count} 镜 · ${seconds} 秒`,'',
  `**${teaser}**`,'',story.简介,'',`[直接下载项目 ZIP](../projects/${id}.zip?raw=true) · [中文创作稿](../drafts/${id}.json) · [回到索引](README.md)`,'',
  '## 拍法','','**'+method+'**　'+tip,'','画风采用'+story.画风+'。','','关键词　'+tags.join(' / '),'',
  '## 素材提示词','','先在项目中制作参考图，再按镜头检查关联。这里给出了角色外貌、场景和道具的独立提示词。完整四视图提示词已写入项目包。',''
 ]
 for(const c of story.角色)lines.push('### '+c.编号+' · '+c.姓名,'',c.小传+' '+c.性格,'',c.外貌+' 声音建议用'+c.声音,'')
 for(const s of story.场景)lines.push('### '+s.编号+' · '+s.地点+' · '+s.时段,'',s.提示词,'')
 for(const p of story.道具)lines.push('### '+p.编号+' · '+p.名称,'',p.提示词,'')
 for(const ep of data.episodes){
  lines.push('## 第 '+ep.episode_number+' 集 · '+ep.title,'',ep.description,'')
  for(const b of ep.storyboards){
   const roles=b.character_indices.map(i=>data.characters[i].name).join('、')||'空镜'
   const props=b.prop_indices.map(i=>data.props[i].name).join('、')||'无道具'
   const tag=ep.episode_number+'-'+String(b.storyboard_number).padStart(2,'0')
   const heading=tag+' · '+b.title
   lines.push('### '+heading,'',`${b.duration} 秒 · ${b.shot_type} · ${epMove(story,ep,b)} · ${b.location} · ${roles} · ${props}`,'')
   if(b.dialogue)lines.push('> '+b.dialogue,'')
   lines.push('**起始画面**','','```text',b.image_prompt,'```','','**H3 视频提示词**','','```text',b.video_prompt,'```','')
   const key=epMove(story,ep,b)
   if(!table.has(key))table.set(key,[])
   const link='#'+tag+'--'+b.title
   table.get(key).push(`[${story.剧名} ${tag} ${b.title}](${id}.md${link})`)
  }
 }
 emit('cards/'+id+'.md',lines.join('\n'))
}
function epMove(story,ep,b){return story.剧集[ep.episode_number-1].分镜[b.storyboard_number-1].运镜}
toc.push('','## 按运镜找镜头','')
for(const [move,links] of table)toc.push('**'+move+'**　'+links.join(' · '),'')
emit('cards/README.md',toc.join('\n'))
const shared=read(skill+'/scripts/pack.cjs').split('// BEGIN BROWSER CORE\n')[1].split('// END BROWSER CORE')[0]
const page=read('tools/workbench.template.html').replace('@@CORE@@',()=>shared)
 .replace('@@LIBRARY@@',()=>safeJson(gallery))
 .replace('@@PROMPT@@',()=>safeJson(read('prompts/authoring.txt').trim()))
assert(!/@@(CORE|LIBRARY|PROMPT)@@/.test(page))
emit('index.html',page)
const members=['SKILL.md','scripts/pack.cjs','references/draft.md','references/directing.md','references/example.json']
emit('downloads/localminidrama-writer.zip',zipFiles(members.map(name=>['localminidrama-writer/'+name,read(skill+'/'+name)]),edition))
console.log(`${check?'Verified':'Built'} ${gallery.length} projects, ${episodes} episodes, ${total} shots, 1 standalone workbench, 1 skill`)

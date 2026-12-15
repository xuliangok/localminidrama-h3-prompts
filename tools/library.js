let libraryMode='all',libraryQuery=''
const getItem=id=>allItems().find(x=>x.id===id)
function showLibrary(mode='all'){
  dismiss()
  libraryMode=mode
  libraryQuery=''
  dialog('提示词库',`<div class="libraryBar">
    <input id="libraryQuery" type="search" aria-label="查找提示词" placeholder="搜索名称或编号">
    <select aria-label="筛选" id="libType">${[['all','全部'],['mine','我的'],['fav','收藏'],...kinds.map(k=>[k,k])].map(([k,label])=>opt(k,label,mode)).join('')}</select>
    ${btn('add-template','新建','plus','primary')}</div>
    <div id="libraryList"></div>`,
    btn('import-lib','导入','up','plain pushStart')+btn('save-lib','备份','save','line')+btn('lib-export','分享','down','line'),true)
  renderLibraryList()
}
function renderLibraryList(){
  const rows=allItems().filter(c=>libraryMode==='all'||(libraryMode==='mine'?custom(c):libraryMode==='fav'?star(c.id):c.kind===libraryMode))
    .filter(c=>Object.values(c).join(' ').toLowerCase().includes(libraryQuery.trim().toLowerCase()))
  $('#libraryList').innerHTML=rows.map(c=>`<div class="templateLine"><button type="button" class="square star ${star(c.id)?'on':''}" aria-label="${star(c.id)?'取消收藏':'收藏'}" data-star="${c.id}">${icon('star',star(c.id))}</button>
    <button type="button" class="templateName" data-read="${c.id}"><small>${custom(c)?'我的':c.id}</small><b>${esc(c.title)}</b><small>${c.stage}</small></button></div>`).join('')||'<div class="quiet">暂无条目</div>'
}
function readTemplate(id){
  const item=getItem(id)
  fail(item,'找不到此条目。')
  dismiss()
  const values=work.inputs[id]||{}
  overlay={kind:'参数',item,row:{...values},history:{},prefix:'param.'+id}
  const variables=M.variables(item.prompt).map(key=>boxField(key,key,{rows:2})).join('')
  const shown=item.prompt||item.method
  dialog(item.title,`<div class="row">${mark(item.stage)}${btn('edit-template',custom(item)?'编辑':'改成我的','pen','plain')}</div>
    <p id="templateText" class="pre">${esc(M.compose(shown,values))}</p>
    ${variables}
    ${item.use||item.check||item.method?`<details><summary>使用方法</summary><p class="pre">${esc([item.use,item.prompt?item.method:'',item.check].filter(Boolean).join('\n\n'))}</p></details>`:''}`,
    btn('back-lib','返回','back','plain pushStart')+btn('copy-template','复制','copy','line')+btn('write-template','用于本集','spark','primary'))
}
function saveParameters(){
  const {item,row}=overlay
  work.inputs[item.id]={...row}
  $('#templateText').textContent=M.compose(item.prompt||item.method,row)
  persist()
}
async function copyTemplate(){
  const t=$('#templateText')
  try{await navigator.clipboard.writeText(t.textContent);t.classList.add('copied')}
  catch{const range=document.createRange();range.selectNodeContents(t);const s=window.getSelection();s.removeAllRanges();s.addRange(range)}
}
function editTemplate(item){
  const edit=!!item&&custom(item)
  const source=item||{title:'',kind:'提示词',stage:'分集剧本',prompt:'',method:'',check:'',use:''}
  dismiss()
  const row={标题:source.title,提示词:source.prompt,使用方法:source.method,适用情况:source.use,检查标准:source.check}
  overlay={kind:'模板',item:source,edit,row,history:{},prefix:'template',saved:{...row}}
  dialog(edit?'编辑条目':'新建条目',`<div id="templateForm">
    ${boxField('标题','名称',{rows:1,autofocus:true})}
    <div class="pair"><label>类型<select name="kind">${selectOptions(kinds,source.kind)}</select></label><label>阶段<select name="stage">${selectOptions(stages,source.stage)}</select></label></div>
    ${boxField('提示词','提示词',{rows:5,hint:'可使用 {{参数名}}'})}
    ${boxField('使用方法','使用方法',{rows:2})}
    <details><summary>更多信息</summary>${boxField('适用情况','适用情况')}${boxField('检查标准','检查标准')}</details>
    </div>`,(edit?btn('delete-template','删除','trash','plain danger pushStart'):'')+btn('back-lib','取消')+btn('save-template','保存','check','primary'))
}
function saveTemplate(){
  const r=overlay.row
  const c={id:overlay.edit?overlay.item.id:uid(),kind:$('#templateForm [name="kind"]').value,stage:$('#templateForm [name="stage"]').value,
    title:r.标题.trim(),prompt:r.提示词.trim(),method:r.使用方法.trim(),use:r.适用情况.trim(),check:r.检查标准.trim()}
  M.validateItem(c,true)
  if(overlay.edit)library.items[library.items.findIndex(x=>x.id===c.id)]=c
  else library.items.unshift(c)
  persist(libKey)
  showLibrary('mine')
}
function deleteTemplate(){
  const id=overlay.item.id
  if(!overlay.edit||!confirm('删除此条目和本机保存的参数？'))return
  library.items=library.items.filter(c=>c.id!==id)
  library.favorites=library.favorites.filter(v=>v!==id)
  for(const row of shelf.list)delete row.content.work.inputs[id]
  persist(libKey)
  persist()
  showLibrary('mine')
}
function favorite(id){
  library.favorites=star(id)?library.favorites.filter(k=>k!==id):[...library.favorites,id]
  persist(libKey)
  renderLibraryList()
}
function shareLibrary(){
  dialog('分享我的写法',`<div class="panelList">${panelLink('my-text','个人手册 Markdown','file')}${panelLink('my-skill','个人版 Skill ZIP','box')}</div>`,btn('back-lib','返回','back','plain'))
}
function myHandbook(){
  return M.authorHandbook(library,catalog.items)
}
function downloadMySkill(){
  const text=myHandbook()
  const root='localminidrama-writer/'
  const files=skillPackage.map(([path,content])=>{
    if(path!==root+'SKILL.md')return [path,content]
    const help='本包包含作者的[个人方法与模板](references/personal.md)。使用前先检查其中是否有与本次任务匹配的写法，优先使用作者指定的版本。仅在明确请求时整理定稿或打包。'
    return [path,content.replace('# 我的编剧手册','# 我的编剧手册\n\n'+help)]
  })
  files.push([root+'references/personal.md',text])
  download('localminidrama-writer-personal.zip',zipFiles(files,new Date().toISOString()),'application/zip')
}

const icons={
  "book": "M12 6c-3-2-6-3-10-2v15c4-1 7 0 10 2 3-2 6-3 10-2V4c-4-1-7 0-10 2Zm0 0v15",
  "pen": "m16 4 4 4M4 20l5-1 12-12a2 2 0 0 0 0-3l-1-1a2 2 0 0 0-3 0L5 15Z",
  "box": "m3 7 9-5 9 5v10l-9 5-9-5Zm0 0 9 5 9-5M12 12v10M7.5 4.5l9 5",
  "save": "M3 4h18v5H3zM5 9v11h14V9M10 13h4",
  "help": "M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0ZM9 9a3 3 0 1 1 4 3c-1 .4-1 1-1 2m0 3h.01",
  "search": "M18 10.5a7.5 7.5 0 1 0-15 0 7.5 7.5 0 1 0 15 0ZM16 16l5 5",
  "star": "m12 2 3 6.4 7 .9-5.1 5 1.3 7-6.2-3.4-6.2 3.4 1.3-7-5.1-5 7-.9Z",
  "shelf": "M4 4v16M9 4v16m5-15 5 14",
  "user": "M16 8a4 4 0 1 0-8 0 4 4 0 1 0 8 0ZM4 21a8 7 0 0 1 16 0",
  "plus": "M12 5v14M5 12h14",
  "copy": "M9 9h12v12H9zM15 5V3H3v12h2",
  "right": "M4 12h16m-7-7 7 7-7 7",
  "back": "M20 12H4m7-7-7 7 7 7",
  "close": "M5 5l14 14M5 19 19 5",
  "check": "m4 13 5 5L20 6",
  "up": "M12 16V3m-6 6 6-6 6 6M3 15v6h18v-6",
  "down": "M12 3v13m-6-6 6 6 6-6M3 15v6h18v-6",
  "trash": "M4 6h16m-10 4v7m4-7v7M6 6l1 15h10l1-15M9 6V3h6v3",
  "file": "M6 2h8l5 5v15H5V2Zm8 0v6h5M9 12h6m-6 4h6",
  "note": "M5 3h14v18l-7-4-7 4Z",
  "warn": "M12 3 2 21h20ZM12 9v5m0 3h.01",
  "filter": "M3 5h18M6 12h12m-9 7h6"
}

const M=createDeskModel(ratios)
const {stages,kinds,sections,prefixes,fail}=M
const $=(selector,root=document)=>root.querySelector(selector)
const $$=(selector,root=document)=>Array.from(root.querySelectorAll(selector))
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const icon=(name,filled=false)=>`<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" fill="${filled?'currentColor':'none'}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="${icons[name]}"/></svg>`
const btn=(action,label,im='',cls='line',attrs='')=>`<button type="button" class="${cls}" data-action="${action}" ${attrs}>${im?icon(im):''}${esc(label)}</button>`
const opt=(v,name,selected)=>`<option value="${esc(v)}" ${String(selected)===String(v)?'selected':''}>${esc(name)}</option>`
const selectOptions=(values,v)=>values.map(s=>opt(s,s,v)).join('')
const badge=(s,cls='')=>`<span class="badge ${cls}">${esc(s)}</span>`
const uid=()=>'U'+Array.from(crypto.getRandomValues(new Uint8Array(12)),x=>x.toString(16).padStart(2,'0')).join('')
const pretty=v=>JSON.stringify(v,null,2)
const safeName=s=>(s.trim().replace(/[\\/:*?"<>|\x00-\x1f]/g,'_').slice(0,72).replace(/[. ]+$/,'')||'未命名项目')
const main=$('#main'),modal=$('#modal'),status=$('#status')
const libKey='lmd-author.library.1',workKey='lmd-author.projects.1'
let toastTimer
function toast(message) {
  const el=$('#toast')
  el.textContent=message
  el.classList.add('visible')
  clearTimeout(toastTimer)
  toastTimer=setTimeout(()=>el.classList.remove('visible'),3500)
}
function report(err) {
  const message=err?.message||String(err)
  if(modal.open && $('#dialogError')) {
    $('#dialogError').textContent=message
    $('#dialogError').focus()
  } else toast(message)
}
function dialog(title,body,footer='',wide=false) {
  modal.className=wide?'wide':''
  modal.innerHTML=`<div class="dialogHead"><h2 id="modalTitle">${esc(title)}</h2>${btn('close','','close','square','aria-label="关闭"')}</div><div class="dialogBody">${body}</div><div id="dialogError" role="alert" tabindex="-1"></div>${footer?`<div class="dialogFoot">${footer}</div>`:''}`
  if(!modal.open)modal.showModal()
  const focus=$('[autofocus]',modal)||$('button',modal)
  focus.focus()
}
function download(filename,content,type='application/json') {
  const blob=new Blob([content],{type})
  const url=URL.createObjectURL(blob)
  const a=document.createElement('a')
  a.href=url
  a.download=filename
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(()=>URL.revokeObjectURL(url),30000)
}
async function copyText(value) {
  try { await navigator.clipboard.writeText(value);toast('已复制提示词，可粘贴到你选择的写作工具中。') }
  catch {
    dialog('手动复制',`<p>浏览器未开放剪贴板权限，请选中下方文字后复制。</p><textarea id="manualCopy" readonly rows="10" autofocus>${esc(value)}</textarea>`,btn('close','完成','','primary'))
    $('#manualCopy').select()
  }
}
const localErrors=new Map()
const unavailable=new Set()
const savedValues=new Map()
function otherTabChanged(key) {
  unavailable.add(key)
  localErrors.set(key,true)
  storageStatus()
  toast('另一窗口已修改数据。为防覆盖，本页暂停自动保存，请先下载备份。')
}
let library=M.emptyLibrary(),projects={active:'',list:[]}
let work,draft
function storageStatus(){
  status.textContent=localErrors.size?'请手动备份':'已存本机'
  status.classList.toggle('unsafe',!!localErrors.size)
  status.title=localErrors.size?'本地保存不可用或容量不足。请立即下载个人库和项目底稿。':'只保存在当前浏览器中，换设备或清除浏览器数据前请下载备份。'
}
function persist(key) {
  if(!unavailable.has(key)) {
    try {
      if(localStorage.getItem(key)!==savedValues.get(key))return otherTabChanged(key)
      const value=JSON.stringify(key===libKey?library:projects)
      localStorage.setItem(key,value)
      savedValues.set(key,value)
      localErrors.delete(key)
    }
    catch { localErrors.set(key,true) }
  }
  storageStatus()
}
function choose(index) {
  work=projects.list[index].content
  draft=work.draft
  projects.active=projects.list[index].id
  persist(workKey)
}
function newProject(content=M.newWork()) {
  projects.list.push({id:uid(),content})
  choose(projects.list.length-1)
}
function initStorage(){
  for(const key of [libKey,workKey]) {
    try {
      const raw=localStorage.getItem(key)
      savedValues.set(key,raw)
      if(!raw)continue
      const source=JSON.parse(raw)
      if(key===libKey) {
        M.mergeLibrary(M.emptyLibrary(),source,catalog.items,uid)
        fail(source.format==='lmd-personal-library'&&Array.isArray(source.favorites),'个人库备份格式有误')
        library=source
      } else {
        fail(Array.isArray(source?.list)&&source.list.length,'底稿不可用')
        const list=source.list.map(x=>({id:x.id,content:M.loadWork(x.content)}))
        fail(list.every(x=>/^U[a-f0-9]+$/.test(x.id))&&new Set(list.map(x=>x.id)).size===list.length,'项目索引异常')
        projects={list,active:source.active}
      }
    } catch {unavailable.add(key);localErrors.set(key,true)}
  }
  if(projects.list.length)choose(Math.max(0,projects.list.findIndex(x=>x.id===projects.active)))
  else newProject()
  if(localErrors.size)toast('浏览器存储不可用或载入失败，请手动保存备份。')
}
const isCustom=item=>item.id.startsWith('U')
const isFavorite=id=>library.favorites.includes(id)
const items=()=>[...library.items,...catalog.items]
const entry=()=>items().find(x=>x.id===focusId)
let view='library',scope='all',stageFilter=-1,kindFilter='',search='',focusId=catalog.items[0].id
let step=0,selected={},episode=0,phoneDetail=false
const projectName=()=>draft.剧名.trim()||'未命名项目'
const projectOptions=()=>projects.list.map((p,i)=>opt(p.id,(i+1)+' · '+(p.content.draft.剧名.trim()||'未命名项目'),projects.active)).join('')
function changeProject(){
  selected={}
  episode=0
  step=0
  show('work')
}
function show(page) {
  view=page
  $$('nav button').forEach(b=>{if(b.dataset.go===view)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')})
  if(view==='work')renderWork()
  else if(view==='export')renderExport()
  else renderLibrary()
  window.scrollTo(0,0)
}
function match(item) {
  return (scope==='all'||(scope==='mine'?isCustom(item):isFavorite(item.id)))&&
    (stageFilter<0||item.stage===stages[stageFilter])&&
    (!kindFilter||kindFilter===item.kind)&&
    (!search.trim()||search.trim().toLowerCase().split(/\s+/).every(s=>Object.values(item).join(' ').toLowerCase().includes(s)))
}
function sectionButtons(labels,current,attr,counts) {
  return labels.map((name,i)=>`<button type="button" class="stageBtn" data-${attr}="${i}" aria-pressed="${current===i}"><span class="seq">${String(i+1).padStart(2,'0')}</span>${name}${counts?`<span class="counter">${counts[i]||''}</span>`:''}</button>`).join('')
}
function renderLibrary(){
  const all=items()
  const sides=[['all','全部条目','shelf',all.length],['fav','我的收藏','star',library.favorites.length],['mine','我的条目','user',library.items.length]]
  main.className='library'+(phoneDetail?' mobileDetail':'')
  main.innerHTML=`<aside class="sidebar">
    <h1>个人库</h1>
    <div class="shelves">${sides.map(([k,name,im,n])=>`<button type="button" data-scope="${k}" aria-pressed="${scope===k}">${icon(im)}${name}<span class="counter">${n}</span></button>`).join('')}</div>
    <div class="minorHeading">创作阶段${stageFilter>=0?btn('reset-stage','全部','','plain'):''}</div>
    <div class="steps">${sectionButtons(stages,stageFilter,'stage',stages.map(s=>all.filter(x=>x.stage===s).length))}</div>
    <div class="projectBox"><small>当前项目</small><b>${esc(projectName())}</b>${btn('work','进入工作区','pen','plain')}</div>
  </aside>
  <section class="catalog" aria-label="条目列表">
    <div class="listHead">
      <div class="row"><h2>${stageFilter>=0?stages[stageFilter]:sides.find(x=>x[0]===scope)[1]}</h2>${btn('add-entry','新建条目','plus','primary compact')}</div>
      <label class="search">${icon('search')}<input type="search" id="search" value="${esc(search)}" autocomplete="off" placeholder="搜技巧、提示词或编号" aria-label="搜索条目"></label>
      <div class="tabs">${['',...kinds].map(k=>`<button type="button" data-kind="${k}" aria-pressed="${kindFilter===k}">${k||'全部'}</button>`).join('')}</div>
      <div class="row filterInfo"><span id="resultCount" aria-live="polite"></span>${btn('reset','重置筛选','filter','plain tiny')}</div>
    </div>
    <div id="list"></div>
  </section>
  <article class="detail" id="detail" aria-label="条目详情"></article>`
  updateList(true)
}
function updateList(reveal=false) {
  const matches=items().filter(match)
  if(!matches.some(x=>x.id===focusId))focusId=matches[0]?.id||''
  $('#resultCount').textContent=`共 ${matches.length} 条`
  $('#list').innerHTML=matches.map(item=>`<div class="listRow ${focusId===item.id?'chosen':''}">
    <button type="button" data-card="${item.id}" class="pick" ${focusId===item.id?'aria-current="true"':''}>
      <span class="taxonomy"><span class="tag${kinds.indexOf(item.kind)}">${item.kind}</span><span>${item.stage}</span><span class="code">${isCustom(item)?'自建':item.id}</span></span>
      <b>${esc(item.title)}</b>
    </button>
    <button type="button" class="star square" aria-label="${isFavorite(item.id)?'取消收藏':'收藏'} ${esc(item.title)}" data-star="${item.id}" aria-pressed="${isFavorite(item.id)}">${icon('star',isFavorite(item.id))}</button>
    </div>`).join('') || `<div class="empty"><strong>${scope==='fav'?'暂无匹配收藏':scope==='mine'?'暂无匹配的个人条目':'没有找到条目'}</strong><p>试试清空筛选，或新建自己的条目。</p>${btn('add-entry','新建条目','plus')}</div>`
  if(!matches.length){phoneDetail=false;main.classList.remove('mobileDetail')}
  const row=$('.chosen')
  if(row&&reveal&&window.innerWidth>820)$('#list').scrollTop=Math.max(0,row.offsetTop-75)
  else $('#list').scrollTop=0
  renderDetail()
}
function renderDetail() {
  const item=entry()
  const t=$('#detail')
  if(!item){
    t.innerHTML=`<div class="blank">${icon('book')}<h2>把常用的写法留在这里</h2><p>收藏内置方法，或新建一条带参数的个人提示词。</p>${btn('reset','浏览全部条目','back')}</div>`
    return
  }
  const inputs=work.inputs[item.id]||{}
  const slots=M.variables(item.prompt)
  t.innerHTML=`<div class="paper">
    <div class="row meta"><button type="button" class="mobileBack plain" data-action="list">${icon('back')}条目</button>
      <div class="taxonomy">${badge(item.kind,'tag'+kinds.indexOf(item.kind))}<span>${item.stage}</span><span class="code">${isCustom(item)?'自建':item.id}</span></div>
      <div class="actions">${isCustom(item)?btn('edit-entry','编辑','pen','plain')+btn('delete-entry','','trash','plain danger','aria-label="删除个人条目"'):''}${btn('duplicate',isCustom(item)?'复制条目':'改成我的','copy','plain')}</div>
    </div>
    <h1>${esc(item.title)}</h1>
    ${item.use?`<p class="lead">${esc(item.use)}</p>`:''}
    ${item.method?`<section class="method"><h3>${icon('book')}怎么用</h3><p>${esc(item.method)}</p></section>`:''}
    ${item.check?`<section class="pitfall"><span>${icon('note')}</span><div><strong>${item.kind==='提示词'?'检查输出':'容易踩的坑'}</strong><p>${esc(item.check)}</p></div></section>`:''}
    ${item.prompt?`
    <div class="row promptHead"><h2>${item.kind==='提示词'?'提示词':'练习提示词'}</h2>${btn('copy-template','复制原模板','copy','plain')}</div>
    <div class="preview" id="preview"></div>
    ${slots.length?`<div class="row params"><h3>填写参数</h3>${btn('clear-input','清空填写','','plain tiny')}</div>
    ${slots.map(name=>`<div class="slot"><div class="row"><label for="var${slots.indexOf(name)}">${esc(name)}</label>${btn('insert','从项目选取','plus','plain tiny',`data-slot="${esc(name)}"`)}</div>
    <textarea id="var${slots.indexOf(name)}" data-var="${esc(name)}" rows="2" placeholder="填写${esc(name)}">${esc(inputs[name]||'')}</textarea></div>`).join('')}`:''}
    <p class="muted small">填写值只保存在当前项目中。复制后可在豆包、WorkBuddy 等工具中使用。</p>` :''}
    <div class="actionBar">${item.prompt?btn('copy-filled','复制提示词','copy','primary'):''}${btn('record','记录本阶段结果','pen',item.prompt?'line':'primary')}</div>
  </div>`
  updatePreview()
  t.scrollTop=0
}
function updatePreview(){
  const item=entry()
  const vals=work.inputs[item.id]||{}
  const out=$('#preview')
  if(!out)return
  out.replaceChildren()
  for(const frag of item.prompt.split(/(\{\{[^{}\r\n]+\}\})/g)){
    if(!frag.startsWith('{{')){out.append(frag);continue}
    const key=frag.slice(2,-2)
    const mark=document.createElement('mark')
    if(vals[key]?.trim()){mark.className='filled';mark.textContent=vals[key]}
    else mark.textContent=frag
    out.append(mark)
  }
}

function editEntry(mode) {
  const source=mode==='new'?{title:'',kind:kindFilter||'提示词',stage:stages[Math.max(stageFilter,0)],use:'',method:'',check:'',prompt:''}:entry()
  const title=mode==='clone'?source.title+' · 我的版本':source.title
  const form=`<form id="entryForm" data-mode="${mode}">
    <label>标题<input name="title" value="${esc(title)}" maxlength="140" autofocus required></label>
    <div class="grid2"><label>类别<select name="kind">${selectOptions(kinds,source.kind)}</select></label>
    <label>阶段<select name="stage">${selectOptions(stages,source.stage)}</select></label></div>
    <label>适用情况<input name="use" value="${esc(source.use)}"></label>
    <label>使用方法 <span class="small muted">技巧类必填</span><textarea name="method" rows="3">${esc(source.method)}</textarea></label>
    <label>常见误区或验收标准<textarea name="check" rows="2">${esc(source.check)}</textarea></label>
    <label>提示词模板 <span class="small muted">技巧类选填</span><textarea name="prompt" rows="6" placeholder="在模板中用 {{参数名}} 表示每次要替换的内容。">${esc(source.prompt)}</textarea></label>
    <p class="small muted">双花括号中的名字会变成输入框。模板会随个人库备份，请把具体人物和剧本留到使用时再填。</p></form>`
  dialog(mode==='new'?'新建个人条目':mode==='clone'?'保存为我的版本':'编辑个人条目',form,btn('close','取消')+btn('save-entry','保存到个人库','check','primary'),true)
}
function saveEntry(){
  const f=$('#entryForm')
  if(!f.reportValidity())return
  const editing=f.dataset.mode==='edit'
  const item={id:editing?focusId:uid(),...Object.fromEntries(new FormData(f))}
  for(const key in item)item[key]=item[key].trim()
  M.validateItem(item,true)
  if(editing) {
    const i=library.items.findIndex(x=>x.id===focusId)
    fail(i!==-1,'只可直接编辑个人条目。')
    library.items[i]=item
  } else library.items.unshift(item)
  persist(libKey)
  focusId=item.id
  scope='mine'
  stageFilter=-1
  search=kindFilter=''
  phoneDetail=true
  modal.close()
  renderLibrary()
  toast('已加入个人库。')
}
function deleteEntry(){
  const item=entry()
  if(!isCustom(item)||!confirm('删除个人条目「'+item.title+'」及其在本机项目中的参数填写记录？'))return
  library.items=library.items.filter(x=>x.id!==item.id)
  library.favorites=library.favorites.filter(x=>x!==item.id)
  for(const p of projects.list)delete p.content.inputs[item.id]
  persist(libKey)
  persist(workKey)
  phoneDetail=false
  renderLibrary()
}
function storeInput(key,value){
  if(!work.inputs[focusId])work.inputs[focusId]={}
  work.inputs[focusId][key]=value
  persist(workKey)
  updatePreview()
}
let sources=[]
function insertFromWork(name) {
  const st=entry().stage
  const kind=sections[stages.indexOf(st)]
  const lines=Object.keys(prefixes).flatMap(k=>draft[k].map(x=>describe(k,x)))
  sources=[
    ['本阶段笔记',work.notes[st]],
    ['剧名',draft.剧名],['项目简介',draft.简介],['画幅',draft.画幅],['画风',draft.画风],
    ['已有素材编号',lines.join('\n')],
    ['下一集集号',String(draft.剧集.length+1)],
    ...Object.keys(prefixes).filter(k=>!prefixes[kind]||k===kind).map(k=>['下一个'+k+'编号',M.nextCode(work,k)]),
    ...stages.filter(s=>s!==st).map(s=>[s+'笔记',work.notes[s]]),
    ...draft.剧集.map(e=>['第 '+e.集号+' 集正文',e.剧本]),
    ...Object.keys(prefixes).flatMap(k=>draft[k].map(x=>[describe(k,x),pretty(x)])),
    ...Object.keys(prefixes).filter(k=>draft[k].length).map(k=>['全部'+k+'资料',pretty(draft[k])]),
    ['中文创作稿',pretty(draft)]
  ].filter(([,v])=>v?.trim())
  dialog('从项目选取 · '+name,`<p class="small muted">选中的文字仅填入这一个参数，替换当前值。复制到外部前请核对内容。</p>
    <label>材料<select id="source" data-slot="${esc(name)}">${sources.map(([s],i)=>opt(i,s,0)).join('')}</select></label>
    <textarea aria-label="选取内容预览" rows="9" id="sourceText" readonly>${esc(sources[0][1])}</textarea>`,
    btn('close','取消')+btn('apply-source','填入参数','check','primary'))
}
function insertSelected(){
  const name=$('#source').dataset.slot,value=$('#sourceText').value
  const field=$$('[data-var]').find(x=>x.dataset.var===name)
  field.value=value
  storeInput(name,value)
  modal.close()
  field.focus()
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
function backupDialog() {
  dialog('备份与导入',`
    ${localErrors.size?'<p class="danger">本页未能自动保存全部修改。请下载个人库，并分别保存各项目底稿，再关闭或刷新页面。</p>':''}
    <div class="info"><b>个人库</b><p>${library.items.length} 条自建内容，${library.favorites.length} 个收藏。备份只含模板、方法和收藏编号，不含项目、笔记或已填参数。导入时合并去重。</p>
    <div class="actions">${btn('backup-lib','导出个人库','down')}${btn('load-lib','导入个人库','up')}</div></div>
    <div class="info"><b>带到其他写作工具</b><p>导出自建条目和收藏的原模板，供其他平台参考。个人版 Skill 还包含完整内置库与打包脚本。请先核对自建条目中是否写入私人材料。</p>
    <div class="actions">${btn('my-text','我的手册 MD','file','line',library.items.length+library.favorites.length?'':'disabled')}${btn('my-skill','个人版 Skill ZIP','box','line',library.items.length+library.favorites.length?'':'disabled')}</div></div>
    <div class="info"><b>当前项目 · ${esc(projectName())}</b><p>底稿包含各阶段笔记、提示词填写记录与全部正式字段。打开文件会新增项目，保留当前项目。</p>
    <div class="actions">${btn('backup-work','保存项目底稿','down')}${btn('load-work','打开底稿或中文稿','up')}</div></div>
    <p class="muted small">数据保存在当前浏览器。移动本页、清空缓存、切换设备或在隐私窗口关闭前，请先下载备份。每个项目需分别保存。含有私人材料的文件请妥善保管。</p>`,btn('close','完成','','primary'))
}
function importDialog(which) {
  const lib=which==='lib'
  const text=lib?'可选择个人库备份或公开的 library.json。已有条目保留，内容冲突会另存一份。':'可导入本手册的项目底稿或整份中文创作稿。当前项目保留。单个阶段的数组请在相应工作区追加。'
  dialog(lib?'导入个人库':'打开底稿或中文稿',`<p>${text}</p>
    <label>本地 JSON 文件<input id="importFile" type="file" accept=".json,application/json"></label>
    <label>或粘贴完整 JSON<textarea rows="7" id="importContent" data-import="${which}" spellcheck="false"></textarea></label>`,
    btn('backups','返回')+btn('import','确认导入','up','primary'))
}
function importData(){
  const input=$('#importContent')
  const raw=M.decode(input.value)
  if(input.dataset.import==='lib'){
    const n=library.items.length
    library=M.mergeLibrary(library,raw,catalog.items,uid)
    persist(libKey)
    modal.close()
    search=kindFilter=''
    stageFilter=-1
    scope=library.items.length?'mine':'all'
    focusId=library.items[0]?.id||catalog.items[0].id
    phoneDetail=false
    show('library')
    toast(`新增 ${library.items.length-n} 条个人条目，已合并收藏。`)
  } else {
    newProject(M.loadWork(raw))
    modal.close()
    changeProject()
    toast('底稿已作为新项目打开。')
  }
}
function guide(){
  dialog('使用手册',`<ol class="guide">
    <li><b>先选一个写作问题</b><p>按创作阶段查看写作技巧、编剧技巧或提示词。星标收藏，点「改成我的」保存自己的版本。也可从空白新建。</p></li>
    <li><b>填参数，用自己的工具讨论</b><p>填写后点「复制提示词」，粘贴到 WorkBuddy、豆包或其他模型。模板只处理当前问题。手册离线使用，复制前可预览你选中的材料。</p></li>
    <li><b>把认可的文字收回来</b><p>「记录本阶段结果」打开相应工作区。把讨论放进阶段笔记，把确定的剧本和素材填入正式字段。想批量整理，可用 P14、P19、P23、P26、P32 分别得到对应的 JSON 数组。</p></li>
    <li><b>自己决定何时交稿</b><p>先备份个人库和项目底稿，审阅「定稿导出」中的字段检查。点击打包后，在 LocalMiniDrama 项目列表选择导入项目，选中 ZIP。</p></li>
    </ol>`,btn('close','知道了','check','primary'))
}

const stageHints=[
  '先记下你在意的问题、受众与创作限制。确认后在下方填写项目资料。',
  '整理一句话故事、人物选择、因果链、全剧结构与分集梗概。确认的故事概述可写入项目简介。',
  '讨论动机、关系、变化和语言习惯。下方每张角色卡只记录你认可的设定。',
  '整理节拍、场次和待修改的对白。下方按集保存正式剧本，保留原文换行。',
  '先梳理空间关系、时段与光线，再把同一地点和时段归为一张场景卡。',
  '记录出现集数、剧情作用、状态变化与视觉细节。为每件需要复用的道具建卡。',
  '可选。为已经确认的场次安排镜头。静帧提示词与镜头内的动作分开填写。',
  '检查因果、人物认知、镜头衔接和素材引用。把修改结论落实到各阶段的正式字段。'
]
const transfer={角色:'P14',剧集:'P19',场景:'P23',道具:'P26',分镜:'P32'}
const requiredFields={项目:['剧名','画幅'],角色:['姓名','外貌'],剧集:['剧本'],场景:['首集','地点','时段','提示词'],道具:['首集','名称','提示词'],分镜:['场景','秒数','图片提示词','视频提示词']}
const lines={简介:3,画风:2,小传:4,性格:3,外貌:4,声音:2,四视图提示词:3,剧本:15,提示词:4,描述:3,动作:3,对白:3,旁白:3,图片提示词:4,视频提示词:4}
const stageKind=()=>sections[step]
function describe(k,x,i=0) {
  if(k==='剧集')return '第 '+x.集号+' 集'+(x.标题?' · '+x.标题:'')
  if(k==='分镜')return '镜头 '+(i+1)+(x.标题?' · '+x.标题:'')
  const name=k==='角色'?x.姓名:k==='场景'?[x.地点,x.时段].filter(Boolean).join(' · '):x.名称
  return x.编号+' · '+(name||'未命名'+k)
}
function stageCount(i) {
  const k=sections[i]
  if(k==='分镜')return draft.剧集.reduce((n,ep)=>n+ep.分镜.length,0)
  if(k)return draft[k].length
  return work.notes[stages[i]]?.trim()||(i===0&&draft.剧名.trim())?'•':''
}
function rowsNow() {
  const k=stageKind()
  if(k==='分镜')return draft.剧集[episode]?.分镜||[]
  return k?draft[k]:[draft]
}
function indexNow() {
  const k=stageKind(),n=Math.max(0,rowsNow().length-1)
  return Math.min(selected[k]||0,n)
}
function renderWork() {
  episode=Math.min(episode,Math.max(0,draft.剧集.length-1))
  const s=stages[step]
  main.className='work'
  main.innerHTML=`<aside class="sidebar">
    <h1>文字工作区</h1>
    <label class="small">当前项目<select id="project">${projectOptions()}</select></label>
    <div class="actions">${btn('new-project','新建项目','plus','plain tiny')}${btn('remove-project','删除','trash','plain tiny danger')}</div>
    <div class="minorHeading">创作阶段</div>
    <div class="steps">${sectionButtons(stages,step,'step',stages.map((_,i)=>stageCount(i)))}</div>
    <div class="projectBox">${btn('backup-work','保存项目底稿','save','line')}</div>
  </aside>
  <section class="workspace">
    <div class="workHead">
      <div class="row"><div><small class="eyebrow">第 ${String(step+1).padStart(2,'0')} 阶段</small><h1>${s}</h1></div>${btn('related','查找本阶段方法','book')}</div>
      <p class="muted">${stageHints[step]}</p>
    </div>
    <div class="pad noteArea">
      <div class="row"><label for="notes">${step===1?'大纲与分集计划':'阶段笔记'}</label>${badge('仅存底稿')}</div>
      <textarea id="notes" rows="${step===1||step===7?13:4}" placeholder="自由记录想法，或把讨论后认可的文字粘贴在这里…">${esc(work.notes[s]||'')}</textarea>
    </div>
    <div id="formal" class="pad"></div>
    <div class="row footActions">
    ${step?btn('previous','上一阶段','back','plain'):'<span></span>'}
    ${step<7?btn('next','下一阶段','right','primary'):btn('export','检查并导出','box','primary')}</div>
  </section>`
  renderFields()
  const active=$('.steps [aria-pressed="true"]')
  if(window.innerWidth<=820&&active)active.parentElement.scrollLeft=Math.max(0,active.offsetLeft-50)
}
function inputField(k,x,key) {
  const value=x[key],req=requiredFields[k].includes(key)
  const label=key==='首集'?'首次出现的集号':key==='外貌'?'外貌与造型':key==='画风'?'画风提示词':key==='提示词'?(k==='场景'?'单幅空景提示词':'单件道具提示词'):key
  const attributes=`data-field="${key}" aria-label="${label}" ${req?'required':''}`
  let field=''
  if(key==='画幅'||key==='戏份')field=`<select ${attributes}>${selectOptions(key==='画幅'?ratios:['主角','配角'],value)}</select>`
  else if(k==='分镜'&&key==='场景'){
    const choices=draft.场景.map(o=>opt(o.编号,describe('场景',o),value))
    if(value&&!draft.场景.some(o=>o.编号===value))choices.push(opt(value,value+' · 编号待补',value))
    field=`<select ${attributes}>${opt('',draft.场景.length?'请选择场景':'先到场景开发添加场景',value)}${choices.join('')}</select>`
  }
  else if(lines[key])field=`<textarea rows="${lines[key]}" ${attributes} ${key==='剧本'?'placeholder="粘贴或手写本集确认的剧本正文…"':''}>${esc(value)}</textarea>`
  else field=`<input ${attributes} value="${esc(value)}" ${typeof value==='number'?'type="number" step="1" min="1"':''}>`
  return `<label class="${lines[key]?'span':''}">${label}${req?'<span class="req"> *</span>':''}${field}</label>`
}
function checkChips(key,x){
  const assets=draft[key].map(o=>[o.编号,describe(key,o)])
  for(const code of x[key])if(!assets.some(([id])=>id===code))assets.push([code,code+' · 编号待补'])
  return `<fieldset class="span"><legend>出镜${key}</legend><div class="chips">${assets.map(([id,desc])=>`<label><input type="checkbox" data-ref="${key}" value="${esc(id)}" ${x[key].includes(id)?'checked':''}>${esc(desc)}</label>`).join('')||`<span class="small muted">还没有${key}，可稍后添加。</span>`}</div></fieldset>`
}
function renderFields(){
  const root=$('#formal'),k=stageKind()
  if(!k){
    if(step===7){
      root.innerHTML=`<h2>交稿前复核</h2><p>阶段笔记只保存在底稿。请确认关键信息已写入项目资料、角色卡、剧本、场景卡或道具卡。分镜按需填写。</p>${btn('audit','查看审稿提示词','book')}`
      return
    }
    root.innerHTML=`<div class="row"><h2>项目资料</h2>${badge('写入项目包')}</div>
      <div class="grid2">${(step===1?['简介']:['剧名','画幅','简介','画风']).map(key=>inputField('项目',draft,key)).join('')}</div>
      <p class="small muted">星号为导出必填项。新项目默认竖屏 9:16，可按实际需求选择。</p>`
    return
  }
  const rows=rowsNow(),i=indexNow(),x=rows[i]
  const isShot=k==='分镜'
  const perEP=isShot?`<label class="epLabel">所属剧集<select id="episode">${draft.剧集.map((ep,n)=>opt(n,describe('剧集',ep),episode)).join('')}</select></label>`:''
  if(isShot&&!draft.剧集.length){
    root.innerHTML=`<h2>分镜</h2><p>分镜要归入具体一集，请先在「分集剧本」添加剧集。</p>${btn('episodes','前往分集剧本','right')}`
    return
  }
  const plural=k==='剧集'?'分集正文':isShot?'逐镜提示词':k+'卡'
  const fields=x?Object.keys(M.shapes[k]).filter(key=>!['编号','集号','分镜'].includes(key)):[]
  const note=k==='场景'||k==='角色'?'留空的四视图提示词将在打包时按正式外观或空间描述补入基础排版指令。':''
  root.innerHTML=`<div class="row"><h2>${plural}</h2>${badge('写入项目包')}</div>
    ${perEP}
    <div class="row toolbar"><div class="actions">${btn('add-row','添加'+k,'plus','primary compact')}${btn('paste-rows','追加 JSON','up','line compact')}</div>
      ${btn('transfer',transfer[k]+' 整理模板','book','plain tiny')}</div>
    ${x?`<div class="row rowPick"><select aria-label="选择${k}" id="rowSelect">${rows.map((o,n)=>opt(n,describe(k,o,n),i)).join('')}</select>
      ${isShot?btn('move-up','上移','','plain tiny',i===0?'disabled':'')+btn('move-down','下移','','plain tiny',i===rows.length-1?'disabled':''):''}
      ${btn('remove-row','删除','trash','plain tiny danger')}</div>
    <div class="grid2">${fields.map(key=>Array.isArray(x[key])?checkChips(key,x):inputField(k,x,key)).join('')}</div>
    <p class="muted small">星号为导出必填项。${note}</p>`:
    `<div class="empty"><strong>还没有${k}</strong><p>可先记笔记，定下内容后逐条填写，或使用 ${transfer[k]} 处理好的数组批量追加。</p></div>`}`
}
function addRow(){
  const k=stageKind(),rows=rowsNow()
  rows.push(M.blankRow(work,k))
  selected[k]=rows.length-1
  if(k==='剧集')episode=rows.length-1
  M.syncCounters(work)
  persist(workKey)
  renderFields()
  updateCounts()
  $('[data-field]')?.focus()
}
function updateCounts(){
  $$('.steps button').forEach((b,i)=>$('.counter',b).textContent=stageCount(i)||'')
}
function removeRow(){
  const k=stageKind(),rows=rowsNow(),i=indexNow(),x=rows[i]
  if(k==='剧集'){
    fail(i===rows.length-1,'请从最后一集开始删除，避免改变其他集的编号。')
    fail(![...draft.场景,...draft.道具].some(a=>a.首集===x.集号),'请先修改使用该集号的场景或道具的首集。')
  } else if(prefixes[k]){
    for(const ep of draft.剧集)for(const [j,shot] of ep.分镜.entries()) {
      fail(!(k==='场景'?shot.场景===x.编号:shot[k].includes(x.编号)),`第 ${ep.集号} 集镜头 ${j+1} 正在使用该编号，请先取消引用。`)
    }
  }
  if(!confirm('确定删除「'+describe(k,x,i)+'」'+(k==='剧集'?'及其全部分镜':'')+'？'))return
  rows.splice(i,1)
  selected[k]=Math.max(0,i-1)
  if(k==='剧集')episode=Math.min(episode,Math.max(0,rows.length-1))
  persist(workKey)
  renderFields()
  updateCounts()
}
function moveShot(offset){
  const rows=rowsNow(),i=indexNow(),to=i+offset
  if(stageKind()!=='分镜'||to<0||to>=rows.length)return
  ;[rows[i],rows[to]]=[rows[to],rows[i]]
  selected.分镜=to
  persist(workKey)
  renderFields()
}
function pasteRows(){
  const k=stageKind(),target=k==='分镜'?`第 ${draft.剧集[episode].集号} 集`:k
  const start=prefixes[k]?M.nextCode(work,k):k==='剧集'?'第 '+(draft.剧集.length+1)+' 集':'镜头 '+(rowsNow().length+1)
  dialog('追加到'+target,`<p>粘贴 ${transfer[k]} 输出的${k}数组。建议从 ${start} 开始。只在末尾追加，已有内容会保留。</p>
    <details><summary>查看支持的字段</summary><p>${Object.keys(M.shapes[k]).join('、')}</p></details>
    <textarea id="pasted" aria-label="阶段 JSON 数组" placeholder="[ … ]" rows="10" spellcheck="false" autofocus></textarea>`,btn('close','取消')+btn('append','检查并追加','plus','primary'),true)
}
function appendRows(){
  const k=stageKind(),rows=rowsNow(),i=rows.length
  const additions=M.stageRows(k,M.decode($('#pasted').value),rows)
  const test=JSON.parse(JSON.stringify(work))
  const arr=k==='分镜'?test.draft.剧集[episode].分镜:test.draft[k]
  arr.push(...additions)
  M.syncCounters(test)
  rows.push(...additions)
  work.counters=test.counters
  selected[k]=i
  if(k==='剧集')episode=i
  persist(workKey)
  modal.close()
  renderFields()
  updateCounts()
  toast(`已追加 ${additions.length} 条${k}。`)
}
function updateField(input){
  const x=rowsNow()[indexNow()],key=input.dataset.field
  if(input.type==='number'){
    const valid=Number.isSafeInteger(input.valueAsNumber)&&input.valueAsNumber>0
    input.setCustomValidity(valid?'':'请输入正整数')
    if(!valid)return
    x[key]=input.valueAsNumber
  } else x[key]=input.value
  if(key==='剧名'){
    $('#project').innerHTML=projectOptions()
    updateCounts()
  } else if(['姓名','地点','时段','名称','标题'].includes(key)){
    $('#rowSelect').selectedOptions[0].textContent=describe(stageKind(),x,indexNow())
  }
  persist(workKey)
}

function renderExport(){
  let reportData,err=''
  try { reportData=convert(draft) } catch(e){ err=e.message }
  const summary=[['角色',2],['剧集',3],['场景',4],['道具',5],['分镜',6]]
  const warning=reportData?.warnings||[]
  const missingGuides=[...draft.角色,...draft.场景].filter(x=>!x.四视图提示词.trim()).length
  if(missingGuides)warning.push(`${missingGuides} 张卡未单填四视图提示词，打包时将按已有外观或场景描述补入四格排版指令。`)
  main.className='export'
  main.innerHTML=`<div class="exportHead"><small class="eyebrow">LOCALMINIDRAMA · 项目包</small><h1>定稿导出</h1><p class="muted">检查文字稿和素材编号。确认后手动打包，导入时会新建一个项目。</p></div>
    <div class="exportGrid">
      <section class="pad">
        <div class="row"><h2>${esc(projectName())}</h2>${badge(draft.画幅)}</div>
        <div class="numbers">${summary.map(([label,i])=>`<button type="button" data-step="${i}"><b>${stageCount(i)}</b>${label}</button>`).join('')}</div>
        <div class="verify ${err?'bad':''}">${icon(err?'warn':'check')}<div><strong>${err?'还有字段需要补充':'文字稿结构检查通过'}</strong>
        <p>${err?esc(err):'集号、首集、素材引用与必填字段均已通过检查。请自行核对创作内容和画幅。'}</p></div></div>
        ${warning.length?`<ul class="warnings">${warning.map(w=>`<li>${esc(w)}</li>`).join('')}</ul>`:''}
        ${draft.剧集.length?`<h3>逐集复核</h3>${draft.剧集.map((ep,i)=>`<details class="review"><summary>${esc(describe('剧集',ep))} · ${ep.剧本.trim().length} 字 · ${ep.分镜.length} 镜</summary>
        <p>${esc(ep.剧本)}</p>${btn('review-ep','编辑这集','pen','plain',`data-ep="${i}"`)}</details>`).join('')}`:''}
        <div class="actionBar">${btn('work','回工作区','back')}${btn('project-zip','打包 LocalMiniDrama ZIP','box','primary',err?'disabled':'')}</div>
      </section>
      <aside>
        <div class="pad"><h2>导出范围</h2>
          <h3>写入 ZIP</h3><p>项目资料、分集剧本、已录入的角色、场景、道具和可选的经典分镜及其提示词。</p>
          <h3>留在本机</h3><p>个人库、收藏、各阶段笔记、讨论过程和填写过的模板参数。大纲需写入项目简介或剧本才会进入项目包。</p>
          <p class="small muted">压缩包内仅有 project.json，无图片、视频或音频。请在项目列表中选择「导入项目」。</p>
        </div>
        <div class="pad"><h2>保存可继续修改的文件</h2>
          <p class="small">底稿含笔记与填写记录。中文稿仅含正式字段，可交给 Skill 检查或打包。</p>
          <div class="actions">${btn('backup-work','项目底稿','down')}${btn('draft-json','中文稿','down')}</div>
        </div>
      </aside>
    </div>`
}
function exportZip(){
  const {data}=convert(draft)
  download(safeName(projectName())+'.zip',projectZip(data),'application/zip')
  toast('已请求下载项目 ZIP，请在 LocalMiniDrama 项目列表中导入。')
}
function focusStage(i,id=''){
  stageFilter=i
  kindFilter=id?'提示词':''
  focusId=id
  search=''
  scope='all'
  phoneDetail=!!id
  show('library')
}
function goToStep(i) {
  if(step===3&&i===6)episode=indexNow()
  step=i
  show('work')
}
const actions={
  guide,backups:backupDialog,close:()=>modal.close(),
  'backup-work':()=>download(safeName(projectName())+'.lmd-work.json',pretty(work)),
  'backup-lib':()=>download('我的编剧手册.lmd-library.json',pretty(library)),
  'my-text':()=>download('我的创作方法.md',myHandbook(),'text/markdown;charset=utf-8'),
  'my-skill':downloadMySkill,
  'load-work':()=>importDialog('work'),'load-lib':()=>importDialog('lib'),import:importData,
  'draft-json':()=>download(safeName(projectName())+'.lmd-draft.json',pretty(draft)),
  'project-zip':exportZip,
  'new-project':()=>{newProject();changeProject()},
  'remove-project':()=>{
    if(!confirm('删除本机项目「'+projectName()+'」的正文、笔记及填写记录？此操作无法撤销，请先确认已备份。'))return
    projects.list=projects.list.filter(p=>p.id!==projects.active)
    if(projects.list.length)choose(0)
    else newProject()
    changeProject()
  },
  'add-entry':()=>editEntry('new'),'edit-entry':()=>editEntry('edit'),duplicate:()=>editEntry('clone'),
  'save-entry':saveEntry,'delete-entry':deleteEntry,
  list:()=>{phoneDetail=false;main.classList.remove('mobileDetail');$('.chosen .pick')?.focus()},
  reset:()=>focusStage(-1),'reset-stage':()=>{stageFilter=-1;renderLibrary()},
  'copy-template':()=>copyText(entry().prompt),
  'copy-filled':()=>{
    const item=entry(),values=work.inputs[item.id]||{}
    const missing=M.variables(item.prompt).filter(k=>!values[k]?.trim())
    if(missing.length) {
      $$('[data-var]').find(f=>f.dataset.var===missing[0])?.focus()
      toast('请补充'+missing.join('、')+'，或直接复制原模板。')
      return
    }
    return copyText(M.compose(item.prompt,values))
  },
  'clear-input':()=>{
    if(!work.inputs[focusId]||!confirm('清空当前项目在这条模板中的已填参数？'))return
    delete work.inputs[focusId]
    persist(workKey)
    $$('[data-var]').forEach(f=>f.value='')
    updatePreview()
  },
  insert:b=>insertFromWork(b.dataset.slot),'apply-source':insertSelected,
  record:()=>{goToStep(stages.indexOf(entry().stage));$('#notes').focus()},
  related:()=>focusStage(step),transfer:()=>focusStage(step,transfer[stageKind()]),
  audit:()=>{kindFilter='提示词';stageFilter=7;focusId='P33';scope='all';search='';phoneDetail=true;show('library')},
  'add-row':addRow,'remove-row':removeRow,'paste-rows':pasteRows,append:appendRows,
  'move-up':()=>moveShot(-1),'move-down':()=>moveShot(1),
  episodes:()=>goToStep(3),previous:()=>goToStep(step-1),next:()=>goToStep(step+1),
  'review-ep':b=>{selected.剧集=Number(b.dataset.ep);goToStep(3)},
  work:()=>show('work'),export:()=>show('export')
}
document.addEventListener('submit',e=>{e.preventDefault();if(e.target.id==='entryForm')try{saveEntry()}catch(err){report(err)}})
document.addEventListener('click',async e=>{
  const b=e.target.closest('button,a[data-go]')
  if(!b)return
  e.preventDefault()
  const d=b.dataset
  try {
    if(d.go){phoneDetail=false;show(d.go)}
    else if(d.action)await actions[d.action](b)
    else if(d.scope){scope=d.scope;stageFilter=-1;kindFilter=search='';focusId='';renderLibrary()}
    else if(d.stage){stageFilter=stageFilter===Number(d.stage)?-1:Number(d.stage);focusId='';renderLibrary()}
    else if(d.step)goToStep(Number(d.step))
    else if('kind' in d){kindFilter=d.kind;focusId='';renderLibrary()}
    else if(d.card){
      focusId=d.card
      phoneDetail=true
      main.classList.add('mobileDetail')
      $$('.pick').forEach(el=>{
        const chosen=el.dataset.card===focusId
        el.parentElement.classList.toggle('chosen',chosen)
        if(chosen)el.setAttribute('aria-current','true')
        else el.removeAttribute('aria-current')
      })
      renderDetail()
      if(window.innerWidth<=820){window.scrollTo(0,0);$('.mobileBack')?.focus()}
    }
    else if(d.star){
      const y=$('#list').scrollTop,dy=$('#detail').scrollTop
      const id=d.star
      if(isFavorite(id))library.favorites=library.favorites.filter(k=>k!==id)
      else library.favorites.push(id)
      persist(libKey)
      renderLibrary()
      $('#list').scrollTop=y
      $('#detail').scrollTop=dy
      $(`[data-star="${id}"]`)?.focus({preventScroll:true})
    }
  }catch(err){report(err)}
})
document.addEventListener('input',e=>{
  const t=e.target
  try {
    if(t.id==='search'){search=t.value;updateList()}
    else if(t.dataset.var)storeInput(t.dataset.var,t.value)
    else if(t.id==='notes'){work.notes[stages[step]]=t.value;persist(workKey);updateCounts()}
    else if(t.dataset.field)updateField(t)
    else if(t.dataset.ref){
      const x=rowsNow()[indexNow()],k=t.dataset.ref
      x[k]=t.checked?[...x[k],t.value]:x[k].filter(c=>c!==t.value)
      persist(workKey)
    }
  }catch(err){report(err)}
})
document.addEventListener('focusout',e=>{
  const t=e.target
  if(t.type==='number'&&t.dataset.field&&!t.validity.valid){
    t.value=rowsNow()[indexNow()][t.dataset.field]
    t.setCustomValidity('')
    toast('此项需填写正整数，已保留修改前的数值。')
  }
})
document.addEventListener('change',async e=>{
  const t=e.target
  try {
    if(t.id==='project'){choose(projects.list.findIndex(x=>x.id===t.value));changeProject()}
    if(t.id==='source')$('#sourceText').value=sources[Number(t.value)][1]
    if(t.id==='episode'){episode=Number(t.value);selected.分镜=0;renderFields()}
    if(t.id==='rowSelect'){selected[stageKind()]=Number(t.value);renderFields()}
    if(t.id==='importFile'&&t.files[0]){
      const output=$('#importContent')
      const file=t.files[0]
      fail(file.size<32*1024*1024,'文件过大，请使用小于 32 MB 的纯文字 JSON。')
      output.value=await file.text()
    }
  }catch(err){report(err)}
})
$$('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon))
$('#backups').dataset.action='backups'
$('#guide').dataset.action='guide'
window.addEventListener('storage',e=>{
  for(const key of [libKey,workKey]) {
    if((e.key===null||e.key===key)&&e.newValue!==savedValues.get(key))otherTabChanged(key)
  }
})
window.addEventListener('beforeunload',e=>{
  if(localErrors.size){e.preventDefault();e.returnValue=true}
})
initStorage()
show('library')

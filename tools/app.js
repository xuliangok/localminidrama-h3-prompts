const icons={
  more:'M4 12h.1M12 12h.1M20 12h.1',
  chev:'m9 5 7 7-7 7',
  gear:'M10 2h4l.8 2.7 2.2.9 2.5-1.2 2.1 3.4-1.9 2.1v3.8l1.9 2.1-2.1 3.4-2.5-1.2-2.2.9L14 22h-4l-.8-3.1-2.2-.9-2.5 1.2-2.1-3.4 1.9-2.1V9.9L2.4 7.8l2.1-3.4L7 5.6l2.2-.9L10 2Zm5.8 10a3.8 3.8 0 1 0-7.6 0 3.8 3.8 0 1 0 7.6 0Z',
  place:'M3 4h18v16H3zM3 16l5-5 4 4 4-5 5 6M14 8a1.5 1.5 0 1 0-3 0 1.5 1.5 0 1 0 3 0Z',
  film:'M3 4h18v16H3zM7 4v16M17 4v16M3 9h4m-4 6h4M17 9h4m-4 6h4',
  restore:'M3 11a9 9 0 1 1 3 8M3 5v6h6m3-4v6l4 2',
  link:'m9 15 6-6m-5 0 3-3a4 4 0 0 1 6 6l-3 3m-2 0-3 3a4 4 0 0 1-6-6l3-3',
  group:'M14 20v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M12 7a4 4 0 1 0-8 0 4 4 0 0 0 8 0Zm4-3a4 4 0 0 1 0 7m1 3a5 5 0 0 1 5 5v1',
  dots:'M5 5h14M5 12h14M5 19h14',
  subtract:'M5 12h14',
  external:'M12 3H4v17h16v-8M14 3h7v7M21 3 10 14',
  list:'M8 5h13M8 12h13M8 19h13M3 5h.1M3 12h.1M3 19h.1',
  boxcard:'M12 2 2 7l10 5 10-5-10-5ZM2 12l10 5 10-5M2 17l10 5 10-5',
  "spark":"m10 3 2.4 6.5L19 12l-6.6 2.5L10 21l-2.5-6.5L1 12l6.5-2.5L10 3Zm9-2v6m-3-3h6m-2 12v5m-2.5-2.5h5",
  "tune":"M3 6h5m4 0h9M3 18h9m4 0h5M12 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm4 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z",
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
const safeName=s=>(s.trim().replace(/[\\/:*?"<>|\x00-\x1f]/g,'_').slice(0,72).replace(/[. ]+$/,'')||'我的剧本')
const main=$('#main'),modal=$('#modal'),status=$('#status')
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

const B=createEpisodeBooks(M)
const S=createSeries(M,B)
const $bookKey='lmd-author.books.2',$oldKey='lmd-author.projects.1',libKey='lmd-author.library.1'
const labels=B.names,art={角色:'user',场景:'place',道具:'box'}
const saved=new Map(),blocked=new Set(),problems=new Set()
let shelf={active:'',list:[]},library=M.emptyLibrary()
let book,work,draft,activeView='script',common=false,phoneAssets=false
let overlay=null,toastTimer,bindingIndex=0
const bindings=new Map()
const bookName=()=>draft.剧名.trim()||'未命名剧本'
const episodeNow=()=>B.current(book)
const allItems=()=>[...library.items,...catalog.items]
const star=id=>library.favorites.includes(id)
const custom=item=>item.id.startsWith('U')
const mark=(text,kind='')=>`<span class="tag ${kind}">${esc(text)}</span>`
function toast(text){
  const t=$('#toast')
  clearTimeout(toastTimer)
  t.textContent=text
  t.classList.add('visible')
  toastTimer=setTimeout(()=>t.classList.remove('visible'),3100)
}
function notifyError(e){
  const s=e?.message||String(e)
  if(configPanel.open)setInfo('#otMessage',s,'bad')
  else if(writerPanel.open)setInfo('#writerNotice',s,'bad')
  else if(seriesPanel.open)seriesNotice(s,'bad')
  else if(modal.open&&$('#dialogError')){$('#dialogError').textContent=s;$('#dialogError').focus()}
  else toast(s)
}
function storageState(){
  status.textContent=problems.size?'请备份':'本机已保存'
  status.classList.toggle('unsafe',!!problems.size)
  status.title=problems.size?'本机存储已满或其他窗口做了修改，请从更多工具备份。':'自动保存在当前浏览器'
}
function pause(key){
  blocked.add(key)
  problems.add(key)
  storageState()
  toast('其他窗口已修改，请先从更多工具备份当前内容。')
}
function persist(key=$bookKey){
  if(blocked.has(key)){storageState();return}
  try{
    if(localStorage.getItem(key)!==saved.get(key))return pause(key)
    const raw=JSON.stringify(key===libKey?library:shelf)
    localStorage.setItem(key,raw)
    saved.set(key,raw)
    problems.delete(key)
  }catch{
    if(!problems.has(key))toast('自动保存失败，请下载底稿。')
    problems.add(key)
  }
  storageState()
}
function selectBook(id){
  const row=shelf.list.find(p=>p.id===id)
  fail(row,'剧本不存在。')
  shelf.active=row.id
  book=row.content
  work=book.work
  draft=work.draft
  common=phoneAssets=false
  activeView='script'
}
function blankBook(b){
  const d=b.work.draft
  return !b.series&&!d.剧名&&!d.画风&&!d.简介&&d.画幅==='9:16'&&!Object.keys(b.work.notes).length&&!Object.keys(b.work.inputs).length&&!Object.keys(b.history).length&&d.剧集.length===1&&!d.剧集[0].标题&&!d.剧集[0].简介&&!d.剧集[0].剧本&&!d.剧集[0].分镜.length&&!B.kinds.some(k=>d[k].length)
}
function installBook(content){
  const id=uid()
  const row={id,content}
  if(shelf.list.length===1&&blankBook(shelf.list[0].content))shelf.list=[row]
  else shelf.list.push(row)
  selectBook(id)
  persist()
}
function restoreWorkspace(){
  for(const key of [libKey,$bookKey]){
    try{
      const local=localStorage.getItem(key)
      saved.set(key,local)
      const text=local??(key===$bookKey?localStorage.getItem($oldKey):null)
      if(!text)continue
      const raw=JSON.parse(text)
      if(key===libKey){
        M.mergeLibrary(M.emptyLibrary(),raw,catalog.items,uid)
        fail(raw.format==='lmd-personal-library'&&Array.isArray(raw.favorites),'个人库版本不符。')
        library=raw
      }else{
        fail(Array.isArray(raw?.list)&&raw.list.length,'本机没有可用的剧本。')
        const list=raw.list.map(p=>({id:p.id,content:S.load(p.content)}))
        fail(list.every(p=>/^U[a-f0-9]+$/.test(p.id))&&new Set(list.map(p=>p.id)).size===list.length,'剧本索引异常。')
        shelf={list,active:raw.active}
      }
    }catch{blocked.add(key);problems.add(key)}
  }
  if(!shelf.list.length)shelf.list.push({id:uid(),content:B.fresh()})
  selectBook(shelf.list.some(p=>p.id===shelf.active)?shelf.active:shelf.list[0].id)
  if(saved.get($bookKey)===null&&!blocked.has($bookKey))persist()
  storageState()
  if(problems.size)toast('存储不可用或读取失败，未覆盖原稿。请手动保存。')
}
function episodeOptions(){
  return shelf.list.map((p,i)=>opt(p.id,p.content.work.draft.剧名.trim()||'未命名剧本',shelf.active)).join('')
}
function dismiss(){
  if(modal.open)modal.close()
  modal.replaceChildren()
  overlay=null
  for(const [id,b] of bindings)if(b.aux)bindings.delete(id)
}
function dialog(title,body,footer='',wide=false){
  modal.className=wide?'wide':''
  modal.innerHTML=`${finishAction('modal',title,'close')}<div class="dialogBody">${body}</div><div id="dialogError" role="alert" tabindex="-1"></div>${footer?`<div class="dialogFoot">${footer}</div>`:''}`
  if(!modal.open)modal.showModal()
  $('.dialogBody',modal).scrollTop=0
  ;($('[autofocus]',modal)||$('.dialogHead button',modal))?.focus({preventScroll:true})
}
function bind(data,field,key,options={}){
  const id='text'+(++bindingIndex)
  const aux=!!options.aux
  const history=options.history||book.history
  const title=options.label||field
  const value=data[field]||''
  const rec=history[key]
  const more=!!value.trim()||!!rec?.suggestions.length
  const old=rec&&rec.before!==undefined
  const bindInfo={id,data,field,key,history,title,aux,kind:options.kind||'剧集',context:options.context||null}
  bindings.set(id,bindInfo)
  return `<div class="inputBox ${options.className||''}" data-box="${id}">
    <label for="${id}">${esc(title)}</label>
    <div class="inputShell">
      <textarea id="${id}" data-bind="${id}" data-field="${esc(field)}" rows="${options.rows||2}" ${options.autofocus?'autofocus':''} placeholder="${esc(options.hint||'')}">${esc(value)}</textarea>
      <div class="inputTools">${options.count?`<small class="length">${wordCount(value)} 字</small>`:''}
        <button type="button" class="mini restore" data-restore="${id}" ${old?'':'hidden'}>${icon('restore')}上一版</button>
        <button type="button" class="mini generate" data-generate="${id}" aria-label="${esc(title)} · ${more?'AI 再生成':'AI 生成'}">${icon('spark')}<span>${more?'AI 再生成':'AI 生成'}</span></button>
      </div>
    </div>
  </div>`
}
function wordCount(value){
  return Array.from(value.replace(/\s/g,'')).length
}
function updateBinding(target,persistValue=true){
  const {id,data,field,key,history}=target
  const box=$(`[data-box="${id}"]`)
  if(!box)return
  const value=data[field]||''
  const record=history[key]
  const more=value.trim()||record?.suggestions.length
  const gen=$('[data-generate]',box)
  $('span',gen).textContent=more?'AI 再生成':'AI 生成'
  gen.setAttribute('aria-label',target.title+' · '+$('span',gen).textContent)
  $('[data-restore]',box).hidden=record?.before===undefined
  if($('.length',box))$('.length',box).textContent=wordCount(value)+' 字'
  if(target.kind==='参数'&&persistValue)saveParameters()
  if(target.kind==='整剧'&&persistValue)seriesEdit(target)
  if(!target.aux){
    if(persistValue)persist()
    const row=$('.episodeRow.current')
    if(row&&field==='标题')$('.epTitle',row).textContent=value
    if(row&&field==='剧本'){
      $('.epFlag',row).classList.toggle('written',!!value.trim())
      updateTotals()
    }
  }
}
function putText(target,value){
  const before=target.data[target.field]||''
  target.data[target.field]=B.replace(target.history,target.key,before,value)
  const el=$('#'+target.id)
  el.value=value
  updateBinding(target)
  el.focus({preventScroll:true})
}
function restoreField(target){
  const before=target.history[target.key]?.before
  if(before!==undefined)putText(target,before)
}
function updateTotals(){
  const count=$('#totalWords')
  if(count)count.textContent=draft.剧集.reduce((n,x)=>n+wordCount(x.剧本),0).toLocaleString('zh-CN')+' 字'
}
function episodeSidebar(){
  return `<aside class="leftRail">
    <div class="bookHead"><label for="project">剧本</label>${btn('new-book','新建剧本','plus','plain smallBtn')}</div>
    <div class="bookSelect"><select id="project" aria-label="选择剧本">${episodeOptions()}</select>${btn('settings','','gear','square','aria-label="剧本设置" title="剧本设置"')}</div>
    ${seriesButton()}
    <div class="railCaption"><b>剧集</b><span>${draft.剧集.length} 集</span></div>
    <div class="episodeRows">${draft.剧集.map(ep=>`<button type="button" class="episodeRow${book.active===ep.集号?' current':''}" data-episode="${ep.集号}" ${book.active===ep.集号?'aria-current="page"':''}>
      <span class="epFlag ${ep.剧本.trim()?'written':''}">${icon('file')}</span><span class="epLabel">${B.label(ep.集号)}</span><span class="epTitle">${esc(ep.标题)}</span>
    </button>`).join('')}</div>
    ${btn('add-episode','添加一集','plus','addEpisode')}
    <div class="railBottom">${btn('library','提示词库','book','plain')}${btn('backup-work','保存底稿','save','plain')}</div>
  </aside>`
}
function scriptPane(){
  const ep=episodeNow()
  return `<section class="sheet">
    <div class="sheetHead"><h1>${B.label(book.active)}</h1>
      <div class="viewSwitch">${[['script','剧本'],['boards','分镜']].map(([id,name])=>`<button type="button" data-view="${id}" aria-pressed="${activeView===id}">${name}</button>`).join('')}</div>
      <div class="episodeTools">
        ${activeView==='script'?btn('generate-episode','AI 生成本集','spark','primary','id="generateEpisode" title="立即生成标题、梗概、正文和资产，按接口用量计费"'):btn('split-shots','AI 生成分镜','spark','primary','title="根据本集正文与资产生成分镜"')}
        ${btn('save-episode','保存本集','save','line','id="saveEpisode"')}
      </div>
      ${btn('episode-menu','','more','square','aria-label="本集选项" title="本集选项"')}
    </div>
    ${activeView==='script'?`<div class="manuscript">
      ${bind(ep,'标题','ep.'+book.active+':标题',{label:'本集标题',rows:1,hint:'给这集起个名字',className:'short titleField'})}
      ${bind(ep,'简介','ep.'+book.active+':简介',{label:'本集梗概',rows:2,hint:'这一集要讲什么？',className:'premise'})}
      ${bind(ep,'剧本','ep.'+book.active+':剧本',{label:'剧本正文',hint:'在这里写正文，或让 AI 根据梗概起草…',rows:10,className:'scriptText',count:true})}
    </div>`:renderShots()}
  </section>`
}
function assetPane(){
  return `<aside class="assets">
    <div class="viewSwitch assetTabs"><button type="button" data-assets="local" aria-pressed="${!common}">本集资产</button><button type="button" data-assets="common" aria-pressed="${common}">公共资产</button></div>
    <div class="assetScroll">${B.kinds.map(k=>{
      const items=B.list(book,k,common)
      return `<section class="assetGroup" data-group="${k}">
        <div class="row"><h2><i class="assetArt ${prefixes[k]}">${icon(art[k])}</i>${labels[k]}<span>${items.length}</span></h2>
        <button type="button" class="square" data-create="${k}" aria-label="添加${labels[k]}" title="添加${labels[k]}">${icon('plus')}</button></div>
        ${items.map(row=>{
          const id=row.编号,shared=book.links[id].shared,used=B.inEpisode(book,id)
          return `<div class="assetLine"><button type="button" class="assetName" data-kind="${k}" data-open="${id}"><span>${esc(B.named(k,row)||id)}</span>${!common&&shared?mark('公共'):''}</button>
            ${common?`<button type="button" class="linkAsset ${used?'added':''}" data-link="${id}" aria-pressed="${used}" aria-label="${used?'从本集移除':'加入本集'}${esc(B.named(k,row))}" title="${used?'从本集移除':'加入本集'}">${used?icon('check')+'已加入':icon('plus')+'加入本集'}</button>`:btn('asset-open','','chev','square',`data-type="${k}" data-code="${id}" aria-label="编辑${esc(B.named(k,row))}"`)}</div>`
        }).join('')||`<button type="button" class="addAsset" data-create="${k}">${icon('plus')}新增${labels[k]}</button>`}
      </section>`
    }).join('')}</div>
    <div class="assetsFoot">${common?btn('use-common','查看本集资产','back','line'):btn('extract','AI 提取本集资产','spark','line')}</div>
  </aside>`
}
function draw(){
  bindings.clear()
  main.className=phoneAssets?'mobile-assets':''
  main.innerHTML=episodeSidebar()+`<div class="phoneTabs"><button type="button" data-phone="script" aria-pressed="${!phoneAssets}">本集剧本</button><button type="button" data-phone="assets" aria-pressed="${phoneAssets}">资产</button></div>`+scriptPane()+assetPane()
  document.title=bookName()+' · '+B.label(book.active)
  const row=$('.episodeRow.current')
  if(row){
    const rail=row.parentElement
    if(innerWidth<=800)rail.scrollLeft=Math.max(0,row.offsetLeft-30)
    else rail.scrollTop=Math.max(0,row.offsetTop-rail.clientHeight+row.clientHeight+10)
  }
}
function goEpisode(n){
  fail(draft.剧集[n-1],'剧集不存在。')
  book.active=n
  common=phoneAssets=false
  activeView='script'
  persist()
  draw()
}
function panelLink(action,text,im,attrs=''){
  return btn(action,text,im,'panelLink',attrs)
}
function showMenu(){
  dismiss()
  dialog('更多工具',`<div class="panelList">
    ${panelLink('settings','剧本设置','gear')}
    ${panelLink('library','提示词库','book')}
    ${panelLink('backup-work','保存剧本底稿','save')}
    ${panelLink('import','导入底稿或资料','up')}
    ${panelLink('save-draft','导出中文稿','file')}
    ${panelLink('export-current','仅导出'+B.label(book.active),'box')}
    ${panelLink('legacy-notes','创作笔记','note')}
    ${panelLink('remove-book','删除这本剧本','trash')}
    </div>`)
}
function episodeMenu(){
  dismiss()
  const hasVersions=book.history[B.versionKey(book,'整集')]?.suggestions?.length
  dialog(B.label(book.active),`<div class="panelList">
    ${panelLink('episode-preview',hasVersions?'整集候选稿与生成要求':'填写整集生成要求','spark')}
    ${B.savedTexts(book).length?panelLink('saved-episode','查看已保存文稿','restore'):''}
    ${panelLink('export-current','导出本集 ZIP','box')}
    ${panelLink('remove-episode','删除本集','trash',draft.剧集.length===1?'disabled':'')}</div>`)
}
function exportZip(single){
  try{
    const result=B.native(book,single,convert)
    const file=safeName(bookName())+(single?'-'+B.label(book.active):'')+'.zip'
    download(file,projectZip(result.data),'application/zip')
    dismiss()
    toast('已导出 '+file)
  }catch(e){
    dismiss()
    const missing=(single?[episodeNow()]:draft.剧集).find(ep=>!ep.剧本.trim())
    if(!draft.剧名.trim()){
      openBookEdit(false)
      notifyError('请填写剧名后再导出。')
    }else{
      if(missing){
        goEpisode(missing.集号)
        $('textarea[data-field="剧本"]',main)?.focus()
      }
      toast(e.message)
    }
  }
}

const actions={
  ...seriesActions,
  'ot-config':apiConfig,'ot-close-config':configClose,'ot-list':()=>runConfig(listModels),
  'ot-unlock':()=>runConfig(unlockKey),'ot-save':()=>runConfig(saveConfig),'ot-clear':clearConnection,
  'ot-lock':lockConnection,'approve-custom':approveCustom,
  'ai-close':()=>closeWriter(),'ai-send':generate,'ai-context':toggleSent,
  'ai-stop':()=>writing?.request?.abort(),'ai-accept':acceptVersion,
  menu:showMenu,close:checkEditClose,
  'new-book':()=>openBookEdit(true),settings:()=>openBookEdit(false),
  'save-edit':saveEdit,'remove-book':removeBook,
  'add-episode':()=>{B.addEpisode(book);goEpisode(book.active)},
  'episode-menu':episodeMenu,'remove-episode':removeEpisode,
  'generate-episode':()=>startPageWriter('episode'),'episode-preview':()=>startPageWriter('episode',false),
  'save-episode':saveEpisode,'saved-episode':showSavedTexts,'restore-episode':restoreSavedText,
  'asset-open':b=>openAsset(b.dataset.type,b.dataset.code),'delete-asset':removeThisAsset,
  'use-common':()=>{common=false;draw()},
  'add-shot':()=>openShot(),'delete-shot':deleteShot,
  'split-shots':()=>startPageWriter('shots'),extract:()=>startPageWriter('assets'),
  'legacy-notes':notes,
  'backup-work':exportWork,'save-draft':()=>{download(safeName(bookName())+'.lmd-draft.json',pretty(draft));dismiss()},
  import:()=>importFile(),'import-lib':()=>importFile('library'),'do-import':applyImport,
  export:()=>exportZip(false),'export-current':()=>exportZip(true),
  library:()=>showLibrary(),'back-lib':()=>showLibrary(libraryMode),
  'add-template':()=>editTemplate(null),'edit-template':()=>editTemplate(overlay.item),
  'save-template':saveTemplate,'delete-template':deleteTemplate,'copy-template':copyTemplate,
  'write-template':()=>{
    const item=overlay.item
    dismiss()
    activeView='script'
    phoneAssets=false
    draw()
    const field=item.stage==='灵感立项'||item.stage==='故事大纲'?'简介':'剧本'
    const input=$(`textarea[data-field="${field}"]`,main)
    startWriter('field',bindings.get(input.dataset.bind),item.id)
  },
  'lib-export':shareLibrary,'my-skill':downloadMySkill,
  'my-text':()=>download('个人写作手册.md',myHandbook(),'text/markdown;charset=utf-8'),
  'save-lib':()=>download('个人提示词库.lmd-library.json',pretty(library))
}
document.addEventListener('click',async e=>{
  const b=e.target.closest('button')
  if(!b||b.disabled)return
  e.preventDefault()
  const d=b.dataset
  try{
    if(d.action)await actions[d.action](b)
    else if(d.episode)goEpisode(Number(d.episode))
    else if(d.view){activeView=d.view;draw()}
    else if(d.phone){phoneAssets=d.phone==='assets';draw()}
    else if(d.assets){common=d.assets==='common';draw()}
    else if(d.create)openAsset(d.create)
    else if(d.open)openAsset(d.kind,d.open)
    else if(d.link)linkAsset(d.link)
    else if(d.shot!==undefined)openShot(Number(d.shot))
    else if(d.generate)startWriter('field',bindings.get(d.generate))
    else if(d.restore)restoreField(bindings.get(d.restore))
    else if(d.version!==undefined){
      if(writing.mode==='field')writing.versions[writing.index]=$('#writerResult').value
      chooseVersion(Number(d.version))
    }
    else if(d.star)favorite(d.star)
    else if(d.read)readTemplate(d.read)
  }catch(error){notifyError(error)}
})
document.addEventListener('input',e=>{
  const t=e.target
  try{
    if(t.dataset.bind){
      const target=bindings.get(t.dataset.bind)
      if(!target)return
      target.data[target.field]=t.value
      updateBinding(target)
    }
    else if(t.dataset.choice){
      overlay.row[t.dataset.choice]=t.dataset.choice==='秒数'?Number(t.value):t.value
    }
    else if(t.dataset.ref){
      const key=t.dataset.ref,old=overlay.row[key]
      overlay.row[key]=t.checked?[...old,t.value]:old.filter(x=>x!==t.value)
    }
    else if(t.id==='libraryQuery'){libraryQuery=t.value;renderLibraryList()}
  }catch(e){notifyError(e)}
})
document.addEventListener('change',async e=>{
  const t=e.target
  try{
    if(t.id==='project'){selectBook(t.value);persist();draw()}
    else if(t.id==='libType'){libraryMode=t.value;renderLibraryList()}
    else if(t.id==='importFile'&&t.files[0]){
      const file=t.files[0],output=$('#importContent')
      fail(file.size<32*1024*1024,'请导入 32 MB 以内的 JSON 文件。')
      output.value=await file.text()
    }
  }catch(err){notifyError(err)}
})
modal.addEventListener('cancel',e=>{e.preventDefault();checkEditClose()})
window.addEventListener('storage',e=>{
  for(const key of [libKey,$bookKey]){
    if((e.key===null||e.key===key)&&e.newValue!==saved.get(key)){
      pause(key)
      if(key===$bookKey)interruptSeries('其他窗口已修改剧本，请备份本页后刷新。')
    }
  }
})
window.addEventListener('beforeunload',e=>{
  if(problems.size||seriesSession?.busy||writing?.request||(overlay?.saved&&pretty(overlay.saved)!==pretty(overlay.row))){e.preventDefault();e.returnValue=true}
})
$$('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon))
restoreWorkspace()
draw()
initConnection()

function editButtons(caption='保存',left=''){
  return left+btn('close','取消')+btn('save-edit',caption,'check','primary')
}
function boxField(field,label,options={}){
  const m=overlay
  return bind(m.row,field,m.prefix+':'+field,{
    ...options,label,aux:true,history:m.history,kind:m.kind,context:m.row,
    className:options.rows===1?'short':options.className
  })
}
function makeOverlay(kind,row,prefix){
  dismiss()
  overlay={kind,row:B.clone(row),prefix,history:{},saved:B.clone(row)}
  for(const [key,h] of Object.entries(book.history))if(key.startsWith(prefix+':'))overlay.history[key]=B.clone(h)
}
function openBookEdit(create){
  const value=create?{剧名:'',简介:'',画幅:'9:16',画风:''}:Object.fromEntries(['剧名','简介','画幅','画风'].map(k=>[k,draft[k]]))
  makeOverlay('剧本',value,'book')
  if(create)overlay.history={}
  overlay.create=create
  const html=boxField('剧名','剧名',{rows:1,autofocus:true,hint:'输入剧名'})+
    boxField('简介','全剧简介',{rows:3,hint:'一句话说说你想写的故事'})+
    `<div class="selectLine"><label for="ratio">画幅</label><select id="ratio" data-choice="画幅">${selectOptions(ratios,value.画幅)}</select></div>`+
    `<details ${value.画风?'open':''}><summary>画风</summary>${boxField('画风','画风提示词',{rows:2,hint:'可选'})}</details>`
  dialog(create?'新建剧本':'剧本设置',html,editButtons(create?'创建剧本':'保存'))
}
function openAsset(k,id=''){
  const existing=id?draft[k].find(x=>x.编号===id):null
  fail(!id||existing,'未找到这项资产。')
  const row=existing||M.blankRow(work,k)
  makeOverlay(k,row,'asset.'+row.编号)
  const shared=existing?book.links[id].shared:common
  Object.assign(overlay,{existing:!!existing,shared,attach:existing?B.inEpisode(book,id):!common})
  const mainField=boxField(B.titles[k],{角色:'人物姓名',场景:'地点',道具:'道具名称'}[k],{rows:1,autofocus:true,hint:'输入'+labels[k]+'名称'})
  const optional=(field,label=field)=>boxField(field,label,{rows:2})
  let fields=mainField
  if(k==='角色'){
    fields+=boxField('外貌','外貌与造型',{rows:3,hint:'可见特征、发型和服装'})+
      `<details><summary>人物小传、性格与声音</summary>
      <div class="selectLine"><label for="role">戏份</label><select id="role" data-choice="戏份">${selectOptions(['主角','配角'],row.戏份)}</select></div>
      ${optional('小传')}${optional('性格')}${optional('声音')}${optional('四视图提示词')}</details>`
  }else if(k==='场景'){
    fields+=boxField('时段','时段',{rows:1,hint:'如 清晨'})+boxField('提示词','场景提示词',{rows:3,hint:'空间、陈设与光线'})+
      `<details><summary>四视图</summary>${optional('四视图提示词')}</details>`
  }else{
    fields+=boxField('提示词','道具提示词',{rows:3,hint:'材质、形状和颜色'})+
      `<details><summary>类型与描述</summary>${boxField('类型','类型',{rows:1})}${optional('描述')}</details>`
  }
  const usage=book.links[id]?.episodes.map(B.label)||[]
  fields+=`<div class="shareRow"><label class="checkLine"><input type="checkbox" id="shared" ${shared?'checked':''}>公共资产</label>
    ${existing&&shared?`<span class="muted" title="${usage.join('、')}">${usage.length?(usage.length>3?'已加入 '+usage.length+' 集':usage.join('、')):'尚未加入剧集'}</span>`:''}
    ${!existing&&common?'<label class="checkLine"><input type="checkbox" id="attach">同时加入本集</label>':''}</div>`
  const remove=existing?btn('delete-asset','删除','trash','plain danger pushStart'):''
  dialog((existing?'编辑':'新增')+labels[k],fields,editButtons('保存',remove))
}
function renderShots(){
  const shots=episodeNow().分镜
  return `<div class="shots"><div class="row"><span class="muted">${shots.length} 个镜头</span>
    <div class="actions">${btn('add-shot','添加分镜','plus','line')}</div></div>
    <div class="shotList">${shots.map((s,i)=>`<button type="button" class="shotRow" data-shot="${i}"><span class="shotNo">${String(i+1).padStart(2,'0')}</span>
    <span class="shotPreview"><b>${esc(s.标题||s.景别||'镜头 '+(i+1))}</b><small>${esc(s.动作||s.图片提示词)}</small></span>
    <span class="duration">${s.秒数}s</span>${icon('chev')}</button>`).join('')||
    `<div class="quiet">${icon('film')}还没有分镜</div>`}</div></div>`
}
function openShot(index=-1){
  const ep=episodeNow(),row=index===-1?M.blankRow(work,'分镜'):ep.分镜[index]
  const spaces=B.list(book,'场景')
  if(index===-1&&!spaces.length){
    common=false
    phoneAssets=true
    draw()
    toast('请先为本集添加场景。')
    return
  }
  fail(row,'分镜已移除。')
  if(index<0)row.场景=spaces[0].编号
  makeOverlay('分镜',row,'shot.'+book.active+'.'+(index===-1?ep.分镜.length+1:index+1))
  overlay.index=index
  const choices=k=>{
    const values=B.list(book,k)
    return values.length?`<fieldset class="shotPeople"><legend>${labels[k]}</legend>
    <div class="chips">${values.map(x=>`<label><input type="checkbox" data-ref="${k}" value="${x.编号}" ${row[k].includes(x.编号)?'checked':''}>${esc(B.named(k,x))}</label>`).join('')}</div></fieldset>`:''
  }
  const seconds=uniqueDurations(row.秒数)
  const body=`${boxField('标题','镜头标题',{rows:1})}
    <div class="pair"><label>场景<select data-choice="场景">${opt('','选择场景',row.场景)}${spaces.map(s=>opt(s.编号,B.named('场景',s),row.场景)).join('')}</select></label>
    <label>时长<select data-choice="秒数">${seconds.map(n=>opt(n,n+' 秒',row.秒数)).join('')}</select></label></div>
    ${choices('角色')}${choices('道具')}${boxField('图片提示词','图片提示词')}${boxField('视频提示词','视频提示词')}
    <details><summary>动作、对白与运镜</summary>
    ${['动作','对白','旁白','景别','运镜'].map(k=>boxField(k,k,{rows:k==='景别'||k==='运镜'?1:2})).join('')}</details>`
  const left=index>=0?btn('delete-shot','删除','trash','plain danger pushStart'):''
  dialog(index===-1?'添加分镜':'镜头 '+(index+1),body,editButtons('保存',left),true)
}
function uniqueDurations(value){
  return Array.from(new Set([value,...Array.from({length:30},(_,i)=>i+1)])).sort((a,b)=>a-b)
}
function saveEdit(){
  const m=overlay
  fail(m,'没有可保存的内容。')
  for(const key of M.required[m.kind]||[]){
    if(m.row[key].trim())continue
    const field=$('[data-field="'+key+'"],[data-choice="'+key+'"]',modal)
    const label=bindings.get(field.dataset.bind)?.title||key
    $('#dialogError').textContent=(field.matches('select')?'请选择':'请填写')+label+'。'
    field.focus()
    return
  }
  if(m.kind==='剧本'){
    m.row.剧名=m.row.剧名.trim()
    if(m.create)installBook(B.fresh(m.row))
    else Object.assign(draft,m.row)
  }else if(B.kinds.includes(m.kind)){
    const shared=$('#shared').checked
    const attach=$('#attach')?.checked??m.attach
    B.saveAsset(book,m.kind,m.row,shared,attach)
    if(!shared)common=false
    if(!attach&&shared)common=true
  }else if(m.kind==='分镜'){
    const row=M.stageRows('分镜',[m.row],[])[0]
    B.checkShot(book,row)
    const shots=episodeNow().分镜
    if(m.index<0)shots.push(row)
    else shots[m.index]=row
  }else if(m.kind==='笔记'){
    for(const [k,v] of Object.entries(m.row))work.notes[k]=v
  }
  Object.assign(book.history,m.history)
  persist()
  dismiss()
  draw()
}
function checkEditClose(){
  if(overlay?.saved&&pretty(overlay.saved)!==pretty(overlay.row)&&!confirm('放弃这次未保存的修改？'))return
  dismiss()
}
function removeThisAsset(){
  const {kind:k,row}=overlay
  const link=book.links[row.编号]
  fail(!B.references(book,row.编号),'已有分镜使用这项资产，请先解除引用。')
  const label=link.shared?'删除公共资产，会从 '+link.episodes.length+' 集移除。':'删除本集资产。'
  if(!confirm(label+'确认删除「'+B.named(k,row)+'」？'))return
  B.removeAsset(book,k,row.编号)
  persist()
  dismiss()
  draw()
}
function linkAsset(id){
  const active=B.inEpisode(book,id)
  B.setLink(book,id,book.active,!active)
  persist()
  draw()
  toast(active?'已从本集移除，公共资产仍保留。':'已加入'+B.label(book.active))
}
function deleteShot(){
  if(!confirm('删除这个镜头？'))return
  B.removeShot(book,overlay.index)
  persist()
  dismiss()
  draw()
}
function removeBook(){
  if(!confirm('删除本机的「'+bookName()+'」以及全部剧集和资产？此操作不能撤销。'))return
  shelf.list=shelf.list.filter(x=>x.id!==shelf.active)
  if(!shelf.list.length)shelf.list=[{id:uid(),content:B.fresh()}]
  selectBook(shelf.list[0].id)
  persist()
  dismiss()
  draw()
}
function removeEpisode(){
  const n=book.active
  if(!confirm('删除'+B.label(n)+'的正文、分镜和本集专属资产？公共资产会保留，后续剧集将依次前移。'))return
  B.removeEpisode(book,n)
  persist()
  dismiss()
  goEpisode(book.active)
}
function exportWork(){
  download(safeName(bookName())+'.lmd-work.json',pretty(book))
  dismiss()
}
function importFile(which='work'){
  dismiss()
  const choices=['work','library','角色','场景','道具','剧集','分镜']
  const titles=['剧本底稿 / 中文稿','个人提示词库','追加本集人物','追加本集场景','追加本集道具','追加后续剧集','追加本集分镜']
  dialog('导入资料',`<label>类型<select id="importType">${choices.map((k,i)=>opt(k,titles[i],which)).join('')}</select></label>
    <label>选择 JSON 文件<input type="file" id="importFile" accept=".json,application/json"></label>
    <label>或粘贴 JSON<textarea id="importContent" rows="7" spellcheck="false"></textarea></label>`,
    btn('close','取消')+btn('do-import','导入','up','primary'))
}
function applyImport(){
  const k=$('#importType').value
  const raw=M.decode($('#importContent').value)
  if(k==='library'||raw?.format==='lmd-personal-library'||raw?.format==='lmd-writing-library'){
    library=M.mergeLibrary(library,raw,catalog.items,uid)
    persist(libKey)
    return showLibrary('mine')
  }
  if(k==='work'){
    installBook(S.load(raw))
  }else{
    const test=B.clone(book)
    const dest=k==='分镜'?B.current(test).分镜:test.work.draft[k]
    const rows=M.stageRows(k,raw,dest)
    for(const row of rows){
      if(k==='分镜')B.checkShot(test,row)
      if(B.kinds.includes(k)){
        if(k==='场景')fail(!dest.some(x=>B.keyFor(k,x)===B.keyFor(k,row)),'已有同地点和时段的场景。')
        test.links[row.编号]={shared:false,episodes:[test.active]}
      }
      dest.push(row)
    }
    B.align(test)
    M.syncCounters(test.work)
    if(k==='剧集')test.active=rows[0].集号
    replaceBook(test)
    activeView=k==='分镜'?'boards':'script'
    phoneAssets=B.kinds.includes(k)
    common=false
  }
  dismiss()
  draw()
  toast('已导入。')
}
function replaceBook(value){
  shelf.list.find(p=>p.id===shelf.active).content=value
  book=value
  work=value.work
  draft=work.draft
  persist()
}
function notes(){
  const text=Object.fromEntries(stages.map(s=>[s,work.notes[s]||'']))
  makeOverlay('笔记',text,'note.1')
  const html=stages.map(s=>`<details ${text[s]?'open':''}><summary>${s}</summary>${boxField(s,s,{rows:4})}</details>`).join('')
  dialog('创作笔记',html,editButtons())
}

function announceEpisodeSave(){
  if(problems.has($bookKey)){
    exportWork()
    toast('本机未能保存，已改为下载整本剧本底稿。')
    return
  }
  toast(B.label(book.active)+'已保存')
}
function saveEpisode(){
  B.saveTexts(book)
  persist()
  announceEpisodeSave()
}
function renderDraftText(ep){
  return `<article class="episodePreview">
    <h3>${esc(ep.标题||'未填标题')}</h3>
    ${ep.简介?`<p class="previewSummary">${esc(ep.简介)}</p>`:''}
    <div class="previewScript" tabindex="0">${esc(ep.剧本||'暂无正文')}</div>
  </article>`
}
function showSavedTexts(){
  const rows=B.savedTexts(book)
  fail(rows.length,'本集还没有手动保存的文稿。')
  dismiss()
  const names=rows.map((row,i)=>opt(i,(i===0?'最近保存':'此前保存')+' · '+new Date(row.at).toLocaleString('zh-CN',{hour12:false}),0))
  dialog(B.label(book.active)+' · 已保存文稿',`<select aria-label="保存时间" id="savedVersion">${names.join('')}</select>
    <div id="savedPreview">${renderDraftText(rows[0])}</div>
    <small>仅恢复标题、梗概和正文。资产与分镜保持不变。</small>`,
    btn('close','取消')+btn('restore-episode','恢复这版','restore','primary'),true)
  $('#savedVersion').addEventListener('change',e=>{$('#savedPreview').innerHTML=renderDraftText(rows[Number(e.target.value)])})
}
function restoreSavedText(){
  const row=B.savedTexts(book)[Number($('#savedVersion').value)]
  fail(row,'请重新选择已保存的文稿。')
  B.applyTexts(book,false,row)
  persist()
  dismiss()
  phoneAssets=false
  activeView='script'
  draw()
  toast('已恢复'+B.label(book.active)+'的文稿')
}

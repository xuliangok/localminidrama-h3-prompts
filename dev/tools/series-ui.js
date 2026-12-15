// The dialog is transient. Only the outline, completed episodes and continuity notes belong to a book.
const seriesPanel=document.getElementById('seriesPanel')
let seriesSession=null

function seriesButton(){
  const p=book.series
  let text='AI 生成整剧'
  if(p)text=p.approved?(S.next(book)?'继续整剧 '+S.done(book)+'/'+p.count:'整剧大纲'):p.outline.length<p.count?'继续生成大纲':'确认分集大纲'
  return btn('series-open',text,'spark','seriesLaunch','id="generateSeries"')
}
function seriesNotice(message,style=''){
  setInfo('#seriesNotice',message,style)
}
function refreshSeriesModel(){
  const el=$('#seriesModel')
  if(el)el.textContent=serviceName()+' · '+configState()
}
function clearSeriesFields(){
  for(const [id,t] of bindings)if(t.kind==='整剧')bindings.delete(id)
}
// Authorizing a new custom endpoint reloads the document. Preserve just this dialog across that reload.
const seriesReturnKey='lmd-author.series-return.1'
function rememberSeriesDialog(){
  sessionStorage.removeItem(seriesReturnKey)
  const s=seriesSession
  if(seriesPanel.open&&s&&!s.busy){
    const setup=s.view==='setup'?s.data:null
    sessionStorage.setItem(seriesReturnKey,JSON.stringify({id:shelf.active,setup}))
  }
}
function reopenSeriesDialog(){
  const raw=sessionStorage.getItem(seriesReturnKey)
  sessionStorage.removeItem(seriesReturnKey)
  if(!raw)return
  const saved=JSON.parse(raw)
  if(saved?.id!==shelf.active)return
  const setup=saved.setup
  if(setup&&(typeof setup.剧名!=='string'||typeof setup.简介!=='string'))return
  openSeries(!!setup,setup)
}
function openSeries(reset=false,restore=null){
  const plan=book.series
  const seconds=plan?.seconds||90
  const view=reset||!plan?'setup':plan.approved?'progress':'review'
  const shared=B.kinds.some(k=>B.list(book,k,true).length)
  seriesSession={view,history:{},shared,busy:false,request:null,stopAfter:false,
    data:{剧名:plan&&!plan.approved?plan.剧名:draft.剧名,简介:plan&&!plan.approved?plan.简介:draft.简介,
      count:plan?.count||10,duration:seconds%60?seconds:seconds/60,unit:seconds%60?1:60,
      autoZip:plan?.autoZip!==false,useShared:shared}}
  if(restore)for(const key of Object.keys(seriesSession.data)){
    if(Object.prototype.hasOwnProperty.call(restore,key))seriesSession.data[key]=restore[key]
  }
  renderSeries()
  if(!seriesPanel.open)seriesPanel.showModal()
  if(view==='setup')$('#seriesPanel [data-field="简介"]')?.focus({preventScroll:true})
}
function closeSeries(){
  if(seriesSession?.busy&&!confirm('要暂停生成并关闭吗？已保存的进度会保留，本次未完成的回复将丢弃。'))return
  seriesSession?.request?.abort()
  seriesSession=null
  clearSeriesFields()
  seriesPanel.close()
  seriesPanel.replaceChildren()
  draw()
  $('#generateSeries')?.focus({preventScroll:true})
}
function seriesField(data,field,label,rows,n=0,hint=''){
  return bind(data,field,'series.'+n+':'+field,{kind:'整剧',context:{n},label,rows,hint,
    history:seriesSession.history,aux:true,className:rows===1?'short':''})
}
function seriesFieldMaterial(target){
  const n=target.context.n,s=seriesSession,setup=s.view==='setup'
  const source=setup?s.data:book.series
  const out={剧名:source.剧名,故事简介:source.简介,总集数:source.count,每集秒数:setup?source.duration*source.unit:source.seconds}
  if(setup)return out
  out.全剧主线=source.主线
  if(n)out.本集集号=n
  out.分集大纲=source.outline.filter(o=>!n||Math.abs(o.集号-n)<=1).map(({集号,标题,简介})=>({集号,标题,简介}))
  return out
}
function seriesEdit(target){
  if(seriesSession?.view!=='review')return
  const n=target.context.n
  if(n){
    const summary=$(`[data-plan="${n}"] summary`)
    $('b',summary).textContent=target.data.标题
    $('p',summary).textContent=target.data.简介
  }else{
    $('.seriesOverview summary b').textContent=target.data.剧名||'填写剧名'
    $('.seriesOverview summary p').textContent=target.data.主线||target.data.简介
    if(target.field==='剧名'&&!S.hasWork(book))draft.剧名=target.data.剧名
  }
  persist()
}
seriesPanel.addEventListener('cancel',event=>{event.preventDefault();closeSeries()})
seriesPanel.addEventListener('input',event=>{
  const el=event.target,s=seriesSession
  if(!s||s.busy)return
  if(el.dataset.planRef)return seriesRefEdit(el)
  if(el.id==='seriesAutoZip'){
    s.data.autoZip=el.checked
    if(s.view!=='setup'){
      book.series.autoZip=el.checked
      persist()
    }
  }else if(el.id==='seriesShared')s.data.useShared=el.checked
  else if(el.dataset.seriesInput)s.data[el.dataset.seriesInput]=el.value
})
function seriesSetup(s){
  const v=s.data
  return `${seriesField(v,'简介','故事简介',5,0,'写下主角、困境和想讲的故事…')}
    ${seriesField(v,'剧名','剧名（可选）',1,0,'留空由 AI 拟定')}
    <div class="seriesSpecs">
      <div><label for="seriesCount">总集数</label><input id="seriesCount" data-series-input="count" type="number" inputmode="numeric" min="1" max="500" step="1" value="${esc(v.count)}"></div>
      <div><label for="seriesDuration">每集时长</label><div class="seriesDuration">
        <input id="seriesDuration" data-series-input="duration" type="number" inputmode="decimal" min="0" step="any" value="${esc(v.duration)}">
        <select id="seriesUnit" data-series-input="unit" aria-label="时长单位">${opt(1,'秒',v.unit)+opt(60,'分钟',v.unit)}</select>
      </div></div>
    </div>
    ${s.shared?`<label class="seriesCheck"><input type="checkbox" id="seriesShared" ${v.useShared?'checked':''}>沿用本剧公共人物、场景和道具</label>`:''}
    <p class="seriesHint">${S.hasWork(book)||book.series?'将另建剧本，原稿保留。':''}先生成大纲，确认后才写正文。</p>`
}
function seriesCatalog(plan){
  const items=S.entries(S.catalog(book))
  if(!items.length)return ''
  return `<details class="seriesCards"><summary>公共资产 · ${items.length} 项</summary>
    ${items.map(({k,row})=>{
      const desc=k==='角色'?[row.外貌,row.性格].filter(Boolean).join('，'):row.提示词
      const aliases=plan.aliases[row.编号]
      return `<div>${mark(B.names[k])}<b>${esc(B.named(k,row))}</b>${aliases?.length?`<small>（${esc(aliases.join('、'))}）</small>`:''}<p>${esc(desc)}</p></div>`
    }).join('')}</details>`
}
function seriesOverview(plan){
  return `<details class="seriesOverview">
    <summary><div class="row"><b>${esc(plan.剧名||'填写剧名')}</b><span>${icon('pen')}编辑设定</span></div>
      <p class="seriesStory">${esc(plan.主线||plan.简介)}</p></summary>
    ${seriesField(plan,'剧名','剧名',1)}
    ${seriesField(plan,'主线','全剧主线',3)}
  </details>`
}
function seriesRefs(o,names){
  if(!names.size)return ''
  return `<details class="seriesRefs" data-refs-for="${o.集号}">
    <summary>${esc(o.资产.map(id=>names.get(id)).join(' · ')||'选择本集资产')}</summary>
    <div></div></details>`
}
// Only build the asset picker for an open row, even when reviewing hundreds of episodes.
seriesPanel.addEventListener('toggle',event=>{
  const el=event.target
  if(!el.dataset.refsFor||!el.open||!el.isConnected)return
  const item=book.series.outline[Number(el.dataset.refsFor)-1]
  $('div',el).innerHTML=S.entries(book.series.pool).map(({k,row})=>
    `<label class="seriesCheck"><input type="checkbox" data-plan-ref="${row.编号}" ${item.资产.includes(row.编号)?'checked':''}>${esc(B.named(k,row))}</label>`
  ).join('')
},true)
function seriesRefEdit(el){
  const refs=el.closest('[data-refs-for]')
  const item=book.series.outline[Number(refs.dataset.refsFor)-1]
  const checked=$$('input:checked',refs)
  item.资产=checked.map(box=>box.dataset.planRef)
  $('summary',refs).textContent=checked.map(box=>box.parentElement.textContent).join(' · ')||'选择本集资产'
  persist()
}
function seriesReview(plan){
  const names=new Map(S.entries(plan.pool).map(({k,row})=>[row.编号,B.named(k,row)]))
  return `${seriesOverview(plan)}
    ${seriesCatalog(plan)}
    <div class="row seriesGroup"><b>分集大纲</b><small>展开可修改</small></div>
    ${plan.outline.map(o=>{
      const n=o.集号
      return `<details class="seriesEntry" data-plan="${n}">
        <summary><span>${B.label(n)}</span><b>${esc(o.标题)}</b>${icon('chev')}<p>${esc(o.简介)}</p></summary>
        <div>${seriesField(o,'标题','标题',1,n)}${seriesField(o,'简介','本集梗概',4,n)}
        ${seriesRefs(o,names)}</div>
      </details>`
    }).join('')}`
}
function seriesSpecs(plan){
  const time=plan.seconds%60?plan.seconds+' 秒':plan.seconds/60+' 分钟'
  return `${plan.count} 集 · 每集 ${time}`
}
function seriesMeter(done,total,description){
  return `<div class="seriesMeter"><div class="row"><b id="seriesProgress">${esc(description)}</b><span>${done} / ${total}</span></div>
    <progress value="${done}" max="${total}" aria-label="已完成集数"></progress></div>`
}

function seriesTrack(s,plan){
  const n=S.next(book)
  const rows=draft.剧集
  const pending=problems.has($bookKey)
  const label=pending?'等待保存':!n?'整剧已完成':s.busy?'正在生成'+B.label(n):'下一集 · '+B.label(n)
  if(s.busy&&n){
    const current=rows[n-1],last=rows[n-2]
    const previous=last&&S.currentRecord(last,plan.outline[n-2])
    const assets=B.kinds.flatMap(k=>B.list(book,k,false,n).map(row=>B.named(k,row)))
    return `${seriesMeter(S.done(book),plan.count,label)}
      <h3>${esc(current.标题)}</h3><p class="seriesStory">${esc(current.简介)}</p>
      ${assets.length?`<p class="seriesStory">本集资产 · ${esc(assets.join('、'))}</p>`:''}
      ${last?`<div class="seriesHandoff"><b>${B.label(n-1)}已保存</b><p class="seriesStory">${esc(previous?.结尾||last.剧本.slice(-160))}</p>
        ${previous?.未解伏笔?`<small>待解 · ${esc(previous.未解伏笔)}</small>`:''}</div>`:''}`
  }
  return `${seriesMeter(S.done(book),plan.count,label)}
    <h3>${esc(bookName())}</h3><p class="seriesStory">${esc(plan.主线||draft.简介)}</p>
    ${seriesCatalog(plan)}
    <div class="row seriesGroup"><b>分集进度</b><small>${pending?'本机保存异常':s.busy?'每集完成后自动保存':'已保存在本机'}</small></div>
    <div class="seriesRows">${plan.outline.map(item=>{
      const ep=rows[item.集号-1]
      const record=S.currentRecord(ep,item)
      const current=n===item.集号
      const state=ep.剧本.trim()?(pending?'已写':'已保存'):current?(s.busy?'生成中':'待继续'):'待生成'
      return `<div class="seriesRow ${current?'active':''}" data-progress-episode="${item.集号}">
        <span>${B.label(item.集号)}</span><div><b>${esc(ep.标题)}</b><p>${esc(ep.简介)}</p>
        ${record?`<details class="seriesNotes"><summary>衔接记录</summary><p>${esc(record.结尾)}</p>
        ${record.未解伏笔?`<small>待解 · ${esc(record.未解伏笔)}</small>`:''}
        ${Object.entries(record.状态).map(([id,v])=>`<small>${esc(id)} · ${esc(v)}</small>`).join('')}</details>`:''}</div>
        ${btn('series-jump',state,'chev','plain smallBtn',`data-jump="${item.集号}" title="查看${B.label(item.集号)}"`)}
      </div>`
    }).join('')}</div>`
}
function renderSeries(){
  const s=seriesSession
  clearSeriesFields()
  const p=s.pending||book.series,planning=s.busy&&s.job==='outline'
  const step=planning||s.view==='review'?2:s.view==='progress'?3:1
  const complete=step===3&&!S.next(book)
  const ready=step===2&&!planning&&p.outline.length===p.count
  let body='',buttons='',extra=''
  const another=btn('series-new','另起一稿','','plain pushStart')
  if(step===1){
    body=seriesSetup(s)
    buttons=(book.series?btn('series-open','返回','','plain pushStart'):'')+btn('series-plan','生成分集大纲','spark','primary')
  }else if(step===2&&!ready){
    const {first,last}=S.range(p)
    body=seriesMeter(p.outline.length,p.count,(s.busy?'正在规划':'待规划')+'第 '+first+(first===last?'':' 至 '+last)+' 集')+
      `<p class="seriesStory">${esc(p.主线||p.简介)}</p>`+
      p.outline.map(o=>`<p class="seriesStory">${B.label(o.集号)}　${esc(o.标题)}</p>`).join('')
    buttons=another+btn('series-continue-plan','继续生成大纲','spark','primary')
  }else if(step===2){
    body=seriesReview(p)
    buttons=another+btn('series-confirm','确认并生成整剧','spark','primary')
    extra=`<small>逐集保存，按接口用量计费。</small>`
  }else{
    body=seriesTrack(s,p)
    buttons=complete?another+btn('series-close','查看剧本','book')+btn('series-export','导出整剧 ZIP','down','primary'):
      btn('series-close','返回编辑器','','plain pushStart')+btn('series-resume','继续生成'+B.label(S.next(book)),'spark','primary')
  }
  if(s.busy){
    buttons=btn('series-stop','立即暂停','','line')+(planning?'':btn('series-after',s.stopAfter?'取消暂停':'本集完成后暂停','','primary'))
  }else if(problems.has($bookKey)){
    buttons=btn('series-backup','备份底稿','save','line pushStart')+btn('series-save','重试保存','save','primary')
  }
  const downloadOption=ready||step===3&&!complete&&!s.busy
  const status=step>1?`<small class="seriesSize">${seriesSpecs(p)}</small>`:''
  seriesPanel.innerHTML=finishAction('series','AI 生成整剧','series-close')+
    `<nav class="seriesSteps" aria-label="创作进度">${['故事设定','确认大纲','逐集生成'].map((name,i)=>
      `<span ${step===i+1?'aria-current="step"':''} class="${step>i+1?'past':''}">${i+1} ${name}</span>`).join('')}${status}</nav>
     <div class="dialogBody">${body}</div>
     <div class="seriesOptions">
       ${complete?'':`<div class="row"><small id="seriesModel"></small>${s.busy?'':btn('ot-config','接口配置','gear','plain smallBtn')}</div>`}
       ${downloadOption?`<label class="seriesCheck"><input type="checkbox" id="seriesAutoZip" ${p.autoZip?'checked':''}>完成后自动下载 ZIP</label>`:''}
       ${extra}<div id="seriesNotice" role="status" aria-live="polite"></div>
     </div>
     <div class="dialogFoot">${buttons}</div>`
  refreshSeriesModel()
  if(problems.has($bookKey))seriesNotice('本机保存失败，请先备份底稿。','bad')
  if(step===3&&!s.busy&&S.done(book)>0){
    const pane=$('.dialogBody',seriesPanel),row=$('.seriesRow.active',pane)
    if(row&&row.getBoundingClientRect().bottom>pane.getBoundingClientRect().bottom)
      pane.scrollTop+=row.getBoundingClientRect().top-pane.getBoundingClientRect().top-80
  }
}
function seriesExport(){
  const result=B.native(book,false,convert)
  const file=safeName(bookName())+'.zip'
  download(file,projectZip(result.data),'application/zip')
  seriesNotice('已发起下载 · '+file,'good')
}
function interruptSeries(reason=''){
  const s=seriesSession
  if(!s?.busy)return
  s.reason=reason
  s.request?.abort()
}
function checkSeriesSave(){
  fail(!problems.has($bookKey),'本机保存失败，已停止。请先备份底稿，检查存储空间或其他窗口。')
}
function seriesDraft(){
  return B.fresh({画风:draft.画风,画幅:draft.画幅})
}
function startOutline(){
  const s=seriesSession
  if(!s||s.busy||s.view!=='setup')return
  const input={...s.data,seconds:Number((Number(s.data.duration)*Number(s.data.unit)).toFixed(8))}
  const plan=S.start(book,input)
  const fork=!!book.series||S.hasWork(book)
  const target=fork?seriesDraft():B.clone(book)
  target.series=plan
  return runSeries('outline',target,fork)
}
function confirmSeries(){
  if(!seriesSession||seriesSession.busy||book.series?.approved)return
  const fork=S.hasWork(book)
  const target=fork?{...seriesDraft(),series:book.series}:book
  return runSeries('write',S.confirmPlan(target),fork)
}

async function seriesAsk(s,task){
  const methods=task.rules.map(getItem).filter(Boolean).map(x=>[x.method,x.check].filter(Boolean).join('\n'))
  const {system,prompt}=gateway.messages(skillSource,{...task,method:methods.join('\n')},{},'',null,x=>x)
  const ctrl=s.request=new AbortController()
  const source=book,provider=connection
  let timer
  const renew=()=>{
    clearTimeout(timer)
    timer=setTimeout(()=>{s.reason='模型长时间未响应，已暂停。';ctrl.abort()},180000)
  }
  renew()
  try{
    const result=await gateway.write({...provider,jsonObject:true},sessionKey,system,prompt,ctrl.signal,partial=>{
      if(s!==seriesSession||ctrl.signal.aborted)return
      renew()
      if(!s.stopAfter)seriesNotice('已收到 '+partial.length+' 字符')
    })
    fail(s===seriesSession&&!ctrl.signal.aborted&&s.request===ctrl,'已暂停。')
    fail(source===book&&provider===connection,'剧本或接口已切换，请核对后继续。')
    checkSeriesSave()
    fail(!result.warning,result.warning)
    return result.text
  }catch(e){
    if(ctrl.signal.aborted)throw new Error(s.reason||'已暂停，本次未完成的回复未写入。')
    throw e
  }finally{
    clearTimeout(timer)
    s.request=null
  }
}
async function runSeries(job,target=book,fork=false){
  const s=seriesSession
  if(!s||s.busy)return
  if(!configured()){
    seriesNotice('请先配置或解锁文字模型，再点击生成。')
    apiConfig()
    return
  }
  persist()
  checkSeriesSave()
  Object.assign(s,{busy:true,job,stopAfter:false,reason:'',pending:null})
  let notice='',style='',downloadNow=false
  const commit=value=>{
    if(fork)installBook(value)
    else replaceBook(value)
    fork=false
    s.pending=null
    s.view=job==='outline'?'review':'progress'
    draw()
    checkSeriesSave()
  }
  try{
    if(job==='outline'){
      // Save each successful batch. Reopening an unfinished plan never starts a paid request.
      while(target.series.outline.length<target.series.count){
        s.pending=target.series
        renderSeries()
        const answer=await seriesAsk(s,S.outlineRequest(target))
        if(seriesSession!==s)return
        const plan=S.outlineBatch(target.series,answer)
        target={...target,series:plan}
        if(!S.hasWork(target)){
          target.work.draft.剧名=plan.剧名
          target.work.draft.简介=plan.简介
        }
        commit(target)
        s.history={}
      }
    }else{
      if(target!==book)commit(target)
      while(S.next(book)){
        const n=S.next(book)
        renderSeries()
        const answer=await seriesAsk(s,S.episodeRequest(book,n))
        if(seriesSession!==s)return
        commit(S.writeEpisode(book,n,answer))
        if(s.stopAfter)break
      }
      const n=S.next(book)
      notice=n?'已暂停，下次从'+B.label(n)+'继续。':'整部剧本已保存在本机。'
      downloadNow=!n&&book.series.autoZip
    }
  }catch(e){
    style='bad'
    notice=e.message||'生成中断，请检查接口后继续。'
  }finally{
    if(seriesSession===s){
      Object.assign(s,{busy:false,pending:null,request:null})
      renderSeries()
      seriesNotice(notice,style)
    }
  }
  if(downloadNow&&seriesSession===s)seriesExport()
}
const seriesActions={
  'series-open':()=>openSeries(),
  'series-close':closeSeries,
  'series-new':()=>openSeries(true),
  'series-plan':startOutline,
  'series-continue-plan':()=>runSeries('outline'),
  'series-confirm':confirmSeries,
  'series-resume':()=>runSeries('write'),
  'series-stop':()=>interruptSeries(),
  'series-after':b=>{
    const s=seriesSession
    s.stopAfter=!s.stopAfter
    b.textContent=s.stopAfter?'取消暂停':'本集完成后暂停'
    seriesNotice(s.stopAfter?'本集保存后会暂停。':'将继续逐集生成。')
  },
  'series-jump':b=>{
    const n=Number(b.dataset.jump)
    closeSeries()
    goEpisode(n)
  },
  'series-backup':()=>download(safeName(bookName())+'.lmd-work.json',pretty(book)),
  'series-save':()=>{persist();checkSeriesSave();renderSeries();seriesNotice('已保存在本机。','good')},
  'series-export':seriesExport
}

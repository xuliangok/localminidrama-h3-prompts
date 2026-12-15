const gateway=createTextGateway(networkPolicy)
const reopenKey='lmd-author.configure-custom.1'
const selectedKey='lmd-author.provider.1'
const storageKey=id=>'lmd-author.'+id+'.1'
const configPanel=document.getElementById('apiPanel'),writerPanel=document.getElementById('writerPanel')
const profiles=new Map()
const emptyProfile=id=>({settings:gateway.defaults(id),key:'',cipher:null,enabled:false})
let connection=gateway.defaults(),sessionKey='',vault=null,configDraft=null,writing=null
const skillSource=skillPackage.find(([path])=>path.endsWith('/SKILL.md'))?.[1]||''
const configured=()=>!!(profiles.get(connection.provider)?.enabled&&connection.model)
const serviceName=(c=connection)=>c.provider==='custom'&&c.baseUrl?new URL(c.baseUrl).host:gateway.providerOf(c.provider).name
const configState=()=>configured()?connection.model:vault?'需要解锁':'未配置'
const finishAction=(panel,title,where)=>`<div class="dialogHead"><h2 id="${panel}Title">${esc(title)}</h2>${btn(where,'','close','square','aria-label="关闭"')}</div>`
function setInfo(selector,text='',state=''){
  const el=$(selector)
  if(!el)return
  el.textContent=text
  el.className='otInfo '+state
}
function connStatus(){
  if(seriesPanel.open)refreshSeriesModel()
  const el=$('#apiSettings')
  const state=serviceName()+' · '+configState()
  el.dataset.state=configured()?'ready':vault?'locked':'new'
  el.title=state
  const label=$('#activeService')
  label.hidden=!configured()
  label.textContent=configured()?serviceName():''
  el.setAttribute('aria-label','接口配置，'+state)
  if(writerPanel.open){
    $('#writerModel').textContent=state
    $('#writerModel').title=state
    $('#writerSetup').textContent=configured()?'切换接口':vault?'解锁密钥':'配置接口'
    updateWriterControls()
  }
}
function activate(id){
  const p=profiles.get(id)
  connection=p.settings
  sessionKey=p.key
  vault=p.cipher
  connStatus()
}
function approvedEndpoint(){
  try{
    return localStorage.getItem(networkPolicy.key)===networkPolicy.custom?networkPolicy.custom:''
  }catch{return ''}
}
function initConnection(){
  let active='onetoken'
  for(const id of Object.keys(gateway.providers)){
    const p=emptyProfile(id)
    if(id==='custom')p.settings.baseUrl=approvedEndpoint()
    try{
      const saved=JSON.parse(localStorage.getItem(storageKey(id)))
      if(saved?.version===1){
        const restored=gateway.settings({...saved,provider:id})
        if(id==='custom'&&restored.baseUrl!==approvedEndpoint())throw new Error('此地址尚未启用。')
        p.settings=restored
        if(gateway.validVault(saved.vault))p.cipher=saved.vault
        p.enabled=!p.cipher&&!gateway.needsKey(p.settings)
      }
    }catch{}
    profiles.set(id,p)
  }
  try{
    const selected=localStorage.getItem(selectedKey)
    if(profiles.has(selected))active=selected
  }catch{}
  activate(active)
  try{
    if(approvedEndpoint()&&sessionStorage.getItem(reopenKey)===networkPolicy.custom){
      sessionStorage.removeItem(reopenKey)
      try{reopenSeriesDialog()}catch{}
      renderConfig('custom')
    }
  }catch{}
}
function apiConfig(generateAfter=false){
  if(configPanel.open||writing?.request)return
  renderConfig(connection.provider,generateAfter===true)
}
function renderConfig(id,generateAfter=false){
  const source=profiles.get(id)
  const c=source.settings,option=gateway.providerOf(id)
  const active=source.enabled,custom=id==='custom'
  const canEncrypt=!!globalThis.crypto?.subtle
  const state=configDraft={id,key:source.key,cipher:source.cipher,request:null,busy:false,generateAfter,
    binding:custom&&!c.baseUrl?'':gateway.scope(c)}
  const tabs=Object.entries(gateway.providers).map(([v,p])=>
    `<button type="button" data-provider="${v}" aria-pressed="${id===v}">${esc(p.name)}</button>`).join('')
  configPanel.innerHTML=`${finishAction('api','接口配置','ot-close-config')}
  <div class="dialogBody">
    <fieldset id="configFields">
      <div class="viewSwitch providerTabs" aria-label="服务商">${tabs}</div>
      ${custom?`<label>接口地址<input id="apiBase" type="url" value="${esc(c.baseUrl)}" autocomplete="off" spellcheck="false" placeholder="https://服务地址/v1"></label>
        <small id="gatewayUrl">填写 Base URL，服务须允许浏览器跨域请求。</small>
        ${btn('approve-custom','启用此地址并刷新','check','line approveEndpoint','hidden')}`:
       `<div class="row gatewayBrand"><small id="gatewayUrl">${esc(gateway.endpoint(c))}</small>
       <a href="${option.docs}" rel="noreferrer noopener" target="_blank">接口说明 ↗</a></div>`}
      ${source.cipher&&!active?`<div id="unlockArea" class="otTint"><b>本机已保存加密密钥</b>
        <div class="otPair"><label>本机口令<input id="unlockPassword" type="password" autocomplete="off" placeholder="输入口令以解锁"></label>${btn('ot-unlock','解锁','check','line')}</div>
        </div>`:''}
      <label for="otKey" id="keyLabel">API 密钥</label>
      <input id="otKey" type="password" autocomplete="off" autocapitalize="off" spellcheck="false">
      <p class="small muted" id="keyNotice"></p>
      <div class="otPair">
        <label ${option.types.length<2?'hidden':''}>文字协议<select id="otProtocol">${option.types.map(v=>opt(v,gateway.protocols[v],c.protocol)).join('')}</select></label>
        ${id==='deepseek'?`<label>常用型号<select id="presetModel">${opt('','手动填写',option.models.includes(c.model)?c.model:'')+selectOptions(option.models,c.model)}</select></label>`:''}
        ${btn('ot-list','读取型号','down','line')}
      </div>
      <div id="otListArea" hidden><label>可用文字型号<select id="otChoices"></select></label></div>
      <label>型号 ID<input id="otModel" type="text" autocomplete="off" spellcheck="false" autocapitalize="off" value="${esc(c.model)}" placeholder="读取后选择，或直接粘贴型号 ID"></label>
      <details class="otAdvance">
        <summary>输出设置</summary>
        <label class="otCheck"><input type="checkbox" id="otStream" ${c.stream?'checked':''}>流式显示生成过程</label>
        <label>输出上限（Token）<input type="number" min="1" step="1" id="otLimit" value="${c.limit||''}" placeholder="留空使用接口默认值"></label>
      </details>
      <label class="otCheck"><input type="checkbox" id="otRemember" ${canEncrypt?'':'disabled'}>在本机加密记住密钥</label>
      <small id="rememberNote">${canEncrypt?(source.cipher?'留空密钥可保留当前加密配置。':'默认只在本页使用。密钥不随剧本导出。'):'当前浏览器仅支持本次使用。'}</small>
      <div id="otPasswords" class="grid2" hidden>
        <label>设置本机口令<input type="password" id="otPass" autocomplete="new-password" placeholder="至少 8 个字符"></label>
        <label>确认本机口令<input type="password" id="otConfirm" autocomplete="new-password"></label>
      </div>
    </fieldset>
  </div>
  <div id="otMessage" class="otInfo" role="status" aria-live="polite"></div>
  <div class="dialogFoot otConfigFoot">
    <div class="actions">${active||source.cipher||c.baseUrl&&custom?btn('ot-clear','清除配置','','plain tiny danger'):''}${active&&source.cipher?btn('ot-lock','锁定','','plain tiny'):''}</div>
    <div class="actions">${btn('ot-close-config','取消')}${btn('ot-save',generateAfter?'保存并生成':'保存配置','check','primary')}</div>
  </div>`
  for(const tab of $$('[data-provider]',configPanel))tab.addEventListener('click',()=>{
    if(state!==configDraft||state.busy||tab.dataset.provider===id)return
    state.key=''
    renderConfig(tab.dataset.provider,generateAfter)
  })
  function refreshEndpoint(){
    let info='',binding='',valid=false
    try{
      const target=configTarget()
      binding=gateway.scope(target)
      const url=gateway.endpoint(target)
      valid=!custom||url===approvedEndpoint()
      $('#gatewayUrl').textContent=custom?'发送至 '+url:url
      if(!gateway.needsKey(target))info='本机接口可以不填密钥。'
    }catch{
      $('#gatewayUrl').textContent='支持 HTTPS 及本机 localhost 或 127.0.0.1。'
    }
    if(binding!==state.binding){
      state.key=binding&&binding===originalBinding?source.key:''
      state.cipher=binding&&binding===originalBinding?source.cipher:null
      state.binding=binding
      for(const name of ['#otKey','#unlockPassword','#otPass','#otConfirm'])if($(name))$(name).value=''
      $('#otRemember').checked=false
      $('#otPasswords').hidden=true
      if($('#unlockArea'))$('#unlockArea').hidden=!state.cipher||!!state.key
      $('#rememberNote').textContent=state.cipher?'留空密钥可保留当前加密配置。':'更换接口地址后需要重新填写密钥。'
    }
    if(custom){
      const pending=$('[data-action="approve-custom"]',configPanel)
      pending.hidden=!binding||valid
      $('#otKey').disabled=!valid
      $('#otRemember').disabled=!valid||!canEncrypt
      $('[data-action="ot-list"]',configPanel).disabled=!valid
      $('[data-action="ot-save"]',configPanel).disabled=!valid
      if(!valid&&binding)info='请先启用此地址，再填写密钥。'
    }
    $('#otKey').placeholder=!valid?(binding?'请先启用此地址':'请先填写接口地址'):state.key?'本页已有密钥，留空继续使用':'填写此接口的密钥'
    $('#keyNotice').textContent=info||(custom?'只使用你信任的接口。':'')
    clearModelList()
  }
  const originalBinding=state.binding
  $('#otProtocol').addEventListener('change',refreshEndpoint)
  $('#apiBase')?.addEventListener('input',refreshEndpoint)
  $('#otKey').addEventListener('input',()=>{
    clearModelList()
    if(state.cipher)$('#rememberNote').textContent=$('#otKey').value.trim()?'更换密钥可重新勾选加密记住，否则仅本次使用。':'留空密钥可保留当前加密配置。'
  })
  $('#otRemember').addEventListener('change',()=>{$('#otPasswords').hidden=!$('#otRemember').checked})
  const preset=$('#presetModel')
  if(preset)preset.addEventListener('change',()=>{$('#otModel').value=preset.value})
  function syncPreset(){if(preset)preset.value=option.models.includes($('#otModel').value)?$('#otModel').value:''}
  $('#otModel').addEventListener('input',syncPreset)
  $('#otChoices').addEventListener('change',()=>{
    if($('#otChoices').value)$('#otModel').value=$('#otChoices').value
    syncPreset()
  })
  refreshEndpoint()
  if(generateAfter)setInfo('#otMessage','保存后立即生成，接口可能计费。')
  if(!configPanel.open)configPanel.showModal()
  ;($('#unlockPassword')||(custom&&!c.baseUrl?$('#apiBase'):!active?$('#otKey'):$('#otModel'))).focus({preventScroll:true})
  $('.dialogBody',configPanel).scrollTop=0
}
function approveCustom(){
  const state=configDraft
  if(state.id!=='custom'||state.busy)return
  const address=gateway.endpoint(configTarget())
  fail(networkPolicy.validated(address)===address,'请核对完整接口地址。')
  if(address===approvedEndpoint())return
  if(overlay?.saved&&pretty(overlay.saved)!==pretty(overlay.row))throw new Error('请先保存正在编辑的内容，再从页顶打开接口配置。')
  persist()
  fail(!problems.size,'本机存储不可用，请先保存底稿。')
  const warning=localStorage.getItem(networkPolicy.key)?'将替换上一个自定义地址和它的密钥。':''
  if(!confirm('仅启用以下自定义接口？\n'+address+'\n'+warning+'页面将刷新，未保存的临时密钥会释放。'))return
  try{
    rememberSeriesDialog()
    sessionStorage.setItem(reopenKey,address)
    localStorage.setItem(networkPolicy.key,address)
    localStorage.removeItem(storageKey('custom'))
  }catch{throw new Error('无法保存该地址，请允许浏览器使用本机存储。')}
  location.reload()
}
function configTarget(){
  return {provider:configDraft.id,baseUrl:$('#apiBase')?.value||'',protocol:$('#otProtocol').value}
}
function clearModelList(){
  $('#otChoices').replaceChildren()
  $('#otListArea').hidden=true
  setInfo('#otMessage')
}
function configKey(){
  const target=configTarget(),typed=$('#otKey').value.trim()
  if(target.provider==='custom'&&gateway.endpoint(target)!==approvedEndpoint())throw new Error('请先启用此地址。')
  if(gateway.scope(target)!==configDraft.binding)throw new Error('地址已改变，请重新输入密钥。')
  if(!typed&&!configDraft.key&&configDraft.cipher)throw new Error('请先解锁或填写新密钥。')
  return gateway.resolvedKey(target,typed||configDraft.key)
}
async function runConfig(fn){
  const state=configDraft
  if(!state||state.busy)return
  state.busy=true
  $('#configFields').disabled=true
  $$('.dialogFoot button:not([data-action="ot-close-config"])',configPanel).forEach(b=>b.disabled=true)
  setInfo('#otMessage')
  try{await fn(state)}catch(e){if(state===configDraft)setInfo('#otMessage',e.message,'bad')}
  finally{
    if(state===configDraft){
      state.busy=false
      $('#configFields').disabled=false
      $$('.dialogFoot button',configPanel).forEach(b=>b.disabled=false)
    }
  }
}
function configClose(){
  if(configDraft){
    configDraft.request?.abort()
    configDraft.key=''
    configDraft=null
  }
  configPanel.close()
  configPanel.replaceChildren()
  connStatus()
}
async function unlockKey(state){
  setInfo('#otMessage','正在本机解锁…')
  const key=await gateway.unlock(state.cipher,$('#unlockPassword').value,crypto,state.binding)
  if(configDraft!==state)return
  state.key=key
  $('#unlockArea').hidden=true
  $('#unlockPassword').value=''
  $('#otKey').value=''
  $('#otKey').placeholder='密钥已解锁，留空继续使用'
  $('#keyNotice').textContent='已在本机解锁。保存配置后在当前页面生效。'
  clearModelList()
  setInfo('#otMessage','解锁成功，请点击「保存配置」启用。','good')
}
async function listModels(state){
  const key=configKey(),target=configTarget()
  clearModelList()
  setInfo('#otMessage','正在读取 '+gateway.providerOf(state.id).name+' 的可用型号…')
  const controller=state.request=new AbortController()
  const timer=setTimeout(()=>controller.abort(),25000)
  try{
    const choices=await gateway.getModels(key,target,controller.signal)
    if(state!==configDraft)return
    if(!choices.length)throw new Error('未读取到与此协议匹配的文字型号。请检查协议和密钥分组，或手动填写型号 ID。')
    const current=$('#otModel').value.trim()
    const match=choices.includes(current)?current:''
    const el=$('#otChoices')
    el.innerHTML=opt('','选择文字型号…',match)+choices.map(id=>opt(id,id,match)).join('')
    $('#otListArea').hidden=false
    if(choices.length===1&&!match){
      $('#otModel').value=el.value=choices[0]
      $('#otModel').dispatchEvent(new Event('input'))
    }
    const info=choices.length>1&&current&&!match?'列表未包含当前型号，请重新选择或核实手填的 ID。':'请确认所选型号支持文字创作。'
    setInfo('#otMessage',`已连接，读取到 ${choices.length} 个候选型号。`+info,'good')
    $('#otListArea').scrollIntoView({block:'nearest'})
  }catch(e){
    if(controller.signal.aborted)throw new Error('读取超时，请检查网络后重试。')
    throw e
  }finally{clearTimeout(timer);state.request=null}
}
async function saveConfig(state){
  const key=configKey(),p=profiles.get(state.id)
  const c=gateway.settings({...configTarget(),model:$('#otModel').value,stream:$('#otStream').checked,limit:$('#otLimit').value})
  if(key&&(key===c.model||(key.length>=8&&[c.model,c.baseUrl].some(v=>v.includes(key)))))throw new Error('地址和型号中不能包含 API 密钥。')
  if(!$('#otLimit').validity.valid)throw new Error('输出上限请填写正整数或留空。')
  let encrypted=state.cipher
  if($('#otRemember').checked){
    const pass=$('#otPass').value
    if(!key)throw new Error('使用免密本机接口时无须记住密钥。')
    if(pass!==$('#otConfirm').value)throw new Error('两次输入的本机口令不同。')
    setInfo('#otMessage','正在本机加密…')
    encrypted=await gateway.seal(key,pass,crypto,gateway.scope(c))
    if(state!==configDraft)return
  }else if(p.cipher&&(p.cipher!==state.cipher||key!==state.key)){
    if(!confirm('替换此配置会清除它原先加密保存的密钥。是否继续？'))return
    encrypted=null
  }
  let saved=true
  try{
    localStorage.setItem(storageKey(state.id),JSON.stringify({version:1,...c,vault:encrypted}))
    localStorage.setItem(selectedKey,state.id)
  }catch{saved=false}
  if(!saved&&($('#otRemember').checked||encrypted!==p.cipher))throw new Error('本机存储不可用。可取消记住密钥后在本页使用。')
  profiles.set(state.id,{settings:c,key,cipher:encrypted,enabled:true})
  activate(state.id)
  configClose()
  if(state.generateAfter&&writerPanel.open&&writing&&writing.mode!=='field')return generate()
  const msg=saved?'已启用 '+serviceName(c)+' · '+c.model:'浏览器无法保存配置，仅在本页生效。'
  if(writerPanel.open)setInfo('#writerNotice',msg,'good')
  else toast(msg)
}
function lockConnection(){
  const id=configDraft.id,p=profiles.get(id)
  p.key=''
  p.enabled=false
  if(connection.provider===id)activate(id)
  configClose()
  toast('密钥已锁定。')
}
function clearConnection(){
  const id=configDraft.id
  if(!confirm('清除本机的'+gateway.providerOf(id).name+'配置？其他接口和剧本将保留。'))return
  let removed=true
  try{
    localStorage.removeItem(storageKey(id))
    if(id==='custom')localStorage.removeItem(networkPolicy.key)
  }catch{removed=false}
  profiles.set(id,emptyProfile(id))
  if(connection.provider===id)activate(id)
  configClose()
  if(!removed){
    const info='已释放本页密钥。浏览器禁止访问存储，请核实本机是否仍有加密配置。'
    if(writerPanel.open)setInfo('#writerNotice',info,'bad')
    else toast(info)
  }
}
window.addEventListener('storage',e=>{
  if(e.key!==null&&e.key!==networkPolicy.key&&e.key!==selectedKey&&!Object.keys(gateway.providers).some(id=>e.key===storageKey(id)))return
  if(configPanel.open)configClose()
  interruptSeries('其他窗口更改了接口配置，请核对后继续。')
  initConnection()
  if(writerPanel.open)setInfo('#writerNotice','其他窗口已更改接口设置，发起新请求前请重新配置或解锁。')
})
configPanel.addEventListener('cancel',e=>{e.preventDefault();configClose()})
configPanel.addEventListener('keydown',e=>{
  if(e.key!=='Enter'||e.isComposing||e.target.tagName!=='INPUT')return
  e.preventDefault()
  if(e.target.id==='unlockPassword')runConfig(unlockKey)
  if(e.target.id==='otKey')runConfig(listModels)
})

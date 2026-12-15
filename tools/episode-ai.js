const hints={
  剧名:'拟一个简洁、有辨识度的中文剧名。不要加书名号。',
  标题:'拟一个简短的标题，不添加编号。',
  剧本:'创作本集完整的可拍剧本。分场写清地点、时段、人物，穿插可见动作与对白。衔接本集梗概，保留角色声音和场景连续性，在本集结尾收束或留下悬念。不要创作其他集。',
  姓名:'给人物取一个符合背景的姓名，只返回姓名。',
  外貌:'写成单个角色可复用的造型提示词，明确年龄感、脸型、发型、服装、配色和辨识特征。',
  声音:'写出适合表演的音色、语速与口吻。',
  四视图提示词:'输出同一人物或同一空间 2×2 四格设定图的生成提示词，明确四个视角和一致性。',
  地点:'给出一个明确的场景地点名称。',时段:'仅写一个时间段。',名称:'只给出一个简短的道具名称。',类型:'只写道具类别。',
  图片提示词:'写静帧画面的构图、主体位置、光线与镜头开始姿态。',
  视频提示词:'写这一个镜头内的动作顺序、运镜与收束状态。与起始画面和秒数保持一致。',
  画风:'给出一段统一的视觉风格描述，含材质、色调、光线与构图。'
}
const specialist={剧本:'P17',标题:'P03',简介:'P07',姓名:'W04',性格:'P09',声音:'P11',外貌:'P12',小传:'S07',四视图提示词:'P13',图片提示词:'P28',视频提示词:'P29',对白:'W07',动作:'S13',运镜:'S14'}
function hintFor(target){
  const {field,kind}=target
  if(kind==='整剧'){
    if(target.context.n)return '只写指定集的'+field+'，承接上一集并为下一集留出衔接，遵循全剧主线。'
    if(field==='主线')return '简述全剧的主线、人物关系、转折和结局，保持各集因果一致。'
    return field==='剧名'?'仅给一个短剧名。':'写简洁的全剧故事简介，突出人物目标、冲突和结局方向。'
  }
  if(kind==='模板'){
    if(field==='提示词')return '写一条简短可复用的中文提示词，用 {{参数名}} 标出可替换的输入。不要实际执行这条提示词。'
    return '仅编写这个创作模板中的指定字段，保持通用，不写具体剧本。'
  }
  if(kind==='参数')return '只补充这一个模板参数所需的材料。'
  if(field==='简介')return kind==='剧本'?'写一段全剧简介，交代主角、目标、阻力与主要转折。':'只概括当前一集的推进和悬念，约 100 字。'
  if(field==='提示词')return kind==='场景'?'只写这一个空景的空间结构、环境、时段、光线和陈设，不出现人物。':'生成单件道具的材质、结构、比例、配色和磨损描述，保持易于复现。'
  if(field==='描述')return '简要写明这件道具的特点和剧情用途。'
  return hints[field]||'结合已有资料，只写该字段需要的文字，简洁具体。'
}
function methodFor(target){
  let rule=specialist[target?.field]
  if(target?.field==='提示词')rule=target.kind==='场景'?'P22':'P25'
  if(target?.field==='四视图提示词'&&target.kind==='场景')rule='P22'
  if(target?.kind==='剧本'&&target.field==='简介')rule='P06'
  return getItem(rule)
}
function usefulAssets(onlyUsed=true){
  const data={}
  for(const k of B.kinds){
    const rows=onlyUsed?B.list(book,k):B.list(book,k,true)
    if(rows.length)data[k]=rows.map(x=>{
      if(!onlyUsed)return {编号:x.编号,名称:B.named(k,x)}
      const {四视图提示词,...fields}=x
      return Object.fromEntries(Object.entries(fields).filter(([,v])=>v!==''&&v!=null))
    })
  }
  return data
}
function requestMaterial(w){
  const t=w.target,ep=episodeNow()
  if(t?.kind==='模板')return {编辑中的写法:t.data}
  if(t?.kind==='参数')return {名称:t.title,当前填写:t.data[t.field]}
  if(t?.kind==='整剧')return seriesFieldMaterial(t)
  if(t?.kind==='剧本')return {剧本资料:t.data}
  const info={剧名:draft.剧名,全剧简介:draft.简介,画幅:draft.画幅,画风:draft.画风}
  if(t?.kind==='笔记')return {...info,当前笔记:t.data[t.field]}
  const episode={集号:ep.集号,标题:ep.标题,梗概:ep.简介,正文:ep.剧本}
  const payload={...info,本集:episode}
  if(w.mode==='assets'||w.mode==='episode')payload.公共资产=usefulAssets(false)
  if(w.mode==='episode'||w.mode==='assets'||w.mode==='shots'||t?.kind==='分镜'||t?.kind==='剧集')payload.本集资产=usefulAssets()
  if(t?.aux)payload['正在编辑的'+(labels[t.kind]||t.kind)]=t.data
  if(t?.kind==='分镜')payload.已有分镜数量=ep.分镜.length
  if($('#includeLast')?.checked&&book.active>1){
    const last=draft.剧集[book.active-2]
    payload.上一集=last.简介||last.剧本
  }
  return payload
}
function structuredPlan(mode){
  if(mode==='episode')return [
    '请一次完成当前这一集的文字创作和本集资产清单。只写当前集，不要写其他集、分镜或创作说明。',
    '优先遵循作者的梗概、正文、角色与整剧设定。已有内容需要润色、续写或重写时，以本次要求为准。没有材料时，允许原创一个可独立拍摄的短剧开篇。',
    '标题简短清楚。简介概括冲突、推进与结尾。剧本必须有完整场次、可拍动作和自然对白，避免把提纲当成正文。',
    '输出单个 JSON 对象，严格使用下面的中文字段，不加代码围栏。剧本内的换行按 JSON 转义，所有文字字段均为字符串。',
    '{"标题":"本集标题","简介":"本集梗概","剧本":"本集完整正文","角色":[{"姓名":"人物姓名","戏份":"主角","小传":"","性格":"","外貌":"可复用的服装、发型、面貌等造型提示词","声音":""}],"场景":[{"地点":"场景地点","时段":"日","提示词":"无人空景的空间、陈设、光线"}],"道具":[{"名称":"道具名称","类型":"","描述":"","提示词":"单品外形、材质、颜色"}],"复用":[]}',
    '不要照抄示例占位文字。标题、简介、剧本都必须完整。清单只包含本集真实出现的新人物、场景和关键道具。没有的项目用空数组。',
    '角色必须有姓名和外貌，戏份填主角或配角。每个场景都要有地点、时段和提示词，每件道具要有名称和提示词。',
    '已加入本集的资产直接使用。命中公共资产时，把它的原编号加入复用数组，不要重复新建。新资产不填编号、首集或集号。'
  ].join('\n')
  if(mode==='assets')return [
    '只根据本集已写的剧本文字提取出场人物、场景和道具。返回一个 JSON 对象，不加解释或代码围栏。',
    '使用四个数组键 角色、场景、道具、复用。没有时用空数组。已有本集资产不要重复添加。命中公共资产时只将其编号放入复用数组。',
    '角色字段为姓名、戏份、小传、性格、外貌、声音、四视图提示词。姓名和外貌必填。戏份用主角或配角。外貌可根据文本作可视化建议。',
    '场景字段为地点、时段、提示词、四视图提示词。地点和时段的组合唯一。提示词是无人的单幅空景描述。',
    '道具字段为名称、类型、描述、提示词。单品提示词要包含造型与材质。只选与剧情相关的道具。',
    '不填写编号或首集，未确定的可选字段可留空。'
  ].join('\n')
  return [
    '根据本集剧本和列出的本集资产拆解分镜。只返回一个 JSON 数组，不要额外说明。',
    '每项字段为标题、秒数、场景、角色、道具、景别、运镜、动作、对白、旁白、图片提示词、视频提示词。',
    '场景为一个 S 编号。角色和道具是 C 和 P 编号的数组。只使用已提供的编号，无引用填空数组。',
    '秒数为正整数。图片提示词写开始画面，视频提示词写变化过程，两项和场景都必填。保持原有台词和动作顺序。'
  ].join('\n')
}
function generationText(){
  const w=writing,t=w.target
  const guide=$('#aiMethod')?.value
  const selected=guide?getItem(guide):null
  const material=requestMaterial(w)
  const autoRules=()=>{
    if(w.mode==='episode')return ['S05','S08','S09','S10','W04','W06','W07','W10','S11'].map(getItem)
    if(w.mode==='assets')return ['W04','S11','W10'].map(getItem)
    if(w.mode==='shots')return ['S13','S14','P29'].map(getItem)
    if(t.kind==='模板'||t.kind==='参数')return []
    if(t.kind==='整剧')return (t.context.n?['S05','S10']:['S01','S04']).map(getItem)
    if(t.field==='剧本')return ['S08','S09','W06','W07'].map(getItem)
    if(t.field==='简介')return (t.kind==='剧本'?['S01','S04']:['S05','S10']).map(getItem)
    const bonus={角色:'W04',场景:'S11',道具:'W10',分镜:'S13'}
    return [methodFor(t),getItem(bonus[t.kind])].filter(Boolean)
  }
  const references=selected?[selected]:autoRules()
  const rules=references.map(entry=>[entry.method,entry.check].filter(Boolean).join('\n')).filter(Boolean).join('\n')
  const author=selected?M.compose(selected.prompt||selected.method,work.inputs[selected.id]||{}):''
  const specific=w.mode==='field'?`请为「${t.title}」这一项撰写可直接使用的文字。${hintFor(t)}\n只输出一个版本的字段内容，不加介绍、字段名、备选列表、代码围栏或说明。`:structuredPlan(w.mode)
  const requirements=$('#writerExtra').value.trim()
  const parts=[
    '只处理这里明确要求的这一步。',specific,
    author?'所选写法仅供参考，按本次字段要求输出，未填的参数从本次资料中理解。\n'+author:'',
    '本次资料\n'+pretty(material),
    w.mode==='field'&&t.data[t.field]?'保留现有设定，重新写一版。':'',
    requirements?'我的要求\n'+requirements:''
  ]
  const task={title:w.title,stage:w.title,prompt:parts.filter(Boolean).join('\n\n'),method:rules,check:''}
  return gateway.messages(skillSource,task,{},'',null,p=>p)
}
function assetSuggestions(text){
  const obj=typeof text==='string'?M.decode(text):text
  fail(obj&&typeof obj==='object'&&!Array.isArray(obj),'需要人物、场景和道具的 JSON 对象。')
  const result=[],seen=new Set()
  const addLink=id=>{
    const k=B.kinds.find(k=>draft[k].some(a=>a.编号===id))
    const link=book.links[id]
    fail(k&&link,'引用了未知资产。请重新提取。')
    if(B.inEpisode(book,id)||seen.has(id))return
    fail(link.shared,'不能复用其他集的专属资产。')
    seen.add(id)
    result.push({k,row:draft[k].find(x=>x.编号===id),reuse:true})
  }
  fail(Array.isArray(obj.复用??[]),'复用应为编号数组。')
  for(const id of obj.复用||[])addLink(id)
  const sample=B.clone(book)
  for(const k of B.kinds){
    const candidates=obj[k]??obj[labels[k]]??[]
    fail(Array.isArray(candidates),'资产内容应按类型分组。')
    for(const source of candidates){
      if(typeof source==='string'&&draft[k].some(a=>a.编号===source)){addLink(source);continue}
      fail(source&&typeof source==='object'&&!Array.isArray(source),'资产格式不正确。')
      const item=Object.fromEntries(Object.keys(M.shapes[k]).map(key=>[key,source[key]??M.shapes[k][key]]))
      if(k==='角色'){
        item.姓名=item.姓名||source.角色名||source.名称||''
        item.外貌=item.外貌||source.外貌与造型||source.外貌提示词||source.造型提示词||''
      }else if(k==='场景'){
        item.地点=item.地点||source.名称||source.场景名||''
        item.时段=item.时段||source.时间||''
        item.提示词=item.提示词||source.场景提示词||''
      }else{
        item.名称=item.名称||source.道具名称||''
        item.提示词=item.提示词||source.道具提示词||''
      }
      if(!item[B.titles[k]]&&source.编号){addLink(source.编号);continue}
      item.编号=M.nextCode(sample.work,k)
      if(k!=='角色')item.首集=book.active
      fail(typeof item[B.titles[k]]==='string'&&(k!=='场景'||typeof item.时段==='string'),'请检查资产名称和时段。')
      const name=B.keyFor(k,item)
      const matches=x=>B.keyFor(k,x)===name
      const existing=B.list(book,k).find(matches)||B.list(book,k,true).find(matches)
      if(existing){addLink(existing.编号);continue}
      const previous=k==='场景'?draft[k].find(x=>B.keyFor(k,x)===name):null
      if(previous){
        if(!seen.has(previous.编号)){
          result.push({k,row:previous,reuse:true,promote:true})
          seen.add(previous.编号)
        }
        continue
      }
      if(seen.has(k+name))continue
      seen.add(k+name)
      const validated=B.saveAsset(sample,k,item,false)
      result.push({k,row:validated,reuse:false})
    }
  }
  fail(['角色','人物','场景','道具','复用'].some(k=>Array.isArray(obj[k])),'结果缺少资产数组。')
  return result
}
function shotSuggestions(text){
  const rows=M.stageRows('分镜',M.decode(text),episodeNow().分镜)
  for(const row of rows)B.checkShot(book,row)
  return rows.map(row=>({k:'分镜',row}))
}
function adoptRows(w,rows){
  const sample=B.clone(book)
  for(const item of rows){
    if(item.k==='分镜'){
      B.checkShot(sample,item.row)
      B.current(sample).分镜.push(item.row)
    }else if(item.reuse){
      if(item.promote)B.setShared(sample,item.row.编号,true)
      B.setLink(sample,item.row.编号,sample.active,true)
    }
    else B.saveAsset(sample,item.k,{...item.row,编号:M.nextCode(sample.work,item.k)},false)
  }
  if(w.mode==='episode'){
    fail(w.episode,'请先生成完整的一集。')
    const ep=B.current(sample)
    if(ep.标题||ep.简介||ep.剧本)B.saveTexts(sample)
    B.applyTexts(sample,true,w.episode)
    B.saveTexts(sample)
    activeView='script'
  }
  replaceBook(sample)
  common=false
  phoneAssets=w.mode==='assets'
  if(w.mode==='shots')activeView='boards'
}

function startPageWriter(mode,send=true){
  if(writing||writerPanel.open)return
  dismiss()
  startWriter(mode)
  if(!send)return
  if(!configured())return apiConfig(true)
  return generate()
}
function startWriter(mode,target=null,selected=''){
  if(writing||writerPanel.open)return
  const whole=mode==='episode'
  if(mode!=='field'&&!whole)fail(episodeNow().剧本.trim(),'请先填写本集正文。')
  if(mode==='shots')fail(B.list(book,'场景').length,'请先为本集添加场景。')
  const title=whole?B.label(book.active)+' · 整集创作':mode==='field'?target.title:mode==='assets'?'提取本集资产':'本集分镜'
  const history=whole?book.history[B.versionKey(book,'整集')]:target?.history[target.key]
  const versions=[...(history?.suggestions||[])]
  writing={mode,title,target,source:book,versions,index:0,request:null,choices:[]}
  const current=target?.data[target.field]||''
  const groups=[['个人条目',library.items],['我的收藏',catalog.items.filter(c=>star(c.id))],...kinds.map(k=>[k,catalog.items.filter(c=>c.kind===k&&!star(c.id))])]
  const options=groups.filter(([,items])=>items.length).map(([name,items])=>`<optgroup label="${name}">${items.map(c=>opt(c.id,c.title,selected)).join('')}</optgroup>`).join('')
  const prev=book.active>1&&(whole||target?.kind==='剧集')
  writerPanel.classList.toggle('wholeEpisode',whole)
  writerPanel.innerHTML=`${finishAction('writer','AI · '+title,'ai-close')}
  <div class="dialogBody aiBody">
    <div class="row aiTop"><div class="modelStrip"><span id="writerModel"></span><button id="writerSetup" type="button" class="plain smallBtn" data-action="ot-config">接口配置</button></div>
      ${mode==='field'||whole?`<select aria-label="写法" id="aiMethod">${opt('','自动选用写法',selected)}${options}</select>`:mark(B.label(book.active))}</div>
    <textarea aria-label="生成要求" id="writerExtra" rows="2" placeholder="有什么要求？可留空"></textarea>
    <div class="row contextLine">
      <button type="button" data-action="ai-context" class="plain smallBtn" aria-expanded="false">${icon('file')}查看发送内容</button>
      ${prev?'<label class="checkLine"><input type="checkbox" id="includeLast">参考上集</label>':''}
    </div>
    <pre class="pre sendPreview" id="sendPreview" hidden></pre>
    ${current?`<details class="currentText"><summary>当前内容</summary><p class="pre">${esc(current)}</p></details>`:''}
    <section id="aiOutput" hidden>
      <div class="row outputHead"><b>${mode==='field'||whole?'候选稿':'选择要加入的内容'}</b><div id="versionList" class="viewSwitch"></div></div>
      <textarea id="writerResult" aria-label="候选稿" rows="8" placeholder="正在生成…"></textarea>
      <div id="episodeResult"></div>
      <div id="aiRows"></div>
    </section>
  </div>
  <div id="writerNotice" role="status" class="otInfo"></div>
  <div class="dialogFoot writerFoot"><div class="actions">
    ${btn('ai-stop','停止生成','','line danger','hidden')}
    ${btn('ai-send','AI 生成','spark','primary')}
    ${btn('ai-accept',mode==='field'?'替换':'加入本集','check','primary','hidden')}
  </div></div>`
  writerPanel.showModal()
  chooseVersion(0)
  connStatus()
  if(!$('#writerNotice').textContent&&!configured())setInfo('#writerNotice',vault?'请先解锁密钥。':'请先配置文字模型。')
  else if(!$('#writerNotice').textContent)setInfo('#writerNotice','发送给 '+serviceName()+'，按模型用量计费。')
  $('#writerExtra').focus({preventScroll:true})
}
function chooseVersion(index){
  const w=writing
  if(!w||w.request)return
  w.index=index
  const content=w.versions[index]||''
  const field=$('#writerResult')
  field.value=content
  field.hidden=w.mode!=='field'
  $('#aiRows').replaceChildren()
  w.choices=[]
  w.episode=null
  $('#episodeResult').replaceChildren()
  setInfo('#writerNotice')
  if(content&&w.mode!=='field'){
    try{
      if(w.mode==='episode'){
        w.episode=B.parseEpisode(content,book.active)
        $('#episodeResult').innerHTML=renderDraftText(w.episode)
        w.choices=assetSuggestions(w.episode)
      }else w.choices=w.mode==='assets'?assetSuggestions(content):shotSuggestions(content)
      const list=w.choices.map(({row,k,reuse,promote},i)=>{
        const preview=k==='分镜'?row.动作||row.图片提示词:row.外貌||row.提示词
        return `<label class="resultRow"><input type="checkbox" ${promote?'':'checked'} data-result="${i}"><span>${mark(promote?'转公共后复用':reuse?'公共':labels[k]||'分镜')}<b>${esc(k==='分镜'?row.标题||'镜头 '+(i+1):B.named(k,row))}</b><small>${esc(preview)}</small></span></label>`
      }).join('')
      if(w.episode){
        const counts=B.kinds.map(k=>[labels[k],w.choices.filter(x=>x.k===k).length]).filter(([,n])=>n).map(([label,n])=>label+' '+n)
        const notice=w.choices.some(x=>x.promote)
        $('#aiRows').innerHTML=list?`<details class="previewAssets" ${notice?'open':''}><summary>加入本集 · ${counts.join('　')}</summary>${list}</details>`:''
      }else $('#aiRows').innerHTML=list||'<p class="quiet">没有需要新增的资产。</p>'
    }catch(err){
      if(w.episode){
        w.choices=[]
        setInfo('#writerNotice','本次可保存文稿。资产未加入，请再用「AI 提取本集资产」。'+err.message,'bad')
      }else{
        field.hidden=w.mode==='episode'
        field.readOnly=true
        setInfo('#writerNotice',err.message+' 请重新生成。','bad')
      }
    }
  }
  updateWriterControls()
}
function updateWriterControls(){
  const w=writing
  if(!w)return
  const busy=!!w.request,ready=!!w.versions.length
  $('#writerExtra').disabled=busy
  if($('#aiMethod'))$('#aiMethod').disabled=busy
  if($('#includeLast'))$('#includeLast').disabled=busy
  $('#writerSetup').disabled=busy
  $('#aiOutput').hidden=busy?w.mode==='episode':!ready
  $('#writerResult').readOnly=busy||w.mode!=='field'
  const tabs=$('#versionList')
  tabs.hidden=busy||w.versions.length<2
  tabs.innerHTML=w.versions.map((_,i)=>`<button type="button" data-version="${i}" aria-pressed="${w.index===i}">${['最新','上次','更早'][i]}</button>`).join('')
  const send=$('[data-action="ai-send"]',writerPanel),accept=$('[data-action="ai-accept"]',writerPanel)
  send.hidden=busy
  send.innerHTML=icon('spark')+(configured()?(ready?'AI 再生成':'AI 生成'):(vault?'解锁密钥':'接口配置'))
  send.className=ready?'line':'primary'
  $('[data-action="ai-stop"]',writerPanel).hidden=!busy
  accept.hidden=busy||!ready||(w.mode==='episode'?!w.episode:w.mode!=='field'&&!w.choices.length)
  if(w.mode==='episode'){
    const ep=episodeNow()
    accept.disabled=!w.episode
    accept.innerHTML=icon('save')+(ep.标题||ep.简介||ep.剧本?'替换并保存':'采用并保存')
  }else if(w.mode==='field'){
    accept.disabled=!$('#writerResult').value.trim()
    accept.innerHTML=icon('check')+(w.target.data[w.target.field]?'替换':'采用')
  }else{
    const n=$$('[data-result]:checked',writerPanel).length
    accept.disabled=!n
    accept.innerHTML=icon('check')+'加入本集'+(n?' ('+n+')':'')
  }
  if(!$('#sendPreview').hidden)showSent()
}
function showSent(){
  const message=generationText()
  $('#sendPreview').textContent=message.system+'\n\n'+message.prompt
}
function toggleSent(){
  const el=$('#sendPreview')
  el.hidden=!el.hidden
  $('[data-action="ai-context"]',writerPanel).setAttribute('aria-expanded',String(!el.hidden))
  if(!el.hidden)showSent()
}
function keepVersion(w,value){
  const t=value.trim()
  if(!t)return
  if(w.mode==='field'){
    const f=w.target
    B.remember(f.history,f.key,t)
    w.versions=[...f.history[f.key].suggestions]
    updateBinding(f,false)
    if(!f.aux)persist()
  }else if(w.mode==='episode'){
    const candidate=B.parseEpisode(t,book.active)
    const key=B.versionKey(book,'整集')
    B.remember(book.history,key,JSON.stringify(candidate))
    w.versions=[...book.history[key].suggestions]
    persist()
  }else w.versions=[t,...w.versions.filter(s=>s!==t)].slice(0,3)
}
async function generate(){
  const w=writing
  if(!w||w.request)return
  if(!configured()){apiConfig(w.mode!=='field');return}
  if(w.mode==='field'&&w.versions.length&&w.versions[w.index]!==$('#writerResult').value){
    keepVersion(w,$('#writerResult').value)
    w.index=0
  }
  const {system,prompt}=generationText()
  const ctrl=w.request=new AbortController()
  let timer,timeout=false,partial='',notice='',tone=''
  const renew=()=>{clearTimeout(timer);timer=setTimeout(()=>{timeout=true;ctrl.abort()},180000)}
  renew()
  const whole=w.mode==='episode'
  const field=$('#writerResult')
  field.hidden=whole
  field.value=''
  $('#episodeResult').replaceChildren()
  $('#aiRows').replaceChildren()
  updateWriterControls()
  const progressLabel=whole?'正在生成'+B.label(book.active)+'和本集资产':'正在生成'
  setInfo('#writerNotice',progressLabel+'…','busy')
  try{
    const target={...connection,jsonObject:whole||w.mode==='assets'}
    const result=await gateway.write(target,sessionKey,system,prompt,ctrl.signal,progress=>{
      if(w!==writing||ctrl.signal.aborted)return
      renew()
      partial=progress
      if(whole){
        setInfo('#writerNotice',progressLabel+' · 已接收 '+progress.length.toLocaleString('zh-CN')+' 字符','busy')
        return
      }
      const down=field.scrollHeight-field.scrollTop-field.clientHeight<54
      field.value=progress
      if(down)field.scrollTop=field.scrollHeight
    })
    if(w!==writing||ctrl.signal.aborted)throw new Error('已停止。')
    if(whole&&result.warning)throw new Error(result.warning)
    keepVersion(w,result.text)
    w.index=0
    notice=result.warning
    tone=notice?'bad':'good'
  }catch(e){
    if(w!==writing)return
    if(partial&&w.mode==='field'){keepVersion(w,partial);w.index=0}
    notice=timeout?'等待超时，请稍后再试。':ctrl.signal.aborted?'已停止，已产生的用量可能计费。':e.message
    if(partial&&w.mode==='field')notice+=' 已保留收到的片段。'
    if(whole&&w.versions.length)notice+=' 当前显示上次候选稿。'
    tone='bad'
  }finally{
    clearTimeout(timer)
    if(w===writing){
      w.request=null
      chooseVersion(w.index)
      if(notice)setInfo('#writerNotice',notice,tone)
      if(w.versions.length)$('#aiOutput').scrollIntoView({block:'nearest'})
    }
  }
}
function closeWriter(force=false){
  if(!writing)return
  if(!force&&writing.request&&!confirm('停止本次生成？已发送的请求可能计费。'))return
  if(!force&&writing.mode==='field'&&writing.versions.length&&!writing.request&&writing.versions[writing.index]!==$('#writerResult').value)keepVersion(writing,$('#writerResult').value)
  writing.request?.abort()
  writing=null
  writerPanel.close()
  writerPanel.replaceChildren()
}
function acceptVersion(){
  const w=writing
  if(!w||w.request)return
  fail(w.source===book,'已切换剧本，请重新生成。')
  if(w.mode==='field'){
    const next=$('#writerResult').value.trim()
    fail(next,'候选稿为空。')
    keepVersion(w,next)
    closeWriter(true)
    putText(w.target,next)
  }else{
    const rows=$$('[data-result]:checked',writerPanel).map(el=>w.choices[Number(el.dataset.result)])
    fail(w.mode==='episode'||rows.length,'请选择至少一项。')
    adoptRows(w,rows)
    closeWriter(true)
    draw()
    if(w.mode==='episode')announceEpisodeSave()
    else toast('已加入 '+rows.length+' 项。')
  }
}
writerPanel.addEventListener('cancel',e=>{e.preventDefault();closeWriter()})
writerPanel.addEventListener('input',e=>{
  if(!writing||writing.request)return
  if(e.target.id==='writerResult'||e.target.hasAttribute('data-result'))updateWriterControls()
  else if(!$('#sendPreview').hidden)showSent()
})

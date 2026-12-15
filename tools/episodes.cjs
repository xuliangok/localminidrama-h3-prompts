'use strict'

function createEpisodeBooks(M){
  const {fail,prefixes}=M
  const kinds=Object.keys(prefixes)
  const names={角色:'人物',场景:'场景',道具:'道具'}
  const titles={角色:'姓名',场景:'地点',道具:'名称'}
  const clone=x=>JSON.parse(JSON.stringify(x))
  const has=(s,key)=>Object.prototype.hasOwnProperty.call(s,key)
  const object=x=>!!x&&typeof x==='object'&&!Array.isArray(x)
  const validIndex=(n,total)=>Number.isInteger(n)&&n>=1&&n<=total
  const unique=a=>[...new Set(a)].sort((a,b)=>a-b)
  const named=(kind,row)=>kind==='场景'?[row.地点,row.时段].filter(Boolean).join(' · '):row[titles[kind]]
  function label(n){
    const digits='零一二三四五六七八九'
    if(n>99||n<=0)return '第 '+n+' 集'
    const name=n<10?digits[n]:(n>=20?digits[Math.floor(n/10)]:'')+'十'+(n%10?digits[n%10]:'')
    return '第'+name+'集'
  }
  function addEpisode(book){
    const row=M.blankRow(book.work,'剧集')
    book.work.draft.剧集.push(row)
    book.active=row.集号
    return row
  }
  const rowsOf=(book,k)=>book.work.draft[k]
  const current=book=>rowsOf(book,'剧集')[book.active-1]
  const inEpisode=(book,id,n=book.active)=>book.links[id]?.episodes.includes(n)||false
  const list=(book,k,common=false,n=book.active)=>rowsOf(book,k).filter(r=>common?book.links[r.编号]?.shared:inEpisode(book,r.编号,n))
  function references(book,id,n){
    const eps=rowsOf(book,'剧集')
    return eps.some(ep=>(!n||ep.集号===n)&&ep.分镜.some(s=>s.场景===id||s.角色.includes(id)||s.道具.includes(id)))
  }
  function align(book){
    const eps=rowsOf(book,'剧集')
    const linked={}
    for(const ep of eps)for(const s of ep.分镜){
      for(const id of [s.场景,...s.角色,...s.道具]){
        if(id)(linked[id]??=[]).push(ep.集号)
      }
    }
    for(const k of kinds)for(const asset of rowsOf(book,k)){
      const id=asset.编号
      let link=book.links[id]
      if(!link){
        const first=k!=='角色'&&validIndex(asset.首集,eps.length)?[asset.首集]:[]
        link=book.links[id]={shared:k==='角色'||!first.length,episodes:first}
      }
      link.episodes=unique([...link.episodes,...(linked[id]||[])])
      if(link.episodes.length!==1)link.shared=true
      if(k!=='角色')asset.首集=link.episodes[0]||1
    }
  }
  function load(raw){
    const wrapped=raw?.format==='lmd-episode-book'
    if(wrapped)fail(raw.version===1&&object(raw.links)&&object(raw.history),'不支持的剧本底稿版本。')
    const work=M.loadWork(wrapped?raw.work:raw)
    const book={format:'lmd-episode-book',version:1,work,links:{},history:{},active:1}
    if(!work.draft.剧集.length)addEpisode(book)
    const total=work.draft.剧集.length
    if(wrapped){
      if(validIndex(raw.active,total))book.active=raw.active
      const validAssets=new Set(kinds.flatMap(k=>work.draft[k].map(x=>x.编号)))
      for(const [id,link] of Object.entries(raw.links)){
        fail(validAssets.has(id)&&typeof link?.shared==='boolean'&&Array.isArray(link.episodes)&&link.episodes.every(n=>validIndex(n,total)),'底稿中的分集资产引用无效。')
        book.links[id]={shared:link.shared,episodes:unique(link.episodes)}
      }
      for(const [key,versions] of Object.entries(raw.history)){
        fail(/^(?:book|ep\.\d+|asset\.[CSP]\d+|shot\.\d+\.\d+|note\.\d+):[\u3400-\u9fff]{1,16}$/.test(key)&&object(versions),'底稿中的版本记录无效。')
        const valid=t=>t===undefined||typeof t==='string'
        fail(valid(versions.before)&&Array.isArray(versions.suggestions)&&versions.suggestions.every(v=>typeof v==='string'),'底稿的文字版本无效。')
        book.history[key]={suggestions:versions.suggestions.slice(0,3)}
        if(versions.before!==undefined)book.history[key].before=versions.before
      }
    }
    align(book)
    return book
  }
  function fresh(values={}){
    return load({...M.newWork().draft,...values})
  }
  function setLink(book,id,n,add){
    const link=book.links[id]
    fail(link?.shared&&validIndex(n,book.work.draft.剧集.length),'请先将资产设为公共。')
    if(!add)fail(!references(book,id,n),'本集分镜正在使用，请先解除分镜引用。')
    link.episodes=add?unique([...link.episodes,n]):link.episodes.filter(i=>i!==n)
    align(book)
  }
  function setShared(book,id,shared){
    const link=book.links[id]
    fail(link,'资产已移除。')
    if(!shared){
      fail(link.episodes.every(n=>n===book.active),'其他集也在使用该资产，可先从其他集移除。')
      link.episodes=[book.active]
    }
    link.shared=shared
    align(book)
  }
  function keyFor(k,row){
    return [row[titles[k]],...(k==='场景'?[row.时段]:[])].map(x=>x.trim().toLowerCase()).join('\n')
  }
  function saveAsset(book,k,source,shared,attach=true){
    fail(kinds.includes(k),'不支持的资产类型。')
    const rows=rowsOf(book,k),id=source.编号
    const index=rows.findIndex(a=>a.编号===id)
    const candidate={...M.shapes[k],...source}
    if(k!=='角色')candidate.首集=book.active
    const row=M.stageRows(k,[candidate],rows.filter(x=>x.编号!==id))[0]
    if(k==='场景')fail(!rows.some(x=>x.编号!==id&&keyFor(k,x)===keyFor(k,row)),'已有相同地点和时段，请复用原场景或换一个时段。')
    if(index>=0){
      setShared(book,id,shared)
      rows[index]=row
    }else{
      fail(id===M.nextCode(book.work,k),'编号已变更，请重新添加。')
      rows.push(row)
      book.links[id]={shared,episodes:attach||!shared?[book.active]:[]}
    }
    M.syncCounters(book.work)
    align(book)
    return row
  }
  function forgetHistory(book,prefix){
    for(const key of Object.keys(book.history))if(key.startsWith(prefix+':'))delete book.history[key]
  }
  function removeAsset(book,k,id){
    fail(!references(book,id),'分镜正在使用，请先解除分镜引用。')
    const rows=rowsOf(book,k),idx=rows.findIndex(x=>x.编号===id)
    fail(idx!==-1,'找不到这条资产。')
    rows.splice(idx,1)
    delete book.links[id]
    if(book.series?.approved){
      delete book.series.aliases[id]
      for(const plan of book.series.outline){
        plan.资产=plan.资产.filter(code=>code!==id)
        if(plan.record)delete plan.record.状态[id]
      }
    }
    forgetHistory(book,'asset.'+id)
  }
  function moveHistory(book,pattern,deleted){
    const next={}
    for(const [key,value] of Object.entries(book.history)){
      const result=pattern.exec(key)
      if(!result){next[key]=value;continue}
      const index=Number(result[2])
      if(index!==deleted)next[result[1]+(index>deleted?index-1:index)+result[3]]=value
    }
    book.history=next
  }
  function removeEpisode(book,n){
    const eps=rowsOf(book,'剧集')
    fail(validIndex(n,eps.length)&&eps.length>1,'剧本至少保留一集。')
    eps.splice(n-1,1)
    if(book.series?.approved&&n<=book.series.count){
      const plan=book.series
      plan.outline.splice(n-1,1)
      plan.outline.forEach((item,i)=>item.集号=i+1)
      plan.count=plan.outline.length
      if(!plan.count)delete book.series
    }
    eps.forEach((e,i)=>e.集号=i+1)
    for(const k of kinds)for(const asset of [...rowsOf(book,k)]){
      const id=asset.编号,link=book.links[id]
      if(!link.shared&&link.episodes.includes(n)){
        removeAsset(book,k,id)
        continue
      }
      link.episodes=link.episodes.filter(i=>i!==n).map(i=>i>n?i-1:i)
    }
    moveHistory(book,/^((?:ep|shot)\.)(\d+)([.:].+)$/,n)
    book.active=Math.min(eps.length,book.active>n?book.active-1:book.active)
    align(book)
  }
  function removeShot(book,i){
    const ep=current(book)
    fail(i>=0&&i<ep.分镜.length,'找不到分镜。')
    ep.分镜.splice(i,1)
    moveHistory(book,new RegExp('^(shot\\.'+book.active+'\\.)(\\d+)(:.+)$'),i+1)
  }
  function checkShot(book,row){
    for(const k of kinds){
      const codes=k==='场景'?[row.场景]:row[k]
      for(const id of codes)fail(inEpisode(book,id),'请先把'+names[k]+' '+id+' 加入本集。')
    }
  }
  function remember(history,key,candidate){
    const h=history[key]??={suggestions:[]}
    const value=candidate.trim()
    if(value)h.suggestions=[value,...h.suggestions.filter(x=>x!==value)].slice(0,3)
  }
  function replace(history,key,oldValue,newValue){
    if(oldValue!==newValue){
      const h=history[key]??={suggestions:[]}
      h.before=oldValue
    }
    return newValue
  }
  const textFields=['标题','简介','剧本']
  const versionKey=(book,kind)=>'ep.'+book.active+':'+kind
  const texts=ep=>Object.fromEntries(textFields.map(k=>[k,ep[k]]))
  function parseEpisode(raw,n){
    const obj=typeof raw==='string'?M.decode(raw):raw
    fail(object(obj),'需要一集的 JSON 对象，请重新生成。')
    const ep=object(obj.本集)?obj.本集:obj
    if(ep.集号!==undefined)fail(Number(ep.集号)===n,'返回的集号与当前集不同，未覆盖原稿。')
    const assets=ep.资产||ep.本集资产||obj.资产||obj.本集资产||obj
    fail(object(assets),'请按人物、场景和道具分组返回资产。')
    const result={
      标题:ep.标题??ep.本集标题,
      简介:ep.简介??ep.梗概??ep.本集梗概,
      剧本:ep.剧本??ep.正文??ep.剧本正文
    }
    for(const [key,label] of Object.entries({标题:'标题',简介:'梗概',剧本:'正文'})){
      fail(typeof result[key]==='string'&&result[key].trim(),'缺少本集'+label+'，原稿未改动。请重新生成。')
      result[key]=result[key].trim()
    }
    for(const k of [...kinds,'复用']){
      const value=assets[k]??(k==='角色'?assets.人物:undefined)??ep[k]??(k==='角色'?ep.人物:undefined)??obj[k]??[]
      fail(Array.isArray(value),k+'必须按列表返回，请重新生成。')
      result[k]=value
    }
    return result
  }
  function applyTexts(book,fromAI,source){
    const ep=current(book)
    fail(textFields.every(k=>typeof source[k]==='string'),'这版文稿不完整。')
    for(const k of textFields){
      const key=versionKey(book,k)
      if(fromAI)remember(book.history,key,source[k])
      ep[k]=replace(book.history,key,ep[k],source[k])
    }
  }
  function savedTexts(book){
    const raw=book.history[versionKey(book,'保存稿')]?.suggestions||[]
    const result=[]
    for(const entry of raw){
      try{
        const item=JSON.parse(entry)
        if(object(item)&&typeof item.at==='string'&&Number.isFinite(Date.parse(item.at))&&textFields.every(k=>typeof item[k]==='string'))result.push(item)
      }catch{}
    }
    return result
  }
  function saveTexts(book,at=new Date().toISOString()){
    const ep=current(book)
    const old=savedTexts(book).filter(x=>!textFields.every(k=>ep[k]===x[k]))
    const records=[{at,...texts(ep)},...old].slice(0,3)
    book.history[versionKey(book,'保存稿')]={suggestions:records.map(r=>JSON.stringify(r))}
  }
  function snapshot(book,single=false){
    const data=clone(book.work.draft)
    fail(data.剧名.trim(),'请先填写剧名。')
    for(const ep of single?[current(book)]:data.剧集){
      fail(ep.剧本.trim(),label(ep.集号)+'还没有正文。')
    }
    if(single){
      const one=data.剧集[book.active-1]
      one.集号=1
      data.剧集=[one]
      for(const k of kinds){
        data[k]=data[k].filter(x=>inEpisode(book,x.编号))
        if(k!=='角色')data[k].forEach(row=>row.首集=1)
      }
    }
    return data
  }
  function native(book,single,convertDraft){
    const draft=snapshot(book,single)
    const result=convertDraft(draft)
    if(book.series?.approved){
      const {count,seconds}=book.series
      const targets=result.data.episodes.map((episode,i)=>{
        const number=single?book.active:i+1
        if(number>count)return null
        // LocalMiniDrama stores the episode duration in whole minutes, shot durations in seconds.
        if(!episode.storyboards.length)episode.duration=Math.ceil(seconds/60)
        return seconds
      })
      if(targets.some(Boolean))result.data.drama.metadata.lmd_author_target_seconds=targets
    }
    const indices=predicate=>Object.fromEntries(kinds.map(k=>[M.prefixes[k],draft[k].map((r,i)=>predicate(book.links[r.编号])?i:-1).filter(i=>i!==-1)]))
    // Extra metadata retains the editor's per-episode assignments. Standard references still use the native indices.
    result.data.drama.metadata.lmd_author_assets={
      shared:indices(x=>x.shared),
      episodes:draft.剧集.map(ep=>indices(x=>x.episodes.includes(single?book.active:ep.集号)))
    }
    return result
  }
  return {parseEpisode,applyTexts,savedTexts,saveTexts,versionKey,kinds,names,titles,clone,label,named,current,load,fresh,list,inEpisode,addEpisode,removeEpisode,removeShot,references,setLink,setShared,saveAsset,removeAsset,checkShot,align,remember,replace,snapshot,native,keyFor}
}

module.exports=createEpisodeBooks

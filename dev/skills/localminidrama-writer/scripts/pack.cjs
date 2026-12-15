'use strict';

// BEGIN BROWSER CORE
const ratios=['16:9','9:16','1:1','4:3','3:4','21:9'];
const draftKeys=['剧名','简介','画幅','画风','角色','场景','道具','剧集'];
const types=['角色','场景','道具'];
const motions=new Map(Object.entries({
  固定:'static',固定镜头:'static',推镜:'push',推进:'push',拉镜:'pull',拉远:'pull',横摇:'pan',纵摇:'tilt',
  跟镜:'tracking',跟拍:'tracking',跟随:'tracking',升镜:'crane_up',降镜:'crane_dn',环绕:'orbit',手持:'handheld',
  变焦:'zoom',旋转:'roll',甩镜:'whip_pan',螺旋:'spiral',希区柯克:'hitchcock_zoom',
  子弹时间:'bullet_time',荷兰角:'dutch_angle_move',推轨:'dolly_track',升格环绕:'slowmo_orbit'
}));
const motionNames=new Map();
for(const [label,code] of motions)if(!motionNames.has(code))motionNames.set(code,label);
function check(value, message){ if(!value) throw new Error(message); }
function obj(o,keys,label){
  check(o && typeof o==='object' && !Array.isArray(o),label+' 应为一个 JSON 对象。');
  const bad=Object.keys(o).filter(k=>!keys.includes(k));
  check(!bad.length,label+' 有不支持的字段「'+bad.join('、')+'」，请核对提示词模板。');
  return o;
}
function str(o,key,where,required=false){
  const v=o[key]??'';
  check(typeof v==='string',where+' 的「'+key+'」应为文本。');
  check(!required||v.trim(),where+' 缺少「'+key+'」。');
  return v.trim();
}
function list(val,label){
  if(val==null) return [];
  check(Array.isArray(val),label+' 应使用数组 [ ]。');
  return val;
}
function num(v,name){
  check(Number.isSafeInteger(v)&&v>0,name+' 必须是正整数。');
  return v;
}
function parseDraft(input){
  const t=input.trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,'');
  check(t,'请提供中文 JSON 稿件。');
  let o;
  try {o=JSON.parse(t);}
  catch (e){
    const pos=/position (\d+)/.exec(e.message);
    const loc=pos?'第 '+t.slice(0,Number(pos[1])).split('\n').length+' 行附近的':'';
    throw new Error(loc+' JSON 格式有误。请检查引号、逗号和括号，确认内容没有被截断。');
  }
  check(!o?.drama,'此处需要中文创作稿。原生 project.json 请从 LocalMiniDrama 的项目导入入口使用。');
  return obj(o,draftKeys,'创作稿');
}
function convert(o){
  obj(o,draftKeys,'创作稿');
  const title=str(o,'剧名','创作稿',true);
  const aspect=str(o,'画幅','创作稿',true).replace('：',':');
  check(ratios.includes(aspect),'画幅可选 '+ratios.join('、')+'。');
  const style=str(o,'画风','创作稿');
  const episodes=list(o.剧集,'剧集');
  check(episodes.length,'请至少填写一集剧本。');
  const episodesByNumber=new Map();
  episodes.forEach((ep,i)=>{
    const label='第 '+(i+1)+' 条剧集';
    obj(ep,['集号','标题','剧本','分镜','简介'],label);
    num(ep.集号,label+' 的集号');
    check(!episodesByNumber.has(ep.集号),'第 '+ep.集号+' 集重复，请先合并两份稿件。');
    check(ep.集号===i+1,'剧集需要从 1 连续排列。第 '+(i+1)+' 条的集号是 '+ep.集号+'。');
    episodesByNumber.set(ep.集号,i);
  });
  const warnings=new Set();
  const metadata={aspect_ratio:aspect,video_clip_duration:5,storyboard_include_narration:false,storyboard_universal_omni:false,storyboard_use_first_last_frame:false};
  if(style) metadata.style_prompt_zh=style;
  const drama={title,description:str(o,'简介','创作稿')||null,genre:'drama',style:style?'custom':'realistic',status:'draft',tags:null,metadata};
  const ids={角色:new Map(),场景:new Map(),道具:new Map()};
  function register(item,kind,i,validKeys,prefix){
    const label=kind+'第 '+(i+1)+' 项';
    obj(item,['编号',...validKeys],label);
    const id=str(item,'编号',label,true);
    check(new RegExp('^'+prefix+'[0-9]+$').test(id),label+' 的编号应类似 '+prefix+'01。');
    check(!ids[kind].has(id),kind+'编号 '+id+' 重复。');
    ids[kind].set(id,i);
    return kind+' '+id;
  }
  function epIndex(x,label){
    const n=num(x.首集,label+' 的首集');
    check(episodesByNumber.has(n),label+' 对应的第 '+n+' 集还未添加。');
    return episodesByNumber.get(n);
  }
  const layoutStyle=style?style+'。':'';
  const emptyAsset=()=>({image_file:null,extra_image_files:[]});
  const seenNames=new Set();
  const characters=list(o.角色,'角色').map((c,i)=>{
    const p=register(c,'角色',i,['姓名','戏份','小传','性格','外貌','声音','四视图提示词'],'C');
    const role=str(c,'戏份',p)||'配角';
    check(role==='主角'||role==='配角',p+' 的戏份请填主角或配角。');
    const name=str(c,'姓名',p,true),appearance=str(c,'外貌',p,true);
    if(seenNames.has(name)) warnings.add('角色「'+name+'」同名，请确认是有意区分的造型或角色。');
    seenNames.add(name);
    return {name,role:role==='主角'?'main':'supporting',description:str(c,'小传',p)||null,personality:str(c,'性格',p)||null,appearance,voice_style:str(c,'声音',p)||null,
      polished_prompt:str(c,'四视图提示词',p)||layoutStyle+'同一人的角色设定图，2×2 四格，依次为全身正面、全身侧面、全身背面、面部特写。'+appearance+' 四格保持脸型、发型和服装一致，浅灰背景，无文字、无标号。',...emptyAsset()};
  });
  const places=new Map();
  const scenes=list(o.场景,'场景').map((s,i)=>{
    const p=register(s,'场景',i,['地点','时段','提示词','首集','四视图提示词'],'S');
    const location=str(s,'地点',p,true),time=str(s,'时段',p,true),prompt=str(s,'提示词',p,true);
    const key=location+'|'+time;
    check(!places.has(key),p+' 与 '+places.get(key)+' 的地点和时段相同，导入时会合并。请复用原编号或区分地点、时段。');
    places.set(key,p);
    return {location,time,prompt,polished_prompt:str(s,'四视图提示词',p)||layoutStyle+'同一空间的 2×2 四格无人物场景设定图。'+location+'，'+time+'。'+prompt+' 四格依次为全景、反向全景、左侧视角、右侧视角。保持陈设位置与光向统一，无文字和标号。',episode_index:epIndex(s,p),...emptyAsset()};
  });
  const props=list(o.道具,'道具').map((a,i)=>{
    const p=register(a,'道具',i,['名称','类型','描述','首集','提示词'],'P');
    return {name:str(a,'名称',p,true),type:str(a,'类型',p)||null,description:str(a,'描述',p)||null,prompt:str(a,'提示词',p,true),episode_index:epIndex(a,p),...emptyAsset()};
  });
  const assets={角色:characters,场景:scenes,道具:props};
  function refs(arr,kind,where,epi){
    const used=new Set();
    return list(arr,where+' 的'+kind).map(code=>{
      check(typeof code==='string'&&ids[kind].has(code),where+' 引用了未定义的'+kind+'编号「'+String(code)+'」。');
      check(!used.has(code),where+' 重复引用 '+code+'。');
      used.add(code);
      const idx=ids[kind].get(code);
      check((assets[kind][idx].episode_index??0)<=epi,where+' 引用的 '+code+' 的首集晚于该镜头。');
      return idx;
    });
  }
  let total=0;
  const secondsUsed=new Set();
  const eps=episodes.map((ep,i)=>{
    const tag='第 '+ep.集号+' 集';
    const boards=list(ep.分镜,tag+' 分镜').map((s,j)=>{
      const w=tag+' · 镜头 '+(j+1);
      obj(s,['标题','秒数','场景','角色','道具','景别','运镜','对白','旁白','动作','图片提示词','视频提示词'],w);
      const scene=str(s,'场景',w,true);
      const index=refs([scene],'场景',w,i)[0];
      const image=str(s,'图片提示词',w,true),video=str(s,'视频提示词',w,true);
      const action=str(s,'动作',w)||null;
      const duration=num(s.秒数,w+' 的秒数');
      if(duration>15) warnings.add(w+' 超过 15 秒，实际时长受视频模型限制。');
      if(/@(?:图片|图|image)\s*\d/i.test(image+video))warnings.add(w+' 含图片占位符。本包没有图片，生成前需先补充参考图。');
      secondsUsed.add(duration);
      const motion=str(s,'运镜',w),movement=motions.get(motion)||motion||null;
      if(movement&&!motionNames.has(movement))warnings.add(w+' 的运镜会保留原文，可能无法对应制作页的预设。');
      if(image.length<=10)warnings.add(w+' 图片提示词较短，生成分镜图时可能再次润色。');
      const narration=str(s,'旁白',w)||null;
      if(narration) metadata.storyboard_include_narration=true;
      total++;
      return {storyboard_number:j+1,title:str(s,'标题',w)||'镜头 '+(j+1),description:action||image,location:scenes[index].location,time:scenes[index].time,dialogue:str(s,'对白',w)||null,narration,action,
        shot_type:str(s,'景别',w)||null,movement,image_prompt:image,polished_prompt:image.length>10?image:null,video_prompt:video,duration,segment_index:0,creation_mode:'classic',
        character_indices:refs(s.角色,'角色',w,i),scene_index:index,prop_indices:refs(s.道具,'道具',w,i),
        image_file:null,video_file:null,audio_file:null,narration_audio_file:null,image_generations:[],frame_prompts:[]};
    });
    return {episode_number:ep.集号,title:str(ep,'标题',tag)||tag,description:str(ep,'简介',tag)||null,script_content:str(ep,'剧本',tag,true),duration:Math.ceil(boards.reduce((a,b)=>a+b.duration,0)/60),storyboards:boards};
  });
  if(secondsUsed.size===1){
    const [duration]=secondsUsed;
    if([4,5,8,10,12,15].includes(duration))metadata.video_clip_duration=duration;
  }
  return {data:{version:'1.4',exported_at:new Date().toISOString(),drama,episodes:eps,characters,scenes,props},warnings:[...warnings],total};
}
function mergeDraft(base,more){
  const result={...base};
  for(const k of ['剧名','画幅','画风','简介']) {
    if(more[k]!=null && more[k]!==base[k]) throw new Error('续稿中的「'+k+'」和当前项目不同。请核对或移除续稿中的该字段。');
  }
  check(list(more.剧集,'续稿剧集').length,'请在续稿的「剧集」里填写后续集数。');
  for(const k of [...types,'剧集']) result[k]=[...list(base[k],k),...list(more[k],k)];
  convert(result);
  return result;
}


// UTF-8 filenames, uncompressed ZIP. Used for small text archives only.
const encoder=new TextEncoder()
function zipFiles(entries,when){
  const stamp=new Date(when)
  check(entries.length>0&&entries.length<65535&&Number.isFinite(stamp.valueOf()),'压缩包参数有误。')
  const time=(stamp.getUTCHours()<<11)|(stamp.getUTCMinutes()<<5)|(stamp.getUTCSeconds()>>1)
  const date=((stamp.getUTCFullYear()-1980)<<9)|((stamp.getUTCMonth()+1)<<5)|stamp.getUTCDate()
  const seen=new Set()
  const files=entries.map(([filename,content])=>{
    check(/^[A-Za-z0-9_\u3400-\u4DBF\u4E00-\u9FFF./-]+$/.test(filename)&&filename.split('/').every(x=>x&&x!=='.'&&x!=='..')&&!seen.has(filename),'压缩包文件路径冲突。')
    seen.add(filename)
    const name=encoder.encode(filename),body=encoder.encode(content)
    check(name.length<=0xffff,'压缩包文件名过长。')
    let crc=0xffffffff
    for(const b of body){
      crc^=b
      for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)
    }
    return {name,body,crc:(crc^0xffffffff)>>>0}
  })
  const size=22+files.reduce((n,f)=>n+76+2*f.name.length+f.body.length,0)
  check(size<0xffffffff,'文件过大，请先拆分项目。')
  const bytes=new Uint8Array(size),view=new DataView(bytes.buffer)
  let offset=0
  const u16=v=>{view.setUint16(offset,v,true);offset+=2}
  const u32=v=>{view.setUint32(offset,v,true);offset+=4}
  const put=v=>{bytes.set(v,offset);offset+=v.length}
  function header(f){
    u16(20);u16(0x800);u16(0);u16(time);u16(date);u32(f.crc)
    u32(f.body.length);u32(f.body.length);u16(f.name.length);u16(0)
  }
  for(const f of files){
    f.offset=offset
    u32(0x04034b50);header(f);put(f.name);put(f.body)
  }
  const central=offset
  for(const f of files){
    u32(0x02014b50);u16(20);header(f);u16(0);u16(0);u16(0);u32(0);u32(f.offset);put(f.name)
  }
  const length=offset-central
  u32(0x06054b50);u16(0);u16(0);u16(files.length);u16(files.length);u32(length);u32(central);u16(0)
  check(offset===size,'压缩包长度校验失败。')
  return bytes
}
function projectZip(data){
  return zipFiles([['project.json',JSON.stringify(data,null,2)]],data.exported_at)
}

// END BROWSER CORE

module.exports={parseDraft,convert,projectZip,zipFiles,mergeDraft,ratios}

function cli(){
  const fs=require('node:fs')
  const path=require('node:path')
  const args=process.argv.slice(2)
  const mode=args[0]?.startsWith('--')?args.shift():'pack'
  function read(name){return parseDraft(fs.readFileSync(name,'utf8'))}
  function save(name,bytes,ext){
    check(path.extname(name).toLowerCase()===ext,'输出文件请使用 '+ext+' 扩展名。')
    fs.writeFileSync(name,bytes,{flag:'wx'})
    console.log('已写入 '+name)
  }
  const usage='node pack.cjs 作品.json 作品.zip\nnode pack.cjs --check 作品.json\nnode pack.cjs --merge 已有.json 续稿.json 合并稿.json'
  try{
    if(mode==='--help'){console.log(usage);return}
    const count=new Map([['pack',2],['--check',1],['--merge',3]])
    check(count.get(mode)===args.length,usage)
    let input=read(args[0])
    const initial=convert(input)
    if(mode==='--merge') input=mergeDraft(input,read(args[1]))
    const report=mode==='--merge'?convert(input):initial
    const d=report.data
    for(const warning of report.warnings)console.warn('提醒 '+warning)
    console.log('《'+d.drama.title+'》 '+d.drama.metadata.aspect_ratio+' · '+d.episodes.length+' 集 · '+report.total+' 镜 · '+d.characters.length+' 角色 · '+d.scenes.length+' 场景 · '+d.props.length+' 道具')
    if(mode==='pack')save(args[1],projectZip(d),'.zip')
    if(mode==='--merge')save(args[2],JSON.stringify(input,null,2)+'\n','.json')
  }catch(err){
    console.error(err.code==='EEXIST'?'输出文件已存在，请换一个文件名。':err.message)
    process.exitCode=1
  }
}
if(require.main===module)cli()

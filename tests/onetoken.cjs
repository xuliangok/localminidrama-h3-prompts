'use strict'
const assert=require('node:assert/strict')
const {webcrypto}=require('node:crypto')
const fs=require('node:fs')
const g=require('../tools/onetoken.cjs')()
const model=require('../tools/desk-model.cjs')([])
const catalog=require('../library.json')
const select=id=>catalog.items.find(item=>item.id===id)
const skill=fs.readFileSync(require.resolve('../skills/localminidrama-writer/SKILL.md'),'utf8')
const credential='fixture-only-key'
const localPass='fixture passphrase'
const getSignal=()=>new AbortController().signal
const configurations={
  chat:{model:'gpt-test',path:'/v1/chat/completions'},
  responses:{model:'gpt-test',path:'/v1/responses'},
  messages:{model:'claude-test',path:'/v1/messages'},
  gemini:{model:'gemini-test',path:'/v1beta/models/gemini-test:generateContent'}
}
function configuration(protocol,stream=false){
  return {...configurations[protocol],protocol,stream,limit:512}
}
function stream(frames){
  const bytes=new TextEncoder().encode(frames)
  const body=new ReadableStream({start(controller){
    // Split the data across multibyte characters, blank lines, and event frames.
    for(let i=0;i<bytes.length;i+=3)controller.enqueue(bytes.slice(i,i+3))
    controller.close()
  }})
  return new Response(body,{headers:{'content-type':'text/event-stream; charset=UTF-8'}})
}
const event=x=>'data: '+JSON.stringify(x)+'\r\n\r\n'
const cases={
  chat:{
    json:{choices:[{message:{content:[{type:'text',text:'校验'}]},finish_reason:'stop'}]},
    frames:event({choices:[{delta:{reasoning_content:'忽略'}}]})+event({choices:[{delta:{content:'校'}}]})+event({choices:[{delta:{content:'验'},finish_reason:'stop'}]})+event({choices:[],usage:{}})+'data: [DONE]\n\n'
  },
  responses:{
    json:{status:'completed',output:[{type:'message',content:[{type:'output_text',text:'校验'}]}]},
    frames:'event: response.output_text.delta\n'+event({delta:'校'})+event({type:'response.output_text.delta',delta:'验'})+event({type:'response.completed',response:{output_text:'校验'}})
  },
  messages:{
    json:{content:[{type:'thinking',thinking:'忽略'},{type:'text',text:'校验'}],stop_reason:'end_turn'},
    frames:event({type:'content_block_start',content_block:{type:'text',text:'校'}})+event({type:'content_block_delta',delta:{type:'thinking_delta',thinking:'忽略'}})+event({type:'content_block_delta',delta:{type:'text_delta',text:'验'}})+event({type:'message_stop'})
  },
  gemini:{
    json:{candidates:[{content:{parts:[{text:'忽略',thought:true},{text:'校验'}]},finishReason:'STOP'}]},
    frames:event({candidates:[{content:{parts:[{text:'校'}]}}]})+event({candidates:[{content:{parts:[{text:'验'}]},finishReason:'STOP'}]})
  }
}
async function test(){
  assert.equal(g.base,'https://api.onetoken.love')
  assert.equal(g.keyOf(' Bearer '+credential+' '),credential)
  assert.throws(()=>g.keyOf('two words'))
  assert.throws(()=>g.settings({model:'gpt-image-2',protocol:'chat'}))
  assert.throws(()=>g.settings({model:'bad?url=1',protocol:'chat'}))
  assert.throws(()=>g.settings({model:'test',protocol:'unknown'}))
  assert.throws(()=>g.settings({model:'test',protocol:'gemini'}))
  assert.throws(()=>g.build(configuration('chat'),credential,'提示',credential))
  assert.deepEqual(g.modelChoices({data:[{id:'one'},{id:'one'},null,{type:'video',id:'two'},{id:'gpt-image-2'},{id:'x<script>'}]}),['one'])
  assert.deepEqual(g.modelChoices({models:[{name:'models/gemini-test'}]},'gemini'),['gemini-test'])
  const list=await g.getModels(credential,'chat',getSignal(),async(url,init)=>{
    assert.equal(url,g.base+'/v1/models')
    assert.equal(init.method,'GET')
    assert.equal(init.headers.Authorization,'Bearer '+credential)
    assert.equal(init.body,undefined)
    return Response.json({data:[{id:'one'}]})
  })
  assert.deepEqual(list,['one'])
  const a=g.messages(skill,select('P09'),{人物种子:'只发送已选文字',无关:'不发送'},'检查','',model.compose)
  assert.ok(a.system.includes('已确认的原文')&&a.system.includes(select('P09').check))
  assert.ok(a.prompt.includes('只发送已选文字')&&!a.prompt.includes('不发送'))
  const b=g.messages(skill,{...select('W01'),prompt:''},{},'校验','上一版',model.compose)
  assert.ok(b.system.includes(select('W01').method)&&b.prompt.includes('上一版'))
  for(const protocol of Object.keys(cases)){
    for(const streaming of [false,true]){
      const config=configuration(protocol,streaming)
      const received=[]
      const result=await g.write(config,credential,a.system,a.prompt,getSignal(),v=>received.push(v),async(url,init)=>{
        const path=protocol==='gemini'&&streaming?'/v1beta/models/gemini-test:streamGenerateContent?alt=sse':config.path
        assert.equal(url,g.base+path)
        assert.equal(init.method,'POST')
        assert.equal(init.credentials,'omit')
        assert.equal(init.redirect,'error')
        assert.ok(!init.body.includes(credential))
        const wire=JSON.parse(init.body)
        if(protocol==='messages'){
          assert.equal(init.headers['x-api-key'],credential)
          assert.equal(init.headers['anthropic-version'],'2023-06-01')
          assert.equal(wire.max_tokens,512)
          assert.equal(wire.system,a.system)
        }else assert.equal(init.headers.Authorization,'Bearer '+credential)
        if(protocol==='chat'){
          assert.equal(wire.max_completion_tokens,512)
          assert.deepEqual(wire.messages.map(x=>x.content),[a.system,a.prompt])
        }
        if(protocol==='responses')assert.deepEqual([wire.instructions,wire.input,wire.max_output_tokens],[a.system,a.prompt,512])
        if(protocol==='gemini')assert.deepEqual([wire.systemInstruction.parts[0].text,wire.contents[0].parts[0].text,wire.generationConfig.maxOutputTokens],[a.system,a.prompt,512])
        return streaming?stream(': queued\r\n\r\n'+cases[protocol].frames):Response.json(cases[protocol].json)
      })
      assert.deepEqual(result,{text:'校验',warning:''})
      if(streaming)assert.equal(received.at(-1),'校验')
    }
  }
  const send=mock=>g.write(configuration('chat',true),credential,'指引','请求',getSignal(),()=>{},mock)
  const partial=await send(async()=>stream(event({choices:[{delta:{content:'未完'}}]})))
  assert.ok(partial.warning&&partial.text==='未完')
  const cutoff=await send(async()=>Response.json({choices:[{message:{content:'未完'},finish_reason:'length'}]}))
  assert.ok(cutoff.warning)
  let calls=0
  await assert.rejects(()=>send(async()=>{calls++;return new Response(credential,{status:429})}),e=>e.message.includes('429')&&!e.message.includes(credential))
  assert.equal(calls,1)
  await assert.rejects(()=>send(async()=>stream(event({error:{message:credential}}))),e=>!e.message.includes(credential))
  await assert.rejects(()=>send(async()=>new Response('bad JSON')),/格式/)
  const v=await g.seal(credential,localPass,webcrypto)
  const v2=await g.seal(credential,localPass,webcrypto)
  assert.notEqual(v.data,v2.data)
  assert.ok(!JSON.stringify(v).includes(credential)&&!JSON.stringify(v).includes(localPass))
  assert.equal(await g.unlock(v,localPass,webcrypto),credential)
  await assert.rejects(()=>g.unlock(v,localPass+'!',webcrypto))
  await assert.rejects(()=>g.unlock({...v,iv:v2.iv},localPass,webcrypto))
  console.log('PASS · OneToken 文字协议、流式解析、Skill 范围、错误处理与本机密钥加密（模拟请求）')
}
test().catch(e=>{console.error(e);process.exitCode=1})

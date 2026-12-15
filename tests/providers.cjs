'use strict'
const assert=require('node:assert/strict')
const {webcrypto}=require('node:crypto')
const createGate=require('../tools/onetoken.cjs')
const createPolicy=require('../tools/connect-policy.cjs')
const key='mock-provider-test'
const pass='mock-passphrase'
const api='https://gateway.example.test/proxy/v1'
const one='https://api.onetoken.love/v1'
const ds='https://api.deepseek.com'
const signal=new AbortController().signal
const active=createPolicy(api)
const g=createGate(active)
const builtins=createPolicy()
const bare=createGate(builtins)
const preset=g.defaults('deepseek')
const custom={...g.defaults('custom'),baseUrl:api,model:'fixture'}
const localhost='http://127.0.0.1:9876/v1'
const loop={...custom,baseUrl:localhost}

async function test(){
  assert.deepEqual(Object.keys(g.providers),['onetoken','deepseek','custom'])
  assert.equal(g.settings(preset).model,'deepseek-flash')
  assert.equal(g.endpoint({...preset,baseUrl:api}),ds)
  assert.equal(g.endpoint({...preset,provider:'onetoken',baseUrl:api}),one)
  assert.throws(()=>g.endpoint({...preset,protocol:'messages'}))
  assert.throws(()=>g.endpoint({...custom,provider:'unknown'}))
  assert.equal(g.customUrl(api+'/chat/completions/'),api)
  assert.equal(g.customUrl('https://gateway.example.test'),'https://gateway.example.test/v1')
  assert.equal(g.customUrl('http://localhost:11434/v1/'),'http://localhost:11434/v1')
  assert.equal(g.needsKey(loop),false)
  assert.equal(g.needsKey(custom),true)
  assert.throws(()=>g.build(custom,'','instructions','request'))
  const invalid=[
    '','http://remote.example.test/v1','http://localhost.example.test/v1','http://127.0.0.1.example.test',
    'https://username:pw@host/v1','https://host/v1?token=abc','https://host/v1#fragment',
    'https://host/%23','https://host/v1;connect-src','https://host/a//b','https://*.example.test/v1',
    'file:///C:/test','data:text/plain,hi','https://host/v1/key?x=1','https://host/v1\nhttps://other'
  ]
  for(const bad of invalid){
    assert.throws(()=>g.customUrl(bad))
    assert.equal(createPolicy(bad).directive,builtins.directive)
  }
  assert.equal(active.custom,api)
  assert.ok(!active.directive.includes('*')&&!active.directive.includes('https: '))
  assert.equal(builtins.permits(api+'/models'),false)
  assert.equal(active.permits(api+'/models'),true)
  assert.equal(active.permits(api+'/upload'),false)
  assert.equal(active.permits('https://other.example.test/v1/chat/completions'),false)
  assert.equal(active.permits('https://api.deepseek.com.example.test/models'),false)
  assert.equal(active.permits('https://api.onetoken.love.example.test/v1/models'),false)
  assert.equal(active.permits('https://api.onetoken.love/v1beta/models'),true)
  let blockedCalls=0
  const blocked=async()=>{blockedCalls++;throw Error('unexpected request')}
  await assert.rejects(()=>bare.getModels(key,custom,signal,blocked),/尚未启用/)
  await assert.rejects(()=>bare.write(custom,key,'A','B',signal,()=>{},blocked),/尚未启用/)
  await assert.rejects(()=>g.getModels(key,loop,signal,blocked),/尚未启用/)
  assert.equal(blockedCalls,0)
  for(const [config,root] of [[preset,ds],[custom,api]]){
    const list=await g.getModels(key,config,signal,async(url,init)=>{
      assert.equal(url,root+'/models')
      assert.equal(init.headers.Authorization,'Bearer '+key)
      assert.equal(init.credentials,'omit')
      assert.equal(init.redirect,'error')
      return Response.json({data:[{id:'test-flash'}]})
    })
    assert.deepEqual(list,['test-flash'])
    const created=g.build({...config,jsonObject:true},key,'输出 JSON','正文')
    assert.equal(created.url,root+'/chat/completions')
    assert.equal(created.init.headers.Authorization,'Bearer '+key)
    assert.ok(!created.init.body.includes(key))
    assert.equal(JSON.parse(created.init.body).response_format?.type,root===ds?'json_object':undefined)
    assert.equal(JSON.parse(g.build(config,key,'A','B').init.body).response_format,undefined)
  }
  for(const protocol of ['responses','messages']){
    const req=g.build({...custom,protocol},key,'A','B')
    assert.equal(req.url,api+'/'+protocol)
    if(protocol==='messages')assert.equal(req.init.headers['x-api-key'],key)
  }
  const localGate=createGate(createPolicy(localhost))
  const local=await localGate.write(loop,'','A','B',signal,()=>{},async(url,init)=>{
    assert.equal(url,localhost+'/chat/completions')
    assert.equal(init.headers.Authorization,undefined)
    return Response.json({choices:[{message:{content:'本地文本'}}]})
  })
  assert.equal(local.text,'本地文本')
  const old=await g.seal(key,pass,webcrypto)
  assert.equal(await g.unlock(old,pass,webcrypto,g.scope(g.defaults())),key)
  await assert.rejects(()=>g.unlock(old,pass,webcrypto,g.scope(preset)))
  const sealed=await g.seal(key,pass,webcrypto,g.scope(custom))
  assert.equal(await g.unlock(sealed,pass,webcrypto,g.scope(custom)),key)
  await assert.rejects(()=>g.unlock(sealed,pass,webcrypto,g.scope(preset)))
  await assert.rejects(()=>g.unlock(sealed,pass,webcrypto,g.scope({...custom,baseUrl:api+'/other'})))
  assert.ok(!JSON.stringify(sealed).includes(key))
  console.log('PASS · DeepSeek、限定自定义地址、本机免密、旧密钥兼容和按地址隔离')
}
test().catch(e=>{console.error(e);process.exitCode=1})

'use strict'

// From a URL the author explicitly approved, allow only model lookup and the supported text routes.
function createConnectionPolicy(approved=''){
  const fixed=['https://api.onetoken.love/v1/','https://api.onetoken.love/v1beta/']
  const exact=['https://api.deepseek.com/models','https://api.deepseek.com/chat/completions']
  const key='lmd-author.approved-endpoint.1'
  function validated(input){
    if(typeof input!=='string'||input.length>500)return ''
    if(!/^https?:\/\/[a-z0-9.-]+(?::\d{1,5})?\/[a-z0-9_~./-]+$/i.test(input))return ''
    try{
      const u=new URL(input)
      if(u.href!==input||u.pathname.endsWith('/')||u.pathname.includes('//'))return ''
      if(u.protocol!=='https:'&&!['127.0.0.1','localhost'].includes(u.hostname))return ''
      return u.href
    }catch{return ''}
  }
  const custom=validated(approved)
  if(custom)for(const path of ['/models','/chat/completions','/responses','/messages'])exact.push(custom+path)
  const directive='connect-src '+[...fixed,...exact].join(' ')+';'
  const permits=url=>exact.includes(url)||fixed.some(prefix=>url.startsWith(prefix))
  return Object.freeze({key,custom,validated,directive,permits})
}

module.exports=createConnectionPolicy

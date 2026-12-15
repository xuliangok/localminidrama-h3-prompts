'use strict'
const assert=require('node:assert/strict')
const {ratios,convert}=require('../skills/localminidrama-writer/scripts/pack.cjs')
const M=require('../tools/desk-model.cjs')(ratios)
const B=require('../tools/episodes.cjs')(M)
const S=require('../tools/series.cjs')(M,B)
const spec={简介:'整理书店时发现旧信。',count:3,seconds:90}
const outline={
  剧名:'旧信',主线:'找到写信的人并归还旧信。',
  角色:[{姓名:'顾遥',外貌:'棕色围裙',别名:['小遥']}],
  场景:[{地点:'旧书店',时段:'日',提示词:'日光木架'},{地点:'旧书店',时段:'夜',提示词:'夜色木架'}],
  道具:[{名称:'旧信',提示词:'纸面黄斑'}],
  分集大纲:[1,2,3].map(n=>({集号:n,标题:'标题'+n,梗概:'梗概'+n,人物:['小遥'],场景:['旧书店·'+(n===2?'夜':'日')],道具:['旧信']}))
}
const episode=n=>({
  集号:n,标题:'不能改名',简介:'已完成的事件'+n,复用:['C01','P01'],
  分场:[{秒数:1,正文:'木架前。场次'+n},{秒数:2,正文:'小遥拿起旧信。'}],
  角色:[{姓名:'小遥',外貌:'不应覆盖原貌'}],道具:[{名称:'旧 信',提示词:'不应覆盖原貌'}],
  衔接:{结尾:'停在门前'+n,未解伏笔:'写信者未明',状态:[{编号:'P01',现状:'在顾遥手中'}]}
})
const saved=x=>S.load(JSON.parse(JSON.stringify(x)))
const initial=B.fresh()
for(const invalid of [{简介:' '},{count:0},{count:1.1},{count:501},{seconds:0},{seconds:1.2}]){
  assert.throws(()=>S.start(initial,{...spec,...invalid}))
}
assert.equal(saved(initial).series,undefined)
const base=S.start(initial,spec)
assert.throws(()=>S.outlineBatch(base,{分集大纲:[]}),/数量/)
assert.throws(()=>S.outlineBatch(base,{...outline,分集大纲:[...outline.分集大纲].reverse()}),/序号/)
assert.throws(()=>S.outlineBatch(base,{...outline,道具:[]}))
assert.equal(base.outline.length,0)
initial.series=S.outlineBatch(base,JSON.stringify(outline))
assert.throws(()=>S.episodeRequest(initial,1),/确认/)
assert.equal(S.done(initial),0)
assert.equal(B.current(initial).剧本,'')
initial.series.outline[0].标题='确认标题'
initial.series.outline[1].简介='作者改过的梗概'
const pending=saved(initial)
assert.deepEqual(pending.series,initial.series)
const confirmed=S.confirmPlan(pending)
assert.equal(S.next(confirmed),1)
assert.equal(confirmed.work.draft.剧集.length,3)
assert.equal(confirmed.work.draft.剧集[1].简介,'作者改过的梗概')
assert.deepEqual(confirmed.links.S02.episodes,[2])
assert.deepEqual(confirmed.links.S01.episodes,[1,3])
assert.deepEqual(confirmed.links.C01.episodes,[1,2,3])
assert.throws(()=>S.confirmPlan(confirmed))
assert.throws(()=>S.writeEpisode(confirmed,2,episode(2)),/顺序/)
assert.throws(()=>S.writeEpisode(confirmed,1,episode(2)),/集号/)
assert.throws(()=>S.writeEpisode(confirmed,1,{...episode(1),衔接:{冲突:'位置矛盾'}}),/冲突/)
assert.throws(()=>S.writeEpisode(confirmed,1,{...episode(1),复用:['C99']}),/未登记/)
assert.throws(()=>S.writeEpisode(confirmed,1,{...episode(1),角色:[{编号:'C01',姓名:'陌生人'}]}),/不符/)
assert.equal(S.next(confirmed),1)
const first=saved(S.writeEpisode(confirmed,1,episode(1)))
assert.equal(S.next(first),2)
assert.equal(B.current(first).标题,'确认标题')
assert.match(B.current(first).剧本,/00:00–00:30/)
assert.match(B.current(first).剧本,/00:30–01:30/)
assert.equal(B.savedTexts(first).length,1)
assert.equal(first.work.draft.角色.length,1)
assert.equal(first.work.draft.角色[0].外貌,'棕色围裙')
assert.equal(first.work.draft.道具[0].提示词,'纸面黄斑')
assert.equal(S.context(first,2).最新资产状态.P01,'在顾遥手中')
assert.equal(S.context(first,2).上集收尾.未解伏笔,'写信者未明')
assert.equal(S.context(first,2).上集收尾.正文末段,B.current(first).剧本)
assert.equal(S.context(first,2).已写剧情[0].已发生,'已完成的事件1')
assert.equal(S.context(first,2).本集.梗概,'作者改过的梗概')
const manual=saved(first)
B.current(manual).剧本='作者修改了收尾'
assert.equal(S.context(manual,2).最新资产状态.P01,undefined)
assert.equal(S.context(manual,2).上集收尾.结尾,'作者修改了收尾')
assert.equal(S.context(manual,2).已写剧情[0].已发生,'作者修改了收尾')
assert.throws(()=>S.writeEpisode(first,2,{...episode(1),集号:2}),/重复/)
assert.throws(()=>B.native(first,false,convert),/还没有正文/)
const second=S.writeEpisode(first,2,{...episode(2),道具:[{名称:'信封',提示词:'白色纸质'}],
  衔接:{结尾:'收到信封',状态:[{名称:'信封',现状:'封在抽屉里'},{名称:'小遥',现状:'看过寄信人姓名'}]}})
assert.equal(S.context(saved(second),3).最新资产状态.P02,'封在抽屉里')
assert.equal(S.context(saved(second),3).最新资产状态.C01,'看过寄信人姓名')
assert.equal(S.context(saved(second),3).最新资产状态.P01,'在顾遥手中')
assert.equal(S.context(second,3).本集.是否终集,true)
const whole=saved(S.writeEpisode(second,3,{...episode(3),复用:['P02']}))
assert.equal(S.next(whole),0)
assert.equal(S.done(whole),3)
assert.deepEqual(whole.links.P02.episodes,[2,3])
const result=B.native(whole,false,convert).data
assert.deepEqual(result.episodes.map(ep=>ep.duration),[2,2,2])
assert.deepEqual(result.drama.metadata.lmd_author_target_seconds,[90,90,90])
assert.deepEqual(result.drama.metadata.lmd_author_assets.episodes[1].S,[1])
assert.deepEqual(B.native(whole,true,convert).data.drama.metadata.lmd_author_target_seconds,[90])
assert.equal(JSON.stringify(result).includes('未解伏笔'),false)
assert.equal(S.start(whole,{...spec,useShared:true}).pool.道具.length,2)
assert.deepEqual(S.start(whole,{...spec,useShared:true}).aliases.C01,['小遥'])
assert.equal(S.writeEpisode(confirmed,1,{剧本:'兼容纯正文'}).work.draft.剧集[0].剧本,'【00:00–01:30】\n兼容纯正文')
B.removeEpisode(whole,1)
assert.equal(saved(whole).series.count,2)
assert.equal(whole.series.outline[0].集号,1)

const many=B.fresh()
many.series=S.start(many,{...spec,count:33})
for(const [first,last] of [[1,16],[17,32],[33,33]]){
  assert.deepEqual(S.range(many.series),{first,last})
  assert.deepEqual(S.context(many).本批起止集号,[first,last])
  assert.equal(S.context(many).已定大纲.length,first-1)
  const batch=Array.from({length:last-first+1},(_,i)=>({集号:first+i,标题:'标题'+(first+i),梗概:'梗概'+(first+i)}))
  many.series=S.outlineBatch(saved(many).series,{分集大纲:batch})
}
assert.equal(S.confirmPlan(many).work.draft.剧集.length,33)
console.log('PASS · 大纲分批确认、逐集续写、资产复用、时长、手改衔接与整剧导出')

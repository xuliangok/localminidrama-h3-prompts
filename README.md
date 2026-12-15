# LocalMiniDrama · H3 短剧提示词库

把一个故事拆成能拍的镜头。这里有 **8 个原创项目、10 集短剧、60 组静帧和视频提示词**，覆盖 6 种画幅。每部都附中文创作稿和 LocalMiniDrama 1.4 纯文字项目包。

**[先试一部《散场以后》](projects/last-screening.zip?raw=true)　·　[查看 60 个分镜](cards/README.md)　·　[下载创作 Skill](downloads/localminidrama-writer.zip?raw=true)　·　[离线打包台](index.html)**

> 放映员拔掉了音箱插头。空影院里的掌声，却近了一排。
>
> 在《散场以后》里，试着先静音读画面，再看同一段的声音设计。第一次听是悬念，第二次是线索，最后一次是谢幕。

## 选一个入口

| 我想做什么 | 取哪个文件 | 怎么使用 |
| --- | --- | --- |
| 直接导入拍一部 | 下表任意一个 **项目 ZIP** | 在 LocalMiniDrama 项目列表点「导入项目」，直接选择 ZIP，无需解压 |
| 用 WorkBuddy 或兼容技能的助手写新故事 | [localminidrama-writer.zip](downloads/localminidrama-writer.zip?raw=true) | WorkBuddy 的「技能 → 添加技能 → 上传技能」中选这个包。也可取 [技能目录](skills/localminidrama-writer) 手动安装。[官方说明](https://www.codebuddy.cn/docs/workbuddy/From-Beginner-to-Expert-Guide/Function-Description/Skills-Market) |
| 用豆包或其他对话平台写稿 | [通用创作指令](prompts/authoring.txt) 和 [打包台](index.html) | 把末尾需求换成自己的故事。把 AI 返回的中文 JSON 粘贴到打包台，校验后下载 ZIP |
| 挑一句提示词或一组镜头改写 | [按题材和运镜浏览](cards/README.md) 或 [12 条创作指令](prompts/workshop.md) | 打开单部剧的镜头卡片，用代码块右上角的复制按钮 |

GitHub 的 **Code → Download ZIP** 下载整个代码库。要直接导入短剧，请使用下表的「项目 ZIP」。若点开 ZIP 后进入文件页面，点 **Download raw file** 即可下载。

## 8 部片，8 种拍法

| 片名与分镜 | 看点 | 画幅 | 剧集与目标时长 | 项目 ZIP | 可编辑稿 |
| --- | --- | --- | --- | --- | --- |
| [散场以后](cards/last-screening.md) | 悬疑 · 用三声掌响误导，再揭开真相 | 9:16 | 2 × 30 秒 | [下载](projects/last-screening.zip?raw=true) | [JSON](drafts/last-screening.json) |
| [半碗面](cards/two-bowls.md) | 家庭 · 同一张桌，两次推碗换了主人 | 16:9 | 2 × 30 秒 | [下载](projects/two-bowls.zip?raw=true) | [JSON](drafts/two-bowls.json) |
| [月在碗底](cards/moon-bowl.md) | 古装推理 · 让一轮倒影揭开瓷器的秘密 | 16:9 | 1 × 48 秒 | [下载](projects/moon-bowl.zip?raw=true) | [JSON](drafts/moon-bowl.json) |
| [甲方先坐](cards/cat-pitch.md) | 职场喜剧 · 一只猫如何否决三个方案 | 1:1 | 1 × 30 秒 | [下载](projects/cat-pitch.zip?raw=true) | [JSON](drafts/cat-pitch.json) |
| [失重一分钟](cards/minute-bank.md) | 轻科幻 · 宽银幕两端的人和一艘纸船 | 21:9 | 1 × 60 秒 | [下载](projects/minute-bank.zip?raw=true) | [JSON](drafts/minute-bank.json) |
| [茶里有风](cards/spring-kiln.md) | 茶饮短片 · 把一罐干茶听成山风 | 3:4 | 1 × 30 秒 | [下载](projects/spring-kiln.zip?raw=true) | [JSON](drafts/spring-kiln.json) |
| [口袋里的潮汐](cards/paper-tide.md) | 纸艺奇幻 · 全程无对白，用颜色讲故事 | 4:3 | 1 × 30 秒 | [下载](projects/paper-tide.zip?raw=true) | [JSON](drafts/paper-tide.json) |
| [空椅子的报价](cards/empty-chair.md) | 职场反转 · 一块小木楔决定谁来签字 | 9:16 | 1 × 30 秒 | [下载](projects/empty-chair.zip?raw=true) | [JSON](drafts/empty-chair.json) |

## 写自己的剧

![离线打包台示例，左侧为中文创作稿，右侧可查看剧本和分镜](workbench.png)

**直接在浏览器中使用**　打开 [index.html 文件页](index.html)，点右上方的下载按钮保存文件，再用浏览器打开。这个单文件内置了全部案例，无需安装程序、登录账号或配置密钥。可按台词、题材、运镜和画幅筛选，展开分镜复制提示词，或改完直接打包。关闭前点「保存稿件」保留中文 JSON。

**让 Skill 创作**　安装后，可以给助手这样的需求。

```text
用 localminidrama-writer 把“每天提前一站下车的人，今天坐到了终点”写成两集竖屏短剧。
每集 30 秒，每镜 5 秒。首集让观众误解一件行李，下一集换个角度解释它。
只用两名成年演员、一节车厢。每镜给出起始画面、分段运动、现场声和短对白。
保留中文创作稿，检查角色与道具的跨集引用，生成 LocalMiniDrama 可导入的 ZIP。
```

Skill 的打包脚本需要 Node.js 18 或更新版本。无法执行脚本的助手可仅输出中文稿，交给离线打包台。长剧可先定大纲，再用「追加分集」合并稿件，确认后一次导入。需要精确控制格式时，参考 [字段说明](skills/localminidrama-writer/references/draft.md) 和 [镜头节奏示例](skills/localminidrama-writer/references/directing.md)。

## 导入后怎样制作

1. 在角色、场景、道具页检查设定。导入的是脚本和提示词，包内没有图片、视频、音色或历史任务。
2. 先生成并选好人物与场景的参考图。图生视频时尽量使用同画幅首帧。按分镜查看动作落点、说话人和道具位置。
3. 在项目里选择实际可用的图片、视频模型和视频清晰度。先试拍一个镜头。时间段、运镜、对白和声音是创作目标，具体成片取决于模型与工作流。
4. 再次导入同名 ZIP 会建立另一个项目。打包台的「追加分集」只合并本地中文稿，不会覆盖已制作的项目。当前导入器会合并地点和时段相同的场景，场景单图专用润色字段也可能需要在导入后补充。

## 开发与验证

```sh
# Node.js 18+，无第三方包。把一份中文稿打包到新的文件
node skills/localminidrama-writer/scripts/pack.cjs --check drafts/last-screening.json
node skills/localminidrama-writer/scripts/pack.cjs drafts/last-screening.json my-story.zip

# 修改中文稿或目录后重建，再检查产物
node tools/build.cjs
node tools/build.cjs --check
python -X utf8 tests/verify.py
```

Python 检查使用 3.9+ 标准库。新增案例时，在 [drafts](drafts) 增加原创中文稿，在 [library.json](library.json) 填写题材、写法和标签，再构建并测试。请只提交可以公开分享的内容，避免上传私人项目、媒体、密钥或个人路径。

首版 8 个包已用 LocalMiniDrama 1.4 格式的实际导入器和导出器在独立内存数据库中往返核对，含 15 个角色、10 个场景、20 个道具及 60 个分镜。该验证覆盖文本、画幅和关联，未逐镜渲染视频。此仓库为社区制作，与模型及平台官方无隶属关系。

## 参考与使用范围

- 编剧方法参考飞书文档《短剧编剧技巧》（AIGC视频制作）。本库将角色选择、情绪推进与线索回收写成独立练习和故事。
- 镜头分类与案例导航参考 [xianyu110/awesome-minimax-h3-prompts](https://github.com/xianyu110/awesome-minimax-h3-prompts)。本库未打包该库的作者原文、反推文本、截图或视频。
- 欢迎下载、导入并在自己的项目中改写这些原创文字示例。外部参考内容仍归各自权利人，请自行确认使用的素材和模型许可。

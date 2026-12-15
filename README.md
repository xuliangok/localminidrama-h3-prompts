# 我的剧本 · LocalMiniDrama

**[下载离线编辑器](downloads/writing-desk.zip?raw=true)**　·　[64 条写作与编剧技巧](downloads/handbook.md)　·　[下载通用 Skill](downloads/localminidrama-writer.zip?raw=true)

解压后双击 `index.html`。左侧选剧本和集数，中间写本集，右侧管理人物、场景和道具。手写、保存和导出都能离线完成。

![按集创作，生成和保存当前集](workbench.png)

## 做完一集

1. **新建剧本**，填剧名和全剧简介。画幅默认 9:16。
2. **接口配置**，选择服务，填密钥和文字型号。手写可跳过。
3. **AI 生成本集**，一次生成标题、梗概、正文和资产。可以先写一句梗概定方向。想参考上集或指定个人模板，点集名旁的「…」进入整集生成设置。
4. 预览候选稿，展开资产清单，勾选想加入的内容。点 **采用并保存** 或 **替换并保存** 才会写回。也可单独修改任意字段。
5. 点 **添加一集** 继续写。完成后点 **导出 ZIP**，在 LocalMiniDrama 中导入。集名旁的「…」也能单独导出当前集。

- **保存本集** 把当前剧本保存在本机，并为本集保留最近三份不同的文稿。在「…」查看或恢复标题、梗概和正文。资产与分镜保留当前状态。
- **本集资产** 可从已有正文提取。跨集复用时把卡片设为公共，再到其他集选择「加入本集」。公共卡片的修改会同步到所有引用它的集。
- **分镜** 按需添加。有正文和场景后可直接点「AI 生成分镜」，选好后加入本集。

## 文字接口

| 服务 | 配置方法 |
| --- | --- |
| [OneToken](https://onetoken.love/docs) | 选文字协议，从列表读取型号或填写型号 ID。保留原有的 OneToken 配置。 |
| [DeepSeek](https://api-docs.deepseek.com/zh-cn/) | 填官方 API 密钥，默认使用 `deepseek-flash`。可切换到 `deepseek-v4-pro`、读取型号或手动填写。 |
| 自定义 | 填兼容服务的 Base URL，例如 `https://example.com/v1`。核对并启用地址，刷新后再填密钥、协议和型号。支持 Chat Completions、Responses 和 Messages。 |

本机服务可用 `http://localhost:端口/v1` 或 `http://127.0.0.1:端口/v1`，免密服务可留空密钥。远程自定义接口使用 HTTPS。服务需允许本地网页的跨域请求，无法读取型号列表时可手动填写型号。

AI 按钮会向所选服务发送相关材料，可能产生费用。整集生成默认使用全剧设定、本集文字、本集资产和公共资产名称。仅勾选「参考上集」时附上集梗概或正文。可从本集菜单预览发送内容。各接口分开保管密钥，默认只保留在当前页面，也可用口令加密记住。更换自定义地址需要重新启用和填写密钥。

<details>
<summary>保管剧本与个人写法</summary>

- 浏览器自动保存。更换电脑、移动网页或清除数据前，请下载每本剧本的「保存底稿」和「提示词库」中的个人备份。可从「更多工具」导入。底稿是明文 JSON，包含文稿、候选稿、分集关联和笔记，请妥善保存。
- 在「提示词库」中可收藏、改写、备份或分享个人版 Skill。内置内容来自 [library.json](library.json)。
- 项目 ZIP 根目录仅有 v1.4 的 `project.json`。单集包从第一集重新编号，只带该集使用的资产。接口设置、密钥、备选稿和个人库均不写入项目 ZIP。

</details>

<details>
<summary>维护与验证</summary>

使用 Node.js 18+ 和 Python 3。浏览器测试需安装 Python Playwright 与 Chromium，接口使用模拟回复。

```sh
node tools/build.cjs
python tests/verify.py
python tests/writer_ui.py
python tests/episode_creation.py
```

手册参考飞书《短剧编剧技巧》中的情绪、动作、因果与对白讨论，以及 [awesome-minimax-h3-prompts](https://github.com/xianyu110/awesome-minimax-h3-prompts) 的分类方式。条目与工具围绕 LocalMiniDrama 的前期文字工作重新编写。

</details>

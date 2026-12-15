# 开发与维护

[返回使用说明](../README.md)

根目录的 `剧本创作台.html` 由构建脚本生成。修改本目录的源码后重新打包，避免直接修改生成的网页。

| 路径 | 内容 |
| --- | --- |
| `tools/` | 编辑器、AI 接口、整剧生成及打包脚本 |
| `tests/` | 数据、接口、网页操作与导出测试 |
| [library.json](library.json) | 写作技巧、编剧方法与提示词 |
| [skills/localminidrama-writer/](skills/localminidrama-writer/SKILL.md) | 独立使用的编剧 Skill 和项目打包工具 |
| `downloads/` | 构建生成的离线编辑器、Skill 压缩包及手册 |
| [workbench.png](workbench.png) | 使用说明中的页面截图 |

## 构建与验证

从仓库根目录运行以下命令。构建使用 Node.js 18+，验证使用 Python 3。后三项浏览器测试需要 Python Playwright 和 Chromium，所有模型回复均由测试模拟。

```sh
node dev/tools/build.cjs
python dev/tests/verify.py
python dev/tests/writer_ui.py
python dev/tests/episode_creation.py
python dev/tests/series_ui.py
```

只检查构建产物是否最新时，运行 `node dev/tools/build.cjs --check`。发布前检查待提交文件，个人底稿、导出项目和密钥请保存在仓库外。

手册参考飞书《短剧编剧技巧》中的情绪、动作、因果与对白讨论，以及 [awesome-minimax-h3-prompts](https://github.com/xianyu110/awesome-minimax-h3-prompts) 的分类方式。条目与工具围绕 LocalMiniDrama 的前期文字工作重新编写。

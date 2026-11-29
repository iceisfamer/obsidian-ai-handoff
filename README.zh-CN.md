# AI Handoff · macOS 公开测试版

在 Obsidian 左侧阅读、右侧与 Codex 或 Gemini 对话。直接提问结合文章全文；选中文字自动形成引用卡片；无需复制粘贴，能够连续追问。

**版本：0.5.0｜作者：cybrea｜许可证：MIT**

[下载新版 0.5.0](https://github.com/iceisfamer/obsidian-ai-handoff/releases/tag/0.5.0) · [提交测试反馈](https://github.com/iceisfamer/obsidian-ai-handoff/issues)

## 使用前准备

- macOS、Obsidian **1.15.1 或更新版本**。目前只在 Apple Silicon Mac 上实测；Intel Mac 未验证。本版不支持 Windows、Linux 和手机。
- 自行安装并登录 Codex 或 [Antigravity CLI（agy）](https://antigravity.google/docs/getting-started?tab=cli)，至少选择一个。先确认在客户端中能够正常提问，再连接插件。Gemini 选项连接的是 `agy`，不是旧 `gemini` 可执行文件。
- 需要联网和对应模型的可用账号。插件免费，但 AI 服务可能需要付费套餐、消耗额度，或按客户端已有的 API 配置计费。
- 插件不会安装或更新客户端。它调用本地客户端后端，并不是把桌面聊天窗口嵌入 Obsidian。

## 安装和升级

当前通过安装包手动测试，尚未在社区插件市场上架。

1. 退出 Obsidian，或先停用旧版 AI Handoff。
2. 解压 `ai-handoff-0.5.0-macos.zip`，将其中 `ai-handoff` 文件夹复制到目标笔记库的 `.obsidian/plugins/`。使用自定义配置目录时替换 `.obsidian`。
3. 确认 `main.js`、`manifest.json`、`styles.css` 直接位于 `.obsidian/plugins/ai-handoff/` 内，避免重复嵌套文件夹。
4. 重新打开 Obsidian，在「设置 → 第三方插件」中启用 AI Handoff。
5. 「设置 → AI Handoff」中的客户端路径留空可自动检测，也可以填写完整路径。模型留空沿用客户端默认值。Antigravity 默认模型可能不是 Gemini；需要 Gemini 时，请明确选择账号支持的 Gemini 模型。

升级前备份插件目录，只替换三个运行文件，保留自己的 `data.json` 和 `runtime/`。0.5.0 沿用 0.2.0 的对话数据格式。回退时停用插件并恢复备份。

## 阅读与对话

1. 打开 Markdown 文章，点击左侧「问 AI · 当前文章」图标，或运行「AI Handoff: 打开文章对话」命令。
2. 启动时默认选择 Gemini，也可在右侧切换 Codex，输入问题。第一次发送会提供文章全文。
3. 选中正文中的文字，输入框上方自动出现引用卡片。草稿不变，可以移除引用；选中文字本身不会自动发送。
4. Enter 发送，Shift+Enter 换行。继续在原对话中追问；生成中可点「停止」。
5. 文章和后端各自保留独立对话；历史按钮可以新建对话或恢复旧对话。

## 本地 Skill

在笔记库中创建 `Skills/技能名.md`，输入 `@技能名` 即可调用。支持英文、数字、下划线、短横线和中文名称。每次发送重新读取文件，新增或修改规则不需要重启插件；多个 Skill 按输入顺序加载，同名只加载一次。文件不存在、为空或无法读取时会轻量提示，保留原始标签继续对话。

将安装包的 `examples/Skills/article-translator.md` 复制到笔记库的 `Skills/`。点击输入框上方的「全文精翻」，或发送 `全文翻译这篇文章 @article-translator`。按钮直接发送全文翻译请求，并保留原有未发送草稿和选区。命中规则的消息旁会显示 `Skill: article-translator`。可在「设置 → AI Handoff → Skills 文件夹路径」修改库内相对路径，默认为 `Skills`。

规则以本轮前置指令传入，成功匹配的标签从模型收到的问题中移除。调用 Skill 时会重新发送完整原始 Markdown，包括 YAML 属性和图片链接，不上传图片文件。标签表示规则已加载；长文章仍受模型上下文、输出长度及翻译质量影响，需要核对完整性。Skill 不增加 AI 的笔记修改或工具执行权限。

## 复制、保存和编辑回答

完整回答底部有「复制」「保存到 Obsidian」「保存到 Google 文档」三个按钮，也可以直接选中文字复制。

- 保存到 Obsidian：在原文同目录新建笔记，保留完整 Markdown 和图片路径，打开后可编辑。不会覆盖原文；再次点击会打开已经保存的笔记，保留后续修改。
- 保存到 Google 文档：首次点击进入连接引导。在 Google Cloud 启用 Drive API，创建“桌面应用”OAuth 客户端并下载 JSON；测试模式下将自己的账号加入测试用户。导入配置并在浏览器授权后即可使用。也可从「设置 → AI Handoff → 连接 / 管理 Google」进入。
- Google 导出会转换为可编辑的 Google 文档，保留标题、列表、表格及可读取的配图。不可用或不支持的图片（包括 SVG）保留为文字链接并提示；文件上限 25 MB。再次点击打开已保存文档。

Google 导出是可选功能，需要使用者自行配置 Google Cloud 桌面 OAuth 客户端，安装包不包含共用客户端凭据。详细步骤见 [Google 文档首次连接与排错](GOOGLE_DOCS_SETUP.md)。Google 授权独立于 Gemini 登录和其他应用的云端连接。凭据由 Obsidian SecretStorage 保管，不放入文章或对话记录。Google 测试模式授权可能要求定期重新连接。2026-11-29 已完成真实 Google 导出验收：全文、一张表格、两处配图均保留，编辑、云端保存、授权续期和重复点击复用原文档通过。授权时保持 Obsidian 连接窗口打开，并在 15 分钟内完成；超时需重新导入 JSON 发起新授权，刷新旧报错页无效。

## 发送什么、保存在哪里

**点击发送后，会把完整 Markdown、文章标题、库内相对路径、引用、命中的 Skill 规则和问题交给所选客户端及其配置的模型服务。** 本地调用并不等于离线推理。文章更新后，下一轮重新提供最新全文；正文未变则复用原会话。

对话、引用、草稿、设置和客户端会话 ID 保存在插件的 `data.json`；客户端还会在笔记库外保存登录、配置和会话。笔记库同步及备份可能包含这些记录。插件本身没有遥测，也没有作者运营的中转服务器；外部客户端和服务有各自的数据政策。

插件提供阅读讨论，并可将回答保存为新的可编辑笔记，不覆盖原文。它向客户端传递工具限制，但不构成独立的系统安全沙箱；客户端原有的 hooks、扩展、账号及自定义服务配置仍可能生效。完整说明、服务隐私链接及删除方法见 [PRIVACY.md](PRIVACY.md)。

## 已知边界

- 当前为中文界面；图片、PDF、附件和双链目标不会自动作为输入展开。
- 长文不被插件静默截断，但仍受模型上下文长度限制。
- 同时只生成一条回答。客户端历史被删除后，可能需要新建对话。
- 实机验收覆盖主窗口；弹出窗口、Intel Mac 和第三方主题仍需要更多公开测试。
- 找不到客户端或登录失败时，先在客户端直接验证，再检查插件设置的完整路径。

[测试记录](VALIDATION.md) · [更新日志](CHANGELOG.md) · [MIT 许可证](LICENSE)

# AI Handoff 插件市场提交材料

准备日期：2026-11-29。发布目标：0.5.0 macOS 公开测试版。本文为提交材料，不表示已通过 Obsidian 审核或已上架。

GitHub 检查：[发布检查工作流](https://github.com/iceisfamer/obsidian-ai-handoff/actions/workflows/check.yml)。本版需通过完整检查、公开附件校验和下载后原生载入检查；实际运行证据见发布页及验证记录。

## 可直接填写的信息

| 项目 | 内容 |
| --- | --- |
| GitHub 仓库 | https://github.com/iceisfamer/obsidian-ai-handoff |
| 仓库标识 | iceisfamer/obsidian-ai-handoff |
| 插件 ID | ai-handoff |
| 插件名称 | AI Handoff |
| 作者 | cybrea |
| 版本与标签 | 0.5.0 |
| 最低 Obsidian 版本 | 1.15.1 |
| 平台 | 桌面版；本轮公开测试仅支持 macOS |
| 界面语言 | 中文 |
| 许可证 | MIT |
| 发布页 | https://github.com/iceisfamer/obsidian-ai-handoff/releases/tag/0.5.0 |
| 问题反馈 | https://github.com/iceisfamer/obsidian-ai-handoff/issues |
| 隐私说明 | https://github.com/iceisfamer/obsidian-ai-handoff/blob/main/PRIVACY.md |

英文描述（与 manifest 一致）：

> Discuss notes with Codex or Gemini in a sidebar, with full-note context, selected-text quotes, and follow-up questions on macOS.

中文介绍：

> 在左侧阅读 Obsidian 文章，右侧与本地 Codex 或 Antigravity CLI 连接的模型对话。首次提问自动提供全文，选中文字形成可移除的引用，默认选择 Gemini，支持流式回答、连续追问、本地 @Skill、全文精翻、复制回答和保存到 Obsidian / Google 文档，并按文章和后端保留对话。当前为 macOS 中文公开测试版。

## 已准备的审核依据

- 根目录 README、MIT LICENSE、manifest、可读源码、依赖锁文件、测试和自动构建流程。
- 明确披露需要联网、模型账号、可能产生的账号费用或额度消耗。
- 说明全文、标题、库内相对路径、引用和问题的传输范围，以及本地与外部客户端分别保存的数据。
- 说明插件使用笔记库外的客户端可执行文件与既有登录配置；不打包客户端，不自动安装或升级依赖。
- 保留 `isDesktopOnly: true`，同时在介绍中明确 macOS 支持边界。
- 0.3.0 四字段设置页已有保存、重载、搜索及浅色/深色主题的原生验收；新增 Skill 设置、上下文恢复和导出入口另见 [Skill 验收](SKILLS_VALIDATION.md) 与 [导出验收](EXPORT_VALIDATION.md)。
- 真实 Google 导出已核验正文、表格、两处图片、编辑保存、刷新令牌续期和重复保存复用。
- Google 导出为可选功能，使用者自行配置桌面 OAuth 客户端；无共用凭据。授权仅申请 drive.file，凭据存 Obsidian SecretStorage。
- 发布资产分别提供 main.js、manifest.json、styles.css，另附安装包、源码包和 SHA-256 校验。

## 提交前剩余步骤

1. 在 https://community.obsidian.md 登录作者的 Obsidian 账号，并在账号设置中关联拥有仓库的 GitHub 账号 `iceisfamer`。该账号连接需在社区网站中核实。
2. 将 0.5.0 发布为匹配 manifest 的普通 GitHub Release，标题继续明确 macOS public beta，提供独立运行附件。目录准备不扩大本版平台支持范围。
3. 通过社区网站的 Add plugin 入口提交上述仓库。HEAD 的 manifest 版本与可下载 Release 标签必须一致；提交时再次核对 ID 唯一性。
4. 按自动审核报告修复问题，必要时递增版本并发布新的运行文件。审核通过前不宣传“已上架”。

当前官方说明：[提交插件](https://docs.obsidian.md/Plugins/Releasing/Submit%20your%20plugin)、[发布要求](https://docs.obsidian.md/community-directory/submission-requirements-for-plugins)、[开发者政策](https://docs.obsidian.md/community-directory/developer-policies)。

## 本次预检查

2026-11-29 实时检查公开插件索引，共 11046 条；相同 ID 或名称匹配数为 0。这不代表预留名称，实际提交时仍需平台校验。

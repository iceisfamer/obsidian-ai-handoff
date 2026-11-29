# Google Docs setup / Google 文档首次连接

Google export is optional. Reading, chatting, copying and saving to Obsidian work without it. Each user supplies their own **Desktop app OAuth client**; the release does not distribute a shared Google client or anyone's tokens. Gemini/Antigravity sign-in is separate.

## First connection

1. In [Google Cloud Console](https://console.cloud.google.com/), create or select a project you control. Enable [Google Drive API](https://console.cloud.google.com/apis/library/drive.googleapis.com) in that project.
2. Configure Google Auth Platform branding and audience. For a personal account, use External; if the app remains in Testing, add your Google account under Audience → Test users.
3. Under [Clients](https://console.cloud.google.com/auth/clients), create an OAuth client of type **Desktop app**, then download its JSON. A web-app client, API key or Gemini login file will not work.
4. In Obsidian, open Settings → AI Handoff → **连接 / 管理 Google**. Click **导入配置并连接 Google** and choose that JSON.
5. Keep the Obsidian dialog open. Complete browser sign-in and consent within **15 minutes**. The requested scope is `drive.file`: the specific Drive files you use with this app, not all Drive files. A test app can show an unverified-app notice; check that it is the project you configured before proceeding.
6. Wait for **Google 文档已连接** in Obsidian. Under a completed answer, click **保存到 Google 文档**. After a successful upload the button changes to **打开 Google 文档**. It opens the same saved document on later clicks.

## 中文步骤

1. 在 Google Cloud 创建或选择自己的项目，启用 **Google Drive API**。
2. 在 Google Auth Platform 配置应用信息、支持邮箱和受众；个人账号选择 External。处于 Testing 状态时，在 Audience → Test users 添加自己的 Google 账号。
3. 在 Clients 新建 **Desktop app（桌面应用）**客户端，下载 JSON。请勿选择 Web application，也不能用 API Key 或 Gemini 登录文件代替。
4. 打开 Obsidian「设置 → AI Handoff → 连接 / 管理 Google」，点击「导入配置并连接 Google」，选择刚下载的 JSON。
5. 保持 Obsidian 的连接窗口打开，在 **15 分钟内**完成浏览器登录与授权。权限仅涉及通过这个应用使用的 Drive 文件。测试应用可能显示“尚未验证”；核对应用确实由你配置，再决定是否继续。
6. 看到 Obsidian 提示「Google 文档已连接」后，在完整回答下方点击「保存到 Google 文档」。保存成功后变成「打开 Google 文档」，后续点击会打开同一份文档，不会覆盖你在 Google 文档中的编辑。

## What is exported / 导出内容

The complete answer is converted to a native editable Google Doc, with headings, lists, tables and readable raster images. Local referenced images are read from the vault; remote images are downloaded from their hosts and included in the upload. Unsupported or unavailable images, including SVG, remain links with a completion notice. The export limit is 25 MB. Exporting does not make the document public or share it with anyone else.

导出会上传完整回答及可读取的配图，生成可编辑的 Google 文档。标题、列表、表格保留；图片读取失败或格式不支持时保留链接并提示。文档上限 25 MB，保存操作不会主动公开或分享文档。

## Troubleshooting / 常见问题

| Symptom / 现象 | Action / 处理 |
| --- | --- |
| `127.0.0.1 refused to connect` after consent | The local callback may have expired, or the Obsidian dialog/app was closed. Check Obsidian's message. Start a new connection by importing the JSON again; an old callback URL cannot restart the listener. / 查看 Obsidian 提示；若超时或窗口已关闭，重新导入 JSON 发起授权，不要刷新旧页面。 |
| Google says access is blocked for a test app | Add the signing-in account to that project's test users. / 将实际登录账号加入相同项目的测试用户。 |
| Connection closed / network error | Check that this computer can reach Google services and retry. Browser success alone does not verify the Obsidian app's network route. / 检查网络后重试；浏览器能访问不一定代表 Obsidian 的网络连接正常。 |
| HTTP 403 on saving | Check Drive API is enabled in the client project's account and the requested file permission was granted. Workspace administrators may impose additional restrictions. / 检查项目中 Drive API 已启用、文件权限已允许，以及组织账号限制。 |
| Previously connected, now expired | Use **连接 / 管理 Google → 断开 Google 连接**, then import the JSON and authorize again. / 从管理入口断开本机连接，再重新导入并授权。 |
| Images become links | Check the note-relative file path and supported image format. SVG is not embedded by this version. / 检查相对路径和格式；本版 SVG 保留链接。 |

For External apps in Testing, Google's current policy gives this `drive.file` authorization a refresh token lifetime of **7 days**, so reconnection is expected. Publishing a Google OAuth application is a separate process from publishing this Obsidian plugin; this guide does not publish your Google app. See [Google's refresh-token policy](https://developers.google.com/identity/protocols/oauth2#expiration).

外部应用处于 Testing 时，这种 `drive.file` 授权的刷新令牌按 Google 当前政策 **7 天到期**，届时需重新连接。Google OAuth 应用发布与 Obsidian 插件上架是两个独立流程。

Credentials are kept in Obsidian SecretStorage; saved document URLs are kept with chat history. Do not share the downloaded JSON, tokens, auth codes or private conversations in bug reports. Disconnect removes the local credential; to revoke Google-side access, use [Google Account connections](https://myaccount.google.com/connections). See [Privacy](PRIVACY.md).

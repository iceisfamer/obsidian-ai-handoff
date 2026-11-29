import { App, Modal, Notice, Setting } from 'obsidian';
import { GoogleDocsClient, parseGoogleClient } from './google-docs';

export class GoogleConnectModal extends Modal {
  private connecting=false;
  private succeeded=false;
  constructor(app:App,private client:GoogleDocsClient,private onConnected:()=>void) {super(app);}
  onOpen() {
    const el=this.contentEl;el.empty();
    el.createEl('h2',{text:'连接 Google 文档'});
    el.createEl('p',{text:'首次配置一次，之后可直接保存回答。Gemini 登录和 Google 文档授权相互独立。'});
    if(this.client.connected) {
      el.createEl('p',{text:'已保存 Google 授权。若授权已过期，可断开后重新连接。'});
      new Setting(el).addButton(button=>button.setButtonText('断开 Google 连接').onClick(()=>{this.client.disconnect();new Notice('已移除本机保存的 Google 授权。');this.onOpen();}));
      return;
    }
    const steps=el.createEl('ol');
    const step=steps.createEl('li');step.appendText('在 Google Cloud 创建项目，启用 ');
    step.createEl('a',{text:'Google Drive API',href:'https://console.cloud.google.com/apis/library/drive.googleapis.com',attr:{target:'_blank',rel:'noopener noreferrer'}});
    steps.createEl('li',{text:'配置 Google Auth Platform 的受众；测试模式下将自己的 Google 账号加入测试用户。'});
    const credentials=steps.createEl('li');credentials.appendText('在 ');
    credentials.createEl('a',{text:'Google Auth Platform → 客户端',href:'https://console.cloud.google.com/auth/clients',attr:{target:'_blank',rel:'noopener noreferrer'}});
    credentials.appendText(' 创建“桌面应用”客户端，下载 JSON 文件。');
    steps.createEl('li',{text:'点击下面的按钮导入 JSON，然后在浏览器登录并授权。'});
    el.createEl('p',{text:'仅申请访问本插件创建或经你授权的 Drive 文件。授权信息由 Obsidian 保管，不写入文章或对话记录。'});
    const input=el.createEl('input',{cls:'ai-chat-file-input',attr:{type:'file',accept:'.json,application/json','aria-label':'选择 Google OAuth 客户端 JSON'}});
    const status=el.createEl('p',{attr:{role:'status'}});
    new Setting(el).addButton(button=>button.setButtonText('导入配置并连接 Google').setCta().onClick(()=>input.click()));
    input.onchange=()=>{void(async()=>{
      const file=input.files?.[0];if(!file||this.connecting)return;
      this.connecting=true;input.disabled=true;status.setText('请在 15 分钟内于浏览器完成 Google 授权，并保持此窗口打开…');
      try {
        if(file.size>65536)throw new Error('请选择小于 64 KB 的 OAuth 客户端 JSON 文件。');
        await this.client.connect(parseGoogleClient(await file.text()));
        this.succeeded=true;new Notice('Google 文档已连接。');this.close();this.onConnected();
      }catch(error){status.setText(error instanceof Error?error.message:'Google 连接失败，请重试。');}
      finally{this.connecting=false;input.disabled=false;input.value='';}
    })();};
  }
  onClose(){if(this.connecting&&!this.succeeded)this.client.cancel();}
}

import { createServer } from 'node:http';
import { createHash, randomBytes } from 'node:crypto';
import * as timers from 'node:timers';

export interface GoogleCredentials { clientId: string; clientSecret: string; refreshToken?: string; accessToken?: string; expiresAt?: number }
export interface HttpRequest { url: string; method?: string; headers?: Record<string,string>; body?: string | Uint8Array }
export interface HttpResponse { status: number; json: unknown; headers?: Record<string,string> }
export type HttpTransport = (request: HttpRequest) => Promise<HttpResponse>;
const SCOPE = 'https://www.googleapis.com/auth/drive.file';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const record = (value: unknown): Record<string, unknown> => value && typeof value === 'object' ? value as Record<string, unknown> : {};
export function parseGoogleClient(text: string): GoogleCredentials {
  const installed = record(record(JSON.parse(text)).installed);
  if (typeof installed.client_id !== 'string' || !installed.client_id.endsWith('.apps.googleusercontent.com') || typeof installed.client_secret !== 'string' || !installed.client_secret) throw new Error('请选择 Google Cloud 下载的桌面应用 OAuth 客户端 JSON。');
  return {clientId:installed.client_id,clientSecret:installed.client_secret};
}
export function googleDocUrl(id: string): string {
  if (!/^[A-Za-z0-9_-]+$/.test(id)) throw new Error('Google 返回了无效的文档编号。');
  return `https://docs.google.com/document/d/${id}/edit`;
}
export class GoogleDocsClient {
  private cancelLogin?: () => void;
  private refreshPromise?: Promise<string>;
  private loginGeneration=0;
  private read: () => GoogleCredentials | undefined;
  private write: (value: GoogleCredentials | undefined) => void;
  private http: HttpTransport;
  private open: (url: string) => void;
  constructor(read: () => GoogleCredentials | undefined, write: (value: GoogleCredentials | undefined) => void, http: HttpTransport, open: (url: string) => void) { this.read=read;this.write=write;this.http=http;this.open=open; }
  get connected() { return !!this.read()?.refreshToken; }
  cancel() { this.loginGeneration++; this.cancelLogin?.(); }
  disconnect() { this.cancel(); this.write(undefined); }
  async connect(credentials: GoogleCredentials): Promise<void> {
    this.cancel();const generation=this.loginGeneration;
    const verifier = randomBytes(32).toString('base64url'), state = randomBytes(32).toString('base64url');
    const challenge = createHash('sha256').update(verifier).digest('base64url');
    const result = await new Promise<{code:string; redirect:string}>((resolve,reject) => {
      let redirect = '', settled = false;
      const finish = (error?: Error, code?: string) => {
        if (settled) return; settled=true; timers.clearTimeout(timeout); server.close(); this.cancelLogin=undefined;
        if (error) reject(error); else resolve({code:code!,redirect});
      };
      const server = createServer((req,res) => {
        const url = new URL(req.url ?? '/', 'http://127.0.0.1');
        if (req.method !== 'GET' || url.pathname !== '/callback' || url.searchParams.get('state') !== state) { res.writeHead(400);res.end('Invalid callback');return; }
        const code=url.searchParams.get('code');
        res.writeHead(200,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'});
        res.end(code ? '授权已返回 Obsidian，请返回插件等待连接完成。' : '授权未完成，可返回 Obsidian 重试。');
        finish(code ? undefined : new Error('Google 授权未完成或已取消。'),code ?? undefined);
      });
      const timeout=timers.setTimeout(()=>finish(new Error('Google 登录已超过 15 分钟，请重新导入配置发起授权；旧浏览器页面已失效。')),15*60*1000);
      this.cancelLogin=()=>finish(new Error('已取消 Google 登录。'));
      server.on('error',()=>finish(new Error('无法启动本机授权回调，请重试。')));
      server.listen(0,'127.0.0.1',()=>{
        const address=server.address();if (!address || typeof address==='string') { finish(new Error('无法启动授权回调。'));return; }
        redirect=`http://127.0.0.1:${address.port}/callback`;
        const params=new URLSearchParams({client_id:credentials.clientId,redirect_uri:redirect,response_type:'code',scope:SCOPE,state,code_challenge:challenge,code_challenge_method:'S256',access_type:'offline',prompt:'consent'});
        try {this.open(`https://accounts.google.com/o/oauth2/v2/auth?${params}`);}catch {finish(new Error('无法打开系统浏览器。'));}
      });
    });
    const token=await this.token({client_id:credentials.clientId,client_secret:credentials.clientSecret,code:result.code,code_verifier:verifier,redirect_uri:result.redirect,grant_type:'authorization_code'});
    if (typeof token.refresh_token !== 'string' || !token.refresh_token) throw new Error('Google 未返回长期授权，请重新连接并同意授权。');
    if(generation!==this.loginGeneration)throw new Error('Google 登录已取消。');
    this.write({...credentials,refreshToken:token.refresh_token,accessToken:token.access_token as string,expiresAt:Date.now()+Number(token.expires_in ?? 3600)*1000});
  }
  private async token(params: Record<string,string>) {
    const response=await this.http({url:TOKEN_URL,method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(params).toString()});
    const token=record(response.json);
    if (response.status>=400 || typeof token.access_token!=='string') throw new Error('Google 授权已失效或连接失败，请在插件中重新连接 Google。');
    return token;
  }
  private async accessToken(force=false): Promise<string> {
    const saved=this.read();if (!saved?.refreshToken) throw new Error('请先连接 Google 文档。');
    if (!force && saved.accessToken && (saved.expiresAt ?? 0)>Date.now()+60000) return saved.accessToken;
    if (!this.refreshPromise) this.refreshPromise=(async()=>{
      const token=await this.token({client_id:saved.clientId,client_secret:saved.clientSecret,refresh_token:saved.refreshToken!,grant_type:'refresh_token'});
      // Do not restore credentials if the user disconnected while refreshing.
      if (this.read()?.refreshToken!==saved.refreshToken) throw new Error('Google 连接已更改，请重试。');
      const next={...saved,accessToken:token.access_token as string,expiresAt:Date.now()+Number(token.expires_in ?? 3600)*1000};this.write(next);return next.accessToken;
    })().finally(()=>{this.refreshPromise=undefined;});
    return this.refreshPromise;
  }
  private async request(request: HttpRequest): Promise<HttpResponse> {
    for (let attempt=0;attempt<2;attempt++) {
      const token=await this.accessToken(attempt===1);
      const response=await this.http({...request,headers:{...request.headers,Authorization:`Bearer ${token}`}});
      if (response.status===401 && attempt===0) continue;
      if (response.status>=400) throw new Error(`Google 文档保存失败（HTTP ${response.status}）。请检查授权、网络及 Drive API 是否已启用。`);
      return response;
    }
    throw new Error('Google 授权失效，请重新连接。');
  }
  async save(title: string, content: Uint8Array, exportKey: string): Promise<string> {
    if (!/^[A-Za-z0-9_-]+$/.test(exportKey)) throw new Error('无效的导出编号。');
    const query=new URLSearchParams({q:`trashed = false and appProperties has { key='aiHandoffExport' and value='${exportKey}' }`,fields:'files(id,mimeType)',pageSize:'1'});
    const found=record((await this.request({url:`https://www.googleapis.com/drive/v3/files?${query}`})).json);
    const existing=Array.isArray(found.files)?record(found.files[0]):{};
    if (typeof existing.id==='string' && existing.mimeType==='application/vnd.google-apps.document') return googleDocUrl(existing.id);
    if(content.byteLength>25*1024*1024)throw new Error('文档超过 25 MB，请先保存到 Obsidian 后缩减附件再导出。');
    const metadata={name:title,mimeType:'application/vnd.google-apps.document',appProperties:{aiHandoffExport:exportKey}};
    const mime='application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    const started=await this.request({url:'https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,mimeType',method:'POST',headers:{'Content-Type':'application/json; charset=UTF-8','X-Upload-Content-Type':mime,'X-Upload-Content-Length':String(content.byteLength)},body:JSON.stringify(metadata)});
    const location=Object.entries(started.headers??{}).find(([key])=>key.toLowerCase()==='location')?.[1];
    if(!location || !/^https:\/\/www\.googleapis\.com\/upload\/drive\/v3\/files\?/.test(location))throw new Error('Google 未返回有效的上传地址，请重试。');
    const created=record((await this.request({url:location,method:'PUT',headers:{'Content-Type':mime},body:content})).json);
    if (typeof created.id!=='string' || created.mimeType!=='application/vnd.google-apps.document') throw new Error('Google 未确认文档创建结果。重试时会先检查已有文档。');
    return googleDocUrl(created.id);
  }
}

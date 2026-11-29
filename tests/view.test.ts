import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Window } from 'happy-dom';
import { makeConversation, selectQuote } from '../src/conversation.ts';
const window = new Window(); (globalThis as any).document = window.document;
const proto = window.HTMLElement.prototype as any;
proto.empty = function() {this.replaceChildren();};
proto.addClass = function(value: string) {this.classList.add(value);};
proto.toggleClass = function(value: string, enabled: boolean) {this.classList.toggle(value,enabled);};
proto.setText = function(value: string) {this.textContent=value;};
proto.createEl = function(tag: string, opts: any = {}) {
 const el = window.document.createElement(tag);
 if (opts.cls) el.className = opts.cls;
 if (opts.text) el.textContent = opts.text;
 if (opts.value) (el as any).value = opts.value;
 for (const [key,value] of Object.entries(opts.attr ?? {})) el.setAttribute(key,String(value));
 this.append(el); return el;
};
proto.createDiv = function(opts: any) {return this.createEl('div',opts);};
proto.createSpan = function(opts: any) {return this.createEl('span',opts);};
const { ChatView } = await import(new URL('../.dev/test/view.mjs', import.meta.url).href);
const setup = async () => {
 const s = makeConversation('codex');
 const plugin: any = {article:{title:'测试文章',path:'test.md',text:'第一阶段7棵，第二阶段加2棵。'}, provider:'codex',session:()=>s,scheduleSave:()=>{},key:()=>'codex:test.md'};
 const view = new ChatView({app:{}},plugin); plugin.refresh=()=>view.refresh();
 view.load(); await view.onOpen(); return {view,s,plugin};
};
test('sidebar mounts without overwriting Obsidian ItemView title and shows full context', async () => {
 const {view}=await setup();
 assert.equal(view.titleEl.textContent,'文章对话');
 assert.ok(view.contentEl.textContent.includes('测试文章'));
 assert.equal(view.contentEl.querySelectorAll('textarea').length,1);
 assert.ok(view.contentEl.textContent.includes('全文上下文'));
 await view.onClose();
});
test('quote renders independently from draft and can be removed without losing draft', async () => {
 const {view,s,plugin}=await setup(); s.draft='这个判断合理吗？';view.refresh();
 selectQuote(s,plugin.article,'第一阶段7棵');view.renderQuote();
 assert.ok(view.contentEl.textContent.includes('本次引用'));
 assert.equal(view.contentEl.querySelector('textarea').value,s.draft);
 view.contentEl.querySelector('[aria-label="移除引用"]').click();
 assert.equal(s.quote,undefined); assert.equal(s.draft,'这个判断合理吗？');
 await view.onClose();
});
test('translation shortcut submits the fixed command while preserving draft and quote', async () => {
 const {view,s,plugin}=await setup(); s.draft='还没写完'; selectQuote(s,plugin.article,'第一阶段'); view.refresh();
 const calls: string[]=[]; plugin.send=async (command: string)=>{calls.push(command);};
 const button=view.contentEl.querySelector('[aria-label="全文精翻"]'); button.click();
 assert.deepEqual(calls,['全文翻译这篇文章 @article-translator']);
 assert.equal(s.draft,'还没写完'); assert.equal(s.quote?.text,'第一阶段');
 plugin.busy=true; view.refresh(); assert.equal(button.disabled,true); button.click(); assert.equal(calls.length,1);
 await view.onClose();
});
test('successful skill names render as text badges and old messages remain compatible', async () => {
 const {view,s}=await setup();
 s.messages.push({id:'1',role:'user',text:'翻译 @article-translator',skills:['article-translator'],at:1});
 s.messages.push({id:'2',role:'assistant',text:'旧消息',at:2,state:'complete'});
 view.refresh();
 assert.equal(view.contentEl.querySelector('.ai-chat-skill-badge').textContent,'Skill: article-translator');
 assert.ok(view.contentEl.textContent.includes('旧消息')); await view.onClose();
});

const contextSetup = async () => {
 const { default: PluginClass } = await import(new URL('../.dev/test/view.mjs', import.meta.url).href);
 const plugin: any = new PluginClass();
 let ViewClass: any;
 const views = new Map<string, any>();
 const state = { active: '', recent: 'note-a', open: ['note-a', 'note-b'] };
 const view = (key: string) => {
  if (!key) return undefined;
  if (!views.has(key)) { const v = new ViewClass(); v.file = { path: key + '.md' }; views.set(key,v); }
  return views.get(key);
 };
 plugin.app = { workspace: {
  getActiveViewOfType: (type: any) => { ViewClass=type; return view(state.active) ?? null; },
  getMostRecentLeaf: () => state.recent ? {view:view(state.recent)} : null,
  getLeavesOfType: () => state.open.map(key=>({view:view(key)})),
 } };
 const attached: string[]=[];
 plugin.attach = async (v: any) => { attached.push(v.file.path); plugin.markdownView=v; plugin.article={path:v.file.path,title:v.file.path,text:'正文'}; };
 plugin.refresh = () => {};
 return {plugin,state,attached,view};
};
test('sidebar-focused startup recovers the most recent article without a click on the editor', async () => {
 const {plugin,attached}=await contextSetup();
 await plugin.syncArticle(); assert.equal(plugin.article.path,'note-a.md'); assert.deepEqual(attached,['note-a.md']);
 await plugin.syncArticle(); assert.equal(attached.length,1); // layout changes must not keep rereading the note
});
test('article focus wins, sidebar focus preserves context, and same-leaf file changes reattach', async () => {
 const {plugin,state,view,attached}=await contextSetup();state.active='note-b';
 await plugin.syncArticle();assert.equal(plugin.article.path,'note-b.md');
 state.active='';state.recent='note-b';await plugin.syncArticle();assert.equal(attached.length,1);
 view('note-b').file={path:'new-note.md'};await plugin.syncArticle(true);assert.equal(plugin.article.path,'new-note.md');
});
test('closed notes clear stale context and no-note startup remains safe', async () => {
 const {plugin,state}=await contextSetup();await plugin.syncArticle();
 state.open=[];state.recent='';await plugin.syncArticle();assert.equal(plugin.article,undefined);assert.equal(plugin.markdownView,undefined);
 await plugin.syncArticle();assert.equal(plugin.article,undefined);
});
test('composer recovers when context arrives and explains a genuinely missing note', async () => {
 const {plugin,view}=await setup();const article=plugin.article;plugin.article=undefined;view.refresh();
 assert.equal(view.contentEl.querySelector('textarea').disabled,true);
 assert.match(view.contentEl.querySelector('.ai-chat-status').textContent,/打开一篇 Markdown/);
 plugin.article=article;view.refresh();
 assert.equal(view.contentEl.querySelector('textarea').disabled,false);
 assert.equal(view.contentEl.querySelector('[aria-label="全文精翻"]').disabled,false);await view.onClose();
});

test('completed answers expose copy and both save actions; incomplete output cannot be exported',async()=>{
 const {plugin,s,view}=await setup();const calls:any[]=[];
 plugin.saveAnswer=async (...args:any[])=>{calls.push(args);};
 s.messages.push({id:'done',role:'assistant',text:'# Complete',at:1,state:'complete'},{id:'partial',role:'assistant',text:'Partial',at:2,state:'stopped'});view.refresh();
 assert.equal(view.contentEl.querySelectorAll('.ai-chat-answer-actions').length,1);
 const buttons=[...view.contentEl.querySelector('.ai-chat-answer-actions').querySelectorAll('button')] as any[];
 assert.deepEqual(buttons.map(b=>b.textContent),['复制','保存到 Obsidian','保存到 Google 文档']);
 buttons[1].click();buttons[2].click();await Promise.resolve();
 assert.equal(calls[0][0].id,'done');assert.equal(calls[0][1],'test.md');assert.equal(calls[0][2],'note');assert.equal(calls[1][2],'google');
 await view.onClose();
});

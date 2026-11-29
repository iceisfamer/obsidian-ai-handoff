import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {answerTitle,noteFilename,createAnswerNote,answerDocx} from '../src/export-document.ts';

test('save keeps exact Markdown in source folder, avoids collisions and retries a creation race',async()=>{
 const content='# 标题\n来源\n\n![photo](images/a.png)\n![[图.png|120]]\n';
 const files=new Map([['Articles/标题.md','ORIGINAL']]);let raced=false;
 const path=await createAnswerNote('Articles/source.md','标题',content,p=>files.has(p),async(p,t)=>{
  if(!raced){raced=true;files.set(p,'OTHER');throw new Error('exists');}files.set(p,t);
 });
 assert.equal(path,'Articles/标题 (3).md');assert.equal(files.get(path),content);assert.equal(files.get('Articles/标题.md'),'ORIGINAL');
 assert.equal(answerTitle(content,'source'),'标题');assert.equal(answerTitle('plain','source'),'source — AI回答');
 assert.ok(!/[\\/:*?"<>|#^[\]]/.test(noteFilename('../标题:/\n测试')));
 await assert.rejects(createAnswerNote('x.md','answer','body',()=>false,async()=>{throw new Error('permission');}),/permission/);
});

test('DOCX preserves ordered text, headings, lists, tables, both image syntaxes and code literals',async()=>{
 const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEElEQVR4nGNwmXkGiBggFAAsagaloHDtpwAAAABJRU5ErkJggg==','base64');
 const source='# 中文标题\n原文：Test；作者：Ada\n\nBefore **bold**.\n\n![A](a.png)\n\n## Details\n- item one\n- item two\n\n> quote here\n\n| Name | Value |\n|---|---|\n| Tree | 7 |\n\n![[b.png|120]]\n\n`![[literal.png]]`\n\n![Missing](missing.png)\n\nThe end.';
 const reads:string[]=[];
 const result=await answerDocx(source,'中文标题',async href=>{reads.push(href);return href==='missing.png'?undefined:{data:png,width:1,height:1,type:'png'};});
 assert.deepEqual(reads,['a.png','b.png','missing.png']);assert.deepEqual(result.warnings,['missing.png']);
 const inspected=spawnSync('python3',['-c',`import sys,zipfile,io,json,xml.etree.ElementTree as E
z=zipfile.ZipFile(io.BytesIO(sys.stdin.buffer.read()));x=z.read('word/document.xml').decode();r=E.fromstring(x);ns={'w':'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
print(json.dumps({'text':'|'.join(t.text or '' for t in r.findall('.//w:t',ns)),'images':x.count('<w:drawing>'),'headings':x.count('Heading'),'tables':len(r.findall('.//w:tbl',ns))},ensure_ascii=False))`],{input:result.data});
 assert.equal(inspected.status,0,inspected.stderr.toString());const doc=JSON.parse(inspected.stdout.toString());
 for(const value of ['中文标题','作者：Ada','bold','item one','item two','quote here','Tree','7','![[literal.png]]','missing.png','The end.'])assert.ok(doc.text.includes(value),value);
 assert.equal(doc.images,2);assert.equal(doc.tables,1);assert.ok(doc.headings>=2);
 assert.ok(doc.text.indexOf('item one')<doc.text.indexOf('item two'));
});

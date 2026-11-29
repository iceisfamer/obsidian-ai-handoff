import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {GoogleDocsClient,parseGoogleClient,type GoogleCredentials,type HttpRequest} from '../src/google-docs.ts';
const credentials={clientId:'test.apps.googleusercontent.com',clientSecret:'fixture-secret'};

test('desktop OAuth validates configuration and uses loopback, state, PKCE and minimum Drive scope',async()=>{
 assert.deepEqual(parseGoogleClient(JSON.stringify({installed:{client_id:credentials.clientId,client_secret:credentials.clientSecret}})),credentials);
 assert.throws(()=>parseGoogleClient('{"web":{}}'),/桌面应用/);
 let saved:GoogleCredentials|undefined;let auth:URL;let callback:Promise<void>|undefined;
 const client=new GoogleDocsClient(()=>saved,v=>{saved=v;},async request=>{
  const body=new URLSearchParams(request.body as string);
  assert.equal(body.get('grant_type'),'authorization_code');assert.equal(body.get('code'),'fixture-code');
  assert.equal(createHash('sha256').update(body.get('code_verifier')!).digest('base64url'),auth.searchParams.get('code_challenge'));
  return {status:200,json:{access_token:'fixture-access',refresh_token:'fixture-refresh',expires_in:3600}};
 },url=>{
  auth=new URL(url);assert.equal(auth.hostname,'accounts.google.com');assert.equal(auth.searchParams.get('scope'),'https://www.googleapis.com/auth/drive.file');
  callback=(async()=>{
   const redirect=auth.searchParams.get('redirect_uri')!;assert.match(redirect,/^http:\/\/127\.0\.0\.1:\d+\/callback$/);
   assert.equal((await fetch(redirect+'?state=wrong&code=fixture-code')).status,400);
   assert.equal((await fetch(redirect+'?state='+auth.searchParams.get('state')+'&code=fixture-code')).status,200);
  })();
 });
 await client.connect(credentials);await callback;assert.equal(saved?.refreshToken,'fixture-refresh');assert.equal(client.connected,true);
 client.disconnect();assert.equal(saved,undefined);
});

test('cancelled OAuth never replaces prior credentials',async()=>{
 let saved:GoogleCredentials|undefined={...credentials,refreshToken:'old'};
 let client:GoogleDocsClient;
 client=new GoogleDocsClient(()=>saved,v=>{saved=v;},async()=>{throw new Error('must not exchange');},()=>{queueMicrotask(()=>client.cancel());});
 await assert.rejects(client.connect(credentials),/取消/);assert.equal(saved?.refreshToken,'old');
});

test('Google export refreshes login, uploads a converted document and reuses export IDs on retry',async()=>{
 let saved:GoogleCredentials|undefined={...credentials,refreshToken:'refresh'};let exists=false;
 const calls:HttpRequest[]=[];
 const client=new GoogleDocsClient(()=>saved,v=>{saved=v;},async req=>{
  calls.push(req);
  if(req.url.endsWith('/token'))return {status:200,json:{access_token:'access',expires_in:3600}};
  assert.equal(req.headers?.Authorization,'Bearer access');
  if(req.method==='POST') {
   const metadata=JSON.parse(req.body as string);assert.equal(metadata.mimeType,'application/vnd.google-apps.document');assert.equal(metadata.appProperties.aiHandoffExport,'message-1');
   return {status:200,json:{},headers:{Location:'https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&upload_id=fixture'}};
  }
  if(req.method==='PUT'){assert.deepEqual([...req.body as Uint8Array],[1,2,3]);exists=true;return {status:200,json:{id:'doc_123',mimeType:'application/vnd.google-apps.document'}};}
  return {status:200,json:{files:exists?[{id:'doc_123',mimeType:'application/vnd.google-apps.document'}]:[]}};
 },()=>{});
 assert.equal(await client.save('title',new Uint8Array([1,2,3]),'message-1'),'https://docs.google.com/document/d/doc_123/edit');
 assert.equal(await client.save('title',new Uint8Array([1,2,3]),'message-1'),'https://docs.google.com/document/d/doc_123/edit');
 assert.equal(calls.filter(c=>c.method==='POST'&&!c.url.endsWith('/token')).length,1);assert.equal(calls.filter(c=>c.method==='PUT').length,1);
});

test('Google failures cannot report a saved document and reject foreign upload endpoints',async()=>{
 const saved={...credentials,refreshToken:'refresh',accessToken:'access',expiresAt:Date.now()+3600000};
 for(const http of [async()=>({status:403,json:{}}),async(req:HttpRequest)=>req.method==='POST'?{status:200,json:{},headers:{location:'https://example.invalid/upload'}}:{status:200,json:{files:[]}}]) {
  const client=new GoogleDocsClient(()=>saved,()=>{},http,()=>{});
  await assert.rejects(client.save('title',new Uint8Array([1]),'message-1'),/HTTP 403|有效的上传地址/);
 }
});

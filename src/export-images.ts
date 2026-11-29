import { App, TFile, requestUrl } from 'obsidian';
import { withNetworkTimeout } from './network';
import type { ExportImage } from './export-document';

export async function loadExportImage(app:App,sourcePath:string,href:string):Promise<ExportImage|undefined> {
  let data:ArrayBuffer;
  if(/^https?:\/\//i.test(href)) {
    const url=new URL(href);
    if(url.username||url.password||url.hostname==='localhost'||url.hostname.endsWith('.local')||/^127\.|^10\.|^192\.168\.|^169\.254\.|^172\.(1[6-9]|2\d|3[01])\.|^\[/.test(url.hostname))return;
    const response=await withNetworkTimeout(requestUrl({url:href,throw:false}),20000);if(response.status!==200)return;data=response.arrayBuffer;
  }else {
    if(/^[a-z][a-z\d+.-]*:/i.test(href))return;
    let path:string;try{path=decodeURIComponent(href.split('#')[0]);}catch{return;}
    const file=app.metadataCache.getFirstLinkpathDest(path,sourcePath);
    if(!(file instanceof TFile)||!['png','jpg','jpeg','gif','bmp','webp','svg'].includes(file.extension.toLowerCase()))return;
    data=await app.vault.readBinary(file);
  }
  if(!data.byteLength||data.byteLength>12*1024*1024)return;
  const bytes=new Uint8Array(data);
  const type=bytes[0]===0x89&&bytes[1]===0x50?'image/png':bytes[0]===0xff&&bytes[1]===0xd8?'image/jpeg':bytes[0]===0x47&&bytes[1]===0x49?'image/gif':bytes[0]===0x42&&bytes[1]===0x4d?'image/bmp':bytes[0]===0x52&&bytes[1]===0x49?'image/webp':undefined;
  // Unknown content (including scripts/SVG) remains an explicit image link in the document.
  if(!type)return;
  const bitmap=await createImageBitmap(new Blob([data],{type}));
  try {
    if(!bitmap.width||!bitmap.height||bitmap.width*bitmap.height>40000000)return;
    const scale=Math.min(1,1600/bitmap.width,2000/bitmap.height);
    const canvas=createEl('canvas');canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);
    const context=canvas.getContext('2d');if(!context)return;context.drawImage(bitmap,0,0,canvas.width,canvas.height);
    const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/png'));if(!blob)return;
    return {data:new Uint8Array(await blob.arrayBuffer()),type:'png',width:canvas.width,height:canvas.height};
  } finally {bitmap.close();}
}

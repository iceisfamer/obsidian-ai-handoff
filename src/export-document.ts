import { Marked, type MarkedToken, type Token, type Tokens } from 'marked';
import { Document, ExternalHyperlink, HeadingLevel, ImageRun, Packer, Paragraph, Table, TableCell, TableRow, TextRun, WidthType, type FileChild, type ParagraphChild } from 'docx';

export function answerTitle(markdown: string, fallback: string): string {
  const heading=markdown.match(/^#\s+(.+)$/m)?.[1];
  return (heading ?? `${fallback} — AI回答`).replace(/[*_`]/g,'').trim() || 'AI回答';
}
export function noteFilename(title: string): string {
  return Array.from(Array.from(title).filter(character=>character.charCodeAt(0)>=32).join('').replace(/[\\/:*?"<>|#^[\]]/g,' ').replace(/\s+/g,' ').replace(/^\.+|[. ]+$/g,'').trim() || 'AI回答').slice(0,60).join('');
}
export async function createAnswerNote(sourcePath: string, title: string, markdown: string, exists: (path:string)=>boolean, create: (path:string,text:string)=>Promise<unknown>): Promise<string> {
  const slash=sourcePath.lastIndexOf('/'),folder=slash<0?'':sourcePath.slice(0,slash+1),base=noteFilename(title);
  for(let i=1;i<=1000;i++) {
    const path=`${folder}${base}${i===1?'':` (${i})`}.md`;
    if(exists(path))continue;
    try {await create(path,markdown);return path;} catch(error) {if(!exists(path))throw error;}
  }
  throw new Error('同名文件过多，请调整文章标题后再保存。');
}
export interface ExportImage { data: Uint8Array; width: number; height: number; type: 'png'|'jpg'|'gif'|'bmp' }
export type ImageLoader=(href:string)=>Promise<ExportImage | undefined>;
const parser=new Marked({extensions:[{
  name:'wiki-image',level:'inline',start:(src:string)=>src.indexOf('![['),
  tokenizer(src:string) {
    const match=/^!\[\[([^\]\n]+)\]\]/.exec(src);if(!match)return;
    const [href,alias]=match[1].split('|');
    return {type:'image',raw:match[0],href,text:alias && !/^\d+(x\d+)?$/.test(alias)?alias:href,title:null,tokens:[]};
  },
}]});
export async function answerDocx(markdown:string,title:string,loadImage:ImageLoader): Promise<{data:Uint8Array;warnings:string[]}> {
  const warnings:string[]=[],cache=new Map<string,Promise<ExportImage|undefined>>();
  type Style={bold?:boolean;italics?:boolean;strike?:boolean;font?:string};
  const text=(value:string,style:Style={})=>new TextRun({text:value,...style});
  async function inline(tokens:Token[],style:Style={}):Promise<ParagraphChild[]> {
    const result:ParagraphChild[]=[];
    for(const raw of tokens) {
      const token=raw as MarkedToken;
      switch(token.type) {
        case 'strong':result.push(...await inline(token.tokens,{...style,bold:true}));break;
        case 'em':result.push(...await inline(token.tokens,{...style,italics:true}));break;
        case 'del':result.push(...await inline(token.tokens,{...style,strike:true}));break;
        case 'br':result.push(new TextRun({break:1}));break;
        case 'codespan':result.push(text(token.text,{...style,font:'Courier New'}));break;
        case 'link': {
          const label=await inline(token.tokens,style);
          result.push(/^https?:\/\/|^mailto:/i.test(token.href)?new ExternalHyperlink({link:token.href,children:label}):text(token.text,style));break;
        }
        case 'image': {
          if(!cache.has(token.href))cache.set(token.href,loadImage(token.href).catch(()=>undefined));
          const image=await cache.get(token.href);
          if(image) {const scale=Math.min(1,580/image.width,760/image.height);result.push(new ImageRun({data:image.data,type:image.type,transformation:{width:Math.round(image.width*scale),height:Math.round(image.height*scale)},altText:{title:token.text,description:token.href,name:token.text}}));}
          else {warnings.push(token.href);result.push(text(`[图片：${token.text || token.href}] ${token.href}`,style));}
          break;
        }
        case 'text':result.push(...(token.tokens?await inline(token.tokens,style):[text(token.text,style)]));break;
        case 'escape':case 'html':result.push(text(token.text,style));break;
        case 'checkbox':result.push(text(token.checked?'☑ ':'☐ ',style));break;
        default:result.push(text(token.raw,style));
      }
    }
    return result;
  }
  async function blocks(tokens:Token[],depth=0):Promise<FileChild[]> {
    const out:FileChild[]=[];
    for(const raw of tokens) {
      const token=raw as MarkedToken;
      switch(token.type) {
        case 'space':case 'def':break;
        case 'heading':out.push(new Paragraph({heading:[HeadingLevel.HEADING_1,HeadingLevel.HEADING_2,HeadingLevel.HEADING_3,HeadingLevel.HEADING_4,HeadingLevel.HEADING_5,HeadingLevel.HEADING_6][token.depth-1],children:await inline(token.tokens)}));break;
        case 'paragraph':case 'text':out.push(new Paragraph({children:await inline(token.tokens??[{type:'text',text:token.text,raw:token.raw}]),indent:depth?{left:depth*360}:undefined,spacing:{after:120}}));break;
        case 'blockquote':out.push(...await blocks(token.tokens,depth+1));break;
        case 'code':for(const line of token.text.split('\n'))out.push(new Paragraph({children:[text(line,{font:'Courier New'})],indent:{left:depth*360}}));break;
        case 'hr':out.push(new Paragraph({children:[text('────────────────')]}));break;
        case 'list': {
          let number=Number(token.start)||1;
          for(const item of token.items) {
            const prefix=item.task?(item.checked?'☑ ':'☐ '):token.ordered?`${number++}. `:'• ';
            const [first,...rest]=item.tokens as MarkedToken[];
            if(first && (first.type==='text'||first.type==='paragraph')) {
              out.push(new Paragraph({children:[text(prefix),...await inline(first.tokens??[{type:'text',text:first.text,raw:first.raw}])],indent:{left:depth*360},spacing:{after:80}}),...await blocks(rest,depth+1));
            } else out.push(new Paragraph({children:[text(prefix)],indent:{left:depth*360}}),...await blocks(item.tokens,depth+1));
          }
          break;
        }
        case 'table': {
          const row=async (cells:Tokens.TableCell[],header=false)=>new TableRow({tableHeader:header,children:await Promise.all(cells.map(async cell=>new TableCell({children:[new Paragraph({children:await inline(cell.tokens,{bold:header})})]})))});
          out.push(new Table({width:{size:100,type:WidthType.PERCENTAGE},rows:[await row(token.header,true),...await Promise.all(token.rows.map(cells=>row(cells)))]}));break;
        }
        default:out.push(new Paragraph({children:[text(token.raw)]}));
      }
    }
    return out;
  }
  const children=await blocks(parser.lexer(markdown));
  const doc=new Document({creator:'AI Handoff',title,sections:[{children}],styles:{default:{document:{run:{font:'Arial',size:22},paragraph:{spacing:{after:120}}}}}});
  return {data:await Packer.toBuffer(doc),warnings:[...new Set(warnings)]};
}

// Turns the hand-designed pages in apps/web/site-src into CMS templates.
// Every visible text becomes an editable field with a stable key (page + hash of the original wording),
// so the admin panel can override any sentence while the markup, classes and design stay byte-identical.
import {readFileSync,writeFileSync,mkdirSync,readdirSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {parse} from 'parse5';

const root=new URL('../apps/web/',import.meta.url);
const pages={home:'index.html',services:'services.html',projects:'projects.html',about:'about.html',careers:'careers.html',contact:'contact.html',legal:'legal.html'};
const SKIP=new Set(['script','style','svg','noscript','template']);
const hasWords=text=>/[\p{L}\p{N}]/u.test(text);
const collapse=text=>text.replace(/\s+/g,' ').trim();
const hash=text=>{let h=0x811c9dc5;for(const ch of text){h^=ch.codePointAt(0);h=Math.imul(h,0x01000193)>>>0}return h.toString(36).padStart(6,'0')};
const attr=(node,name)=>node.attrs?.find(a=>a.name===name)?.value;
const kinds={h1:'Heading',h2:'Heading',h3:'Heading',h4:'Heading',h5:'Heading',h6:'Heading',p:'Paragraph',a:'Link',button:'Button',li:'List item',summary:'Question',td:'Table cell',th:'Table cell',label:'Form label',title:'Page title'};

function textOf(node){
  if(node.nodeName==='#text')return node.value;
  return (node.childNodes??[]).map(child=>SKIP.has(child.nodeName)?'':textOf(child)).join(' ');
}
function find(node,test){
  if(test(node))return node;
  for(const child of node.childNodes??[]){const hit=find(child,test);if(hit)return hit}
}

const fields=[],templates={},defaults={};
const sources={...Object.fromEntries(Object.entries(pages).map(([id,file])=>[id,readFileSync(new URL('site-src/'+file,root),'utf8')]))};
for(const [page,source] of Object.entries(sources)){
  const tree=parse(source,{sourceCodeLocationInfo:true});
  const edits=[];
  const seen=new Map();
  let sectionNumber=0,order=0;
  function register(owner,text,raw,start,end,kind,area,mode,alt=''){
    const scope=owner==='global'?'global':page;
    const base=scope+'-'+hash(text);
    let key=base;
    if(scope!=='global'){const count=seen.get(base)??0;seen.set(base,count+1);if(count)key=base+'-'+count}
    if(!fields.some(f=>f.key===key))fields.push({key,page:scope,area,kind,text,order:order++,long:text.length>90,...(kind==='Image'?{alt}:{})});
    if(!defaults[key])defaults[key]=raw;
    edits.push({start,end,token:(mode==='attr'?'{{cmsa:':mode==='img'?'{{cmsi:':'{{cms:')+key+'}}'});
  }
  function walk(node,ctx){
    const name=node.nodeName;
    if(SKIP.has(name)||attr(node,'data-cms-skip')!==undefined||attr(node,'data-cms-roles')!==undefined)return;
    let next=ctx;
    if(name==='header'||name==='nav'&&!ctx.section)next={...ctx,owner:'global',area:'Header & menu'};
    if(name==='footer')next={...ctx,owner:'global',area:'Footer'};
    if(attr(node,'id')==='top-banner')next={...ctx,owner:'global',area:'Announcement bar'};
    if(name==='section'){
      sectionNumber++;
      const heading=find(node,n=>/^h[12]$/.test(n.nodeName));
      const label=heading?collapse(textOf(heading)):'';
      next={...ctx,section:true,area:sectionNumber===1&&!label.length?'Top of page':(label||'Section '+sectionNumber).slice(0,70)};
      if(heading&&heading.nodeName==='h1')next.area='Hero · '+next.area.slice(0,56);
    }
    if(name==='title'&&node.sourceCodeLocation){
      const t=node.childNodes?.[0];
      if(t&&t.sourceCodeLocation){const loc=t.sourceCodeLocation;register('page',collapse(t.value),source.slice(loc.startOffset,loc.endOffset),loc.startOffset,loc.endOffset,'Page title','Search & sharing','text')}
      return;
    }
    if(name==='img'){
      const src=attr(node,'src'),loc=node.sourceCodeLocation?.attrs?.src;
      if(src&&src.startsWith('/homepage/photo-')&&loc){
        const full=source.slice(loc.startOffset,loc.endOffset),m=/^src=(["'])([\s\S]*)\1$/.exec(full);
        if(m){const valueStart=loc.startOffset+full.indexOf(m[1])+1;register(ctx.owner??'page',src,m[2],valueStart,valueStart+m[2].length,'Image',ctx.area??'Page','img',attr(node,'alt')??'')}
      }
      return;
    }
    if(name==='meta'&&attr(node,'name')==='description'){
      const loc=node.sourceCodeLocation?.attrs?.content;
      if(loc){
        const full=source.slice(loc.startOffset,loc.endOffset);
        const m=/^content=(["'])([\s\S]*)\1$/.exec(full);
        if(m){const valueStart=loc.startOffset+full.indexOf(m[1])+1;register('page',collapse(attr(node,'content')),m[2],valueStart,valueStart+m[2].length,'Meta description','Search & sharing','attr')}
      }
      return;
    }
    if(name==='#text'){
      const loc=node.sourceCodeLocation;
      if(!loc||!hasWords(node.value))return;
      const raw=source.slice(loc.startOffset,loc.endOffset);
      const lead=raw.length-raw.trimStart().length,trail=raw.length-raw.trimEnd().length;
      const parent=node.parentNode?.nodeName??'';
      register(ctx.owner??'page',collapse(node.value),raw.slice(lead,raw.length-trail),loc.startOffset+lead,loc.endOffset-trail,kinds[parent]??'Text',ctx.area??'Page',  'text');
      return;
    }
    for(const child of node.content?.childNodes??node.childNodes??[])walk(child,next);
  }
  walk(tree,{});
  let out=source;
  for(const edit of edits.sort((a,b)=>b.start-a.start))out=out.slice(0,edit.start)+edit.token+out.slice(edit.end);
  templates[page]=out;
}

// Asset version: bump the query string whenever the motion layer changes.
function digest(dir){
  const hash=createHash('sha1');
  for(const name of readdirSync(dir).sort()){
    const path=dir+'/'+name;
    if(statSync(path).isDirectory())hash.update(digest(path));else hash.update(readFileSync(path));
  }
  return hash.digest('hex');
}
let assetVersion='0';
try{assetVersion=digest(new URL('public/fx',root).pathname).slice(0,8)}catch{}

const out=new URL('cms/generated/',root);
mkdirSync(out,{recursive:true});
writeFileSync(new URL('site-templates.generated.ts',out),
 '// Generated by scripts/cms-build.mjs. Do not edit by hand.\n'+
 'export const siteTemplates:Record<string,string>='+JSON.stringify(templates)+';\n'+
 'export const siteDefaults:Record<string,string>='+JSON.stringify(defaults)+';\n'+
 'export const assetVersion='+JSON.stringify(assetVersion)+';\n');
writeFileSync(new URL('site-fields.generated.json',out),JSON.stringify(fields.map(({order,...rest})=>rest),null,1)+'\n');
const pageCount=Object.fromEntries(Object.keys(sources).concat('global').map(p=>[p,fields.filter(f=>f.page===p).length]));
console.log('CMS templates built:',JSON.stringify(pageCount),'total',fields.length);

/** A small, strict .xlsx writer (no dependencies): text, numbers, a bold header style, wrapped text, column widths and a frozen header row. */
export type Cell=string|number|{text:string;style:'head'|'wrap'};
export type Sheet={name:string;widths:number[];rows:Cell[][]};

const enc=new TextEncoder();
// XML 1.0 forbids most control characters; one of them in a candidate's message would make Excel "repair" (empty) the sheet.
const clean=(value:string)=>value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const column=(index:number)=>{let n=index+1,out='';while(n>0){const r=(n-1)%26;out=String.fromCharCode(65+r)+out;n=Math.floor((n-1)/26)}return out};
const NS='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const HEAD='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';

function sheetXml(sheet:Sheet){
  const cols=sheet.widths.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('');
  const rows=sheet.rows.map((row,r)=>'<row r="'+(r+1)+'">'+row.map((cell,c)=>{
    const ref=column(c)+(r+1);
    if(typeof cell==='number')return Number.isFinite(cell)?`<c r="${ref}"><v>${cell}</v></c>`:'';
    const text=typeof cell==='string'?cell:cell.text;
    const style=typeof cell==='string'?'':cell.style==='head'?' s="1"':' s="2"';
    if(text==='')return style?`<c r="${ref}"${style}/>`:'';
    return `<c r="${ref}"${style} t="inlineStr"><is><t xml:space="preserve">${clean(text)}</t></is></c>`;
  }).join('')+'</row>').join('');
  const lastCol=column(Math.max(0,sheet.widths.length-1)),lastRow=Math.max(1,sheet.rows.length);
  return HEAD+`<worksheet xmlns="${NS}" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><dimension ref="A1:${lastCol}${lastRow}"/>`
    +`<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A2" sqref="A2"/></sheetView></sheetViews>`
    +`<sheetFormatPr defaultRowHeight="15"/><cols>${cols}</cols><sheetData>${rows}</sheetData></worksheet>`;
}
const styles=HEAD+`<styleSheet xmlns="${NS}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/><family val="2"/></font></fonts>`
  +`<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0E2235"/><bgColor indexed="64"/></patternFill></fill></fills>`
  +`<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>`
  +`<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>`
  +`<cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs>`
  +`<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;

// --- minimal ZIP (stored, no compression) ---
const table=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
const crc32=(bytes:Uint8Array)=>{let c=0xFFFFFFFF;for(let i=0;i<bytes.length;i++)c=table[(c^bytes[i]!)&0xFF]!^(c>>>8);return (c^0xFFFFFFFF)>>>0};
function zip(files:{name:string;data:string}[]){
  const parts:Uint8Array[]=[],central:Uint8Array[]=[];let offset=0;
  const u16=(v:number)=>[v&255,(v>>>8)&255],u32=(v:number)=>[v&255,(v>>>8)&255,(v>>>16)&255,(v>>>24)&255];
  for(const file of files){
    const name=enc.encode(file.name),data=enc.encode(file.data),crc=crc32(data);
    const local=Uint8Array.from([0x50,0x4B,0x03,0x04,...u16(20),...u16(0x0800),...u16(0),...u16(0),...u16(0x21),...u32(crc),...u32(data.length),...u32(data.length),...u16(name.length),...u16(0)]);
    parts.push(local,name,data);
    central.push(Uint8Array.from([0x50,0x4B,0x01,0x02,...u16(20),...u16(20),...u16(0x0800),...u16(0),...u16(0),...u16(0x21),...u32(crc),...u32(data.length),...u32(data.length),...u16(name.length),...u16(0),...u16(0),...u16(0),...u16(0),...u32(0),...u32(offset)]),name);
    offset+=local.length+name.length+data.length;
  }
  const size=central.reduce((n,p)=>n+p.length,0);
  const end=Uint8Array.from([0x50,0x4B,0x05,0x06,...u16(0),...u16(0),...u16(files.length),...u16(files.length),...u32(size),...u32(offset),...u16(0)]);
  return new Blob([...parts,...central,end] as BlobPart[],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}

export function buildWorkbook(sheets:Sheet[]){
  const R='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const names=sheets.map(s=>clean(s.name).slice(0,31));
  return zip([
    {name:'[Content_Types].xml',data:HEAD+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
      +sheets.map((_,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')
      +'<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>'},
    {name:'_rels/.rels',data:HEAD+`<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`},
    {name:'xl/workbook.xml',data:HEAD+`<workbook xmlns="${NS}" xmlns:r="${R}"><bookViews><workbookView/></bookViews><sheets>`+names.map((n,i)=>`<sheet name="${n}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')+'</sheets></workbook>'},
    {name:'xl/_rels/workbook.xml.rels',data:HEAD+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+sheets.map((_,i)=>`<Relationship Id="rId${i+1}" Type="${R}/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')+`<Relationship Id="rId${sheets.length+1}" Type="${R}/styles" Target="styles.xml"/></Relationships>`},
    {name:'xl/styles.xml',data:styles},
    ...sheets.map((s,i)=>({name:`xl/worksheets/sheet${i+1}.xml`,data:sheetXml(s)}))
  ]);
}

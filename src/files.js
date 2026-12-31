import {document,toLines,uid} from './engine.js';
const maxBytes=12*1024*1024;
function inferKind(name){if(/claim|loss/i.test(name))return 'claims';if(/sched|location|sov/i.test(name))return 'schedule';if(/applic|acord/i.test(name))return 'application';return 'other';}
export async function readFile(file,kind=inferKind(file.name)){
 if(file.size>maxBytes)throw new Error('Files must be smaller than 12 MB for the browser demo.');
 let lines=[];
 if(/\.pdf$/i.test(file.name)){
  const pdfjs=await import('pdfjs-dist');
  const {default:worker}=await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
  pdfjs.GlobalWorkerOptions.workerSrc=worker;
  const pdf=await pdfjs.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false}).promise;
  if(pdf.numPages>30)throw new Error('Demo supports up to 30 PDF pages.');
  for(let p=1;p<=pdf.numPages;p++){
   const page=await pdf.getPage(p),content=await page.getTextContent();
   const byY=new Map();for(const item of content.items){if(!('str'in item))continue;const y=Math.round(item.transform[5]/3)*3;if(!byY.has(y))byY.set(y,[]);byY.get(y).push([item.transform[4],item.str]);}
   const pageLines=[...byY].sort((a,b)=>b[0]-a[0]).map(([,a])=>a.sort((a,b)=>a[0]-b[0]).map(x=>x[1]).join(' ').trim()).filter(Boolean);
   pageLines.forEach((text,i)=>lines.push({text,loc:`Page ${p}, line ${i+1}`}));
  }
  if(!lines.length)throw new Error('Scanned PDF has no text layer. Upload a text/OCR export or transcribe the relevant field; the system will not invent it.');
 }else if(/\.(xlsx|xls|csv)$/i.test(file.name)){
  const XLSX=await import('xlsx');
  const book=XLSX.read(await file.arrayBuffer(),{type:'array'});
  for(const name of book.SheetNames){
   const rows=XLSX.utils.sheet_to_json(book.Sheets[name],{header:1,defval:''});
   rows.slice(0,500).forEach((row,i)=>{
     if(!row.some(x=>String(x).trim()))return;
     const values=row.map(String);
     // Preserve row coordinates. Typical two-column schedules and field/value sheets.
     let text=values.length===2?values[0]+': '+values[1]:values.join(' | ');
     if(/^\d+$/.test(values[0])&&values.length===2&&kind==='schedule')text='Location '+values[0]+' value: '+values[1];
     lines.push({text,loc:`${name}, row ${i+1}`});
   });
  }
 }else if(/\.(txt|eml|md|json)$/i.test(file.name)){
  lines=toLines(await file.text());
 }else throw new Error('Supported: text PDFs, XLSX/XLS/CSV and TXT/EML files.');
 if(!lines.length)throw new Error('No readable source content.');
 return document(uid('doc'),file.name,kind,lines.slice(0,3000));
}

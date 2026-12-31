// Real on-device extractive QA tool; no credentials. Optional first-run model download.
// The agent accepts only literal, re-validated evidence. It never supplies appetite or decisions.
const questions={
 insured:'What is the legal name of the insured business?',industry:'What business activity or industry is stated?',broker:'What broker sent the submission?',state:'In which US state is the insured location?',construction:'What construction class is specified?',address:'What is the property address?',tiv:'What is the total insured value?',effective:'What is the requested policy effective date?',claimsYears:'How many years of claims history are supplied?',claimsIssued:'What date was the claims history issued?',losses:'What is the reported loss amount?',glLimit:'What is the general liability limit?'};
let reader;
export async function localReader({documents,fields},onProgress=()=>{}){
 if(!reader){
  const {pipeline,env}=await import('@huggingface/transformers');
  env.allowLocalModels=false;env.useBrowserCache=true;
  reader=await pipeline('question-answering','Xenova/distilbert-base-cased-distilled-squad',{dtype:'q8',device:'wasm',progress_callback:p=>onProgress(p.status==='progress'?`Downloading model: ${Math.round(p.progress||0)}%`:'Preparing local model')});
 }
 const out=[];
 // Limit to 6 unresolved fields / 4 source documents per run; low-quality answers are ignored.
 for(const key of fields.slice(0,6)){
   for(const doc of documents.slice(0,4)){
    const context=doc.lines.map(l=>l.text).join('\n').slice(0,4500);
    if(!context)continue;
    onProgress('Reading '+doc.name+' for '+key);
    const a=await reader(questions[key],context,{top_k:1});
    const result=Array.isArray(a)?a[0]:a;
    const answer=result?.answer?.trim();
    if(!answer||result.score<.7||answer.length>120)continue;
    const line=doc.lines.find(l=>l.text.includes(answer));
    if(line)out.push({key,docId:doc.id,location:line.loc,value:answer,model:'distilbert extractive QA',score:result.score});
   }
 }
 return out;
}

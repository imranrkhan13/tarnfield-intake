// All data is fictional. The decision engine is independent of any optional model.
export const GUIDE = Object.freeze({
 version:'DEMO-2026-Q4', effective:'2026-10-01', note:'Invented appetite for the exercise; not an actual underwriting policy.',
 acceptedIndustries:['office','retail','wholesale','light manufacturing','warehouse','professional services'],
 acceptedConstruction:['masonry','fire resistive','non-combustible','frame'],
 acceptedStates:['CA','TX','IL','NY','OH','PA','NC','GA','WA','CO','MA','VA','MI'],
 excludedIndustries:['fireworks manufacturing','explosives manufacturing','nightclub','hazardous waste','oil refinery'],
 standardLimit:10000000, seniorLimit:50000000,
 rules:[
  {id:'A01',text:'Industry, construction and state must be in the demo appetite guide.'},
  {id:'A02',text:'Hard-excluded industries are recommended decline; human must decide.'},
  {id:'A03',text:'Exceptions and unknown classes/states/construction must be referred.'},
  {id:'A04',text:'Underwriter authority ≤ $10m TIV; senior ≤ $50m; above $50m Chief Underwriting Officer.'},
  {id:'A05',text:'Five years of claims history, issued within 90 days; missing, stale or inconsistent evidence needs broker clarification.'}
 ]});
export const ROLES={assistant:'Underwriting assistant',underwriter:'Underwriter',senior:'Senior underwriter',cuo:'Chief underwriting officer',audit:'Compliance reviewer'};
export const FIELD_LABELS={insured:'Insured legal name',industry:'Business activity',broker:'Broker',state:'State',construction:'Construction class',address:'Location address',tiv:'Total insured value (USD)',effective:'Requested effective date',claimsYears:'Claims history years',claimsIssued:'Claims history issued',losses:'Reported loss amount (USD)',glLimit:'General liability limit (USD)'};
export const REQUIRED=Object.keys(FIELD_LABELS).filter(k=>!['losses'].includes(k));
const LABELS={
 insured:['insured','named insured','insured legal name','applicant','legal name','business name'],
 industry:['industry','business activity','operations','business description','class'],
 broker:['broker','producer','agent'],
 state:['state','location state','risk state'],
 construction:['construction','construction class','building type','construction type'],
 address:['address','location address','risk address','property address'],
 tiv:['total insured value','tiv','insured value','property total','total value','total scheduled value'],
 effective:['effective date','requested effective date','policy effective','effective'],
 claimsYears:['claims history years','claims years','years of claims history','loss history years','years covered'],
 claimsIssued:['claims history issued','loss runs issued','claims issued','issued date','as of'],
 losses:['reported loss amount','total incurred','incurred losses','loss amount','total claims'],
 glLimit:['general liability limit','gl limit','liability limit','occurrence limit']
};
const moneyKeys=new Set(['tiv','losses','glLimit']);
const numberKeys=new Set(['claimsYears']);
const textKeys=new Set(['industry','construction','state']);
const slug=x=>String(x??'').trim().toLowerCase().replace(/\s+/g,' ');
const escReg=x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
export function parseMoney(s){
 let t=String(s).trim().replace(/USD|US\$|\$|,|\s/g,'');
 let match=t.match(/^(-?\d+(?:\.\d+)?)([kmb])?$/i);
 if(!match)return null;
 let num=Number(match[1])*(match[2]?({k:1e3,m:1e6,b:1e9}[match[2].toLowerCase()]):1);
 return Number.isFinite(num)&&num>=0?Math.round(num):null;
}
function normalize(key,s){
 let raw=String(s??'').trim().replace(/^[\s:;|]+|[\s;|]+$/g,'');
 if(!raw || /^(unknown|n\/a|tbd|not provided|missing|\?)$/i.test(raw))return null;
 if(moneyKeys.has(key)) return parseMoney(raw);
 if(numberKeys.has(key)){const m=raw.match(/^(\d{1,2})(?:\s*(?:years?|yrs?))?$/i);return m?Number(m[1]):null;}
 if(key==='state'){let t=raw.toUpperCase();return /^[A-Z]{2}$/.test(t)?t:null;}
 if(key==='effective'||key==='claimsIssued'){const d=new Date(raw);return Number.isNaN(d.getTime())?null:d.toISOString().slice(0,10);}
 return textKeys.has(key)?slug(raw):raw;
}
export function toLines(text,loc='Line'){return String(text).split(/\r?\n/).map((t,i)=>({text:t.trim(),loc:loc+' '+(i+1)})).filter(x=>x.text);}
export function document(id,name,kind,lines){return {id,name,kind,lines: Array.isArray(lines)?lines:toLines(lines),createdAt:new Date().toISOString()};}
function ev(doc,line,key,value){return {docId:doc.id,document:doc.name,location:line.loc,quote:line.text,key,value};}
function equality(key,a,b){return typeof a==='string'&&typeof b==='string'?slug(a)===slug(b):a===b;}
function ageDays(date,reference){return Math.floor((Date.parse(reference)-Date.parse(date))/86400000);}

export function extractFacts(docs,modelSuggestions=[]){
 let candidates={};for(const k of Object.keys(LABELS))candidates[k]=[];
 for(const doc of docs){
  for(const line of doc.lines||[]){
   const t=line.text.trim();
   for(const [key,labels] of Object.entries(LABELS)){
     for(const label of labels){
       const re=new RegExp('^'+escReg(label)+'(?:\\s*\\([^)]*\\))?\\s*[:=|]\\s*(.+)$','i');
       const m=t.match(re);if(!m)continue;
       const value=normalize(key,m[1]);if(value!==null)candidates[key].push(ev(doc,line,key,value));
       break;
     }
   }
  }
 }
 // Model output is untrusted: accept only a value occurring verbatim in a source quote,
 // reparse it, retain exact source and line; never accept model-authored citations.
 for(const s of modelSuggestions){
  const doc=docs.find(d=>d.id===s.docId),line=doc?.lines.find(l=>l.loc===s.location);
  if(!doc||!line||!Object.hasOwn(LABELS,s.key)||typeof s.value!=='string')continue;
  if(!line.text.toLowerCase().includes(s.value.toLowerCase()))continue;
  const value=normalize(s.key,s.value);if(value!==null)candidates[s.key].push({...ev(doc,line,s.key,value),modelProposed:true,score:s.score??null});
 }
 // Derive TIV from independently labelled schedule lines; retain every line in evidence.
 for(const doc of docs.filter(d=>d.kind==='schedule')){
   const parts=[];
   for(const l of doc.lines||[]){
     const m=l.text.match(/^Location\s+\d+\s*(?:value|tiv)\s*[:=|]\s*(.+)$/i);
     if(m){const v=parseMoney(m[1]);if(v!==null)parts.push(ev(doc,l,'tiv',v));}
   }
   if(parts.length){candidates.tiv.push({key:'tiv',value:parts.reduce((a,p)=>a+p.value,0),docId:doc.id,document:doc.name,location:parts.map(p=>p.location).join(', '),quote:'SUM: '+parts.map(p=>p.quote).join(' + '),derived:true,sources:parts});}
 }
 const facts={};
 for(const [key,entries] of Object.entries(candidates)){
  const groups=[];for(const e of entries){let g=groups.find(g=>equality(key,g.value,e.value));if(g){if(!g.evidence.some(q=>q.docId===e.docId&&q.location===e.location))g.evidence.push(e);}else groups.push({value:e.value,evidence:[e]});}
  facts[key]={key,label:FIELD_LABELS[key],status:groups.length===0?'missing':groups.length>1?'conflict':groups[0].evidence.every(e=>e.modelProposed)?'proposed':'verified',value:groups.length===1?groups[0].value:null,options:groups};
 }
 return facts;
}
export function completeness(facts,receivedAt){
 const issues=[];
 for(const key of REQUIRED){
   const f=facts[key];
   if(f.status==='missing')issues.push({kind:'missing',key,text:`Missing ${f.label.toLowerCase()}`});
   if(f.status==='proposed')issues.push({kind:'review',key,text:`Verify model-proposed ${f.label.toLowerCase()} against source before handover.`});
   if(f.status==='conflict')issues.push({kind:'conflict',key,text:`Conflicting ${f.label.toLowerCase()}: ${f.options.map(o=>o.value).join(' vs ')}`});
 }
 for(const key of ['claimsYears','claimsIssued']){
  const f=facts[key];if(f.status!=='verified')continue;
  if(key==='claimsYears'&&f.value<5)issues.push({kind:'stale',key,text:'Claims history covers fewer than five years (five required).'});
  if(key==='claimsIssued'){
    let age=ageDays(f.value,receivedAt);if(!Number.isFinite(age)||age<0||age>90)issues.push({kind:'stale',key,text:`Claims history must be issued within the preceding 90 days (observed ${age} days).`});
  }
 }
 return issues;
}
export function evaluateAppetite(facts,issues){
 let hits=[];
 const value=k=>facts[k]?.status==='verified'?facts[k].value:null;
 const ind=value('industry'),construction=value('construction'),state=value('state'),tiv=value('tiv');
 const gate=(rule,result,detail,keys)=>hits.push({rule,result,detail,keys});
 if(ind&&GUIDE.excludedIndustries.includes(ind))gate('A02','exclude',`${ind} is a synthetic hard exclusion.`,['industry']);
 else if(ind&&GUIDE.acceptedIndustries.includes(ind))gate('A01','pass','Industry within demo appetite.', ['industry']);
 else if(ind)gate('A03','refer',`Industry "${ind}" not in accepted list; verify exception.`,['industry']);
 else gate('A01','unknown','Industry missing or conflicting.',['industry']);
 for(const [key,list] of [['construction',GUIDE.acceptedConstruction],['state',GUIDE.acceptedStates]]){
   const v=value(key);if(v===null)gate('A01','unknown',`${FIELD_LABELS[key]} unresolved.`,[key]);
   else if(!list.includes(v))gate('A03','refer',`${v} outside demo accepted list.`,[key]);
   else gate('A01','pass',`${v} accepted by demo guide.`,[key]);
 }
 let authority='underwriter';
 if(tiv===null){authority='unknown';gate('A04','unknown','Total insured value unresolved.',['tiv']);}
 else if(tiv>GUIDE.seniorLimit){authority='cuo';gate('A04','refer','Exceeds $50m authority; CUO review required.',['tiv']);}
 else if(tiv>GUIDE.standardLimit){authority='senior';gate('A04','refer','Exceeds $10m standard limit; senior review required.',['tiv']);}
 else gate('A04','pass','Within $10m standard underwriter authority.',['tiv']);
 if(issues.length)gate('A05','hold',`${issues.length} evidence item(s) require clarification.`,issues.map(i=>i.key));
 const hard=hits.some(h=>h.result==='exclude'),exceptions=hits.some(h=>h.result==='refer'&&h.rule==='A03');
 if(exceptions&&authority!=='cuo')authority='senior';
 const recommendation=issues.length?'clarify':hard?'decline':exceptions||authority==='senior'||authority==='cuo'?'refer':'quote';
 return {recommendation,authority,hits,guideVersion:GUIDE.version,hard,exceptions};
}
export function brokerDraft(c,facts,issues){
 if(!issues.length)return null;
 return {subject:`Information required – ${facts.insured.value||c.subject||c.id}`,body:`Hi ${facts.broker.value||'broker team'},\n\nThanks for your submission. Before the underwriting team can respond, could you please confirm or provide:\n\n${issues.map(i=>'- '+i.text).join('\n')}\n\nPlease reply with the updated supporting documents. No underwriting decision has been made.\n\nTarnfield Underwriting Operations (demo)`,status:'draft'};
}
let idCounter=0;
export function uid(prefix='e'){return prefix+'-'+(globalThis.crypto?.randomUUID?.()||Date.now()+'-'+(++idCounter));}
function record(trace,agent,tool,input,output){trace.push({id:uid('trace'),agent,tool,input,output,at:new Date().toISOString()});return output;}
export async function runAgents(c,{model=null}={}){
 const trace=[];
 // Tools are invoked in response to the case state, and outputs become inputs to the next agent.
 const docs=record(trace,'Intake agent','read_submission',{caseId:c.id},c.documents.map(d=>({id:d.id,name:d.name,kind:d.kind,lineCount:d.lines.length})));
 let facts=extractFacts(c.documents);
 record(trace,'Intake agent','extract_evidence',{documentIds:docs.map(d=>d.id)},Object.fromEntries(Object.entries(facts).map(([k,v])=>[k,{status:v.status,evidence:v.options.flatMap(o=>o.evidence).length}])));
 const missing=Object.values(facts).filter(f=>f.status==='missing').map(f=>f.key);
 let modelStatus='not enabled';
 if(model&&missing.length){
   try{
     const suggestions=await model({documents:c.documents,fields:missing});
     const next=extractFacts(c.documents,Array.isArray(suggestions)?suggestions:[]);
     const accepted=missing.filter(k=>next[k].status!=='missing');
     record(trace,'Intake agent','model_extract_unstructured',{missing}, {suggestionsCount:Array.isArray(suggestions)?suggestions.length:0,accepted,provider:'local browser model; literal evidence verified'});
     facts=next;modelStatus='completed';
   }catch(e){record(trace,'Intake agent','model_extract_unstructured',{missing},{error:'Local model unavailable; source-based extraction preserved.'});modelStatus='failed safely';}
 }
 const issues=record(trace,'Evidence agent','check_completeness',{asOf:c.receivedAt},completeness(facts,c.receivedAt));
 record(trace,'Appetite agent','read_versioned_guide',{}, {version:GUIDE.version});
 const appetite=record(trace,'Appetite agent','evaluate_rules',{fieldStatus:Object.fromEntries(Object.entries(facts).map(([k,f])=>[k,f.status]))},evaluateAppetite(facts,issues));
 const draft=issues.length?record(trace,'Broker agent','draft_clarification',{issueCount:issues.length},brokerDraft(c,facts,issues)):null;
 record(trace,'Review agent','prepare_handoff',{recommendation:appetite.recommendation,authority:appetite.authority},{status:'awaiting human',automaticDecision:false});
 return {facts,issues,appetite,draft,trace,modelStatus,at:new Date().toISOString(),runId:uid('run'),sourceIds:c.documents.map(d=>d.id)};
}
export function canDecide(role,choice,result){
 if(!result)return 'Run the agents first.';
 if(!['underwriter','senior','cuo'].includes(role))return 'Only an authorised underwriter can decide.';
 if(!['quote','decline','refer'].includes(choice))return 'Choose quote, decline or refer.';
 if(choice==='refer')return null;
 if(result.issues.length)return 'Resolve missing or conflicting evidence, or refer for further review.';
 if(choice==='quote'){
  if(result.appetite.hard)return 'The hard exclusion cannot be quoted in this demo; refer or decline.';
  const ranks={underwriter:1,senior:2,cuo:3,unknown:99};
  if(ranks[role]<ranks[result.appetite.authority])return 'Above your authority; refer to the appropriate reviewer.';
  if(result.appetite.exceptions&&role!=='cuo')return 'Appetite exceptions require CUO approval; refer this case.';
 }
 return null;
}
export function decision(c, role, choice, reason){
 const err=canDecide(role,choice,c.result);if(err)throw new Error(err);
 if(c.decision){
 const ranks={underwriter:1,senior:2,cuo:3};
 if(c.decision.choice!=='refer'||(ranks[role]||0)<=(ranks[c.decision.role]||0))throw new Error('Decision already recorded. Do not overwrite the audit record.');
 }
 if(!String(reason).trim())throw new Error('Record why you made the decision.');
 return {id:uid('decision'),choice,reason:String(reason).trim(),actor:ROLES[role],role,at:new Date().toISOString(),runId:c.result.runId,recommendation:c.result.appetite.recommendation,guideVersion:c.result.appetite.guideVersion,evidence:JSON.parse(JSON.stringify(c.result.facts)),sourceIds:[...c.result.sourceIds]};
}
export function addAudit(c,actor,action,detail){
 const event={id:uid('audit'),at:new Date().toISOString(),actor,action,detail};
 c.audit=[...(c.audit||[]),event];return event;
}
export function canSendBroker(role,draft){return !!draft&&draft.status==='draft'&&['assistant','underwriter','senior','cuo'].includes(role);}
export function approveBroker(c,role,approvedText){
 if(!canSendBroker(role,c.result?.draft))throw new Error('A pending broker draft and a human approval are required.');
 if(!String(approvedText).trim())throw new Error('Draft is empty.');
 const msg={...c.result.draft,body:approvedText,status:'approved mock send',approvedBy:ROLES[role],approvedAt:new Date().toISOString()};
 c.result.draft=msg;addAudit(c,ROLES[role],'Broker message approved (simulated)',{subject:msg.subject,body:msg.body});return msg;
}
export function createMockPolicy(c,role){
 if(!c.decision||c.decision.choice!=='quote')throw new Error('A human quote decision is required before creating a mock policy-system record.');
 if(!['underwriter','senior','cuo'].includes(role))throw new Error('Role cannot create policy records.');
 if(c.policyId)return c.policyId;
 c.policyId='POL-'+c.id.replace(/[^A-Z0-9]/gi,'').slice(-10);addAudit(c,ROLES[role],'Mock policy record created',{policyId:c.policyId,decisionId:c.decision.id});return c.policyId;
}

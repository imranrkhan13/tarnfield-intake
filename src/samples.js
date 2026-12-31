import {document,toLines,runAgents,addAudit} from './engine.js';
const configs=[
{code:'TF-1048',name:'Harbor & Finch Offices LLC',industry:'office',state:'IL',construction:'masonry',address:'18 W Market St, Chicago, IL',tiv:6400000,locations:[3900000,2500000],gl:2000000,claims:5,issued:'2026-12-10',losses:18000,broker:'Morgan & Avery Risk',received:'2026-12-31',subject:'Harbor & Finch | property + GL renewal'},
{code:'TF-1049',name:'Silver Pine Distribution Inc.',industry:'wholesale',state:'OH',construction:null,address:'780 Logistics Way, Columbus, OH',tiv:8200000,locations:[8200000],gl:1000000,claims:null,issued:null,losses:null,broker:'Summit Commercial Brokers',received:'2026-12-31',subject:'Silver Pine | new business'},
{code:'TF-1050',name:'Emberworks Fireworks Co.',industry:'fireworks manufacturing',state:'TX',construction:'non-combustible',address:'52 Demo Industrial Dr, Austin, TX',tiv:3500000,locations:[3500000],gl:2000000,claims:5,issued:'2026-12-12',losses:0,broker:'Westmark Broker Group',received:'2026-12-30',subject:'Emberworks | commercial property'},
{code:'TF-1051',name:'Lakefront Logistics Holdings',industry:'warehouse',state:'PA',construction:'masonry',address:'104 Freight Way, Pittsburgh, PA',tiv:24750000,locations:[12000000,12750000],gl:2000000,claims:5,issued:'2026-11-30',losses:32000,broker:'Briarstone Insurance',received:'2026-12-30',subject:'Lakefront | multi-location property'},
{code:'TF-1052',name:'Meridian Supply Partners',industry:'light manufacturing',state:'NC',construction:'non-combustible',address:'61 Fabrication Ave, Raleigh, NC',tiv:57000000,locations:[31000000,26000000],gl:2000000,claims:5,issued:'2026-12-05',losses:74000,broker:'Summit Commercial Brokers',received:'2026-12-30',subject:'Meridian Supply | high TIV'},
{code:'TF-1053',name:'Northstar Retail Group',industry:'retail',state:'NY',construction:'masonry',address:'8 Retail Plaza, Albany, NY',tiv:4900000,locations:[2400000,3700000],gl:1000000,claims:5,issued:'2026-12-14',losses:12000,broker:'Morgan & Avery Risk',received:'2026-12-31',subject:'Northstar | TIV mismatch'},
{code:'TF-1054',name:'Blue Mesa Consulting LLC',industry:'professional services',state:'CO',construction:'frame',address:'130 Demo Lane, Boulder, CO',tiv:2400000,locations:[2400000],gl:1000000,claims:3,issued:'2026-07-03',losses:0,broker:'Westmark Broker Group',received:'2026-12-31',subject:'Blue Mesa | stale loss runs'},
{code:'TF-1055',name:'Pacific Demo Marina',industry:'marina operations',state:'WA',construction:'non-combustible',address:'92 Synthetic Wharf, Seattle, WA',tiv:7600000,locations:[7600000],gl:2000000,claims:5,issued:'2026-12-17',losses:0,broker:'Briarstone Insurance',received:'2026-12-31',subject:'Pacific Demo | appetite exception'}
];
export const SAMPLE_CONFIGS=configs;
const rows=x=>x.filter(Boolean).join('\n');
export function createCase(x){
 const prefix=x.code;
 const application=rows([
  'Named insured: '+x.name,'Broker: '+x.broker,'Business activity: '+x.industry,'State: '+x.state,
  'Location address: '+x.address,x.construction?'Construction class: '+x.construction:null,'Total insured value: $'+x.tiv.toLocaleString('en-US'),
  'General liability limit: $'+x.gl.toLocaleString('en-US'),'Requested effective date: 2027-02-01'
 ]);
 const schedule=rows(['Schedule of locations and values — fictional',...x.locations.map((v,i)=>'Location '+(i+1)+' value: $'+v.toLocaleString('en-US'))]);
 const note=rows(['Broker: '+x.broker,'Subject: '+x.subject,'Please assess this account for property and general liability.']);
 const documents=[
  document(prefix+'-note','broker-note.txt','email',toLines(note,'Email line')),
  document(prefix+'-app','application.pdf','application',toLines(application,'Page 1, line')),
  document(prefix+'-sched','location-schedule.xlsx','schedule',toLines(schedule,'Schedule row'))
 ];
 if(x.claims!==null)documents.push(document(prefix+'-claims','claims-history.pdf','claims',toLines(rows(['Named insured: '+x.name,'Claims history years: '+x.claims,'Claims history issued: '+x.issued,'Reported loss amount: $'+x.losses.toLocaleString('en-US')]),'Page 1, line')));
 const c={id:prefix,subject:x.subject,receivedAt:x.received+'T09:00:00Z',documents,audit:[],decision:null,policyId:null,source:'Mock M365 inbox'};
 addAudit(c,'Mock M365 inbox','Submission captured',{documents:documents.map(d=>d.name),messageId:'demo-'+prefix});return c;
}
export async function seedCases(){const list=configs.map(createCase);for(const c of list){c.result=await runAgents(c);addAudit(c,'Agent runtime','First-read completed',{runId:c.result.runId,recommendation:c.result.appetite.recommendation,guideVersion:c.result.appetite.guideVersion});}return list;}

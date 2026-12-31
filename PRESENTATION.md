# Client presentation recording guide (6–8 minutes)

**Imran: speak yourself, in your own words.** Do not claim the prototype achieved real savings. The assignment permits any tools but asks you to explain what you ship. First run the demo, read src/engine.js and tests and make sure you can explain the limits. The scratch workflow contains only synthetic evidence.

### 0:00–0:55 — Show the queue and explain the problem
"Nine assistants receive around 1,200 files a month. Four in ten arrive incomplete and three in ten are outside appetite, but those issues are often discovered after keying. First response takes three working days and brokers can choose someone faster. I built a workbench alongside the policy system so assistants can find missing items immediately and underwriters review the right risk. A person still decides quote, decline or refer."

### 0:55–2:20 — Follow Harbor & Finch (TF-1048)
Open the quote-ready case. Open the TIV source from application and Excel schedule. Show that the value is derived from actual location rows and checked against application. Show loss-run age and guide version, then Agent trace. Explain how each tool receives previous evidence, why rules are deterministic, and how optional local QA works. Show the reviewer role: assistant cannot decide; switch to Underwriter, select Quote, enter a reason and record. Show audit snapshot. Create the mock policy record. Make clear no actual policy is bound.

### 2:20–3:30 — Silver Pine (TF-1049) needs the broker
Open missing evidence. Show claims and building construction. Broker agent drafts specific questions. As assistant, review and approve a simulated message. A real implementation would call M365 with this approval and idempotent delivery. No automatic send. Show how to add/replace a document and rerun. If you demonstrate the optional model, test it ahead of time; otherwise don't imply it ran. 

### 3:30–4:40 — Safety, authority, exceptions
Open Northstar (TF-1053). Application $4.9m and schedule $6.1m; system keeps both sources and holds. Open Emberworks (TF-1050) synthetic exclusion; decline is only a recommendation. Open Lakefront (TF-1051) $24.75m; standard underwriter cannot quote, can refer. CUO required at Meridian $57m. Show the guide and why synthetic classes are assumptions.

### 4:40–5:50 — Compliance and architecture
Open Audit record or JSON export. Show decision reason, source data, run history and guideline version. Tell the compliance lead this is auditable prototype state, not an immutable enterprise datastore. In production: authenticated roles, object storage, DB/event log, M365 message ID idempotency, queue retries, approved policy API write and readback, PII controls, monitoring/evals.

### 5:50–7:10 — Business outcome and ask
Open Pilot dashboard. The client baseline is three days and 1,200 files. Proposed same-day first reply on complete files; test time, extraction/false recommendation error, missing evidence, referral rate and human approval. Illustrative math: 15 minutes/file × 1,200 = 300 hours/month; assume $40 per hour for $12k equivalent capacity before costs. NOT measured savings. Ask for a two-week shadow pilot, 40 labelled representative files, compare actual assistant minutes and reviewer decisions. Explain what you didn't finish: native real integrations, OCR for scan-only PDF, real authentication/multiuser system, production model quality tests.

### 7:10–7:40 — Close
"This isn't an autonomous underwriter. It is an evidence-backed intake and routing layer that reduces repetitive work, makes sources visible and leaves each decision with an accountable person." Offer the code, assumptions and audit export.

Record your own screen and voice using QuickTime or macOS screenshot recording (Shift+Command+5). Keep it under ten minutes and 500 MB. Review the recording for legibility and audio. Avoid showing private information; demonstrate only the synthetic demo. Submit the real live link, GitHub URL, video, and LinkedIn after reviewing.

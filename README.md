# Tarnfield – Underwriting Intake Workbench

A working proof of concept for Lyzr's Product Builder challenge. **All customer names, records, examples, states/classes/exclusions and integrations are synthetic.** The goal is to get complete commercial insurance submissions to a human underwriter the same working day, rather than three working days on average.

## Live demo

https://tarnfield-underwriting-workbench.daringart65.chatgpt.site — public synthetic workbench. Browser UI and real on-device QA model execution tested on the deployed version. No actual policy or broker operations.

## Try it

```sh
npm ci
npm test
npm run dev
npm run build
```

Eight synthetic cases load in an isolated browser. Open TF-1048 (within appetite), TF-1049 (missing evidence), TF-1050 (hard exclusion), TF-1051/TF-1052 (senior/CUO authority), TF-1053 (TIV conflict), TF-1054 (stale loss runs) and TF-1055 (exception). Use **Run agents** to recompute from the source rather than read a canned result. Download sample source files from the queue or import your own fictional PDF/XLSX/CSV/text. The default app works without keys. **AI-assisted read** explicitly downloads a real quantized extractive QA model, runs it locally via Transformers.js, and only accepts source-verifiable proposed spans; model findings are never authoritative. If the model fails to download or run, the deterministic tools preserve the evidence and the issue remains open. Model capability is deliberately optional and has not been calibrated for real insurance submissions.

## Client facts vs. assumptions

**Given by the fictional client (brief and five clarifying questions):**
- 1,200 submissions/month; 9 assistants; 14 underwriters. Three working days for first response. Brokers submit to competing insurers.
- M365 shared inbox; PDF/Excel and some scans; application, location/value schedule, claims history and covering note. About 40% incomplete (often claims history or building details); about 30% outside appetite, found after keying.
- Five years of loss history issued within 90 days; appetite guide is a 22-page PDF reviewed quarterly. Underwriter authority $10m TIV, senior $50m, CUO above; exceptions always referred.
- Existing policy system API creates and reads records. Humans approve any broker communication. Human quote/decline/refer. Compliance needs to see what information existed, recommendation, who decided and why. Previous tool was abandoned because figures were not traceable.
- Success target: a same-day first response on complete submissions, underwriter focus on risks within appetite.

**Demo assumptions:** The synthetic appetite guide lists a few plausible accepted states/classes and hard exclusions, not the actual insurer's policy. The assistant collects insured name, broker, industry, address/state, construction, TIV, requested effective date, GL limit, loss history length and issue date. Missing or conflicting required data blocks quote/decline (refer remains permitted). Model-proposed evidence blocks handoff until updated or verified in a source. All exceptions require CUO quote review; hard exclusions recommend decline and cannot be quoted in this synthetic guide. Senior authority applied to amount rather than premium. Losses are shown when supplied but not required and no rate/pricing is generated. No automatic quote, bind, decline, referral, outside email or policy write. A human quote enables a separate human-triggered mock create. Role switch is a usability stand-in, not real auth. In-browser storage is intentionally per reviewer; reload preserves local state, reset is explicit. It is not a multi-user secure underwriting database.

## Architecture

```
Mock M365 inbox / import PDF, XLSX, text
           | actual text extraction (PDF.js, SheetJS)
           v
      Intake agent -> find candidate facts + evidence
           | optional real local extractive QA model
           v
      Evidence agent -> conflict, missing fields, age checks
           v
      Appetite agent -> versioned rules + authority
           +--> Broker agent -> clarification DRAFT (human approval)
           v
      Review agent -> evidence-linked recommendation
           v
     Human assistant / underwriter / senior / CUO
           | quote / decline / refer + reason + snapshot
           +--> simulated policy create after human quote
           +--> audit record / JSON export
```

Each agent in `src/engine.js` invokes state-conditioned tools and records tool inputs/results. No predefined case outcome table. Intake derives candidates from lines/coordinates; sums insured values from schedule rows; conflicting figures survive rather than silently preferring a document. `src/model.js` is a real optional model tool (Xenova/distilbert-base-cased-distilled-squad, a locally running span reader); exact source matching, configurable confidence threshold and human review gate prevent treating fluent guesses as facts. This is extractive NLP, **not** a large instruction-tuned LLM or an autonomous underwriting authority. Deterministic rules are explicit so they can be explained, tested and versioned. Assistant can upload a revised source; superseded documents and previous runs are retained. Role gates protect UI/engine actions; a referral can be escalated to a higher demo role. Final decision records include original facts snapshot, source IDs, reason, recommendation, actor and guide version. Export provides trace and audit evidence.

For production: replace browser storage with authenticated API, encrypted object store, Postgres tables for submissions/documents/facts/runs/decisions/audit events, immutable retention and tenant isolation; ingest raw M365 messages before work with stable message IDs, idempotent queue leases/retry/recovery; malware scan and OCR pipeline with coordinates; policy-system integration with idempotent create after human approval and readback; use enterprise-approved LLM with schemas, PII controls and evaluation; model latency/cost tracing, request limits, disaster recovery and formal compliance approval. No production data in demos.

## Pilot and ROI

Proposed 2-week shadow trial on 40 representative files, labelled before testing, then supervised limited release. Validate field accuracy (goal ≥98% against audited truth), false quote recommendation on excluded/missing/authority cases (zero allowed), correct referral rate, actual assistant minutes, total time from receipt to first broker response, and all human authorizations (100%). Capture incomplete cases separately; do not mistake broker waiting for model processing. Compare independent underwriter reviews.

Illustrative scenario only: 25 minutes manual preparation vs 10 minutes including review; 1,200 × 15/60 = 300 hours/month of capacity. At assumed $40/hr = $12,000/month before service/tool/training costs. No claimed savings, premium uplift or headcount reduction. Replace figures with measured pilot data.

## Verification

Run `npm test` for deterministic tests: seeded case types, authority limits, human-only decisions and mandatory reason, broker approval, literal evidence verification, schedule math, injection-resistant recommendation path and safe failure. Run `npm run build` for production assets. Optional local-model inference was successfully exercised on the deployed demo's Silver Pine synthetic case (model trace completed; unresolved fields stayed held). The evaluator's first run still depends on browser capacity and network model download; verify before presenting. All model proposals remain review-gated.

## Source overview

- `src/engine.js`: agent tool runner, facts, decision and mock integration gates
- `src/files.js`: real PDF/Excel/text parsing with page/row references
- `src/model.js`: optional on-device extractive QA
- `src/samples.js`: realistic original synthetic cases
- `src/main.js` + `src/style.css`: queue, evidence/audit, reviewer actions and pilot dashboard
- `tests/workflow.test.js`: workflow invariants
- `public/samples/`: downloadable original synthetic docs
- `PRESENTATION.md`: candidate presentation outline

## Development disclosure

Built with AI-assisted coding. The applicant must personally review, understand and present the implementation. No assertion of independent authorship, production adoption, formal insurance qualification or deployed enterprise controls. This code's synthetic rules should never be used for a real insurance decision.

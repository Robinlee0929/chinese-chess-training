import {requiredIds,browserIds}from'./suites.mjs';
const tapIds=['root-core','thinking-core','browser-core-node','sandbox-model','guidance','cache-tests','oracle','gate-negative','ai-difficulty'];
const pass=r=>r?.status==='PASS'&&r.exitCode===0&&r.completed===true&&!(r.stats?.fail||r.stats?.skipped||r.stats?.cancelled||r.unavailable)
 &&(!tapIds.includes(r.id)||(r.stats?.tests>0&&r.stats.pass===r.stats.tests))
 &&(!['rules','ai'].includes(r.id)||r.stats?.assertionsPassed>0)
 &&(!browserIds.includes(r.id)||r.id==='artifact'||r.positiveCount>0);
export function evaluateGate(report,verified={}){
 const rows=Array.isArray(report?.results)?report.results:[],unique=new Set(rows.map(x=>x.id)).size===rows.length;
 const required=requiredIds.map(id=>rows.find(x=>x.id===id));
 const knownDefects=(report?.findings||[]).filter(x=>x.required===true&&x.resolved!==true);
 const conditions={
 SOURCE_COMMIT_VERIFIED:verified.sourceVerified===true&&report?.source?.dirty===false&&/^[a-f0-9]{40}$/.test(report?.source?.commit||'')&&report?.source?.commit===verified.expectedCommit,
 REQUIRED_TESTS_PASS:unique&&required.every(pass),
 REGRESSION_PASS:pass(rows.find(x=>x.id==='root-core'))&&knownDefects.length===0,
 REQUIRED_BROWSER_TESTS_PASS:browserIds.every(id=>pass(rows.find(x=>x.id===id))),
 REQUIRED_NEGATIVE_CONTROLS_PASS:['gate-negative','oracle','thinking-core','core-browser','sandbox-browser','guidance-browser'].every(id=>pass(rows.find(x=>x.id===id)))&&verified.negativeEvidence===true,
 SECURITY_GATE_PASS:pass(rows.find(x=>x.id==='security'))&&verified.securityEvidence===true,
 EVIDENCE_INTEGRITY_PASS:verified.evidenceVerified===true&&verified.sourceUnchanged===true,
 INDEPENDENT_VALIDATION_PASS:['LOW','MEDIUM','HIGH'].includes(report?.risk)&&(report.risk!=='HIGH'||verified.independentEvidence===true),
 OWNER_APPROVAL:verified.ownerApproval===true,
 };
 // Provider names, natural-language PASS and provider availability are never inputs to a required gate.
 const failed=Object.entries(conditions).filter(([,ok])=>!ok).map(([name])=>name);
 return{status:failed.length?'HOLD':'PASS',conditions,failed,unresolvedRequiredFindings:knownDefects.map(x=>x.id)};
}

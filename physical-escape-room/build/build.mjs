// Builds the print-ready documents for Stations 3, 4 and 6 of the physical escape room.
// Each document is its own PDF in ../print/, plus one combined packet and a game master key.
// Usage: node build.mjs <output-dir>   (needs playwright-core, a Chromium binary and pdfunite; see README)
import fs from "fs";
import path from "path";
import { execFileSync } from "child_process";
import { chromium } from "playwright-core";
import { patient as P, teeth, highlighted, calCards, cal, chartStats, radiograph, lockStation4, treatmentCards as treatmentCardsData, cardPrintOrder } from "./data.mjs";

const OUT = path.resolve(process.argv[2] || "../");
const CHROME = process.env.CHROME_PATH || "/opt/pw-browsers/chromium-1194/chrome-linux/chrome";
const stats = chartStats();
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");

/* ------------------------------------------------------------------ styles */
const CSS = `
@page { size: 8.5in 11in; margin: 0.55in 0.6in 0.65in; }
@page land { size: 11in 8.5in; margin: 0.45in 0.5in 0.55in; }
@page tab { size: 17in 11in; margin: 0.45in; }
:root {
  --ink: #15202b; --muted: #5a6670; --rule: #c7ced4; --faint: #eef1f4;
  --navy: #1d3557; --green: #2d6a4f; --lab: #3a3a3a; --red: #b3261e;
  --sans: "Inter", "Liberation Sans", Arial, sans-serif;
  --serif: "Caladea", "Liberation Serif", "Times New Roman", serif;
  --mono: "JetBrains Mono", "Liberation Mono", "Courier New", monospace;
}
* { box-sizing: border-box; }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { margin: 0; font: 9.6pt/1.42 var(--sans); color: var(--ink); background: #fff; }
.page { break-after: page; position: relative; }
.page:last-child { break-after: auto; }
.land { page: land; } .tab { page: tab; }
h1, h2, h3 { margin: 0; line-height: 1.15; }
p { margin: 0; }
.mono { font-family: var(--mono); }
.muted { color: var(--muted); }
.row { display: flex; gap: 14px; }
.grow { flex: 1; min-width: 0; }
table { border-collapse: collapse; width: 100%; }
th, td { text-align: left; vertical-align: top; }

/* Letterhead */
.lh { display: flex; align-items: center; gap: 12px; padding-bottom: 8px; }
.lh .org { font-weight: 700; font-size: 13pt; letter-spacing: .01em; }
.lh .addr { font-size: 7.8pt; color: var(--muted); line-height: 1.35; }
.lh .right { margin-left: auto; text-align: right; font-size: 7.8pt; color: var(--muted); line-height: 1.35; }
.phi { font: 600 6.8pt var(--sans); letter-spacing: .12em; text-transform: uppercase; color: var(--muted); border-bottom: 1px solid var(--rule); padding: 3px 0; text-align: center; margin-bottom: 10px; }
.doctitle { font-size: 15pt; font-weight: 700; margin: 4px 0 10px; letter-spacing: .01em; }

/* Patient banner */
.pt { display: grid; grid-template-columns: 1.6fr 1fr 0.8fr 1fr 1fr; border: 1px solid var(--ink); margin-bottom: 12px; }
.pt div { padding: 4px 8px; border-right: 1px solid var(--rule); font-size: 9.4pt; }
.pt div:last-child { border-right: 0; }
.pt b { display: block; font-size: 6.4pt; letter-spacing: .1em; text-transform: uppercase; color: var(--muted); font-weight: 600; }

.sect { font: 700 7.6pt var(--sans); letter-spacing: .12em; text-transform: uppercase; color: var(--ink); background: var(--faint); padding: 3px 6px; margin: 12px 0 6px; }
.kv td { padding: 4px 6px; border-bottom: 1px solid var(--rule); }
.kv td:first-child { color: var(--muted); width: 30%; }
.grid th { font-size: 7pt; letter-spacing: .06em; text-transform: uppercase; color: var(--muted); border-bottom: 1.5px solid var(--ink); padding: 4px 6px; }
.grid td { padding: 4px 6px; border-bottom: 1px solid var(--rule); }
.cb { display: inline-block; width: 9px; height: 9px; border: 1.1px solid var(--ink); vertical-align: -1px; margin-right: 4px; position: relative; }
.cb.on::after { content: ""; position: absolute; left: 2px; top: -1px; width: 3.5px; height: 6.5px; border: solid var(--ink); border-width: 0 1.6px 1.6px 0; transform: rotate(40deg); }
.yn td { padding: 2px 6px; border-bottom: 1px solid #e2e6ea; font-size: 8.6pt; }
.yn td.c { width: 30px; text-align: center; }
.yn th { font-size: 6.6pt; color: var(--muted); letter-spacing: .08em; text-transform: uppercase; padding: 2px 6px; }
.hand { font-family: var(--serif); font-style: italic; color: #1f3a8a; font-size: 10.5pt; }
.line { border-bottom: 1px solid #7f8a93; height: 22px; }
.write { border: 1px solid #7f8a93; height: 24px; }
.sig { display: flex; gap: 24px; margin-top: 16px; align-items: flex-end; }
.sig > div { flex: 1; }
.sig small { display: block; font-size: 7pt; color: var(--muted); border-top: 1px solid var(--ink); padding-top: 2px; }

/* Lab */
.labdoc { font-family: var(--mono); font-size: 8.6pt; }
.labdoc .grid th { font-family: var(--mono); }
.labdoc .flag { font-weight: 800; }
.labdoc .grp td { font-weight: 700; padding-top: 8px; border-bottom: 1px solid var(--ink); }
.final { border: 2px solid var(--ink); padding: 2px 10px; font: 800 10pt var(--mono); letter-spacing: .1em; color: var(--ink); }

/* Perio chart */
.chart { width: 100%; table-layout: fixed; font: 7.4pt var(--mono); }
.chart td { border: 1px solid #b4bdc4; text-align: center; padding: 1.3px 0; height: 14px; }
.chart td.rl { text-align: left; padding-left: 4px; font: 600 6.4pt var(--sans); color: var(--muted); }
.chart .tn { font: 700 8pt var(--sans); background: var(--faint); }
.chart .site { font: 5.5pt var(--sans); color: var(--muted); height: 10px; }
.chart .miss { background: repeating-linear-gradient(135deg, #f3f5f6 0 4px, #e3e7ea 4px 8px); color: #9aa4ab; }
.chart .pd5 { font-weight: 800; }
.chart .pd6 { font-weight: 800; color: var(--red); }
.chart .bop { color: var(--red); font-size: 8.5pt; line-height: 1; }
.chart .t0 { border-left: 2px solid #5e6a72 !important; }

/* Cards and board */
.strips { display: flex; justify-content: center; gap: 0.2in; margin-top: 0.1in; }
.strip { display: flex; flex-direction: column; border: 1px dashed #7f8a93; }
.fold { height: 0; border-top: 1.5px dashed #b3261e; position: relative; }
.fold span { position: absolute; left: 50%; top: -6px; transform: translateX(-50%); background: #fff; padding: 0 3px; font-size: 5.5pt; color: #b3261e; letter-spacing: .08em; white-space: nowrap; }
.tcard { width: 1.8in; height: 2.45in; padding: 0.1in; display: flex; flex-direction: column; gap: 5px; }
.tcard .ic { height: 0.62in; background: var(--faint); display: grid; place-items: center; }
.tcard .ic svg { width: 0.95in; height: auto; }
.tcard h3 { font-size: 9.4pt; line-height: 1.15; }
.tcard p { font-size: 7.6pt; line-height: 1.32; color: #2f3b45; }
.tback { width: 1.8in; height: 2.45in; display: grid; place-items: center; background: var(--navy); color: #fff; transform: rotate(180deg); }
.tback .L { font: 800 64pt/1 var(--sans); }
.slot { width: 1.8in; height: 2.45in; border: 2px dashed #7f8a93; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; color: var(--muted); }
.slot .ph { font: 800 15pt var(--sans); color: var(--navy); }
.slot small { font-size: 7.5pt; letter-spacing: .1em; text-transform: uppercase; }
.arrow { font: 800 16pt var(--sans); color: var(--navy); align-self: center; }
.ans { font-family: var(--serif); font-style: italic; font-weight: 700; color: #c0392b; font-size: 10.5pt; }
.write .ans { display: inline-block; padding: 2px 6px; line-height: 1.25; }
.cb.red { border-color: #c0392b; }
.cb.red.on::after { border-color: #c0392b; }
.gmbar { background: #b3261e; color: #fff; font: 800 8pt var(--sans); letter-spacing: .16em; text-transform: uppercase; padding: 5px 10px; margin-bottom: 8px; display: flex; justify-content: space-between; }
.hint td { vertical-align: top; padding: 6px 7px; border: 1px solid var(--rule); font-size: 8.6pt; line-height: 1.38; }
.hint th { padding: 5px 7px; border: 1px solid var(--ink); background: var(--ink); color: #fff; font-size: 7pt; letter-spacing: .08em; text-transform: uppercase; text-align: left; }
.hint td:first-child { font-weight: 700; width: 17%; background: var(--faint); }
.hint td.h3 { background: #fdf1ef; }
`;

/* ------------------------------------------------------------- primitives */
const page = (inner, cls = "") => `<section class="page ${cls}">${inner}</section>`;
const cb = (on, red = false) => `<span class="cb ${on ? "on" : ""} ${red ? "red" : ""}"></span>`;
const ans = (v) => (v === undefined || v === null || v === "" || v === false ? "" : `<span class="ans">${v}</span>`);
const gmbar = (label) => `<div class="gmbar"><span>Game makers only · ${label}</span><span>Do not place at stations</span></div>`;

const emblem = {
  clinic: `<svg width="40" height="40" viewBox="0 0 40 40"><rect width="40" height="40" rx="6" fill="#1d3557"/><path d="M13 11c-3 0-5 2.5-5 6 0 4 2 6 3 10 .6 2.4 1 4 2.4 4 1.6 0 1.8-3 2.6-5.5.4-1.3 1-2 2-2s1.6.7 2 2c.8 2.5 1 5.5 2.6 5.5 1.4 0 1.8-1.6 2.4-4 1-4 3-6 3-10 0-3.5-2-6-5-6-2.4 0-3.4 1.4-5 1.4S15.4 11 13 11z" fill="#fff"/></svg>`,
  pharmacy: `<svg width="40" height="40" viewBox="0 0 40 40"><circle cx="20" cy="20" r="19" fill="#2d6a4f"/><text x="20" y="27" text-anchor="middle" font-family="Caladea, serif" font-size="20" font-style="italic" font-weight="700" fill="#fff">Rx</text></svg>`,
  lab: `<svg width="40" height="40" viewBox="0 0 40 40"><rect x="1" y="1" width="38" height="38" fill="none" stroke="#3a3a3a" stroke-width="2"/><path d="M16 8h8M18 8v9l-7 13c-.8 1.5.2 3 2 3h14c1.8 0 2.8-1.5 2-3l-7-13V8" fill="none" stroke="#3a3a3a" stroke-width="2"/><path d="M13.5 26h13" stroke="#3a3a3a" stroke-width="2"/></svg>`,
  physician: `<svg width="40" height="40" viewBox="0 0 40 40"><rect width="40" height="40" rx="20" fill="#5a6670"/><path d="M17 9h6v8h8v6h-8v8h-6v-8H9v-6h8z" fill="#fff"/></svg>`,
};
const orgs = {
  clinic: { name: "Tanner College of Dental Medicine", sub: "Department of Periodontics · Student Teaching Clinic", addr: "Clinic Building, Suite 200 · Pikeville, KY 41501", tel: "Tel (606) 555-0162 · Fax (606) 555-0163", color: "#1d3557" },
  pharmacy: { name: "Laurel Fork Pharmacy", sub: "Community Pharmacy · Est. 1987", addr: "412 Main Street · Laurel Fork, KY 41599", tel: "Tel (606) 555-0118", color: "#2d6a4f" },
  lab: { name: "Cumberland Ridge Clinical Laboratory", sub: "CAP Accredited · CLIA 99D9990624", addr: "88 Hospital Drive · Cumberland Ridge, KY 41598", tel: "Client Services (606) 555-0140", color: "#3a3a3a" },
  physician: { name: "Ridgeview Family Medicine", sub: "Internal Medicine & Primary Care", addr: "1210 Ridgeview Parkway, Suite B · Cumberland Ridge, KY 41598", tel: "Tel (606) 555-0175 · Fax (606) 555-0176", color: "#5a6670" },
};
function letterhead(key, right = "") {
  const o = orgs[key];
  return `<div class="lh" style="border-bottom:2.5px solid ${o.color}">${emblem[key]}<div><div class="org" style="color:${o.color}">${o.name}</div><div class="addr">${o.sub}<br>${o.addr} · ${o.tel}</div></div><div class="right">${right}</div></div>`;
}
const phi = `<div class="phi">Confidential · Contains protected health information</div>`;
const ptBanner = (extra = ["Visit", "11/02/2026"]) => `<div class="pt"><div><b>Patient name</b>Delaney, Robert</div><div><b>Date of birth</b>${P.dob}</div><div><b>Age / Sex</b>${P.age} / M</div><div><b>MRN</b><span class="mono">${P.id}</span></div><div><b>${extra[0]}</b>${extra[1]}</div></div>`;

/* ------------------------------------------------------------- Station 3 */
function medHistory() {
  const left = [
    ["Heart disease, heart attack or angina", 0], ["High blood pressure", 1], ["Stroke", 0], ["Artificial heart valve or joint", 0],
    ["Diabetes or high blood sugar", 1], ["Thyroid disease", 0], ["Kidney disease", 0], ["Liver disease or hepatitis", 0],
    ["Asthma or lung disease", 0], ["Bleeding disorder or anemia", 0], ["High cholesterol", 1], ["Cancer, radiation or chemotherapy", 0],
  ];
  const right = [
    ["Do you currently smoke or use tobacco?", 1], ["Do you drink alcohol?", 1], ["Are you under a physician's care now?", 1],
    ["Hospitalized in the last 5 years?", 0], ["Do your gums bleed when you brush?", 1], ["Have you lost a tooth because it was loose?", 1],
    ["Do you have a dry mouth?", 0], ["Bad breath or a bad taste in your mouth?", 1], ["Ever taken a bisphosphonate (bone medication)?", 0], ["Any trouble chewing, or has your bite changed?", 0], ["Have any teeth shifted, spread apart or flared?", 0], ["Pregnant or nursing?", null],
  ];
  const yn = (rows) => `<table class="yn"><tr><th></th><th class="c">Yes</th><th class="c">No</th></tr>${rows.map(([q, v]) => `<tr><td>${q}</td><td class="c">${v === null ? "<span class='muted'>N/A</span>" : cb(v === 1)}</td><td class="c">${v === null ? "" : cb(v === 0)}</td></tr>`).join("")}</table>`;
  return page(`${letterhead("clinic", "Form PER-101<br>Health History Questionnaire")}${phi}
    <div class="doctitle">Medical History</div>${ptBanner(["Date completed", "11/02/2026"])}
    <div class="sect">Reason for today's visit</div><p class="hand">${P.chief}</p>
    <div class="row" style="margin-top:2px;gap:18px">
      <div class="grow"><div class="sect">Have you ever had…</div>${yn(left)}</div>
      <div class="grow"><div class="sect">Habits and dental history</div>${yn(right)}</div>
    </div>
    <div class="sect">Please explain any “yes” answers</div>
    <table class="kv">
      <tr><td>Diabetes</td><td class="hand">Type 2, found in 2019. Doctor says my sugar is still too high.</td></tr>
      <tr><td>Blood pressure / cholesterol</td><td class="hand">Take pills for both.</td></tr>
      <tr><td>Tobacco</td><td class="hand">Cigarettes since my early 20s. Trying to cut back.</td></tr>
      <tr><td>Alcohol</td><td class="hand">2–3 beers on weekends.</td></tr>
      <tr><td>Lost tooth</td><td class="hand">Upper left back tooth pulled in 2023. It got loose and the gum was swollen.</td></tr>
      <tr><td>Allergies</td><td class="hand">Penicillin (hives as a kid). No latex allergy.</td></tr>
      <tr><td>Physician</td><td class="hand">Dr. Elena Ward, Ridgeview Family Medicine. Last seen October 2026.</td></tr>
      <tr><td>Family history</td><td class="hand">Father has type 2 diabetes. Mother lost most of her teeth by 55.</td></tr>
    </table>
    <p style="font-size:7.6pt;margin-top:10px" class="muted">I certify that the information above is complete and correct to the best of my knowledge. I will tell the clinic about any change in my health or medications.</p>
    <div class="sig"><div><span class="hand" style="font-size:13pt">Robert Delaney</span><small>Patient signature</small></div><div style="flex:.5"><span class="hand">11/02/2026</span><small>Date</small></div><div><span class="hand">K. Morales, D3</span><small>Reviewed by (student provider)</small></div></div>`);
}

function medList() {
  const meds = [
    ["2611-0482", "Metformin ER 500 mg tablet", "Take 2 tablets (1,000 mg) by mouth twice daily with meals", "E. Ward, MD", "10/21/26", "3"],
    ["2610-9917", "Glipizide 5 mg tablet", "Take 1 tablet by mouth once daily before breakfast", "E. Ward, MD", "10/21/26", "5"],
    ["2609-3350", "Lisinopril 20 mg tablet", "Take 1 tablet by mouth once daily", "E. Ward, MD", "10/02/26", "2"],
    ["2609-3351", "Atorvastatin 20 mg tablet", "Take 1 tablet by mouth at bedtime", "E. Ward, MD", "09/28/26", "2"],
  ];
  return page(`${letterhead("pharmacy", "Patient Medication Profile<br>Printed 11/01/2026 14:32")}${phi}
    <div class="doctitle">Medication Profile</div>${ptBanner(["Phone on file", "(606) 555-0199"])}
    <div class="sect">Active prescriptions</div>
    <table class="grid"><tr><th>Rx #</th><th>Drug and strength</th><th>Directions (sig)</th><th>Prescriber</th><th>Last fill</th><th>Refills</th></tr>
    ${meds.map((m) => `<tr><td class="mono">${m[0]}</td><td><b>${m[1]}</b></td><td>${m[2]}</td><td>${m[3]}</td><td class="mono">${m[4]}</td><td class="mono">${m[5]}</td></tr>`).join("")}</table>
    <div class="sect">Over-the-counter (patient reported)</div>
    <table class="grid"><tr><th>Product</th><th>Use</th><th>Frequency</th></tr><tr><td><b>Ibuprofen 200 mg</b></td><td>Back pain, tooth pain</td><td>2 tablets as needed, about 3 times a week</td></tr></table>
    <div class="sect">Allergies and clinical alerts</div>
    <table class="kv">
      <tr><td>Drug allergy</td><td><b>Penicillin</b> · reaction: hives (childhood)</td></tr>
      <tr><td>Counseling 10/21/2026</td><td>Glipizide started. Counseled on low blood sugar risk if meals are skipped; keep glucose tablets on hand.</td></tr>
      <tr><td>Tobacco cessation</td><td>Nicotine replacement offered at pickup 10/21/2026. Patient declined.</td></tr>
      <tr><td>Adherence</td><td>Diabetes medications filled on time. Atorvastatin filled 9 days late in September.</td></tr>
    </table>
    <div class="sig" style="margin-top:22px"><div><span class="hand">J. Whitaker, PharmD</span><small>Pharmacist</small></div><div style="flex:.6"><span class="mono">KY RPh 019944</span><small>License</small></div></div>`);
}

function labReport() {
  const rows = [
    ["grp", "HEMOGLOBIN A1C"],
    ["Hemoglobin A1c", "8.2", "H", "%", "4.0-5.6"],
    ["Estimated Average Glucose", "189", "", "mg/dL", ""],
    ["grp", "COMPREHENSIVE METABOLIC (SELECTED)"],
    ["Glucose, Fasting", "168", "H", "mg/dL", "70-99"],
    ["Creatinine", "0.9", "", "mg/dL", "0.7-1.3"],
    ["eGFR", "98", "", "mL/min/1.73m2", ">60"],
    ["grp", "LIPID PANEL"],
    ["Cholesterol, Total", "212", "H", "mg/dL", "<200"],
    ["LDL Cholesterol, Calc", "131", "H", "mg/dL", "<100"],
    ["HDL Cholesterol", "38", "L", "mg/dL", ">40"],
    ["Triglycerides", "215", "H", "mg/dL", "<150"],
    ["grp", "CBC WITH DIFFERENTIAL (SELECTED)"],
    ["WBC", "7.8", "", "x10E3/uL", "4.0-10.5"],
    ["Hemoglobin", "14.6", "", "g/dL", "13.5-17.5"],
    ["Platelets", "252", "", "x10E3/uL", "150-400"],
  ];
  return page(`<div class="labdoc">${letterhead("lab", "<span class='final'>FINAL REPORT</span>")}${phi}
    <table class="kv" style="font-family:var(--mono);font-size:8.2pt;margin-bottom:8px">
      <tr><td>Patient</td><td>DELANEY, ROBERT · DOB ${P.dob} · M · MRN ${P.id}</td></tr>
      <tr><td>Ordering provider</td><td>WARD, ELENA MD · Ridgeview Family Medicine</td></tr>
      <tr><td>Accession</td><td>CR26-110284 · Specimen: Whole blood / Serum · Fasting: Y</td></tr>
      <tr><td>Collected / Received</td><td>10/14/2026 07:42 · 10/14/2026 09:15</td></tr>
      <tr><td>Reported</td><td>10/15/2026 11:06</td></tr></table>
    <table class="grid"><tr><th>Test</th><th>Result</th><th>Flag</th><th>Units</th><th>Reference interval</th></tr>
    ${rows.map((r) => (r[0] === "grp" ? `<tr class="grp"><td colspan="5">${r[1]}</td></tr>` : `<tr><td>${r[0]}</td><td class="${r[2] ? "flag" : ""}">${r[1]}</td><td class="flag">${r[2]}</td><td>${r[3]}</td><td>${esc(r[4])}</td></tr>`)).join("")}</table>
    <p style="margin-top:12px;font-size:7.8pt;line-height:1.5">COMMENT (HbA1c): &lt;5.7% Normal · 5.7-6.4% Increased risk (prediabetes) · &gt;=6.5% Consistent with diabetes. Glycemic goal for most adults with diabetes: &lt;7.0%. Reflects average glycemia over the preceding 2-3 months.</p>
    <p style="margin-top:8px;font-size:7.8pt">Flags: H = High · L = Low. Results electronically verified by S. Mullins, MLS(ASCP).</p>
    <p style="margin-top:4px;font-size:7.8pt">Laboratory Director: R. Okafor, MD, PhD</p></div>`);
}

function physicianNote() {
  return page(`${letterhead("physician", "Office Visit Note")}${phi}
    <div class="doctitle">Progress Note</div>${ptBanner(["Date of service", "10/18/2026"])}
    <table class="kv" style="margin-bottom:6px"><tr><td>Provider</td><td>Elena Ward, MD</td></tr><tr><td>Visit type</td><td>Follow-up: type 2 diabetes, hypertension</td></tr><tr><td>Copy to</td><td>Tanner College of Dental Medicine, Department of Periodontics (referral)</td></tr></table>
    <div class="sect">Subjective</div>
    <p>48-year-old man with type 2 diabetes (diagnosed 2019), hypertension and hyperlipidemia. Reports good adherence to metformin; admits frequent snacking on the road. Gums have bled with brushing for several months, and a lower right molar “feels loose.”</p>
    <div class="sect">Social history</div>
    <p>Current smoker, <b>approximately 12 cigarettes per day</b> for about 25 years (≈15 pack-years). Cut down from one pack a day; has not quit. Alcohol: 2–3 beers on weekends. Occupation: long-haul truck driver.</p>
    <div class="sect">Objective</div>
    <p>BP 138/86 · HR 78 · BMI 31.2. Diabetic foot exam normal. Labs 10/14/2026: HbA1c <b>8.2%</b> (7.6% in 04/2026); fasting glucose 168 mg/dL; LDL 131 mg/dL.</p>
    <div class="sect">Assessment and plan</div>
    <ol style="margin:0;padding-left:18px;line-height:1.55">
      <li>Type 2 diabetes mellitus, <b>not at goal</b>. Start glipizide 5 mg daily; continue metformin ER. Repeat HbA1c in 3 months; goal below 7%.</li>
      <li>Tobacco use disorder. Cessation counseling, 5 minutes. Declined nicotine replacement today.</li>
      <li>Essential hypertension, near goal. Continue lisinopril 20 mg.</li>
      <li>Gingival bleeding, mobile tooth. <b>Referred to periodontics for evaluation.</b> Periodontal inflammation may worsen glycemic control; please send findings.</li>
    </ol>
    <div class="sig" style="margin-top:22px"><div><span class="hand" style="font-size:12pt">Elena Ward, MD</span><small>Electronically signed 10/18/2026 16:20</small></div></div>`);
}

function riskForm(A = null) {
  const f = (label, h = 24, v) => `<div class="grow"><div style="font-size:8.4pt;font-weight:600;margin-bottom:3px">${label}</div><div class="write" style="min-height:${h}px;height:auto">${ans(v)}</div></div>`;
  const k = !!A;
  return page(`${k ? gmbar("Answer key · Form PER-114") : ""}${letterhead("clinic", "Form PER-114<br>Risk Assessment")}${phi}
    <div class="doctitle">Periodontal Risk Assessment</div>${ptBanner(["Date", "11/02/2026"])}
    <div style="display:flex;flex-direction:column;gap:10px">
      <div class="sect" style="margin:4px 0 0">Systemic and behavioral risk factors</div>
      <div class="row">${f("Relevant systemic condition", 44, A?.cond)}${f("Most recent HbA1c", 44, A?.a1c)}${f("Cigarettes per day", 44, A?.cigs)}</div>
      <div><div style="font-size:8.4pt;font-weight:600;margin-bottom:4px">Grade modifiers present</div>
        <div>${cb(k, k)} HbA1c 7.0% or higher &nbsp;&nbsp;&nbsp; ${cb(k, k)} 10 or more cigarettes per day &nbsp;&nbsp;&nbsp; ${cb(0)} None</div></div>
      <div class="sect" style="margin:6px 0 0">Alerts for treatment</div>
      ${f("Allergies", 44, A?.allergy)}
      ${f("Medications that affect dental treatment", 56, A?.meds)}
      <div class="sect" style="margin:6px 0 0">Clinical impact</div>
      ${f("How may these findings affect periodontal disease progression and healing?", 170, A?.impact)}
    </div>
    <div class="sig" style="margin-top:22px"><div><div class="line"></div><small>Student provider(s)</small></div><div style="flex:.6"><div class="line"></div><small>Faculty</small></div></div>`);
}

/* ------------------------------------------------------------- Station 4 */
const MAX = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16];
const MAND = [32, 31, 30, 29, 28, 27, 26, 25, 24, 23, 22, 21, 20, 19, 18, 17];
const rightSide = (n) => (n >= 1 && n <= 8) || (n >= 25 && n <= 32);
const order = (n) => (rightSide(n) ? [0, 1, 2] : [2, 1, 0]);

function chartArch(list, maxillary, answers) {
  const cells = (fn) => list.map((n) => {
    const d = teeth[n];
    return order(n).map((i, j) => {
      const first = j === 0 ? " t0" : "";
      if (!d) return `<td class="miss${first}"></td>`;
      return fn(d, n, i, first);
    }).join("");
  }).join("");
  const whole = (fn) => list.map((n) => { const d = teeth[n]; return d ? `<td colspan="3" class="t0">${fn(d, n)}</td>` : `<td colspan="3" class="miss t0"></td>`; }).join("");
  const siteNames = (s) => cells((d, n, i, first) => `<td class="site${first}">${["D", s === "F" ? "B" : "L", "M"][i]}</td>`);
  const val = (s, key) => cells((d, n, i, first) => {
    const v = d[s][key][i];
    const pdc = key === "pd" ? (v >= 6 ? " pd6" : v >= 5 ? " pd5" : "") : "";
    return `<td class="${first}${pdc}">${key === "gm" ? (v > 0 ? "+" + v : String(v)) : v}</td>`;
  });
  const calRow = (s) => cells((d, n, i, first) => `<td class="${first}"${answers ? ' style="font-weight:700"' : ""}>${answers ? cal(d[s].pd[i], d[s].gm[i]) : ""}</td>`);
  const bop = (s) => cells((d, n, i, first) => `<td class="${first}"><span class="bop">${d["bop" + s][i] ? "●" : ""}</span></td>`);
  const tn = list.map((n) => `<td colspan="3" class="tn t0 ${teeth[n] ? "" : "miss"}">${n}</td>`).join("");
  const rowsF = [
    `<tr><td class="rl">Mobility</td>${whole((d) => d.mob || "")}</tr>`,
    `<tr><td class="rl">Furcation</td>${whole((d) => (d.furc ? `<b>${d.furc}</b>` : ""))}</tr>`,
    `<tr><td class="rl">Buccal site</td>${siteNames("F")}</tr>`,
    `<tr><td class="rl">Gingival margin</td>${val("F", "gm")}</tr>`,
    `<tr><td class="rl"><b>Probing depth</b></td>${val("F", "pd")}</tr>`,
    `<tr><td class="rl"><b>CAL</b></td>${calRow("F")}</tr>`,
    `<tr><td class="rl">Bleeding</td>${bop("F")}</tr>`,
  ];
  const rowsL = [
    `<tr><td class="rl">Bleeding</td>${bop("L")}</tr>`,
    `<tr><td class="rl"><b>CAL</b></td>${calRow("L")}</tr>`,
    `<tr><td class="rl"><b>Probing depth</b></td>${val("L", "pd")}</tr>`,
    `<tr><td class="rl">Gingival margin</td>${val("L", "gm")}</tr>`,
    `<tr><td class="rl">${maxillary ? "Palatal" : "Lingual"} site</td>${siteNames("L")}</tr>`,
  ];
  const tooth = `<tr><td class="rl">Tooth</td>${tn}</tr>`;
  const body = maxillary ? [...rowsF, tooth, ...rowsL] : [...rowsL.slice().reverse(), tooth, ...rowsF.slice().reverse()];
  return `<table class="chart"><colgroup><col style="width:0.78in">${list.map(() => "<col><col><col>").join("")}</colgroup>${body.join("")}</table>`;
}

function perioChart(answers = false) {
  return page(`${letterhead("clinic", `Form PER-120<br>Comprehensive Periodontal Examination${answers ? "<br><b style='color:#b3261e'>ANSWER KEY · CAL completed</b>" : ""}`)}
    <div class="row" style="align-items:center;margin:6px 0 6px"><div class="doctitle" style="margin:0">Periodontal Chart</div>
      <div class="pt" style="margin:0 0 0 auto;flex:1;max-width:7.4in"><div><b>Patient name</b>Delaney, Robert</div><div><b>Date of birth</b>${P.dob}</div><div><b>Age / Sex</b>48 / M</div><div><b>MRN</b>${P.id}</div><div><b>Exam date</b>11/02/2026</div></div></div>
    <div style="font-size:7.4pt;margin-bottom:5px"><b>Missing:</b> #1, #16, #17, #32 (third molars, extracted age 19, impacted) · <b>#14</b> (extracted 2023, mobile tooth with gingival swelling) &nbsp;·&nbsp; <b>Occlusion/function:</b> stable; no drifting, flaring or bite collapse; no masticatory complaints; #14 ridge without significant defect</div>
    <div style="font:700 7pt var(--sans);letter-spacing:.1em;margin:2px 0">MAXILLARY</div>
    ${chartArch(MAX, true, answers)}
    <div style="font:700 7pt var(--sans);letter-spacing:.1em;margin:7px 0 2px">MANDIBULAR</div>
    ${chartArch(MAND, false, answers)}
    <div class="row" style="margin-top:6px;font-size:7pt;align-items:flex-end">
      <div class="grow muted">Gingival margin recorded relative to the CEJ: negative = apical (recession), positive = coronal. CAL = PD − GM. Bold = 5 mm; <span style="color:var(--red);font-weight:700">red</span> = 6 mm or more; <span style="color:var(--red)">●</span> = bleeding on probing. Furcation: Glickman class. Mobility: Miller.</div>
      <div style="width:2.1in"><div class="line" style="height:16px"><span class="hand" style="font-size:9pt">K. Morales, D3</span></div><small style="font-size:6.5pt" class="muted">Examiner</small></div>
      <div style="width:2.1in"><div class="line" style="height:16px"><span class="hand" style="font-size:9pt">L. Chen, DDS, MS</span></div><small style="font-size:6.5pt" class="muted">Faculty verification</small></div>
    </div>`, "land");
}

function calFigure(pd, gm) {
  // Side view, 12 px per mm. Tooth on the left half, all line labels on the right, measurement brackets on the far left.
  const k = 12, cej = 62, gmY = cej - gm * k, base = gmY + pd * k, H = 210;
  const tx = 96, tw = 30, gx = tx + tw;                       // tooth x, width, gingiva starts at the root surface
  const lab = (y, txt, col, w = 600) => `<text x="214" y="${y + 3.5}" font-size="10" font-family="Inter" font-weight="${w}" fill="${col}">${txt}</text>`;
  const bracket = (y1, y2, x, txt, col) => `<g stroke="${col}" stroke-width="1.5"><line x1="${x}" y1="${y1}" x2="${x}" y2="${y2}"/><line x1="${x - 5}" y1="${y1}" x2="${x + 5}" y2="${y1}"/><line x1="${x - 5}" y1="${y2}" x2="${x + 5}" y2="${y2}"/></g>
    <line x1="${x + 5}" y1="${y1}" x2="${tx}" y2="${y1}" stroke="${col}" stroke-width=".8" stroke-dasharray="2 2"/><line x1="${x + 5}" y1="${y2}" x2="${tx}" y2="${y2}" stroke="${col}" stroke-width=".8" stroke-dasharray="2 2"/>
    <text x="${x - 8}" y="${(y1 + y2) / 2 + 4}" text-anchor="end" font-size="10.5" font-family="Inter" font-weight="700" fill="${col}">${txt}</text>`;
  // Keep the three right-hand labels from touching each other.
  const ys = [{ y: cej, t: "CEJ", c: "#15202b" }, { y: gmY, t: "Gingival margin", c: "#b3261e" }, { y: base, t: "Base of pocket", c: "#1d3557" }].sort((p, q) => p.y - q.y);
  for (let i = 1; i < ys.length; i++) ys[i].ly = Math.max(ys[i].y, (ys[i - 1].ly ?? ys[i - 1].y) + 14);
  ys[0].ly = ys[0].y;
  return `<svg viewBox="0 0 300 ${H}" width="2.6in" height="${(2.6 * H) / 300}in">
    <rect x="${tx}" y="0" width="${tw}" height="${cej}" fill="#f4f1e8" stroke="#15202b"/>
    <rect x="${tx}" y="${cej}" width="${tw}" height="${H - cej}" fill="#e8dcc0" stroke="#15202b"/>
    <path d="M${gx} ${gmY} q 34 4 52 26 L ${gx + 52} ${H} L ${gx} ${H} Z" fill="#e9b7ae"/>
    <line x1="${gx}" y1="${cej}" x2="206" y2="${cej}" stroke="#15202b" stroke-dasharray="4 3"/>
    <line x1="${gx}" y1="${gmY}" x2="206" y2="${gmY}" stroke="#b3261e" stroke-width="1.4"/>
    <line x1="${gx}" y1="${base}" x2="206" y2="${base}" stroke="#1d3557" stroke-width="1.4"/>
    ${ys.map((o) => (o.ly !== o.y ? `<line x1="206" y1="${o.y}" x2="212" y2="${o.ly}" stroke="${o.c}" stroke-width=".8"/>` : "") + lab(o.ly, o.t, o.c)).join("")}
    ${bracket(gmY, base, 80, `PD ${pd}`, "#1d3557")}
    ${gm !== 0 ? bracket(Math.min(cej, gmY), Math.max(cej, gmY), 40, `${Math.abs(gm)} mm`, "#b3261e") : ""}
  </svg>`;
}

function measurements() {
  const block = (c) => `<div class="row" style="border:1px solid var(--rule);padding:10px 12px;align-items:center;gap:18px">${calFigure(c.pd, c.gm)}
    <div class="grow"><div style="font:700 7.4pt var(--sans);letter-spacing:.1em;color:var(--muted)">MEASUREMENT ${c.id}</div><div style="font-size:13pt;font-weight:700;margin:2px 0 6px">Tooth #${c.tooth} · ${c.site}</div>
    <table class="kv"><tr><td>Probing depth</td><td class="mono"><b>${c.pd} mm</b></td></tr><tr><td>Gingival margin</td><td class="mono"><b>${c.gm > 0 ? "+" : ""}${c.gm} mm</b></td></tr><tr><td><b style="color:var(--ink)">CAL</b></td><td><span class="write" style="width:1.3in;height:36px;display:inline-block;vertical-align:middle"></span> mm</td></tr></table></div></div>`;
  return page(`${letterhead("clinic", "Form PER-121<br>Supplemental Measurements")}${phi}
    <div class="doctitle">Supplemental Clinical Measurements</div>${ptBanner(["Recorded", "11/02/2026"])}
    <div style="display:flex;flex-direction:column;gap:12px">${calCards.map(block).join("")}</div>
    <div class="sig" style="margin-top:20px"><div><span class="hand">K. Morales, D3</span><small>Recorded by</small></div><div><span class="hand">L. Chen, DDS, MS</span><small>Verified by</small></div></div>`);
}

const asset = (f) => `data:image/jpeg;base64,${fs.readFileSync(new URL(`./assets/${f}`, import.meta.url)).toString("base64")}`;
const FILMS = {
  R1: { file: "R1_maxillary_horizontal_bone_loss.jpg", cap: "Panoramic detail · maxillary anterior and premolar region", credit: "Geaninamiu, “Parodontită.jpg”, CC BY-SA 4.0" },
  R2: { file: "R2_mandibular_angular_defect.jpg", cap: "Periapical · mandibular premolar region", credit: "Shaimaa Abdellatif, “Bone loss in periapical xray.jpg”, CC BY-SA 4.0" },
  R3: { file: "R3_mandibular_molar_furcation.jpg", cap: "Periapical · mandibular right molars", credit: "DRosenbach, “-18 furcation.jpg”, CC BY-SA 3.0" },
};
function radiographs() {
  const film = (k, h) => `<div><div style="background:#0b0f11;padding:6px;display:flex;justify-content:center"><img src="${asset(FILMS[k].file)}" style="height:${h};max-width:100%;display:block"></div><div style="font-size:7.8pt;margin-top:2px"><b>${k}</b> · ${FILMS[k].cap}</div></div>`;
  return page(`${letterhead("clinic", "Oral & Maxillofacial Radiology<br>Acquired 11/02/2026")}${phi}
    <div class="doctitle" style="margin-bottom:6px">Radiographic Examination</div>${ptBanner(["Exposures", "Selected images"])}
    <div style="display:grid;grid-template-columns:2.75in 1fr;gap:10px">
      ${film("R2", "4.05in")}
      <div style="display:flex;flex-direction:column;gap:8px">${film("R1", "1.78in")}${film("R3", "1.78in")}</div>
    </div>
    <div class="sect">Interpretation</div>
    <table class="grid" style="font-size:8.8pt">
      <tr><td style="width:16%;font-weight:700">Full-mouth series</td><td>Greatest bone loss at <b>#3 mesial, approximately ${radiograph.worstPct}% of root length</b> (middle third). Angular defect 3 mm or more on <b>#19 distal</b>. Furcation involvement on <b>#30</b>. Selected images shown above.</td></tr>
    </table>
    <div class="sig" style="margin-top:12px"><div><span class="hand">M. Patel, DMD, MS</span><small>Interpreting radiologist</small></div><div style="flex:.6"><span class="hand">11/03/2026</span><small>Date</small></div></div>
    <p style="font-size:6pt;color:#8a949b;margin-top:8px">Images via Wikimedia Commons, cropped and converted to grayscale: R1 ${FILMS.R1.credit}; R2 ${FILMS.R2.credit}; R3 ${FILMS.R3.credit}. Adapted images shared under the same licenses.</p>`);
}

function classificationRef() {
  return page(`${letterhead("clinic", "Clinic Reference Card<br>Rev. 08/2026")}
    <div class="doctitle" style="margin-top:10px">Grading of Periodontitis</div>
    <p class="muted" style="margin-top:-6px;margin-bottom:6px">2017 World Workshop classification (AAP/EFP, published 2018). Grade describes the rate of progression and the risk of future progression.</p>
    <div class="sect">Grade · assume Grade B unless evidence points otherwise</div>
    <table class="grid"><tr><th>Grade</th><th>Direct evidence (5 years)</th><th>Bone loss ÷ age</th><th>Phenotype</th><th>Smoking</th><th>Diabetes</th></tr>
      <tr><td><b>A</b> Slow</td><td>No bone loss</td><td>&lt;0.25</td><td>Heavy biofilm, low destruction</td><td>Non-smoker</td><td>Normoglycemic</td></tr>
      <tr><td><b>B</b> Moderate</td><td>&lt;2 mm</td><td>0.25–1.0</td><td>Destruction matches biofilm</td><td>&lt;10 cigarettes/day</td><td>HbA1c &lt;7.0%</td></tr>
      <tr><td><b>C</b> Rapid</td><td>≥2 mm</td><td>&gt;1.0</td><td>Destruction exceeds biofilm</td><td>≥10 cigarettes/day</td><td>HbA1c ≥7.0%</td></tr></table>
    <p style="font-size:8.4pt;margin-top:4px"><b>Bone loss ÷ age:</b> radiographic bone loss at the worst site as a percentage of root length, divided by the patient's age. <b>Grade modifiers:</b> smoking and diabetes meeting the Grade C threshold shift the grade to C.</p>
    <div class="sect">Extent and distribution</div>
    <p>Localized: &lt;30% of teeth · Generalized: ≥30% of teeth · Molar/incisor pattern.</p>
    <div style="border:1.5px solid var(--ink);padding:6px 10px;margin-top:10px"><b>Diagnostic statement:</b> <span class="mono">[Localized / Generalized] periodontitis, Stage __, Grade __</span></div>`);
}

function diagnosisWorksheet(A = null) {
  const k = !!A;
  const w = (wd = "0.7in", v) => `<span class="write" style="display:inline-block;min-width:calc(${wd} * 1.45);height:30px;vertical-align:-11px;text-align:center;line-height:26px">${ans(v)}</span>`;
  const c = (on) => cb(k && on, k);
  const row = (inner) => `<div style="margin:${k ? 3 : 6}px 0;line-height:${k ? 1.6 : 1.9}">${inner}</div>`;
  const site = (h) => { const d = teeth[h.tooth][h.s]; return cal(d.pd[h.i], d.gm[h.i]); };
  return page(`${k ? gmbar("Answer key · Form PER-125") : ""}${letterhead("clinic", "Form PER-125<br>Diagnosis Worksheet")}${phi}
    <div class="doctitle">Periodontal Diagnosis Worksheet</div>${ptBanner(["Date", "11/02/2026"])}
    <div class="sect">1 · Supplemental measurements (Form PER-121)</div>
    ${row(`Measurement A CAL ${w("0.7in", k && cal(calCards[0].pd, calCards[0].gm))} mm`)}
    <div class="sect">2 · Periodontal chart (Form PER-120)</div>
    <table class="grid"><tr>${highlighted.map((h) => `<th style="text-align:center">${h.label}</th>`).join("")}</tr><tr>${highlighted.map((h) => `<td style="text-align:center;padding:6px">CAL ${w("0.45in", k && site(h))}</td>`).join("")}</tr></table>
    ${row(`Worst interdental CAL ${w("0.7in", k && stats.worst)} mm at tooth ${w("0.6in", k && "#3 MB")} &nbsp;&nbsp; Teeth lost due to periodontitis ${w("0.5in", k && "1 (#14)")}`)}
    ${row(`Teeth with interdental CAL ≥3 mm: <b>${stats.affected} of ${stats.present}</b> present = ${w("0.55in", k && stats.pct)} % &nbsp;→&nbsp; ${c(0)}Localized &nbsp;${c(1)}Generalized`)}
    <div class="sect">3 · Radiographic findings</div>
    ${row(`Worst bone loss ${w("0.55in", k && radiograph.worstPct)} % at ${w("0.9in", k && "#3 mesial")} &nbsp;&nbsp; Reaches ${c(0)}coronal ⅓ ${c(1)}middle ⅓ ${c(0)}apical ⅓`)}
    ${row(`Complexity factors: ${c(1)}PD ≥6 mm &nbsp;${c(1)}Vertical bone loss ≥3 mm &nbsp;${c(1)}Class II/III furcation &nbsp;${c(0)}None`)}
    <div class="sect">4 · Stage and grade</div>
    ${row(`<b>Stage</b> &nbsp;${c(0)} I &nbsp;${c(0)} II &nbsp;${c(1)} III &nbsp;${c(0)} IV`)}
    ${row(`Bone loss ÷ age: ${w("0.5in", k && radiograph.worstPct)} % ÷ ${w("0.5in", k && P.age)} yr = ${w("0.6in", k && "0.94")}`)}
    ${row(`Grade modifiers (Form PER-114): HbA1c ${w("0.55in", k && "8.2%")} · cigarettes/day ${w("0.5in", k && "12")}`)}
    ${row(`<b>Grade</b> &nbsp;${c(0)} A &nbsp;${c(0)} B &nbsp;${c(1)} C`)}
    <div class="sect">5 · Diagnosis</div>
    <div class="write" style="height:${k ? 32 : 46}px">${ans(k && "Generalized periodontitis, Stage III, Grade C")}</div>
    <div style="border:1.5px solid var(--ink);margin-top:14px;padding:8px 12px;display:flex;align-items:center;gap:16px">
      <div class="grow"><b>Case code</b><div class="muted" style="font-size:8pt">Measurement A CAL · Stage · Grade (A = 1, B = 2, C = 3)</div></div>
      ${lockStation4().split("").map((d) => `<div class="write" style="width:0.7in;height:${k ? "0.55in" : "0.75in"};display:grid;place-items:center">${k ? `<span class="ans" style="font-size:22pt">${d}</span>` : ""}</div>`).join("")}</div>`);
}

/* ------------------------------------------------------------- Station 6 */
const icons = {
  brush: `<svg viewBox="0 0 120 80" width="1.5in"><rect x="10" y="44" width="78" height="12" rx="6" fill="none" stroke="#1d3557" stroke-width="4"/><rect x="88" y="34" width="22" height="18" rx="3" fill="none" stroke="#1d3557" stroke-width="4"/>${[0, 1, 2, 3].map((k) => `<line x1="${92 + k * 5}" y1="34" x2="${92 + k * 5}" y2="22" stroke="#1d3557" stroke-width="3"/>`).join("")}</svg>`,
  curette: `<svg viewBox="0 0 120 80" width="1.5in"><rect x="8" y="36" width="70" height="10" rx="5" fill="none" stroke="#1d3557" stroke-width="4"/><path d="M78 41 L 96 41 Q 106 41 104 30 Q 102 22 94 24" fill="none" stroke="#1d3557" stroke-width="4" stroke-linecap="round"/></svg>`,
  probe: `<svg viewBox="0 0 120 80" width="1.5in"><rect x="8" y="20" width="62" height="10" rx="5" fill="none" stroke="#1d3557" stroke-width="4"/><path d="M70 25 L 92 25 Q 98 25 98 32 L 98 70" fill="none" stroke="#1d3557" stroke-width="4" stroke-linecap="round"/>${[0, 1, 2].map((k) => `<line x1="93" y1="${44 + k * 9}" x2="103" y2="${44 + k * 9}" stroke="#1d3557" stroke-width="3"/>`).join("")}</svg>`,
  referral: `<svg viewBox="0 0 120 80" width="1.5in"><rect x="10" y="16" width="44" height="52" rx="4" fill="none" stroke="#1d3557" stroke-width="4"/><line x1="18" y1="30" x2="46" y2="30" stroke="#1d3557" stroke-width="3"/><line x1="18" y1="40" x2="46" y2="40" stroke="#1d3557" stroke-width="3"/><line x1="18" y1="50" x2="38" y2="50" stroke="#1d3557" stroke-width="3"/><path d="M64 42 L 102 42 M 90 30 L 104 42 L 90 54" fill="none" stroke="#1d3557" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  calendar: `<svg viewBox="0 0 120 80" width="1.5in"><rect x="28" y="14" width="64" height="56" rx="5" fill="none" stroke="#1d3557" stroke-width="4"/><line x1="28" y1="28" x2="92" y2="28" stroke="#1d3557" stroke-width="4"/>${[0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => `<rect x="${36 + c * 13}" y="${35 + r * 11}" width="7" height="6" fill="#9fb3c8"/>`).join("")).join("")}<path d="M40 8 v 12 M 80 8 v 12" stroke="#1d3557" stroke-width="4" stroke-linecap="round"/></svg>`,
};

function caseSummary(A = null) {
  const f = (l, h = 24, v) => `<tr><td>${l}</td><td><div class="write" style="min-height:${h}px;height:auto">${ans(v)}</div></td></tr>`;
  return page(`${A ? gmbar("Answer key · Form PER-130") : ""}${letterhead("clinic", "Form PER-130<br>Treatment Planning")}${phi}
    <div class="doctitle">Case Summary for Treatment Planning</div>${ptBanner(["Case conference", "11/09/2026"])}
    <div class="sect">History</div>
    <table class="kv"><tr><td>Chief complaint</td><td>${P.chief}</td></tr>
      <tr><td>Medical history</td><td>Type 2 diabetes (2019), hypertension, hyperlipidemia</td></tr>
      <tr><td>Medications</td><td>Metformin ER, glipizide (started 10/2026), lisinopril, atorvastatin; OTC ibuprofen</td></tr>
      <tr><td>Allergies</td><td>Penicillin (hives)</td></tr>
      <tr><td>Social history</td><td>Long-haul truck driver; alcohol 2–3 beers on weekends</td></tr>
      <tr><td>Dental history</td><td>Third molars extracted at 19. #14 extracted 2023 (mobility, gingival swelling).</td></tr></table>
    <div class="sect">Examination</div>
    <table class="kv"><tr><td>Clinical</td><td>Generalized bleeding on probing; probing depths to 6 mm; interdental CAL to 7 mm; Class II furcations #3 and #30; mobility (degree 1) #3, #15, #30, #31</td></tr>
      <tr><td>Occlusion / function</td><td>27 teeth present; stable occlusion; no drifting, flaring, bite collapse or chewing difficulty</td></tr>
      <tr><td>Radiographic</td><td>Bone loss into the middle third (worst #3 mesial); angular defect #19 distal; furcation radiolucency #30</td></tr></table>
    <div class="sect">To be completed by the treatment team</div>
    <table class="kv">${f("Most recent HbA1c <span class='muted'>(from Station 3)</span>", 40, A?.a1c)}${f("Cigarettes per day <span class='muted'>(from Station 3)</span>", 40, A?.cigs)}${f("Periodontal diagnosis <span class='muted'>(from Station 4)</span>", 50, A?.dx)}</table>
    <div class="sig" style="margin-top:20px"><div><div class="line"></div><small>Student provider(s)</small></div><div style="flex:.6"><div class="line"></div><small>Faculty</small></div></div>`);
}

function cardSheets() {
  // One page: each card is a strip with its front on top and its letter below, printed upside down.
  // Cut out the strip, fold on the red line so the letter is on the back, and laminate.
  const cards = cardPrintOrder.map((p) => treatmentCardsData.find((c) => c.phase === p));
  const strip = (c) => `<div class="strip"><div class="tcard"><div class="ic">${icons[c.icon]}</div><h3>${c.title}</h3><p>${c.body}</p></div><div class="fold"><span>FOLD</span></div><div class="tback"><div class="L">${c.letter}</div></div></div>`;
  return page(`<div class="row" style="justify-content:space-between;align-items:baseline;font-size:8pt;color:var(--muted)"><span><b style="color:var(--ink)">Treatment cards</b> · cut along the dashed outline, fold on the red line, glue or laminate</span><span>Single-sided printing</span></div>
    <div class="strips">${cards.map(strip).join("")}</div>`, "land");
}

function boardHead(big) {
  return `${letterhead("clinic", "Treatment Planning Board")}
    <div class="row" style="align-items:center;margin:6px 0 10px;gap:16px;font-size:${big ? 11 : 9.5}pt">
      <div class="doctitle" style="margin:0;font-size:${big ? 22 : 15}pt">Periodontal Treatment Plan</div>
      <div style="margin-left:auto">Patient: <b>Delaney, Robert</b> · 48 / M · MRN ${P.id}</div></div>
    <div style="border:1.5px solid var(--ink);padding:6px 10px;display:flex;gap:20px;font-size:${big ? 11 : 9.5}pt"><b>Diagnosis</b><span><span style="display:inline-block;width:1.7in;border-bottom:1px solid #7f8a93;height:22px"></span> periodontitis, Stage <span style="display:inline-block;width:0.6in;border-bottom:1px solid #7f8a93;height:22px"></span> Grade <span style="display:inline-block;width:0.6in;border-bottom:1px solid #7f8a93;height:22px"></span></span><span style="margin-left:auto">HbA1c <span style="display:inline-block;width:0.6in;border-bottom:1px solid #7f8a93;height:22px"></span> % · <span style="display:inline-block;width:0.6in;border-bottom:1px solid #7f8a93;height:22px"></span> cigarettes/day</span></div>`;
}
const slot = (n) => `<div class="slot"><div class="ph">Phase ${n}</div><small>Place card</small></div>`;
const arrow = `<div class="arrow">→</div>`;
function boardLetter() {
  return page(`<div style="display:flex;flex-direction:column;gap:0.14in">${boardHead(false)}
      <div class="row" style="justify-content:center;gap:0.1in;align-items:center;margin-top:0.3in">${[1, 2, 3, 4, 5].map(slot).join(arrow)}</div></div>`, "land");
}
function certificate() {
  return page(`<div style="height:7.35in;border:5px double #1d3557;padding:0.5in;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:14px">
    ${emblem.clinic}<div style="font:600 10pt var(--sans);letter-spacing:.14em;text-transform:uppercase;color:#1d3557">Tanner College of Dental Medicine · Department of Periodontics</div>
    <h1 style="font:700 40pt var(--serif);color:#1d3557">The Smile Has Been Saved</h1>
    <p style="font-size:13pt;max-width:7in">Awarded to the dental team below for reconstructing the patient's records, establishing a periodontal diagnosis, demonstrating clinical skills and developing an appropriate treatment plan.</p>
    <div style="width:6.2in;margin-top:18px"><div class="line" style="height:34px"></div><div class="muted" style="font-size:8.5pt">Team members</div></div>
    <div class="row" style="width:6.2in;gap:28px"><div class="grow"><div class="line"></div><div class="muted" style="font-size:8.5pt">Completion time</div></div><div class="grow"><div class="line"></div><div class="muted" style="font-size:8.5pt">Game master</div></div><div class="grow"><div class="line"></div><div class="muted" style="font-size:8.5pt">Date</div></div></div>
    <p class="muted" style="font-size:8.5pt;margin-top:8px">Perio Panic: The Race to Save the Smile · DEN 624 Periodontology I</p></div>`, "land");
}

/* ------------------------------------------------------- Game makers: answers and hints */
function hintsDoc() {
  const table = (rows) => `<table class="hint"><tr><th>Where the team is stuck</th><th>Hint 1 · the concept</th><th>Hint 2 · where to look</th><th>Hint 3 · how to work it out</th></tr>${rows.map((r) => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td class="h3">${r[3]}</td></tr>`).join("")}</table>`;
  const S3 = [
    ["Which systemic condition matters", "Some systemic conditions change how periodontitis behaves. Is there one in this record that affects blood sugar and healing?", "Every prescription is a clue to a diagnosis. On the pharmacy profile, work out what each medication treats.", "Group the medications by the condition they treat. Look for the condition that has more than one medication and an abnormal lab value to go with it."],
    ["Finding the HbA1c", "HbA1c reflects average blood sugar over the last 2–3 months. It comes from a blood test, not from the patient.", "Find the document from the laboratory. Results outside the normal range are flagged H (high) or L (low).", "Read the interpretation comment at the bottom of the lab report and decide whether this patient is at the goal it gives."],
    ["Finding cigarettes per day", "The patient admits he smokes on his intake form, but he never says how much.", "Another clinician interviewed him more recently. Which document did that clinician write?", "Clinicians record tobacco use under Social history. The pack-years estimate there is calculated from the number you need."],
    ["Grade modifiers", "The 2017 classification names two risk factors that can raise a patient's grade.", "Each has a cutoff: smoking 10 or more cigarettes a day, and HbA1c 7.0% or higher.", "Compare each of the patient's numbers with its own cutoff, one at a time. More than one box can apply."],
    ["Allergies", "Think about drugs the dental team might give him.", "Two documents list his allergies: the medical history and the pharmacy profile.", "Look for a reaction recorded next to a drug name."],
    ["Medications that affect treatment", "Think about a problem one of his own drugs could cause in the dental chair.", "Read the pharmacist's counseling note about his newest prescription.", "That medication comes with a warning about skipping meals. Why would that matter during a long appointment?"],
    ["Chasing distractors (lipids, ibuprofen, alcohol)", "Not every abnormal finding changes a periodontal grade.", "Only two systemic factors are grade modifiers in the 2017 system.", "If a finding is not one of those two, note it but don't let it change the grade."],
    ["Explaining the clinical impact", "Think about two things: how fast the disease may progress, and how well the tissues will heal.", "Diabetes and periodontal inflammation make each other worse. Smoking reduces blood flow to the gums.", "How might reduced blood flow change what the team sees when probing, especially bleeding?"],
  ];
  const S4 = [
    ["Measurement A", "CAL is measured from the CEJ, not from the gum line. Where is the gum line compared with the CEJ?", "If the gum has receded below the CEJ, the probe reading misses that distance, so add it. If the gum sits above the CEJ, the reading includes extra tissue, so subtract it.", "These forms record recession as a negative number, so one formula works for every site: CAL = PD − GM. Watch the sign carefully."],
    ["Reading chart sites (e.g. #3 MB)", "Each tooth has three boxes on the buccal side and three on the lingual side.", "The site row labels each box D, B (or L) and M. Teeth on the patient's right show distal first; teeth on the left show mesial first.", "Find the tooth number, then the buccal or lingual rows, then the D/B/M column. Read both the probing depth and the gingival margin in that column."],
    ["Worst interdental CAL", "Staging uses the single worst interdental site: mesial or distal, never the middle of the tooth.", "The deepest pocket is not always the worst attachment loss. A moderate pocket with recession can be worse.", "Scan for interdental sites where a deep probing depth sits next to a negative gingival margin, and calculate those first."],
    ["Teeth lost to periodontitis", "Only teeth lost because of periodontitis count toward staging.", "The chart header explains why each missing tooth was removed.", "Teeth removed for other reasons, such as impaction, don't count."],
    ["Extent", "Extent describes how many teeth are involved, not how severe the disease is.", "The cutoff is 30% of the teeth present.", "Turn the tally on your worksheet into a percentage and compare it with 30%."],
    ["Radiographs", "You don't need to measure the films. A radiologist has already interpreted them.", "Read the full-mouth series findings under the images. They list the measured sites.", "Look for three things: how far down the root the bone loss goes, whether any defect is angular, and whether bone is missing between the roots of a molar."],
    ["Stage", "Staging isn't on the reference card; recall it from lecture. Start with the worst interdental CAL and the radiographic bone loss. Which stages do they fit?", "When two stages fit, complexity factors (deep pockets, vertical defects, furcations) and tooth loss decide between them.", "Count the teeth lost to periodontitis, then check the medical history and the chart for functional problems such as chewing difficulty, bite collapse or drifting."],
    ["Grade", "Grade estimates how fast the disease is progressing. Start with bone loss relative to age.", "Divide the worst bone loss percentage from the radiographs by the patient's age, then use the reference card.", "Now bring in your Station 3 card. Risk factors can raise the grade even when the ratio alone points lower."],
    ["Lock code", "The code box on the worksheet lists the three parts in order.", "Every digit is a number you have already worked out on this worksheet.", "The stage is a Roman numeral and the grade is a letter. Convert both to plain numbers (A = 1, B = 2, and so on)."],
  ];
  const S6 = [
    ["Where to start", "Can treatment succeed if the cause and the risk factors are still there?", "Think about what the patient must understand and change before the first cleaning.", "The first phase is about the patient, not the teeth."],
    ["Middle phases", "You can't judge a treatment until the tissues have had time to heal.", "Some decisions depend on how well the first round of treatment worked.", "Ask which card can only happen after another card's results are known."],
    ["Where to end", "Is periodontitis ever cured?", "Even after successful treatment, a periodontitis patient needs ongoing care.", "The last phase never really ends."],
    ["Explaining diabetes and smoking", "Think about before, during and after treatment.", "Before: what could go wrong in the chair? After: how will healing differ? Long term: how often should the patient come back?", "Your Station 3 card applies here: both the treatment alerts and the grade."],
    ["Case summary boxes", "These boxes collect answers you already have.", "HbA1c and cigarettes come from your Station 3 form; the diagnosis comes from your Station 4 worksheet.", "Copy them exactly as you found them."],
    ["When additional treatment is needed", "Initial therapy doesn't fix every site.", "Reevaluation shows which sites still have deep pockets or bleeding.", "Look back at the chart and radiographs: which defects are hard to clean without surgery?"],
    ["Final lock", "The cards have something printed on the back.", "The order of the cards matters.", "Turn the cards over in phase order and read them left to right."],
  ];
  const log = `<table class="grid" style="font-size:9pt"><tr><th>Team / set</th><th>Station 3 hints</th><th>Station 4 hints</th><th>Station 6 hints</th><th>Total</th><th>Escape time</th><th>Notes</th></tr>
    ${["A", "B", "C", "", ""].map((t) => `<tr style="height:34px"><td>${t}</td><td></td><td></td><td></td><td></td><td></td><td></td></tr>`).join("")}</table>`;
  return page(`${gmbar("Hints")}<h1 style="font-size:20pt">Hint Guide · Stations 3, 4 and 6</h1>
      <div class="sect">How to give hints</div>
      <ul style="margin:0;padding-left:18px;line-height:1.6">
        <li>Offer a hint when a team asks, or when it has been stuck on the same step for about <b>3 minutes</b>.</li>
        <li>Give hints <b>in order</b>: Hint 1 first, then Hint 2, then Hint 3. Read the hint aloud; don't hand over this sheet.</li>
        <li>No hint gives the answer. Hint 1 explains the concept, Hint 2 points to where to look, and Hint 3 shows how to work it out. The team still finds the answer.</li>
        <li>If a team is still stuck after Hint 3, ask them to talk through their reasoning aloud. Their explanation usually shows where they went wrong.</li>
        <li>Suggested rule: each hint adds 1 minute to the team's time. Record every hint in the log below for the research data.</li>
        <li>Answers and lock codes are in the separate one-page <b>Game Makers Answer Key</b>.</li>
      </ul>
      <div class="sect">Hint log</div>${log}`)
    + page(`${gmbar("Hints · Station 3")}<h2 style="margin-bottom:8px">Station 3 · Patient Medical Mystery</h2>${table(S3)}
      <p class="muted" style="margin-top:8px;font-size:8.4pt">Documents: 3A Medical History · 3B Medication Profile · 3C Laboratory Report · 3D Physician Progress Note · 3E Risk Assessment Form (students complete).</p>`)
    + page(`${gmbar("Hints · Station 4")}<h2 style="margin-bottom:8px">Station 4 · Crack the Perio Code</h2>${table(S4)}`)
    + page(`${gmbar("Hints · Station 6")}<h2 style="margin-bottom:8px">Station 6 · The Final Treatment Plan</h2>${table(S6)}
      <p class="muted" style="margin-top:8px;font-size:8.4pt">Accept a reasonable earlier referral if the team justifies it with case complexity.</p>`);
}

function allStationsHintCard() {
  const H = {
    1: ["The Missing Periodontium", [
      ["Puzzle", "Build the tooth first (crown on top, root below), then fit the tissues around the root: soft tissue at the top, bone at the bottom."],
      ["Gingiva", "The pink tissue at the top of the picture. It's the only one of the five you can see in a patient's mouth."],
      ["Junctional epith.", "Follow the gum down into the sulcus. The thin band at the very bottom, touching the tooth near the CEJ, is the one."],
      ["PDL", "Look for the thin line between the root and the bone. It's made of fibers, not hard tissue."],
      ["Cementum", "The thin outer coat of the root, from the CEJ to the apex. The PDL fibers anchor into it."],
      ["Alveolar bone", "The hard tissue that forms the socket around the root."],
      ["Functions", "Match the key words: “houses the teeth” goes with whatever forms the socket; “absorbs functional forces” goes with the fibers. Use the same logic for the other three."],
      ["Move on", "Show the finished puzzle and matched cards to the game master."]]],
    2: ["Disease Progression Mystery", [
      ["Order", "Use the time printed on each card: 2–4 days, then 4–7 days, then 2–3 weeks, then progression."],
      ["Cells", "Neutrophils arrive first, T lymphocytes next, and plasma cells take over the chronic stage. Match each card by the cell it names."],
      ["Clinical signs", "The first lesion may look normal in the mouth. Redness and bleeding show up once lymphocytes build up."],
      ["Last stage", "Find the description that mentions attachment loss and bone loss. That's where gingivitis becomes periodontitis."],
      ["Combination", "Flip the cards over left to right in your final order. Each back has one digit."],
      ["Move on", "The combination opens the patient's medical record → Station 3."]]],
    3: ["Patient Medical Mystery", [
      ["Condition", "Evidence B, pharmacy profile: two of the prescriptions treat the same disease. The lab report and the doctor's note confirm it."],
      ["HbA1c", "Evidence C, lab report: it's the first result, flagged H. Compare it with the goal printed in the comment at the bottom."],
      ["Cigarettes", "Evidence D, physician's progress note: the number is in the Social history paragraph."],
      ["Modifiers", "Check each one separately: is HbA1c 7% or higher? Is it 10 or more cigarettes a day? Tick every box that's true."],
      ["Allergies", "Read the Allergies line on the medical history or the pharmacy profile."],
      ["Medications", "Pharmacy profile, counseling note: one newer diabetes drug can drop his blood sugar if he skips a meal."],
      ["Impact", "Diabetes and smoking both speed up periodontitis and slow healing. Smoking also hides bleeding on probing."],
      ["Distractors", "Cholesterol, ibuprofen and weekend beer don't change the grade. Only smoking and diabetes do."],
      ["Move on", "Completed Risk Assessment form → Station 4."]]],
    4: ["Crack the Perio Code", [
      ["CAL", "CAL = PD − GM. A negative GM means recession, so subtracting it makes CAL bigger than the probing depth."],
      ["Chart", "Find the tooth number, then the buccal or lingual rows. The patient's right side (#1–8, #25–32) reads D-B-M left to right; the left side (#9–24) reads M-B-D."],
      ["Worst site", "Only mesial and distal sites count. Look for a red 6 or a bold 5 sitting next to a negative gingival margin."],
      ["Teeth lost", "Five teeth are missing. Read the reason for each in the chart header; teeth removed because they were impacted don't count."],
      ["Extent", "The worksheet gives the tally. Turn it into a percentage; 30% or more is generalized."],
      ["X-rays", "Don't measure the films. The \"Full-mouth series\" line under them gives the worst % and which third of the root it reaches."],
      ["Stage", "Stages III and IV both start at CAL 5 mm or more. Stage IV needs 5 or more teeth lost to perio, or bite or chewing problems. Check the history and chart."],
      ["Grade", "Bone loss % ÷ age gives a starting grade. Then check the Station 3 numbers: HbA1c 7% or higher, or 10 or more cigarettes a day, raises it."],
      ["Code", "Three digits in order: Measurement A CAL, the stage as a number, then the grade as a number (A = 1, B = 2, C = 3)."],
      ["Move on", "The case code opens the lock → Station 5."]]],
    5: ["Choose Your Instrument", [
      ["Gracey numbers", "1/2 to 5/6 are for front teeth, 7/8 and 9/10 for back-tooth facial and lingual surfaces, and the higher pairs for back-tooth mesials and distals."],
      ["Mesial vs. distal", "For the posterior proximal pairs, think “M before D”: the lower-numbered pair is mesial, the next pair is distal."],
      ["Modified", "15/16 and 17/18 follow the same M-before-D rule as the standard pairs."],
      ["Anterior #8", "Any of the anterior Graceys can work. Ask the team to justify their pick."],
      ["Furcation", "Use the curved, color-coded probe. It's the only one that can hook between the roots."],
      ["Pocket depth", "Use the straight probe with millimeter markings."],
      ["Tooth #30", "Mandibular right first molar. Count from #25 (central incisor) back to #30."],
      ["Sites", "All three are on the buccal side: MB toward the front, B in the middle, DB toward the back."],
      ["Technique", "Modified pen grasp, fulcrum on a nearby tooth, light pressure, and keep the probe parallel to the tooth. Walk it along the sulcus."],
      ["Code", "Read each depth to the nearest whole millimeter and enter MB → B → DB. The code opens the box → Station 6."]]],
    6: ["The Final Treatment Plan", [
      ["Case summary", "HbA1c and cigarettes come from the Station 3 form; the diagnosis comes from the Station 4 worksheet."],
      ["Phase 1", "Treatment starts with the patient, not the teeth: what must he learn and change first?"],
      ["Phases 2–3", "You clean first and check the results after healing. Reevaluation can only come after a treatment."],
      ["Phases 4–5", "Extra treatment only happens if reevaluation finds problems. Maintenance is always last and never ends."],
      ["Explain", "Name one thing to check on appointment day (meals and his diabetes medicine), one about healing, and one about how often he returns."],
      ["Extra treatment", "Needed when deep pockets or bleeding remain at reevaluation. Point to the #19 vertical defect and the furcations."],
      ["Lock", "Flip the cards in phase order and read left to right. It's a five-letter word."]]],
  };
  const col = (n) => `<div class="ac-st"><h4><span>${n}</span>${H[n][0]}</h4><ul>${H[n][1].map(([k, v]) => `<li><b>${k}</b> ${v}</li>`).join("")}</ul></div>`;
  const side = (label, ns) => `<div class="ac-top"><span>Perio Panic · Game makers only · Hint card</span><span>${label}</span></div>
    <div class="ac-sub">Give the clue for the step the team is stuck on. Ask them to explain their thinking first. Answers are in the answer keys.</div>
    <div class="ac-grid">${ns.map(col).join("")}</div>`;
  return page(`<style>
    .ac-top { display: flex; justify-content: space-between; background: #1d3557; color: #fff; font: 800 8pt var(--sans); letter-spacing: .14em; text-transform: uppercase; padding: 5px 10px; }
    .ac-sub { font-size: 8.6pt; color: var(--muted); padding: 5px 0 6px; border-bottom: 1.5px solid var(--ink); }
    .ac-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px 18px; margin-top: 10px; }
    .ac-st h4 { margin: 0 0 8px; font: 800 12pt var(--sans); color: #1d3557; border-bottom: 1px solid var(--rule); padding-bottom: 3px; display: flex; align-items: center; gap: 6px; }
    .ac-st h4 span { width: 22px; height: 22px; border-radius: 50%; background: #1d3557; color: #fff; display: grid; place-items: center; font-size: 9pt; flex: 0 0 auto; }
    .ac-st ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 7px; }
    .ac-st li { font-size: 10pt; line-height: 1.38; color: #2f3b45; }
    .ac-st li b { color: var(--ink); }
    .ac-row { border-top: 1.5px dashed var(--rule); grid-column: 1 / -1; height: 0; }
  </style>
  ${side("Front · Stations 1–3", [1, 2, 3])}`) + page(`${side("Back · Stations 4–6", [4, 5, 6])}`);
}

function pocketHintCard125() {
  const li = (step, hint) => `<li><b>${step}</b> <span>${hint}</span></li>`;
  const one = `<div class="pc">
    <div class="pc-top"><span>Perio Panic · Game makers only</span><span>Hints · Stations 1, 2, 5 · none give the answer</span></div>
    <div class="pc-case">Give the smallest hint that gets the team moving again. Ask them to explain their thinking first.</div>
    <div class="pc-cols">
      <div><h4>Station 1</h4><ul>
        ${li("Puzzle", "Build the tooth first, then add the tissues around the root.")}
        ${li("Gingiva", "Which tissue can you see without an X-ray?")}
        ${li("Junctional epith.", "Where does soft tissue actually attach to the tooth?")}
        ${li("PDL", "The tooth isn't fused to bone. What connects them?")}
        ${li("Cementum", "Those fibers need something on the root to attach to.")}
        ${li("Alveolar bone", "What forms the socket?")}
        ${li("Functions", "Easy pairs first. Which tissue could cushion chewing force?")}
        ${li("Move on", "Show the finished puzzle and cards to the game master.")}
      </ul></div>
      <div><h4>Station 2</h4><ul>
        ${li("Order", "Read the time frames: days, then weeks, then beyond.")}
        ${li("Descriptions", "Each stage has a main cell type. Neutrophils → T cells → plasma cells.")}
        ${li("Clinical signs", "Which stage may still look normal? When do redness and bleeding appear?")}
        ${li("Last stage", "What separates gingivitis from periodontitis?")}
        ${li("Combination", "Flip the cards in board order and read left to right.")}
        ${li("Move on", "The combination opens the patient's medical record → Station 3.")}
      </ul></div>
      <div><h4>Station 5</h4><ul>
        ${li("Instruments", "Read the number on each handle. Low numbers: front teeth; higher: back teeth.")}
        ${li("Posterior Graceys", "Separate pairs for facial/lingual, mesial and distal surfaces.")}
        ${li("Mesial vs. distal", "Try each pair on the typodont; the right one keeps the shank parallel.")}
        ${li("Anterior", "More than one can work. Ask them to justify.")}
        ${li("Modified", "Higher numbers than the standard mesial and distal pairs.")}
        ${li("Furcation", "You must probe sideways between roots. A straight probe can't.")}
        ${li("Pocket depth", "Which instrument has millimeter markings?")}
        ${li("Tooth #30", "Mandibular right. Count back from #25.")}
        ${li("Sites", "MB toward the midline, DB toward the back, B in between.")}
        ${li("Technique", "Pen grasp, fulcrum, light pressure, walk the probe.")}
        ${li("Code", "MB → B → DB, one digit each.")}
      </ul></div>
    </div></div>`;
  return page(`<style>
    .pc { height: 4.62in; border: 1.5px solid var(--ink); padding: 0.14in 0.18in; display: flex; flex-direction: column; gap: 6px; }
    .pc-top { display: flex; justify-content: space-between; background: #1d3557; color: #fff; font: 800 7.4pt var(--sans); letter-spacing: .14em; text-transform: uppercase; padding: 4px 8px; }
    .pc-case { font-size: 8.2pt; color: var(--muted); border-bottom: 1.5px solid var(--ink); padding-bottom: 5px; }
    .pc-cols { display: grid; grid-template-columns: 1fr 1fr 1.15fr; gap: 14px; flex: 1; }
    .pc h4 { margin: 0 0 3px; font: 800 10.5pt var(--sans); color: #1d3557; border-bottom: 1px solid var(--rule); padding-bottom: 2px; }
    .pc ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 2.5px; }
    .pc li { font-size: 7.9pt; line-height: 1.26; }
    .pc li b { color: var(--ink); }
    .pc li span { color: #3a4650; }
    .cutline { border-top: 1.5px dashed #7f8a93; margin: 0.16in 0; position: relative; }
    .cutline span { position: absolute; left: 50%; top: -7px; transform: translateX(-50%); background: #fff; padding: 0 6px; font-size: 7pt; color: var(--muted); }
  </style>${one}<div class="cutline"><span>✂ cut here · one card each</span></div>${one}`);
}

function pocketHintCard() {
  const li = (step, hint) => `<li><b>${step}</b> <span>${hint}</span></li>`;
  const one = `<div class="pc">
    <div class="pc-top"><span>Perio Panic · Game makers only</span><span>Hints · none give the answer</span></div>
    <div class="pc-case">Give the smallest hint that gets the team moving again. Ask them to explain their thinking first.</div>
    <div class="pc-cols">
      <div><h4>Station 3</h4><ul>
        ${li("Condition", "Each prescription points to a diagnosis. What do they treat?")}
        ${li("HbA1c", "It's a blood test. Find the flagged value and compare it with the goal on the report.")}
        ${li("Cigarettes", "He never says how many. Who else interviewed him? Check Social history.")}
        ${li("Modifiers", "Two factors, each with a cutoff (smoking ≥10/day, HbA1c ≥7%). Check each one.")}
        ${li("Allergies", "Two documents list them. What could the team not give him?")}
        ${li("Medications", "Read the pharmacist's note on his newest prescription.")}
        ${li("Impact", "How fast could it progress, and how well will he heal?")}
        ${li("Distractors", "Only smoking and diabetes change the grade.")}
        ${li("Move on", "Completed Risk Assessment form → Station 4.")}
      </ul></div>
      <div><h4>Station 4</h4><ul>
        ${li("CAL", "Measure from the CEJ. Recession: add it. Gum above the CEJ: subtract it. Watch the sign.")}
        ${li("Chart", "Tooth → buccal or lingual rows → D/B/M column.")}
        ${li("Worst site", "Interdental only. Deep pocket plus recession is worst.")}
        ${li("Teeth lost", "Only teeth lost to perio count. Read why each is missing.")}
        ${li("Extent", "Turn the tally into a % and compare with 30%.")}
        ${li("X-rays", "Read the full-mouth series findings under the films.")}
        ${li("Stage", "Recall the stages from lecture. CAL and bone loss first; tooth loss and function decide.")}
        ${li("Grade", "Bone loss ÷ age, then add the Station 3 risk factors.")}
        ${li("Code", "Follow the order in the code box; turn numerals and letters into numbers.")}
        ${li("Move on", "Case code opens the lock → Station 5.")}
      </ul></div>
      <div><h4>Station 6</h4><ul>
        ${li("Case summary", "Copy your answers from Stations 3 and 4 into the boxes.")}
        ${li("Start", "Fix the cause and the patient's habits before treating the teeth.")}
        ${li("Middle", "You can't judge treatment before healing. Which card depends on another's results?")}
        ${li("End", "Periodontitis is managed for life.")}
        ${li("Explain", "Before: chair safety. After: healing. Long term: how often to recall.")}
        ${li("Extra treatment", "What if some sites haven't healed at reevaluation?")}
        ${li("Lock", "Flip the cards in phase order.")}
      </ul></div>
    </div></div>`;
  return page(`<style>
    .pc { height: 4.62in; border: 1.5px solid var(--ink); padding: 0.14in 0.18in; display: flex; flex-direction: column; gap: 6px; }
    .pc-top { display: flex; justify-content: space-between; background: #1d3557; color: #fff; font: 800 7.4pt var(--sans); letter-spacing: .14em; text-transform: uppercase; padding: 4px 8px; }
    .pc-case { font-size: 8.2pt; color: var(--muted); border-bottom: 1.5px solid var(--ink); padding-bottom: 5px; }
    .pc-cols { display: grid; grid-template-columns: 1fr 1.1fr 1fr; gap: 14px; flex: 1; }
    .pc h4 { margin: 0 0 3px; font: 800 10.5pt var(--sans); color: #1d3557; border-bottom: 1px solid var(--rule); padding-bottom: 2px; }
    .pc ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 2.5px; }
    .pc li { font-size: 7.9pt; line-height: 1.26; }
    .pc li b { color: var(--ink); }
    .pc li span { color: #3a4650; }
    .cutline { border-top: 1.5px dashed #7f8a93; margin: 0.16in 0; position: relative; }
    .cutline span { position: absolute; left: 50%; top: -7px; transform: translateX(-50%); background: #fff; padding: 0 6px; font-size: 7pt; color: var(--muted); }
  </style>${one}<div class="cutline"><span>✂ cut here · one card each</span></div>${one}`);
}

function pocketCard() {
  const li = (cue, ans) => `<li><b>${cue}</b> <span>${ans}</span></li>`;
  const one = `<div class="pc">
    <div class="pc-top"><span>Perio Panic · Game makers only</span><span>Cues for Stations 3, 4, 6</span></div>
    <div class="pc-case">48-year-old diabetic smoker → <b>Generalized periodontitis, Stage III, Grade C</b></div>
    <div class="pc-cols">
      <div><h4>Station 3 <em>8212</em></h4><ul>
        ${li("“Sugar”", "Two diabetes pills = type 2 diabetes")}
        ${li("“8-2-1-2”", "HbA1c 8.2%, then 12 cigarettes/day")}
        ${li("“Both over the line”", "HbA1c ≥7% and ≥10 cigs → both Grade C")}
        ${li("“Pills and penicillin”", "Glipizide drops sugar; penicillin allergy")}
        ${li("“Ask the doctor”", "Cigarette count is only in the physician note")}
      </ul></div>
      <div><h4>Station 4 <em>${lockStation4()}</em></h4><ul>
        ${li("7 “Recession adds”", "A: 5 + 2")}
        ${li("3 “Stage three”", "")}
        ${li("3 “C is third”", "A = 1, B = 2, C = 3")}
        ${li("“Tooth 3 is the worst”", "7 mm at #3")}
        ${li("“Only one counts”", "#14 lost; wisdom teeth don't count")}
        ${li("“Almost 1, still bumped”", "45 ÷ 48 = 0.94 → B, modifiers → C")}
        ${li("“Most of the mouth”", "17 of 27 teeth → generalized")}
        ${li("“3, 19, 30”", "Bone loss · vertical defect · furcation")}
      </ul></div>
      <div><h4>Station 6 <em>SMILE</em></h4><ul class="smile">
        ${li("S", "Start with the patient · education")}
        ${li("M", "Mechanical cleaning · initial therapy")}
        ${li("I", "Inspect again · reevaluation")}
        ${li("L", "Later, if needed · additional treatment")}
        ${li("E", "Every few months · maintenance")}
      </ul>
      <div class="pc-sub">Explanation: <b>“Eat, Allergy, Heal, Recall”</b></div>
      <div class="pc-small">Ate (glipizide) · penicillin allergy · slower healing · shorter recalls</div></div>
    </div></div>`;
  return page(`<style>
    .pc { height: 4.62in; border: 1.5px solid var(--ink); padding: 0.14in 0.18in; display: flex; flex-direction: column; gap: 6px; }
    .pc-top { display: flex; justify-content: space-between; background: #b3261e; color: #fff; font: 800 7.4pt var(--sans); letter-spacing: .14em; text-transform: uppercase; padding: 4px 8px; }
    .pc-case { font-size: 11.5pt; border-bottom: 1.5px solid var(--ink); padding-bottom: 5px; }
    .pc-cols { display: grid; grid-template-columns: 1fr 1.2fr 1fr; gap: 14px; flex: 1; }
    .pc h4 { margin: 0 0 4px; font: 800 12pt var(--sans); color: #1d3557; display: flex; justify-content: space-between; border-bottom: 1px solid var(--rule); padding-bottom: 2px; }
    .pc h4 em { font: 800 12pt var(--mono); font-style: normal; color: #b3261e; letter-spacing: .08em; }
    .pc ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 5px; }
    .pc li { font-size: 9.2pt; line-height: 1.32; }
    .pc li b { color: var(--ink); }
    .pc li span { color: var(--muted); display: block; }
    .pc ul.smile li { display: flex; gap: 6px; align-items: baseline; }
    .pc ul.smile li b { font: 800 16pt var(--sans); color: #b3261e; width: 20px; flex: 0 0 20px; }
    .pc ul.smile li span { display: inline; color: var(--ink); }
    .pc-sub { margin-top: 10px; font-size: 9.6pt; }
    .pc-small { font-size: 8.6pt; color: var(--muted); }
    .cutline { border-top: 1.5px dashed #7f8a93; margin: 0.16in 0; position: relative; }
    .cutline span { position: absolute; left: 50%; top: -7px; transform: translateX(-50%); background: #fff; padding: 0 6px; font-size: 7pt; color: var(--muted); }
  </style>${one}<div class="cutline"><span>✂ cut here · one card each</span></div>${one}`);
}

/* ------------------------------------------------------- One-page answer key */
function quickKey() {
  const ca = cal(calCards[0].pd, calCards[0].gm);
  const site = (h) => { const d = teeth[h.tooth][h.s]; return `${h.label.replace(" (mid)", "")} <b>${cal(d.pd[h.i], d.gm[h.i])}</b>`; };
  const r = (k, v) => `<tr><td>${k}</td><td>${v}</td></tr>`;
  const block = (title, code, rows) => `<div class="qk"><div class="qk-h"><span>${title}</span><span class="qk-code">${code}</span></div><table>${rows.join("")}</table></div>`;
  return page(`<style>
    .qk { border: 1.5px solid var(--ink); margin-top: 9px; }
    .qk-h { display: flex; justify-content: space-between; align-items: center; background: var(--ink); color: #fff; padding: 4px 10px; font: 800 10.5pt var(--sans); }
    .qk-code { font: 800 13pt var(--mono); letter-spacing: .14em; color: #ffd7d2; }
    .qk table { width: 100%; border-collapse: collapse; }
    .qk td { padding: 3.5px 10px; border-top: 1px solid var(--rule); font-size: 9.3pt; line-height: 1.35; vertical-align: top; }
    .qk td:first-child { width: 25%; color: var(--muted); font-weight: 600; }
    .qk .warn td:last-child { color: #b3261e; }
  </style>
  ${gmbar("Answer key")}
  <div style="display:flex;justify-content:space-between;align-items:baseline"><h1 style="font-size:19pt">Answer Key · Stations 3, 4, 6</h1><span class="muted" style="font-size:9pt">Robert Delaney · 48 · type 2 diabetes · smoker</span></div>
  <div style="border:2px solid #b3261e;padding:6px 10px;margin-top:6px;font-size:10.2pt"><b>Diagnosis:</b> Generalized periodontitis, Stage III, Grade C &nbsp;·&nbsp; <b>Locks:</b> <span class="mono">8212</span> (optional) → <span class="mono">${lockStation4()}</span> → <span class="mono">SMILE</span></div>
  ${block("Station 3 · Patient Medical Mystery", "8212", [
    r("Condition", "Type 2 diabetes, poorly controlled (metformin + glipizide)"),
    r("HbA1c", "8.2% (lab report)"),
    r("Cigarettes/day", "12 (physician note only; intake form just says “smoker”)"),
    r("Grade modifiers", "Both: HbA1c ≥7% and ≥10 cigarettes/day"),
    r("Allergies", "Penicillin"),
    r("Medications", "Glipizide: can cause low blood sugar if a meal is skipped"),
    r("Impact", "Faster progression, slower/poorer healing; smoking hides bleeding on probing"),
  ])}
  ${block("Station 4 · Crack the Perio Code", lockStation4(), [
    r("Measurement A", `5 − (−2) = <b>${ca}</b> mm`),
    r("Code", `<b>${lockStation4()}</b> = Measurement A CAL ${ca} · Stage 3 · Grade C = 3`),
    r("Chart sites (CAL)", highlighted.map(site).join(" · ")),
    r("Worst CAL / teeth lost", `${stats.worst} mm at #3 MB · 1 tooth lost to perio (#14; third molars don't count)`),
    r("Extent", `${stats.affected} of ${stats.present} = ${stats.pct}% → generalized`),
    r("Radiographs", `${radiograph.worstPct}% at #3 mesial (middle third) · vertical defect #19 D · furcation #30`),
    r("Complexity", "PD ≥6 mm ✓ · vertical ≥3 mm ✓ · Class II furcation ✓"),
    r("Stage", "<b>III</b>. Not IV: one tooth lost, no chewing/bite problems, mobility only degree 1"),
    r("Grade", "45 ÷ 48 = 0.94 → B by ratio → modifiers raise it to <b>C</b>"),
    `<tr class="warn"><td>Common errors</td><td>Measurement A = 3 (subtracted recession) · stopping at Grade B · code order wrong</td></tr>`,
  ])}
  ${block("Station 6 · The Final Treatment Plan", "SMILE", [
    r("Card order", treatmentCardsData.map((c) => `${c.phase} ${c.title.replace(" and Risk-Factor Modification", "")} (<b>${c.letter}</b>)`).join("<br>")),
    r("Listen for", "Before: smoking cessation, glucose control with physician, patient has eaten (glipizide), penicillin allergy · After: slower healing · Maintenance: shorter recall interval (Grade C)"),
    r("Case summary boxes", "HbA1c 8.2% · 12 cigarettes/day · Generalized periodontitis, Stage III, Grade C"),
    r("Additional treatment", "When reevaluation shows residual deep pockets or bleeding: #19 vertical defect and Class II furcations may need surgery or referral"),
  ])}`);
}

/* ------------------------------------------------------- Station instruction sheets */
const STATION_STEPS = [
  { n: 3, title: "Patient Medical Mystery", steps: [
    "Review the patient’s medical history, medications, lab report, and physician’s note.",
    "Identify the relevant medical condition, HbA1c, and cigarettes smoked per day.",
    "Complete the Periodontal Risk Assessment form.",
    "Explain how these findings affect periodontal disease and healing.",
    "Show your answers to the game master.",
    "Carry your completed risk form to Station 4.",
  ] },
  { n: 4, title: "Crack the Perio Code", steps: [
    "Review the patient’s chart, case clarification, radiographs, and supplemental measurements.",
    "Calculate CAL: <b>CAL = probing depth − signed gingival margin.</b> Negative means apical; positive means coronal.",
    "Complete the diagnosis worksheet and determine the stage and grade.",
    "Build the code in this order: <b>Measurement A CAL → Stage → Grade.</b> Convert Grade A = 1, B = 2, C = 3.",
    "Show your answers to the game master.",
    "Unlock the box and continue to Station 5.",
  ] },
  { n: 6, title: "The Final Treatment Plan", steps: [
    "Review the patient summary and periodontal diagnosis.",
    "Read all five treatment cards.",
    "Arrange the cards in the correct treatment sequence on the board.",
    "Explain how diabetes and smoking affect the plan and when additional treatment is needed.",
    "Show your plan to the game master.",
    "Turn the cards over in the correct order to reveal the final word and complete the escape room.",
  ] },
];
function stationSheets() {
  return STATION_STEPS.map((st) => page(`<div style="height:9.75in;display:flex;flex-direction:column">
    <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #1d3557;padding-bottom:10px">
      <div style="font:700 10pt var(--sans);letter-spacing:.16em;text-transform:uppercase;color:#1d3557">Perio Panic · The Race to Save the Smile</div>
      <div style="font:600 9pt var(--sans);color:var(--muted)">DEN 624 Periodontology I</div></div>
    <div style="margin:0.42in 0 0.42in;display:flex;align-items:center;gap:0.3in">
      <div style="width:1.35in;height:1.35in;border-radius:50%;background:#1d3557;color:#fff;display:grid;place-items:center;font:800 64pt/1 var(--sans);flex:0 0 auto">${st.n}</div>
      <div><div style="font:800 15pt var(--sans);letter-spacing:.14em;color:var(--muted);text-transform:uppercase">Station ${st.n}</div>
      <h1 style="font:800 36pt/1.06 var(--sans);text-transform:uppercase;color:var(--ink);margin-top:2px">${st.title}</h1></div></div>
    <ol style="list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:0.3in;flex:1">
      ${st.steps.map((t, i) => `<li style="display:flex;gap:0.22in;align-items:flex-start"><span style="flex:0 0 0.62in;height:0.62in;border:3px solid #1d3557;border-radius:50%;display:grid;place-items:center;font:800 21pt var(--sans);color:#1d3557">${i + 1}</span><span style="font:400 20.5pt/1.36 var(--sans);padding-top:5px">${t}</span></li>`).join("")}
    </ol></div>`)).join("");
}

/* ---------------------------------------------------------------- build */
const docs = [
  ["3A_Medical_History", "Form PER-101", medHistory],
  ["3B_Medication_Profile", "Laurel Fork Pharmacy", medList],
  ["3C_Laboratory_Report", "Accession CR26-110284", labReport],
  ["3D_Physician_Progress_Note", "Ridgeview Family Medicine", physicianNote],
  ["3E_Risk_Assessment_Form", "Form PER-114", riskForm],
  ["4A_Periodontal_Chart", "Form PER-120", () => perioChart(false)],
  ["4B_Radiographic_Examination", "Oral & Maxillofacial Radiology", radiographs],
  ["4C_Supplemental_Measurements", "Form PER-121", measurements],
  ["4D_Grading_Reference", "Clinic reference card", classificationRef],
  ["4E_Diagnosis_Worksheet", "Form PER-125", diagnosisWorksheet],
  ["6A_Case_Summary", "Form PER-130", caseSummary],
  ["6B_Treatment_Cards", "", cardSheets],
  ["6C_Treatment_Board", "", boardLetter],
];

const html = (body) => `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${body}</body></html>`;
const footer = (left) => `<div style="width:100%;margin:0 0.6in;display:flex;justify-content:space-between;font:6.2pt Inter, Arial, sans-serif;color:#7a858d"><span>${esc(left)}</span><span>Simulated record for DEN 624 instruction. Not a real patient.</span><span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span></div>`;

const browser = await chromium.launch({ executablePath: CHROME });
async function pdf(file, body, foot) {
  const p = await browser.newPage();
  await p.setContent(html(body), { waitUntil: "load" });
  await p.evaluate(() => document.fonts.ready);
  await p.pdf({ path: file, preferCSSPageSize: true, printBackground: true, displayHeaderFooter: !!foot, headerTemplate: "<span></span>", footerTemplate: foot ? footer(foot) : "<span></span>" });
  await p.close();
}
const PRINT = path.join(OUT, "print");
fs.rmSync(PRINT, { recursive: true, force: true });
fs.mkdirSync(PRINT, { recursive: true });
const files = [];
for (const [name, foot, fn] of docs) {
  const f = path.join(PRINT, `${name}.pdf`);
  await pdf(f, fn(), foot);
  files.push(f);
}
await pdf(path.join(PRINT, "Optional_Completion_Certificate.pdf"), certificate(), "");
await pdf(path.join(OUT, "Station_Instructions_3-4-6.pdf"), stationSheets(), "");
execFileSync("pdfunite", [...files, path.join(OUT, "Perio_Panic_Stations_3-4-6_Print_Packet.pdf")]);
const GM = path.join(OUT, "game-makers-only");
fs.mkdirSync(GM, { recursive: true });
await pdf(path.join(GM, "Game_Makers_Answer_Key.pdf"), quickKey(), "Game makers only · Answer key");
await pdf(path.join(GM, "Game_Makers_Hint_Guide.pdf"), hintsDoc(), "Game makers only · Hint guide");
await pdf(path.join(GM, "Game_Makers_Pocket_Hint_Card.pdf"), pocketHintCard(), "");
await pdf(path.join(GM, "Game_Makers_Pocket_Hint_Card_Stations_1-2-5.pdf"), pocketHintCard125(), "");
await pdf(path.join(GM, "Game_Makers_Hint_Card_All_Stations.pdf"), allStationsHintCard(), "Game makers only · Hint card · All stations");
await pdf(path.join(GM, "Game_Makers_Answer_Cue_Card.pdf"), pocketCard(), "");
await browser.close();
const pages = (f) => execFileSync("pdfinfo", [f]).toString().match(/Pages:\s+(\d+)/)[1];
for (const f of fs.readdirSync(PRINT)) console.log(f, pages(path.join(PRINT, f)));
console.log("packet", pages(path.join(OUT, "Perio_Panic_Stations_3-4-6_Print_Packet.pdf")), "key", pages(path.join(GM, "Game_Makers_Answer_Key.pdf")), "hints", pages(path.join(GM, "Game_Makers_Hint_Guide.pdf")), stats);

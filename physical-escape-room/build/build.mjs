// Builds the print-ready PDFs for Stations 3, 4 and 6 of the physical escape room.
// Usage: node build.mjs <output-dir>   (needs playwright-core and a Chromium binary; see README)
import fs from "fs";
import path from "path";
import { execFileSync } from "child_process";
import { chromium } from "playwright-core";
import { patient as P, teeth, highlighted, calCards, cal, chartStats, radiograph, lockStation4, treatmentCards, cardPrintOrder } from "./data.mjs";

const OUT = path.resolve(process.argv[2] || "../");
const CHROME = process.env.CHROME_PATH || "/opt/pw-browsers/chromium-1194/chrome-linux/chrome";
const stats = chartStats();
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");

/* ------------------------------------------------------------------ styles */
const CSS = `
@page { size: 8.5in 11in; margin: 0.5in 0.55in 0.6in; }
@page land { size: 11in 8.5in; margin: 0.45in 0.5in 0.55in; }
@page tab { size: 17in 11in; margin: 0.4in; }
:root {
  --ink: #1b2326; --muted: #5b6a6e; --rule: #c9d2d3; --tint: #eef3f3;
  --teal: #1f6870; --teal-2: #d8e9ea; --coral: #c9503f; --coral-2: #f6e1dd; --gold: #a8741a;
  --sans: "Inter", "Liberation Sans", Arial, sans-serif;
  --mono: "JetBrains Mono", "Liberation Mono", "Courier New", monospace;
}
* { box-sizing: border-box; }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { margin: 0; font: 10pt/1.42 var(--sans); color: var(--ink); background: #fff; }
.page { break-after: page; position: relative; }
.page:last-child { break-after: auto; }
.land { page: land; }
.tab { page: tab; }
h1, h2, h3 { margin: 0; line-height: 1.12; letter-spacing: -0.01em; }
h1 { font-size: 22pt; font-weight: 800; }
h2 { font-size: 14pt; font-weight: 700; }
h3 { font-size: 10.5pt; font-weight: 700; }
p { margin: 0; }
.mono { font-family: var(--mono); }
.muted { color: var(--muted); }
.eyebrow { font: 700 8pt var(--sans); letter-spacing: .14em; text-transform: uppercase; color: var(--teal); }
.stack { display: flex; flex-direction: column; gap: 10px; }
.row { display: flex; gap: 14px; }
.grow { flex: 1; min-width: 0; }
.foot {
  position: fixed; left: 0; right: 0; bottom: -0.38in; display: flex; justify-content: space-between;
  font: 7pt var(--sans); color: var(--muted); letter-spacing: .02em;
}
.foot b { color: var(--ink); }
.stamp { font: 700 7.5pt var(--sans); letter-spacing: .12em; text-transform: uppercase; color: var(--coral); border: 1.5px solid var(--coral); padding: 2px 6px; border-radius: 3px; display: inline-block; }
table { border-collapse: collapse; width: 100%; }
th, td { text-align: left; vertical-align: top; }
.kv td { padding: 5px 8px; border-bottom: 1px solid var(--rule); }
.kv td:first-child { color: var(--muted); width: 34%; }
.box { border: 1px solid var(--rule); border-radius: 4px; padding: 10px 12px; }
.line { border-bottom: 1px solid #8e9a9c; height: 22px; }
.write { border: 1px solid #8e9a9c; border-radius: 3px; height: 26px; }
.cb { display: inline-block; width: 10px; height: 10px; border: 1.2px solid var(--ink); border-radius: 2px; vertical-align: -1px; margin-right: 5px; position: relative; }
.cb.on::after { content: ""; position: absolute; left: 2px; top: -1px; width: 4px; height: 7px; border: solid var(--ink); border-width: 0 1.8px 1.8px 0; transform: rotate(40deg); }
.cut { border: 1.2px dashed #7d8a8c; }
.scissors { font-size: 7pt; color: var(--muted); }
.hand { font-family: "Caladea", "DejaVu Serif", serif; font-style: italic; color: #24408f; }

/* Station signs */
.sign { height: 9.7in; display: flex; flex-direction: column; justify-content: space-between; }
.sign .num { font: 800 120pt/0.9 var(--sans); color: var(--teal); letter-spacing: -0.05em; }
.sign h1 { font-size: 40pt; margin-top: 4px; }
.sign ol { font-size: 15pt; line-height: 1.5; padding-left: 26px; margin: 0; }
.sign .bring { font-size: 12pt; border-top: 3px solid var(--ink); padding-top: 12px; display: flex; gap: 30px; }
.sign .bring div { flex: 1; }
.sign .bring b { display: block; font-size: 8pt; letter-spacing: .14em; text-transform: uppercase; color: var(--muted); margin-bottom: 3px; }

/* Medical forms */
.formhead { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2.5px solid var(--ink); padding-bottom: 8px; margin-bottom: 12px; }
.formhead .org { font-weight: 700; font-size: 11pt; }
.formhead .org small { display: block; font-weight: 400; color: var(--muted); font-size: 8pt; }
.pt-strip { display: grid; grid-template-columns: repeat(5, 1fr); border: 1px solid var(--rule); border-radius: 4px; margin-bottom: 12px; }
.pt-strip div { padding: 5px 8px; border-right: 1px solid var(--rule); font-size: 9.5pt; }
.pt-strip div:last-child { border-right: 0; }
.pt-strip b { display: block; font-size: 6.8pt; letter-spacing: .1em; text-transform: uppercase; color: var(--muted); font-weight: 600; }
.sect { font: 700 8pt var(--sans); letter-spacing: .12em; text-transform: uppercase; color: var(--teal); border-bottom: 1px solid var(--teal); padding-bottom: 2px; margin: 12px 0 6px; }
.yn { width: 100%; font-size: 9pt; }
.yn td { padding: 3.5px 6px; border-bottom: 1px solid #e3e8e8; }
.yn td.c { width: 34px; text-align: center; }
.yn th { font-size: 7pt; color: var(--muted); letter-spacing: .08em; text-transform: uppercase; padding: 3px 6px; }
.cols2 { columns: 2; column-gap: 22px; }
.cols2 table { break-inside: avoid; }

/* Lab report */
.lab { font-family: var(--mono); font-size: 8.8pt; }
.lab table { font-size: 8.6pt; }
.lab th { border-bottom: 1.5px solid var(--ink); padding: 4px 6px; font-weight: 700; font-size: 7.6pt; text-transform: uppercase; letter-spacing: .04em; }
.lab td { padding: 4px 6px; border-bottom: 1px dotted #b7c0c1; }
.lab .flag { font-weight: 800; color: var(--coral); }
.lab .grp td { font-weight: 700; background: var(--tint); border-bottom: 0; }

/* Perio chart */
.chart { width: 100%; table-layout: fixed; font: 7.6pt var(--mono); }
.chart td, .chart th { border: 1px solid #b9c4c5; text-align: center; padding: 1.5px 0; height: 15px; }
.chart th.rl, .chart td.rl { text-align: left; padding-left: 4px; font: 600 6.6pt var(--sans); color: var(--muted); letter-spacing: .02em; width: 0.72in; border-left: 1px solid #b9c4c5; }
.chart .tn { font: 700 8pt var(--sans); background: var(--tint); }
.chart .site { font: 5.6pt var(--sans); color: var(--muted); height: 11px; }
.chart .miss { background: repeating-linear-gradient(135deg, #f0f2f2 0 4px, #e2e6e6 4px 8px); color: #9aa5a7; }
.chart .pd5 { font-weight: 800; }
.chart .pd6 { font-weight: 800; color: var(--coral); }
.chart .hl { outline: 2px solid var(--teal); outline-offset: -2px; background: var(--teal-2); }
.chart .bop { color: var(--coral); font-size: 9pt; line-height: 1; }
.chart .calrow td:not(.rl) { background: #fbfcfc; }
.chart .tb td { border-left-width: 1px; }
.chart .gap td { border: 0; height: 6px; }
.chart .t0 { border-left: 2px solid #6e7c7f !important; }

/* Cards */
.cardgrid { display: grid; grid-template-columns: 2.9in 2.9in; grid-auto-rows: 3.9in; gap: 0.3in 0.5in; justify-content: center; margin-top: 0.2in; }
.tcard { width: 2.9in; height: 3.9in; padding: 0.2in; display: flex; flex-direction: column; gap: 10px; border-radius: 0; }
.tcard .ic { height: 1.25in; background: var(--tint); border-radius: 6px; display: grid; place-items: center; }
.tcard h3 { font-size: 13pt; line-height: 1.15; }
.tcard p { font-size: 10pt; color: #33403f; }
.tcard .tag { margin-top: auto; font: 600 7pt var(--sans); letter-spacing: .12em; text-transform: uppercase; color: var(--muted); }
.tback { width: 2.9in; height: 3.9in; display: grid; place-items: center; background: var(--teal); color: #fff; text-align: center; }
.tback .L { font: 800 96pt/1 var(--sans); }
.tback small { display: block; font: 600 7pt var(--sans); letter-spacing: .14em; text-transform: uppercase; opacity: .8; margin-top: 6px; }

/* Board */
.board { height: 100%; display: flex; flex-direction: column; gap: 0.16in; }
.slot { width: 2.9in; height: 3.9in; border: 2px dashed #7d8a8c; border-radius: 8px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; color: var(--muted); }
.slot .ph { font: 800 26pt var(--sans); color: var(--teal); letter-spacing: -.02em; }
.slot small { font-size: 8pt; letter-spacing: .1em; text-transform: uppercase; }
.arrow { font: 800 26pt var(--sans); color: var(--teal); align-self: center; }
`;

/* ------------------------------------------------------------ primitives */
const page = (inner, cls = "") => `<section class="page ${cls}">${inner}</section>`;
const foot = (label, set) => `<div class="foot"><span><b>Perio Panic: The Race to Save the Smile</b> · DEN 624 Periodontology I</span><span>Fictional patient · Educational simulation</span><span>${label}${set ? ` · <b>Set ${set}</b>` : ""}</span></div>`;
const cb = (on) => `<span class="cb ${on ? "on" : ""}"></span>`;
const ptStrip = () => `<div class="pt-strip"><div><b>Patient</b>${P.name}</div><div><b>DOB</b>${P.dob}</div><div><b>Age / Sex</b>${P.age} / ${P.sex}</div><div><b>Record #</b><span class="mono">${P.id}</span></div><div><b>Printed</b>11/02/2026</div></div>`;
const head = (org, sub, title, right = "") => `<div class="formhead"><div><div class="org">${org}<small>${sub}</small></div><h2 style="margin-top:6px">${title}</h2></div><div style="text-align:right">${right}<div class="stamp" style="margin-top:6px">Fictional · Educational simulation</div></div></div>`;

function sign(n, title, objective, steps, bring, leave) {
  return page(`<div class="sign">
    <div><div class="eyebrow" style="font-size:11pt">Perio Panic · Station</div><div class="num">${n}</div><h1>${title}</h1><p class="muted" style="font-size:13pt;margin-top:8px">${objective}</p></div>
    <ol>${steps.map((s) => `<li>${s}</li>`).join("")}</ol>
    <div class="bring"><div><b>You need</b>${bring}</div><div><b>You leave with</b>${leave}</div></div>
  </div>`);
}

/* ------------------------------------------------------------- Station 3 */
function s3Cover() {
  return page(`<div style="height:9.6in;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;gap:18px;border:3px double var(--ink);padding:0.6in">
    <div class="stamp" style="font-size:12pt;padding:6px 14px">Confidential</div>
    <h1 style="font-size:36pt">Patient Record</h1>
    <p style="font-size:14pt">${P.name} · DOB ${P.dob} · Record #<span class="mono">${P.id}</span></p>
    <p class="muted" style="max-width:4.6in;font-size:11pt">Released by the Station 2 lock. This folder holds everything the dental team received before the periodontal exam. Somewhere in it are the findings that will change this patient's diagnosis.</p>
    <table class="kv" style="max-width:4.2in;margin-top:12px;font-size:10.5pt"><tr><td>Evidence A</td><td>Patient intake: medical history</td></tr><tr><td>Evidence B</td><td>Pharmacy medication profile</td></tr><tr><td>Evidence C</td><td>Laboratory report</td></tr><tr><td>Evidence D</td><td>Physician correspondence</td></tr></table>
  </div>`);
}

function s3History() {
  const left = [
    ["Heart disease, heart attack or angina", 0], ["High blood pressure", 1], ["Stroke", 0], ["Artificial heart valve or joint", 0],
    ["Diabetes or high blood sugar", 1], ["Thyroid disease", 0], ["Kidney disease", 0], ["Liver disease or hepatitis", 0],
    ["Asthma or lung disease", 0], ["Bleeding problems or anemia", 0], ["High cholesterol", 1], ["Cancer, radiation or chemotherapy", 0],
  ];
  const right = [
    ["Do you currently smoke or use tobacco?", 1], ["Do you drink alcohol?", 1], ["Are you under a physician's care now?", 1],
    ["Hospitalized in the last 5 years?", 0], ["Do your gums bleed when you brush?", 1], ["Have you lost a tooth because it was loose?", 1],
    ["Do you have a dry mouth?", 0], ["Have you noticed bad breath or a bad taste?", 1], ["Taking a bisphosphonate (bone medication)?", 0], ["Pregnant or nursing?", null],
  ];
  const yn = (rows) => `<table class="yn"><tr><th></th><th class="c">Yes</th><th class="c">No</th></tr>${rows.map(([q, v]) => `<tr><td>${q}</td><td class="c">${v === null ? "<span class='muted'>n/a</span>" : cb(v === 1)}</td><td class="c">${v === null ? "" : cb(v === 0)}</td></tr>`).join("")}</table>`;
  return page(`${head("Tanner Periodontics Teaching Clinic", "Patient intake · Health history questionnaire", "Medical History", `<div class="eyebrow">Evidence A</div>`)}
    ${ptStrip()}
    <div class="sect">Reason for visit</div>
    <p class="hand" style="font-size:12.5pt">${P.chief}</p>
    <div class="row" style="margin-top:4px">
      <div class="grow"><div class="sect">Conditions · Have you ever had…</div>${yn(left)}</div>
      <div class="grow"><div class="sect">Habits and dental history</div>${yn(right)}</div>
    </div>
    <div class="sect">Details for any “yes” answers</div>
    <table class="kv" style="font-size:9.5pt">
      <tr><td>Diabetes</td><td class="hand">Type 2, diagnosed 2019. “Doctor says my sugar is still too high.”</td></tr>
      <tr><td>Blood pressure / cholesterol</td><td class="hand">On pills for both.</td></tr>
      <tr><td>Tobacco</td><td class="hand">Cigarettes, since my early 20s. Trying to cut back.</td></tr>
      <tr><td>Alcohol</td><td class="hand">2–3 beers on weekends.</td></tr>
      <tr><td>Lost tooth</td><td class="hand">Upper left back tooth pulled in 2023. It got loose and the gum was swollen.</td></tr>
      <tr><td>Allergies</td><td class="hand"><b>Penicillin</b> (hives as a kid). No latex allergy.</td></tr>
      <tr><td>Physician</td><td class="hand">Dr. Elena Ward, Big Sandy Family Medicine. Last visit October 2026.</td></tr>
      <tr><td>Family history</td><td class="hand">Father: type 2 diabetes. Mother: “lost most of her teeth by 55.”</td></tr>
    </table>
    <div class="row" style="margin-top:14px;align-items:flex-end"><div class="grow"><div class="line hand" style="font-size:13pt;padding-left:4px">Robert Delaney</div><div class="muted" style="font-size:7.5pt">Patient signature</div></div><div style="width:1.6in"><div class="line hand" style="font-size:12pt;padding-left:4px">11/02/2026</div><div class="muted" style="font-size:7.5pt">Date</div></div></div>`);
}

function s3Meds() {
  const meds = [
    ["Metformin ER", "1,000 mg tablet", "1 tablet twice daily with meals", "Type 2 diabetes", "06/2019"],
    ["Glipizide", "5 mg tablet", "1 tablet daily before breakfast", "Type 2 diabetes", "10/2026 (dose increased)"],
    ["Lisinopril", "20 mg tablet", "1 tablet daily", "Hypertension", "02/2021"],
    ["Atorvastatin", "20 mg tablet", "1 tablet at bedtime", "High cholesterol", "02/2021"],
    ["Ibuprofen (OTC)", "200 mg tablet", "2 tablets as needed", "Back pain / tooth pain", "Self-reported"],
  ];
  return page(`${head("Mountain Rx Community Pharmacy", "Patient medication profile · Printed at patient request", "Medication List", `<div class="eyebrow">Evidence B</div>`)}
    ${ptStrip()}
    <div class="sect">Active prescriptions and reported medications</div>
    <table class="lab" style="font-family:var(--sans)"><tr><th>Drug</th><th>Strength</th><th>Directions</th><th>Prescribed for</th><th>Started</th></tr>
    ${meds.map((m) => `<tr>${m.map((c, i) => `<td${i === 0 ? ' style="font-weight:700"' : ""}>${c}</td>`).join("")}</tr>`).join("")}</table>
    <div class="sect">Allergies and alerts on file</div>
    <table class="kv"><tr><td>Drug allergy</td><td><b>Penicillin</b>: hives (childhood)</td></tr>
    <tr><td>Pharmacist note</td><td>Glipizide can cause low blood sugar if a meal is skipped. Patient counseled 10/21/2026.</td></tr>
    <tr><td>Tobacco products</td><td>Nicotine replacement offered at pickup 10/21/2026. Patient declined.</td></tr>
    <tr><td>Refill history</td><td>Metformin and glipizide filled on time. Atorvastatin 9 days late in September.</td></tr></table>
    <div class="box" style="margin-top:18px;background:var(--tint);border:0">
      <h3>Team note</h3><p class="muted" style="margin-top:3px">Which of these medications point to a condition that affects periodontal disease? Which detail matters for the day of treatment?</p>
    </div>`);
}

function s3Lab() {
  const rows = [
    ["grp", "Diabetes monitoring"],
    ["Hemoglobin A1c", "8.2", "H", "%", "4.0–5.6"],
    ["Estimated average glucose (eAG)", "189", "H", "mg/dL", "—"],
    ["Glucose, fasting", "168", "H", "mg/dL", "70–99"],
    ["grp", "Lipid panel"],
    ["Cholesterol, total", "212", "H", "mg/dL", "<200"],
    ["LDL cholesterol (calc.)", "131", "H", "mg/dL", "<100"],
    ["HDL cholesterol", "38", "L", "mg/dL", ">40"],
    ["Triglycerides", "215", "H", "mg/dL", "<150"],
    ["grp", "Complete blood count"],
    ["White blood cells", "7.8", "", "x10³/µL", "4.0–10.5"],
    ["Hemoglobin", "14.6", "", "g/dL", "13.5–17.5"],
    ["Platelets", "252", "", "x10³/µL", "150–400"],
    ["grp", "Basic metabolic"],
    ["Creatinine", "0.9", "", "mg/dL", "0.7–1.3"],
    ["eGFR", "98", "", "mL/min/1.73m²", ">60"],
  ];
  return page(`<div class="lab">${head("Big Sandy Regional Clinical Laboratory", "Accession 26-110284 · Specimen: venous blood, fasting", "Laboratory Report", `<div class="eyebrow">Evidence C</div>`)}
    ${ptStrip()}
    <table class="kv" style="font-family:var(--mono);font-size:8.4pt;margin-bottom:10px"><tr><td>Ordering provider</td><td>Elena Ward, MD · Big Sandy Family Medicine</td></tr><tr><td>Collected / Reported</td><td>10/14/2026 07:42 · 10/15/2026 11:06</td></tr></table>
    <table><tr><th>Test</th><th>Result</th><th>Flag</th><th>Units</th><th>Reference</th></tr>
    ${rows.map((r) => r[0] === "grp" ? `<tr class="grp"><td colspan="5">${r[1]}</td></tr>` : `<tr><td>${r[0]}</td><td class="${r[2] ? "flag" : ""}">${r[1]}</td><td class="flag">${r[2]}</td><td>${r[3]}</td><td>${r[4]}</td></tr>`).join("")}</table>
    <div class="box" style="margin-top:12px;font-size:8.2pt;line-height:1.5">
      <b>HbA1c interpretation (ADA):</b> below 5.7% normal · 5.7–6.4% prediabetes · 6.5% or higher consistent with diabetes.
      For most adults with diabetes, the treatment goal is below 7.0%. Result reflects average glycemia over the previous 2–3 months.
    </div>
    <p class="muted" style="margin-top:10px;font-size:7.6pt">H = above reference range · L = below reference range. Electronically verified by S. Mullins, MLS(ASCP).</p></div>`);
}

function s3Note() {
  return page(`${head("Big Sandy Family Medicine", "Elena Ward, MD · Internal Medicine", "Physician Progress Note", `<div class="eyebrow">Evidence D</div>`)}
    ${ptStrip()}
    <table class="kv" style="margin-bottom:10px"><tr><td>Visit date</td><td>10/18/2026 · Follow-up, diabetes and hypertension</td></tr><tr><td>Copy sent to</td><td>Tanner Periodontics Teaching Clinic (referral for bleeding gums)</td></tr></table>
    <div class="stack" style="font-size:10pt;line-height:1.55">
      <p><b>S:</b> 48-year-old man with type 2 diabetes (dx 2019), hypertension and hyperlipidemia. Reports good adherence to metformin. Admits frequent snacking. Gums bleed when brushing for several months; one lower right molar “feels loose.”</p>
      <p><b>Social:</b> Current smoker, <b>about 12 cigarettes per day</b> for roughly 25 years (≈15 pack-years). Has cut down from a pack a day but not quit. Drinks 2–3 beers on weekends. Works as a long-haul truck driver.</p>
      <p><b>O:</b> BP 138/86. BMI 31.2. Foot exam normal. Labs from 10/14: HbA1c <b>8.2%</b> (was 7.6% in April), fasting glucose 168 mg/dL, LDL 131 mg/dL.</p>
      <p><b>A/P:</b></p>
      <ol style="margin:0;padding-left:20px">
        <li>Type 2 diabetes, <b>not at goal</b>. Increase glipizide to 5 mg daily; continue metformin. Recheck HbA1c in 3 months. Goal below 7%.</li>
        <li>Tobacco use disorder. Counseled for 5 minutes on cessation. Declined nicotine replacement today; will reconsider.</li>
        <li>Hypertension, near goal. Continue lisinopril.</li>
        <li>Bleeding gums, loose tooth. <b>Referred to dentistry for periodontal evaluation.</b> Periodontal inflammation can make glycemic control harder; please share findings.</li>
      </ol>
    </div>
    <div style="margin-top:22px" class="hand">Elena Ward, MD</div><div class="muted" style="font-size:8pt">Electronically signed 10/18/2026 16:20</div>`);
}

function s3Labels() {
  const labs = [["A", "Patient intake", "Medical history questionnaire"], ["B", "Pharmacy", "Medication profile"], ["C", "Laboratory", "Blood work, 10/14/2026"], ["D", "Physician", "Progress note and referral"]];
  return page(`<div class="row" style="justify-content:space-between;align-items:baseline"><h2>Evidence envelope labels</h2><span class="scissors">✂ Cut on the dashed lines and tape one label to each envelope</span></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.25in;margin-top:0.25in">
    ${labs.map(([l, a, b]) => `<div class="cut" style="height:3.6in;padding:0.3in;display:flex;flex-direction:column;justify-content:space-between">
      <div class="stamp">Evidence · Confidential</div>
      <div><div style="font:800 90pt/0.9 var(--sans);color:var(--teal)">${l}</div><h2 style="font-size:18pt;margin-top:8px">${a}</h2><p class="muted" style="font-size:11pt">${b}</p></div>
      <p class="mono" style="font-size:8pt">Case ${P.id} · ${P.name}</p></div>`).join("")}</div>`);
}

function riskCard() {
  const field = (label, h = 26) => `<div><div style="font-size:8.5pt;font-weight:600;margin-bottom:3px">${label}</div><div class="write" style="height:${h}px"></div></div>`;
  return `<div class="cut" style="height:4.75in;padding:0.22in 0.26in;display:flex;flex-direction:column;gap:7px">
    <div class="row" style="justify-content:space-between"><div class="eyebrow">Student worksheet · Carry to Station 4</div><span class="mono muted" style="font-size:7pt">Team: ______________</span></div>
    <h2>Periodontal Risk Assessment Card</h2>
    <div class="row"><div class="grow">${field("Relevant systemic condition")}</div><div class="grow">${field("Patient's HbA1c")}</div><div class="grow">${field("Cigarettes smoked per day")}</div></div>
    <div><div style="font-size:8.5pt;font-weight:600;margin-bottom:3px">Grade modifiers present (check all that apply)</div>
      <div style="font-size:9pt">${cb(0)} HbA1c 7.0% or higher &nbsp;&nbsp; ${cb(0)} 10 or more cigarettes per day &nbsp;&nbsp; ${cb(0)} Neither</div></div>
    ${field("Other findings the team should flag before treatment (medications, allergies)", 30)}
    ${field("How might these findings influence periodontal disease progression and healing?", 62)}
    <div class="row" style="justify-content:space-between;font-size:7.5pt" class="muted"><span class="muted">Game master check: ______</span><span class="muted">Fictional patient · Set card</span></div>
  </div>`;
}
const s3Cards = () => page(`<div class="stack" style="gap:0.2in">${riskCard()}${riskCard()}</div>`);

/* ------------------------------------------------------------- Station 4 */
const MAX = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16];
const MAND = [32, 31, 30, 29, 28, 27, 26, 25, 24, 23, 22, 21, 20, 19, 18, 17];
// Viewer's left side shows distal first for the patient's right side teeth.
const rightSide = (n) => (n >= 1 && n <= 8) || (n >= 25 && n <= 32);
const order = (n) => (rightSide(n) ? [0, 1, 2] : [2, 1, 0]);
const isHl = (n, s, i) => highlighted.some((h) => h.tooth === n && h.s === s && h.i === i);

function chartArch(list, maxillary, answers) {
  const cells = (fn, cls = "") => list.map((n, k) => {
    const d = teeth[n];
    return order(n).map((i, j) => {
      const first = j === 0 ? " t0" : "";
      if (!d) return `<td class="miss${first}">${j === 1 ? "✕" : ""}</td>`;
      return fn(d, n, i, j, first);
    }).join("");
  }).join("");
  const whole = (fn) => list.map((n) => { const d = teeth[n]; return d ? `<td colspan="3" class="t0">${fn(d, n)}</td>` : `<td colspan="3" class="miss t0">—</td>`; }).join("");
  const siteNames = (s) => cells((d, n, i, j, first) => `<td class="site${first}">${["D", s === "F" ? (maxillary ? "B" : "B") : "L", "M"][i]}</td>`);
  const val = (s, key) => cells((d, n, i, j, first) => {
    const v = d[s][key][i];
    const pdc = key === "pd" ? (v >= 6 ? " pd6" : v >= 5 ? " pd5" : "") : "";
    const txt = key === "gm" ? (v > 0 ? "+" + v : v === 0 ? "0" : String(v)) : v;
    return `<td class="${first}${pdc}${isHl(n, s, i) ? " hl" : ""}">${txt}</td>`;
  });
  const calRow = (s) => cells((d, n, i, j, first) => `<td class="${first}${isHl(n, s, i) ? " hl" : ""}">${answers ? cal(d[s].pd[i], d[s].gm[i]) : ""}</td>`);
  const bop = (s) => cells((d, n, i, j, first) => `<td class="${first}"><span class="bop">${d["bop" + s][i] ? "●" : ""}</span></td>`);
  const tn = list.map((n) => `<td colspan="3" class="tn t0 ${teeth[n] ? "" : "miss"}">${n}</td>`).join("");
  const outer = maxillary ? "Facial (buccal)" : "Facial (buccal)";
  const inner = maxillary ? "Lingual (palatal)" : "Lingual";
  const rowsF = [
    `<tr><td class="rl">Mobility</td>${whole((d) => d.mob || "")}</tr>`,
    `<tr><td class="rl">Furcation (F)</td>${whole((d) => d.furc ? `<b>${d.furc}</b>` : "")}</tr>`,
    `<tr><td class="rl">${outer} site</td>${siteNames("F")}</tr>`,
    `<tr><td class="rl">Gingival margin</td>${val("F", "gm")}</tr>`,
    `<tr><td class="rl"><b>Probing depth</b></td>${val("F", "pd")}</tr>`,
    `<tr class="calrow"><td class="rl"><b>CAL</b></td>${calRow("F")}</tr>`,
    `<tr><td class="rl">Bleeding</td>${bop("F")}</tr>`,
  ];
  const rowsL = [
    `<tr><td class="rl">Bleeding</td>${bop("L")}</tr>`,
    `<tr class="calrow"><td class="rl"><b>CAL</b></td>${calRow("L")}</tr>`,
    `<tr><td class="rl"><b>Probing depth</b></td>${val("L", "pd")}</tr>`,
    `<tr><td class="rl">Gingival margin</td>${val("L", "gm")}</tr>`,
    `<tr><td class="rl">${inner} site</td>${siteNames("L")}</tr>`,
  ];
  const tooth = `<tr><td class="rl">Tooth</td>${tn}</tr>`;
  const body = maxillary ? [...rowsF, tooth, ...rowsL] : [...rowsL.slice().reverse(), tooth, ...rowsF.slice().reverse()];
  return `<table class="chart"><colgroup><col style="width:0.78in">${list.map(() => "<col><col><col>").join("")}</colgroup>${body.join("")}</table>`;
}

function s4Chart(answers = false) {
  return page(`<div class="row" style="justify-content:space-between;align-items:flex-end;border-bottom:2.5px solid var(--ink);padding-bottom:6px;margin-bottom:6px">
      <div><div class="eyebrow">Tanner Periodontics Teaching Clinic · ${answers ? "Game master key: CAL filled in" : "Comprehensive periodontal examination"}</div><h2 style="margin-top:3px">Periodontal Chart · ${P.name}, ${P.age} · Record #${P.id}</h2></div>
      <div style="text-align:right;font-size:8pt" class="muted">Exam 11/02/2026 · Examiner: D3 student, verified by faculty<br><span class="stamp" style="margin-top:3px">Fictional · Educational simulation</span></div></div>
    <div class="row" style="font-size:7.6pt;margin-bottom:6px;gap:18px">
      <div><b>Missing teeth:</b> #1, #16, #17, #32 (third molars, extracted age 19, impacted) · <b>#14</b> (extracted 2023: “loose, swollen gum”)</div>
    </div>
    <div class="eyebrow" style="margin:2px 0 2px">Maxillary · patient's right → left</div>
    ${chartArch(MAX, true, answers)}
    <div class="eyebrow" style="margin:8px 0 2px">Mandibular · patient's right → left</div>
    ${chartArch(MAND, false, answers)}
    <div class="row" style="margin-top:8px;font-size:7.6pt;gap:22px;align-items:flex-start">
      <div class="grow"><b>Gingival margin:</b> − = apical to the CEJ (recession) · + = coronal to the CEJ · 0 = at the CEJ. &nbsp;<b>CAL = PD − GM.</b> &nbsp;Bold = PD 5 mm · <span style="color:var(--coral);font-weight:800">red</span> = PD 6 mm or more · <span style="color:var(--coral)">●</span> = bleeding on probing</div>
      <div style="width:3.3in"><span style="display:inline-block;width:12px;height:10px;background:var(--teal-2);outline:2px solid var(--teal);vertical-align:-1px"></span> <b>Shaded sites:</b> calculate CAL for your worksheet. Hygienist's tally: <b>${stats.affected} of ${stats.present}</b> teeth present have interdental CAL of 3 mm or more.</div>
    </div>`, "land");
}

function calFigure(pd, gm) {
  // Simple side view: CEJ line, gingival margin, pocket base. 12 px per mm.
  const s = 12, cej = 60, gmY = cej - gm * s, base = gmY + pd * s;
  const ann = (y1, y2, x, txt, col) => `<line x1="${x}" y1="${y1}" x2="${x}" y2="${y2}" stroke="${col}" stroke-width="1.6" marker-start="url(#a)" marker-end="url(#a)"/><text x="${x + 7}" y="${(y1 + y2) / 2 + 4}" font-size="11" font-family="Inter" font-weight="700" fill="${col}">${txt}</text>`;
  return `<svg viewBox="0 0 230 190" width="2.2in" height="1.82in"><defs><marker id="a" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="currentColor"/></marker></defs>
    <path d="M70 0 L70 190" stroke="#1b2326" stroke-width="2"/><rect x="40" y="0" width="30" height="${cej}" fill="#f4f1e8" stroke="#1b2326" stroke-width="1"/>
    <rect x="40" y="${cej}" width="30" height="${190 - cej}" fill="#e8dcc0" stroke="#1b2326" stroke-width="1"/>
    <path d="M70 ${gmY} q 40 6 60 30 L130 190 L70 190 Z" fill="#f0b3a8" opacity=".85"/>
    <line x1="30" y1="${cej}" x2="150" y2="${cej}" stroke="#1b2326" stroke-dasharray="4 3"/><text x="2" y="${cej + 4}" font-size="10" font-family="Inter">CEJ</text>
    <line x1="70" y1="${base}" x2="150" y2="${base}" stroke="#1f6870" stroke-width="1.4"/><text x="152" y="${base + 4}" font-size="9.5" font-family="Inter" fill="#1f6870">pocket base</text>
    <line x1="70" y1="${gmY}" x2="140" y2="${gmY}" stroke="#c9503f" stroke-width="1.4"/><text x="142" y="${gmY - 3}" font-size="9.5" font-family="Inter" fill="#c9503f">gingival margin</text>
    <g color="#1f6870">${ann(gmY, base, 104, "PD " + pd + " mm", "#1f6870")}</g>
    ${gm !== 0 ? `<g color="#c9503f">${ann(Math.min(cej, gmY), Math.max(cej, gmY), 24, Math.abs(gm) + " mm", "#c9503f")}</g>` : ""}
  </svg>`;
}

function s4Cards() {
  const card = (c) => `<div class="cut" style="padding:0.2in;display:flex;gap:0.2in;align-items:center;height:2.75in">
    ${calFigure(c.pd, c.gm)}
    <div class="stack grow" style="gap:6px"><div class="eyebrow">Clinical measurement card ${c.id}</div><h2>${c.label}</h2>
    <table class="kv" style="font-size:10pt"><tr><td>Probing depth</td><td class="mono"><b>${c.pd} mm</b></td></tr><tr><td>Gingival margin</td><td class="mono"><b>${c.gm > 0 ? "+" : ""}${c.gm} mm</b></td></tr></table>
    <p class="muted" style="font-size:9pt">${c.note}</p>
    <div class="row" style="align-items:center"><b style="font-size:10pt">CAL =</b><div class="write" style="width:0.8in"></div><span class="muted">mm</span></div></div></div>`;
  return page(`<div class="row" style="justify-content:space-between;align-items:baseline"><h2>Station 4 · Clinical measurement cards</h2><span class="scissors">✂ Cut out and laminate</span></div>
    <div class="stack" style="margin-top:0.18in;gap:0.18in">${calCards.map(card).join("")}
    <div class="cut" style="padding:0.2in 0.25in;height:3.3in">
      <div class="eyebrow">Reference card</div><h2>Calculating clinical attachment loss</h2>
      <table class="kv" style="margin-top:8px;font-size:10.5pt"><tr><td style="font-weight:700;color:var(--ink)">Gingival margin location</td><td style="font-weight:700">CAL calculation</td></tr>
      <tr><td>At the CEJ</td><td>CAL = probing depth</td></tr><tr><td>Apical to the CEJ (recession)</td><td>CAL = probing depth + recession distance</td></tr><tr><td>Coronal to the CEJ</td><td>CAL = probing depth − coronal distance</td></tr></table>
      <p style="margin-top:10px;font-size:10pt">On this chart the gingival margin is <b>signed</b>: negative for apical, positive for coronal. That makes every case one formula: <b class="mono">CAL = PD − GM</b>.</p>
      <p class="muted" style="margin-top:6px;font-size:9pt">Example: PD 4 mm with GM −2 mm → CAL = 4 − (−2) = 6 mm. Probing depth alone would have under-staged this site.</p>
    </div></div>`);
}

function xray(kind) {
  // Schematic radiographs drawn to scale: 150 px root length, CEJ at y=110 (crown-up orientation).
  const W = 640, Hh = 300, root = 150, cejY = 110;
  const molar = (x, label, opts = {}) => {
    const w = 118;
    const furcY = cejY + 42;
    return `<g>
      <path d="M${x} ${cejY} C ${x - 4} 70, ${x + 4} 34, ${x + 20} 30 L ${x + w - 20} 30 C ${x + w - 4} 34, ${x + w + 4} 70, ${x + w} ${cejY} Z" fill="#e9eef0"/>
      <path d="M${x + 4} ${cejY} L ${x + 14} ${cejY + root} Q ${x + 26} ${cejY + root + 8} ${x + 38} ${cejY + root} L ${x + 50} ${furcY} Q ${x + w / 2} ${furcY - 10} ${x + w - 50} ${furcY} L ${x + w - 38} ${cejY + root} Q ${x + w - 26} ${cejY + root + 8} ${x + w - 14} ${cejY + root} L ${x + w - 4} ${cejY} Z" fill="#d5dde0" opacity=".92"/>
      <path d="M${x + 36} 62 Q ${x + w / 2} 50 ${x + w - 36} 62 L ${x + w - 36} ${cejY + 12} L ${x + 36} ${cejY + 12} Z" fill="#53656b"/>
      ${opts.resto ? `<path d="M${x + 14} 30 L ${x + w - 14} 30 L ${x + w - 20} 58 L ${x + 20} 58 Z" fill="#ffffff"/>` : ""}
      <text x="${x + w / 2}" y="22" text-anchor="middle" font-size="13" font-family="Inter" font-weight="700" fill="#f2f6f7">${label}</text></g>`;
  };
  const premolar = (x, label) => { const w = 76; return `<g>
      <path d="M${x} ${cejY} C ${x - 3} 70, ${x + 4} 36, ${x + w / 2} 30 C ${x + w - 4} 36, ${x + w + 3} 70, ${x + w} ${cejY} Z" fill="#e9eef0"/>
      <path d="M${x + 6} ${cejY} L ${x + w / 2 - 6} ${cejY + root} Q ${x + w / 2} ${cejY + root + 8} ${x + w / 2 + 6} ${cejY + root} L ${x + w - 6} ${cejY} Z" fill="#d5dde0" opacity=".92"/>
      <path d="M${x + w / 2 - 6} 66 L ${x + w / 2 + 6} 66 L ${x + w / 2 + 2} ${cejY + root - 10} L ${x + w / 2 - 2} ${cejY + root - 10} Z" fill="#53656b"/>
      <text x="${x + w / 2}" y="22" text-anchor="middle" font-size="13" font-family="Inter" font-weight="700" fill="#f2f6f7">${label}</text></g>`; };
  const bone = (pts) => `<path d="M0 ${pts[0][1]} ${pts.map(([x, y]) => `L ${x} ${y}`).join(" ")} L ${W} ${pts[pts.length - 1][1]} L ${W} ${Hh} L 0 ${Hh} Z" fill="url(#bone)"/>
    <path d="M0 ${pts[0][1]} ${pts.map(([x, y]) => `L ${x} ${y}`).join(" ")} L ${W} ${pts[pts.length - 1][1]}" fill="none" stroke="#9fb0b5" stroke-width="2"/>`;
  const thirds = (x) => `<g font-family="Inter" font-size="10" fill="#f6c94a">
    <line x1="${x}" y1="${cejY}" x2="${x}" y2="${cejY + root}" stroke="#f6c94a" stroke-width="1.5"/>
    ${[0, 1, 2, 3].map((k) => `<line x1="${x - 6}" y1="${cejY + (k * root) / 3}" x2="${x + 6}" y2="${cejY + (k * root) / 3}" stroke="#f6c94a" stroke-width="1.5"/>`).join("")}
    <text x="${x + 9}" y="${cejY + root / 6 + 4}">coronal ⅓</text><text x="${x + 9}" y="${cejY + root / 2 + 4}">middle ⅓</text><text x="${x + 9}" y="${cejY + (5 * root) / 6 + 4}">apical ⅓</text></g>`;
  const cejLine = `<line x1="0" y1="${cejY}" x2="${W}" y2="${cejY}" stroke="#ffffff" stroke-opacity=".35" stroke-dasharray="5 4"/><text x="6" y="${cejY - 4}" font-size="10" font-family="Inter" fill="#ffffff" fill-opacity=".7">CEJ level</text>`;
  const defs = `<defs><linearGradient id="bone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7f9197"/><stop offset="1" stop-color="#9aabaf"/></linearGradient>
    <pattern id="trab" width="9" height="7" patternUnits="userSpaceOnUse"><path d="M0 3 L9 4 M4 0 L5 7" stroke="#b9c6c9" stroke-opacity=".35" stroke-width="1"/></pattern></defs>`;
  const frame = (inner) => `<svg viewBox="0 0 ${W} ${Hh}" height="2.25in" style="display:block;margin:0 auto;border-radius:6px;background:#121a1d">${defs}${inner}</svg>`;
  const pct = (p) => cejY + p * root;
  const note = (txt) => `<rect x="0" y="${Hh - 30}" width="${W}" height="30" fill="#0b1012" opacity=".9"/><text x="${W / 2}" y="${Hh - 10}" text-anchor="middle" font-size="14" font-family="Inter" font-weight="700" fill="#ff8a76">${txt}</text>`;
  if (kind === "R1") {
    // Maxillary right posterior: #4, #3, #2. Drawn crown-up for clarity.
    const pts = [[0, pct(0.3)], [150, pct(0.3)], [175, pct(0.36)], [250, pct(0.45)], [330, pct(0.42)], [372, pct(0.4)], [430, pct(0.38)], [520, pct(0.36)]];
    return frame(`${bone(pts)}<rect x="0" y="0" width="${W}" height="${Hh}" fill="url(#trab)" opacity=".5"/>${premolar(70, "#4")}${molar(262, "#3")}${molar(420, "#2")}${cejLine}${thirds(232)}
      <circle cx="256" cy="${pct(0.45)}" r="5" fill="none" stroke="#ff7a66" stroke-width="2"/>${note("#3 mesial: bone at 45% of root length")}`);
  }
  if (kind === "R2") {
    // Mandibular left posterior: #20, #19, #18 with an angular defect on #19 distal.
    const d = 3 * 11.5; // 3 mm deeper
    const base = pct(0.32);
    const pts = [[0, pct(0.25)], [140, pct(0.27)], [230, pct(0.3)], [340, base], [372, base + 6], [382, base + d], [390, base + 4], [400, base], [500, pct(0.3)], [600, pct(0.28)]];
    return frame(`${bone(pts)}<rect x="0" y="0" width="${W}" height="${Hh}" fill="url(#trab)" opacity=".5"/>${premolar(60, "#20")}${molar(250, "#19")}${molar(410, "#18")}${cejLine}
      <path d="M368 ${base + 2} L 382 ${base + d} " stroke="#ff7a66" stroke-width="2"/>${note("#19 distal: V-shaped defect ≈3 mm below adjacent crest")}`);
  }
  // R3: Mandibular right bitewing view: #31, #30, #29 with furcation radiolucency on #30.
  const pts = [[0, pct(0.3)], [160, pct(0.32)], [300, pct(0.36)], [470, pct(0.3)], [600, pct(0.27)]];
  return frame(`${bone(pts)}<rect x="0" y="0" width="${W}" height="${Hh}" fill="url(#trab)" opacity=".5"/>
    ${molar(80, "#31")}${molar(250, "#30", { resto: true })}${premolar(430, "#29")}${cejLine}
    <path d="M300 ${cejY + 40} L 318 ${cejY + 40} L 309 ${cejY + 82} Z" fill="#121a1d" opacity=".85"/>
    ${note("#30: radiolucency in the furcation")}`);
}

function s4Xrays() {
  const card = (k, title, sub) => `<div class="cut" style="padding:0.14in 0.18in;break-inside:avoid"><div class="row" style="justify-content:space-between;align-items:baseline;margin-bottom:6px"><div><span class="eyebrow">Radiograph ${k}</span> <b style="font-size:11pt;margin-left:6px">${title}</b></div><span class="muted" style="font-size:8pt">${sub}</span></div>${xray(k)}</div>`;
  return page(`<div class="row" style="justify-content:space-between;align-items:baseline"><h2>Station 4 · Radiograph cards</h2><span class="scissors">✂ Cut out and laminate · schematic drawings</span></div>
    <div class="stack" style="margin-top:0.12in;gap:0.12in">
      ${card("R1", "Periapical · maxillary right posterior", "Drawn crown-up for easier reading")}
      ${card("R2", "Periapical · mandibular left posterior", "Compare the crest with the line between CEJs")}
      ${card("R3", "Bitewing · mandibular right posterior", "Look between the roots of the molars")}
    </div>`);
}

function s4Ref() {
  return page(`<div class="cut" style="padding:0.3in">
    <div class="eyebrow">Station 4 reference card · laminate</div><h1 style="font-size:20pt;margin-top:4px">Staging and grading periodontitis</h1>
    <p class="muted" style="margin-top:4px">2017 World Workshop (AAP/EFP). Stage = how much damage and how complex to manage. Grade = how fast it is progressing.</p>
    <div class="sect">Stage · use the worst interdental site</div>
    <table class="lab" style="font-family:var(--sans);font-size:9.5pt"><tr><th>Stage</th><th>Interdental CAL (worst site)</th><th>Radiographic bone loss</th><th>Tooth loss from periodontitis</th><th>Complexity</th></tr>
      <tr><td><b>I</b></td><td>1–2 mm</td><td>Coronal third, below 15%</td><td>None</td><td>Max PD 4 mm or less, mostly horizontal bone loss</td></tr>
      <tr><td><b>II</b></td><td>3–4 mm</td><td>Coronal third, 15–33%</td><td>None</td><td>Max PD 5 mm or less, mostly horizontal bone loss</td></tr>
      <tr><td><b>III</b></td><td>5 mm or more</td><td>Middle third of root and beyond</td><td>4 teeth or fewer</td><td>Any of: PD 6 mm or more, vertical bone loss 3 mm or more, Class II or III furcation, moderate ridge defect</td></tr>
      <tr><td><b>IV</b></td><td>5 mm or more</td><td>Middle third of root and beyond</td><td>5 teeth or more</td><td>Stage III complexity plus rehabilitation needs: masticatory dysfunction, secondary occlusal trauma, bite collapse, drifting, flaring, fewer than 20 remaining teeth</td></tr></table>
    <p style="font-size:9pt;margin-top:5px">Complexity factors can move a case up one stage even when CAL and bone loss point lower.</p>
    <div class="sect">Grade · start at B, then look for evidence</div>
    <table class="lab" style="font-family:var(--sans);font-size:9.5pt"><tr><th>Grade</th><th>Bone loss ÷ age</th><th>Smoking</th><th>Diabetes</th></tr>
      <tr><td><b>A</b> slow</td><td>Less than 0.25</td><td>Nonsmoker</td><td>Normoglycemic, no diabetes</td></tr>
      <tr><td><b>B</b> moderate</td><td>0.25 to 1.0</td><td>Fewer than 10 cigarettes per day</td><td>HbA1c below 7.0%</td></tr>
      <tr><td><b>C</b> rapid</td><td>Greater than 1.0</td><td>10 or more cigarettes per day</td><td>HbA1c 7.0% or higher</td></tr></table>
    <p style="font-size:9pt;margin-top:5px"><b>Bone loss ÷ age</b> = percentage of root length lost at the worst site ÷ the patient's age. Smoking and diabetes are <b>grade modifiers</b>: either one meeting the Grade C threshold moves the grade up, even when the ratio alone says B.</p>
    <div class="sect">Extent</div>
    <p style="font-size:9.5pt">Localized: fewer than 30% of teeth involved · Generalized: 30% or more of teeth · Molar/incisor pattern: first molars and incisors.</p>
    <div class="box" style="margin-top:10px;background:var(--tint);border:0"><b>Write the diagnosis as:</b> <span class="mono">[Extent] periodontitis, Stage __, Grade __</span></div>
  </div>`);
}

function s4Worksheet() {
  const w = (wd = "0.75in") => `<span class="write" style="display:inline-block;width:${wd};height:20px;vertical-align:-5px"></span>`;
  return page(`<div class="row" style="justify-content:space-between;align-items:flex-end;border-bottom:2.5px solid var(--ink);padding-bottom:6px">
      <div><div class="eyebrow">Station 4 · Student worksheet</div><h1 style="font-size:20pt">Crack the Perio Code</h1></div><div class="mono muted" style="font-size:8pt">Team: ________________</div></div>
    <div class="stack" style="gap:6px;margin-top:8px;font-size:9.6pt">
      <div class="sect" style="margin-top:4px">1 · Clinical measurement cards</div>
      <div class="row"><div class="grow">Card A CAL = ${w()} mm</div><div class="grow">Card B CAL = ${w()} mm</div></div>
      <div class="sect">2 · Periodontal chart: CAL at the shaded sites</div>
      <table class="kv" style="font-size:9.4pt"><tr>${highlighted.map((h) => `<td style="color:var(--ink);width:auto;text-align:center"><b>${h.label}</b><br>${w("0.55in")}</td>`).join("")}</tr></table>
      <div>Worst interdental CAL anywhere on the chart: ${w()} mm at tooth ${w("0.6in")}</div>
      <div class="sect">3 · Radiographs</div>
      <div class="row"><div class="grow">Worst bone loss: ${w("0.55in")} % at ${w("0.9in")}</div><div class="grow">Part of the root reached: ${cb(0)}coronal ⅓ ${cb(0)}middle ⅓ ${cb(0)}apical ⅓</div></div>
      <div>Main pattern: ${cb(0)}horizontal ${cb(0)}vertical &nbsp;&nbsp; Vertical defect of 3 mm or more? ${cb(0)}yes ${cb(0)}no &nbsp;&nbsp; Furcation involvement? ${cb(0)}yes ${cb(0)}no</div>
      <div class="sect">4 · Stage</div>
      <div>Teeth lost <i>because of periodontitis</i> (check the chart header): ${w("0.5in")}</div>
      <div>Complexity factors present: ${cb(0)}PD 6 mm or more &nbsp;${cb(0)}vertical bone loss 3 mm or more &nbsp;${cb(0)}Class II/III furcation &nbsp;${cb(0)}none</div>
      <div><b>Stage:</b> ${cb(0)} I &nbsp; ${cb(0)} II &nbsp; ${cb(0)} III &nbsp; ${cb(0)} IV &nbsp;&nbsp; Because: ${w("4.2in")}</div>
      <div class="sect">5 · Grade · use your Risk Assessment Card from Station 3</div>
      <div>Bone loss ÷ age = ${w("0.55in")} % ÷ ${w("0.55in")} years = ${w("0.65in")} → grade by ratio alone: ${w("0.5in")}</div>
      <div>Grade modifiers from Station 3: HbA1c ${w("0.6in")} · cigarettes per day ${w("0.6in")}</div>
      <div><b>Final grade:</b> ${cb(0)} A &nbsp; ${cb(0)} B &nbsp; ${cb(0)} C &nbsp;&nbsp; Because: ${w("4.3in")}</div>
      <div class="sect">6 · Extent</div>
      <div>${w("0.5in")} of ${w("0.5in")} teeth involved = ${w("0.55in")} % → ${cb(0)} localized &nbsp; ${cb(0)} generalized</div>
      <div class="sect">7 · Diagnosis</div>
      <div class="write" style="height:28px"></div>
    </div>
    <div class="box" style="margin-top:12px;border:2px solid var(--ink)">
      <div class="row" style="align-items:center;gap:18px"><div class="grow"><h3>Crack the code</h3><p class="muted" style="font-size:8.8pt">Grade as a number: A = 1, B = 2, C = 3. Enter the four digits on the lock.</p></div>
      ${["Card A CAL", "Card B CAL", "Stage", "Grade"].map((l) => `<div style="text-align:center"><div class="write" style="width:0.55in;height:0.6in"></div><div style="font-size:7pt" class="muted">${l}</div></div>`).join("")}</div>
    </div>`);
}

/* ------------------------------------------------------------- Station 6 */
const icons = {
  brush: `<svg viewBox="0 0 120 80" width="1.6in"><rect x="10" y="44" width="78" height="12" rx="6" fill="none" stroke="#1f6870" stroke-width="4"/><rect x="88" y="34" width="22" height="18" rx="3" fill="none" stroke="#1f6870" stroke-width="4"/>${[0, 1, 2, 3].map((k) => `<line x1="${92 + k * 5}" y1="34" x2="${92 + k * 5}" y2="22" stroke="#1f6870" stroke-width="3"/>`).join("")}<path d="M20 26 q 10 -14 20 0 t 20 0" fill="none" stroke="#c9503f" stroke-width="3.5"/></svg>`,
  curette: `<svg viewBox="0 0 120 80" width="1.6in"><rect x="8" y="36" width="70" height="10" rx="5" fill="none" stroke="#1f6870" stroke-width="4"/><path d="M78 41 L 96 41 Q 106 41 104 30 Q 102 22 94 24" fill="none" stroke="#1f6870" stroke-width="4" stroke-linecap="round"/><circle cx="102" cy="58" r="5" fill="#c9503f"/><circle cx="90" cy="64" r="3.5" fill="#c9503f"/></svg>`,
  probe: `<svg viewBox="0 0 120 80" width="1.6in"><rect x="8" y="20" width="62" height="10" rx="5" fill="none" stroke="#1f6870" stroke-width="4"/><path d="M70 25 L 92 25 Q 98 25 98 32 L 98 70" fill="none" stroke="#1f6870" stroke-width="4" stroke-linecap="round"/>${[0, 1, 2].map((k) => `<line x1="93" y1="${44 + k * 9}" x2="103" y2="${44 + k * 9}" stroke="#c9503f" stroke-width="3"/>`).join("")}</svg>`,
  referral: `<svg viewBox="0 0 120 80" width="1.6in"><rect x="10" y="16" width="44" height="52" rx="4" fill="none" stroke="#1f6870" stroke-width="4"/><line x1="18" y1="30" x2="46" y2="30" stroke="#1f6870" stroke-width="3"/><line x1="18" y1="40" x2="46" y2="40" stroke="#1f6870" stroke-width="3"/><line x1="18" y1="50" x2="38" y2="50" stroke="#1f6870" stroke-width="3"/><path d="M64 42 L 102 42 M 90 30 L 104 42 L 90 54" fill="none" stroke="#c9503f" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  calendar: `<svg viewBox="0 0 120 80" width="1.6in"><rect x="28" y="14" width="64" height="56" rx="5" fill="none" stroke="#1f6870" stroke-width="4"/><line x1="28" y1="28" x2="92" y2="28" stroke="#1f6870" stroke-width="4"/>${[0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => `<rect x="${36 + c * 13}" y="${35 + r * 11}" width="7" height="6" fill="${r === 1 && c === 2 ? "#c9503f" : "#9fc0c3"}"/>`).join("")).join("")}<path d="M40 8 v 12 M 80 8 v 12" stroke="#1f6870" stroke-width="4" stroke-linecap="round"/></svg>`,
};

function s6Summary() {
  const field = (l, h = 24) => `<tr><td>${l}</td><td><div class="write" style="height:${h}px"></div></td></tr>`;
  return page(`${head("Tanner Periodontics Teaching Clinic", "Case conference · Treatment planning", "Patient Summary Sheet", `<div class="eyebrow">Station 6</div>`)}
    ${ptStrip()}
    <div class="sect">What the team already knows</div>
    <table class="kv"><tr><td>Chief complaint</td><td>${P.chief}</td></tr>
      <tr><td>Medical history</td><td>Type 2 diabetes (2019), hypertension, hyperlipidemia. Penicillin allergy (hives).</td></tr>
      <tr><td>Medications</td><td>Metformin ER, glipizide (recently increased), lisinopril, atorvastatin, OTC ibuprofen</td></tr>
      <tr><td>Social history</td><td>Long-haul truck driver; drinks 2–3 beers on weekends</td></tr>
      <tr><td>Dental history</td><td>Third molars removed at 19. #14 extracted 2023 after it became loose.</td></tr>
      <tr><td>Clinical findings</td><td>Generalized bleeding on probing, PD up to 6 mm, Class II furcations on #3 and #30, mobility on #3, #15, #30, #31</td></tr>
      <tr><td>Radiographic findings</td><td>Bone loss into the middle third (worst #3 mesial), vertical defect on #19 distal</td></tr></table>
    <div class="sect">Bring forward from earlier stations</div>
    <table class="kv">${field("HbA1c (Station 3)")}${field("Cigarettes per day (Station 3)")}${field("Diagnosis (Station 4)", 28)}</table>
    <div class="sect">Day-of-treatment checklist</div>
    <p class="muted" style="font-size:9.5pt">Before any appointment for this patient, which two medical details from the record should the team confirm? Write them here and be ready to explain.</p>
    <div class="write" style="height:30px;margin-top:6px"></div><div class="write" style="height:30px;margin-top:6px"></div>`);
}

function cardFront(c) {
  return `<div class="tcard cut"><div class="ic">${icons[c.icon]}</div><h3>${c.title}</h3><p>${c.body}</p><div class="tag">Treatment card · Station 6</div></div>`;
}
function cardBack(c) {
  return `<div class="tback cut"><div><div class="L">${c.letter}</div><small>Game master check</small></div></div>`;
}
function s6Cards() {
  const cards = cardPrintOrder.map((p) => treatmentCards.find((c) => c.phase === p));
  const pages = [cards.slice(0, 4), cards.slice(4)];
  let out = "";
  pages.forEach((group, gi) => {
    out += page(`<div class="row" style="justify-content:space-between;align-items:baseline"><h2>Station 6 · Treatment cards (fronts ${gi + 1}/2)</h2><span class="scissors">✂ Print double-sided, flip on the long edge, then cut and laminate</span></div>
      <div class="cardgrid">${group.map(cardFront).join("")}</div>`);
    // Backs: swap columns so each back lands behind its front when printed duplex (long-edge flip).
    const mirrored = [];
    for (let r = 0; r < group.length; r += 2) { const a = group[r], b = group[r + 1]; if (b) mirrored.push(b, a); else mirrored.push(null, a); }
    out += page(`<div class="row" style="justify-content:space-between;align-items:baseline"><h2>Station 6 · Treatment cards (backs ${gi + 1}/2)</h2><span class="scissors">Backs · in order the letters spell the final word</span></div>
      <div class="cardgrid">${mirrored.map((c) => (c ? cardBack(c) : `<div></div>`)).join("")}</div>`);
  });
  return out;
}

function boardHeader(compact) {
  return `<div class="row" style="justify-content:space-between;align-items:flex-end;border-bottom:3px solid var(--ink);padding-bottom:8px">
    <div><div class="eyebrow" style="font-size:${compact ? 8 : 10}pt">Perio Panic · Station 6</div><h1 style="font-size:${compact ? 22 : 34}pt">The Final Treatment Plan</h1></div>
    <div style="text-align:right;font-size:${compact ? 9 : 11}pt"><b>${P.name}</b>, ${P.age} · Record #${P.id}<br><span class="muted">Place the five treatment cards in clinical order.</span></div></div>`;
}
const slot = (n) => `<div class="slot"><div class="ph">Phase ${n}</div><small>Place card here</small></div>`;
const arrow = `<div class="arrow">→</div>`;
const lined = (label, h, n = 2) => `<div class="grow"><div style="font-weight:700;font-size:10pt;margin-bottom:4px">${label}</div>${Array.from({ length: n }, () => `<div class="line" style="height:${h}px"></div>`).join("")}</div>`;
function diagBox(big) {
  return `<div class="box" style="border:2px solid var(--ink);display:flex;gap:16px;align-items:center;font-size:${big ? 12 : 10}pt"><b>Diagnosis</b><span>_____________ periodontitis, Stage _____ , Grade _____</span><span class="muted" style="margin-left:auto">HbA1c ______ % · ______ cigarettes/day</span></div>`;
}
function riskBox(big) {
  return `<div class="box" style="border:2px solid var(--teal)"><h3 style="color:var(--teal);font-size:${big ? 13 : 11}pt">How do this patient's diabetes and smoking change the plan?</h3>
    <div class="row" style="margin-top:6px;gap:24px">${lined("Before and during therapy", big ? 30 : 24)}${lined("Healing and response", big ? 30 : 24)}${lined("Maintenance and follow-up", big ? 30 : 24)}</div>
    <p class="muted" style="font-size:${big ? 9 : 8}pt;margin-top:6px">Patient education and risk-factor modification continue through every phase.</p></div>`;
}
function s6BoardTabloid() {
  return page(`<div class="board">${boardHeader(false)}${diagBox(true)}
    <div class="row" style="justify-content:center;gap:0.18in;align-items:center">${[1, 2, 3, 4, 5].map((n) => slot(n)).join(arrow)}</div>
    ${riskBox(true)}</div>`, "tab");
}
function s6BoardLetter() {
  return page(`<div class="board">${boardHeader(true)}${diagBox(false)}
      <div class="row" style="justify-content:center;gap:0.22in;align-items:center">${slot(1)}${arrow}${slot(2)}${arrow}${slot(3)}${arrow}</div>
      <p class="muted" style="text-align:right;font-size:8pt">Board, left half · tape the right half here →</p></div>`, "land")
    + page(`<div class="board"><div class="row" style="justify-content:space-between;align-items:flex-end;border-bottom:3px solid var(--ink);padding-bottom:8px"><div><div class="eyebrow">Perio Panic · Station 6</div><h1 style="font-size:22pt">Treatment Plan, continued</h1></div><div class="muted" style="font-size:9pt">Board, right half</div></div>
      <div class="row" style="justify-content:center;gap:0.22in;align-items:center">${slot(4)}${arrow}${slot(5)}</div>
      ${riskBox(false)}</div>`, "land");
}
function s6Certificate() {
  return page(`<div style="height:7.45in;border:6px double var(--teal);padding:0.5in;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:16px">
    <div class="eyebrow" style="font-size:11pt">Perio Panic: The Race to Save the Smile</div>
    <h1 style="font-size:46pt;color:var(--teal)">The Smile Has Been Saved!</h1>
    <p style="font-size:14pt;max-width:7in">This certifies that the dental team below reconstructed the patient's records, established a periodontal diagnosis, demonstrated clinical skills and developed an appropriate treatment plan.</p>
    <div style="width:6in;margin-top:20px"><div class="line" style="height:34px"></div><div class="muted" style="font-size:9pt">Team members</div></div>
    <div class="row" style="width:6in;gap:30px"><div class="grow"><div class="line"></div><div class="muted" style="font-size:9pt">Escape time</div></div><div class="grow"><div class="line"></div><div class="muted" style="font-size:9pt">Game master</div></div><div class="grow"><div class="line"></div><div class="muted" style="font-size:9pt">Date</div></div></div>
    <p class="muted" style="font-size:9pt;margin-top:10px">DEN 624 Periodontology I · Tanner College of Dental Medicine</p></div>`, "land");
}

/* ------------------------------------------------------- Game master key */
function gmKey() {
  const s = stats;
  const hl = highlighted.map((h) => { const d = teeth[h.tooth][h.s]; return `<tr><td>${h.label}</td><td class="mono">${d.pd[h.i]}</td><td class="mono">${d.gm[h.i] > 0 ? "+" : ""}${d.gm[h.i]}</td><td class="mono"><b>${cal(d.pd[h.i], d.gm[h.i])}</b></td></tr>`; }).join("");
  const [ca, cbv] = calCards.map((c) => cal(c.pd, c.gm));
  return page(`<div class="row" style="justify-content:space-between;align-items:flex-end;border-bottom:2.5px solid var(--ink);padding-bottom:6px"><div><div class="eyebrow">Game master only · do not leave at the station</div><h1>Answer Key · Stations 3, 4 and 6</h1></div><div class="stamp">Game master</div></div>
    <div class="sect">Station 3 · Patient Medical Mystery</div>
    <table class="lab" style="font-family:var(--sans);font-size:9.2pt"><tr><th>Risk Assessment Card field</th><th>Expected answer</th><th>Where students find it</th></tr>
      <tr><td>Relevant systemic condition</td><td><b>Type 2 diabetes</b> (poorly controlled)</td><td>A: history form · B: metformin, glipizide · D: physician note</td></tr>
      <tr><td>HbA1c</td><td><b>8.2%</b></td><td>C: lab report (also in D)</td></tr>
      <tr><td>Cigarettes per day</td><td><b>12</b> (≈15 pack-years)</td><td>D: physician note only. Form A just says “smoker.”</td></tr>
      <tr><td>Grade modifiers</td><td><b>Both</b>: HbA1c 7.0% or higher and 10 or more cigarettes per day → Grade C</td><td>Reasoning</td></tr>
      <tr><td>Other flags</td><td>Penicillin allergy (antibiotic choice). Glipizide: hypoglycemia risk, so confirm the patient has eaten. Smoking can mask bleeding on probing.</td><td>A, B, D</td></tr>
      <tr><td>Influence on disease</td><td>Higher risk of rapid progression; poorer and slower healing after therapy; poor glycemic control and periodontal inflammation affect each other</td><td>Reasoning</td></tr></table>
    <p style="font-size:8.8pt;margin-top:5px"><b>Release to Station 4:</b> game master checks the card. Optional 4-digit lock built from the clues: <b class="mono">8212</b> (HbA1c 8.2 and 12 cigarettes). Distractors students may chase: lipid values, ibuprofen, weekend alcohol.</p>

    <div class="sect">Station 4 · Crack the Perio Code</div>
    <div class="row" style="gap:18px"><div class="grow">
      <table class="lab" style="font-family:var(--sans);font-size:9pt"><tr><th>Item</th><th>Answer</th></tr>
        <tr><td>Card A · #3 MB</td><td>PD 5, GM −2 → <b>CAL 7 mm</b></td></tr>
        <tr><td>Card B · #19 DL</td><td>PD 6, GM +2 → <b>CAL 4 mm</b></td></tr>
        <tr><td>Worst interdental CAL</td><td><b>${s.worst} mm</b> (#3 MB, #3 DB, #13 DF, #15 MF, #31 DF all reach 7)</td></tr>
        <tr><td>Radiographs</td><td>${radiograph.worstPct}% at ${radiograph.worstSite} → middle third; mostly horizontal; vertical defect ≈3 mm #19 D; furcation #30</td></tr>
        <tr><td>Tooth loss from perio</td><td>1 (#14). Third molars do not count.</td></tr>
        <tr><td>Stage</td><td><b>III</b>: CAL 5 mm or more, middle third, 4 or fewer teeth lost; PD 6, vertical 3 mm and Class II furcation present. Not IV: only 1 tooth lost, no rehabilitation needs.</td></tr>
        <tr><td>Grade</td><td>45 ÷ 48 = <b>0.94</b> → B by ratio alone. HbA1c 8.2% and 12 cigarettes per day are Grade C modifiers → <b>Grade C</b></td></tr>
        <tr><td>Extent</td><td>${s.affected} of ${s.present} teeth = ${s.pct}% → <b>generalized</b></td></tr>
        <tr><td>Diagnosis</td><td><b>Generalized periodontitis, Stage III, Grade C</b></td></tr></table></div>
      <div style="width:2.5in"><table class="lab" style="font-family:var(--sans);font-size:9pt"><tr><th>Shaded site</th><th>PD</th><th>GM</th><th>CAL</th></tr>${hl}</table>
        <div class="box" style="margin-top:10px;border:2px solid var(--ink);text-align:center"><div class="eyebrow">Lock combination</div><div class="mono" style="font:800 30pt var(--mono);letter-spacing:.12em">${lockStation4()}</div><div class="muted" style="font-size:8pt">Card A ${ca} · Card B ${cbv} · Stage 3 · Grade C = 3</div></div></div></div>
    <p style="font-size:8.6pt;margin-top:5px">Common errors to watch for: subtracting recession instead of adding it (Card A gives 3); adding a coronal margin (Card B gives 8); staging from probing depth alone; stopping at Grade B from the ratio; counting third molars as perio tooth loss. A full CAL-filled chart is on the next page.</p>`)
  + s4Chart(true)
  + page(`<div class="sect" style="margin-top:0">Station 6 · The Final Treatment Plan</div>
    <table class="lab" style="font-family:var(--sans);font-size:9.4pt"><tr><th>Phase</th><th>Card</th><th>Back letter</th><th>Why it goes here</th></tr>
      ${treatmentCards.map((c) => `<tr><td><b>${c.phase}</b></td><td>${c.title}</td><td class="mono"><b>${c.letter}</b></td><td>${["Control risk factors and build home care first: oral hygiene, smoking cessation, coordinate HbA1c goal (below 7%) with Dr. Ward.", "Remove plaque and calculus, including subgingival instrumentation.", "Reassess PD, bleeding, plaque and tissue response after healing.", "Persistent deep sites, the #19 vertical defect and Class II furcations may need further therapy, surgery or referral.", "Individualized interval and lifelong monitoring. A treated periodontitis patient stays a periodontitis patient."][c.phase - 1]}</td></tr>`).join("")}</table>
    <p style="font-size:9pt;margin-top:6px">Flipped in order, the card backs spell <b class="mono">S M I L E</b>. Use a 5-letter word lock set to <b>SMILE</b> for the final box, or give the team your own combination once their plan and explanation are correct. Accept an earlier referral if the team justifies it by case complexity.</p>
    <div class="sect">Station 6 · Points the explanation should cover</div>
    <ul style="margin:0;padding-left:18px;font-size:9.6pt;line-height:1.55">
      <li><b>Before and during therapy:</b> smoking cessation counseling and physician coordination for glycemic control; confirm the patient ate and took medications as usual (glipizide can cause hypoglycemia); note the penicillin allergy if antimicrobials are considered.</li>
      <li><b>Healing and response:</b> both risk factors are associated with a poorer, slower response to initial therapy, so expect residual pockets and reevaluate carefully. Smoking reduces bleeding on probing, which can hide inflammation.</li>
      <li><b>Maintenance:</b> Grade C supports a shorter, individualized maintenance interval and close monitoring; revisit risk factors at every visit.</li>
      <li><b>Day-of-treatment checklist</b> on the summary sheet: blood glucose or meal and medication status (glipizide), and the penicillin allergy.</li>
    </ul>
    <div class="sect">Setup and reset checklist</div>
    <table class="lab" style="font-family:var(--sans);font-size:9pt"><tr><th>Station</th><th>Set out per team</th><th>Reset between teams</th></tr>
      <tr><td><b>3</b></td><td>Record cover; Evidence A–D each in a labeled envelope; one Risk Assessment Card; pen</td><td>Return documents to envelopes; collect the completed card (it travels to Station 4) and set out a fresh one</td></tr>
      <tr><td><b>4</b></td><td>Periodontal chart; CAL cards A and B; reference card; radiographs R1–R3; worksheet; 4-digit lock set to <b class="mono">${lockStation4()}</b></td><td>Fresh worksheet; wipe any dry-erase marks off laminated cards; scramble the lock</td></tr>
      <tr><td><b>6</b></td><td>Board (tabloid, or two letter sheets taped); 5 shuffled treatment cards; summary sheet; locked box with certificate</td><td>Shuffle cards face up; fresh summary sheet; relock the box</td></tr></table>
    <p class="muted" style="font-size:8.4pt;margin-top:6px">Laminate anything reused across teams (chart, cards, radiographs, reference, board) and have teams write with dry-erase markers, so one printed set serves many teams. The radiographs are schematic drawings; swap in de-identified films if your research director prefers.</p>`);
}

/* ---------------------------------------------------------------- build */
const doc = (title, body, set) => ({ title, set, html: `<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>${CSS}</style></head><body>${body}</body></html>` });
const footerTemplate = (title, set) => `<div style="width:100%;margin:0 0.5in;display:flex;justify-content:space-between;font:6.5pt Inter, Arial, sans-serif;color:#5b6a6e;-webkit-print-color-adjust:exact"><span><b style="color:#1b2326">Perio Panic: The Race to Save the Smile</b> · DEN 624 Periodontology I</span><span>Fictional patient · Educational simulation</span><span>${esc(title)}${set ? ` · <b style="color:#1b2326">Set ${set}</b>` : ""} · p. <span class="pageNumber"></span></span></div>`;

function station3(set) {
  return sign(3, "Patient Medical Mystery", "Learning objective 6 · Systemic health and periodontal risk factors", [
    "Open the patient's medical record obtained from Station 2.",
    "Review the medical history, medications and laboratory findings in evidence envelopes A–D.",
    "Identify systemic and behavioral factors associated with periodontal disease.",
    "Locate the patient's HbA1c and daily cigarette consumption.",
    "Complete the Periodontal Risk Assessment Card.",
    "Show the game master, then carry the completed card to Station 4.",
  ], "The patient record from Station 2 and a pen", "A completed Periodontal Risk Assessment Card") + s3Cover() + s3History() + s3Meds() + s3Lab() + s3Note() + s3Labels() + s3Cards();
}
function station4(set) {
  return sign(4, "Crack the Perio Code", "Learning objective 8 · Periodontal assessment, CAL, staging and grading", [
    "Review the patient's periodontal probing chart.",
    "Calculate CAL from the probing depths and gingival margin measurements.",
    "Interpret radiographic bone loss and the other clinical findings.",
    "Determine the patient's periodontal stage.",
    "Use your Station 3 Risk Assessment Card to determine the grade.",
    "Combine your answers to reveal the lock combination.",
  ], "Your Risk Assessment Card from Station 3", "The combination to the Station 5 lock") + s4Chart(false) + s4Cards() + s4Xrays() + s4Ref() + s4Worksheet();
}
function station6(set) {
  return sign(6, "The Final Treatment Plan", "Periodontal treatment planning and clinical decision-making", [
    "Review the patient's medical history and diagnosis from previous stations.",
    "Examine the shuffled periodontal treatment cards.",
    "Arrange the treatment phases in the correct clinical sequence on the board.",
    "Explain how the patient's diabetes and smoking influence the treatment plan.",
    "Present the completed treatment plan to the game master.",
    "Unlock the final box to complete the escape room.",
  ], "Everything your team has collected, including the diagnosis from Station 4", "A saved smile") + s6Summary() + s6Cards() + s6BoardLetter() + s6Certificate();
}

const browser = await chromium.launch({ executablePath: CHROME });
async function pdf(name, d) {
  const p = await browser.newPage();
  await p.setContent(d.html, { waitUntil: "load" });
  await p.evaluate(() => document.fonts.ready);
  const file = path.join(OUT, name);
  await p.pdf({ path: file, preferCSSPageSize: true, printBackground: true, displayHeaderFooter: true, headerTemplate: "<span></span>", footerTemplate: footerTemplate(d.title, d.set) });
  await p.close();
  return file;
}
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(path.join(OUT, "by-station"), { recursive: true });
const tmp = fs.mkdtempSync(path.join(OUT, ".tmp-"));
const sets = ["A", "B", "C"];
const all = [];
for (const set of sets) {
  for (const [key, fn] of [["Station3", station3], ["Station4", station4], ["Station6", station6]]) {
    const f = await pdf(path.relative(OUT, path.join(tmp, `${key}-${set}.pdf`)), doc(`${key.replace("Station", "Station ")} · Student materials`, fn(set), set));
    all.push(f);
    if (set === "A") fs.copyFileSync(f, path.join(OUT, "by-station", `${key}_student_materials.pdf`));
  }
}
execFileSync("pdfunite", [...all, path.join(OUT, "PRINT_ME_Stations_3-4-6_All_3_Sets.pdf")]);
await pdf("by-station/Station6_Treatment_Planning_Board_11x17.pdf", doc("Station 6 · Treatment planning board", s6BoardTabloid(), ""));
await pdf("Game_Master_Answer_Key_Stations_3-4-6.pdf", doc("Game master answer key", gmKey(), ""));
fs.rmSync(tmp, { recursive: true, force: true });
await browser.close();
console.log("built", fs.readdirSync(OUT), fs.readdirSync(path.join(OUT, "by-station")), stats);

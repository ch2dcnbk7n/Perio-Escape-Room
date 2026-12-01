// Shared case data for the physical escape room (Stations 3, 4 and 6).
// Everything here is fictional and exists only for the educational simulation.

export const patient = {
  name: "Robert Delaney",
  first: "Robert",
  age: 48,
  dob: "03/14/1978",
  sex: "Male",
  id: "PP-0624",
  chief: "“My gums bleed every time I brush, and one of my back teeth feels loose.”",
  hba1c: 8.2,
  cigsPerDay: 12,
  smokingYears: 25,
};

// Signed gingival margin: negative = apical to the CEJ (recession), positive = coronal to the CEJ.
// CAL = PD - GM.   Sites are stored anatomically as [distal, mid, mesial].
const t = (fPD, fGM, lPD, lGM, extra = {}) => ({ F: { pd: fPD, gm: fGM }, L: { pd: lPD, gm: lGM }, mob: 0, furc: "", bopF: [1, 0, 1], bopL: [1, 0, 1], ...extra });
const H = [1, 1, 1]; // healthy margin, 1 mm coronal to the CEJ
const Z = [0, 0, 0];

export const teeth = {
  1: null,
  2: t([5, 3, 5], [0, -1, 0], [5, 3, 6], Z, { furc: "I" }),
  3: t([6, 4, 5], [-1, -1, -2], [6, 3, 6], Z, { furc: "II", mob: 1, bopF: [1, 1, 1], bopL: [1, 0, 1] }),
  4: t([4, 2, 4], Z, [4, 3, 4], Z),
  5: t([4, 2, 3], Z, [3, 2, 3], Z, { bopL: [0, 0, 0] }),
  6: t([3, 2, 3], [1, -1, 1], [3, 2, 3], H, { bopF: [0, 0, 0], bopL: [0, 0, 0] }),
  7: t([3, 2, 3], H, [3, 2, 3], H, { bopF: [1, 0, 0], bopL: [0, 0, 0] }),
  8: t([3, 2, 4], H, [3, 2, 3], H, { bopF: [0, 0, 1], bopL: [0, 0, 0] }),
  9: t([3, 2, 3], H, [3, 2, 3], H, { bopF: [0, 0, 1], bopL: [0, 0, 0] }),
  10: t([3, 2, 3], H, [3, 2, 3], H, { bopF: [0, 0, 0], bopL: [0, 0, 0] }),
  11: t([3, 2, 3], [1, -1, 1], [3, 2, 3], H, { bopF: [0, 0, 0], bopL: [0, 0, 0] }),
  12: t([5, 3, 4], Z, [4, 3, 4], Z),
  13: t([6, 3, 5], [-1, 0, 0], [5, 3, 5], Z, { bopF: [1, 1, 1] }),
  14: null,
  15: t([6, 4, 6], [0, 0, -1], [6, 3, 6], Z, { furc: "I", mob: 1, bopF: [1, 1, 1] }),
  16: null,
  17: null,
  18: t([6, 4, 6], Z, [6, 3, 6], Z, { furc: "I" }),
  19: t([6, 3, 5], Z, [6, 3, 5], [2, 0, 0], { furc: "I" }),
  20: t([5, 2, 4], Z, [5, 3, 4], Z),
  21: t([3, 2, 3], H, [3, 2, 3], H, { bopF: [0, 0, 0], bopL: [1, 0, 0] }),
  22: t([3, 2, 3], H, [3, 2, 3], H, { bopF: [0, 0, 0], bopL: [0, 0, 0] }),
  23: t([3, 2, 3], H, [3, 2, 3], H, { bopF: [0, 0, 1], bopL: [0, 0, 0] }),
  24: t([4, 2, 4], Z, [4, 3, 4], Z),
  25: t([4, 2, 4], Z, [4, 3, 4], Z),
  26: t([4, 2, 4], Z, [4, 3, 4], Z, { bopL: [1, 1, 1] }),
  27: t([3, 2, 3], [1, -2, 1], [3, 2, 3], H, { bopF: [0, 0, 0], bopL: [0, 0, 0] }),
  28: t([3, 2, 3], H, [3, 2, 3], H, { bopF: [0, 0, 0], bopL: [0, 0, 0] }),
  29: t([4, 2, 4], Z, [4, 2, 4], Z),
  30: t([5, 2, 4], Z, [5, 3, 5], Z, { furc: "II", mob: 1, bopF: [1, 1, 1] }),
  31: t([6, 3, 5], [-1, 0, 0], [5, 3, 6], Z, { mob: 1 }),
  32: null,
};

// Sites students calculate on the chart (tooth, surface, anatomical index 0=D 2=M).
export const highlighted = [
  { tooth: 3, s: "F", i: 2, label: "#3 MB" },
  { tooth: 8, s: "F", i: 2, label: "#8 MF" },
  { tooth: 15, s: "L", i: 0, label: "#15 DL" },
  { tooth: 19, s: "L", i: 0, label: "#19 DL" },
  { tooth: 27, s: "F", i: 1, label: "#27 F (mid)" },
  { tooth: 30, s: "F", i: 0, label: "#30 DB" },
];

// The two clinical measurement cards that feed the lock.
export const calCards = [
  { id: "A", tooth: 3, site: "Mesiobuccal", label: "Tooth #3, mesiobuccal", pd: 5, gm: -2, note: "Gingival margin 2 mm apical to the CEJ (recession)" },
  { id: "B", tooth: 19, site: "Distolingual", label: "Tooth #19, distolingual", pd: 6, gm: 2, note: "Gingival margin 2 mm coronal to the CEJ (gingival enlargement)" },
];

export const cal = (pd, gm) => pd - gm;

export function chartStats() {
  let present = 0, affected = 0, worst = 0;
  for (const [n, d] of Object.entries(teeth)) {
    if (!d) continue;
    present++;
    let toothMax = 0;
    for (const s of ["F", "L"]) for (const i of [0, 2]) {
      const c = cal(d[s].pd[i], d[s].gm[i]);
      toothMax = Math.max(toothMax, c);
      worst = Math.max(worst, c);
    }
    if (toothMax >= 3) affected++;
  }
  return { present, affected, worst, pct: Math.round((100 * affected) / present) };
}

export const radiograph = { worstPct: 45, worstSite: "#3 mesial" };

export const lockStation4 = () => {
  const [a, b] = calCards.map((c) => cal(c.pd, c.gm));
  return `${a}${b}33`;
};

export const treatmentCards = [
  { phase: 1, letter: "S", title: "Patient Education and Risk-Factor Modification", body: "Oral hygiene instruction, smoking cessation counseling and diabetes management coordination.", icon: "brush" },
  { phase: 2, letter: "M", title: "Initial Periodontal Therapy", body: "Plaque and calculus removal, including subgingival instrumentation as indicated.", icon: "curette" },
  { phase: 3, letter: "I", title: "Periodontal Reevaluation", body: "Reassess probing depths, bleeding, plaque control and tissue response after healing.", icon: "probe" },
  { phase: 4, letter: "L", title: "Additional Treatment if Indicated", body: "Consider further nonsurgical treatment, periodontal surgery or specialist referral.", icon: "referral" },
  { phase: 5, letter: "E", title: "Supportive Periodontal Maintenance", body: "Establish an individualized maintenance interval and monitor periodontal stability.", icon: "calendar" },
];
// Shuffled order the cards are printed in, so the sheet itself does not give the sequence away.
export const cardPrintOrder = [3, 1, 5, 2, 4];

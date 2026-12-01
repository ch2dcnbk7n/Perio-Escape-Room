# Perio Panic: print materials for Stations 3, 4 and 6

Printable materials for the physical escape room *Perio Panic: The Race to Save the Smile*, built from the final game plan. Every document follows one fictional patient, Robert Delaney, age 48, so the stations connect: Station 3's risk factors set the grade at Station 4, and Station 4's diagnosis feeds the treatment plan at Station 6.

## What to print

| File | What it is | How to print |
|---|---|---|
| `PRINT_ME_Stations_3-4-6_All_3_Sets.pdf` | Student materials for all three stations, three times over, with each page labeled Set A, B or C | Letter, color. The Station 6 card pages need double-sided printing, flipped on the long edge, so the letters land on the card backs. |
| `Game_Master_Answer_Key_Stations_3-4-6.pdf` | Answers, lock codes, discussion points, a chart with every CAL filled in, and setup/reset checklists | Letter, one copy per game master |
| `by-station/Station6_Treatment_Planning_Board_11x17.pdf` | One-piece treatment planning board | Tabloid (11×17), three copies. Use this or the two-sheet letter version included in the student materials. |
| `by-station/Station*_student_materials.pdf` | One set for a single station, for reprints | Letter |

Laminate anything reused between teams (chart, cards, radiographs, reference card, board) and give teams dry-erase markers.

## Contents

**Station 3 · Patient Medical Mystery** (8 pages): station sign, record cover, Evidence A medical history form, Evidence B pharmacy medication list, Evidence C lab report (HbA1c 8.2%), Evidence D physician note (12 cigarettes a day), evidence envelope labels, and two Periodontal Risk Assessment Cards per page.

**Station 4 · Crack the Perio Code** (6 pages): station sign, full-mouth periodontal chart with signed gingival margins and shaded sites to calculate, CAL measurement cards A and B with a reference card, three schematic radiograph cards, a staging and grading reference card, and the student worksheet.

**Station 6 · The Final Treatment Plan** (9 pages, plus the tabloid board): station sign, patient summary sheet, five treatment cards (fronts, plus backs that spell SMILE in the correct order), a board split over two letter sheets, and the completion certificate.

## Answers at a glance

- Station 3: type 2 diabetes, HbA1c 8.2%, 12 cigarettes a day, so both Grade C modifiers apply. Optional lock: **8212**.
- Station 4: Card A CAL 7, Card B CAL 4. The diagnosis is **generalized periodontitis, Stage III, Grade C** (bone loss ÷ age = 0.94 points to Grade B, and the modifiers raise it to C). Lock: **7433**.
- Station 6: education and risk-factor modification, then initial therapy, reevaluation, additional treatment, and maintenance. The card backs spell **SMILE**, which works with a five-letter word lock.

## Editing

The patient data (chart values, measurement cards, treatment cards) lives in `build/data.mjs`, and the page layouts in `build/build.mjs`. Lock codes and answer-key figures are computed from the data, so a change to a chart value updates them automatically. To rebuild:

```
cd build
npm install
CHROME_PATH=/path/to/chrome npm run build
```

The build needs a local Chromium or Chrome (`CHROME_PATH`) and `pdfunite` (from poppler-utils). The radiographs are schematic drawings. If the research director wants real films, swap in de-identified images and keep the findings the same: worst bone loss 45% at #3 mesial, an angular defect of about 3 mm on #19 distal, and furcation involvement on #30.

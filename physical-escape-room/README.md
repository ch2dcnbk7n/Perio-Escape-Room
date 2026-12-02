# Perio Panic: print materials for Stations 3, 4 and 6

Print-ready documents for the physical escape room *Perio Panic: The Race to Save the Smile*. Each document is formatted as an official record from its source (clinic form, pharmacy profile, lab report, physician note, radiology report). Every document follows one fictional patient, Robert Delaney, age 48, so the stations connect.

## Files

- `Perio_Panic_Stations_3-4-6_Print_Packet.pdf`: everything students handle, 13 pages. Print one copy per team set.
- `Station_Instructions_3-4-6.pdf` (3 pages): one instruction sheet per station, to set out on each table.
- `game-makers-only/Game_Makers_Answer_Key.pdf` (1 page): every answer and lock code, station by station, with common mistakes to watch for.
- `game-makers-only/Game_Makers_Hint_Guide.pdf` (4 pages): three hints for every step at Stations 3, 4 and 6 (the concept, where to look, how to work it out). No hint gives the answer. Includes a hint log for recording each team's hints.
- `game-makers-only/Game_Makers_Hint_Card_All_Stations.pdf` (1 page): one hint card covering all six stations. Print one per game maker.
- `game-makers-only/Game_Makers_Pocket_Hint_Card_Stations_1-2-5.pdf` (1 page): hint cards for Stations 1, 2 and 5, based on the Final Game Plan. Two identical cards; cut along the dashed line.
- `game-makers-only/Game_Makers_Pocket_Hint_Card.pdf` (1 page): the same hints in short form, on two identical half-page cards. Cut along the dashed line.
- `game-makers-only/Game_Makers_Answer_Cue_Card.pdf` (1 page): short memory cues for the answers themselves, for the game makers only.
- `print/`: each document as its own PDF, for printing or reprinting single items. `Optional_Completion_Certificate.pdf` is also here; it is not in the packet.

Keep everything in `game-makers-only/` away from the stations.

| # | Document | Pages | Notes |
|---|---|---|---|
| 3A | Medical History (Form PER-101) | 1 | |
| 3B | Medication Profile (pharmacy) | 1 | |
| 3C | Laboratory Report | 1 | HbA1c 8.2% |
| 3D | Physician Progress Note | 1 | The only place 12 cigarettes/day appears |
| 3E | Periodontal Risk Assessment (Form PER-114) | 1 | Blank form students fill in; travels to Station 4 |
| 4A | Periodontal Chart (Form PER-120) | 1 | Landscape |
| 4B | Radiographic Examination | 1 | Real radiographs from Wikimedia Commons (CC BY-SA) plus the full-mouth series findings |
| 4C | Supplemental Clinical Measurements (Form PER-121) | 1 | Measurement A gives the first digit of the lock |
| 4D | Grading Reference | 1 | Grade table, extent cutoff and diagnosis format; staging is left for students to recall |
| 4E | Periodontal Diagnosis Worksheet (Form PER-125) | 1 | Blank form students fill in |
| 6A | Case Summary for Treatment Planning (Form PER-130) | 1 | |
| 6B | Treatment Cards | 1 | Single-sided. Cut out each strip, fold on the red line so the letter is on the back, then glue or laminate |
| 6C | Treatment Planning Board | 1 | Landscape; the card slots match the card size |

Each document carries a small footer noting it is a simulated record for DEN 624 instruction.

## Answers at a glance

- Station 3: type 2 diabetes, HbA1c 8.2%, 12 cigarettes/day; both Grade C modifiers apply. Optional lock: **8212**.
- Station 4: Measurement A CAL 7. Diagnosis is **generalized periodontitis, Stage III, Grade C**. Lock (3 digits): **733** = Measurement A CAL, stage, grade (C = 3).
- Station 6: education and risk-factor modification → initial therapy → reevaluation → additional treatment → maintenance. The card backs spell **SMILE**.

## Editing

Patient data lives in `build/data.mjs` and layouts in `build/build.mjs`. Lock codes and answer-key figures are computed from the data. To rebuild:

```
cd build
npm install
CHROME_PATH=/path/to/chrome npm run build
```

Requires a local Chrome or Chromium and `pdfunite` (poppler-utils).

## Radiograph credits

The films in `build/assets/` come from Wikimedia Commons. They were cropped and converted to grayscale, and are shared under the same licenses. Tooth numbers were assigned to fit the case.

- R1: Geaninamiu, "Parodontită.jpg", CC BY-SA 4.0. Generalized horizontal bone loss, maxilla.
- R2: Shaimaa Abdellatif, "Bone loss in periapical xray.jpg", CC BY-SA 4.0. Advanced bone loss with angular defects in a heavy smoker.
- R3: DRosenbach, "-18 furcation.jpg", CC BY-SA 3.0. Furcation bone loss on a mandibular molar with a gutta-percha tracing point.

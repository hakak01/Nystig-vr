# Nystagmus Examination Simulator — SPEC (Version 1: HINTS)

Owner: Aamir, an emergency care provider and orthopaedic surgeon in Srinagar. This is a personal self-training tool, not a medical device.
The owner has no programming experience, so explain every step in plain English.

---

## 1. Goal
Practise the bedside **HINTS exam** (Head Impulse, Nystagmus type, Test of Skew), plus **finger rub** (HINTS-plus) and **gait**, on a realistic virtual patient whose eyes react correctly and live to what I do.
Learn to (a) tell vestibular neuritis from posterior-circulation stroke in the acute vestibular syndrome (AVS), and (b) recognise when HINTS should **not** be used.

## 2. Platforms (all from day 1, one codebase)
- **Browser**: Android phone (Chrome) and a Windows laptop with no graphics card.
- **Quest 3 VR**: WebXR `immersive-vr`.
- **Quest 3 passthrough** (mixed reality): WebXR `immersive-ar`, with the patient placed in my real room and a "re-place patient" button.
- Buttons are always visible: **Enter VR**, **Enter Passthrough**, **Exit XR**.
- Hosting: GitHub Pages (https). Static site with **no build step**: `index.html` plus ES modules, and three.js pinned and copied into `/lib`.

## 3. Version 1 scope
**In:** history card → choose the syndrome → gaze testing → fixation on/off (Frenzel) → head impulse → alternate cover test → finger rub → gait → diagnosis and disposition → debrief with references. Learn mode and Test mode.
**Out (Version 2+):** Dix-Hallpike, supine roll, BPPV, repositioning manoeuvres, 3D inner-ear view, vertical-canal impulses, hand tracking.

## 4. Virtual patient
- **Face:** a realistic adult head, neck and shoulders, seated. Licence must be **CC0 or CC-BY** only, credited in `CREDITS.md`. Propose 2–3 options (with licence, file size and triangle count) **before downloading anything**. If the sandbox cannot download a file, give me the link and I will upload it.
- **Eyes:** use our own eyeballs, not the model's.
  - Sclera with fine blood vessels.
  - Iris with a radial pattern and crypts, plus one asymmetric mark, so that **torsion is visible**.
  - Pupil, and a clear corneal bulge with a moving light reflex.
- **Lids and fixation:** upper lids follow vertical gaze; natural blinks at random intervals; tiny fixation jitter.
- **Eye zoom ("loupe"):** a magnified close-up of both eyes, zoom ×2–×6.
  - Browser: an inset panel.
  - XR: a floating panel beside the patient.
- **Instructions:** the patient follows "look at my finger" and "keep looking at my nose".
- **Performance budget:** face ≤60k triangles, textures ≤2048 px, steady 72 fps on Quest 3, ≥60 fps in the browser.

## 5. Examiner tools and controls
| Tool | Browser (touch/mouse) | Quest 3 (controllers) |
|---|---|---|
| Gaze target | Drag the target, or presets Centre/L/R/Up/Down | Trigger shows a fingertip target on the right controller |
| Fixation removal | Frenzel goggles toggle | Same, from the menu |
| Head impulse | Grab the head and flick, or "practice impulse" buttons with a speed slider | Grip to hold the head (one or both hands), then a quick small turn |
| Cover test | Tap to cover L/R, or auto-alternate | Left controller holds an occluder card |
| Finger rub | Tap the left/right ear | Controller near the ear + trigger |
| Gait / truncal ataxia | Ask: sit unaided / stand / walk → result | Same, from the menu |
| Replay | Last 5 s at 0.25× speed | Same |
| Teaching overlays (Learn mode only) | vHIT-style trace, eye-velocity arrow, labels | Same |

**Impulse quality check:** measure the peak head speed and amplitude of each impulse. Warn if the speed is <100°/s or the amplitude is >20°. Remind me to vary the direction and timing so the patient can't predict the impulse.

## 6. Eye-movement engine (plain rules)
Each eye has a horizontal, vertical and torsional angle, updated every frame. The components below are added together.
1. **Fixation:** the eyes hold on the target. Saccades jump to new targets following the main sequence; smooth pursuit follows slow target movement.
2. **VOR:** during head movement the eyes counter-rotate by *gain × head speed*. Leftward and rightward impulses have separate gains.
3. **Catch-up saccades:**
   - Overt: after an impulse, if the eye is off target, a saccade corrects it. Its size equals the leftover error.
   - Covert: saccades during the impulse are an optional case setting. They are invisible at normal speed and visible in slow motion and the vHIT trace.
4. **Spontaneous nystagmus:** a constant slow drift (direction and speed set per case) plus a quick reset.
   - Peripheral: stronger with fixation removed, and follows Alexander's law.
   - Central: **not** stronger with fixation removed.
5. **Gaze-evoked nystagmus:** a "leaky integrator". In eccentric gaze the eyes drift back toward the centre, faster the further out they are. Quick phases beat toward the gaze direction, so the **direction changes with gaze**.
6. **Physiological end-point nystagmus:** a few small beats at extreme gaze only, in healthy people.
7. **Skew:** one eye sits higher by X°. When the cover moves to the other eye, the newly uncovered eye makes a small vertical re-fixation movement.
8. **Natural variation:** every run samples its parameters within the section 8 ranges and picks the right or left side at random.

## 7. Cases (Version 1)
| ID | Case | H (impulse) | N (nystagmus) | S (skew) | Finger rub | Gait | Correct call |
|---|---|---|---|---|---|---|---|
| C1 | Superior vestibular neuritis | Abnormal toward lesion | Direction-fixed, horizontal-torsional, beats away from lesion; ↑ without fixation; Alexander's law | None | Normal | Walks with difficulty (grade 1–2) | Peripheral → symptomatic care; no routine imaging if HINTS is clearly peripheral |
| C2 | Neuritis + small peripheral skew | Abnormal | As C1 | Small | Normal | Grade 1–2 | By HINTS rules this is "central" → MRI. Debrief: skew also occurs in neuritis; HINTS is built to be safe |
| C3 | Cerebellar (PICA) stroke | **Normal** both sides | Direction-changing, gaze-evoked | ± | Normal | Grade 3 (can't sit/stand unaided) | Central → stroke pathway / MRI |
| C4 | AICA / lateral pontine stroke | **Abnormal** (looks peripheral) | Direction-fixed ± | ± | **New hearing loss** on lesion side | Grade 2–3 | Central — HINTS-plus catches it |
| C5 | Small cerebellar stroke, direction-fixed nystagmus | **Normal** | Direction-fixed (looks peripheral) | None | Normal | Grade 2 | Central — a normal HIT in AVS is the danger sign |
| C6 | Recovering neuritis (day 5) | Abnormal | Seen **only** with fixation removed | None | Normal | Grade 1 | Peripheral; teaches use of Frenzel |
| C7 | AVS without nystagmus | n/a | None | None | Normal | Grade 3 | HINTS not applicable; severe gait unsteadiness → central concern → MRI |
| C8 | Wrong patient: brief triggered positional episodes, no nystagmus at rest | — | — | — | — | — | HINTS not indicated → positional testing (Version 2). Doing HINTS here is penalised |
| C9 | Healthy volunteer (practice) | Normal; tiny overt saccades allowed | End-point only, at extreme gaze | None | Normal | Normal | Normal |

**Gait grades** (check before release): 0 = normal; 1 = mild–moderate, walks unaided; 2 = severe, stands but cannot walk unaided; 3 = cannot stand or sit upright unaided.

**Flow:**
1. History card: onset, duration, triggers, risk factors, other symptoms, vitals.
2. Choose the syndrome: **AVS / spontaneous episodic / triggered episodic** (GRACE-3).
3. Choose and perform the tests.
4. Interpret each test.
5. Make the call: peripheral / central / equivocal.
6. Choose the disposition: discharge with symptomatic care and follow-up / admit and observe / MRI with DWI, or urgent referral to a stroke-capable centre if MRI is not available locally / CT head (penalised, because GRACE-3 advises against CT for this).

**Scoring:**
- Points for: correct syndrome; all three HINTS parts done; good technique (impulse speed and amplitude, gaze about 30°, fixation removed when needed); correct interpretation; correct disposition.
- Penalties for: HINTS in the wrong patient; ordering CT; skipping finger rub.

**Debrief:** shows each finding next to what it should have been, with the reference.

## 8. Numbers table (a source for every number)
**Status:** V = verified from the source. S = starting value, to be checked against Leigh & Zee and real videos before Version 1 is called finished.
**Rule:** never invent a number. Add any new number here first, with its source.

| Parameter | Value used | Source | Status |
|---|---|---|---|
| Normal horizontal VOR gain | ≈1.0, equal on both sides; sample 0.9–1.05 | Weber 2008 | V (range S) |
| Abnormal gain | <0.7 (MacDougall cut-off 0.68) | Heuberger 2014; MacDougall 2009 | V |
| Lesion-side gain (neuritis, AICA) | 0.2–0.6 | — | S |
| Overt saccade vs gain | Each 0.1 fall in gain → ~0.6° larger and ~90 ms earlier | Anson 2016 | V |
| Overt saccade size | = eye-off-target error left when the head stops | Geometry | V |
| Covert saccades | Happen during the head turn; not visible at bedside | Weber 2008 | V |
| Healthy people | Tiny overt saccades allowed | MacDougall 2013 | V |
| Head impulse | 10–20°, >100°/s, unpredictable | Charlery-Adèle 2023; MacDougall 2013 | V |
| Impulse peak acceleration | Up to ~4000°/s² | Halmagyi 2017 | V |
| Neuritis nystagmus speed (horizontal SPV) | Mean 7.7 ± 5.4°/s; sample 3–13°/s with fixation removed | Zhang 2023 | V (sampling S) |
| Neuritis nystagmus shape | Horizontal-torsional, direction-fixed, ↑ without fixation; HIT reduced on the side opposite the fast phase | Strupp 2022 (Bárány AUVP criteria) | V |
| Fixation suppression (peripheral) | SPV × 0.3–0.5 with fixation | — | S |
| Alexander's law | SPV higher when looking toward the fast phase, lower toward the slow phase | JARO 2008 (Alexander's law); Jacobson 2008 | V (slope S) |
| Central asymmetric GEN | Does **not** increase without fixation | Jacobson 2008 | V |
| Gaze-holding time constant | Normal ~25 s; pathological GEN 2–5 s | Exp Brain Res 2013 (normal); pathological S | V / S |
| Healthy end-point nystagmus | Small, at extreme gaze only | J Neurol 2015 (gaze holding) | V (size S) |
| Gaze-test angle | ~30°, avoiding extreme gaze | — | S |
| Weak nystagmus in the dark in healthy people | Allowed, very slow | Front Neurol 2023 | V (speed S) |
| Compensation | Nystagmus weakens over days | Front Neurol 2023 | V |
| Saccade peak velocity | 500 × (1 − e^(−amplitude/14)) °/s | Baloh 1975 model | S |
| Saccade latency (start delay) | 200 ms; sample 180–250 ms per run | Leigh & Zee 2015, ch. 3 | S |
| Saccade shape | Smooth S-curve (minimum-jerk); mean speed = 0.53 × peak speed | Inchingolo 1987 (mean/peak 0.5–0.6) | V |
| Re-fixation trigger | Saccade when the target is ≥0.5° away from where the eye aims | Foveola ~1° wide (anatomy); no direct study | S |
| Smooth pursuit | Eye speed = 0.9 × target speed, up to 100°/s (capped above); start delay 100 ms | Meyer 1985 (gain, limit); Carl & Gellman 1987 (delay) | V |
| Nystagmus beat size | Quick phase when the eye has drifted 2° from the aim point; sample 1.5–3° per case | No study found; check against NOVEL videos | S |
| Torsion in neuritis nystagmus | Torsional SPV = 0.5 × horizontal SPV; torsion is NOT reduced by fixation | Fetter & Dichgans 1996 (axis); Leigh & Zee 2015 | S |
| Alexander's law strength | SPV changes 0.1°/s per degree of horizontal gaze; sample 0.05–0.15 per run. Peripheral nystagmus weakens toward the slow phase but does not reverse (stays direction-fixed) | Robinson 1984 (mechanism); Hegemann 2007; Strupp 2022 (direction-fixed) | S |
| Healthy end-point nystagmus (numbers) | Starts at 35–40° horizontal gaze (sample per run); beats 0.5–1° at ~1 Hz (so SPV ≈ 0.5–1°/s) | Abel 1978; Eizenman 1990 | V (size) / S (onset) |
| Eye movement range | 44° right and left, 28° up, 47° down | Lee 2019 (n = 261) | V |
| Skew prevalence | 24% of neuritis, 29% of strokes (video-measured) | Korda 2021 | V |
| Skew seen at bedside | Clinical cut-off 3°: sensitivity 15%, specificity 98% | Korda 2021 | V |
| Skew size | Central 1–4°, peripheral 0.5–1° | — | S |
| HINTS accuracy | Any central sign → 100% sensitivity, 96% specificity for stroke | Kattah 2009 | V |
| Grade 3 truncal ataxia | Seen only in stroke in this series | Carmona 2016 | V |
| Display | ≥30 fps shows jerk nystagmus; target ≥60 fps, plus slow-motion replay | Telemedicine review (PMC7884977) | V |
| Eyeball diameter | 24 mm | Bekerman 2014 | S |
| Cornea white-to-white (visible iris) | 11.7 mm | Rüfer 2005 | S |
| Corneal front radius | 7.8 mm | Le Grand schematic eye (Atchison & Smith 2000) | S |
| Anterior chamber depth (iris plane behind corneal apex; corneal thickness ignored) | 3.05 mm | Le Grand schematic eye (Atchison & Smith 2000) | S |
| Pupil diameter, room light | 3.5 mm | Winn 1994 | S |
| Interpupillary distance | 63 mm | Dodgson 2004 | S |
| VOR delay | 12 ms after the head starts to move (passive impulse); same delay used on both sides | Della Santina 2002 | V (healthy) / S (lesion side) |
| Lesion-side gain vs head acceleration | Falls ~0.1 for every doubling of peak head acceleration (neuritis 0.59 at 750°/s² → 0.29 at 6000°/s²). The sampled lesion gain applies at 4000°/s²; never above the normal-side gain. Normal gain is the same at all accelerations | Weber 2008 | V (slope) / S (4000°/s² anchor) |
| Covert saccades (optional case setting) | Start 40–130 ms after impulse onset (mean 83.5 ± 47.8 ms); in 70% of lesion-side impulses; size = gaze error at that moment | Anson 2016 (Front Aging Neurosci); Weber 2008 ("up to about 70%") | V (mean) / S (range, rate) |
| Overt catch-up saccade timing (check only) | Comes from the saccade latency above; measured 303 ± 75 ms after impulse onset | Anson 2016 (Front Aging Neurosci) | V |
| Impulse onset (measurement) | Head speed >20°/s | Anson 2016 (Front Aging Neurosci) | V |
| vHIT gain calculation | Area under eye-speed curve ÷ area under head-speed curve, from impulse onset until head speed returns to zero | MacDougall 2013; Anson 2016 | V |
| Head yaw axis | Vertical axis through the point midway between the ear canals | Medendorp 1998 | V |
| Practice impulse (buttons) | Bell-shaped (minimum-jerk) speed curve; default 15° at 180°/s peak (peak acceleration ≈3500°/s²); sliders 10–20° and 50–250°/s | Head-impulse rows above; Anson 2016 (15–20°, 150–200°/s) | S |
| Upper lid vs vertical gaze | Upper lid follows vertical eye position 1:1 (same angle as the eye); lid saccade starts ~5 ms after the eye saccade | Becker & Fuchs 1988 | V (1:1, 5 ms) |
| Lid position, primary gaze | MRD1 4.1–4.2 mm; vertical lid fissure 10.6 mm; horizontal fissure 32.8 mm | Eze 2013 (n = 500) | V |
| Lid position, down gaze | MRD1 falls a further 1.0 mm in down gaze (added on top of the 1:1 rule; reached at the 30° gaze-test angle, ramped from 0 in primary gaze) | Stoller & Meyer 1994 | V (1.0 mm) / S (ramp) |
| Blink rate | 17 per minute at rest (26 talking); random intervals | Bentivoglio 1997 (n = 150) | V (rate) / S (random timing) |
| Blink shape | Lid closes in ~100 ms, opens in ~220 ms (total ~320 ms); every blink closes fully (owner's choice; real spontaneous blinks are often incomplete) | Nakamura 2008 (n = 11) | V (timing) / S (complete) |
| Fixation jitter (microsaccades) | ~1 per second, both eyes together; size 0.1–0.3° (random); speed from the saccade main sequence. Display only: not in the engine, trace or gains | Engbert 2006 (rate); size: owner's starting value | V (rate) / S (size) |

## 9. Case rules from guidelines
- **GRACE-3** (Edlow 2023):
  - Use HINTS only in AVS **with nystagmus**.
  - Use finger rub.
  - Use gait severity when there is no nystagmus.
  - Don't use CT.
  - Use MRI to confirm a central or equivocal HINTS.
- **Kattah 2009:** a normal HIT, direction-changing nystagmus, or skew = central.
- **Bárány AUVP criteria** (Strupp 2022): no pronounced skew and no gaze-evoked nystagmus in neuritis.
- **Bárány nystagmus definitions** (Eggers 2019): terms and the reference videos.
- **Brandt & Dieterich 1994:** in a peripheral (or lower brainstem) lesion the eye on the lesion side is the lower one (ocular tilt reaction toward the lesion).

## 10. Accuracy safeguards
- **Automatic tests (Node, no browser):** run every case through the engine and check it against sections 7–9. Run them before every commit; a failing test means no commit.
  - Example (C1, right-sided): rightward HIT gain <0.7 with an overt saccade; leftward gain ≈1. Nystagmus beats left in every gaze position. SPV is higher looking left. SPV rises without fixation.
  - Example (C3): both HIT gains ≈1; nystagmus beats right on right gaze and left on left gaze.
- **Side-by-side check:** compare cases with real videos (NOVEL, Univ. of Utah; Eggers 2019 videos). Use them as reference only and never copy them in (their licence is CC BY-NC-ND).
- **Expert check (later):** a short form for an ENT or neurology colleague to rate realism (face validity) and teaching content (content validity).

## 11. Build phases (Version 1)
1. **Skeleton:** repo, three.js scene, placeholder head with our detailed eyeballs, browser camera, and Enter VR / Enter Passthrough / Exit XR working on Quest 3. Deploy to GitHub Pages. Node test runner.
2. **Eye engine:** fixation, saccades, pursuit, spontaneous nystagmus (fixation effect, Alexander's law), gaze-evoked nystagmus, skew with cover test. Tests.
3. **Head control:** browser drag/flick and XR grab; VOR gain per side; overt/covert saccades; impulse quality check; vHIT trace; slow motion.
4. **Realistic face:** chosen model, lids, blinks, loupe.
5. **Cases and flow:** history, syndrome choice, Learn/Test modes, scoring, debrief with references.
6. **Accuracy pass:** check every S value, compare with videos, expert form.

## 12. Session routine (saves tokens)
- At the end of every session: update `PROGRESS.md` (done / next / problems), update `CLAUDE.md` if any rules changed, commit, then tell me to type `/clear`.
- Start every new session with: *"Read CLAUDE.md, PROGRESS.md and SPEC.md, then continue with the next step."*

## 13. References
- Abel LA et al. Invest Ophthalmol Vis Sci 1978;17:539–44 — end-point nystagmus (PMID 659075)
- Brandt T, Dieterich M. Ann Neurol 1994;36:337–47 — vestibular syndromes in the roll plane (ocular tilt reaction)
- Carl JR, Gellman RS. J Neurophysiol 1987;57:1446–63 — human smooth pursuit latency (doi:10.1152/jn.1987.57.5.1446)
- Eizenman M et al. Vision Res 1990;30:863–77 — end-point nystagmus and ocular drift (doi:10.1016/0042-6989(90)90055-p)
- Fetter M, Dichgans J. Brain 1996;119:755–63 — vestibular neuritis spares the inferior division (doi:10.1093/brain/119.3.755)
- Hopf S et al. PLoS One 2018 — age-dependent normative data of reflexive saccades (for the Phase 6 main-sequence check)
- Inchingolo P et al. In: Eye Movements: From Physiology to Cognition. Elsevier, 1987 — peak/mean velocity of saccades
- Lee WJ et al. Eye 2019;33:1145–51 — eye movement range by age and gaze direction (doi:10.1038/s41433-019-0376-4)
- Meyer CH, Lasker AG, Robinson DA. Vision Res 1985;25:561–3 — upper limit of smooth pursuit velocity (doi:10.1016/0042-6989(85)90160-9)
- Robinson DA et al. Ann Neurol 1984;16:714–22 — Alexander's law: behaviour and origin (doi:10.1002/ana.410160614)
- Anson ER et al. Front Aging Neurosci 2016;8:150 — VOR gain and compensatory saccades in healthy older adults (doi:10.3389/fnagi.2016.00150, PMC4919329). Cited as "Anson 2016"
- Della Santina CC et al. Arch Otolaryngol Head Neck Surg 2002;128:1044–54 — head thrust vs autorotation; VOR delay 12 ± 1 ms passive (doi:10.1001/archotol.128.9.1044)
- Medendorp WP et al. J Neurophysiol 1998;79:2025–39 — head rotation axes; yaw axis near the midpoint between the ear canals (doi:10.1152/jn.1998.79.4.2025)
- Atchison DA, Smith G. Optics of the Human Eye. Butterworth-Heinemann, 2000 — Le Grand schematic eye
- Baloh RW et al. Neurology 1975;25:1065 — saccade main sequence
- Becker W, Fuchs AF. J Neurophysiol 1988;60:1227–52 — lid–eye coordination during vertical gaze changes (doi:10.1152/jn.1988.60.4.1227)
- Bentivoglio AR et al. Mov Disord 1997;12:1028–34 — spontaneous blink rate at rest, reading and talking (doi:10.1002/mds.870120629)
- Engbert R. Prog Brain Res 2006;154:177–92 — microsaccades (doi:10.1016/S0079-6123(06)54009-9)
- Eze UA et al. Med Princ Pract 2013;22:75–81 — normal palpebral fissure and MRD1 values (n = 500)
- Nakamura Y et al. Nippon Ganka Gakkai Zasshi 2008;112:1059 — blink speed (closing and opening phases)
- Stoller SH, Meyer DR. Ophthalmology 1994;101:1604–7 — upper eyelid position in down gaze, n = 50 (doi:10.1016/s0161-6420(94)31131-6)
- Bekerman I et al. J Ophthalmol 2014;2014:503645 — variations in eyeball diameters of healthy adults
- Dodgson NA. Proc SPIE 2004;5291:36–46 — variation and extrema of human interpupillary distance
- Carmona S et al. Front Neurol 2016 — HINTS and truncal ataxia (PMC4976483)
- Charlery-Adèle A et al. Sci Rep 2023 — HIT training in a VR mannequin (doi:10.1038/s41598-023-29801-8)
- Edlow JA et al. GRACE-3. Acad Emerg Med 2023;30:442–486 (doi:10.1111/acem.14728)
- Eggers SDZ et al. J Vestib Res 2019;29:57–87 — Bárány nystagmus classification (doi:10.3233/VES-190658)
- Halmagyi GM et al. Front Neurol 2017;8:258 — the video head impulse test (PMC5465266)
- Heuberger M et al. PLoS One 2014 — covert quick eye movements during HIT (doi:10.1371/journal.pone.0093086)
- Jacobson GP et al. J Am Acad Audiol 2008;19:630–8 — Alexander's law revisited
- Hegemann S, Straumann D, Bockisch C. JARO 2007;8:551–61 — Alexander's law in acute vestibular tone asymmetry (doi:10.1007/s10162-007-0095-6; cited above as "JARO 2008")
- Exp Brain Res 2013 — gaze-holding integrator time constants (doc.rero.ch/record/313176)
- J Neurol 2015 — gaze holding in healthy people and cerebellar disease (doc.rero.ch/record/333076)
- Front Neurol 2023 — nystagmus in unilateral vestibular loss (doi:10.3389/fneur.2023.1327735)
- Kattah JC et al. Stroke 2009;40:3504–10 — HINTS (PMID 19762709)
- Korda A et al. J Neurol 2022;269:1396–1403 — is skew deviation a central sign? (PMC8857098)
- Leigh RJ, Zee DS. The Neurology of Eye Movements, 5th ed. Oxford University Press, 2015
- MacDougall HG et al. Neurology 2009;73:1134–41 — vHIT diagnostic accuracy
- MacDougall HG et al. PLoS One 2013;8:e61488 — vHIT of vertical canals
- Rüfer F et al. Cornea 2005;24:259–61 — white-to-white corneal diameter in healthy adults
- Strupp M et al. J Vestib Res 2022 — Bárány AUVP/vestibular neuritis criteria (doi:10.3233/VES-220201)
- Telemedicine vestibular exam review — frame rate and nystagmus (PMC7884977)
- Weber KP et al. Neurology 2008;70:454–63 — HIT in unilateral vestibular loss; gain vs acceleration; covert saccades (doi:10.1212/01.wnl.0000299117.48935.2e)
- Winn B et al. Invest Ophthalmol Vis Sci 1994;35:1132–7 — light-adapted pupil size in normal subjects
- Zhang X et al. Front Neurosci 2023;17:1243720 — spontaneous nystagmus SPV in neuritis
- **Version 2 (BPPV):** Bhattacharyya N et al. Otolaryngol Head Neck Surg 2017 (AAO-HNS BPPV guideline); von Brevern M et al. J Vestib Res 2015 (Bárány BPPV criteria); Della Santina CC et al. JARO 2005 (canal orientation, PMC2504595); Bhandari A et al. Front Neurol 2021 (3D BPPV simulation)

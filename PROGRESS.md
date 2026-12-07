# PROGRESS

## Current phase: 4 (Realistic face) — done in code (face model, lids, blinks, loupe); waiting for device tests (Phases 1–4), then Phase 5

## Done
### Session 1 (2026-12-07) — Phase 1 skeleton
- three.js scene, placeholder head with our own detailed eyes, browser camera, Enter VR / Passthrough / Exit XR, in-headset menu, Node tests.

### Session 2 (2026-12-07) — Phase 2 eye engine
- Owner approved 9 new numbers; added to SPEC §8 with sources (saccade latency and shape, re-fixation trigger, pursuit, nystagmus beat size, torsion ratio, Alexander's law strength, end-point nystagmus, eye range). Skew direction rule added to §9 (Brandt & Dieterich 1994).
- `js/eye-engine.js` (pure logic): fixation + saccades (main sequence, minimum-jerk shape, latency), smooth pursuit with catch-up saccades, spontaneous nystagmus (fixation suppression, Alexander's law, torsion not suppressed, never reverses in neuritis), gaze-evoked nystagmus (leaky integrator), healthy end-point nystagmus, normal gaze-holding leak in the dark, skew + cover test (Hering's law: the newly uncovered eye re-fixates), eye range limits.
- `js/eye-profiles.js`: Healthy / Neuritis / Central GEN, each run samples values inside §8 ranges; random side; optional skew.
- Browser panel: patient type, side, skew, New patient, Look at (Me / Centre / Pt R / Pt L / Up / Down at 30°), drag the red fingertip, Cover Pt R / Pt L / Off (grey card), Frenzel, "Show answer".
- Quest menu: Exit, Re-place, Frenzel, Cover (cycles), patient type (cycles), New patient. Hold right trigger = fingertip target on the controller; otherwise the patient looks at your face.
- Tests: 15 passing (saccade shape, latency, pursuit gain, range, neuritis direction-fixed in every gaze ± fixation, Alexander's law, torsion, central GEN direction-changing and fixation-independent, healthy end-point only at extreme gaze, alternate cover test with and without skew, profile sampling).

### Session 3 (2026-12-07) — Phase 3 head impulse
- Owner approved 8 new numbers; added to SPEC §8 with sources (VOR delay 12 ms; lesion gain falls 0.1 per doubling of head acceleration, anchored at 4000°/s²; covert saccades 40–130 ms, 70%; impulse onset >20°/s; vHIT area-gain; yaw axis between the ear canals; practice impulse shape). Fixed the Anson 2016 reference (it is Front Aging Neurosci 8:150).
- Engine: VOR with per-side gain, delay, acceleration-dependent lesion gain; overt saccades come from the normal saccade delay (~210 ms); optional covert saccades; impulse measurement (peak speed, size, area gain, trace, saccades). Head motion no longer drives pursuit.
- Head turns on the neck. Browser: drag/flick the head; buttons "Impulse → Pt R / → Pt L" with size and speed sliders; Centre; feedback line (too slow / too big / vary direction / vary timing); vHIT trace; Replay ×¼ (last 5 s). Panel: "Covert saccades" case option; "Drag head" tick box.
- Quest: grip near the head holds it (one or both hands); menu row Replay / Trace; trace panel floats left of the patient; info line shows impulse feedback.
- Tests: 25 passing (10 new: healthy gain ≈1, VOR delay, neuritis low gain + overt saccade only toward the lesion, Anson trend, Weber acceleration trend + slow turns normal, covert saccades, gain ranges, impulse shape, practice script, quality check).
- Checked in headless Chrome (desktop + Pixel 7 size): no errors; practice impulse measures 180°/s 15°; neuritis trace shows low gain + overt saccade.

### Session 4 (2026-12-07) — Phase 4 part 1: eye loupe + proposals
- Eye loupe (SPEC §4, ×2–×6): two head-fixed cameras, one 0.25 m in front of each eye (like video-Frenzel goggles; the eyes stay in view during head impulses). ×N = N times life size on the headset panel (each half 0.15 m wide shows 0.15/N m of face). Browser: inset top right (trace moves below it); panel "Loupe" select. Quest: panel above the patient's head; menu row "Loupe" / "Zoom". The cover card is seen in the loupe (it blocks the covered eye, as in real life).
- Test added for the loupe zoom maths (26 tests pass). Checked in headless Chrome (desktop + Pixel 7): no errors.
- New cloud environment "nystig-vr" (owner approved) lets sessions read Sketchfab / Fab / MakeHuman / Blender pages.
- Head models researched (nothing downloaded) and lid/blink/jitter numbers found — both sent to the owner for a decision (see Next).

### Session 5 (2026-12-07) — Phase 4 part 2: lids, blinks, jitter
- Owner chose head model 1 (Antipov "Female Head Textured", sketchfab.com/3d-models/female-head-textured-e774147bf2224e6f83ec89f67ec2ecb6, CC BY 4.0, 44,156 tris; head map 4096 px → must shrink to 2048). Owner approved the lid/blink numbers, "all blinks complete", jitter 0.1–0.3°. All added to SPEC §8 + §13 with sources.
- Download NOT done: the Sketchfab API token saved for this environment is rejected ("Invalid API token", 401).
- `js/lids.js` (pure): upper lid follows vertical eye angle 1:1, 5 ms behind the eye; MRD1 4.15 mm, fissure 10.6 mm; extra 1.0 mm drop in down gaze (ramped to the 30° gaze-test angle, S); blinks 17/min at random, close 100 ms, open 220 ms, always complete. Lower lid fixed.
- `js/jitter.js` (pure): microsaccades ~1/s, 0.1–0.3°, both eyes together, main-sequence speed, stays within 0.3°; display only (not in engine, trace or gains).
- `js/lid-mesh.js`: placeholder moving upper lids (skin shell + lash line); head.js eye opening enlarged for up gaze; skin around the eye moved out to 13.8 mm so the lid slides under it.
- Replay records the shown eyes (with jitter) and the lids, so blinks replay too.
- Tests: 32 pass (6 new). Checked in headless Chrome (files served from disk; local server blocked): no errors; lids follow up/down gaze; blinks seen.

### Session 6 (2026-12-07) — Phase 4 part 3: realistic face (MakeHuman)
- Owner has no Sketchfab account, so the Sketchfab head was dropped. Owner chose a MakeHuman head instead (CC0, no account) and a middle-aged man; download approved after the licence was shown. Environment now also allows files.makehumancommunity.org.
- `tools/build_head.py` (Blender `bpy` 5.3 + MPFB 2.0.18, run by hand; steps in `tools/README.md`) builds `assets/head/head.glb`: 15,412 triangles (skin 9,028, hair 3,344, shirt 2,480, lashes 368, brows 192), 2.2 MB (skin texture 2048 px JPEG). Eyes widened to IPD 63 mm (SPEC §8); MakeHuman eyes removed (they are ~30 mm, too big); orbit pulled in to fit our 24 mm eyes; lids reshaped so the rest margins match `lids.js` (upper 18.1° = MRD1 4.15 mm, lower −28.5° vs −28.9° target); upper lid kept 0.1 mm outside the corneal apex so it never cuts the cornea in blinks; lashes shortened (display choice).
- Head-turn axis = midpoint of the model's two ear canals (found on the mesh: 19 mm below and 85 mm behind the eye centres) — SPEC §8 Medendorp 1998.
- `js/face-model.js` loads the GLB (placeholder head stays if it fails); `js/face-deform.js` (pure, 6 new tests) turns lid vertices about each eye's left-right axis and blends the head turn into the neck (head 1, upper/mid/lower neck 0.75/0.5/0.25 — display choice); lid normals are rebuilt each frame (otherwise a dark hollow appeared above the lid in down gaze).
- GLTFLoader + 2 helpers copied from three 0.187.0 into `lib/addons/loaders|utils`.
- Tests: 38 pass. Checked in headless Chrome: no errors; face, loupe ×2–×6, up/down/side gaze, blink, cover card and impulse all render.

## Next
1. Owner: test Phases 1–4 on phone and Quest 3 (checklist below) — the new face is the main thing to look at (also fps on Quest; the face adds a 2.2 MB download).
2. Owner numbers needed (lids): lower-lid movement in down gaze — now more visible: with the lower lid fixed, 30° down gaze nearly closes the eye. Also confirm the down-gaze ramp (extra 1 mm reached at 30° down — S).
3. Then Phase 5 (cases and flow).

## Device checklist
- Phone (Phase 4 face): page loads; after 1–3 s the simple head becomes a realistic middle-aged man in a blue shirt. Loupe ×3: real lids around our eyes; blinks close fully; Up: lid rises; Down: lid follows down (eye nearly closed — known). Impulse → Pt R: head turns, neck bends smoothly, shirt stays still.
- Quest 3 (Phase 4 face): same in VR and passthrough; fps ~72; grip the head near the ears and turn it.
- Phone (Phase 4 lids): Loupe ×3. Lids blink about every 3–4 s (both together, full closure). Look at Up: lid rises with the eye. Down: lid drops and covers most of the eye. Replay ×¼ shows blinks slowly. Very close look: eyes make tiny jumps about once a second.
- Quest 3 (Phase 4 lids): same in the headset and loupe panel; fps stays ~72.
- Phone (Phase 4): Loupe → ×4: inset at top right shows both eyes large (left half = patient's right eye). Impulse → Pt R: eyes stay in the inset and you see the catch-up jump. Cover Pt L eye: the left half shows the grey card. ×2 shows more face; ×6 only the iris area.
- Quest 3 (Phase 4): menu "Loupe: ON" shows a panel above the patient's head; "Zoom" cycles ×2–×6; fps stays ~72.
- Phone: page loads; panel at bottom left (▾ shrinks it). Neuritis: eyes beat one way in every gaze; stronger with Frenzel. Central GEN: beats change direction with Pt R / Pt L gaze. Healthy: still eyes at 30°. Cover buttons show a grey card; with Skew "large" the uncovered eye makes a small vertical jump. Drag the red dot: eyes follow smoothly. "Enter VR" greyed out.
- Quest 3: Enter VR and Passthrough; patient looks at your face; hold right trigger -> red fingertip, patient follows it; menu buttons work; fps ~72.
- Phone (Phase 3): Side = right, tick "vHIT trace". Tap "Impulse → Pt R": eyes lag, then one big jump back to you ~0.2 s later; trace shows low gain (red) + a spike. "→ Pt L": eyes stay on you, gain ≈1 (green). Flick the head with a finger: feedback line shows speed/size. Slide Speed to 80 → "too slow" and a smaller jump. "Replay ×¼" shows the last 5 s slowly. Untick "Drag head" to rotate/zoom the camera again.
- Quest 3 (Phase 3): squeeze the grip with a hand near the patient's head and turn it quickly 10–20°; info line shows speed/size; menu "Trace: ON" shows the trace panel on the left; "Replay ×¼" works; fps stays ~72.

## Problems / notes
- XR and the new panel could not be tested in the build sandbox (no headset; starting a local web server for a test browser was blocked this session). All files pass a syntax check and the Node tests. Needs real-device test.
- Lids and face movement are visual only (not in the engine, trace or gains).
- Corneal thickness ignored (approved).
- SPEC §8 main sequence (Baloh 1975) gives slower small saccades than Hopf 2018 measured (5°: 150 vs 213°/s; 15° and 30° match well). Check in Phase 6.
- Simplifications: vergence changes instantly; with Frenzel the patient still turns the eyes to the named gaze position (no pursuit); vertical component of neuritis nystagmus set to 0 (SPEC §7 says horizontal-torsional).
- Healthy "weak nystagmus in the dark" (SPEC §8) has no speed number yet — not modelled beyond the normal gaze-holding leak.
- Phase 3 simplifications: opposite-side gain stays normal in neuritis; vertical VOR uses the normal gain (vertical impulses are Version 2); no pursuit help during head turns (the acceleration rule makes slow turns look near-normal); the trace "head" curve and gain are corrected for target distance (a near target needs slightly more eye turn than head turn), so a normal VOR reads ≈1.0.
- Below the 750°/s² Weber tested, the acceleration rule is extrapolated (S). Check in Phase 6.
- Phone: with "Drag head" on, a finger that starts on the head turns the head, so pinch-zoom must start off the head (or untick the box).
- Quest grip (XR head grab) could not be tested here — needs the headset.
- GitHub Pages: served from branch `ccr-ffc028cc-h200mo`.
- Loupe in the headset (render-to-texture) could not be tested here — needs Quest 3.
- Microsaccade speed uses the Baloh main sequence extrapolated to 0.1–0.3° (gives ~50 ms jumps; real ones are faster). Check in Phase 6.
- Lids simplifications: lower lid does not move; the eyes do not move during blinks; upward lid saccades are not made smaller (no number).
- Face model: in 30° up gaze the eye opening looks a bit square at the corners (lid skin bunches under the brow). Hair edges are cut-out (no soft blending, for VR). Skin texture is one 2048 px map for the whole body, so the face skin is soft in the ×6 loupe (our eyes are sharp). The placeholder lids/head (`lid-mesh.js`, `head.js`) are only a fallback now.

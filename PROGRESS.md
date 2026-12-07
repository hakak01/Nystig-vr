# PROGRESS

## Current phase: 3 (Head control) — code done, waiting for owner's device tests (Phase 1 + 2 + 3)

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

## Next
1. Owner: test Phases 1–3 on the Android phone and Quest 3 (checklist below) and report.
2. Fix anything found.
3. Phase 4 (realistic face): propose 2–3 CC0/CC-BY head models (licence, file size, triangles) BEFORE downloading; then lids that follow vertical gaze, blinks, fixation jitter, eye loupe. Numbers for blinks/jitter/lids are not in §8 yet — ask.

## Device checklist
- Phone: page loads; panel at bottom left (▾ shrinks it). Neuritis: eyes beat one way in every gaze; stronger with Frenzel. Central GEN: beats change direction with Pt R / Pt L gaze. Healthy: still eyes at 30°. Cover buttons show a grey card; with Skew "large" the uncovered eye makes a small vertical jump. Drag the red dot: eyes follow smoothly. "Enter VR" greyed out.
- Quest 3: Enter VR and Passthrough; patient looks at your face; hold right trigger -> red fingertip, patient follows it; menu buttons work; fps ~72.
- Phone (Phase 3): Side = right, tick "vHIT trace". Tap "Impulse → Pt R": eyes lag, then one big jump back to you ~0.2 s later; trace shows low gain (red) + a spike. "→ Pt L": eyes stay on you, gain ≈1 (green). Flick the head with a finger: feedback line shows speed/size. Slide Speed to 80 → "too slow" and a smaller jump. "Replay ×¼" shows the last 5 s slowly. Untick "Drag head" to rotate/zoom the camera again.
- Quest 3 (Phase 3): squeeze the grip with a hand near the patient's head and turn it quickly 10–20°; info line shows speed/size; menu "Trace: ON" shows the trace panel on the left; "Replay ×¼" works; fps stays ~72.

## Problems / notes
- XR and the new panel could not be tested in the build sandbox (no headset; starting a local web server for a test browser was blocked this session). All files pass a syntax check and the Node tests. Needs real-device test.
- Placeholder head sizes, lids are visual only (Phase 4).
- Corneal thickness ignored (approved).
- SPEC §8 main sequence (Baloh 1975) gives slower small saccades than Hopf 2018 measured (5°: 150 vs 213°/s; 15° and 30° match well). Check in Phase 6.
- Simplifications: vergence changes instantly; with Frenzel the patient still turns the eyes to the named gaze position (no pursuit); no blinks or fixation jitter yet (Phase 4); vertical component of neuritis nystagmus set to 0 (SPEC §7 says horizontal-torsional).
- Healthy "weak nystagmus in the dark" (SPEC §8) has no speed number yet — not modelled beyond the normal gaze-holding leak.
- Phase 3 simplifications: opposite-side gain stays normal in neuritis; vertical VOR uses the normal gain (vertical impulses are Version 2); no pursuit help during head turns (the acceleration rule makes slow turns look near-normal); the trace "head" curve and gain are corrected for target distance (a near target needs slightly more eye turn than head turn), so a normal VOR reads ≈1.0.
- Below the 750°/s² Weber tested, the acceleration rule is extrapolated (S). Check in Phase 6.
- Phone: with "Drag head" on, a finger that starts on the head turns the head, so pinch-zoom must start off the head (or untick the box).
- Quest grip (XR head grab) could not be tested here — needs the headset.
- GitHub Pages: served from branch `ccr-ffc028cc-h200mo`.

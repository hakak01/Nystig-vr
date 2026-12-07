# PROGRESS

## Current phase: 2 (Eye engine) — code done, waiting for owner's device tests (Phase 1 + 2)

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

## Next
1. Owner: test Phase 1 + 2 on the Android phone and Quest 3 (checklist below) and report.
2. Fix anything found.
3. Phase 3 (head control): browser drag/flick and XR grab; VOR gain per side; overt/covert saccades; impulse quality check; vHIT trace; slow motion. Check SPEC §8 for every number first (e.g. VOR latency is not in §8 yet — ask).

## Device checklist
- Phone: page loads; panel at bottom left (▾ shrinks it). Neuritis: eyes beat one way in every gaze; stronger with Frenzel. Central GEN: beats change direction with Pt R / Pt L gaze. Healthy: still eyes at 30°. Cover buttons show a grey card; with Skew "large" the uncovered eye makes a small vertical jump. Drag the red dot: eyes follow smoothly. "Enter VR" greyed out.
- Quest 3: Enter VR and Passthrough; patient looks at your face; hold right trigger -> red fingertip, patient follows it; menu buttons work; fps ~72.

## Problems / notes
- XR and the new panel could not be tested in the build sandbox (no headset; starting a local web server for a test browser was blocked this session). All files pass a syntax check and the Node tests. Needs real-device test.
- Placeholder head sizes, lids are visual only (Phase 4).
- Corneal thickness ignored (approved).
- SPEC §8 main sequence (Baloh 1975) gives slower small saccades than Hopf 2018 measured (5°: 150 vs 213°/s; 15° and 30° match well). Check in Phase 6.
- Simplifications: vergence changes instantly; with Frenzel the patient still turns the eyes to the named gaze position (no pursuit); no blinks or fixation jitter yet (Phase 4); vertical component of neuritis nystagmus set to 0 (SPEC §7 says horizontal-torsional).
- Healthy "weak nystagmus in the dark" (SPEC §8) has no speed number yet — not modelled beyond the normal gaze-holding leak.
- GitHub Pages: served from branch `ccr-ffc028cc-h200mo`.

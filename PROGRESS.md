# PROGRESS

## Current phase: 1 (Skeleton) — code done, waiting for owner's device tests

## Done (session 1, 2026-12-07)
- `CLAUDE.md`, `PROGRESS.md`, `CREDITS.md`, `package.json`, `.nojekyll`.
- three.js 0.187.0 copied into `/lib` (core, module, OrbitControls, MIT licence).
- Placeholder head, neck, shoulders (code-made, ~54k triangles in total), finer mesh around the eyes.
- Our own eyeballs: sclera with fine vessels, iris with radial fibres, collarette, crypts, furrows, a naevus at a different clock position in each eye (torsion visible), pupil, clear corneal bulge with a moving light reflex.
- Browser camera (drag to orbit, pinch/scroll to zoom). Test panel: eyes follow camera, or h/v/torsion sliders.
- Enter VR / Enter Passthrough / Exit XR buttons. In the headset: a floating panel (Exit XR, Re-place patient, fps), controller rays + trigger. Patient placed 0.7 m in front at the examiner's eye height.
- Node test runner (`npm test`), 1 sample test file (eye angle convention), passing.
- SPEC §8: 6 eye-anatomy rows added (owner approved, status S) + references.

## Next
1. Owner: switch on GitHub Pages, test on Android phone and Quest 3 (see checklist below), report results.
2. Fix anything found in those tests.
3. Phase 2 (eye engine): fixation, saccades, pursuit, spontaneous nystagmus, gaze-evoked nystagmus, skew + cover test, with tests. Use SPEC §8 numbers only.

## Device checklist (Phase 1)
- Phone: page loads, face visible, drag/zoom works, sliders move the eyes, "Enter VR" greyed out, "Enter Passthrough" works only if the phone supports AR.
- Quest 3: Enter VR (grey grid floor), Enter Passthrough (own room), patient faces you, panel Exit/Re-place works, fps shows ~72.

## Problems / notes
- XR could not be tested in the build sandbox (no headset). Needs real-device test.
- Placeholder head sizes, eye opening angles and lid shape are visual only (not medical numbers). They will be replaced in Phase 4.
- Corneal thickness is ignored (thin cornea), as approved: iris sits 3.05 mm behind the corneal apex.
- Eyes can be turned to any angle by the test sliders / follow mode; no range limit yet (needs a SPEC §8 number in Phase 2).
- GitHub Pages: currently served from branch `ccr-ffc028cc-h200mo`. Later sessions may use a new branch name; then either change the Pages branch or merge into `main`.

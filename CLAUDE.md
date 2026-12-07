# CLAUDE.md — project rules (read first)

Project: HINTS nystagmus exam simulator for browser (Android Chrome, Windows laptop), Quest 3 VR and Quest 3 passthrough. Full plan: `SPEC.md`. Status: `PROGRESS.md`.

## Owner
- A doctor (emergency care / orthopaedics) with **no programming experience**.
- After each step: explain what was done in 3–5 plain-English lines, then say exactly what to test on the **Android phone** and on **Quest 3**.
- Use simple English. Give sources for medical facts (journals, textbooks, society guidelines).

## Hard rules
- **Medical numbers come ONLY from SPEC.md section 8.** If a number is missing: stop and ask the owner. Never guess. Once approved, add it to section 8 with its source first.
- **Ask before downloading any 3D model or asset.** Show licence (CC0 or CC-BY only), file size and triangle count first. Credit it in `CREDITS.md`.
- Keep token use low: small focused files, don't re-read files you don't need, no long code explanations.
- No build step: `index.html` + ES modules. three.js is pinned (0.187.0) and copied into `/lib`. Never load code from a CDN.
- Run `npm test` before every commit. A failing test means no commit.
- Pure logic (maths, eye engine, case rules) goes in files that do not need a browser, so Node tests can check it.

## Code map
- `index.html`, `css/style.css` — page and buttons.
- `js/main.js` — scene, browser camera, render loop.
- `js/xr.js`, `js/xr-panel.js` — Enter VR / Passthrough / Exit, patient placement, in-headset menu.
- `js/patient.js` — assembles face + eyes; head turns about the ear-canal axis. `js/head.js` — placeholder head (shown only until / unless the face model loads).
- `js/face-model.js` — loads `assets/head/head.glb` (MakeHuman CC0 face). `js/face-deform.js` — lid + head-turn movement of its vertices (pure).
- `tools/build_head.py` + `tools/README.md` — rebuilds head.glb with Blender/MPFB (run by hand, not part of the app).
- `js/eye.js`, `js/eye-textures.js` — our own eyeballs (sclera vessels, iris crypts + naevus, cornea).
- `js/anatomy.js` — eye sizes (from SPEC §8). `js/eye-angles.js` — angle convention.
- `js/oculomotor.js` — eye-movement numbers (from SPEC §8). `js/saccade.js` — main sequence + shape.
- `js/eye-engine.js` — the eye engine (pure logic). `js/eye-profiles.js` — patient types, sampled per run. `js/rng.js` — seeded random.
- `js/exam-state.js` — shared exam state. `js/exam-panel.js` — browser panel. `js/gaze-target.js` — red fingertip target.
- `js/head-motion.js` — impulse shapes + impulse quality check (pure). `js/head-control.js` — turning the head (drag, practice buttons, Quest grip).
- `js/loupe.js` — eye loupe (2 head-fixed cameras; browser inset + headset panel). `js/loupe-geom.js` — loupe zoom maths (pure).
- `js/lids.js` — upper lid follows gaze + blinks (pure). `js/jitter.js` — microsaccade jitter (pure, display only). `js/lid-mesh.js` — placeholder lids (fallback) + lid sphere radius.
- `js/replay.js` — 5 s slow-motion replay (pure). `js/vhit-trace.js` — vHIT trace drawing (browser canvas + headset panel).
- `tests/*.test.js` — Node tests (`npm test`); `tests/sim.js` — test helper.

## Conventions
- Units: metres and degrees. Patient faces +Z, +Y up, patient's right = −X; origin = midway between eye centres.
- Eye angles: h > 0 = patient's right, v > 0 = up, t > 0 = top of iris toward patient's right ear.
- Head yaw: + = head turned to the patient's right. Engine input per step: `{ yaw, shift }` (shift = target movement in eye angles caused by the head = perfect VOR).

## Session routine (SPEC §12)
- Start: *"Read CLAUDE.md, PROGRESS.md and SPEC.md, then continue with the next step."*
- End: update `PROGRESS.md` (done / next / problems), update this file if rules changed, run `npm test`, commit and push, then tell the owner to type `/clear`.

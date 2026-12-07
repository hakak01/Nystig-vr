// Browser exam panel (HTML). Same actions as the in-headset menu.
import { PROFILES } from './eye-profiles.js';
import { describe } from './exam-state.js';
import { IMPULSE } from './oculomotor.js';

const $ = (id) => document.getElementById(id);

// act: { impulse(dir, amp, vel), centre(), replay(), hold(on) } from main.js
export function setupExamPanel(exam, act) {
  const kind = $('p-kind');
  for (const [k, label] of Object.entries(PROFILES)) kind.add(new Option(label, k));
  kind.value = exam.s.kind;

  const fresh = () => exam.newPatient({
    kind: kind.value, side: $('p-side').value, skew: $('p-skew').value, covert: $('p-covert').value,
  });
  kind.onchange = $('p-side').onchange = $('p-skew').onchange = $('p-covert').onchange = $('p-new').onclick = fresh;

  // Head impulse: practice buttons with size and speed sliders (SPEC §8 ranges).
  const amp = $('h-amp'), vel = $('h-vel');
  Object.assign(amp, { min: IMPULSE.amp[0], max: IMPULSE.amp[1], step: 1, value: IMPULSE.ampDefault });
  Object.assign(vel, { min: IMPULSE.vel[0], max: IMPULSE.vel[1], step: 10, value: IMPULSE.velDefault });
  const show = () => { $('h-amp-v').textContent = amp.value; $('h-vel-v').textContent = vel.value; };
  amp.oninput = vel.oninput = show;
  show();
  for (const b of document.querySelectorAll('[data-imp]')) b.onclick = () => act.impulse(+b.dataset.imp, +amp.value, +vel.value);
  $('h-centre').onclick = act.centre;
  $('h-hold').onchange = (e) => act.hold(e.target.checked);
  $('p-replay').onclick = act.replay;
  $('p-trace').onchange = (e) => exam.setTrace(e.target.checked);
  $('p-loupe').onchange = (e) => exam.setLoupe(+e.target.value ? { loupe: true, zoom: +e.target.value } : { loupe: false });
  $('p-frenzel').onchange = (e) => exam.setViewing({ frenzel: e.target.checked });
  for (const b of document.querySelectorAll('[data-look]')) b.onclick = () => exam.look(b.dataset.look);
  for (const b of document.querySelectorAll('[data-cover]')) b.onclick = () => exam.setViewing({ cover: b.dataset.cover });
  $('p-hide').onclick = () => $('exam-panel').classList.toggle('small');

  exam.onChange((s) => {
    kind.value = s.kind;
    $('p-frenzel').checked = s.frenzel;
    $('p-trace').checked = s.trace;
    $('p-loupe').value = s.loupe ? String(s.zoom) : '0';
    $('p-covert').value = s.covert;
    for (const b of document.querySelectorAll('[data-look]')) b.classList.toggle('on', b.dataset.look === s.look);
    for (const b of document.querySelectorAll('[data-cover]')) b.classList.toggle('on', b.dataset.cover === s.cover);
    $('p-answer').innerHTML = describe(s.profile);
  });
  return {
    feedback(text, warn) { const f = $('h-feedback'); f.textContent = text; f.classList.toggle('warn', warn); },
    replayLabel(playing) { $('p-replay').textContent = playing ? 'Stop replay' : 'Replay ×¼'; },
  };
}

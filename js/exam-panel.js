// Browser exam panel (HTML). Same actions as the in-headset menu.
import { PROFILES } from './eye-profiles.js';
import { describe } from './exam-state.js';

const $ = (id) => document.getElementById(id);

export function setupExamPanel(exam) {
  const kind = $('p-kind');
  for (const [k, label] of Object.entries(PROFILES)) kind.add(new Option(label, k));
  kind.value = exam.s.kind;

  const fresh = () => exam.newPatient({ kind: kind.value, side: $('p-side').value, skew: $('p-skew').value });
  kind.onchange = $('p-side').onchange = $('p-skew').onchange = $('p-new').onclick = fresh;
  $('p-frenzel').onchange = (e) => exam.setViewing({ frenzel: e.target.checked });
  for (const b of document.querySelectorAll('[data-look]')) b.onclick = () => exam.look(b.dataset.look);
  for (const b of document.querySelectorAll('[data-cover]')) b.onclick = () => exam.setViewing({ cover: b.dataset.cover });
  $('p-hide').onclick = () => $('exam-panel').classList.toggle('small');

  exam.onChange((s) => {
    kind.value = s.kind;
    $('p-frenzel').checked = s.frenzel;
    for (const b of document.querySelectorAll('[data-look]')) b.classList.toggle('on', b.dataset.look === s.look);
    for (const b of document.querySelectorAll('[data-cover]')) b.classList.toggle('on', b.dataset.cover === s.cover);
    $('p-answer').innerHTML = describe(s.profile);
  });
}

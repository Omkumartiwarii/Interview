const $ = (id) => document.getElementById(id);
const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])
  );

const API = window.API_BASE !== undefined ? window.API_BASE : (location.port === '3003' ? '' : 'http://localhost:3003');

let sessionId = null,
  sections = [],
  current = 0,
  startTime = null,
  tick = null;
const saved = {}; // questionId -> { answer:[], written:'' }

function getLocation() {
  return new Promise((resolve) => {
    if (!navigator.geolocation) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        let place = '';
        try {
          const r = await fetch(
            `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`
          );
          const d = await r.json();
          place = [d.city || d.locality, d.principalSubdivision, d.countryName]
            .filter(Boolean)
            .join(', ');
        } catch (e) {
          /* optional */
        }
        resolve({ lat, lng, place });
      },
      () => resolve(null),
      { timeout: 10000 }
    );
  });
}

/* ----- login ----- */
async function login() {
  const name = $('cname').value.trim();
  const password = $('cpass').value.trim();
  if (!name || !password) {
    return ($('startErr').textContent = 'Enter your name and password.');
  }

  $('startBtn').disabled = true;
  $('startErr').textContent = 'Connecting and verifying location...';

  const locationData = await getLocation();

  try {
    const res = await fetch(API + '/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, password, location: locationData }),
    });

    let data = {};
    try {
      data = await res.json();
    } catch {
      data = {};
    }

    if (!res.ok) {
      throw new Error(data.error || `Authentication failed (${res.status})`);
    }

    sessionId = data.id;
    startTime = new Date(data.startedAt).getTime();

    const qres = await fetch(API + '/api/questions', {
      headers: { 'x-session': sessionId },
    });
    const questions = await qres.json();
    if (!qres.ok) throw new Error(questions.error || 'Failed to load test questions');

    // Group by section number
    const map = {};
    questions.forEach((q) => {
      (map[q.section || 1] = map[q.section || 1] || []).push(q);
    });
    sections = Object.keys(map)
      .map(Number)
      .sort((a, b) => a - b)
      .map((n) => ({ no: n, questions: map[n] }));

    $('who').textContent = data.name;
    $('start').classList.add('hide');
    $('test').classList.remove('hide');

    tick = setInterval(() => {
      const s = Math.max(0, Math.floor((Date.now() - startTime) / 1000));
      $('timer').textContent = 'Time: ' + Math.floor(s / 60) + 'm ' + (s % 60) + 's';
    }, 1000);

    current = 0;
    renderSection();
  } catch (e) {
    $('startErr').textContent = e.message;
    $('startBtn').disabled = false;
  }
}

$('startBtn').onclick = login;
$('cpass').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') login();
});

/* ----- one section at a time ----- */
function renderSection() {
  const box = $('qBox');
  if (!sections.length) {
    box.innerHTML = '<p class="muted">No questions have been added yet.</p>';
    $('nextBtn').classList.add('hide');
    return;
  }
  const sec = sections[current],
    last = current === sections.length - 1;
  $('secTitle').textContent = 'Section ' + (current + 1);
  $('secInfo').innerHTML = `<span class="tag">Section ${current + 1} of ${sections.length}</span>`;
  $('bar').style.width = ((current + 1) / sections.length) * 100 + '%';
  $('nextBtn').textContent = last ? 'Submit answers' : 'Next section';
  $('subErr').textContent = '';
  box.innerHTML = '';

  sec.questions.forEach((q, i) => {
    const old = saved[q._id] || { answer: [], written: '' };
    const d = document.createElement('div');
    d.className = 'q-block';
    d.dataset.id = q._id;
    d.dataset.type = q.type;
    let body = '';
    const chk = (v) => (old.answer.includes(String(v)) ? 'checked' : '');
    if (q.type === 'mcq') {
      body = q.options
        .map(
          (o, k) =>
            `<label class="choice"><input type="radio" name="q${i}" value="${k}" ${chk(k)}> ${esc(
              o
            )}</label>`
        )
        .join('');
    }
    if (q.type === 'msq') {
      body =
        '<div class="muted">Select all that apply</div>' +
        q.options
          .map(
            (o, k) =>
              `<label class="choice"><input type="checkbox" name="q${i}" value="${k}" ${chk(k)}> ${esc(
                o
              )}</label>`
          )
          .join('');
    }
    if (q.type === 'tf') {
      body = ['true', 'false']
        .map(
          (v) =>
            `<label class="choice"><input type="radio" name="q${i}" value="${v}" ${chk(v)}> ${
              v === 'true' ? 'True' : 'False'
            }</label>`
        )
        .join('');
    }
    if (q.type === 'written') {
      body = '<textarea placeholder="Type your answer here..."></textarea>';
    }
    d.innerHTML = `<p><b>Q${i + 1}.</b> ${esc(q.text)} <span class="muted">(${q.marks} mark${
      q.marks > 1 ? 's' : ''
    })</span></p>${body}`;
    if (q.type === 'written') d.querySelector('textarea').value = old.written;
    box.appendChild(d);
  });
  window.scrollTo(0, 0);
}

function saveCurrent() {
  document.querySelectorAll('#qBox .q-block').forEach((d) => {
    const a = { answer: [], written: '' };
    if (d.dataset.type === 'written') {
      a.written = d.querySelector('textarea').value.trim();
    } else {
      a.answer = [...d.querySelectorAll('input:checked')].map((i) => i.value);
    }
    saved[d.dataset.id] = a;
  });
}

$('nextBtn').onclick = async () => {
  saveCurrent();
  if (current < sections.length - 1) {
    current++;
    renderSection();
    return;
  }

  if (!confirm('Submit your answers? You cannot change them afterwards.')) return;

  const answers = sections
    .flatMap((s) => s.questions)
    .map((q) => ({
      questionId: q._id,
      ...(saved[q._id] || { answer: [], written: '' }),
    }));

  $('nextBtn').disabled = true;
  try {
    const res = await fetch(API + '/api/submit/' + sessionId, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-session': sessionId },
      body: JSON.stringify({ answers }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Submission failed');
    clearInterval(tick);
    $('test').classList.add('hide');
    $('done').classList.remove('hide');
  } catch (e) {
    $('subErr').textContent = e.message;
    $('nextBtn').disabled = false;
  }
};

/**
 * Interview Platform - Candidate Assessment Portal Logic
 */

const $ = (id) => document.getElementById(id);
const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])
  );

let sessionId = null;
let sections = [];
let current = 0;
let startTime = null;
let tick = null;
const saved = {}; // questionId -> { answer:[], written:'' }

// Capture geolocation telematics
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

/* ==========================================================================
   1. CANDIDATE AUTHENTICATION & LOGIN
   ========================================================================== */
async function login() {
  const name = $('cname').value.trim();
  const password = $('cpass').value.trim();
  const errBox = $('startErr');

  errBox.classList.add('hide');
  errBox.textContent = '';

  if (!name || !password) {
    errBox.textContent = 'Please enter your full name and access password.';
    errBox.classList.remove('hide');
    return;
  }

  $('startBtn').disabled = true;
  errBox.textContent = 'Connecting and recording session location...';
  errBox.classList.remove('hide');

  const locationData = await getLocation();

  try {
    const res = await window.apiRequest('/api/login', {
      method: 'POST',
      body: JSON.stringify({ name, password, location: locationData }),
    });

    sessionId = res.id;
    startTime = new Date(res.startedAt).getTime();

    // Fetch candidate questions (without correct answers)
    const questions = await window.apiRequest('/api/questions', {
      headers: { 'x-session': sessionId },
    });

    // Group questions by section
    const map = {};
    questions.forEach((q) => {
      (map[q.section || 1] = map[q.section || 1] || []).push(q);
    });
    sections = Object.keys(map)
      .map(Number)
      .sort((a, b) => a - b)
      .map((n) => ({ no: n, questions: map[n] }));

    $('who').textContent = res.name;
    $('start').classList.add('hide');
    $('test').classList.remove('hide');

    // 150-minute assessment countdown timer (2h 30m)
    const TOTAL_LIMIT_SECONDS = 150 * 60;
    tick = setInterval(() => {
      const elapsed = Math.max(0, Math.floor((Date.now() - startTime) / 1000));
      const remaining = Math.max(0, TOTAL_LIMIT_SECONDS - elapsed);
      const remM = Math.floor(remaining / 60);
      const remS = remaining % 60;
      $('timer').textContent = `⏱️ ${remM}m ${remS < 10 ? '0' : ''}${remS}s left / 150m`;
      if (remaining <= 300) {
        $('timer').style.color = '#c53030';
        $('timer').style.fontWeight = 'bold';
      }
    }, 1000);

    current = 0;
    renderSection();
  } catch (err) {
    errBox.textContent = err.message;
    errBox.classList.remove('hide');
    $('startBtn').disabled = false;
  }
}

$('startBtn').onclick = login;
$('cpass').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') login();
});

/* ==========================================================================
   2. SECTION RENDERING & PROGRESSION
   ========================================================================== */
function renderSection() {
  const box = $('qBox');
  if (!sections.length) {
    box.innerHTML = '<p class="muted">No questions available in this test yet.</p>';
    $('nextBtn').classList.add('hide');
    return;
  }

  const sec = sections[current];
  const isLast = current === sections.length - 1;

  const SECTION_NAMES = {
    1: 'Round 1 – Aptitude Test (10 Min · 20 Marks)',
    2: 'Round 2 – JavaScript Deep Knowledge (15 Min · 25 Marks)',
    3: 'Round 3 – React.js & Frontend Development (15 Min · 25 Marks)',
    4: 'Round 4 – Node.js, Express.js & MongoDB (20 Min · 30 Marks)',
    5: 'Round 5 – Practical Coding: Employee Management System (65 Min · 100 Marks)',
    6: 'Round 6 – Technical Interview Scenarios & Verification (25 Min · 50 Marks)',
  };

  $('secTitle').textContent = SECTION_NAMES[sec.no] || `Section ${sec.no}`;
  $('secInfo').innerHTML = `<span class="tag">Section ${current + 1} of ${sections.length}</span>`;
  $('bar').style.width = `${((current + 1) / sections.length) * 100}%`;
  $('nextBtn').textContent = isLast ? 'Submit Final Answers' : 'Next Section';
  $('subErr').classList.add('hide');
  $('subErr').textContent = '';
  box.innerHTML = '';

  sec.questions.forEach((q, idx) => {
    const prev = saved[q._id] || { answer: [], written: '' };
    const div = document.createElement('div');
    div.className = 'q-block';
    div.dataset.id = q._id;
    div.dataset.type = q.type;

    let bodyHtml = '';
    const isChecked = (val) => (prev.answer.includes(String(val)) ? 'checked' : '');

    if (q.type === 'mcq') {
      bodyHtml = q.options
        .map(
          (opt, k) => `
            <label class="choice">
              <input type="radio" name="q${idx}" value="${k}" ${isChecked(k)}>
              <span>${esc(opt)}</span>
            </label>
          `
        )
        .join('');
    } else if (q.type === 'msq') {
      bodyHtml =
        '<div class="muted" style="margin-bottom:8px">Select all applicable options</div>' +
        q.options
          .map(
            (opt, k) => `
              <label class="choice">
                <input type="checkbox" name="q${idx}" value="${k}" ${isChecked(k)}>
                <span>${esc(opt)}</span>
              </label>
            `
          )
          .join('');
    } else if (q.type === 'tf') {
      bodyHtml = ['true', 'false']
        .map(
          (val) => `
            <label class="choice">
              <input type="radio" name="q${idx}" value="${val}" ${isChecked(val)}>
              <span>${val === 'true' ? 'True' : 'False'}</span>
            </label>
          `
        )
        .join('');
    } else if (q.type === 'written') {
      const isCoding = q.section === 6 || /code|program|function|query|implement|python|sql/i.test(q.text);
      bodyHtml = `
        <div style="margin-top:8px;">
          ${isCoding ? '<div style="font-size:12px;color:#0f6b63;font-weight:600;margin-bottom:6px;">💻 Code Solution Editor (Monospace):</div>' : ''}
          <textarea 
            placeholder="${isCoding ? 'Write your solution / complete code here...\n\n# Code implementation:\ndef solution():\n    pass' : 'Type your written response here...'}" 
            style="${isCoding ? 'font-family:Consolas, Monaco, \"Courier New\", monospace; font-size:14px; min-height:220px; line-height:1.5; background:#fbfcfe; border-left:4px solid #0f6b63;' : 'min-height:120px;'}"
            spellcheck="false"
          ></textarea>
        </div>
      `;
    }

    div.innerHTML = `
      <p style="margin:0 0 12px">
        <b>Q${idx + 1}.</b> ${esc(q.text)}
        <span class="muted">(${q.marks} mark${q.marks > 1 ? 's' : ''})</span>
      </p>
      ${bodyHtml}
    `;

    if (q.type === 'written') {
      div.querySelector('textarea').value = prev.written;
    }

    box.appendChild(div);
  });

  window.scrollTo(0, 0);
}

function saveCurrentAnswers() {
  document.querySelectorAll('#qBox .q-block').forEach((div) => {
    const ans = { answer: [], written: '' };
    if (div.dataset.type === 'written') {
      ans.written = div.querySelector('textarea').value.trim();
    } else {
      ans.answer = [...div.querySelectorAll('input:checked')].map((i) => i.value);
    }
    saved[div.dataset.id] = ans;
  });
}

$('nextBtn').onclick = async () => {
  saveCurrentAnswers();

  // If more sections remain, advance to next section
  if (current < sections.length - 1) {
    current++;
    renderSection();
    return;
  }

  // Final confirmation
  if (!confirm('Are you ready to submit your test? You will not be able to change your answers.')) {
    return;
  }

  const allAnswers = sections
    .flatMap((s) => s.questions)
    .map((q) => ({
      questionId: q._id,
      ...(saved[q._id] || { answer: [], written: '' }),
    }));

  const subErr = $('subErr');
  subErr.classList.add('hide');
  $('nextBtn').disabled = true;

  try {
    await window.apiRequest(`/api/submit/${sessionId}`, {
      method: 'POST',
      headers: { 'x-session': sessionId },
      body: JSON.stringify({ answers: allAnswers }),
    });

    clearInterval(tick);
    $('test').classList.add('hide');
    $('done').classList.remove('hide');
  } catch (err) {
    subErr.textContent = err.message;
    subErr.classList.remove('hide');
    $('nextBtn').disabled = false;
  }
};

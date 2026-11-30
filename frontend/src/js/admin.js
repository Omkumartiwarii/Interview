let KEY = sessionStorage.getItem('adminKey') || '';
const $ = (id) => document.getElementById(id);

const API_ROOT = window.API_BASE !== undefined ? window.API_BASE : (location.port === '3003' ? '' : 'http://localhost:3003');

/**
 * Robust API helper with comprehensive error reporting
 */
async function api(endpoint, method = 'GET', body) {
  const url = endpoint.startsWith('http') ? endpoint : `${API_ROOT}${endpoint}`;
  let res;
  try {
    res = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'x-admin-key': KEY,
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (netErr) {
    throw new Error(
      `Cannot connect to backend server at ${API_ROOT || 'http://localhost:3003'}. Please ensure the backend is running.`
    );
  }

  let data = {};
  try {
    data = await res.json();
  } catch {
    // Non-JSON response (e.g. 404/500 HTML)
  }

  if (!res.ok) {
    if (res.status === 401) {
      throw new Error(data.error || 'Wrong admin password');
    } else if (res.status === 404) {
      throw new Error(`Endpoint not found (404) at ${url}. Please verify the backend route.`);
    } else {
      throw new Error(data.error || `Server error (${res.status}): Request failed`);
    }
  }

  return data;
}

/* ----- login ----- */
async function login() {
  $('loginErr').textContent = '';
  $('loginBtn').disabled = true;
  try {
    await api('/api/admin/login', 'POST');
    sessionStorage.setItem('adminKey', KEY);
    $('login').classList.add('hide');
    $('app').classList.remove('hide');
    loadQuestions();
    loadSubs();
    loadInvites();
  } catch (e) {
    $('loginErr').textContent = e.message;
  } finally {
    $('loginBtn').disabled = false;
  }
}

$('loginBtn').onclick = () => {
  KEY = $('pw').value.trim();
  login();
};

$('pw').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') $('loginBtn').click();
});

if (KEY) {
  $('pw').value = KEY;
  login();
}

/* ----- tabs ----- */
document.querySelectorAll('.tabs button').forEach((b) => {
  b.onclick = () => {
    document.querySelectorAll('.tabs button').forEach((x) => x.classList.toggle('on', x === b));
    $('tab-questions').classList.toggle('hide', b.dataset.tab !== 'questions');
    $('tab-results').classList.toggle('hide', b.dataset.tab !== 'results');
    if (b.dataset.tab === 'results') loadSubs();
  };
});

/* ----- question form ----- */
function addOption(text = '') {
  const row = document.createElement('div');
  row.className = 'opt';
  row.innerHTML =
    '<input type="checkbox" class="ok-box" title="Correct answer"><input type="text" class="opt-text" placeholder="Option text"><button type="button" class="ghost">Remove</button>';
  row.querySelector('.opt-text').value = text;
  row.querySelector('button').onclick = () => row.remove();
  $('optList').appendChild(row);
}

function syncType() {
  const t = $('qtype').value;
  $('optionsBox').classList.toggle('hide', !(t === 'mcq' || t === 'msq'));
  $('tfBox').classList.toggle('hide', t !== 'tf');
}

$('qtype').onchange = syncType;
$('addOpt').onclick = () => addOption();
[1, 2, 3, 4].forEach(() => addOption());
syncType();

$('saveQ').onclick = async () => {
  $('qErr').textContent = '';
  const type = $('qtype').value;
  const text = $('qtext').value.trim();
  if (!text) return ($('qErr').textContent = 'Enter the question text.');

  const body = {
    text,
    type,
    section: Number($('qsec').value),
    marks: Number($('marks').value) || 1,
  };

  if (type === 'mcq' || type === 'msq') {
    const rows = [...document.querySelectorAll('#optList .opt')];
    body.options = rows.map((r) => r.querySelector('.opt-text').value.trim());
    if (body.options.some((o) => !o) || body.options.length < 2) {
      return ($('qErr').textContent = 'Fill in at least 2 options and remove empty ones.');
    }
    body.correct = rows
      .map((r, i) => (r.querySelector('.ok-box').checked ? String(i) : null))
      .filter((x) => x !== null);
    if (!body.correct.length) return ($('qErr').textContent = 'Tick at least one correct option.');
    if (type === 'mcq' && body.correct.length > 1) {
      return ($('qErr').textContent = 'MCQ can have only one correct option.');
    }
  } else if (type === 'tf') {
    body.correct = [$('tfAns').value];
  }

  try {
    await api('/api/admin/questions', 'POST', body);
    $('qtext').value = '';
    document.querySelectorAll('#optList .opt').forEach((r) => {
      r.querySelector('.opt-text').value = '';
      r.querySelector('.ok-box').checked = false;
    });
    loadQuestions();
  } catch (e) {
    $('qErr').textContent = e.message;
  }
};

/* ----- helpers ----- */
const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])
  );
const TYPE = { mcq: 'MCQ', msq: 'MSQ', tf: 'True/False', written: 'Written' };
const fmtDate = (d) => (d ? new Date(d).toLocaleString() : '-');
const fmtDur = (s) => (s == null ? 'In progress' : Math.floor(s / 60) + 'm ' + (s % 60) + 's');

/* ----- question list ----- */
async function loadQuestions() {
  try {
    const qs = await api('/api/admin/questions');
    $('qList').innerHTML = qs.length
      ? ''
      : '<p class="muted">No questions yet. Create the first one above.</p>';
    qs.forEach((q) => {
      const div = document.createElement('div');
      div.className = 'q-item';
      let detail = '';
      if (q.options?.length) {
        detail =
          '<ul>' +
          q.options
            .map(
              (o, i) =>
                `<li>${esc(o)}${
                  q.correct && q.correct.includes(String(i)) ? ' <span class="ok">(correct)</span>' : ''
                }</li>`
            )
            .join('') +
          '</ul>';
      }
      if (q.type === 'tf' && q.correct?.length) {
        detail = `<div class="muted">Correct answer: ${esc(q.correct[0])}</div>`;
      }
      div.innerHTML = `<div><span class="tag">Section ${q.section || 1}</span><span class="tag">${
        TYPE[q.type] || q.type
      }</span><span class="muted">${q.marks} mark(s)</span><div style="font-weight:600;margin-top:6px;">${esc(
        q.text
      )}</div>${detail}</div>`;

      const del = document.createElement('button');
      del.className = 'danger';
      del.textContent = 'Delete';
      del.onclick = async () => {
        if (confirm('Delete this question?')) {
          await api('/api/admin/questions/' + q._id, 'DELETE');
          loadQuestions();
        }
      };
      div.appendChild(del);
      $('qList').appendChild(div);
    });
  } catch (err) {
    $('qList').innerHTML = `<p class="bad">Failed to load questions: ${esc(err.message)}</p>`;
  }
}

/* ----- results ----- */
function answerText(a) {
  const q = a.question;
  if (!q) return '(question deleted)';
  if (q.type === 'written') return esc(a.written) || '<i>No answer</i>';
  if (q.type === 'tf') return esc(a.answer[0] || 'No answer');
  return (a.answer || []).map((i) => esc(q.options[i])).join(', ') || '<i>No answer</i>';
}

function isRight(a) {
  const q = a.question;
  if (!q || q.type === 'written') return null;
  return [...(a.answer || [])].sort().join() === [...(q.correct || [])].sort().join();
}

async function loadSubs() {
  try {
    const subs = await api('/api/admin/submissions');
    $('emptySub').classList.toggle('hide', subs.length > 0);
    $('subBody').innerHTML = '';
    subs.forEach((s) => {
      const loc = s.location || {};
      const place =
        loc.lat != null
          ? `<a href="https://www.google.com/maps?q=${loc.lat},${loc.lng}" target="_blank" rel="noopener">${esc(
              loc.place || loc.lat.toFixed(3) + ', ' + loc.lng.toFixed(3)
            )}</a>`
          : `<span class="muted">Not shared</span>`;
      const tr = document.createElement('tr');
      tr.innerHTML = `<td><b>${esc(s.name)}</b><div class="muted">${esc(s.email || '')}</div></td><td>${fmtDate(
        s.firstAccessAt
      )}</td><td>${fmtDur(s.durationSec)}</td>
        <td>${place}<div class="muted">IP: ${esc(loc.ip || '-')}</div></td>
        <td>${s.submittedAt ? s.score + ' / ' + s.totalMarks : '-'}</td><td></td>`;
      const actions = tr.lastElementChild;
      const view = document.createElement('button');
      view.className = 'ghost';
      view.textContent = 'Answers';
      const del = document.createElement('button');
      del.className = 'danger';
      del.textContent = 'Delete';
      del.style.marginLeft = '6px';
      actions.append(view, del);
      $('subBody').appendChild(tr);

      const detail = document.createElement('tr');
      detail.className = 'hide';
      const td = document.createElement('td');
      td.colSpan = 6;
      td.innerHTML =
        '<div class="answers">' +
        (s.answers && s.answers.length
          ? s.answers
              .map((a, i) => {
                const r = isRight(a);
                const mark =
                  r === null
                    ? '<span class="muted">(needs manual review)</span>'
                    : r
                    ? '<span class="ok">Correct</span>'
                    : '<span class="bad">Wrong</span>';
                return `<p><b>Q${i + 1}. ${esc(a.question?.text || 'Question')}</b><br>Answer: ${answerText(
                  a
                )} ${mark}</p>`;
              })
              .join('')
          : '<span class="muted">No answers submitted yet.</span>') +
        '</div>';
      detail.appendChild(td);
      $('subBody').appendChild(detail);
      view.onclick = () => detail.classList.toggle('hide');
      del.onclick = async () => {
        if (confirm('Delete this candidate record?')) {
          await api('/api/admin/submissions/' + s._id, 'DELETE');
          loadSubs();
        }
      };
    });
  } catch (err) {
    $('subBody').innerHTML = `<tr><td colspan="6" class="bad">Failed to load results: ${esc(err.message)}</td></tr>`;
  }
}

/* ----- invite: generate password + email ----- */
$('inviteToggle').onclick = () => {
  $('invitePanel').classList.toggle('hide');
  loadInvites();
};

$('invSend').onclick = async () => {
  const email = $('invEmail').value.trim();
  const msg = $('invMsg');
  msg.className = '';
  msg.textContent = 'Sending...';
  $('invSend').disabled = true;
  try {
    const r = await api('/api/admin/invite', 'POST', { email });
    if (r.emailSent) {
      msg.className = 'ok';
      msg.textContent = 'Password emailed to ' + email;
    } else {
      msg.className = 'bad';
      msg.innerHTML =
        esc(r.note) + '<br>Generated Password: <b style="font-size:18px;color:#0b514b">' + esc(r.password) + '</b>';
    }
    $('invEmail').value = '';
    loadInvites();
  } catch (e) {
    msg.className = 'bad';
    msg.textContent = e.message;
  } finally {
    $('invSend').disabled = false;
  }
};

async function loadInvites() {
  try {
    const list = await api('/api/admin/invites');
    $('invBody').innerHTML = list.length
      ? ''
      : '<tr><td colspan="3" class="muted">No passwords sent yet.</td></tr>';
    list.forEach((i) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${esc(i.email)}</td><td>${fmtDate(i.createdAt)}</td><td><span class="tag">${esc(
        i.status
      )}</span></td>`;
      $('invBody').appendChild(tr);
    });
  } catch (err) {
    $('invBody').innerHTML = `<tr><td colspan="3" class="bad">Failed to load invites: ${esc(err.message)}</td></tr>`;
  }
}

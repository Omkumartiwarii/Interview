/**
 * Interview Platform - Administrator Dashboard Logic
 */

let KEY = sessionStorage.getItem('adminKey') || '';
const $ = (id) => document.getElementById(id);

// Admin-scoped API caller
async function adminApi(endpoint, method = 'GET', body = null) {
  return window.apiRequest(endpoint, {
    method,
    headers: {
      'x-admin-key': KEY,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
}

/* ==========================================================================
   1. AUTHENTICATION & LOGIN
   ========================================================================== */
async function login() {
  const errBox = $('loginErr');
  errBox.classList.add('hide');
  errBox.textContent = '';
  $('loginBtn').disabled = true;

  try {
    await adminApi('/api/admin/login', 'POST');
    sessionStorage.setItem('adminKey', KEY);

    $('login').classList.add('hide');
    $('app').classList.remove('hide');

    // Load initial dashboard data
    loadQuestions();
    loadSubs();
    loadInvites();
  } catch (err) {
    errBox.textContent = err.message;
    errBox.classList.remove('hide');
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

// Auto-login if key is stored in session
if (KEY) {
  $('pw').value = KEY;
  login();
}

/* ==========================================================================
   2. TABS NAVIGATION
   ========================================================================== */
document.querySelectorAll('.tabs button').forEach((btn) => {
  btn.onclick = () => {
    document.querySelectorAll('.tabs button').forEach((b) => b.classList.toggle('on', b === btn));
    $('tab-questions').classList.toggle('hide', btn.dataset.tab !== 'questions');
    $('tab-results').classList.toggle('hide', btn.dataset.tab !== 'results');
    if (btn.dataset.tab === 'results') {
      loadSubs();
    }
  };
});

/* ==========================================================================
   3. QUESTION BANK MANAGEMENT
   ========================================================================== */
function addOption(text = '') {
  const row = document.createElement('div');
  row.className = 'opt';
  row.innerHTML = `
    <input type="checkbox" class="ok-box" title="Check if this is correct answer">
    <input type="text" class="opt-text" placeholder="Option text">
    <button type="button" class="ghost">Remove</button>
  `;
  row.querySelector('.opt-text').value = text;
  row.querySelector('button').onclick = () => row.remove();
  $('optList').appendChild(row);
}

function syncQuestionType() {
  const t = $('qtype').value;
  $('optionsBox').classList.toggle('hide', !(t === 'mcq' || t === 'msq'));
  $('tfBox').classList.toggle('hide', t !== 'tf');
}

$('qtype').onchange = syncQuestionType;
$('addOpt').onclick = () => addOption();

// Default 4 empty options for MCQ
[1, 2, 3, 4].forEach(() => addOption());
syncQuestionType();

$('saveQ').onclick = async () => {
  const errBox = $('qErr');
  errBox.classList.add('hide');
  errBox.textContent = '';

  const type = $('qtype').value;
  const text = $('qtext').value.trim();
  if (!text) {
    errBox.textContent = 'Please enter question text.';
    errBox.classList.remove('hide');
    return;
  }

  const body = {
    text,
    type,
    section: Number($('qsec').value) || 1,
    marks: Number($('marks').value) || 1,
  };

  if (type === 'mcq' || type === 'msq') {
    const rows = [...document.querySelectorAll('#optList .opt')];
    body.options = rows.map((r) => r.querySelector('.opt-text').value.trim());

    if (body.options.some((o) => !o) || body.options.length < 2) {
      errBox.textContent = 'Please provide at least 2 non-empty options.';
      errBox.classList.remove('hide');
      return;
    }

    body.correct = rows
      .map((r, i) => (r.querySelector('.ok-box').checked ? String(i) : null))
      .filter((x) => x !== null);

    if (!body.correct.length) {
      errBox.textContent = 'Please tick at least one correct option checkbox.';
      errBox.classList.remove('hide');
      return;
    }
    if (type === 'mcq' && body.correct.length > 1) {
      errBox.textContent = 'Single-choice MCQ can only have one correct answer.';
      errBox.classList.remove('hide');
      return;
    }
  } else if (type === 'tf') {
    body.correct = [$('tfAns').value];
  }

  try {
    await adminApi('/api/admin/questions', 'POST', body);
    $('qtext').value = '';
    document.querySelectorAll('#optList .opt').forEach((r) => {
      r.querySelector('.opt-text').value = '';
      r.querySelector('.ok-box').checked = false;
    });
    loadQuestions();
  } catch (err) {
    errBox.textContent = err.message;
    errBox.classList.remove('hide');
  }
};

/* ==========================================================================
   4. UI HELPERS & FORMATTERS
   ========================================================================== */
const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])
  );

const TYPE_LABELS = {
  mcq: 'MCQ',
  msq: 'MSQ',
  tf: 'True/False',
  written: 'Written',
};

const fmtDate = (d) => (d ? new Date(d).toLocaleString() : '-');
const fmtDur = (s) => (s == null ? 'In progress' : `${Math.floor(s / 60)}m ${s % 60}s`);

/* ==========================================================================
   5. RENDER QUESTION LIST
   ========================================================================== */
async function loadQuestions() {
  const container = $('qList');
  try {
    const questions = await adminApi('/api/admin/questions');
    container.innerHTML = questions.length
      ? ''
      : '<p class="muted">No questions created yet. Add your first question above.</p>';

    questions.forEach((q) => {
      const div = document.createElement('div');
      div.className = 'q-item';

      let detail = '';
      if (q.options?.length) {
        detail =
          '<ul>' +
          q.options
            .map(
              (opt, idx) =>
                `<li>${esc(opt)}${
                  q.correct && q.correct.includes(String(idx))
                    ? ' <span class="ok">(correct)</span>'
                    : ''
                }</li>`
            )
            .join('') +
          '</ul>';
      }
      if (q.type === 'tf' && q.correct?.length) {
        detail = `<div class="muted">Correct answer: ${esc(q.correct[0])}</div>`;
      }

      div.innerHTML = `
        <div>
          <span class="tag">Section ${q.section || 1}</span>
          <span class="tag">${TYPE_LABELS[q.type] || q.type}</span>
          <span class="muted">${q.marks} mark(s)</span>
          <div style="font-weight:600;margin-top:6px;">${esc(q.text)}</div>
          ${detail}
        </div>
      `;

      const delBtn = document.createElement('button');
      delBtn.className = 'danger';
      delBtn.textContent = 'Delete';
      delBtn.onclick = async () => {
        if (confirm('Delete this question permanently?')) {
          await adminApi(`/api/admin/questions/${q._id}`, 'DELETE');
          loadQuestions();
        }
      };

      div.appendChild(delBtn);
      container.appendChild(div);
    });
  } catch (err) {
    container.innerHTML = `<p class="bad">Failed to load questions: ${esc(err.message)}</p>`;
  }
}

/* ==========================================================================
   6. RENDER CANDIDATE RESULTS
   ========================================================================== */
function formatCandidateAnswer(ans) {
  const q = ans.question;
  if (!q) return '(Question deleted)';
  if (q.type === 'written') return esc(ans.written) || '<i>No answer provided</i>';
  if (q.type === 'tf') return esc(ans.answer[0] || 'No answer');
  return (ans.answer || []).map((i) => esc(q.options[i])).join(', ') || '<i>No answer</i>';
}

function evaluateAnswer(ans) {
  const q = ans.question;
  if (!q || q.type === 'written') return null;
  return [...(ans.answer || [])].sort().join() === [...(q.correct || [])].sort().join();
}

async function loadSubs() {
  const tbody = $('subBody');
  const emptyLabel = $('emptySub');
  try {
    const subs = await adminApi('/api/admin/submissions');
    emptyLabel.classList.toggle('hide', subs.length > 0);
    tbody.innerHTML = '';

    subs.forEach((s) => {
      const loc = s.location || {};
      const place =
        loc.lat != null
          ? `<a href="https://www.google.com/maps?q=${loc.lat},${loc.lng}" target="_blank" rel="noopener">${esc(
              loc.place || `${loc.lat.toFixed(3)}, ${loc.lng.toFixed(3)}`
            )}</a>`
          : '<span class="muted">Not shared</span>';

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><b>${esc(s.name)}</b><div class="muted">${esc(s.email || '')}</div></td>
        <td>${fmtDate(s.firstAccessAt)}</td>
        <td>${fmtDur(s.durationSec)}</td>
        <td>${place}<div class="muted">IP: ${esc(loc.ip || '-')}</div></td>
        <td><b>${s.submittedAt ? `${s.score} / ${s.totalMarks}` : '-'}</b></td>
        <td></td>
      `;

      const actionCol = tr.lastElementChild;
      const viewBtn = document.createElement('button');
      viewBtn.className = 'ghost';
      viewBtn.textContent = 'View Answers';

      const delBtn = document.createElement('button');
      delBtn.className = 'danger';
      delBtn.textContent = 'Delete';
      delBtn.style.marginLeft = '6px';

      actionCol.append(viewBtn, delBtn);
      tbody.appendChild(tr);

      // Expandable answer details
      const detailRow = document.createElement('tr');
      detailRow.className = 'hide';
      const detailCol = document.createElement('td');
      detailCol.colSpan = 6;
      detailCol.innerHTML = `
        <div class="answers">
          ${
            s.answers && s.answers.length
              ? s.answers
                  .map((a, idx) => {
                    const isCorrect = evaluateAnswer(a);
                    const mark =
                      isCorrect === null
                        ? '<span class="muted">(needs manual review)</span>'
                        : isCorrect
                        ? '<span class="ok">Correct</span>'
                        : '<span class="bad">Wrong</span>';
                    return `
                      <div style="margin-bottom:12px;">
                        <b>Q${idx + 1}. ${esc(a.question?.text || 'Question')}</b><br>
                        Answer: ${formatCandidateAnswer(a)} ${mark}
                      </div>
                    `;
                  })
                  .join('')
              : '<span class="muted">No answers submitted yet.</span>'
          }
        </div>
      `;

      detailRow.appendChild(detailCol);
      tbody.appendChild(detailRow);

      viewBtn.onclick = () => detailRow.classList.toggle('hide');
      delBtn.onclick = async () => {
        if (confirm('Delete this candidate test submission?')) {
          await adminApi(`/api/admin/submissions/${s._id}`, 'DELETE');
          loadSubs();
        }
      };
    });
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="6" class="bad">Failed to load results: ${esc(err.message)}</td></tr>`;
  }
}

/* ==========================================================================
   7. CANDIDATE ACCESS INVITATIONS
   ========================================================================== */
$('inviteToggle').onclick = () => {
  $('invitePanel').classList.toggle('hide');
  loadInvites();
};

$('invSend').onclick = async () => {
  const emailInput = $('invEmail');
  const email = emailInput.value.trim();
  const msg = $('invMsg');

  msg.className = '';
  msg.textContent = 'Generating access key and sending email...';
  $('invSend').disabled = true;

  try {
    const res = await adminApi('/api/admin/invite', 'POST', { email });
    let emailSent = res.emailSent;

    // If Render backend could not deliver directly (due to Render Free Tier SMTP block),
    // automatically relay through Vercel's serverless function which has open SMTP ports 465/587!
    if (!emailSent && res.password) {
      msg.textContent = 'Dispatching email via Google Gmail SMTP on Vercel...';
      try {
        const relayResp = await fetch('/api/send-email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email,
            password: res.password,
            appUrl: window.location.origin,
          }),
        });
        const relayData = await relayResp.json();
        if (relayData.ok) {
          emailSent = true;
        }
      } catch (relayErr) {
        console.warn('Vercel mail relay notice:', relayErr);
      }
    }

    if (emailSent) {
      msg.className = 'ok';
      msg.style.backgroundColor = '#e8f5e9';
      msg.style.color = '#1b5e20';
      msg.style.border = '1px solid #c8e6c9';
      msg.style.padding = '12px';
      msg.style.borderRadius = '6px';
      msg.style.marginTop = '12px';
      msg.innerHTML = `
        <div style="font-weight:600;margin-bottom:4px;">✅ Email Sent Successfully!</div>
        <div>Password has been delivered from <b>multiworkwalarec@gmail.com</b> to <b>${esc(email)}</b>.</div>
        <div style="margin-top:6px;font-size:13px;color:#555;">Candidate Password: <b style="letter-spacing:1px;color:#0b514b">${esc(res.password)}</b></div>
      `;
    } else {
      msg.className = 'ok';
      msg.style.backgroundColor = '#fff8e1';
      msg.style.color = '#7a4100';
      msg.style.border = '1px solid #ffd54f';
      msg.style.padding = '12px';
      msg.style.borderRadius = '6px';
      msg.style.marginTop = '12px';
      msg.innerHTML = `
        <div style="font-weight:600;margin-bottom:6px;">🔑 Candidate Password Ready:</div>
        <div style="display:flex;align-items:center;gap:10px;margin:8px 0;">
          <span style="font-size:22px;font-weight:bold;letter-spacing:2px;color:#0b514b;background:#e6f4f1;padding:4px 10px;border-radius:4px;">${esc(res.password)}</span>
          <button type="button" class="ghost" style="padding:6px 12px;font-size:13px;" onclick="navigator.clipboard.writeText('${esc(res.password)}'); alert('Password copied to clipboard!');">📋 Copy</button>
        </div>
        <div style="font-size:12px;color:#666;line-height:1.4;">${esc(res.note)}</div>
      `;
    }
    emailInput.value = '';
    loadInvites();
  } catch (err) {
    msg.className = 'bad';
    msg.textContent = err.message;
  } finally {
    $('invSend').disabled = false;
  }
};

async function loadInvites() {
  const tbody = $('invBody');
  try {
    const list = await adminApi('/api/admin/invites');
    tbody.innerHTML = list.length
      ? ''
      : '<tr><td colspan="3" class="muted">No passwords sent yet.</td></tr>';

    list.forEach((inv) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${esc(inv.email)}</td>
        <td>${fmtDate(inv.createdAt)}</td>
        <td><span class="tag">${esc(inv.status)}</span></td>
      `;
      tbody.appendChild(tr);
    });
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="3" class="bad">Failed to load invites: ${esc(err.message)}</td></tr>`;
  }
}

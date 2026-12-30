// Bài đọc, mẫu câu, ghép câu, điểm XP và huy hiệu. Dùng chung hàm trong app.js.
const LEVEL_XP = 200;
const level = () => Math.floor(state.xp / LEVEL_XP) + 1;
const todayLog = () => state.log[day()] || { xp: 0 };
function act(kind, xp) { // ghi nhận một hoạt động trong ngày
  const t = { ...todayLog() };
  t[kind] = (t[kind] || 0) + 1;
  t.xp += xp;
  state.log[day()] = t;
  state.xp += xp;
  markToday();
  save();
}
function bestStreak() {
  let best = 0, run = 0, prev = null;
  for (const d of [...state.days].sort()) {
    const next = prev && new Date(prev + 'T12:00');
    if (next) next.setDate(next.getDate() + 1);
    run = next && iso(next) === d ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  return best;
}

const ring = (value, max) => {
  const p = Math.min(value / max, 1), c = 2 * Math.PI * 34;
  return `<svg class="ring" viewBox="0 0 80 80" role="img" aria-label="${value} trên ${max} XP"><circle cx="40" cy="40" r="34"/>
    <circle class="fill" cx="40" cy="40" r="34" stroke-dasharray="${c * p} ${c}" ${p ? '' : 'visibility="hidden"'}/>
    <text x="40" y="39">${value}</text><text x="40" y="54" class="small">/${max} XP</text></svg>`;
};

const BADGES = [
  ['flag', 'Khởi động', 'Xong bài học đầu tiên', () => [Object.keys(state.done).length, 1]],
  ['flame', '3 ngày liền', 'Học 3 ngày liên tiếp', () => [bestStreak(), 3]],
  ['flame', '7 ngày liền', 'Học 7 ngày liên tiếp', () => [bestStreak(), 7]],
  ['flame', '30 ngày liền', 'Học 30 ngày liên tiếp', () => [bestStreak(), 30]],
  ['words', '50 từ', 'Học 50 từ', () => [Object.keys(state.srs).length, 50]],
  ['words', '200 từ', 'Học 200 từ', () => [Object.keys(state.srs).length, 200]],
  ['read', 'Độc giả', 'Đọc 5 bài song ngữ', () => [Object.keys(state.read).length, 5]],
  ['read', 'Mọt sách', 'Đọc hết các bài', () => [Object.keys(state.read).length, READINGS.length]],
  ['phrases', 'Nói tự tin', 'Luyện đủ mọi tình huống', () => [Object.keys(state.phr).length, PHRASES.length]],
  ['cards', 'Tay lật thẻ', 'Lật 100 flashcard', () => [state.cards, 100]],
  ['bolt', 'Tia chớp', 'Ghép cặp trong 20 giây', () => [state.best && state.best <= 20 ? 1 : 0, 1]],
  ['ear', 'Tai thính', 'Xong 5 lượt nghe chép', () => [state.dict, 5]],
];
const earned = () => BADGES.filter(b => { const [v, m] = b[3](); return v >= m; }).map(b => b[1]);

function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = document.createElement('div');
  box.className = 'confetti';
  box.innerHTML = Array.from({ length: 40 }, (_, i) =>
    `<i style="left:${Math.random() * 100}%;background:${['#0f5e4c', '#f0b429', '#7fc8b1', '#d9643a'][i % 4]};animation-delay:${Math.random() * .5}s"></i>`).join('');
  document.body.append(box);
  setTimeout(() => box.remove(), 3200);
}
// Màn kết thúc chung: thực hiện reward() rồi báo XP, lên cấp, huy hiệu mới
function celebrate(title, note, reward, backLabel, back) {
  const lv = level(), had = earned(), xp = state.xp;
  reward();
  const fresh = earned().filter(b => !had.includes(b));
  render(`<div class="card center">${mascot('wow')}<h1>${title}</h1>
      <p class="xp">+${state.xp - xp} XP</p><p>${note}</p>
      ${level() > lv ? `<p class="new">Lên cấp ${level()}!</p>` : ''}
      ${fresh.map(b => `<p class="new">Huy hiệu mới: ${b}</p>`).join('')}
      ${ring(todayLog().xp, state.goal)}
      <p class="muted">${todayLog().xp >= state.goal ? 'Đã đạt mục tiêu hôm nay!' : `Còn ${state.goal - todayLog().xp} XP nữa là đạt mục tiêu hôm nay`}</p></div>
    <button class="primary" id="ok">${backLabel}</button>`);
  $('ok').onclick = back;
  confetti();
}

// ---- Ghép câu ----
const tokens = s => s.replace(/[.!?]+$/, '').split(/\s+/);
function buildTask(head, en, vi, answer) {
  const right = tokens(en), picked = [];
  let pool = shuffle(right.map((w, i) => i));
  if (right.length > 1 && pool.every((v, i) => v === i)) pool.reverse();
  render(`${head}<p class="muted">Ghép thành câu tiếng Anh:</p><h2 id="src">${esc(vi)}</h2>
    <div class="slots" id="slots"></div><div class="chips" id="chips"></div>
    <button class="primary" id="check">Kiểm tra</button><div id="fb"></div>`);
  let locked = false;
  const draw = () => {
    const chip = (i, on) => `<button class="chip" data-i="${i}" ${on ? 'disabled' : ''}>${esc(right[i])}</button>`;
    $('slots').innerHTML = picked.map(i => chip(i, locked)).join('') || '<span class="muted">Chạm vào từ bên dưới</span>';
    $('chips').innerHTML = pool.map(i => chip(i, locked || picked.includes(i))).join('');
    $('check').disabled = picked.length !== right.length;
  };
  $('chips').onclick = e => { const b = e.target.closest('.chip'); if (b && !b.disabled) { picked.push(+b.dataset.i); draw(); } };
  $('slots').onclick = e => { const b = e.target.closest('.chip'); if (b && !b.disabled) { picked.splice(picked.indexOf(+b.dataset.i), 1); draw(); } };
  $('check').onclick = () => {
    locked = true; draw(); $('check').hidden = true;
    answer(picked.map(i => right[i]).join(' ') === right.join(' ')); // so theo chữ để hai từ giống nhau đổi chỗ vẫn đúng
  };
  draw();
}

// ---- Mẫu câu ----
const plain = s => s.replace(/[[\]]/g, '');
const phrase = s => { const [en, vi] = s.split('|'); return { en: plain(en), vi, html: esc(en).replace('[', '<mark>').replace(']', '</mark>') }; };
let phraseList; // tạo khi cần, vì esc() nằm trong app.js nạp sau
const allPhrases = () => phraseList = phraseList || PHRASES.flatMap(p => p.s.map(phrase));
function phraseOfDay() {
  const d = new Date();
  const all = allPhrases();
  return all[Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5) * 37 % all.length];
}
function phrases() {
  render(`${backBtn('practice', 'Luyện tập')}<h1>Mẫu câu hay gặp</h1><p class="muted">${allPhrases().length} câu theo ${PHRASES.length} tình huống đi làm</p>
    <div class="card rows">${PHRASES.map((p, i) => `<button class="row ${state.phr[i] ? 'done' : ''}" data-i="${i}"><span class="grow"><b>${esc(p.t)}</b><small class="en">${esc(plain(p.s[0].split('|')[0]))}</small></span>
      ${state.phr[i] ? `<span class="tick">${icon('check')}</span>` : icon('next')}</button>`).join('')}</div>`);
  view.querySelectorAll('.row').forEach(b => b.onclick = () => phraseGroup(+b.dataset.i));
}
function phraseGroup(i) {
  const list = PHRASES[i].s.map(phrase);
  render(`${backBtn('phrases', 'Mẫu câu')}<h1>${esc(PHRASES[i].t)}</h1><p class="muted">Phần tô màu là cụm nên thuộc lòng.</p>
    <div class="entries">${list.map(p => `<div class="phrase head"><div><p class="en">${p.html}</p><p class="muted">${esc(p.vi)}</p></div>${say(p.en)}</div>`).join('')}</div>
    <button class="primary" id="drill">Luyện ghép câu</button>`);
  $('drill').onclick = () => drill(i, list);
}
function drill(i, list) {
  const queue = shuffle(list).slice(0, 6), total = queue.length;
  let ok = 0;
  const step = () => {
    if (!queue.length) return celebrate('Luyện xong!', esc(PHRASES[i].t), () => {
      const first = !state.phr[i];
      state.phr[i] = state.phr[i] || day();
      act('phrase', first ? 20 : 10);
    }, 'Về mẫu câu', () => tab('phrases'));
    const p = queue[0];
    buildTask(qhead(ok, total, 'phrases'), p.en, p.vi, right => {
      queue.shift();
      if (right) ok++; else queue.push(p);
      feedback(right, p.en, p.vi, step);
    });
  };
  step();
}

// ---- Bài đọc ----
function reads() {
  const n = Object.keys(state.read).length, k = nextRead(), f = READINGS[k];
  const count = r => r.s.reduce((c, x) => c + x.split('|')[0].split(' ').length, 0);
  render(`<h1>Đọc song ngữ</h1>
    <button class="hero feature" id="feat"><p class="label">${n < READINGS.length ? 'Bài tiếp theo' : 'Đọc lại'} · ${f.lv}</p><h2 class="en">${esc(f.t)}</h2>
      <p class="en lead-in">${esc(f.s[0].split('|')[0])}</p><span class="go">Đọc bài này${icon('next')}</span></button>
    <div class="sum"><p><b>${n}</b> trên ${READINGS.length} bài đã đọc</p>${bar(n, READINGS.length)}</div>
    ${['Dễ', 'Vừa', 'Khó'].map(lv => `<h2 class="track">${lv}</h2><div class="card rows">` + READINGS.map((r, i) => r.lv !== lv ? '' :
      `<button class="row ${state.read[i] ? 'done' : ''}" data-i="${i}"><span class="grow"><b class="en">${esc(r.t)}</b><small>${esc(r.vi)}</small></span>
        ${state.read[i] ? `<span class="tick">${icon('check')}</span>` : `<small class="cnt">${count(r)} từ</small>`}</button>`).join('') + '</div>').join('')}`);
  $('feat').onclick = () => reading(k);
  view.querySelectorAll('.row').forEach(b => b.onclick = () => reading(+b.dataset.i));
}
const nextRead = () => { const i = READINGS.findIndex((_, k) => !state.read[k]); return i < 0 ? Math.floor(Math.random() * READINGS.length) : i; };

// Gạch chân thuật ngữ Data Engineer có trong sổ từ để chạm tra nghĩa
let glossRe;
function gloss(text) {
  glossRe = glossRe || new RegExp('\\b(' + DATA_LESSONS.flatMap(l => l.w.map(s => s.split('|')[0])).sort((a, b) => b.length - a.length).join('|') + ')(s|es)?\\b', 'gi');
  return esc(text).replace(glossRe, (m, w) => {
    const hit = ALL.find(x => x.en.toLowerCase() === w.toLowerCase());
    return `<span class="gl" role="button" data-w="${esc(hit.en)}">${m}</span>`;
  });
}
function lookup(w) {
  document.querySelector('.toast')?.remove();
  const t = document.createElement('div');
  t.className = 'toast head';
  t.innerHTML = `<p><b class="en lg">${esc(w.en)}</b> <span class="ipa">${esc(w.ipa)}</span><br>${esc(w.vi)}</p>${say(w.en)}`;
  document.body.append(t);
}
document.addEventListener('click', e => { if (!e.target.closest('.gl, .toast')) document.querySelector('.toast')?.remove(); });

function reading(i) {
  const r = READINGS[i], s = r.s.map(x => x.split('|'));
  render(`${backBtn('read', 'Bài đọc')}<header class="banner"><p>${r.lv}</p><h1 class="en">${esc(r.t)}</h1><p>${esc(r.vi)}</p></header>
    <div class="seg"><button id="both">Song ngữ</button><button id="only">Chỉ tiếng Anh</button></div>
    <button class="opt playall" id="play"></button>
    <div class="text" id="text">${s.map(([en, vi], k) => `<div class="sen" data-k="${k}"><div class="head"><p class="en">${gloss(en)}</p>${say(en)}</div><p class="vi">${esc(vi)}</p></div>`).join('')}</div>
    <p class="muted">Chạm từ gạch chân để xem nghĩa. Ở chế độ chỉ tiếng Anh, chạm câu để hiện bản dịch.</p>
    <button class="primary" id="ask">Trả lời câu hỏi</button>`);
  const rows = [...view.querySelectorAll('.sen')];
  const mode = only => {
    state.onlyEn = only; save();
    $('text').classList.toggle('only', only);
    $('only').classList.toggle('on', only); $('both').classList.toggle('on', !only);
  };
  $('only').onclick = () => mode(true);
  $('both').onclick = () => mode(false);
  mode(!!state.onlyEn);
  let playing = false;
  const label = () => { if ($('play')) $('play').innerHTML = playing ? 'Dừng' : `${icon('sound')} Nghe cả bài`; };
  const mark = k => rows.forEach((x, j) => x.classList.toggle('now', j === k));
  const play = k => {
    playing = k < s.length;
    mark(playing ? k : -1); label();
    if (!playing) return;
    rows[k].scrollIntoView({ block: 'center', behavior: 'smooth' });
    speak(s[k][0], () => play(k + 1));
  };
  $('play').onclick = () => { if (playing) { stopSpeech(); play(s.length); } else play(0); };
  $('text').onclick = e => {
    const g = e.target.closest('.gl');
    if (g) return lookup(BY_EN.get(g.dataset.w));
    if (e.target.closest('.say')) { playing = false; mark(-1); label(); return; }
    e.target.closest('.sen')?.classList.toggle('open');
  };
  label();
  $('ask').onclick = () => questions(i);
}
function questions(i) {
  const r = READINGS[i], queue = [...r.q], total = queue.length;
  let ok = 0;
  const step = () => {
    if (!queue.length) return celebrate('Đọc xong!', esc(r.t), () => {
      const first = !state.read[i];
      state.read[i] = state.read[i] || day();
      act('read', first ? 30 : 10);
    }, 'Về bài đọc', () => tab('read'));
    const q = queue[0];
    choice(`${qhead(ok, total, 'read')}<p class="muted">Theo bài đọc:</p><h2 class="en">${esc(q[0])}</h2>`, q.slice(1), q[1], right => {
      queue.shift();
      if (right) ok++; else queue.push(q);
      feedback(right, q[1], '', step);
    });
  };
  step();
}

// ---- Cá nhân ----
function me() {
  const into = state.xp % LEVEL_XP;
  render(`<h1>Cá nhân</h1>
    <div class="hero level"><span class="big-no en">${level()}</span><div class="grow"><p class="label">Cấp độ</p><h1>Cấp ${level()}</h1><progress value="${into}" max="${LEVEL_XP}"></progress>
      <p class="label">${LEVEL_XP - into} XP nữa lên cấp ${level() + 1}</p></div></div>
    <div class="stats"><div><b>${state.xp}</b><span>tổng XP</span></div><div><b>${bestStreak()}</b><span>chuỗi dài nhất</span></div><div><b>${Object.keys(state.srs).length}</b><span>từ đã học</span></div></div>
    <div class="card rows"><button class="row" id="w"><span class="tick">${icon('words')}</span><span class="grow"><b>Sổ từ</b></span>${icon('next')}</button>
    <button class="row" id="s"><span class="tick">${icon('settings')}</span><span class="grow"><b>Cài đặt và sao lưu</b></span>${icon('next')}</button></div>
    <h2 class="track">Huy hiệu ${earned().length}/${BADGES.length}</h2>
    <div class="badges">${BADGES.map(([ic, name, how, f]) => { const [v, m] = f(); return `<div class="${v >= m ? 'got' : ''}"><span class="seal">${icon(ic)}</span><b>${name}</b><small class="muted">${v >= m ? how : `${v}/${m}`}</small></div>`; }).join('')}</div>`);
  $('w').onclick = () => tab('words');
  $('s').onclick = () => tab('settings');
}

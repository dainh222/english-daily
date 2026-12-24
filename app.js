const KEY = 'english-daily-v1';
const GAPS = [1, 2, 4, 7, 15, 30]; // số ngày chờ ôn lại theo từng cấp
const $ = id => document.getElementById(id);
const view = $('view');

const PATHS = {
  home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h5v-6h4v6h5V10"/>',
  list: '<path d="M12 6c-2-1.5-5-2-9-1.5v14c4-.5 7 0 9 1.5 2-1.5 5-2 9-1.5v-14C17 4 14 4.500 12 6z"/><path d="M12 6v14"/>',
  words: '<path d="M6 3h12v18l-6-4-6 4z"/>',
  settings: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  sound: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.500 9a4 4 0 010 6M19 6.500a8 8 0 010 11"/>',
  flame: '<path d="M12 3c1 4 6 6 6 11a6 6 0 01-12 0c0-3 2-4 2-6 2 1 3 2 3 4 1-2 2-5 1-9z"/>',
  check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>',
  next: '<path d="M9 5l7 7-7 7"/>',
};
const icon = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${PATHS[n]}</svg>`;
const bar = (value, max) => `<progress value="${value}" max="${max}"></progress>`;

// id giữ nguyên khi đổi thứ tự hiển thị; bài giao tiếp dùng id số như bản cũ
const TRACKS = [['Data Engineer', DATA_LESSONS, i => 'de' + i], ['Giao tiếp chung', LESSONS, i => i]];
const COURSE = TRACKS.flatMap(([track, lessons, id]) => lessons.map((l, i) => ({ ...l, track, no: i + 1, id: id(i) })));
const WORDS = COURSE.map(l => l.w.map(s => {
  const [en, ipa, vi, ex, exVi] = s.split('|');
  return { en, ipa, vi, ex, exVi };
}));
const ALL = WORDS.flat();
const BY_EN = new Map(ALL.map(w => [w.en, w]));

const blank = () => ({ done: {}, srs: {}, days: [], rate: 0.9 });
let state = load();
function load() {
  try { return { ...blank(), ...JSON.parse(localStorage.getItem(KEY)) }; }
  catch { return blank(); }
}
function save() { localStorage.setItem(KEY, JSON.stringify(state)); }

const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const day = (offset = 0) => { const d = new Date(); d.setDate(d.getDate() + offset); return iso(d); };
function markToday() { if (!state.days.includes(day())) state.days.push(day()); }
function streak() {
  const set = new Set(state.days);
  let i = set.has(day()) ? 0 : -1, n = 0;
  while (set.has(day(i - n))) n++;
  return n;
}
const due = () => Object.keys(state.srs).filter(k => state.srs[k].due <= day() && BY_EN.has(k));

const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function speak(text) {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-US';
  u.rate = state.rate;
  const voices = speechSynthesis.getVoices().filter(v => v.lang.replace('_', '-') === 'en-US');
  const local = voices.find(v => v.name === 'Samantha') || voices.find(v => v.localService);
  if (local) u.voice = local;
  speechSynthesis.speak(u);
}
const say = text => `<button class="say" data-say="${esc(text)}" aria-label="Nghe">${icon('sound')}</button>`;
document.addEventListener('click', e => {
  const b = e.target.closest('[data-say]');
  if (b) speak(b.dataset.say);
});

function render(html) {
  view.innerHTML = html;
  view.classList.remove('enter'); void view.offsetWidth; view.classList.add('enter');
  window.scrollTo(0, 0);
}
function tab(name) {
  document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.dataset.tab === name));
  ({ home, list, words, settings })[name]();
}
document.querySelectorAll('nav button').forEach(b => {
  b.insertAdjacentHTML('afterbegin', icon(b.dataset.tab));
  b.onclick = () => tab(b.dataset.tab);
});

const nextLesson = () => COURSE.findIndex(l => !state.done[l.id]);

function week() {
  const offsetToMonday = (new Date().getDay() + 6) % 7;
  return ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((label, k) => {
    const done = state.days.includes(day(k - offsetToMonday));
    return `<div class="${done ? 'done' : ''} ${k === offsetToMonday ? 'now' : ''}"><span>${label}</span><i>${done ? icon('check') : ''}</i></div>`;
  }).join('');
}

function home() {
  const n = nextLesson(), d = due().length, today = Object.values(state.done).includes(day());
  const count = Object.keys(state.done).length, h = new Date().getHours();
  render(`
    <header class="top">
      <div><p class="muted">${h < 11 ? 'Chào buổi sáng' : h < 18 ? 'Chào buổi chiều' : 'Chào buổi tối'}</p><h1>Học tiếng Anh mỗi ngày</h1></div>
      <span class="streak" aria-label="Chuỗi ngày học">${icon('flame')}${streak()}</span>
    </header>
    <div class="card week">${week()}</div>
    <div class="card hero">
      ${n < 0 ? '<h2>Bạn đã học hết ' + COURSE.length + ' bài</h2><p>Tiếp tục ôn tập để nhớ lâu.</p>' : `
      <p class="label">${today ? 'Hôm nay đã học. Muốn học thêm?' : 'Bài hôm nay'} · ${COURSE[n].track}</p>
      <h2>Bài ${COURSE[n].no}: ${esc(COURSE[n].t)}</h2>
      <p class="label">${WORDS[n].length} từ mới · 1 mẫu câu</p>
      <button class="primary" id="go">${today ? 'Học bài tiếp' : 'Bắt đầu'}</button>`}
    </div>
    <div class="card">
      <div class="head"><h2>Ôn tập</h2>${d ? `<span class="badge">${d}</span>` : ''}</div>
      <p class="muted">${d ? `${d} từ đến hạn ôn` : 'Chưa có từ nào đến hạn. Quay lại vào ngày mai.'}</p>
      ${d ? '<button class="primary" id="rev">Ôn ngay</button>' : ''}
    </div>
    <div class="card">
      <div class="head"><h2>Tiến độ</h2><span class="muted">${count}/${COURSE.length} bài</span></div>
      ${bar(count, COURSE.length)}
      <p class="muted">${Object.keys(state.srs).length} từ đã học</p>
    </div>`);
  if ($('go')) $('go').onclick = () => lesson(n);
  if ($('rev')) $('rev').onclick = () => review(shuffle(due()).slice(0, 20));
}

function list() {
  const count = Object.keys(state.done).length, n = nextLesson();
  render(`<h1>Tất cả bài học</h1><p class="muted">${count}/${COURSE.length} bài đã xong</p>${bar(count, COURSE.length)}
    ${COURSE.map((l, i) => `${l.no === 1 ? `<h2 class="track">${l.track}</h2>` : ''}<button class="row ${state.done[l.id] ? 'done' : ''} ${i === n ? 'now' : ''}" data-i="${i}">
      <span class="num">${state.done[l.id] ? icon('check') : l.no}</span><span class="grow">${esc(l.t)}</span>${icon('next')}</button>`).join('')}`);
  view.querySelectorAll('.row').forEach(b => b.onclick = () => lesson(+b.dataset.i));
}

function lesson(i) {
  const l = COURSE[i], [pat, mean, ...ex] = l.p;
  render(`
    <p class="muted">${l.track}</p><h1>Bài ${l.no}: ${esc(l.t)}</h1>
    <p class="muted">Nghe, đọc to theo, rồi làm bài kiểm tra.</p>
    ${WORDS[i].map(w => `
      <div class="card word">
        <div class="head"><h2>${esc(w.en)}</h2>${say(w.en)}</div>
        <p class="muted">${esc(w.ipa)}</p>
        <p><b>${esc(w.vi)}</b></p>
        <div class="head"><p>${esc(w.ex)}<br><span class="muted">${esc(w.exVi)}</span></p>${say(w.ex)}</div>
      </div>`).join('')}
    <div class="card">
      <p class="muted">Mẫu câu hôm nay</p>
      <h2>${esc(pat)}</h2><p>${esc(mean)}</p>
      ${ex.map(s => `<div class="head"><p>${esc(s)}</p>${say(s)}</div>`).join('')}
    </div>
    <button class="primary" id="quiz">Làm bài kiểm tra</button>`);
  $('quiz').onclick = () => quiz(i);
}

function quiz(i) {
  const words = WORDS[i];
  const queue = [
    ...shuffle(words).map(w => ({ type: 'meaning', w })),
    ...shuffle(words).slice(0, 4).map(w => ({ type: 'listen', w })),
    ...shuffle(words).slice(0, 4).map(w => ({ type: 'type', w })),
  ];
  const total = queue.length;
  let ok = 0;
  const step = () => {
    if (!queue.length) return finish(i);
    const { type, w } = queue[0];
    const progress = bar(ok, total);
    const answer = right => {
      const item = queue.shift();
      if (right) ok++; else queue.push(item); // sai thì hỏi lại cuối lượt
      $('fb').innerHTML = `<div class="card ${right ? 'good' : 'bad'}">
        <p>${right ? 'Đúng rồi!' : 'Chưa đúng'}</p>
        <div class="head"><p><b>${esc(w.en)}</b> — ${esc(w.vi)}</p>${say(w.en)}</div></div>
        <button class="primary" id="next">Tiếp tục</button>`;
      $('next').onclick = step;
      $('next').scrollIntoView({ block: 'nearest' });
    };
    if (type === 'type') {
      render(`${progress}<p class="muted">Gõ từ tiếng Anh có nghĩa:</p><h2>${esc(w.vi)}</h2>
        <form id="f"><input id="in" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" placeholder="Gõ ở đây">
        <button class="primary">Kiểm tra</button></form><div id="fb"></div>`);
      $('f').onsubmit = e => {
        e.preventDefault();
        const v = $('in').value.trim().toLowerCase().replace(/\s+/g, ' ');
        if (!v || $('in').disabled) return;
        $('in').disabled = true;
        $('f').querySelector('button').hidden = true;
        answer(v === w.en.toLowerCase());
      };
      return;
    }
    const opts = shuffle([w, ...shuffle(words.filter(x => x !== w)).slice(0, 3)]);
    const listen = type === 'listen';
    render(`${progress}<p class="muted">${listen ? 'Nghe và chọn từ đúng' : 'Từ này nghĩa là gì?'}</p>
      ${listen ? `<button class="big" data-say="${esc(w.en)}" aria-label="Nghe">${icon('sound')}</button>` : `<div class="head"><h2>${esc(w.en)}</h2>${say(w.en)}</div>`}
      ${opts.map((o, k) => `<button class="opt" data-k="${k}">${esc(listen ? o.en : o.vi)}</button>`).join('')}<div id="fb"></div>`);
    if (listen) speak(w.en);
    view.querySelectorAll('.opt').forEach(b => b.onclick = () => {
      view.querySelectorAll('.opt').forEach((x, k) => { x.disabled = true; if (opts[k] === w) x.classList.add('good'); });
      if (opts[+b.dataset.k] !== w) b.classList.add('bad');
      answer(opts[+b.dataset.k] === w);
    });
  };
  step();
}

function finish(i) {
  const id = COURSE[i].id;
  state.done[id] = state.done[id] || day();
  WORDS[i].forEach(w => { state.srs[w.en] = state.srs[w.en] || { box: 0, due: day(GAPS[0]) }; });
  markToday(); save();
  render(`<div class="card center"><div class="medal">${icon('check')}</div><h1>Xong bài ${COURSE[i].no}</h1><p>Chuỗi học: ${streak()} ngày</p>
    <p class="muted">8 từ này sẽ quay lại trong mục Ôn tập từ ngày mai.</p></div><button class="primary" id="ok">Về trang chính</button>`);
  $('ok').onclick = () => tab('home');
}

function review(keys) {
  const queue = [...keys];
  const missed = new Set();
  const step = () => {
    if (!queue.length) {
      render(`<div class="card center"><div class="medal">${icon('check')}</div><h1>Ôn xong</h1><p>${keys.length} từ, quên ${missed.size}.</p></div><button class="primary" id="ok">Về trang chính</button>`);
      $('ok').onclick = () => tab('home');
      return;
    }
    const k = queue[0], w = BY_EN.get(k);
    render(`<p class="muted">Còn ${queue.length} từ. Bạn nhớ nghĩa không?</p>
      <div class="card center"><h1>${esc(w.en)}</h1><p class="muted">${esc(w.ipa)}</p>${say(w.en)}
      <div id="back" hidden><p><b>${esc(w.vi)}</b></p><p>${esc(w.ex)}<br><span class="muted">${esc(w.exVi)}</span></p></div></div>
      <button class="primary" id="show">Xem nghĩa</button>
      <div class="two" id="grade" hidden><button class="opt bad" id="no">Quên</button><button class="opt good" id="yes">Nhớ</button></div>`);
    $('show').onclick = () => { $('back').hidden = false; $('grade').hidden = false; $('show').hidden = true; };
    const grade = right => {
      queue.shift();
      if (right) {
        // từ vừa quên thì giữ cấp 0, không tăng cấp ngay trong lượt này
        const box = missed.has(k) ? 0 : Math.min(state.srs[k].box + 1, GAPS.length - 1);
        state.srs[k] = { box, due: day(GAPS[box]) };
      } else {
        missed.add(k);
        state.srs[k] = { box: 0, due: day() };
        queue.push(k);
      }
      markToday(); save(); step();
    };
    $('yes').onclick = () => grade(true);
    $('no').onclick = () => grade(false);
  };
  step();
}

function words() {
  const learned = ALL.filter(w => state.srs[w.en]);
  render(`<h1>Sổ từ (${learned.length})</h1>
    ${learned.length ? '<input id="q" placeholder="Tìm từ tiếng Anh hoặc tiếng Việt"><div id="res"></div>' : '<p class="muted">Học xong một bài để thấy từ ở đây.</p>'}`);
  if (!learned.length) return;
  const show = () => {
    const q = $('q').value.trim().toLowerCase();
    $('res').innerHTML = learned.filter(w => (w.en + ' ' + w.vi).toLowerCase().includes(q)).map(w =>
      `<div class="card head"><p><b>${esc(w.en)}</b> <span class="muted">${esc(w.ipa)}</span><br>${esc(w.vi)}</p>${say(w.en)}</div>`).join('');
  };
  $('q').oninput = show;
  show();
}

function settings() {
  render(`<h1>Cài đặt</h1>
    <div class="card"><h2>Tốc độ đọc: <span id="rv">${state.rate}</span></h2>
      <input type="range" id="rate" min="0.5" max="1.2" step="0.1" value="${state.rate}">
      <button class="opt" data-say="Practice makes perfect.">Nghe thử</button></div>
    <div class="card"><h2>Sao lưu tiến độ</h2>
      <p class="muted">Dữ liệu chỉ nằm trên máy này. Thỉnh thoảng hãy sao lưu.</p>
      <textarea id="data" rows="4" placeholder="Dán bản sao lưu vào đây để khôi phục"></textarea>
      <div class="two"><button class="opt" id="exp">Sao chép</button><button class="opt" id="imp">Khôi phục</button></div></div>
    <div class="card"><h2>Cài lên iPhone</h2><p>Mở trang này bằng Safari → nút Chia sẻ → <b>Thêm vào MH chính</b>. Mở app từ biểu tượng khi còn mạng một lần, sau đó dùng offline được.</p></div>`);
  $('rate').oninput = e => { state.rate = +e.target.value; $('rv').textContent = state.rate; save(); };
  $('exp').onclick = () => {
    $('data').value = JSON.stringify(state);
    $('data').select();
    navigator.clipboard?.writeText($('data').value).then(() => alert('Đã sao chép. Dán vào Ghi chú để giữ.'), () => alert('Hãy tự sao chép đoạn chữ trong ô.'));
  };
  $('imp').onclick = () => {
    try {
      const d = JSON.parse($('data').value);
      if (!d.done || !d.srs || !Array.isArray(d.days)) throw new Error();
      if (!confirm('Ghi đè tiến độ hiện tại?')) return;
      state = { ...blank(), ...d }; save(); tab('home');
    } catch { alert('Bản sao lưu không hợp lệ.'); }
  };
}

tab('home');
navigator.storage?.persist?.();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');

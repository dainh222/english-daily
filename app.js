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
  read: '<path d="M6 3h9l4 4v14H6z"/><path d="M9 11h7M9 15h7"/>',
  phrases: '<path d="M4 5h16v11H11l-5 4v-4H4z"/><path d="M8 9h8M8 12h5"/>',
  me: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>',
  flag: '<path d="M6 21V4h11l-2 4 2 4H6"/>',
  practice: '<path d="M4 9v6M8 6v12M16 6v12M20 9v6M8 12h8"/>',
  cards: '<rect x="4" y="7" width="12" height="14" rx="2"/><path d="M9 3h9a2 2 0 012 2v12"/>',
  link: '<path d="M10 14a4 4 0 006 0l3-3a4 4 0 00-6-6l-1 1M14 10a4 4 0 00-6 0l-3 3a4 4 0 006 6l1-1"/>',
  ear: '<path d="M4 14v-2a8 8 0 0116 0v2"/><rect x="3" y="14" width="4" height="6" rx="1.500"/><rect x="17" y="14" width="4" height="6" rx="1.500"/>',
  star: '<path d="M12 3.500l2.600 5.400 5.900.800-4.300 4.100 1.100 5.900-5.300-2.900-5.300 2.900 1.100-5.900L3.500 9.700l5.900-.800z"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  bolt: '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>',
  clock: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>',
  db: '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v12c0 1.700 3 3 7 3s7-1.300 7-3V6M5 12c0 1.700 3 3 7 3s7-1.300 7-3"/>',
  server: '<rect x="4" y="4" width="16" height="7" rx="2"/><rect x="4" y="13" width="16" height="7" rx="2"/><path d="M8 7.500h.01M8 16.500h.01"/>',
  wrench: '<path d="M20 7a5 5 0 01-7 5l-6 7a2 2 0 01-3-3l7-6a5 5 0 016-6l-3 3 2 2z"/>',
  work: '<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M9 8V5h6v3M3 13h18"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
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

const blank = () => ({ done: {}, srs: {}, days: [], rate: 0.9, xp: 0, goal: 60, log: {}, read: {}, phr: {}, star: {}, miss: {}, cards: 0, dict: 0, best: 0 });
// Bản lưu cũ chưa có XP thì tính bù theo số bài đã xong
const complete = d => ({ ...blank(), xp: 50 * Object.keys(d?.done || {}).length, ...d });
let state = load();
function load() {
  try { return complete(JSON.parse(localStorage.getItem(KEY))); }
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

let utter; // giữ tham chiếu để iOS không hủy sự kiện onend
function stopSpeech() {
  if (utter) utter.onend = null;
  utter = null;
  if ('speechSynthesis' in window) speechSynthesis.cancel();
}
function speak(text, done) {
  if (!('speechSynthesis' in window)) return;
  stopSpeech();
  const u = utter = new SpeechSynthesisUtterance(text);
  u.lang = 'en-US';
  u.rate = state.rate;
  if (done) u.onend = done;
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

const backBtn = (to, label) => `<button class="back" data-to="${to}">${icon('back')}${label}</button>`;
document.addEventListener('click', e => { const b = e.target.closest('[data-to]'); if (b) tab(b.dataset.to); });

function render(html) {
  stopSpeech();
  view.innerHTML = html;
  view.classList.remove('enter'); void view.offsetWidth; view.classList.add('enter');
  document.body.classList.toggle('focus', !!view.querySelector('.qhead'));
  window.scrollTo(0, 0);
}
function tab(name) {
  document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.dataset.tab === ({ words: 'me', settings: 'me', phrases: 'practice' }[name] || name)));
  ({ home, list, read: reads, practice, phrases, me, words, settings })[name]();
}
document.querySelectorAll('nav button').forEach(b => {
  b.insertAdjacentHTML('afterbegin', icon(b.dataset.tab));
  b.onclick = () => tab(b.dataset.tab);
});

const nextLesson = () => COURSE.findIndex(l => !state.done[l.id]);

// Biểu đồ XP 7 ngày trong tuần
function week() {
  const offsetToMonday = (new Date().getDay() + 6) % 7;
  return `<div class="week">${['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((label, k) => {
    const d = day(k - offsetToMonday), xp = state.log[d]?.xp || 0, done = state.days.includes(d);
    const h = done ? Math.max(18, Math.min(100, xp / state.goal * 100)) : 0;
    return `<div class="${k === offsetToMonday ? 'today' : ''}" aria-label="${label}: ${xp} XP"><i><b class="${xp >= state.goal ? 'full' : ''}" style="height:${h}%"></b></i><span>${label}</span></div>`;
  }).join('')}</div>`;
}

function home() {
  const n = nextLesson(), d = due().length, t = todayLog(), h = new Date().getHours(), p = phraseOfDay();
  const hit = t.xp >= state.goal, l = COURSE[n];
  const quest = (id, ic, name, note, ok) => `<button class="quest ${ok ? 'ok' : ''}" id="${id}"><span class="tick">${icon(ok ? 'check' : ic)}</span>
    <span class="grow"><b>${name}</b><small>${note}</small></span>${icon('next')}</button>`;
  render(`
    <header class="top"><div class="grow"><p class="date">${new Date().toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
      <h1>${h < 11 ? 'Chào buổi sáng' : h < 18 ? 'Chào buổi chiều' : 'Chào buổi tối'}</h1></div>
      <span class="streak" aria-label="Chuỗi ${streak()} ngày học">${icon('flame')}${streak()}</span></header>
    ${l ? `<section class="hero lead"><p class="label">${l.track} · Bài ${l.no}</p><h2>${esc(l.t)}</h2>
        <p class="words en">${WORDS[n].slice(0, 4).map(w => esc(w.en)).join('<i>/</i>')}</p>
        <button class="primary" id="go">${t.lesson ? 'Học bài tiếp' : 'Bắt đầu học'}${icon('next')}</button></section>`
      : `<section class="hero lead"><h2>Bạn đã học hết ${COURSE.length} bài</h2><p class="label">Tiếp tục ôn tập để nhớ lâu.</p></section>`}
    <section class="card goal">${ring(t.xp, state.goal)}<div class="grow"><b>${hit ? 'Đạt mục tiêu hôm nay' : `Còn ${state.goal - t.xp} XP hôm nay`}</b>${week()}</div></section>
    <h2 class="track">Luyện nhanh</h2>
    <div class="quick">${METHODS.map(([id, ic, name]) => `<button data-m="${id}"><span>${icon(ic)}</span>${name}</button>`).join('')}</div>
    <h2 class="track">Việc hôm nay</h2>
    <div class="card quests">
      ${d ? quest('rev', 'clock', 'Ôn tập', `${d} từ đến hạn ôn`, false) : t.review ? quest('rv', 'clock', 'Ôn tập', 'Đã ôn hết từ đến hạn', true) : ''}
      ${quest('rd', 'read', 'Đọc một bài song ngữ', `<span class="en">${esc(READINGS[nextRead()].t)}</span>`, t.read)}
      ${quest('ph', 'practice', 'Luyện tập một lượt', 'Chọn cách nào cũng được', t.phrase || t.cards || t.match || t.dict)}
    </div>
    <figure class="daily"><figcaption>Câu của ngày</figcaption><div class="head"><p class="en">${p.html}</p>${say(p.en)}</div><p class="muted">${esc(p.vi)}</p></figure>`);
  bindMethods();
  if ($('go')) $('go').onclick = () => lesson(n);
  $('rd').onclick = () => tab('read');
  $('ph').onclick = () => tab('practice');
  if ($('rev')) $('rev').onclick = () => review(shuffle(due()).slice(0, 20));
}

function list() {
  const n = nextLesson(), names = TRACKS.map(t => t[0]);
  const track = state.track || COURSE[Math.max(n, 0)].track;
  const all = COURSE.map((l, i) => ({ l, i })).filter(x => x.l.track === track);
  const isDone = x => !!state.done[x.l.id], openUnit = Math.max(0, Math.floor(all.findIndex(x => !isDone(x)) / 6));
  const total = all.filter(isDone).length;
  render(`<h1>Bài học</h1><div class="seg">${names.map(x => `<button data-t="${x}" class="${x === track ? 'on' : ''}">${x}</button>`).join('')}</div>
    <div class="sum"><p><b>${total}</b> trên ${all.length} bài</p>${bar(total, all.length)}</div>
    ${UNITS[track].map(([name], k) => {
      const part = all.slice(k * 6, k * 6 + 6), c = part.filter(isDone).length;
      return `<details class="unit" style="--c:${COLORS[k]}" ${k === openUnit ? 'open' : ''}><summary><span class="no">${k + 1}</span>
        <span class="grow"><b>${name}</b><small>${c === part.length ? 'Đã hoàn thành' : `${c}/${part.length} bài`}</small></span>${icon('next')}</summary>
        <div class="dag">${part.map(x => `<button class="row ${isDone(x) ? 'done' : ''} ${x.i === n ? 'now' : ''}" data-i="${x.i}"><span class="node">${isDone(x) ? icon('check') : x.l.no}</span>
          <span class="grow"><b>${esc(x.l.t)}</b><small class="en">${WORDS[x.i].slice(0, 3).map(w => esc(w.en)).join(', ')}</small></span></button>`).join('')}</div></details>`;
    }).join('')}`);
  view.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { state.track = b.dataset.t; save(); list(); });
  view.querySelectorAll('.row').forEach(b => b.onclick = () => lesson(+b.dataset.i));
}

function lesson(i) {
  const l = COURSE[i], u = unitOf(l), [pat, mean, ...ex] = l.p;
  render(`
    ${backBtn('list', 'Bài học')}
    <header class="banner"><p>${u.name} · Bài ${l.no}</p><h1>${esc(l.t)}</h1></header>
    <div class="entries">${WORDS[i].map(w => `
      <article class="word"><div class="head"><h2 class="en">${esc(w.en)}</h2><span class="acts">${star(w.en)}${say(w.en)}</span></div>
        <p class="ipa">${esc(w.ipa)}</p><p class="mean">${esc(w.vi)}</p>
        <div class="eg" role="button" data-say="${esc(w.ex)}"><p class="en">${esc(w.ex)}</p><p class="muted">${esc(w.exVi)}</p></div></article>`).join('')}</div>
    <section class="hero pattern"><p class="label">Mẫu câu hôm nay</p><h2 class="en">${esc(pat)}</h2><p>${esc(mean)}</p>
      ${ex.map(s => `<div class="head"><p class="en">${esc(s)}</p>${say(s)}</div>`).join('')}</section>
    <div class="two"><button class="opt" id="fc">Flashcard</button><button class="primary" id="quiz">Làm kiểm tra</button></div>`);
  $('fc').onclick = () => flash(WORDS[i], 'list');
  $('quiz').onclick = () => quiz(i);
}

function feedback(right, en, vi, next) {
  $('fb').innerHTML = `<div class="sheet ${right ? 'good' : 'bad'}"><div class="sheetin">
    <div class="head">${mascot(right ? 'wow' : 'sad')}<p class="grow"><b class="res">${right ? ['Đúng rồi!', 'Chuẩn luôn!', 'Xuất sắc!'][Math.floor(Math.random() * 3)] : 'Chưa đúng, xem lại nhé'}</b><br>
      <b class="en">${esc(en)}</b>${vi ? `<br>${esc(vi)}` : ''}</p>${say(en)}</div>
    <button class="primary" id="next">Tiếp tục</button></div></div>`;
  $('next').onclick = next;
}
function choice(head, options, correct, answer) {
  const opts = shuffle(options);
  render(`${head}${opts.map((o, k) => `<button class="opt" data-k="${k}">${esc(o)}</button>`).join('')}<div id="fb"></div>`);
  view.querySelectorAll('.opt').forEach(b => b.onclick = () => {
    const right = opts[+b.dataset.k] === correct;
    view.querySelectorAll('.opt').forEach((x, k) => { x.disabled = true; if (opts[k] === correct) x.classList.add('good'); });
    if (!right) b.classList.add('bad');
    answer(right);
  });
}

function quiz(i) {
  const words = WORDS[i];
  const queue = [
    ...shuffle(words).map(w => ({ type: 'meaning', w })),
    ...shuffle(words).slice(0, 4).map(w => ({ type: 'listen', w })),
    ...shuffle(words).slice(0, 4).map(w => ({ type: 'type', w })),
    ...shuffle(words.filter(w => tokens(w.ex).length > 2)).slice(0, 3).map(w => ({ type: 'build', w })),
  ];
  const total = queue.length;
  let ok = 0, combo = 0;
  const step = () => {
    if (!queue.length) return finish(i);
    const { type, w } = queue[0];
    const progress = qhead(ok, total, 'list') + (combo > 2 ? `<p class="combo">${combo} câu đúng liên tiếp!</p>` : '');
    const answer = right => {
      const item = queue.shift();
      if (right) { ok++; combo++; } else { combo = 0; queue.push(item); missed(w.en); } // sai thì hỏi lại cuối lượt
      if (type === 'build') feedback(right, w.ex, w.exVi, step); else feedback(right, w.en, w.vi, step);
    };
    if (type === 'build') return buildTask(progress, w.ex, w.exVi, answer);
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
    const options = [w, ...shuffle(words.filter(x => x !== w)).slice(0, 3)];
    const listen = type === 'listen', show = o => listen ? o.en : o.vi;
    choice(`${progress}<p class="muted">${listen ? 'Nghe và chọn từ đúng' : 'Từ này nghĩa là gì?'}</p>
      ${listen ? `<button class="big" data-say="${esc(w.en)}" aria-label="Nghe">${icon('sound')}</button>` : `<div class="head ask"><h2 class="en">${esc(w.en)}</h2>${say(w.en)}</div>`}`,
      options.map(show), show(w), answer);
    if (listen) speak(w.en);
  };
  step();
}

function finish(i) {
  const { id, no } = COURSE[i];
  celebrate(`Xong bài ${no}!`, '8 từ này sẽ quay lại trong mục Ôn tập.', () => {
    const first = !state.done[id];
    state.done[id] = state.done[id] || day();
    WORDS[i].forEach(w => { state.srs[w.en] = state.srs[w.en] || { box: 0, due: day(GAPS[0]) }; });
    act('lesson', first ? 50 : 10);
  }, 'Về trang chính', () => tab('home'));
}

function words() {
  const learned = ALL.filter(w => state.srs[w.en]);
  render(`${backBtn('me', 'Cá nhân')}<h1>Sổ từ (${learned.length})</h1>
    ${learned.length ? '<input id="q" placeholder="Tìm từ tiếng Anh hoặc tiếng Việt"><div id="res"></div>' : '<p class="muted">Học xong một bài để thấy từ ở đây.</p>'}`);
  if (!learned.length) return;
  const show = () => {
    const q = $('q').value.trim().toLowerCase();
    $('res').innerHTML = learned.filter(w => (w.en + ' ' + w.vi).toLowerCase().includes(q)).map(w =>
      `<div class="card head"><p><b class="en lg">${esc(w.en)}</b> <span class="ipa">${esc(w.ipa)}</span><br>${esc(w.vi)}</p><span class="acts">${star(w.en)}${say(w.en)}</span></div>`).join('');
  };
  $('q').oninput = show;
  show();
}

function settings() {
  render(`${backBtn('me', 'Cá nhân')}<h1>Cài đặt</h1>
    <div class="card"><h2>Mục tiêu mỗi ngày</h2><div class="seg">${[[30, 'Nhẹ'], [60, 'Vừa'], [100, 'Cao']].map(([g, name]) => `<button data-g="${g}" class="${state.goal === g ? 'on' : ''}">${name} · ${g}</button>`).join('')}</div></div>
    <div class="card"><h2>Tốc độ đọc: <span id="rv">${state.rate}</span></h2>
      <input type="range" id="rate" min="0.5" max="1.2" step="0.1" value="${state.rate}">
      <button class="opt" data-say="Practice makes perfect.">Nghe thử</button></div>
    <div class="card"><h2>Sao lưu tiến độ</h2>
      <p class="muted">Dữ liệu chỉ nằm trên máy này. Thỉnh thoảng hãy sao lưu.</p>
      <textarea id="data" rows="4" placeholder="Dán bản sao lưu vào đây để khôi phục"></textarea>
      <div class="two"><button class="opt" id="exp">Sao chép</button><button class="opt" id="imp">Khôi phục</button></div></div>
    <div class="card"><h2>Cài lên iPhone</h2><p>Mở trang này bằng Safari → nút Chia sẻ → <b>Thêm vào MH chính</b>. Mở app từ biểu tượng khi còn mạng một lần, sau đó dùng offline được.</p></div>`);
  view.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { state.goal = +b.dataset.g; save(); settings(); });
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
      state = complete(d); save(); tab('home');
    } catch { alert('Bản sao lưu không hợp lệ.'); }
  };
}

tab('home');
navigator.storage?.persist?.();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');

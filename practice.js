// Luyện tập: flashcard, ghép cặp, nghe chép. Kèm nhân vật và màu theo chặng.

// Nhân vật Bit: bong bóng thoại biết cười, vẽ bằng SVG
const mascot = (mood = 'happy') => {
  const eyes = mood === 'sad' ? '<path d="M41 47q5-5 10 0M69 47q5-5 10 0"/>' : mood === 'wow' ? '<path d="M41 48q5-8 10 0M69 48q5-8 10 0"/>' : '<path d="M46 43v7M74 43v7"/>';
  const mouth = mood === 'sad' ? '<path d="M52 66q8-7 16 0"/>' : mood === 'wow' ? '<path d="M50 59q10 16 20 0z" fill="#12302a"/>' : '<path d="M50 60q10 10 20 0"/>';
  return `<svg class="mascot ${mood}" viewBox="0 0 120 112" aria-hidden="true">
    <path class="arm" d="${mood === 'sad' ? 'M17 62Q6 72 9 82M103 62q11 10 8 20' : 'M17 56Q4 46 8 32M103 56q13-10 9-24'}"/>
    <path class="body" d="M36 18h48a20 20 0 0120 20v28a20 20 0 01-20 20H62L42 104V86h-6a20 20 0 01-20-20V38a20 20 0 0120-20z"/>
    <circle class="cheek" cx="35" cy="59" r="5"/><circle class="cheek" cx="85" cy="59" r="5"/><g class="face">${eyes}${mouth}</g></svg>`;
};

// Mỗi chặng 6 bài: [tên, icon, màu]
const COLORS = ['#0f5e4c', '#1f4e79', '#6b3a63', '#8f3f24', '#5a5512'];
const UNITS = {
  'Data Engineer': [['Nền tảng dữ liệu', 'db'], ['Kiến trúc và xử lý', 'server'], ['Vận hành hệ thống', 'wrench'], ['Kỹ thuật nâng cao', 'bolt'], ['Đi làm chuyên nghiệp', 'work']],
  'Giao tiếp chung': [['Đời sống hằng ngày', 'home'], ['Ra ngoài và công sở', 'flag'], ['Liên lạc và sinh hoạt', 'phrases'], ['Đi xa và con người', 'me'], ['Ý kiến và tương lai', 'star']],
};
const unitOf = l => {
  const k = Math.floor((l.no - 1) / 6), [name, ic] = UNITS[l.track][k];
  return { k, name, ic, color: COLORS[k] };
};

// Đầu màn làm bài: nút thoát + thanh tiến độ, ẩn thanh điều hướng
const qhead = (value, max, to) => `<div class="qhead"><button class="x" data-to="${to}" aria-label="Thoát">${icon('close')}</button>${bar(value, max)}</div>`;
const star = en => `<button class="starb ${state.star[en] ? 'on' : ''}" data-star="${esc(en)}" aria-label="Đánh dấu" aria-pressed="${!!state.star[en]}">${icon('star')}</button>`;
document.addEventListener('click', e => {
  const b = e.target.closest('[data-star]');
  if (!b) return;
  const k = b.dataset.star;
  if (state.star[k]) delete state.star[k]; else state.star[k] = 1;
  save();
  b.classList.toggle('on', !!state.star[k]);
  b.setAttribute('aria-pressed', !!state.star[k]);
});
const missed = en => { state.miss[en] = (state.miss[en] || 0) + 1; save(); };

const learned = () => ALL.filter(w => state.srs[w.en]);
const lessonNow = () => { const n = nextLesson(); return n < 0 ? 0 : n; };
// Ưu tiên từ hay quên, rồi từ đã học; chưa đủ thì lấy từ của bài kế tiếp
function pick(n, ok = () => true) {
  const weak = shuffle(learned().filter(w => state.miss[w.en])), rest = shuffle(learned().filter(w => !state.miss[w.en]));
  return [...new Set([...weak.slice(0, Math.ceil(n / 2)), ...rest, ...weak, ...shuffle(WORDS[lessonNow()]), ...shuffle(WORDS[0])])].filter(ok).slice(0, n);
}

const METHODS = [
  ['flash', 'cards', 'Flashcard', () => decks()],
  ['match', 'link', 'Ghép cặp', () => match()],
  ['dict', 'ear', 'Nghe chép', () => dictation()],
  ['phr', 'phrases', 'Mẫu câu', () => tab('phrases')],
];
const bindMethods = () => view.querySelectorAll('[data-m]').forEach(b => b.onclick = METHODS.find(m => m[0] === b.dataset.m)[3]);

function practice() {
  const weak = Object.keys(state.miss).length, d = due().length, w = pick(1)[0];
  const row = (id, ic, name, note, right) => `<button class="row" data-m="${id}"><span class="tick">${icon(ic)}</span><span class="grow"><b>${name}</b><small>${note}</small></span><small class="cnt">${right}</small>${icon('next')}</button>`;
  render(`<h1>Luyện tập</h1>
    <button class="hero stack" data-m="flash"><div class="grow"><h2>Flashcard</h2><p class="label">Lật thẻ, vuốt phải nếu nhớ, vuốt trái nếu chưa.</p><span class="go">Chọn bộ thẻ${icon('next')}</span></div>
      <span class="fan" aria-hidden="true"><i></i><i></i><i class="en">${esc(w.en)}</i></span></button>
    ${d ? `<div class="card notice"><div class="grow"><b>${d} từ đến hạn ôn</b><small>Ôn đúng lúc sắp quên là nhớ lâu nhất.</small></div><button class="primary" id="rev">Ôn ngay</button></div>` : ''}
    <div class="card rows">
      ${row('match', 'link', 'Ghép cặp', 'Nối từ với nghĩa, có tính giờ', state.best ? `${state.best} giây` : '')}
      ${row('dict', 'ear', 'Nghe chép', 'Nghe một câu rồi gõ lại', state.dict ? `${state.dict} lượt` : '')}
      ${row('phr', 'phrases', 'Mẫu câu', 'Ghép câu theo tình huống đi làm', `${Object.keys(state.phr).length}/${PHRASES.length}`)}
    </div>
    <div class="stats"><div><b>${state.cards}</b><span>thẻ đã lật</span></div><div><b>${weak}</b><span>từ hay quên</span></div><div><b>${Object.keys(state.star).length}</b><span>từ đánh dấu</span></div></div>`);
  bindMethods();
  if ($('rev')) $('rev').onclick = () => review(shuffle(due()).slice(0, 20));
}

// ---- Flashcard ----
function decks() {
  const n = lessonNow(), list = [
    ['clock', 'Đến hạn ôn', due().map(k => BY_EN.get(k)), 'Theo lịch ôn ngắt quãng'],
    ['bolt', 'Từ hay quên', ALL.filter(w => state.miss[w.en]), 'Những từ bạn từng trả lời sai'],
    ['star', 'Đã đánh dấu', ALL.filter(w => state.star[w.en]), 'Chạm ngôi sao ở mỗi từ để thêm'],
    ['words', 'Tất cả từ đã học', learned(), 'Trộn ngẫu nhiên, mỗi lượt 20 thẻ'],
    ['list', `Bài ${COURSE[n].no}: ${COURSE[n].t}`, WORDS[n], 'Xem trước bài kế tiếp'],
  ];
  render(`${backBtn('practice', 'Luyện tập')}<h1>Flashcard</h1>
    <div class="seg"><button data-r="0">Anh → Việt</button><button data-r="1">Việt → Anh</button></div>
    <div class="card rows">${list.map(([ic, name, w, note], i) => `<button class="row" data-i="${i}" ${w.length ? '' : 'disabled'}><span class="tick">${icon(ic)}</span>
      <span class="grow"><b>${esc(name)}</b><small>${note}</small></span><small class="cnt">${w.length} thẻ</small></button>`).join('')}</div>`);
  const seg = () => view.querySelectorAll('[data-r]').forEach(b => b.classList.toggle('on', !!+b.dataset.r === !!state.rev));
  view.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { state.rev = !!+b.dataset.r; save(); seg(); });
  seg();
  view.querySelectorAll('.row').forEach(b => b.onclick = () => flash(shuffle(list[+b.dataset.i][2]).slice(0, 20), 'practice'));
}
const review = keys => flash(keys.map(k => BY_EN.get(k)), 'home', 'review');

function flash(words, to, kind = 'cards') {
  const queue = [...words], total = words.length, forgot = new Set();
  const step = () => {
    if (!queue.length) return celebrate(kind === 'review' ? 'Ôn xong!' : 'Hết bộ thẻ!', `${total} thẻ, chưa nhớ ${forgot.size}.`, () => act(kind, total * (kind === 'review' ? 2 : 1)), 'Xong', () => tab(to));
    const w = queue[0], rev = state.rev;
    const en = `<h1 class="en">${esc(w.en)}</h1><p class="ipa">${esc(w.ipa)}</p>${say(w.en)}`, vi = `<h1>${esc(w.vi)}</h1>`;
    const ex = `<p class="ex"><b class="en">${esc(w.ex)}</b><br><span>${esc(w.exVi)}</span></p>`;
    render(`${qhead(total - queue.length, total, to)}
      <div class="deck ${queue.length > 1 ? 'more' : ''}"><div class="flash" id="card" role="button" tabindex="0" aria-label="Lật thẻ"><div class="inner">
        <div class="face front">${star(w.en)}${rev ? vi : en}<small>Chạm để lật</small></div>
        <div class="face behind">${rev ? en : vi}${ex}</div></div></div></div>
      <p class="muted center" id="hint">Tự nhớ nghĩa trước, rồi chạm vào thẻ</p>
      <div class="two" id="grade" hidden><button class="no" id="no">${icon('close')}Chưa nhớ</button><button class="yes" id="yes">${icon('check')}Đã nhớ</button></div>`);
    const card = $('card');
    let x0 = null, dx = 0, moved = false;
    const flipped = () => card.classList.contains('flip');
    const flip = () => {
      card.classList.toggle('flip');
      $('grade').hidden = false;
      $('hint').textContent = 'Vuốt phải nếu nhớ, vuốt trái nếu chưa';
    };
    const grade = right => {
      const g = card.cloneNode(true), r = card.getBoundingClientRect(); // bản sao bay ra ngoài, thẻ mới hiện ngay
      g.removeAttribute('id');
      g.className += right ? ' ghost right' : ' ghost left';
      g.style.cssText = `left:${r.left - dx}px;top:${r.top}px;width:${card.offsetWidth}px;height:${card.offsetHeight}px;--x:${dx}px`;
      document.body.append(g);
      setTimeout(() => g.remove(), 350);
      queue.shift();
      state.cards++;
      const s = state.srs[w.en], isDue = s && s.due <= day();
      if (right) {
        // Chỉ từ đến hạn mới lên cấp; từ vừa quên trong lượt này giữ cấp 0
        if (isDue) { const box = forgot.has(w.en) ? 0 : Math.min(s.box + 1, GAPS.length - 1); state.srs[w.en] = { box, due: day(GAPS[box]) }; }
        if (!forgot.has(w.en)) { if (state.miss[w.en] > 1) state.miss[w.en]--; else delete state.miss[w.en]; }
      } else {
        if (!forgot.has(w.en)) missed(w.en);
        forgot.add(w.en);
        if (s) state.srs[w.en] = { box: 0, due: day() };
        queue.push(w);
      }
      markToday(); save(); step();
    };
    card.onpointerdown = e => { if (e.target.closest('button')) return; x0 = e.clientX; dx = 0; moved = false; };
    card.onpointermove = e => {
      if (x0 === null) return;
      dx = e.clientX - x0;
      if (Math.abs(dx) > 8) moved = true;
      if (!flipped() || !moved) return;
      card.classList.add('drag');
      card.style.transform = `translateX(${dx}px) rotate(${dx / 22}deg)`;
      card.classList.toggle('yesish', dx > 50); card.classList.toggle('noish', dx < -50);
    };
    const release = () => {
      if (x0 === null) return;
      x0 = null;
      if (flipped() && Math.abs(dx) > 90) return grade(dx > 0);
      card.classList.remove('drag', 'yesish', 'noish'); card.style.transform = '';
      dx = 0;
    };
    card.onpointerup = card.onpointerleave = release;
    card.onpointercancel = () => { dx = 0; release(); };
    card.onclick = e => { if (!e.target.closest('button') && !moved) flip(); };
    card.onkeydown = e => { if (e.target === card && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); flip(); } };
    $('yes').onclick = () => grade(true);
    $('no').onclick = () => grade(false);
  };
  step();
}

// ---- Ghép cặp ----
function match() {
  const words = pick(6), t0 = Date.now();
  let left = words.length, wrong = 0, sel = null;
  const side = (list, key) => list.map(w => `<button class="pair ${key}" data-k="${key}" data-w="${esc(w.en)}">${esc(w[key])}</button>`).join('');
  render(`${qhead(0, words.length, 'practice')}<h1>Ghép cặp</h1><p class="muted">Chạm một từ tiếng Anh và nghĩa của nó.</p>
    <div class="pairs"><div>${side(shuffle(words), 'en')}</div><div>${side(shuffle(words), 'vi')}</div></div>`);
  view.querySelectorAll('.pair').forEach(b => b.onclick = () => {
    b.classList.remove('miss');
    if (b.dataset.k === 'en') speak(b.dataset.w);
    if (!sel || sel.dataset.k === b.dataset.k) { sel?.classList.remove('sel'); sel = b; b.classList.add('sel'); return; }
    const a = sel; sel = null; a.classList.remove('sel');
    if (a.dataset.w !== b.dataset.w) {
      wrong++;
      missed((a.dataset.k === 'en' ? a : b).dataset.w);
      [a, b].forEach(x => { x.classList.add('miss'); setTimeout(() => x.classList.remove('miss'), 400); });
      return;
    }
    [a, b].forEach(x => { x.classList.add('hit'); x.disabled = true; });
    view.querySelector('progress').value = words.length - --left;
    if (left) return;
    const sec = Math.max(1, Math.round((Date.now() - t0) / 1000)), record = !state.best || sec < state.best;
    celebrate(record ? 'Kỷ lục mới!' : 'Ghép xong!', `${sec} giây, sai ${wrong} lần.`, () => { if (record) state.best = sec; act('match', 10); }, 'Xong', () => tab('practice'));
  });
}

// ---- Nghe chép ----
const norm = s => s.toLowerCase().replace(/[‘’]/g, "'").replace(/[^a-z0-9' ]+/g, ' ').trim().split(/\s+/);
function dictation() {
  const queue = pick(5, w => tokens(w.ex).length > 2), total = queue.length;
  let ok = 0;
  const step = () => {
    if (!queue.length) return celebrate('Tai rất thính!', `${total} câu đã chép đúng.`, () => { state.dict++; act('dict', 20); }, 'Xong', () => tab('practice'));
    const w = queue[0];
    render(`${qhead(ok, total, 'practice')}<h1>Nghe và gõ lại</h1><p class="muted">Không cần viết hoa hay chấm câu.</p>
      <button class="big" data-say="${esc(w.ex)}" aria-label="Nghe">${icon('sound')}</button>
      <button class="link" id="hintb">Gợi ý nghĩa</button><p class="center muted" id="hintv" hidden>${esc(w.exVi)}</p>
      <form id="f"><input id="in" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" placeholder="Gõ câu bạn nghe được">
      <button class="primary">Kiểm tra</button></form><div id="fb"></div>`);
    $('hintb').onclick = () => { $('hintv').hidden = false; $('hintb').hidden = true; };
    $('f').onsubmit = e => {
      e.preventDefault();
      if (!$('in').value.trim() || $('in').disabled) return;
      const right = norm($('in').value).join(' ') === norm(w.ex).join(' ');
      $('in').disabled = true; $('in').blur();
      $('f').querySelector('button').hidden = true;
      queue.shift();
      if (right) ok++; else queue.push(w);
      feedback(right, w.ex, w.exVi, step);
    };
    speak(w.ex);
  };
  step();
}

// Tương tác phía trình duyệt. Trang vẫn đọc được đầy đủ khi tắt JavaScript.
const $ = (id: string) => document.getElementById(id);
const store = {
  get<T>(k: string, d: T): T { try { const v = localStorage.getItem('p30.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k: string, v: unknown) { try { localStorage.setItem('p30.' + k, JSON.stringify(v)); } catch { /* bỏ qua */ } },
};
const nospoil = () => document.body.classList.contains('nospoil');

// ---- chế độ chưa xem phim
const sw = $('nospoil')!;
const setSpoil = (on: boolean) => {
  document.body.classList.toggle('nospoil', on);
  document.documentElement.classList.remove('pre-nospoil');
  sw.setAttribute('aria-checked', String(on));
  store.set('nospoil', on);
};
sw.addEventListener('click', () => { setSpoil(!nospoil()); onScroll(); });
setSpoil(store.get('nospoil', false));

// ---- nhảy tới hồi: nếu hồi đang bị ẩn thì nhảy tới ghi chú thay thế
document.addEventListener('click', e => {
  const t = e.target as HTMLElement;
  const jump = t.closest<HTMLAnchorElement>('a.col, .lane a');
  if (jump) {
    const id = jump.getAttribute('href')!.slice(1);
    const el = document.getElementById(id);
    if (el && nospoil() && el.closest('[data-spoil]')) {
      e.preventDefault();
      document.querySelector('.spoilnote')?.scrollIntoView({ behavior: 'smooth' });
    }
    return;
  }
  const v = t.closest<HTMLButtonElement>('.vis');
  if (v) {
    const n = v.nextElementSibling as HTMLElement;
    n.hidden = !n.hidden;
    v.setAttribute('aria-expanded', String(!n.hidden));
    return;
  }
  const L = t.closest<HTMLButtonElement>('.listen');
  if (L) {
    let au = L.nextElementSibling as HTMLAudioElement | null;
    if (!au || au.tagName !== 'AUDIO') {
      au = document.createElement('audio');
      au.controls = true; au.preload = 'none'; au.src = L.dataset.src!;
      L.after(au);
    }
    au.play()?.catch(() => {});
  }
});

// ---- thanh tiến độ, mục lục, nhớ chỗ đọc
const bar = $('bar')!;
const film = document.querySelector<HTMLElement>('main.film');
let saveT = 0;
function onScroll() {
  const h = document.documentElement;
  const d = h.scrollHeight - h.clientHeight;
  bar.style.width = (d > 0 ? (h.scrollTop / d) * 100 : 0) + '%';
  if (!film) return;
  const links = [...film.querySelectorAll<HTMLAnchorElement>('.toc a')].filter(a => a.offsetParent);
  let k = 0;
  links.forEach((a, i) => { const s = document.getElementById(a.getAttribute('href')!.slice(1)); if (s && s.getBoundingClientRect().top < 120) k = i; });
  links.forEach((a, i) => a.classList.toggle('on', i === k));
  if (film.dataset.kind !== 'film') return;
  clearTimeout(saveT);
  saveT = window.setTimeout(() => {
    let at: HTMLElement | null = null;
    film.querySelectorAll<HTMLElement>('.act,section').forEach(el => { if (el.offsetParent && el.getBoundingClientRect().top < 160) at = el; });
    if (!at || h.scrollTop < 400) return;
    const el = at as HTMLElement;
    const label = el.classList.contains('act')
      ? el.querySelector('.lab')!.textContent!.split(' · ')[0] + ' · ' + el.querySelector('h3')!.textContent
      : el.querySelector('h2')?.textContent || '';
    store.set('pos', { url: location.pathname, id: el.id, label: film.dataset.title + ' · ' + label });
  }, 600);
}
addEventListener('scroll', onScroll, { passive: true });
onScroll();

const pos = store.get<{ url: string; id: string; label: string } | null>('pos', null);
if (pos && !location.hash && !(film && film.dataset.kind === 'film' && pos.url === location.pathname && scrollY > 0)) {
  $('resumeText')!.textContent = 'Lần trước bạn đọc tới: ' + pos.label;
  ($('resumeGo') as HTMLAnchorElement).href = pos.url + '#' + pos.id;
  $('resume')!.hidden = false;
}
$('resumeNo')!.addEventListener('click', () => { $('resume')!.hidden = true; store.set('pos', null); });
$('resumeGo')!.addEventListener('click', () => { $('resume')!.hidden = true; });

// ---- Nghe kể chuyện: nhảy chương, nhớ chỗ nghe, hẹn tắt, màn hình khóa ----
document.querySelectorAll<HTMLElement>('[data-story]').forEach(sec => {
  const au = sec.querySelector('audio');
  const chaps = [...sec.querySelectorAll<HTMLButtonElement>('.chap')];
  // chương chưa có mốc giây trong MP3: mở toàn văn và cuộn tới chương đó
  const toText = (c: HTMLButtonElement) => {
    const h = document.getElementById(c.dataset.target || '');
    const det = sec.querySelector<HTMLDetailsElement>('details.fulltext');
    if (det) det.open = true;
    h?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  if (!au) { chaps.forEach(c => c.addEventListener('click', () => toText(c))); return; }
  const key = `p30.story.${sec.dataset.story}`;
  let restored = false;
  const restore = () => {
    if (restored) return; restored = true;
    try { const t = Number(localStorage.getItem(key)); if (t > 5 && (!au.duration || t < au.duration - 5)) au.currentTime = t; } catch { /* bỏ qua */ }
  };
  au.addEventListener('loadedmetadata', restore);
  let last = 0;
  au.addEventListener('timeupdate', () => {
    const t = au.currentTime;
    if (Math.abs(t - last) > 5) { last = t; try { localStorage.setItem(key, String(Math.floor(t))); } catch { /* bỏ qua */ } }
    let k = -1; chaps.forEach((c, i) => { if (c.dataset.t !== '' && Number(c.dataset.t) <= t + 0.5) k = i; });
    chaps.forEach((c, i) => c.classList.toggle('now', i === k));
  });
  au.addEventListener('ended', () => { try { localStorage.removeItem(key); } catch { /* bỏ qua */ } });
  au.addEventListener('play', () => {
    if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: au.dataset.title || document.title, artist: 'Phim Trong 30 Phút' });
  });
  chaps.forEach(c => c.addEventListener('click', () => {
    if (c.dataset.t === '') { toText(c); return; }
    restored = true;
    const go = () => { au.currentTime = Number(c.dataset.t); au.play(); };
    if (au.readyState >= 1) go(); else { au.addEventListener('loadedmetadata', go, { once: true }); au.load(); }
  }));
  // hẹn tắt: dừng phát sau N phút, giảm âm lượng dần trong 20 giây cuối
  let timer = 0, tick = 0;
  const left = sec.querySelector<HTMLElement>('.sleep .left');
  sec.querySelectorAll<HTMLButtonElement>('[data-sleep]').forEach(b => b.addEventListener('click', () => {
    sec.querySelectorAll('[data-sleep]').forEach(x => x.classList.toggle('on', x === b));
    clearInterval(tick); clearTimeout(timer); au.volume = 1; if (left) left.textContent = '';
    const m = Number(b.dataset.sleep); if (!m) return;
    const end = Date.now() + m * 60000;
    tick = window.setInterval(() => {
      const r = end - Date.now();
      if (left) left.textContent = `còn ${Math.ceil(r / 60000)} phút`;
      if (r < 20000) au.volume = Math.max(0, r / 20000);
      if (r <= 0) { au.pause(); au.volume = 1; clearInterval(tick); if (left) left.textContent = 'đã tắt'; sec.querySelectorAll('[data-sleep]').forEach((x, i) => x.classList.toggle('on', i === 0)); }
    }, 1000);
  }));
});

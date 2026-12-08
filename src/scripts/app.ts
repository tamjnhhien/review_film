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

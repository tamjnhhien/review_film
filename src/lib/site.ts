import filmsIndex from '../../data/films.json';

export type FilmRef = { id: string; title: string; short: string; year: number; part: number; series?: string };

export const FILMS: FilmRef[] = filmsIndex.films;

/** Đường dẫn có tiền tố base, ví dụ url('phim/p1/') → /review_film/phim/p1/ */
export const url = (p = '') => import.meta.env.BASE_URL.replace(/\/?$/, '/') + p.replace(/^\//, '');

export const stripTags = (h: string) => h.replace(/<[^>]+>/g, ' ');

/** Ước tính phút đọc từ mọi chuỗi chữ trong dữ liệu một phim (220 từ/phút). */
export function readingMinutes(data: unknown): number {
  let words = 0;
  const walk = (v: unknown) => {
    if (typeof v === 'string') words += stripTags(v).split(/\s+/).filter(Boolean).length;
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === 'object') Object.values(v).forEach(walk);
  };
  walk(data);
  return Math.round(words / 220);
}

export const toMin = (t: string) => {
  const p = t.split(':').map(Number);
  return p.length === 3 ? p[0] * 60 + p[1] + p[2] / 60 : p[0] * 60 + p[1];
};

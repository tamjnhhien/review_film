import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

// Mốc thời gian dạng 00:12 hoặc 0:12:34
const ts = z.string().regex(/^\d{1,2}:\d{2}(:\d{2})?$/, 'Mốc thời gian phải có dạng 00:12 hoặc 0:12:34');
const pair = z.tuple([z.string(), z.string()]);

const act = z.object({
  label: z.string(),
  from: ts,
  to: ts,
  fromMin: z.number(),
  toMin: z.number(),
  color: z.string(),
  name: z.string(),
  title: z.string(),
  audio: z.string().optional(),
  paras: z.array(z.object({
    ts: z.union([ts, z.literal('')]).default(''),
    add: z.boolean().optional(),
    html: z.string(),
    vis: z.string().optional(),
  })).min(1),
  why: z.string(),
});

const films = defineCollection({
  // mọi file .json trực tiếp trong data/ trừ danh mục films.json
  loader: glob({ pattern: ['*.json', '!films.json'], base: './data' }),
  schema: z.object({
    id: z.string(),
    title: z.string(),
    meta: z.string(),
    lede: z.string(),
    figs: z.array(pair),
    chartSub: z.string(),
    chartNote: z.string(),
    summary: z.array(z.string()).min(1),
    tldr: z.array(pair),
    castIntro: z.string(),
    plotIntro: z.string(),
    acts: z.array(act).min(2),
    spoilerFrom: z.number().int().positive(),
    bins: z.array(z.number()),
    sdh: z.object({
      title: z.string(),
      intro: z.array(z.string()),
      table: z.object({ head: z.array(z.string()), rows: z.array(z.array(z.string())) }).optional(),
      h3: z.array(z.string()),
      notes: z.array(z.string()),
    }).optional(),
    lanes: z.array(z.tuple([z.string(), z.string(), z.array(z.number())])).default([]),
    speakers: z.array(z.tuple([z.string(), z.number()])).default([]),
    themesTitle: z.string(),
    themesIntro: z.string(),
    themes: z.array(z.object({ title: z.string(), html: z.string() })),
    setupsIntro: z.string(),
    setups: z.array(z.tuple([z.string(), z.string(), z.string(), z.string()])),
    compare: z.object({
      title: z.string().optional(),
      intro: z.string(),
      head: z.array(z.string()),
      rows: z.array(z.array(z.string())),
    }).optional(),
    reviewTitle: z.string(),
    review: z.array(z.string()),
    pros: z.array(z.string()),
    cons: z.array(z.string()),
    score: z.array(z.tuple([z.string(), z.number().min(0).max(10)])),
    verdict: z.string(),
    verdictSafe: z.string().optional(),
    quotes: z.array(pair),
    questions: z.array(z.string()),
    cast: z.array(z.object({
      name: z.string(),
      actor: z.string(),
      count: z.number().nullable().optional(),
      desc: z.string(),
      safe: z.string().optional(),
      safeName: z.string().optional(),
    })),
    vocab: z.array(z.object({ ts, word: z.string(), vi: z.string(), ctx: z.string() })).default([]),
    stats: z.object({ lines: z.number(), cues: z.number(), dialogMin: z.number(), words: z.number(), endMin: z.number() }),
  }).refine(d => d.spoilerFrom < d.acts.length, { message: 'spoilerFrom phải nhỏ hơn số hồi' }),
});

const series = defineCollection({
  loader: glob({ pattern: '*.json', base: './data/series' }),
  schema: z.object({
    id: z.string(),
    title: z.string(),
    intro: z.string(),
    threads: z.array(z.object({ name: z.string(), cells: z.record(z.string()), note: z.string() })),
    characters: z.array(z.tuple([z.string(), z.record(z.number())])),
    charNote: z.string(),
  }),
});

// Bản kể chuyện liền mạch để nghe (data/stories/<id>.json), id trùng với id phim
const stories = defineCollection({
  loader: glob({ pattern: '*.json', base: './data/stories' }),
  schema: z.object({
    id: z.string(),
    title: z.string(),
    intro: z.string(),
    audio: z.string().optional(),
    duration: z.number().optional(),
    // đoạn kể là chuỗi; đoạn chèn thêm là { k: 'sach' (chi tiết từ sách) | 'binh' (bình luận), t: nội dung }
    chapters: z.array(z.object({
      title: z.string(),
      start: z.number().optional(),
      paras: z.array(z.union([z.string(), z.object({ k: z.enum(['sach', 'binh']), t: z.string() })])).min(1),
    })).min(1),
  }),
});

export const collections = { films, series, stories };
